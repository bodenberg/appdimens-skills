import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { classify, mathPx, nameFor, parseTokens, toPx } from '../lib/tokens.mjs';
import { detectDesignSources, detectTargets } from '../lib/project.mjs';

const kit = join(dirname(fileURLToPath(import.meta.url)), '..', 'cli.mjs');
const make = (files) => {
  const d = mkdtempSync(join(tmpdir(), 'adt-'));
  for (const [rel, body] of Object.entries(files)) {
    mkdirSync(dirname(join(d, rel)), { recursive: true });
    writeFileSync(join(d, rel), typeof body === 'string' ? body : JSON.stringify(body));
  }
  return d;
};
const cli = (cwd, ...args) => spawnSync(process.execPath, [kit, ...args], { cwd, encoding: 'utf8' });
const sizes = (r) => Object.fromEntries(r.tokens.map((t) => [t.name, [t.value, t.kind]]));
const parse = (doc, opts) => parseTokens(JSON.stringify(doc), opts);

test('lengths: px, rem, dp, DTCG objects; anything else is not a length', () => {
  assert.deepEqual([toPx('16px'), toPx('1rem'), toPx('1rem', 10), toPx(8), toPx({ value: 0.5, unit: 'rem' }), toPx('.5rem')], [16, 16, 10, 8, 8, 8]);
  assert.deepEqual([toPx('50%'), toPx('1em'), toPx('{a.b}'), toPx('4 * 2')], [null, null, null, null]);
});

test('classify: what scales, what stays fixed, what is not a size', () => {
  assert.equal(classify('radius.md', undefined, 8).kind, 'radius');
  assert.equal(classify('radius.full', undefined, 9999).kind, 'fixed');
  assert.equal(classify('border.width', undefined, 1).kind, 'fixed');
  assert.equal(classify('font.size.body', undefined, 16).kind, 'text');
  assert.equal(classify('card-title-gap', undefined, 8).kind, 'space');
  assert.equal(classify('line-height-body', undefined, 24).kind, 'skip');
  assert.equal(classify('breakpoint.md', undefined, 768).kind, 'skip');
});

test('W3C / DTCG tokens: inherited $type, aliases, JSON pointers, $extends, circular references', () => {
  const r = parse({
    spacing: { $type: 'dimension', md: { $value: { value: 16, unit: 'px' } }, card: { $value: '{spacing.md}' }, ptr: { $ref: '#/spacing/md' } },
    dense: { $extends: '{spacing}', md: { $value: { value: 12, unit: 'px' } } },
    text: { body: { $type: 'typography', $value: { fontSize: { value: 1, unit: 'rem' }, lineHeight: 1.5 } } },
    color: { brand: { $type: 'color', $value: '#f00' } },
    loop: { $type: 'dimension', a: { $value: '{loop.b}' }, b: { $value: '{loop.a}' } },
    untyped: { $value: 4 },
  });
  assert.equal(r.format, 'dtcg');
  const s = sizes(r);
  assert.deepEqual(s['spacing.md'], [16, 'space']);
  assert.deepEqual(s['spacing.card'], [16, 'space']);
  assert.deepEqual(s['spacing.ptr'], [16, 'space']);
  assert.deepEqual(s['dense.md'], [12, 'space']);
  assert.deepEqual(s['text.body.fontSize'], [16, 'text']);
  assert.ok(!Object.keys(s).some((k) => k.startsWith('color')));
  assert.match(r.skipped.find((k) => k.name === 'loop.a').reason, /circular/);
  assert.match(r.skipped.find((k) => k.name === 'untyped').reason, /\$type/);
});

