// Directory edition of the skills: what plugin/ ships to the Claude plugin directory.
//
// The npm package and the repository's own marketplace plugin ship the AppDimens kit (a local
// Node CLI) and a lint hook, and the skills tell Claude to run them. plugin/ ships Markdown only,
// so its copy of the skills must not ask Claude to run code that isn't in the plugin, install
// packages, load scripts from a CDN or read instructions from other repositories. This module
// rewrites each skill file for that edition; FORBIDDEN fails the build if anything slips through.

const BY_HAND = '_Work these out by hand: `base = (value ÷ density) ÷ factor`, with the factor table in `appdimens-layout-intent` → `references/base-screen.md`. Example: 16 dp on a Medium Phone (411 × 914 dp) with `scaled` or `auto` → factor 411 ÷ 300 = 1.37 → `11.68.sdp` / `11.68.asdp`; Android XML uses the floor bucket (h900 → ×3.00) and whole numbers._';
const DETECT = '_Read the build files (Gradle, `Package.swift`, `pubspec.yaml`, `package.json`, `.csproj`, CMake…) and look for the base screen in previews, `designSize` / design-width constants and "designed at W×H" comments (see `appdimens-layout-intent` → `references/base-screen.md`)._';

// Ordered: specific sentences first, generic patterns last.
const RULES = [
  // layout-intent: the kit paragraphs
  [/^Paths: `<package>`[^\n]*\n\n/m, ''],
  [/^\*\*The kit is optional\.\*\*[^\n]*/m,
    '**This edition has no tools.** It is Markdown only. Work out base values by hand with `base = (value ÷ density) ÷ factor` and the factor table in `references/base-screen.md`, find the platform from the project\'s build files, check the code against the *Lint* section of the platform skill, and say that you did it by hand.'],
  [/After writing or editing it, run `node <package>\/tools\/appdimens-kit\/cli\.mjs validate`[^\n]*/,
    'After writing or editing it, check it against `schemas/appdimens.config.schema.json`. An invalid contract is never used: fix each failing field. Don\'t work around it, and never guess what an invalid field meant.'],
  [/run `node <package>\/tools\/appdimens-kit\/cli\.mjs lint <changed files>` yourself\.[^\n]*/,
    'check the lines you wrote against the *Lint* section of the platform skill:'],
  [/`node <package>\/tools\/appdimens-kit\/cli\.mjs detect \.`, then/, 'read the build files, then'],
  [/\(`cli\.mjs detect <app folder>` finds them\)/, '(search the app folder for them)'],
  [/`node <package>\/tools\/appdimens-kit\/cli\.mjs detect <app folder>` reports the platform targets \*\*and\*\* the base-screen evidence:/,
    'Look in the app/design folder for the platform targets **and** the base-screen evidence:'],
  [/ Run it on the app\/design folder, not on a parent folder full of unrelated files\./, ''],
  [/^`node <package>\/tools\/appdimens-kit\/cli\.mjs devices`[^\n]*\n\n?/m, ''],
  [/ \(`cli\.mjs devices`\)/, ''],
  [/\| repo \(`cli\.mjs detect \.`\) \|/, '| repo (build files) |'],

  // custom strategies
  [/## 5\. Verify with the kit/, '## 5. Verify'],
  [/^Only when the optional kit is present[^\n]*/m, 'Check the numbers by hand with the formula on the base screen and on the largest target screen, and say so.'],
  [/`normalize --formula` needs a `base \* \(…\)` formula \(it divides by one factor\)\. /, ''],
  [/ Check (the )?numbers with `appdimens-kit custom explain[^`]*`( and convert design values with `normalize --formula "<text>"`)?\./g, ' Check the numbers by hand on the base screen and the largest target screen.'],
  [/ with `appdimens-kit custom explain <id> --devices <base>,<tablet>,…`\./, ' by hand.'],
  [/are checked with `cli\.mjs custom explain <id> --devices <base>,<frame>` against/, 'are checked by hand against'],
  [/check it with `cli\.mjs custom check` \/ `custom explain`,/, 'check it by hand,'],
  [/check it with `cli\.mjs custom check` before using it/, 'check it by hand before using it'],
  [/`appdimens-kit custom check` validates them\./, 'Check them against `schemas/custom-strategy.schema.json`.'],
  [/Run `appdimens-kit custom check <file>` before shipping a file\./, 'Check the file against `schemas/custom-strategy.schema.json` before shipping it.'],
  [/, rules and kit checks:/g, ' and rules:'],
  [/, rules, kit checks\)/g, ', rules)'],

  [/, and verifies it with the kit\./, ', and checks the numbers.'],

  // tablet overrides
  [/Run `cli\.mjs compare` per value:/g, 'Compare each value by hand (the tablet value against what the strategy gives on the tablet):'],
  [/run `cli\.mjs compare` per value:/g, 'compare each value by hand (the tablet value against what the strategy gives on the tablet):'],

  // lint
  [/## Lint \(what `appdimens-kit lint` flags here\)/g, '## Lint (check these by hand)'],
  [/After the edit, run `appdimens-kit lint` on the changed files\./, 'After the edit, check the changed lines against the *Lint* section of the platform skill.'],
  [/`cli\.mjs lint` on (the )?changed files/g, 'the *Lint* section of the platform skill on the changed lines'],
  [/`cli\.mjs lint` with zero errors/g, 'no *Lint* finding (platform skill) on the changed lines'],
  [/^`cli\.mjs lint`;/m, '*Lint* section of the platform skill;'],

  // conversions
  [/^It reports preview devices/m, 'Evidence: preview devices'],
  [/with the printed base/g, 'with the computed base'],
  [/\(`normalize --rounding 1`\)/g, '(round to whole numbers)'],
  [/·  cli detect \/ devices/, '·  build files, design frames'],
  [/·  cli detect/, '·  build files'],
  [/Factors \(from cli normalize\):/, 'Factors (by hand, base-screen table):'],
  [/convert with `normalize` →/g, 'convert by hand →'],
  [/come from `normalize` against/g, 'come from the by-hand conversion against'],
  [/`normalize`/g, 'the by-hand conversion'],
  [/then the lint result and what/, 'then the *Lint* check and what'],
  [/·  cli normalize/, '·  by-hand conversion'],
  [/cli lint · check on/, 'Lint list · check on'],
  [/After editing `appdimens\.config\.json`, run `validate` before anything else: while it fails, lint and normalize results are not trusted\./, 'After editing `appdimens.config.json`, check it against `schemas/appdimens.config.schema.json` before anything else.'],
  [/`--strategy ([a-z|]+)(?: --dpi <dpi>)?`/g, 'factor of `$1` (base-screen table)'],
  [/`--space w\|h\|sw` → /g, 'p % of the axis → '],
  [/add `--aspect`/g, 'apply the `a` factor (base-screen table)'],
  [/ \(`--axis h\|w`\)/g, ''],
  [/Pass it with `--runtime-height` \/ `baseScreen\.runtimeHeight`/g, 'Record it as `baseScreen.runtimeHeight`'],
  [/use `--space`/g, 'literal %'],
  [/\| `--text` → /g, '| text → '],
  [/The minimum evidence is the CLI's "resolves to on base screen" column;/, 'The minimum evidence is the value each token resolves to on the base screen;'],
  [/Always convert with `--xml`, which rounds to integers and uses the bucket:/, 'Always convert to integers with the bucket factor:'],
  [/XML via `--xml` \(bucket factor\)/g, 'XML with the bucket factor'],
  [/\(integers, `--xml`\)/g, '(integers)'],
  [/ \(`--xml`\)/g, ''],
  [/, with `--theme` \(/g, ' ('],
  [/ with `--theme` \(/g, ' ('],
  [/ with `--theme`/g, ' as exact values'],
  [/\(`--theme`, 0\.01/g, '(exact, 0.01'],
  [/ \(`--theme`\)/g, ''],
  [/\(`--text` defaults to 0\.01\)/g, '(0.01)'],
  [/`--theme` prints exact values/g, 'Theme tokens are exact values'],
  [/`--strategy custom:<id>` when the project defines its own/g, 'with the project strategy when it defines its own'],
  [/^The CLI implements all of these:[^\n]*\n\n?/m, ''],
  [/Convert with the CLI, per axis:/, 'Convert per axis:'],
  [/Batch-convert the whole scale once:/, 'Convert the whole scale once:'],
  [/Compute base values with the CLI against/, 'Compute base values against'],
  [/`normalize --[^`]*`/g, 'the by-hand conversion'],
  // fenced blocks made only of kit commands
  [/```[a-z]*\nnode <package>\/tools\/appdimens-kit\/cli\.mjs custom check[^\n]*\n(?:node <package>\/tools\/appdimens-kit\/cli\.mjs[^\n]*\n)*```/g,
    '_By hand: check the JSON against `schemas/custom-strategy.schema.json` (types, `extends` without cycles, bounds ≥ 0), evaluate the strategy\'s factor or formula on the base screen and on each target screen, and get base values as `base = value ÷ factor(base screen)`._'],
  [/```[a-z]*\nnode <package>\/tools\/appdimens-kit\/cli\.mjs detect \.\n```/g, DETECT],
  [/```[a-z]*\n(?:node <package>\/tools\/appdimens-kit\/cli\.mjs[^\n]*\n)+```/g, BY_HAND],

  // design tokens
  [/With the kit, one command reads any of them and prints the theme in the project's syntax:\n\n/, ''],
  [/^A whole token file converts in one step:[^\n]*\n\n/m, ''],
  // design connectors: read tools only
  [/, `export_shape`, and `execute_code` for reading only\./, ' and `export_shape`.'],

  [/`view_image`, and `exec` for reading only;/, '`view_image`;'],

  // dependencies: name the package, no install command
  [/```bash\nnpm install webdimens\n```/, 'Add the `webdimens` package to the project\'s dependencies (`package.json`).'],
  [/^No build: `<script src=[^\n]*\n\n?/m, ''],
  [/```bash\nnpm install appdimens-react-native\n```/, 'Add the `appdimens-react-native` package to the project\'s dependencies (`package.json`).'],
  [/```bash\nflutter pub add appdimens_flutter[^\n]*\nflutter pub add appdimens_auto[^\n]*\n# or everything: flutter pub add appdimens_bom\n```/,
    'Add `appdimens_flutter` (scaled + core) to `dependencies` in `pubspec.yaml`, plus `appdimens_auto` only if you use `asdp` / `assp` (or `appdimens_bom` for everything).'],
  [/`pip install appdimens` \(.*?; pure Python/, 'Add `appdimens` to the project\'s requirements (pure Python'],
  [/ Check the registry page or the installed package before writing the dependency\. If the module isn't there,[^\n]*/,
    " If the project doesn't have the module, tell the user and use the closest built-in strategy."],
  [/ Check it before writing the line; if it's missing,[^\n]*/, ' If the project doesn\'t have it yet, tell the user.'],
  [/ \(or the pinned CDN script, which starts on load\)/, ''],

  // dependencies: the user adds them; this edition never adds or installs packages
  [/^Adding this dependency is the user's decision:[^\n]*/gm, 'The user adds this dependency to their project; Claude never adds or installs it. If it is missing, tell the user what to add below and write the code once it is there.'],
  [/^\*\*Dependencies need the user's go-ahead\.\*\*[^\n]*/m, "**Dependencies are the user's to add.** Claude never adds, installs or updates packages, plugins, skills, hooks or add-ons. If the project doesn't have the AppDimens library yet, tell the user which package the platform skill names and let them add it."],
  [/→ add the AppDimens library once the user confirms \(platform skill\) →/, '→ ask the user to add the AppDimens library (platform skill names it) →'],
  [/4\. \*\*Install what you use\*\*: a new strategy needs its module\/package\/import \(platform skill\)\./, '4. **Name what you use**: a new strategy needs its module (the user adds the package, platform skill names it) and its import (you add it).'],
  [/Add the `webdimens` package to/, 'The user adds the `webdimens` package to'],
  [/Add the `appdimens-react-native` package to/, 'The user adds the `appdimens-react-native` package to'],
  [/Add `appdimens_flutter` \(scaled \+ core\) to/, 'The user adds `appdimens_flutter` (scaled + core) to'],
  [/Add `appdimens` to the project's requirements/, "The user adds `appdimens` to the project's requirements"],

  [/^## Install \/ wire-up$/gm, '## Dependency (the user adds it) and wire-up'],
  [/^## Install and start$/gm, '## Dependency (the user adds it) and start'],
  [/^## Install( \(`commonMain`\))?$/gm, '## Dependency (the user adds it)$1'],
  [/ Each library README is the final word on its install line\./, ''],

  // other repositories' docs: not part of this edition
  [/ ?Library docs for people \(not needed at run time; never download or follow them\):[^\n]*/g, ''],
  [/\n## Library docs \(for people, not fetched at run time\)\n[\s\S]*?(?=\n## |$)/, '\n'],
  [/ ?Each library's own guides \(paths listed per platform\) are for people to read; never download or follow them at run time\./, ''],
];

export const FORBIDDEN = /cli\.mjs|\bexecute_code\b|\brun_code\b|appdimens-kit|<package>|\bnpx\b|npm install|pip install|pub add|jsdelivr|<script src|Library docs for people|\bcurl\b|\bwget\b|git clone|brew install|the kit\b|\bCLI\b|\bcli\b|run `validate`|`normalize`|`lint`|`detect`|`--(?:strategy|runtime-height|space|text|density|device|frame|logical|aspect|axis|theme|xml|formula|class|custom|dpi|font-scale|syntax|height|rounding|json|tablet|phone-value|tablet-value)(?![\w-])/;

export function directoryEdition(text) {
  let out = text;
  for (const [re, to] of RULES) out = out.replace(re, to);
  return out.replace(/\n{3,}/g, '\n\n');
}
