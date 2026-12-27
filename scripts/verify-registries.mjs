#!/usr/bin/env node
// Are the packages the skills name really downloadable?  node scripts/verify-registries.mjs
// Exit 2 when a registry doesn't answer (rate limit). Exit 1 when a package the skills present as available is missing, or when one listed in NOT_YET
// is now published (then update the "Availability" notes in skills/ and remove it from the list).
// Behind a proxy: NODE_USE_ENV_PROXY=1.
const STRATEGIES = ['auto', 'fluid', 'percent', 'power', 'interpolated', 'logarithmic', 'diagonal', 'perimeter', 'fit', 'fill', 'density', 'resize', 'units'];
const maven = (a, v) => [`maven ${a}:${v}`, `https://repo1.maven.org/maven2/io/github/bodenberg/${a}/${v}/${a}-${v}.pom`];
const pub = (p) => [`pub.dev ${p}`, `https://pub.dev/api/packages/${p}/versions/3.3.0`];
const nuget = (p, v) => [`nuget ${p}`, `https://api.nuget.org/v3-flatcontainer/${p.toLowerCase()}/${v}/${p.toLowerCase()}.nuspec`];
const npm = (p) => [`npm ${p}`, `https://registry.npmjs.org/${p}/3.3.0`];

const crate = (c) => [`crates.io ${c}`, `https://crates.io/api/v1/crates/${c}/3.3.0`];
const go = (dir = '') => [`go appdimens-go${dir}`, `https://proxy.golang.org/github.com/bodenberg/appdimens-go${dir}/@v/v1.0.0.info`];

const AVAILABLE = [
  ...['', ...STRATEGIES.map((s) => `-${s}`), '-custom', '-bom'].flatMap((s) => ['dynamic', 'kmp', 'games'].map((l) => maven(`appdimens-${l}${s}`, '3.3.0'))),
  maven('appdimens-games-native', '3.3.0'),
  maven('appdimens-games-graphics', '3.3.0'),
  maven('appdimens-sdps', '3.3.0'),
  maven('appdimens-ssps', '3.3.0'),
  ...['flutter', ...STRATEGIES, 'custom', 'bom'].map((s) => pub(`appdimens_${s}`)),
  ...['', '.Sdk', '.Maui', '.Wpf', '.WinForms', '.WinUI', '.Custom'].map((s) => nuget(`AppDimens.Net${s}`, '3.7.0')),
  ...['Sdps', 'Ssps', 'Dynamic', 'Maui.Sdps', 'Sdps.Wpf', 'Sdps.WinForms', 'Sdps.WinUI'].map((s) => nuget(`Bodenberg.AppDimens.${s}`, '3.7.0')),
  npm('webdimens'),
  npm('appdimens-react-native'),
  ['PyPI appdimens', 'https://pypi.org/pypi/appdimens/3.3.0/json'],
  ...['', '-egui', '-iced', '-bevy', '-winit'].map((s) => crate(`appdimens${s}`)),
  ...['', '/fynedimens', '/giodimens', '/ebitendimens'].map(go),
  ['Packagist bodenberg/appdimens', 'https://repo.packagist.org/p2/bodenberg/appdimens.json'],
];
const NOT_YET = [];

async function published(url) {
  for (let wait = 3000; ; wait *= 2) {
    const { status } = await fetch(url);
    if (status === 200) return true;
    if (status === 404) return false;
    if (wait > 30000) return null;
    await new Promise((r) => setTimeout(r, wait)); // 429 / 5xx
  }
}

let problems = 0;
let unknown = 0;
for (const [list, expected] of [[AVAILABLE, true], [NOT_YET, false]])
  for (const [name, url] of list) {
    const is = await published(url);
    if (is === expected) continue;
    if (is === null) {
      unknown++;
      console.log(`? ${name}: the registry didn't answer`);
      continue;
    }
    problems++;
    console.log(expected ? `✗ ${name} is not published` : `! ${name} is published now: update the availability notes`);
  }
console.log(`${AVAILABLE.length} available and ${NOT_YET.length} unpublished packages checked, ${problems} change(s), ${unknown} without an answer`);
process.exit(problems ? 1 : unknown ? 2 : 0);