test('Tokens Studio, plain JSON, Pencil and CSS / Tailwind v4', () => {
  const studio = sizes(parse({ core: { space: { sm: { value: '8', type: 'spacing' } }, card: { value: '{space.sm}', type: 'spacing' }, bw: { value: '1', type: 'borderWidth' } } }));
  assert.deepEqual(studio['core.card'], [8, 'space']);
  assert.equal(studio['core.bw'][1], 'fixed');
  assert.deepEqual(sizes(parse({ spacing: { 4: 16 }, version: 2 })), { 'spacing.4': [16, 'space'] });
  const pen = parse({ children: [], variables: { gap: { type: 'number', value: [{ value: 12 }, { value: 8, theme: { density: 'compact' } }] }, ink: { type: 'color', value: '#000' } } });
  assert.equal(pen.format, 'pencil');
  assert.deepEqual(sizes(pen), { gap: [12, 'space'] });
  const css = parseTokens('@theme { --spacing: 0.25rem; --text-sm: .875rem; --card: var(--spacing); --hero: clamp(1rem, 4vw, 2rem); } @media (min-width: 600px) { :root { --spacing: 1rem } }', { ext: '.css' });
  assert.deepEqual(sizes(css), { spacing: [4, 'space'], 'text-sm': [14, 'text'], card: [4, 'space'] });
  assert.equal(css.skipped[0].name, 'hero');
});

test('token math, as the official Tokens Studio / Style Dictionary transforms resolve it', () => {
  assert.deepEqual(['4 * 2', '(16px + 0.5rem) / 2', '-(2 - 6)', '10 - 2 - 3', '0 4px', '4 *', '100% - 4', '1/0', '16'].map((t) => mathPx(t)), [8, 12, 4, 5, null, null, null, null, null]);
  const r = parse({ core: {
    base: { value: '4', type: 'spacing' }, md: { value: '{base} * 4', type: 'spacing' }, lg: { value: '{md} + {base}', type: 'spacing' }, ref: { value: '{lg}', type: 'spacing' },
    a: { value: '{b} * 2', type: 'spacing' }, b: { value: '{a} + 1', type: 'spacing' }, no: { value: '{gone} * 2', type: 'spacing' },
  } });
  assert.deepEqual(sizes(r), { 'core.base': [4, 'space'], 'core.md': [16, 'space'], 'core.lg': [20, 'space'], 'core.ref': [20, 'space'] });
  assert.deepEqual(r.skipped.map((k) => k.reason.split(' ')[0]), ['circular', 'circular', 'unknown']);
});

test('Penpot token export (written by Penpot 2.18): sets, themes, metadata', () => {
  const t = ($type, $value) => ({ $value, $type, $description: '' });
  const r = parse({
    core: {
      spacing: { md: t('spacing', '16') }, card: { padding: t('spacing', '{spacing.md}') }, radius: { lg: t('borderRadius', '12') }, text: { body: t('fontSizes', '14') },
      avatar: { size: t('sizing', '40') }, border: { hairline: t('borderWidth', '1') }, gutter: t('dimension', '1.5rem'),
    },
    $themes: [],
    $metadata: { tokenSetOrder: ['core'], activeThemes: [], activeSets: ['core'] },
  });
  assert.deepEqual(sizes(r), {
    'core.spacing.md': [16, 'space'], 'core.card.padding': [16, 'space'], 'core.radius.lg': [12, 'radius'], 'core.text.body': [14, 'text'],
    'core.avatar.size': [40, 'space'], 'core.border.hairline': [1, 'fixed'], 'core.gutter': [24, 'space'],
  });
});

