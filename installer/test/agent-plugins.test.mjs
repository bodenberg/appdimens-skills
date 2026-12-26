import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import vm from 'node:vm';
import { devices } from '../../tools/appdimens-kit/lib/devices.mjs';
import * as kit from '../../tools/appdimens-kit/lib/factors.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const json = (f) => JSON.parse(read(f));
const pkg = json('package.json');
const skills = readdirSync(join(root, 'skills')).sort();

test('every plugin manifest has the package version and points at files that ship on npm', () => {
  const hermes = Object.fromEntries([...read('plugin.yaml').matchAll(/^(\w+): (.+)$/gm)].map((m) => [m[1], m[2].replace(/^"|"$/g, '')]));
  for (const v of [json('.claude-plugin/plugin.json'), json('plugin.json'), json('openclaw.plugin.json'), json('orca-plugin.json'), hermes]) assert.equal(v.version, pkg.version);
  const openai = json('plugin.json').extensions['com.openai'];
  const orca = json('orca-plugin.json');
  const used = [openai.hooks, openai.interface.logo, openai.interface.composerIcon, ...json('openclaw.plugin.json').skills, orca.icon, orca.contributes.panels[0].entry, orca.contributes.newFiles[0].template, ...pkg.openclaw.extensions,
    'plugin.json', 'openclaw.plugin.json', 'plugin.yaml', '__init__.py', 'orca-plugin.json', '.agents/plugins/marketplace.json'].map((f) => f.replace(/^\.\//, ''));
  for (const f of used) {
    assert.ok(existsSync(join(root, f)), f);
    assert.ok(pkg.files.some((p) => p === f || (p.endsWith('/') && `${f}/`.startsWith(p))), `${f} is not in package.json files`);
  }
  assert.equal(json('.agents/plugins/marketplace.json').plugins[0].name, json('plugin.json').name);
});

test('OpenClaw entry has the id of its manifest', async () => {
  const { default: entry } = await import(new URL(`../../${pkg.openclaw.extensions[0]}`, import.meta.url));
  assert.equal(entry.id, json('openclaw.plugin.json').id);
  assert.equal(typeof entry.register, 'function');
});

test('Hermes plugin registers every skill and tells the model once', (t) => {
  const py = `
import importlib.util, json
spec = importlib.util.spec_from_file_location("p", ${JSON.stringify(join(root, '__init__.py'))})
p = importlib.util.module_from_spec(spec); spec.loader.exec_module(p)
class Ctx:
    skills, hooks = [], {}
    def register_skill(self, name, path, description=""): self.skills.append([name, path.is_file(), len(description)])
    def register_hook(self, name, fn): self.hooks[name] = fn
c = Ctx(); p.register(c); h = c.hooks["pre_llm_call"]
print(json.dumps([c.skills, list(c.hooks), h(is_first_turn=True, session_id="x"), h(is_first_turn=False)]))`;
  const r = spawnSync('python3', ['-B', '-c', py], { encoding: 'utf8' });
  if (r.error) return t.skip('python3 is not installed');
  assert.equal(r.status, 0, r.stderr);
  const [registered, hooks, first, later] = JSON.parse(r.stdout);
  assert.deepEqual(registered.map((s) => s[0]), skills);
  assert.ok(registered.every(([, file, description]) => file && description > 0));
  assert.deepEqual(hooks, ['pre_llm_call']);
  for (const s of skills) assert.ok(first.context.includes(s), s);
  assert.equal(later, null);
});

test('Orca panel: one offline file whose formulas match the kit', () => {
  const html = read('orca/panel.html');
  assert.doesNotMatch(html, /(src|href)=|fetch\(|import /);
  const kernel = html.split('<script>')[2].split('</script>')[0];
  const panel = vm.runInNewContext(`${kernel}\n;({ normalize, factorFor, STRATEGIES, AXIS_STRATEGIES })`);
  assert.deepEqual([...panel.STRATEGIES], kit.STRATEGIES);
  for (const d of devices)
    for (const strategy of kit.STRATEGIES.filter((s) => s !== 'density'))
      for (const axis of ['s', 'h', 'w']) {
        assert.equal(panel.factorFor(strategy, d, { axis }), kit.factorFor(strategy, d, { axis }));
        const args = [[8, 16, 48], { frame: d.width, height: d.height, strategy, axis }];
        assert.equal(JSON.stringify(panel.normalize(...args)), JSON.stringify(kit.normalize(...args)));
      }
});
