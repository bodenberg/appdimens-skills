// Reads design-token files from any design tool and classifies each size, so a whole scale can be
// converted for the base screen in one step (`cli.mjs tokens`).
//
// Formats: DTCG / W3C design tokens ($value), Tokens Studio and Style Dictionary (value),
// Figma variables (REST "local variables" response), Pencil .pen variables, CSS / SCSS custom
// properties (Tailwind v4 @theme included) and plain nested JSON scales.
import { readFileSync } from 'node:fs';
import { extname } from 'node:path';

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** "16px" / "1rem" / 16 / { value, unit } → logical px, or null when it is not a plain length. */
export function toPx(raw, rem = 16) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  if (isObj(raw) && typeof raw.value === 'number') return toPx(`${raw.value}${raw.unit ?? ''}`, rem);
  if (typeof raw !== 'string') return null;
  const m = /^\s*(-?(?:\d+\.?\d*|\.\d+))\s*(px|dp|pt|sp|rem)?\s*$/i.exec(raw);
  if (!m) return null;
  return Number(m[1]) * (/rem/i.test(m[2] ?? '') ? rem : 1);
}

/** Token math as Tokens Studio, Penpot and Style Dictionary write it: "4 * 2", "(16px + 0.5rem) / 2" → px, or null. */
export function mathPx(text, rem = 16) {
  if (typeof text !== 'string' || !/[-+*/]/.test(text)) return null;
  const t = text.match(/(?:\d+\.?\d*|\.\d+)(?:px|dp|pt|sp|rem)?|[-+*/()]|\S/gi) ?? [];
  let i = 0;
  const atom = () => {
    if (t[i] === '-') return i++, -atom();
    if (t[i] === '(') {
      i++;
      const v = sum();
      return t[i++] === ')' ? v : NaN;
    }
    return toPx(t[i++], rem) ?? NaN;
  };
  const product = () => {
    let v = atom();
    while (t[i] === '*' || t[i] === '/') v = t[i++] === '*' ? v * atom() : v / atom();
    return v;
  };
  function sum() {
    let v = product();
    while (t[i] === '+' || t[i] === '-') v = t[i++] === '+' ? v + product() : v - product();
    return v;
  }
  const v = sum();
  return i === t.length && Number.isFinite(v) ? Math.round(v * 1e4) / 1e4 : null;
}

const SKIP = [
  [/line-?heights?|leading/, 'line height: keep it as a ratio of the font size'],
  [/letter-?spacing|tracking/, 'letter spacing: keep it relative to the font size'],
  [/opacity|alpha/, 'opacity'],
  [/font-?weights?|weight/, 'font weight'],
  [/z-?index|layer|duration|delay|easing|motion/, 'not a size'],
  [/breakpoints?|screens?|viewport|media/, 'breakpoint: record it in appdimens.config.json → breakpoints'],
  [/containers?|max-?width|content-?width/, 'content width cap: stays fixed (clamp)'],
  [/columns?|count|ratio|scale-?factor/, 'not a size'],
];
const RADIUS = /radius|radii|corner|rounded/;
const FIXED = /stroke|(^|-)borders?(-|$)|hairline|divider|outline|shadow|elevation|blur|spread/;
const FONT_SIZE = /font-?sizes?|text-?sizes?/;
const SPACE = /spac|gap|padd|margin|inset|gutter|icon|height|width/;
const TEXT = /(^|-)(text|type|typography|heading|body|caption|title|display|label|font)(-|$)/;
const SIZED = /siz|dimension|radi/;

const FIGMA_SCOPE = {
  CORNER_RADIUS: 'radius', GAP: 'space', WIDTH_HEIGHT: 'space', FONT_SIZE: 'text', STROKE_FLOAT: 'fixed', EFFECT_FLOAT: 'fixed',
  PARAGRAPH_SPACING: 'space', PARAGRAPH_INDENT: 'space',
};
const TYPE = {
  spacing: 'space', sizing: 'space', borderradius: 'radius', borderwidth: 'fixed', fontsizes: 'text', fontsize: 'text', dimension: null, number: null,
  lineheights: 'skip:line height: keep it as a ratio of the font size', letterspacing: 'skip:letter spacing: keep it relative to the font size',
  paragraphspacing: 'space', opacity: 'skip:opacity', fontweights: 'skip:font weight', fontweight: 'skip:font weight', duration: 'skip:not a size',
};

