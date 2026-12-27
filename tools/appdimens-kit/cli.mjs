#!/usr/bin/env node
// appdimens-kit — helpers for AI agents (and humans) implementing AppDimens layouts.
import { formatText, lintFiles } from './lib/lint.mjs';
import { AXIS_STRATEGIES, PREFIX, STRATEGIES, compareOverride, factorFor, normalize, percentOf, resolveStrategy, themeScale } from './lib/factors.mjs';
import { detectDesignSources, detectTargets, findProject } from './lib/project.mjs';
import { ConfigError, loadConfig, validateIntents } from './lib/config.mjs';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { devices, findDevice, looksLikePhysicalPx, parseSize } from './lib/devices.mjs';
import { scanBaseHints, summarizeHints } from './lib/basehints.mjs';
import { nameFor, readTokens } from './lib/tokens.mjs';
import { FORMULA_ID, formulaConfigs, isCustom, isValueDependent, loadStrategiesFile, projectStrategies, resolveCustom } from './lib/custom.mjs';

const USAGE = `appdimens-kit

  detect [dir] [--json]
      Platform targets + AppDimens library per target, and evidence of the BASE SCREEN the
      existing screens were built/previewed on (Compose @Preview devices, SwiftUI preview
      devices, flutter_screenutil designSize, design-width constants, test viewports, Figma /
      Pencil frames), and the design and token files in the project.

  devices [--platform android|apple|web] [--json]
      Base-screen catalog (logical size in dp / pt / CSS px, density).

  normalize <screen> [--strategy <name>] [--axis s|h|w] [--aspect] [--text] [--xml]
            [--theme] [--space w|h|sw] [--rounding <step>] [--json] <values…>
      Converts values measured on the base screen (design values, or dp/pt that existing
      code was tuned with) into AppDimens base values that look the same on that screen:
        base = (value ÷ density) ÷ factor(strategy, base screen)
      <screen>    --device <id|WxH>  or  --frame <w> --height <h>
                  (default: base screen and strategy of appdimens.config.json)
                  --runtime-height <h>  height the platform reports to the library (system bars)
                  --density <d>  the screen is in PHYSICAL px (1080×2400 at 2.625 → 411×914 dp)
                  --logical      the screen is already logical (silences the px check)
                  --dpi <dpi>    for the density strategy (default: catalog density × 160)
                  --font-scale <f>  text was measured at this font scale (with --text)
      --strategy  scaled (default) auto percent power fluid interpolated logarithmic
                  diagonal perimeter fit fill density · custom:<id> (a project strategy:
                  customStrategies.file of appdimens.config.json, or --custom <file>)
      --formula   "<text>" instead of --strategy: the simplest custom strategy, the formula is
                  the value (e.g. "base * pow(sw / 360, 0.8)"); must be shaped base * (…) here
      --class     device class of the base screen for custom rules (phone tablet desktop tv
                  watch car vr; default: from the catalog entry / size)
      --axis      s (sdp/ssp, smallest side, default) · h (hdp/hsp) · w (wdp/wsp) — single-axis strategies only
      --aspect    the "a" suffix (sdpa…), which depends on the aspect ratio
      --text      sp kind (ssp…)
      --xml       Android XML resources: integer names, factor = resource bucket ÷ 300
      --theme     theme scale: exact (0.01) base values named by the design number
      --space     literal percentages instead (spaceW / spaceH / spaceSw)
      --syntax    output syntax: kotlin|swift|dart (16.sdp, default) · web (16sdp) · rn (sdp(16));
                  defaults to the platform of appdimens.config.json found from the current folder

  tokens <file> [<screen>] [--strategy <name>] [--text-strategy <name>] [--mode <name>]
         [--rem 16] [--syntax kotlin|web|rn|xml] [--json]
      Converts a whole design-token file into theme values for the base screen. Reads W3C design
      tokens (DTCG), Tokens Studio / Style Dictionary JSON, Figma variables (REST response),
      Pencil .pen variables, CSS / SCSS custom properties (Tailwind v4 @theme) and plain JSON
      scales. Borders, shadows and pill radii stay fixed; line heights, weights, opacity and
      breakpoints are listed as skipped, each with the reason. Strategies default to the config.

  vectors [--devices <id|WxH>,…] [--json]
      Factor of every strategy on several screens: the numbers a port of the formulas to another
      language must reproduce (appdimens-any-platform).

  compare --device <phone> --tablet <id|WxH> --phone-value <v> --tablet-value <v>
          [--strategy <name>] [--axis s|h|w] [--xml]
      Existing tablet override (values-sw600dp, if (isTablet)…): after migrating, does the
      strategy already produce it? → delete-override, or keep-as-adapt with its base value.

  lint [--json] [--force] [--config <appdimens.config.json>] <files or dirs…>
      Flags fixed literals that should scale, strategy units without their import/module,
      obsolete APIs, invalid XML resources, JS-only web units in CSS and mixed .NET families.
      Files outside an AppDimens project are skipped unless --force. Exit 1 on errors.

  custom check [file] [--json]
      Checks a custom strategies JSON (schemas/custom-strategy.schema.json + the engine:
      extends, cycles, free-form expressions, bounds). Default: customStrategies.file.
  custom explain <id> [--custom <file>] --devices <id|WxH>,… [--class <c>] [--values 16,24]
  custom explain --formula "<text>" --devices <id|WxH>,… [--values 16,24]
      Factor, matched rules and resolved values of one strategy (or of a text formula, the
      simplest form: cdp(16, "base * pow(sw / 360, 0.8)")) on several screens — the same
      numbers every AppDimens platform produces.

  validate [appdimens.config.json] [--intent <file.json>…] [--json]
      Checks the project contract against schemas/appdimens.config.schema.json (plus
      platform ↔ library pairs, customStrategies file / ids / custom:<id> uses), or layout-intent sheets (an object or an array) against
      schemas/layout-intent.schema.json. Default: the config found from the current folder.
      Exit 0 valid · 1 invalid.

  Every command that reads appdimens.config.json (lint, normalize without --syntax, detect)
  stops with exit 2 when it fails validation: an invalid contract is never used.
`;

