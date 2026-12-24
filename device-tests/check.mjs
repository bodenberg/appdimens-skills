#!/usr/bin/env node
// Compares what a real device measured with what the kit promises.
//   node device-tests/check.mjs <log files…>
// The device tests print one JSON object per line after "ADRESULT ":
//   token   { platform, w, h, dpi, token, base, value, tol? }   value of 16.asdp on that screen, in dp / pt
//   xml     { platform, w, h, xml, base, value }                @dimen/_16sdp in dp
//   custom  { platform, w, h, custom, base, value }             16.cdp(strategy) of the project's strategies JSON
//   layout  { platform, w, h, screen, name, design, value, tol? }  size of a node drawn from the example
import { readFileSync } from 'node:fs';
import { loadStrategiesFile } from '../tools/appdimens-kit/lib/custom.mjs';
import { PREFIX, W0, factorFor, xmlBucket } from '../tools/appdimens-kit/lib/factors.mjs';

// asdp → [auto, s, false]; hdp → [scaled, h, false]; sdpa → [scaled, s, true]
const TOKENS = {};
for (const [strategy, p] of Object.entries(PREFIX))
  for (const axis of ['s', 'h', 'w'])
    for (const unit of ['dp', 'sp'])
      for (const a of ['', 'a']) TOKENS[`${p}${axis}${unit}${a}`] = [strategy, axis, !!a];

const rows = [];
for (const file of process.argv.slice(2))
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const json = /ADRESULT:?\s+(\{.*\})/.exec(line)?.[1];
    if (json) rows.push(JSON.parse(json));
  }

const custom = loadStrategiesFile(new URL('./android/app/src/fromSource/assets/appdimens-strategies.json', import.meta.url).pathname).configs;

const summary = new Map();
let failures = 0;
for (const r of rows) {
  const screen = { width: r.w, height: r.h, dpi: r.dpi };
  let expected;
  if (r.token) {
    const [strategy, axis, aspect] = TOKENS[r.token] ?? [];
    if (!strategy) throw new Error(`unknown token ${r.token}`);
    expected = r.base * factorFor(strategy, screen, { axis, aspect });
  } else if (r.xml) {
    const axis = r.xml[0];
    expected = (r.base * xmlBucket(axis === 's' ? Math.min(r.w, r.h) : axis === 'h' ? r.h : r.w, axis)) / W0;
  } else if (r.custom) {
    const device = Math.min(r.w, r.h) >= 600 ? 'tablet' : 'phone';
    expected = r.base * factorFor(`custom:${r.custom}`, { ...screen, device }, { custom });
  } else expected = r.design;
  const ok = Math.abs(r.value - expected) <= (r.tol ?? 0.02);
  const key = `${r.platform} · ${r.w}×${r.h}`;
  const s = summary.get(key) ?? { token: 0, xml: 0, layout: 0, bad: [] };
  s[r.token || r.custom ? 'token' : r.xml ? 'xml' : 'layout']++;
  if (!ok) {
    failures++;
    s.bad.push(`${r.token ?? r.xml ?? r.custom ?? `${r.screen}/${r.name}`}(${r.base ?? r.design}): device ${r.value}, kit ${expected.toFixed(3)}`);
  }
  summary.set(key, s);
}

const github = !!process.env.GITHUB_ACTIONS;
for (const [key, s] of summary) {
  const line = `${key}: ${s.token} tokens, ${s.xml} XML resources, ${s.layout} layout sizes, ${s.bad.length} differences`;
  console.log(github ? `::${s.bad.length ? 'error' : 'notice'} title=Device results::${line}${s.bad.map((b) => `%0A${b}`).join('')}` : [line, ...s.bad].join('\n  '));
}
if (!rows.length) {
  console.log(`${github ? '::error::' : ''}no ADRESULT line found: the device tests did not run`);
  process.exit(2);
}
process.exit(failures ? 1 : 0);