/** kind: space | radius | text | fixed | skip. `known` is a kind stated by the source (scope / type). */
export function classify(path, known, value) {
  const p = path.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase().replace(/[\s_./]+/g, '-');
  if (known?.startsWith('skip:')) return { kind: 'skip', reason: known.slice(5) };
  if (!known || known === 'space') {
    if (RADIUS.test(p)) known = 'radius';
    else if (FIXED.test(p)) known = 'fixed';
    else if (!known) {
      for (const [re, reason] of SKIP) if (re.test(p)) return { kind: 'skip', reason };
      known = FONT_SIZE.test(p) ? 'text' : SPACE.test(p) ? 'space' : TEXT.test(p) ? 'text' : 'space';
    }
  }
  if (known === 'radius' && value >= 500) return { kind: 'fixed', reason: 'pill / full radius: use the platform shape' };
  if (known === 'fixed') return { kind: 'fixed', reason: 'hairline, border or elevation: never scaled' };
  return { kind: known };
}

/** Does the name itself say this is a size? (unitless numbers are only sizes when it does) */
const saysSize = (path) => {
  const p = path.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase().replace(/[\s_./]+/g, '-');
  return [RADIUS, FIXED, FONT_SIZE, SPACE, TEXT, SIZED].some((re) => re.test(p));
};

const refOf = (v) => (typeof v === 'string' ? /^\s*\{([^{}]+)\}\s*$/.exec(v)?.[1] ?? /^\s*\$([\w./-]+)\s*$/.exec(v)?.[1] : isObj(v) && typeof v.$ref === 'string' ? v.$ref : null);

function collector() {
  const tokens = [];
  const skipped = [];
  const add = (name, raw, known, rem) => {
    const value = toPx(raw, rem) ?? mathPx(raw, rem);
    if (value === null) return skipped.push({ name, reason: `not a plain length: ${JSON.stringify(raw)}` });
    const c = classify(name, known, value);
    if (c.kind === 'skip') skipped.push({ name, value, reason: c.reason });
    else tokens.push({ name, value, kind: c.kind, ...(c.reason ? { reason: c.reason } : {}) });
  };
  return { tokens, skipped, add };
}

// ---------------------------------------------------------------------------------------------

function fromFigma(meta, { mode, rem }) {
  const { variables, variableCollections: cols = {} } = meta;
  const out = collector();
  const modes = new Set();
  const seen = new Set();
  const pick = (v) => {
    const c = cols[v.variableCollectionId];
    for (const m of c?.modes ?? []) modes.add(m.name);
    const id = c?.modes?.find((m) => m.name.toLowerCase() === mode?.toLowerCase())?.modeId ?? c?.defaultModeId ?? Object.keys(v.valuesByMode ?? {})[0];
    return v.valuesByMode?.[id];
  };
  const resolve = (v) => {
    const raw = v && pick(v);
    if (raw?.type !== 'VARIABLE_ALIAS') return raw;
    if (seen.has(raw.id)) return undefined;
    seen.add(raw.id);
    return resolve(variables[raw.id]);
  };
  for (const v of Object.values(variables)) {
    if (v.resolvedType !== 'FLOAT' || v.deletedButReferenced) continue;
    seen.clear();
    seen.add(v.id);
    const value = resolve(v);
    if (typeof value !== 'number') {
      out.skipped.push({ name: v.name, reason: 'no number in this mode, or an alias to a variable that is not in this file' });
      continue;
    }
    const scopes = (v.scopes ?? []).filter((s) => s !== 'ALL_SCOPES');
    const kinds = [...new Set(scopes.map((s) => FIGMA_SCOPE[s]).filter(Boolean))];
    const known = kinds.length === 1 ? kinds[0] : scopes.length && !kinds.length ? `skip:Figma scope ${scopes.join(', ')}` : undefined;
    out.add(v.name, value, known, rem);
  }
  return { format: 'figma-variables', modes: [...modes], ...out };
}

const at = (root, path) => path.reduce((o, k) => (isObj(o) && Object.hasOwn(o, k) ? o[k] : Array.isArray(o) ? o[k] : undefined), root);