const BOOLEAN = ['json', 'force', 'help', 'aspect', 'text', 'xml', 'theme', 'logical'];
function parseFlags(args) {
  const flags = {};
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith('--')) {
      const name = a.slice(2);
      if (BOOLEAN.includes(name)) flags[name] = true;
      else flags[name] = args[++i];
    } else rest.push(a);
  }
  return { flags, rest };
}

const out = (s) => process.stdout.write(s + '\n');
const fail = (s) => {
  process.stderr.write(s + '\n');
  process.exit(2);
};
const fmt = (n) => (n === undefined ? '?' : Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2))));

function screenFrom(flags, flag = 'device') {
  const q = flags[flag];
  if (q) {
    const d = findDevice(q) || (parseSize(q) && { ...parseSize(q), name: q });
    if (!d) fail(`unknown screen "${q}". Run "devices" for the list, or pass WxH.`);
    return { width: d.width, height: d.height, name: d.name, density: d.density, device: classOf(d) };
  }
  if (flag !== 'device') return null;
  if (!flags.frame) {
    const config = projectConfig(process.cwd());
    const b = config?.targets?.[0]?.baseScreen ?? config?.design?.baseScreen;
    if (b?.unit === 'px') fail(`the base screen of appdimens.config.json is a reference resolution (${b.width}×${b.height} px).\n` +
      'In games REFERENCE mode the design value is already the token value: sdp(48), no conversion.\n' +
      'For dp tokens (Android, Compose HUD) pass the phone the game is tuned on: --device <id|WxH in dp>.');
    // height = what the library reads at run time, when the contract states it
    if (b) return { width: b.width, height: b.runtimeHeight ?? b.height, name: `${b.name ?? b.id ?? 'appdimens.config.json'} (config)`, density: b.density ?? (b.dpi ? b.dpi / 160 : undefined), fromConfig: true, device: classOf(b) };
  }
  return { width: Number(flags.frame), height: flags.height ? Number(flags.height) : undefined, name: null };
}

/** Device class a catalog screen stands for (custom strategy rules). */
function classOf(d) {
  if (d.class) return d.class;
  const id = String(d.id ?? d.name ?? '');
  if (/desktop|laptop|web-1366|web-fhd/.test(id)) return 'desktop';
  return Math.min(d.width, d.height ?? d.width) >= 600 ? 'tablet' : 'phone';
}

/** Custom strategies for --strategy custom:<id>: --custom <file>, else the project's customStrategies. */
function customStrategiesFor(flags) {
  if (flags.formula !== undefined) {
    try {
      return formulaConfigs(flags.formula);
    } catch (e) {
      fail(`--formula: ${e.message}`);
    }
  }
  let loaded;
  if (flags.custom) loaded = loadStrategiesFile(flags.custom);
  else {
    const p = findProject(process.cwd());
    if (p.configErrors?.length) fail(new ConfigError(p.configPath, p.configErrors).message + '\nFix it (or run: validate) before continuing.');
    loaded = projectStrategies(p.config, p.configPath);
  }
  if (!loaded) fail('custom strategies: pass --custom <file> or declare customStrategies.file in appdimens.config.json.');
  if (loaded.errors.length) fail(`${loaded.file} is invalid:\n${loaded.errors.map((e) => `  ${e.path}: ${e.message}`).join('\n')}`);
  return loaded.configs;
}

