#!/usr/bin/env node
// Are the packages the skills name really downloadable?  node scripts/verify-registries.mjs
// Exit 2 when a registry doesn't answer (rate limit). Exit 1 when a package the skills present as available is missing, or when one listed in NOT_YET
// is now published (then update the "Availability" notes in skills/ and remove it from the list).
// Behind a proxy: NODE_USE_ENV_PROXY=1.
const STRATEGIES = ['auto', 'fluid', 'percent', 'power', 'interpolated', 'logarithmic', 'diagonal', 'perimeter', 'fit', 'fill', 'density', 'resize', 'units'];
const maven = (a, v) => [`maven ${a}:${v}`, `https://repo1.maven.org/maven2/io/github/bodenberg/${a}/${v}/${a}-${v}.pom`];
const pub = (p) => [`pub.dev ${p}`, `https://pub.dev/api/packages/${p}`];
const nuget = (p) => [`nuget ${p}`, `https://api.nuget.org/v3-flatcontainer/${p.toLowerCase()}/index.json`];
const npm = (p) => [`npm ${p}`, `https://registry.npmjs.org/${p}`];

const AVAILABLE = [
  ...['', ...STRATEGIES.map((s) => `-${s}`), '-bom'].flatMap((s) => [maven(`appdimens-dynamic${s}`, '3.2.0'), maven(`appdimens-kmp${s}`, '3.2.0')]),
  maven('appdimens-sdps', '3.2.0'),
  maven('appdimens-ssps', '3.2.0'),
  ...['flutter', ...STRATEGIES, 'bom'].map((s) => pub(`appdimens_${s}`)),
  ...['', '.Sdk', '.Maui', '.Wpf', '.WinForms', '.WinUI'].map((s) => nuget(`AppDimens.Net${s}`)),
  ...['Sdps', 'Ssps', 'Dynamic', 'Maui.Sdps', 'Sdps.Wpf', 'Sdps.WinForms', 'Sdps.WinUI'].map((s) => nuget(`Bodenberg.AppDimens.${s}`)),
  npm('webdimens'),
  npm('appdimens-react-native'),
];
const NOT_YET = [
  maven('appdimens-dynamic-custom', '3.2.0'),
  maven('appdimens-kmp-custom', '3.2.0'),
  maven('appdimens-games-bom', '3.3.0'),
  maven('appdimens-games', '3.3.0'),
  maven('appdimens-games-custom', '3.3.0'),
  pub('appdimens_custom'),
  nuget('AppDimens.Net.Custom'),
  ['PyPI appdimens', 'https://pypi.org/pypi/appdimens/json'],
];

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