function fromTree(root, { rem }) {
  const out = collector();
  const dtcg = JSON.stringify(root).includes('"$value"');
  const VALUE = dtcg ? '$value' : 'value';
  const TYPE_KEY = dtcg ? '$type' : 'type';
  const isToken = (n) => isObj(n) && Object.hasOwn(n, VALUE) && (dtcg || !isObj(n.value) || typeof n.type === 'string');

  // $extends: the group inherits another group's tokens; local ones win (deep merge).
  const merge = (a, b) => {
    const r = { ...a };
    for (const [k, v] of Object.entries(b)) r[k] = isObj(v) && isObj(r[k]) && !isToken(v) ? merge(r[k], v) : v;
    return r;
  };
  const pathOf = (ref) => (ref.startsWith('#') ? ref.slice(1).split('/').filter(Boolean).map((s) => s.replace(/~1/g, '/').replace(/~0/g, '~')) : ref.split('.'));
  const expand = (g, trail = []) => {
    const ref = refOf(g.$extends) ?? (typeof g.$extends === 'string' ? g.$extends : null);
    if (!ref) return g;
    if (trail.includes(ref)) return g;
    const parent = at(root, pathOf(ref));
    return isObj(parent) ? merge(expand(parent, [...trail, ref]), g) : g;
  };

  // Tokens Studio aliases omit the token set (first level), so fall back to every set.
  const find = (ref) => {
    const path = pathOf(ref);
    const direct = at(root, path);
    if (direct !== undefined) return { node: direct, path };
    for (const set of Object.keys(root)) {
      const node = at(root[set], path);
      if (node !== undefined) return { node, path: [set, ...path] };
    }
    return null;
  };
  const typeOf = (path) => {
    for (let i = path.length; i >= 0; i--) {
      const n = at(root, path.slice(0, i));
      if (isObj(n) && typeof n[TYPE_KEY] === 'string') return n[TYPE_KEY];
    }
    return undefined;
  };
  const resolve = (raw, trail = []) => {
    const ref = refOf(raw);
    if (!ref) {
      if (typeof raw !== 'string' || !/\{[^{}]+\}/.test(raw)) return { raw };
      let error; // aliases inside math: "{spacing.base} * 4"
      const text = raw.replace(/\{([^{}]+)\}/g, (m) => {
        const r = resolve(m, trail);
        error ??= r.error;
        const px = r.error ? null : toPx(r.raw, rem) ?? mathPx(r.raw, rem);
        return px === null ? m : `(${px})`;
      });
      return error ? { error } : { raw: text };
    }
    if (trail.includes(ref)) return { error: `circular alias ${ref}` };
    const hit = find(ref);
    if (!hit) return { error: `unknown alias ${ref}` };
    const next = isToken(hit.node) ? hit.node[VALUE] : hit.node;
    const r = resolve(next, [...trail, ref]);
    return { ...r, type: r.type ?? hit.node?.[TYPE_KEY] ?? typeOf(hit.path) };
  };

  const visit = (node, path, inherited) => {
    const name = path.filter((k) => k !== '$root').join('.');
    if (isToken(node) || (dtcg && isObj(node) && typeof node.$ref === 'string')) {
      const r = resolve(isToken(node) ? node[VALUE] : node);
      const type = String(node[TYPE_KEY] ?? r.type ?? inherited ?? '').toLowerCase();
      if (r.error) return void out.skipped.push({ name, reason: r.error });
      if (type === 'typography' && isObj(r.raw)) {
        const fs = resolve(r.raw.fontSize);
        if (fs.error) out.skipped.push({ name, reason: fs.error });
        else if (fs.raw !== undefined) out.add(`${name}.fontSize`, fs.raw, 'text', rem);
        return;
      }
      if (type && !Object.hasOwn(TYPE, type)) return; // colors, shadows, families…
      if (dtcg && !type) return void out.skipped.push({ name, reason: 'no $type on the token or its groups' });
      if (type === 'number' && !saysSize(name)) return void out.skipped.push({ name, reason: 'plain number: its name does not say it is a size' });
      return void out.add(name, r.raw, TYPE[type] ?? undefined, rem);
    }
    if (isObj(node)) {
      const g = expand(node);
      const t = typeof g[TYPE_KEY] === 'string' ? g[TYPE_KEY] : inherited;
      for (const [k, v] of Object.entries(g)) if (k === '$root' || !k.startsWith('$')) visit(v, [...path, k], t);
    } else if (!dtcg && !Object.is(node, null) && !Array.isArray(node) && toPx(node, rem) !== null && (typeof node === 'string' ? /[a-z]\s*$/i.test(node) : saysSize(name))) {
      out.add(name, node, undefined, rem); // plain scale: { "spacing": { "4": 16 } }
    }
  };
  visit(root, [], undefined);
  return { format: dtcg ? 'dtcg' : 'json', modes: [], ...out };
}