/** The project's validated config (or null when there is none); exits 2 when it is invalid. */
function projectConfig(dir) {
  const p = findProject(dir);
  if (p.configErrors?.length) fail(new ConfigError(p.configPath, p.configErrors).message + '\nFix it (or run: validate) before continuing.');
  return p.config;
}

/** Without a screen flag the contract decides everything: its base screen and its strategy. */
function contractStrategy(flags, screen) {
  if (!screen.fromConfig || flags.xml || flags.space) return undefined;
  const { strategy: s, formFactors = [] } = projectConfig(process.cwd());
  // No strategy in the contract: the core skill's rule, auto as soon as the app isn't phone-only.
  return (flags.text ? s?.text : undefined) ?? s?.layout ?? (formFactors.some((f) => f !== 'phone') ? 'auto' : undefined);
}

const syntaxOf = (p) => (/^(web|css)$/.test(p) ? 'web' : /^(rn|react-native)$/.test(p) ? 'rn' : 'dot');

const [command, ...args] = process.argv.slice(2);
const { flags, rest } = parseFlags(args);

if (!command || command === 'help' || command === '--help' || flags.help) {
  process.stdout.write(USAGE);
  process.exit(0);
}

if (command === 'lint') {
  if (!rest.length) fail('lint: pass at least one file or directory.');
  let results;
  try {
    results = lintFiles(rest, { force: !!flags.force, configPath: flags.config });
  } catch (e) {
    if (e instanceof ConfigError) fail(`${e.message}\nLint stopped: fix the config first (validate shows the same errors).`);
    throw e;
  }
  const hasErrors = results.some((r) => r.findings.some((f) => f.severity === 'error'));
  if (flags.json) out(JSON.stringify(results, null, 2));
  else out(formatText(results).text);
  process.exit(hasErrors ? 1 : 0);
}

if (command === 'devices') {
  const list = devices.filter((d) => !flags.platform || d.platform === flags.platform || d.platform === 'any');
  if (flags.json) out(JSON.stringify(list, null, 2));
  else {
    out('| id | screen | logical size (as listed) | smallest side | density |');
    out('|---|---|---|---|---|');
    for (const d of list) out(`| ${d.id} | ${d.name} | ${d.width}×${d.height} | ${Math.min(d.width, d.height)} | ${d.density ?? '—'} |`);
  }
  process.exit(0);
}

