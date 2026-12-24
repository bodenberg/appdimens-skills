// Builds plugin/ — the folder submitted to the Claude plugin directory (Plugin path: "plugin").
// It holds only what the directory lists: the manifest, the icon, the skills (Markdown), the JSON
// schemas they link to, README and
// LICENSE.txt. No hooks, scripts or executables: the validation hook and the CLIs stay in the npm
// package and the root marketplace plugin (the skills tell Claude to run the lint itself).
// `--check` fails when plugin/ is stale or breaks the directory policy (see policy() below).
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { FORBIDDEN as FORBIDDEN_TEXT, directoryEdition } from './directory-edition.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
const manifest = JSON.parse(readFileSync(join(root, '.claude-plugin', 'plugin.json'), 'utf8'));

const README = `# AppDimens skills

Skills that teach Claude how to implement responsive layouts with the AppDimens libraries. Claude first reads the
layout intent of a screen (base screen, which elements scale, which stay fixed, how text grows), then writes it
with the right AppDimens library, unit and strategy for the project: Android (Compose, Views, XML), Kotlin
Multiplatform, SwiftUI / UIKit, Flutter, React Native, Web, .NET, Qt, GTK, LVGL, Roku, Python / Blender, games
(Unity, Unreal, Godot, C/C++), and any other language through the portable formulas.

Included skills: layout intent and the decision table, design-to-code (Figma, Penpot, Sketch, Pencil, Zeplin and
other design tools, screenshots, specs, design-token files), Claude Design and any other HTML / React prototype,
editing existing screens, creating new screens, custom scaling strategies, one skill per AppDimens library, and one
for languages and toolkits without a library.

What the plugin does: it contains only Markdown skills and the JSON schemas they describe. It has no hooks, scripts,
commands, agents or MCP servers. It does not run, download, fetch or install anything, sends no data anywhere and
reads no credentials. When you ask for a layout, Claude reads and edits the files of your project like any code
change, works out the AppDimens values by hand from the formulas in the skills, and never adds packages for you: if
your project doesn't have the AppDimens library yet, Claude tells you which one to add.

Source: https://github.com/bodenberg/appdimens-skills.

License: Apache-2.0.
`;

function build(out) {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, '.claude-plugin'), { recursive: true });
  const m = { ...manifest };
  writeFileSync(join(out, '.claude-plugin', 'plugin.json'), JSON.stringify(m, null, 2) + '\n');
  cpSync(join(root, '.claude-plugin', 'icon.png'), join(out, '.claude-plugin', 'icon.png'));
  cpSync(join(root, 'skills'), join(out, 'skills'), { recursive: true });
  for (const f of files(join(out, 'skills'))) {
    if (!f.endsWith('.md')) continue;
    const p = join(out, 'skills', f);
    writeFileSync(p, directoryEdition(readFileSync(p, 'utf8')));
  }
  cpSync(join(root, 'schemas'), join(out, 'schemas'), { recursive: true });
  cpSync(join(root, 'LICENSE'), join(out, 'LICENSE.txt'));
  writeFileSync(join(out, 'README.md'), README);
}

function files(dir) {
  const out = [];
  const walk = (d) => {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) walk(p);
      else out.push(relative(dir, p));
    }
  };
  if (existsSync(dir)) walk(dir);
  return out.sort();
}

// Directory policy for organizations that are not Verified: only Markdown, text, JSON, YAML and
// images; no hooks, commands, agents or MCP/LSP servers; no CLAUDE.md / AGENTS.md / .claude/rules,
// package manifests or node_modules; non-image files at most 500 KiB together; plugin.json keeps
// only fields Claude Code reads (plus categories, tags, contributors, _comment, $comment).
const ALLOWED_EXT = /\.(md|txt|json|ya?ml|png|jpe?g|gif|webp|ico)$/i;
const IMAGE_EXT = /\.(png|jpe?g|gif|webp|ico)$/i;
const FORBIDDEN = /(^|\/)(hooks|commands|agents|bin|node_modules)\/|(^|\/)\.claude\/rules\/|(^|\/)(CLAUDE(\.local)?\.md|AGENTS\.md|package(-lock)?\.json|yarn\.lock|pnpm-lock\.yaml|\.mcp\.json|\.lsp\.json)$/;
const MANIFEST_FIELDS = new Set(['name', 'version', 'description', 'author', 'homepage', 'repository', 'license', 'keywords',
  'categories', 'tags', 'contributors', '_comment', '$comment']);