const FIGMA = {
  meta: {
    variableCollections: { c: { modes: [{ modeId: '1', name: 'Phone' }, { modeId: '2', name: 'Tablet' }], defaultModeId: '1' } },
    variables: {
      a: { id: 'a', name: 'space/md', resolvedType: 'FLOAT', variableCollectionId: 'c', scopes: ['GAP'], valuesByMode: { 1: 16, 2: 24 } },
      b: { id: 'b', name: 'card/pad', resolvedType: 'FLOAT', variableCollectionId: 'c', scopes: ['ALL_SCOPES'], valuesByMode: { 1: { type: 'VARIABLE_ALIAS', id: 'a' }, 2: { type: 'VARIABLE_ALIAS', id: 'a' } } },
      s: { id: 's', name: 'line', resolvedType: 'FLOAT', variableCollectionId: 'c', scopes: ['STROKE_FLOAT'], valuesByMode: { 1: 1, 2: 1 } },
      x: { id: 'x', name: 'far', resolvedType: 'FLOAT', variableCollectionId: 'c', scopes: [], valuesByMode: { 1: { type: 'VARIABLE_ALIAS', id: 'zz' } } },
    },
  },
};
test('Figma variables: scopes, modes and aliases', () => {
  const phone = parse(FIGMA);
  assert.deepEqual(phone.modes, ['Phone', 'Tablet']);
  assert.deepEqual(sizes(phone), { 'space/md': [16, 'space'], 'card/pad': [16, 'space'], line: [1, 'fixed'] });
  assert.equal(phone.skipped[0].name, 'far');
  assert.deepEqual(sizes(parse(FIGMA, { mode: 'tablet' }))['card/pad'], [24, 'space']);
});

test('names follow the target language', () => {
  assert.deepEqual(['dot', 'web', 'xml'].map((s) => nameFor('spacing.cardGap', s)), ['spacingCardGap', '--spacing-card-gap', 'spacing_card_gap']);
  assert.equal(nameFor('4', 'dot'), 'size4');
});

test('CLI tokens: base screen from flags or config, every syntax, clear failures', () => {
  const tokens = { spacing: { md: 16 }, 'font-size': { body: 16 }, border: { width: 1 } };
  const d = make({ 'tokens.json': tokens, 'figma.json': FIGMA, 'bad.json': '{' });
  const run = (...a) => cli(d, 'tokens', ...a);
  const kt = run('tokens.json', '--device', 'medium-phone', '--strategy', 'auto').stdout;
  assert.match(kt, /spacingMd = 11\.68\.asdp/);
  assert.match(kt, /fontSizeBody = 11\.68\.assp/);
  assert.match(kt, /borderWidth = 1 +\/\/ ad:fixed/);
  assert.match(run('tokens.json', '--device', 'medium-phone', '--syntax', 'web').stdout, /--spacing-md: 11\.68sdp;/);
  assert.match(run('tokens.json', '--device', 'medium-phone', '--syntax', 'rn').stdout, /sdp\(11\.68\)/);
  assert.match(run('tokens.json', '--device', 'medium-phone', '--syntax', 'xml').stdout, /<dimen name="spacing_md">@dimen\/_12sdp/);
  assert.equal(JSON.parse(run('figma.json', '--device', '800x1280', '--mode', 'Tablet', '--json').stdout).tokens[0].value, 24);
  for (const [args, re] of [
    [['tokens.json'], /--device/],
    [['tokens.json', '--device', '1080x2400'], /PHYSICAL PIXELS/],
    [['missing.json', '--device', 'medium-phone'], /file not found/],
    [['bad.json', '--device', 'medium-phone'], /bad\.json/],
    [['figma.json', '--device', 'medium-phone', '--mode', 'Watch'], /Phone, Tablet/],
  ]) {
    const r = run(...args);
    assert.notEqual(r.status, 0, args.join(' '));
    assert.match(r.stdout + r.stderr, re);
  }
  const p = make({
    'tokens.json': tokens,
    'appdimens.config.json': { targets: [{ platform: 'web', library: 'webdimens' }], formFactors: ['phone', 'tablet'], strategy: { layout: 'auto', text: 'fluid' }, design: { source: 'penpot', baseScreen: { width: 390, height: 844, unit: 'css-px', orientation: 'portrait', fontScale: 1 }, normalization: 'match-base' } },
  });
  const r = cli(p, 'tokens', 'tokens.json');
  assert.match(r.stdout, /--spacing-md: 12\.31asdp;/, r.stderr);
  assert.match(r.stdout, /--font-size-body: [\d.]+fssp;/);
  assert.match(cli(p, 'normalize', '16').stdout, /12\.5asdp/, 'normalize uses the contract too');
  const bare = (formFactors) => make({ 'appdimens.config.json': { targets: [{ platform: 'web', library: 'webdimens' }], formFactors, design: { source: 'figma', baseScreen: { width: 390, height: 844, unit: 'css-px', orientation: 'portrait', fontScale: 1 }, normalization: 'match-base' } } });
  assert.match(cli(bare(['phone', 'tablet']), 'normalize', '16').stdout, /asdp/, 'no strategy, phone + tablet: auto');
  assert.doesNotMatch(cli(bare(['phone']), 'normalize', '16').stdout, /asdp/, 'no strategy, phone only: scaled');
});