if (command === 'normalize') {
  const screen = screenFrom(flags);
  if (flags.formula !== undefined && flags.strategy) fail('normalize: pass --formula or --strategy, not both.');
  const strategy = flags.formula !== undefined ? `custom:${FORMULA_ID}` : resolveStrategy(flags.strategy || flags.policy || contractStrategy(flags, screen) || 'scaled');
  const custom = isCustom(strategy) ? customStrategiesFor(flags) : undefined;
  if (flags.formula !== undefined && isValueDependent(custom.get(FORMULA_ID)))
    fail(`normalize --formula: "${flags.formula}" depends on the value itself, so it has no single factor to divide by.
` +
      'Write it as base * (…) with no base / scaled / factor inside the parentheses (e.g. "base * (sw / 360)"), or use custom explain --formula.');
  if (custom && (flags.xml || flags.space || flags.aspect)) fail('normalize: custom strategies own their axis and aspect ratio; --xml, --space and --aspect do not apply.');
  if (flags.class) screen.device = flags.class;
  const axis = flags.axis || 's';
  const density = flags.density ? Number(flags.density) : 1;
  const xml = !!flags.xml;
  // Font sizes are always exact: a 0.5 rounding (16 → 11.5assp = 15.79px) is enough to change line wrapping.
  const rounding = flags.rounding ? Number(flags.rounding) : xml ? 1 : flags.text ? 0.01 : 0.5;
  const dpi = flags.dpi ? Number(flags.dpi) : screen.density ? screen.density * 160 : undefined;
  const fontScale = flags['font-scale'] ? Number(flags['font-scale']) : 1;
  const runtimeHeight = flags['runtime-height'] ? Number(flags['runtime-height']) : undefined;
  const values = rest.map(Number).filter((n) => !Number.isNaN(n));
  if (!screen.width || !values.length) fail('normalize: at least one value and a base screen are required: --device <id>, --frame <w> --height <h>, or design.baseScreen in appdimens.config.json.');
  if (!['s', 'h', 'w'].includes(axis)) fail('normalize: --axis must be s, h or w.');

  // Physical pixels must never produce a usable-looking table.
  if (density === 1 && !flags.logical && !screen.fromConfig && screen.height && looksLikePhysicalPx(screen))
    fail(`normalize: ${screen.width}×${screen.height} looks like PHYSICAL PIXELS (resolution), not dp/pt.\n` +
      'Pass --density (Android 420 dpi = 2.625, 480 dpi = 3, iOS @2x = 2, @3x = 3), or --logical if it really is logical.');

  const warnings = [];
  if (axis !== 's' && !custom && !AXIS_STRATEGIES.has(strategy))
    warnings.push(`${strategy} reads the whole screen and ignores the axis: ${PREFIX[strategy]}hdp / ${PREFIX[strategy]}wdp equal ${PREFIX[strategy]}sdp.`);
  if (fontScale !== 1) warnings.push(`Text measured at font scale ${fontScale}: values were divided by it (ssp multiplies by the user's font scale at runtime).`);
  if (axis === 'h' && !runtimeHeight && AXIS_STRATEGIES.has(strategy))
    warnings.push('Height-based unit: the platform may report a window height without system bars (Android targetSdk ≤ 34). If so, pass --runtime-height.');

  if (flags.space) {
    const rows = percentOf(values, { frame: screen.width, height: runtimeHeight ?? screen.height, of: flags.space, density, rounding });
    if (flags.json) out(JSON.stringify({ space: flags.space, rows, warnings }, null, 2));
    else {
      const name = { w: 'spaceW', h: 'spaceH', sw: 'spaceSw' }[flags.space];
      out(`literal percentage of ${flags.space} (percent strategy module)`);
      out('\n| on base screen | percent | dimen | resolves to on base screen |\n|---:|---:|---|---:|');
      for (const r of rows) out(`| ${fmt(r.design)} | ${fmt(r.percent)} | ${fmt(r.percent)}.${name} | ${fmt(r.resultOnFrame)} |`);
      for (const w of warnings) out(`\n⚠ ${w}`);
    }
    process.exit(0);
  }

  const input = flags.text ? values.map((v) => v / fontScale) : values;
  const opts = { frame: screen.width, height: screen.height, runtimeHeight, strategy, rounding, axis, density, aspect: !!flags.aspect, dpi, xml, custom, device: screen.device };
  let result;
  try {
    result = normalize(input, opts);
  } catch (e) {
    fail(`normalize: ${e.message}`);
  }
  result.warnings = warnings;
  const kindAxis = AXIS_STRATEGIES.has(strategy) || xml ? axis : 's';
  const kind = (flags.text ? { s: 'ssp', h: 'hsp', w: 'wsp' } : { s: 'sdp', h: 'hdp', w: 'wdp' })[kindAxis];
  const customId = custom ? strategy.slice('custom:'.length) : null;
  const unit = custom ? (flags.text ? 'csp' : 'cdp') : `${PREFIX[strategy]}${kind}${flags.aspect ? 'a' : ''}`;
  const xmlName = (b) => `@dimen/_${b < 0 ? `minus${fmt(-b)}` : fmt(b)}${kind}`;
  const platform = flags.syntax || projectConfig(process.cwd())?.targets?.[0]?.platform;
  const syntax = syntaxOf(platform);
  const quoted = flags.formula !== undefined ? (syntax === 'dot' ? JSON.stringify(flags.formula) : `'${String(flags.formula).replace(/[\\']/g, '\\$&')}'`) : '';
  const tok = (b) => flags.formula !== undefined
    ? (syntax === 'dot' ? `${fmt(b)}.${unit}(${quoted})` : `${unit}(${fmt(b)}, ${quoted})`)
    : custom
    ? (syntax === 'web' ? `${fmt(b)}${unit}-${customId}` : syntax === 'rn' ? `${unit}(${fmt(b)}, ${customId})` : `${fmt(b)}.${unit}(${customId})`)
    : (syntax === 'web' ? `${fmt(b)}${unit}` : syntax === 'rn' ? `${unit}(${fmt(b)})` : `${fmt(b)}.${unit}`);

  if (flags.theme) {
    const rows = themeScale(input, opts);
    if (flags.json) {
      out(JSON.stringify({ ...result, theme: rows }, null, 2));
      process.exit(0);
    }
    out(`theme scale · ${strategy}${xml ? ' · XML' : ''} · factor ${result.factor.toFixed(4)} · ${xml ? 'integer' : 'exact (0.01)'} base values, named by the value on the base screen`);
    out('');
    const prefix = flags.text ? 'text' : 'space';
    for (const r of rows)
      out(xml ? `<dimen name="${prefix}_${fmt(r.name).replace('.', '_')}">${xmlName(r.base)}</dimen>  <!-- ${fmt(r.name)} on base → ${fmt(r.resultOnFrame)} -->`
        : syntax === 'web'
          ? `--${prefix}-${fmt(r.name).replace('.', '_')}: ${tok(r.base)};   /* ${fmt(r.name)} on base screen → ${fmt(r.resultOnFrame)} */`
          : `${prefix}${fmt(r.name).replace('.', '_')} = ${tok(r.base)}   // ${fmt(r.name)} on base screen → ${fmt(r.resultOnFrame)}`);
    for (const w of warnings) out(`\n⚠ ${w}`);
    process.exit(0);
  }

  if (flags.json) {
    out(JSON.stringify(result, null, 2));
    process.exit(0);
  }
  out(`base screen ${screen.name ? `${screen.name} ` : ''}${fmt(result.baseDevice.width)}×${fmt(result.baseDevice.height)}` +
    `${density !== 1 ? ` (resolution ÷ density ${density})` : ''}${runtimeHeight ? ' (runtime height)' : ''}` +
    ` · ${flags.formula !== undefined ? `formula ${flags.formula}` : strategy}${flags.aspect ? ' + a' : ''}${custom ? ` (${screen.device ?? 'size-based'} class)` : ` reads ${result.axis === 'screen' ? 'the whole screen' : `axis ${axis} = ${fmt(result.axisLength)}`}`}` +
    `${xml ? ` · XML bucket ${result.xmlBucket}` : ''} · factor ${result.factor.toFixed(4)} · rounding ${rounding}`);
  out('');
  out('| on base screen | AppDimens base | dimen | resolves to on base screen |');
  out('|---:|---:|---|---:|');
  for (const r of result.rows) out(`| ${fmt(r.design)} | ${fmt(r.base)} | ${xml ? xmlName(r.base) : tok(r.base)} | ${fmt(r.resultOnFrame)} |`);
  for (const w of warnings) out(`\n⚠ ${w}`);
  process.exit(0);
}