function fromPen(doc, { rem }) {
  const out = collector();
  const themed = (v) => (Array.isArray(v) ? (v.findLast((e) => !e.theme) ?? v[0])?.value : v);
  const get = (name, trail = []) => {
    const raw = themed(doc.variables[name]?.value);
    const ref = refOf(raw);
    return ref ? (trail.includes(ref) ? undefined : get(ref, [...trail, ref])) : raw;
  };
  for (const [name, v] of Object.entries(doc.variables)) if (v?.type === 'number') out.add(name, get(name), undefined, rem);
  return { format: 'pencil', modes: [], ...out };
}

function fromCss(text, { rem }) {
  const out = collector();
  const vars = new Map();
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, '');
  // The first declaration is the base; later ones are usually themes or media queries.
  for (const m of clean.matchAll(/(?:^|[;{\s])((?:--|\$)[\w-]+)\s*:\s*([^;{}]+)/g)) if (!vars.has(m[1])) vars.set(m[1], m[2].replace(/!default/, '').trim());
  const get = (raw, trail = []) => {
    const ref = /^var\(\s*(--[\w-]+)\s*(?:,[^)]*)?\)$/.exec(raw)?.[1] ?? /^(\$[\w-]+)$/.exec(raw)?.[1];
    return ref && !trail.includes(ref) && vars.has(ref) ? get(vars.get(ref), [...trail, ref]) : raw;
  };
  for (const [key, raw] of vars) {
    const value = get(raw);
    const name = key.replace(/^(--|\$)/, '');
    if (/^-?[\d.]+\s*(px|rem)$/i.test(value)) out.add(name, value, undefined, rem);
    else if (/(calc|clamp|min|max)\(|\d(vw|vh|em|%)/.test(value)) out.skipped.push({ name, reason: `depends on context, resolve it on the base screen: ${value}` });
  }
  return { format: 'css', modes: [], ...out };
}

/** opts: { ext, mode, rem }. Returns { format, modes, tokens, skipped }. */
export function parseTokens(text, { ext = '.json', mode, rem = 16 } = {}) {
  const opts = { mode, rem };
  if (/^\.(css|scss|sass|less|pcss)$/i.test(ext)) return fromCss(text, opts);
  const doc = JSON.parse(text);
  if (!isObj(doc)) throw new Error('expected a JSON object');
  const meta = isObj(doc.meta) ? doc.meta : doc;
  if (isObj(meta.variables) && Object.values(meta.variables).some((v) => v?.valuesByMode)) return fromFigma(meta, opts);
  if (Array.isArray(doc.children) && isObj(doc.variables)) return fromPen(doc, opts);
  return fromTree(doc, opts);
}

export const readTokens = (file, opts = {}) => parseTokens(readFileSync(file, 'utf8'), { ext: extname(file), ...opts });

/** Token name in the target language: spacing.md → spacingMd · --spacing-md · spacing_md. */
export function nameFor(name, style) {
  const parts = name.replace(/([a-z\d])([A-Z])/g, '$1 $2').split(/[^A-Za-z\d]+/).filter(Boolean).map((s) => s.toLowerCase());
  if (style === 'web') return `--${parts.join('-')}`;
  if (style === 'xml') return (/^\d/.test(parts[0]) ? ['size', ...parts] : parts).join('_');
  const camel = parts.map((s, i) => (i ? s[0].toUpperCase() + s.slice(1) : s)).join('');
  return /^\d/.test(camel) ? `size${camel}` : camel;
}