test('detect: shells, templates, other languages and design sources', () => {
  const of = (files) => detectTargets(make(files)).map((t) => t.platform).sort();
  const pkg = (...names) => ({ dependencies: Object.fromEntries(names.map((n) => [n, '1'])) });
  const host = { 'android/app/build.gradle': 'plugins { id "com.android.application" }', 'ios/App.xcodeproj/project.pbxproj': 'x' };
  assert.deepEqual(of({ 'package.json': pkg('@capacitor/core', 'vue'), ...host }), ['web'], 'generated hosts are not targets');
  assert.deepEqual(of({ 'package.json': pkg('react-native'), ...host }), ['react-native']);
  assert.deepEqual(of({ 'pubspec.yaml': 'dependencies:\n  flutter:\n    sdk: flutter\n', ...host }), ['flutter']);
  assert.deepEqual(of({ 'package.json': pkg('react-native'), 'android/app/build.gradle': 'plugins { id "com.android.application" }\nimplementation "io.github.bodenberg:appdimens-dynamic:3.2.0"' }), ['android-views', 'react-native'], 'a host with its own AppDimens UI stays');
  assert.deepEqual(of({ 'package.json': pkg('electron') }), ['web']);
  assert.deepEqual(of({ 'src-tauri/Cargo.toml': '[dependencies]\ntauri = "2"\n' }), ['web']);
  assert.deepEqual(of({ 'Cargo.toml': '[dependencies]\neframe = "0.30"\n' }), ['other']);
  assert.deepEqual(of({ 'Cargo.toml': '[dependencies]\ngtk4 = "0.9"\n' }), ['gtk']);
  assert.deepEqual(of({ 'Cargo.toml': '[dependencies]\nserde = "1"\n' }), []);
  assert.deepEqual(of({ 'go.mod': 'require fyne.io/fyne/v2 v2.5.0' }), ['other']);
  assert.deepEqual(of({ 'oh-package.json5': '{ "modelVersion": "5.0.0" }' }), ['other']);
  assert.deepEqual(of({ 'pom.xml': '<groupId>org.openjfx</groupId>' }), ['other']);
  assert.deepEqual(of({ 'App.csproj': '<Project Sdk="Microsoft.NET.Sdk"><PackageReference Include="Avalonia" /></Project>' }), ['dotnet-desktop']);
  assert.deepEqual(of({ 'App.csproj': '<Project Sdk="Microsoft.NET.Sdk.Web"></Project>', 'Pages/Home.razor': '<p>' }), ['web']);
  assert.deepEqual(of({ 'Api.csproj': '<Project Sdk="Microsoft.NET.Sdk.Web"></Project>' }), [], 'a web API has no UI');
  assert.deepEqual(of({ 'resources/views/home.blade.php': '<div>', 'composer.json': '{}' }), ['web']);
  assert.deepEqual(of({ 'README.md': 'x' }), []);
  const d = make({ 'design/app.pen': { children: [], variables: {} }, 'design/tokens.json': {}, 'ui.sketch': 'x', 'node_modules/a/tokens.json': {} });
  assert.deepEqual(detectDesignSources(d).map((s) => s.source).sort(), ['pencil', 'sketch', 'tokens']);
});