if (command === 'tokens') {
  const file = rest[0];
  if (!file) fail('tokens: pass a design-token file (.json, .tokens, .pen, .css, .scss).');
  const config = projectConfig(process.cwd());
  const screen = screenFrom(flags);
  if (!screen.width) fail('tokens: --device <id|WxH> (or --frame <w> --height <h>) is required when appdimens.config.json has no baseScreen.');
  const density = flags.density ? Number(flags.density) : 1;
  if (density === 1 && !flags.logical && !screen.fromConfig && screen.height && looksLikePhysicalPx(screen)) fail(`tokens: ${screen.width}×${screen.height} looks like PHYSICAL PIXELS. Pass --density, or --logical if it really is logical.`);
  const rem = flags.rem ? Number(flags.rem) : 16;
  if (!(rem > 0)) fail('tokens: --rem must be a positive number (px of 1rem).');
  let parsed;
  try {
    parsed = readTokens(file, { mode: flags.mode, rem });
  } catch (e) {
    fail(`tokens: ${file}: ${e.code === 'ENOENT' ? 'file not found' : e.message}`);
  }
  if (flags.mode && !parsed.modes.some((m) => m.toLowerCase() === flags.mode.toLowerCase())) fail(`tokens: no mode "${flags.mode}" in ${file}${parsed.modes.length ? ` (has: ${parsed.modes.join(', ')})` : ` (${parsed.format} has no modes)`}.`);
  const target = flags.syntax || config?.targets?.[0]?.platform;
  const xml = !!flags.xml || /^(xml|android-xml)$/.test(target);
  const syntax = xml ? 'xml' : syntaxOf(target);
  const layout = resolveStrategy(flags.strategy || (xml ? 'scaled' : config?.strategy?.layout) || 'scaled');
  const text = resolveStrategy(flags['text-strategy'] || flags.strategy || (xml ? 'scaled' : config?.strategy?.text || config?.strategy?.layout) || 'scaled');
  const convert = (t) => {
    const strategy = t.kind === 'text' ? text : layout;
    const custom = isCustom(strategy) ? customStrategiesFor(flags) : undefined;
    const r = normalize([t.value], { frame: screen.width, height: screen.height, strategy, rounding: xml ? 1 : 0.01, density, dpi: flags.dpi ? Number(flags.dpi) : screen.density ? screen.density * 160 : undefined, xml, custom, device: flags.class || screen.device }).rows[0];
    const kind = t.kind === 'text' ? 'ssp' : 'sdp';
    const id = custom ? strategy.slice('custom:'.length) : null;
    const unit = custom ? (t.kind === 'text' ? 'csp' : 'cdp') : `${PREFIX[strategy]}${kind}`;
    const b = fmt(r.base);
    const token = xml ? `@dimen/_${r.base < 0 ? `minus${fmt(-r.base)}` : b}${kind}`
      : syntax === 'web' ? `${b}${unit}${id ? `-${id}` : ''}`
      : syntax === 'rn' ? `${unit}(${b}${id ? `, ${id}` : ''})`
      : `${b}.${unit}${id ? `(${id})` : ''}`;
    return { base: r.base, token, resultOnFrame: r.resultOnFrame };
  };
  let rows;
  try {
    rows = parsed.tokens.map((t) => {
      const value = t.value / density;
      const zero = value === 0;
      return { ...t, value, id: nameFor(t.name, syntax), ...(t.kind === 'fixed' || zero ? { kind: 'fixed', reason: t.reason ?? 'zero' } : convert(t)) };
    });
  } catch (e) {
    fail(`tokens: ${e.message}`);
  }
  if (xml)
    rows = rows.filter((r) => {
      const ok = r.kind === 'fixed' || (r.base >= (r.kind === 'text' ? 1 : -300) && r.base <= 600 && Math.round(r.base) !== 0);
      if (!ok) parsed.skipped.push({ name: r.name, reason: `${fmt(r.base)} is not an existing @dimen resource (ssp 1…600, sdp -300…600, no 0)` });
      return ok;
    });
  const clashes = rows.filter((r, i) => rows.findIndex((x) => x.id === r.id) !== i).map((r) => r.id);
  if (flags.json) {
    out(JSON.stringify({ file, format: parsed.format, modes: parsed.modes, baseScreen: { width: screen.width / density, height: screen.height ? screen.height / density : undefined }, strategy: { layout, text }, tokens: rows, skipped: parsed.skipped, clashes }, null, 2));
    process.exit(0);
  }
  out(`${file} (${parsed.format}) · base screen ${fmt(screen.width / density)}×${fmt(screen.height ? screen.height / density : undefined)} · layout ${layout} · text ${text}${parsed.modes.length > 1 ? ` · mode ${flags.mode ?? 'default'} of ${parsed.modes.join(', ')}` : ''}\n`);
  if (!rows.length) out('no sizes found.');
  for (const r of rows) {
    const fixed = r.kind === 'fixed';
    if (syntax === 'xml') out(fixed ? `<!-- ${r.id}: ${fmt(r.value)} fixed (${r.reason}) -->` : `<dimen name="${r.id}">${r.token}</dimen>  <!-- ${fmt(r.value)} on base → ${fmt(r.resultOnFrame)} -->`);
    else if (syntax === 'web') out(fixed ? `${r.id}: ${fmt(r.value)}px;   /* ad:fixed ${r.reason} */` : `${r.id}: ${r.token};   /* ${fmt(r.value)} on base screen → ${fmt(r.resultOnFrame)} */`);
    else out(fixed ? `${r.id} = ${fmt(r.value)}   // ad:fixed ${r.reason}` : `${r.id} = ${r.token}   // ${fmt(r.value)} on base screen → ${fmt(r.resultOnFrame)}`);
  }
  if (clashes.length) out(`\n⚠ same name after conversion, rename one: ${[...new Set(clashes)].join(', ')}`);
  if (parsed.skipped.length) out(`\nSkipped\n${parsed.skipped.map((k) => `  ${k.name}: ${k.reason}`).join('\n')}`);
  process.exit(0);
}