function policy(dir) {
  const problems = [];
  let textBytes = 0;
  for (const f of files(dir)) {
    const p = f.split('\\').join('/');
    if (!ALLOWED_EXT.test(p)) problems.push(`${p}: type not accepted`);
    if (FORBIDDEN.test(p)) problems.push(`${p}: not accepted by the directory`);
    if (p.includes('.claude-plugin/') && !p.startsWith('.claude-plugin/')) problems.push(`${p}: nested .claude-plugin`);
    if (!IMAGE_EXT.test(p)) textBytes += statSync(join(dir, f)).size;
    if (p.endsWith('SKILL.md')) {
      const fm = readFileSync(join(dir, f), 'utf8').match(/^---\n([\s\S]*?)\n---\n/);
      if (!fm) problems.push(`${p}: no YAML front matter`);
      else for (const line of fm[1].split('\n')) {
        const v = line.slice(line.indexOf(':') + 1).trim();
        // plain YAML scalars can't hold ": " or " #", nor start with a YAML indicator
        if (!/^(name|description):/.test(line) || /: | #/.test(v) || /^[-?:,\[\]{}#&*!|>'"%@`]/.test(v)) problems.push(`${p}: front matter line is not valid plain YAML: ${line.slice(0, 80)}`);
      }
    }
    if (p.endsWith('.md') || p.endsWith('.json')) {
      readFileSync(join(dir, f), 'utf8').split('\n').forEach((line, i) => {
        const m = line.match(FORBIDDEN_TEXT);
        if (m) problems.push(`${p}:${i + 1}: "${m[0]}" (runs, installs or fetches something): ${line.trim().slice(0, 100)}`);
      });
    }
  }
  if (textBytes > 500 * 1024) problems.push(`non-image files hold ${textBytes} bytes (max 500 KiB)`);
  const m = JSON.parse(readFileSync(join(dir, '.claude-plugin', 'plugin.json'), 'utf8'));
  for (const k of Object.keys(m)) if (!MANIFEST_FIELDS.has(k)) problems.push(`plugin.json: field "${k}" not allowed`);
  return problems;
}

const target = join(root, 'plugin');
if (check) {
  const tmp = join(tmpdir(), `appdimens-plugin-${process.pid}`);
  build(tmp);
  const a = files(tmp), b = files(target);
  const stale = a.length !== b.length || a.some((f, i) => f !== b[i] || !readFileSync(join(tmp, f)).equals(readFileSync(join(target, f))));
  rmSync(tmp, { recursive: true, force: true });
  if (stale) {
    console.error('plugin/ is stale: run node scripts/build-plugin.mjs');
    process.exit(1);
  }
  const problems = policy(target);
  if (problems.length) {
    console.error(`plugin/ breaks the directory policy:\n  ${problems.join('\n  ')}`);
    process.exit(1);
  }
  console.log(`plugin/ up to date (${b.length} files)`);
} else {
  build(target);
  const f = files(target);
  const big = f.filter((x) => !x.endsWith('.png') && statSync(join(target, x)).size > 256 * 1024);
  const problems = policy(target);
  if (problems.length) {
    console.error(`plugin/ breaks the directory policy:\n  ${problems.join('\n  ')}`);
    process.exit(1);
  }
  if (f.length > 512 || big.length) {
    console.error(`plugin/ breaks the directory limits: ${f.length} files, too large: ${big.join(', ')}`);
    process.exit(1);
  }
  console.log(`wrote plugin/ (${f.length} files)`);
}
