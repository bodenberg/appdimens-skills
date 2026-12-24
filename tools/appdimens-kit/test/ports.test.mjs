// The ports in skills/appdimens-any-platform/references/ports.md must give the kit's numbers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STRATEGIES, factorFor } from '../lib/factors.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const md = readFileSync(join(here, '../../../skills/appdimens-any-platform/references/ports.md'), 'utf8');
const block = (lang) => new RegExp('```' + lang + '\\n([\\s\\S]*?)```').exec(md)[1];

const SCREENS = [[300, 533, 160], [411, 914, 420], [1280, 800, 320], [480, 480, 160], [200, 300, 160], [2560, 1440, 109]];
const CASES = SCREENS.flatMap(([width, height, dpi]) => STRATEGIES.flatMap((name) => ['s', 'h', 'w'].flatMap((axis) => [false, true].map((aspect) => ({ width, height, dpi, name, axis, aspect })))));

/** Compiles and runs the port; it prints one factor per case, in order. */
function compare(t, dir, steps) {
  let out = '';
  for (const [cmd, ...args] of steps) {
    const r = spawnSync(cmd, args, { cwd: dir, encoding: 'utf8', env: { ...process.env, GOFLAGS: '-mod=mod', GOTOOLCHAIN: 'local' } });
    if (r.error?.code === 'ENOENT') return t.skip(`${cmd} is not installed`);
    assert.equal(r.status, 0, r.stderr);
    out = r.stdout;
  }
  const got = out.trim().split('\n').map(Number);
  assert.equal(got.length, CASES.length);
  CASES.forEach((c, i) => {
    const want = factorFor(c.name, c, { axis: c.axis, aspect: c.aspect });
    assert.ok(Math.abs(got[i] - want) < 1e-6, `${JSON.stringify(c)}: ${got[i]} instead of ${want}`);
  });
}
const tmp = () => mkdtempSync(join(tmpdir(), 'adp-'));

test('vector table is the output of `vectors`', () => {
  const r = spawnSync(process.execPath, [join(here, '..', 'cli.mjs'), 'vectors'], { encoding: 'utf8' });
  assert.ok(md.includes(r.stdout.trim()), 'run: cli.mjs vectors, and paste it into ports.md');
});

test('Go port', (t) => {
  const dir = tmp();
  writeFileSync(join(dir, 'go.mod'), 'module port\n\ngo 1.21\n');
  const lines = CASES.map((c) => `\tfmt.Printf("%.12f\\n", Metrics{${c.width}, ${c.height}, 1, ${c.dpi}}.Factor("${c.name}", '${c.axis}', ${c.aspect}))`).join('\n');
  writeFileSync(join(dir, 'main.go'), `${block('go').replace('package appdimens', 'package main').replace('import "math"', 'import (\n\t"fmt"\n\t"math"\n)')}\nfunc main() {\n${lines}\n}\n`);
  compare(t, dir, [['go', 'run', '.']]);
});

test('Rust port', (t) => {
  const dir = tmp();
  const axis = { s: 'Smallest', h: 'Height', w: 'Width' };
  const lines = CASES.map((c) => `    println!("{:.12}", Metrics { w: ${c.width}.0, h: ${c.height}.0, font_scale: 1.0, dpi: ${c.dpi}.0 }.factor(Strategy::${c.name[0].toUpperCase()}${c.name.slice(1)}, Axis::${axis[c.axis]}, ${c.aspect}));`).join('\n');
  writeFileSync(join(dir, 'main.rs'), `${block('rust')}\nfn main() {\n${lines}\n}\n`);
  compare(t, dir, [['rustc', '--edition', '2021', '-A', 'dead_code', 'main.rs', '-o', 'port'], [join(dir, 'port')]]);
});

test('Java port', (t) => {
  const dir = tmp();
  const lines = CASES.map((c) => `    p(new AppDimensMetrics(${c.width}, ${c.height}, 1, ${c.dpi}).factor("${c.name}", '${c.axis}', ${c.aspect}));`).join('\n');
  writeFileSync(join(dir, 'AppDimensMetrics.java'), block('java'));
  writeFileSync(join(dir, 'Main.java'), `public class Main {\n  static void p(double v) { System.out.println(String.format(java.util.Locale.ROOT, "%.12f", v)); }\n  public static void main(String[] a) {\n${lines}\n  }\n}\n`);
  compare(t, dir, [['javac', 'AppDimensMetrics.java', 'Main.java'], ['java', '-cp', dir, 'Main']]);
});