if (command === 'vectors') {
  const screens = String(flags.devices ?? 'appdimens-reference,320x568,medium-phone,iphone-15,compose-foldable,medium-tablet,android-tv,web-desktop').split(',').map((q) => {
    const d = findDevice(q.trim()) || parseSize(q.trim());
    if (!d) fail(`unknown screen "${q}". Run "devices" for the list, or pass WxH.`);
    const s = { width: d.width, height: d.height, dpi: (d.density ?? 1) * 160 };
    return { ...s, factors: Object.fromEntries(STRATEGIES.map((n) => [n, factorFor(n, s)])), hdp: factorFor('scaled', s, { axis: 'h' }), wdp: factorFor('scaled', s, { axis: 'w' }), sdpa: factorFor('scaled', s, { aspect: true }), asdpa: factorFor('auto', s, { aspect: true }) };
  });
  if (flags.json) out(JSON.stringify(screens, null, 2));
  else {
    const cols = [...STRATEGIES.filter((n) => n !== 'percent'), 'hdp', 'wdp', 'sdpa', 'asdpa'];
    out(`| screen (dpi) | ${cols.join(' | ')} |\n|---|${cols.map(() => '---:').join('|')}|`);
    for (const s of screens) out(`| ${s.width}×${s.height} (${s.dpi}) | ${cols.map((c) => (s.factors[c] ?? s[c]).toFixed(4)).join(' | ')} |`);
  }
  process.exit(0);
}

