#!/usr/bin/env node
// PostToolUse hook for Claude Code and Codex: lints what the agent just wrote (Write/Edit/MultiEdit
// in Claude Code, apply_patch in Codex, which may touch several files).
// - only findings on the lines this edit wrote (legacy code elsewhere never blocks an edit)
// - errors on changed lines → exit 2, message on stderr (Claude must fix them)
// - warnings on changed lines → exit 0 with additionalContext (Claude sees them, not blocked)
// - at most 10 findings are printed; files outside an AppDimens project → silent
// - an invalid appdimens.config.json (the edited one, or the project's) → exit 2: nothing is
//   linted against a contract that fails the schema
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { ConfigError, loadConfig } from './lib/config.mjs';
import { lintFiles } from './lib/lint.mjs';

const MAX = 10;

/** Files the tool call wrote, with the text it added (null = unknown: check the whole file). */
function editsOf(payload) {
  const input = payload?.tool_input;
  if (!input) return [];
  if (input.file_path) {
    let text = null;
    if (typeof input.content === 'string') text = input.content; // Write
    else if (typeof input.new_string === 'string') text = input.new_string; // Edit
    else if (Array.isArray(input.edits)) text = input.edits.map((e) => e.new_string ?? '').join('\n'); // MultiEdit
    return [{ file: input.file_path, text }];
  }
  if (payload.tool_name === 'apply_patch' && typeof input.command === 'string') return patchEdits(input.command, payload.cwd || process.cwd());
  return [];
}

/** Codex apply_patch: `*** Add File:` / `*** Update File:` sections, new lines start with "+". */
function patchEdits(patch, cwd) {
  const edits = [];
  let current = null;
  for (const line of patch.split(/\r?\n/)) {
    const head = /^\*\*\* (Add File|Update File|Delete File|Move to): (.+?)\s*$/.exec(line);
    if (head?.[1] === 'Move to') {
      if (current) current.file = resolve(cwd, head[2]);
    } else if (head?.[1] === 'Delete File') current = null;
    else if (head) edits.push((current = { file: resolve(cwd, head[2]), text: '' }));
    else if (current && line.startsWith('+')) current.text += `${line.slice(1)}\n`;
  }
  return edits;
}

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => (raw += chunk));
process.stdin.on('end', () => {
  let payload;
  try {
    payload = JSON.parse(raw || '{}');
  } catch {
    process.exit(0);
  }

  const configFailed = (e) => {
    process.stderr.write(`appdimens-kit: ${e.message}\nFix appdimens.config.json first (schemas/appdimens.config.schema.json); AppDimens checks are paused until it is valid.\n`);
    process.exit(2);
  };

  const errors = [];
  const warnings = [];
  for (const { file, text } of editsOf(payload)) {
    if (basename(file) === 'appdimens.config.json') {
      const { errors: invalid } = loadConfig(file);
      if (invalid.length) configFailed(new ConfigError(file, invalid));
      continue;
    }
    let results;
    let lines;
    try {
      results = lintFiles([file]);
      lines = readFileSync(file, 'utf8').split(/\r?\n/);
    } catch (e) {
      if (e instanceof ConfigError) configFailed(e);
      continue; // never break the session because of the linter
    }
    const changed = text === null ? null : new Set(text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean));
    for (const f of results.flatMap((r) => r.findings)) {
      if (changed && !changed.has((lines[f.line - 1] ?? '').trim())) continue;
      (f.severity === 'error' ? errors : warnings).push({ ...f, file });
    }
  }
  if (!errors.length && !warnings.length) process.exit(0);

  const file = [...new Set([...errors, ...warnings].map((f) => f.file))].join(', ');
  const many = file.includes(', ');
  const fmt = (f) => `  ${many ? `${basename(f.file)}:` : ''}${f.line}:${f.col} ${f.severity} ${f.message} [${f.rule}]`;
  const list = (arr) => arr.slice(0, MAX).map(fmt).join('\n') + (arr.length > MAX ? `\n  … and ${arr.length - MAX} more (run the lint CLI on the file)` : '');
  if (errors.length) {
    process.stderr.write(
      `appdimens-kit: ${errors.length} error(s) in the lines you just wrote in ${file}:\n${list(errors)}` +
        (warnings.length ? `\nand ${warnings.length} warning(s):\n${list(warnings)}` : '') +
        '\nFix them (appdimens-layout-intent skill). Deliberate fixed values carry "ad:fixed <reason>".\n',
    );
    process.exit(2);
  }

  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PostToolUse',
        additionalContext:
          `appdimens-kit: ${warnings.length} warning(s) in the lines you just wrote in ${file}:\n${list(warnings)}\n` +
          'Convert values from the base screen (never the same number), or mark deliberate fixed values with "ad:fixed <reason>".',
      },
    }),
  );
  process.exit(0);
});