if (command === 'compare') {
  const phone = screenFrom(flags);
  const tablet = screenFrom(flags, 'tablet');
  const phoneValue = Number(flags['phone-value']);
  const tabletValue = Number(flags['tablet-value']);
  if (!phone?.width || !tablet || Number.isNaN(phoneValue) || Number.isNaN(tabletValue) || flags['phone-value'] === undefined || flags['tablet-value'] === undefined) fail('compare: --device <phone> --tablet <tablet> --phone-value <v> --tablet-value <v> are required.');
  const strategy = resolveStrategy(flags.strategy || 'scaled');
  let r;
  try {
    r = compareOverride({ phoneValue, tabletValue, phone, tablet, strategy, axis: flags.axis || 's', xml: !!flags.xml, rounding: flags.rounding ? Number(flags.rounding) : flags.xml ? 1 : 0.5 });
  } catch (e) {
    fail(`compare: ${e.message}`);
  }
  if (flags.json) out(JSON.stringify(r, null, 2));
  else {
    out(`${strategy}: base ${fmt(r.base)} → on ${tablet.name ?? 'tablet'} the strategy gives ${fmt(r.strategyOnTablet)}; the override sets ${fmt(r.override)} (${Number.isFinite(r.ratio) ? `×${r.ratio.toFixed(2)}` : 'one side is 0'}).`);
    out(r.verdict === 'delete-override'
      ? 'Verdict: delete-override — the strategy already produces it (within 10 %); keeping it would scale twice.'
      : `Verdict: keep-as-adapt — express it as an adapt value at the breakpoint with base ${fmt(r.adaptBase)}.`);
  }
  process.exit(0);
}

if (command === 'detect') {
  const dir = rest[0] || '.';
  const targets = detectTargets(dir);
  const hints = scanBaseHints([dir]);
  const summary = summarizeHints(hints);
  const declared = projectConfig(dir)?.targets || [];
  const designSources = detectDesignSources(dir);
  if (flags.json) {
    out(JSON.stringify({ declared, targets, designSources, baseScreenHints: summary, hints }, null, 2));
    process.exit(0);
  }
  out('Targets');
  for (const t of declared) out(`  ${String(t.platform).padEnd(16)} ${String(t.library).padEnd(40)} declared in appdimens.config.json`);
  if (!targets.length && !declared.length) out('  none detected: ask the user which platform this is for.');
  for (const t of targets) out(`  ${t.platform.padEnd(16)} ${t.library.padEnd(40)} ${t.evidence}`);
  if (designSources.length) {
    out('\nDesign sources');
    for (const d of designSources) out(`  ${d.source.padEnd(16)} ${d.path}  (${d.note})`);
  }
  out('\nBase screen evidence (screens were built/previewed at)');
  if (!summary.length) out('  none found: use the config, a single unambiguous design frame, or ask.');
  const total = summary.reduce((n, g) => n + g.count, 0);
  for (const g of summary)
    out(`  ${`${fmt(g.width)}×${fmt(g.height)}`.padEnd(12)} ×${g.count} (${Math.round((g.count / total) * 100)} %)  ${g.devices.join(', ') || ''} (${g.kinds.join(', ')})`);
  if (summary.length && summary[0].count / total >= 0.8) out(`  → dominant: ${fmt(summary[0].width)}×${fmt(summary[0].height)} (≥ 80 %): use it as "assumed, unconfirmed".`);
  else if (summary.length > 1) out('  → no dominant size (< 80 %): ask which base the app uses.');
  if (hints.some((h) => h.kind === 'html-device-frame')) out('  note: a prototype device frame was found — subtract its fake status bar / home indicator from the height before height-based conversions.');
  for (const h of hints.filter((x) => x.unknown)) out(`  ? ${h.label} at ${h.file}:${h.line} (not in catalog: check its size)`);
  process.exit(0);
}

if (command === 'custom') {
  const [sub, ...more] = rest;
  if (sub === 'check') {
    const file = more[0];
    let loaded;
    if (file) loaded = loadStrategiesFile(file);
    else {
      const p = findProject(process.cwd());
      loaded = p.config ? projectStrategies(p.config, p.configPath) : null;
      if (!loaded) fail('custom check: pass a file, or run it in a project whose appdimens.config.json declares customStrategies.file.');
    }
    const report = {
      file: loaded.file,
      errors: loaded.errors,
      defaultId: loaded.defaultId,
      strategies: [...loaded.configs.entries()].map(([id, c]) => ({
        id,
        axis: c.axis,
        curve: c.curve.type === 'expression' ? `expression(${c.curve.expression.source})` : c.curve.type,
        ...(c.formula ? { formula: c.formula.source } : {}),
        rules: c.rules.map((r, i) => r.name ?? `#${i}`),
        // A `base * (…)` formula is screen-only (one multiply), like a curve.
        valueDependent: isValueDependent(c),
      })),
    };
    if (flags.json) out(JSON.stringify(report, null, 2));
    else if (report.errors.length) out(`✖ ${report.file}: ${report.errors.length} error(s)\n${report.errors.map((e) => `  ${e.path}: ${e.message}`).join('\n')}`);
    else {
      out(`✔ ${report.file}: ${report.strategies.length} strateg${report.strategies.length === 1 ? 'y' : 'ies'}${report.defaultId ? ` (default: ${report.defaultId})` : ''}`);
      for (const st of report.strategies) out(`  ${st.id.padEnd(16)} ${st.axis.padEnd(14)} ${st.curve}${st.formula ? ` · formula ${st.formula}` : ''}${st.rules.length ? ` · rules ${st.rules.join(', ')}` : ''}${st.valueDependent ? ' · value-dependent (cached lane)' : ''}`);
    }
    process.exit(report.errors.length ? 1 : 0);
  }
  if (sub === 'explain') {
    const id = flags.formula !== undefined ? FORMULA_ID : more[0];
    if (!id || !flags.devices) fail('custom explain: <id> (or --formula "<text>") and --devices <id|WxH>,… are required.');
    const configs = customStrategiesFor(flags);
    const values = String(flags.values ?? '16').split(',').map(Number).filter((n) => !Number.isNaN(n));
    const rows = String(flags.devices).split(',').map((q) => {
      const d = findDevice(q.trim()) || (parseSize(q.trim()) && { ...parseSize(q.trim()), name: q.trim() });
      if (!d) fail(`unknown screen "${q}". Run "devices" for the list, or pass WxH.`);
      const screen = { width: d.width, height: d.height, density: d.density, device: flags.class || classOf(d) };
      let r;
      try {
        r = resolveCustom(`custom:${id}`, screen, configs);
      } catch (e) {
        fail(`custom explain: ${e.message}`);
      }
      return { screen: d.name ?? q, width: d.width, height: d.height, device: screen.device, factor: r.valueFactor, rules: [...r.appliedRules], values: values.map((v) => ({ base: v, dp: r.scale(v), spDp: r.scaleSpDp(v) })), explain: r.explain(id) };
    });
    if (flags.json) out(JSON.stringify(rows, null, 2));
    else {
      out(`| screen | class | factor | rules | ${values.map((v) => `${fmt(v)} →`).join(' | ')} |`);
      out(`|---|---|---:|---|${values.map(() => '---:').join('|')}|`);
      for (const r of rows) out(`| ${r.screen} (${fmt(r.width)}×${fmt(r.height)}) | ${r.device} | ${r.factor.toFixed(4)} | ${r.rules.join(', ') || '—'} | ${r.values.map((v) => fmt(v.dp)).join(' | ')} |`);
    }
    process.exit(0);
  }
  fail('custom: use "custom check [file]" or "custom explain <id> --devices …".');
}

if (command === 'validate') {
  const reports = [];
  if (flags.intent) {
    for (const file of [flags.intent, ...rest]) {
      let data;
      try {
        data = JSON.parse(readFileSync(file, 'utf8'));
      } catch (e) {
        reports.push({ file, kind: 'layout-intent', errors: [{ path: '/', message: e.code === 'ENOENT' ? 'file not found' : `not valid JSON: ${e.message}` }] });
        continue;
      }
      reports.push({ file, kind: 'layout-intent', errors: validateIntents(data) });
    }
  } else {
    const file = rest[0] || findProject(process.cwd()).configPath || (existsSync(join(process.cwd(), 'appdimens.config.json')) ? join(process.cwd(), 'appdimens.config.json') : null);
    if (!file) fail('validate: no appdimens.config.json found from the current folder; pass its path.');
    reports.push({ file, kind: 'config', errors: loadConfig(file).errors });
  }
  if (flags.json) out(JSON.stringify(reports, null, 2));
  else
    for (const r of reports)
      out(r.errors.length ? `✖ ${r.file} (${r.kind}): ${r.errors.length} error(s)\n${r.errors.map((e) => `  ${e.path}: ${e.message}`).join('\n')}` : `✔ ${r.file} (${r.kind}) is valid`);
  process.exit(reports.some((r) => r.errors.length) ? 1 : 0);
}

fail(`Unknown command "${command}".\n\n${USAGE}`);
