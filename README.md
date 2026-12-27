# appdimens-skills

[![npm](https://img.shields.io/npm/v/appdimens-skills.svg)](https://www.npmjs.com/package/appdimens-skills)
[![license](https://img.shields.io/badge/license-Apache%202.0-15803d.svg)](LICENSE)

**A shared brain for AI coding agents that build UIs with [AppDimens](https://github.com/bodenberg/appdimens).**

Before writing any size, the agent identifies **the base screen the values were chosen on** (size, resolution, density, orientation, aspect, font scale) and **what each layout element is supposed to do** (list, grid, carousel, card, fill, hug, scroll, fixed hairline…). Only then does it choose the AppDimens library, the strategy and the token, computing every base value with a CLI so the build looks like the source on that screen and scales correctly elsewhere. A validator catches the usual mistakes after every edit.

**From any source:** Figma, Penpot, Sketch, Pencil, Google Stitch, Zeplin, Framer, Webflow, Claude Design, any HTML / React / Tailwind prototype, design-token files, screenshots, a brief or your existing screens. **To any platform:** every AppDimens library, plus a portable C core and tested ports for languages without one.

Works with **Claude Code, OpenAI Codex, Gemini CLI, Cursor, GitHub Copilot, Windsurf, Kiro, Trae, Continue, Antigravity, OpenCode, Junie, Cline, Roo Code, Zed, OpenClaw, Hermes Agent** and more (29 choices in the installer), and any agent that reads the Agent Skills standard (`.agents/skills`).

🇧🇷 [Resumo em português](#-resumo-em-português) · 📄 [Conceito (PT-BR)](docs/CONCEPT.md) · 🔍 [Revisão e testes (PT-BR)](docs/REVIEW.md)

## Install

```bash
npx appdimens-skills
```

The installer detects the agentic clients and IDEs on your machine and the AppDimens platforms in your project, then asks — like other skill packages — what to install:

```text
? Install for            › This project / My user (all projects)
? Which agents / IDEs?   ◼ Claude Code  installed   ◻ OpenAI Codex   ◼ Cursor  used in project   …
? Which skills?          ■ layout-intent (core)  ◼ design-to-code  ◼ claude-design  ◼ code-edit  ◼ new-screen  ◼ custom-strategies
                         ◼ react-native  detected in project   ◻ android   ◻ apple   ◻ flutter   ◻ web   …
? Add the Claude Code validation hook?   › Yes
? Create appdimens.config.json now?      › Yes
```

Non-interactive (CI, scripts):

```bash
npx appdimens-skills install --agents claude-code,codex,cursor --skills android,web --yes
npx appdimens-skills install --global --agents detected --skills all --yes
npx appdimens-skills detect        # agents installed here + platforms in this project
npx appdimens-skills list          # skill and agent ids
npx appdimens-skills uninstall     # removes exactly what was installed (manifest); --global for the user install
```

| Option | Meaning |
|---|---|
| `--agents <ids\|all\|detected>` | `claude-code`, `codex`, `gemini-cli`, `cursor`, `copilot`, `windsurf`, `kiro`, `opencode`… (`list` prints all of them) |
| `--skills <ids\|all\|detected>` | workflow / platform skills (`android`, `web`, `code-edit`…); the core skill is always installed |
| `--global` | install for your user (`~/`) instead of the current project |
| `--dir <path>` | project folder (default: current folder) |
| `--no-hook` / `--no-config` | skip the Claude Code hook / the `appdimens.config.json` |
| `--yes` · `--dry-run` | accept defaults · only show the plan |

### Where each agent gets the files

| Agent | Detected by | Project install | User install |
|---|---|---|---|
| Claude Code | `~/.claude`, `claude` | `.claude/skills/` + hook in `.claude/settings.json` | `~/.claude/skills/` + hook in `~/.claude/settings.json` |
| OpenAI Codex | `~/.codex`, `codex` | `.agents/skills/` + section in `AGENTS.md` | `~/.agents/skills/` + `~/.codex/AGENTS.md` |
| Gemini CLI | `~/.gemini`, `gemini` | `.agents/skills/` | `~/.agents/skills/` |
| OpenClaw | `~/.openclaw`, `openclaw` | `.agents/skills/` | `~/.openclaw/skills/` |
| Hermes Agent | `~/.hermes`, `hermes` | — (Hermes reads user skills only) → `~/.hermes/skills/` | `~/.hermes/skills/` |
| Cursor | `~/.cursor`, app, `cursor` | `.cursor/rules/*.mdc` (+ an always-on gate rule) | `~/.agents/skills/` |
| GitHub Copilot | Copilot extension, `~/.copilot` | `.github/instructions/*.instructions.md` | `~/.copilot/skills/` |
| Windsurf / Devin Desktop | `~/.codeium/windsurf`, app | `.windsurf/rules/*.md` | `~/.codeium/windsurf/skills/` |
| Kiro · Trae · Continue | their folder or command | `.kiro/skills/` · `.trae/skills/` · `.continue/skills/` | the same folder under `~/` |
| Google Antigravity | `~/.gemini/antigravity` | `.agents/skills/` | `~/.gemini/config/skills/` |
| Orca (agent IDE) | its data folder, `orca-ide` | `.agents/skills/` | `~/.agents/skills/` |
| OpenCode, Junie, Cline, Roo Code, Kilo Code, Goose, Amp, Zed, Warp, Factory Droid, Augment, Crush, Qwen Code, OpenHands, Qoder | their folder or command | `.agents/skills/` | `~/.agents/skills/` |
| Other agents | — | `.agents/skills/` | `~/.agents/skills/` |

Agents that share a folder (`.agents/skills`) get one copy. The CLI, schemas and the full skills go to `.appdimens/` (project) or `~/.appdimens/` (user); every installed file points there.

**Claude Code plugin** (alternative, includes the hook):

```text
/plugin marketplace add bodenberg/appdimens-skills
/plugin install appdimens-skills@appdimens
```

**Plugins for other agents.** The repository root is also a plugin for these agents, with the same skills and the kit:

| Agent | Install | What it adds |
|---|---|---|
| Codex | `codex plugin marketplace add bodenberg/appdimens-skills`, then `codex plugin add appdimens-skills@appdimens` | The skills and the validation hook (Codex asks you to review and trust the hook before it runs) |
| OpenClaw | `openclaw plugins install git:github.com/bodenberg/appdimens-skills`, then `openclaw gateway restart` | The skills. OpenClaw doesn't run the hook, so the skills ask the agent to run the lint |
| Hermes Agent | `hermes plugins install bodenberg/appdimens-skills --enable`, then restart Hermes | The skills, as `appdimens-skills:<name>`, and a short note on the first message of a conversation that tells the model they exist |
| Orca | `orca plugin install bodenberg/appdimens-skills` | A panel that converts design sizes and previews them on other screens, and a template for `appdimens.config.json`. Orca plugins [can't carry agent skills yet](https://github.com/stablyai/orca/blob/main/docs/reference/plugin-manifest.md), so the panel shows the command that installs them for the agents Orca runs |

Use the plugin or `npx appdimens-skills` for one agent, not both, or it sees every skill twice. The manifests are generated: `node scripts/build-agent-plugins.mjs` writes `plugin.json` ([Agent Plugins](https://agent-plugins.org) 1.0.0), `.agents/plugins/marketplace.json`, `openclaw.plugin.json`, `plugin.yaml`, `orca-plugin.json` and `orca/`, and `npm run check` fails when one is stale.

**Claude plugin directory:** the directory listing is built from the `plugin/` folder (submit it with folder `plugin`, not the repository root). It holds only the manifest, the icon, the skills, the schemas, README and LICENSE: no hook, because the directory accepts hooks and scripts only from Verified organizations. Without the hook, the skills tell Claude to run `appdimens-kit lint` on every file it edits. `node scripts/build-plugin.mjs --check` (part of `npm run check`) fails when `plugin/` breaks the directory policy.

## What's inside

| Skill | Use |
|---|---|
| `layout-intent` (core) | Base screen profile, layout-intent model, intent → strategy/token decision table, platform router, project contract |
| `design-to-code` | Implement from Figma, Penpot, Sketch, Pencil, Zeplin, Framer, Webflow, Adobe XD (files, exports or a connector you already use), design-token files, screenshots or specs |
| `claude-design` | Implement — or create the project — from Claude Design screens or any HTML / React prototype: Google Stitch, Figma Make, AI app builders, site exports, Tailwind v3 / v4 |
| `code-edit` | Apply AppDimens to existing screens, keeping their look on the screen they were built for |
| `new-screen` | Create new screens directly with AppDimens from a declared base screen |
| `custom-strategies` | The project's own scaling strategy on every platform: which form (typed one-liner, text formula, full config, shared JSON), each platform's exact `cdp` / `csp` API, the rules, and kit verification |
| `any-platform` | Languages and toolkits without a skill of their own: which AppDimens library already covers them (Electron, Tauri, Capacitor, Rails, Django, Laravel, Blazor, Avalonia…), the portable C99 core, or a port of the formulas (complete Go, Rust and Java versions, compiled and compared with the kit in `npm test`), and what must never scale (email, PDF, print) |
| 14 platform skills | One per AppDimens library (below) |

### Library coverage

| Library | Version | Skill |
|---|---|---|
| [appdimens-dynamic](https://github.com/bodenberg/appdimens-dynamic) (Compose, Kotlin/Java Views) | 3.3.0 | `android` |
| [appdimens-sdps](https://github.com/bodenberg/appdimens-sdps) + [appdimens-ssps](https://github.com/bodenberg/appdimens-ssps) (XML `@dimen`) | 3.3.0 | `android-xml` |
| [appdimens-kmp](https://github.com/bodenberg/appdimens-kmp) (Kotlin / Compose Multiplatform) | 3.3.0 | `kmp` |
| [appdimens-ios](https://github.com/bodenberg/appdimens-ios) (SwiftUI, UIKit, AppKit, Metal) | 3.3.0 | `apple` |
| [appdimens-flutter](https://github.com/bodenberg/appdimens-flutter) | 3.3.0 | `flutter` |
| [appdimens-react-native](https://github.com/bodenberg/appdimens-react-native) | 3.3.0 | `react-native` |
| [appdimens-web](https://github.com/bodenberg/appdimens-web) (`webdimens`) | 3.3.0 | `web` |
| [appdimens-net-binding](https://github.com/bodenberg/appdimens-net-binding) (MAUI, WPF, WinForms, WinUI, .NET for Android) | 3.7.0 | `dotnet` |
| [appdimens-qt](https://github.com/bodenberg/appdimens-qt) (Qt 5/6 Widgets, QML) | 3.3.0 | `qt` |
| [appdimens-gtk](https://github.com/bodenberg/appdimens-gtk) (GTK 3/4, C/C++ core) | 3.3.0 | `gtk` |
| [appdimens-lvgl](https://github.com/bodenberg/appdimens-lvgl) (LVGL 8/9, MCUs) | 3.3.0 | `lvgl` |
| [appdimens-roku](https://github.com/bodenberg/appdimens-roku) (Roku BrightScript / SceneGraph) | 3.3.0 | `roku` |
| [appdimens-py](https://github.com/bodenberg/appdimens-py) (Tkinter, Qt for Python, Kivy, pygame, Blender) | 3.3.0 | `python` |
| [appdimens-rust](https://github.com/bodenberg/appdimens-rust) (egui, iced, Bevy, winit, Slint) | 3.3.0 | `any-platform` |
| [appdimens-go](https://github.com/bodenberg/appdimens-go) (Fyne, Gio, Ebitengine) | 1.0.0 | `any-platform` |
| [appdimens-php](https://github.com/bodenberg/appdimens-php) (Laravel, Symfony, WordPress) | 3.3.0 | `any-platform` |
| [appdimens-harmonyos](https://github.com/bodenberg/appdimens-harmonyos) (ArkTS, ArkUI) | 3.3.0 | `any-platform` |
| [appdimens-games](https://github.com/bodenberg/appdimens-games) (Unity, Unreal, Godot, C/C++, .NET, Android; GL/Vulkan/D3D/Metal; FSR/DLSS/XeSS) | 3.3.0 | `games` |

168 concrete claims of these skills (install lines, versions, packages, imports, setup calls, token and API names) are checked against the library sources with `scripts/verify-upstream.mjs`. The skills own **base screen and intent**; each library's own skill stays the authority on API details.

## The project contract

`appdimens.config.json` at the project root holds the decisions made once — the installer can create it, or the agent proposes one:

```json
{
  "$schema": "./.appdimens/schemas/appdimens.config.schema.json",
  "targets": [{ "platform": "android-compose", "library": "appdimens-dynamic", "version": "3.3.0" }],
  "formFactors": ["phone", "tablet"],
  "design": {
    "source": "figma",
    "baseScreen": { "id": "figma-android-compact", "width": 412, "height": 917, "unit": "dp", "orientation": "portrait", "fontScale": 1, "confirmed": true },
    "normalization": "match-base"
  },
  "breakpoints": [{ "name": "tablet", "when": "sw600" }]
}
```

### Project-defined strategies (custom modules)

A project can define its own scaling strategies in one JSON file, using the format in [`schemas/custom-strategy.schema.json`](schemas/custom-strategy.schema.json). A strategy sets the reference frame, axis, curve, bounds, font-scale policy and rules per device class. When no built-in curve fits, it can use **free-form formulas** written as text (`"type": "expression"`, `"formula"`). Every AppDimens custom module reads that file and produces the same numbers: Android, KMP, Games + Unity, Apple, Flutter, React Native, Web and .NET. Declare it once:

```json
"strategy": { "layout": "custom:brand", "text": "custom:brand" },
"customStrategies": { "file": "design/appdimens-strategies.json", "ids": ["brand"] }
```

Agents then use `cdp` / `csp` with those ids only. When the user just wants to write the math, the skills recommend the simplest form first: one typed code line with autocomplete on every platform (`scalingFormula { base * pow(sw / 360f, 0.8f) }`, `CustomScaleStrategy { (width / 360f).coerceIn(0.85f, 1.8f) }`), or the same formula as text for JSON (`{"id": "hud", "formula": "base * pow(sw / 360, 0.8)"}`). The kit validates the file, converts design values (`normalize --strategy custom:brand`) and explains the numbers per screen (`custom explain`). The dedicated skill [`appdimens-custom-strategies`](skills/appdimens-custom-strategies/SKILL.md) holds the decision flow, the per-platform syntax table and the rules.

## The kit CLI

```bash
npx appdimens-skills kit detect .                                              # platforms + base-screen evidence (Figma frame, device frame, previews…)
npx appdimens-skills kit tokens design/tokens.json --device medium-phone --strategy auto   # a whole token file → theme (DTCG, Tokens Studio, Figma variables, .pen, CSS / Tailwind v4)
npx appdimens-skills kit vectors                                               # factor tables to test a port to another language
npx appdimens-skills kit devices                                               # base-screen catalog (dp / pt / CSS px)
npx appdimens-skills kit normalize --device medium-phone --strategy auto 16 24  # value on base screen → AppDimens base
npx appdimens-skills kit normalize --device medium-phone --theme 4 8 16 24      # exact theme tokens (space16 = 11.68.sdp)
npx appdimens-skills kit normalize --device medium-phone --text 14 16 20        # font sizes, always exact
npx appdimens-skills kit normalize --device medium-phone --xml 16               # Android XML: integer + resource bucket
npx appdimens-skills kit normalize --frame 1080 --height 2400 --density 2.625 48  # design drawn in physical px
npx appdimens-skills kit compare --device medium-phone --tablet medium-tablet --phone-value 16 --tablet-value 24
npx appdimens-skills kit lint src/                                             # validate the code
npx appdimens-skills kit validate                                              # appdimens.config.json against its schema
npx appdimens-skills kit validate --intent intents.json                        # layout-intent sheets against theirs
npx appdimens-skills kit custom check design/appdimens-strategies.json          # custom strategies: schema + engine (extends, formulas…)
npx appdimens-skills kit custom explain brand --devices medium-phone,medium-tablet --values 16,24
npx appdimens-skills kit normalize --device medium-phone --strategy custom:brand 16 24   # base values for cdp(brand)
npx appdimens-skills kit custom explain --formula "base * pow(sw / 360, 0.8)" --devices medium-phone,medium-tablet   # the simplest form: just the formula
npx appdimens-skills kit normalize --device medium-phone --formula "base * (sw / 360)" 16 24   # base values for cdp(16, "base * …")
```

With an `appdimens.config.json`, `normalize` and `tokens` use its base screen and strategy when you pass no screen.

Every strategy is supported (`--strategy scaled|auto|percent|power|fluid|interpolated|logarithmic|diagonal|perimeter|fit|fill|density|custom:<id>`, `--axis s|h|w`, `--aspect`, `--space w|h|sw`), with the token printed in the project's syntax (`--syntax web|rn|…`). `lint` — and the Claude Code hook, on the lines each edit wrote — flags fixed literals that should be tokens (with a suggestion converted from the configured base screen, never the same number re-labelled), strategy tokens without their import/module, obsolete APIs, XML resources that don't exist, JS-only web tokens in CSS, `*Px` in React Native `fontSize` and mixed .NET families. Deliberately fixed values carry a reason: `// ad:fixed hairline`.

The contract is validated before it is used. `appdimens.config.json` is checked against `schemas/appdimens.config.schema.json`, for platform ↔ library pairs, and (with `customStrategies`) against the strategies file: it must load, and the declared ids and every `custom:<id>` must exist. If it fails, `lint`, `detect`, `normalize` and the hook stop with exit 2 and name each field (`/design/baseScreen/width: must be number, got string`, `unknown property "widht" (did you mean "width"?)`). `validate` prints the same list and exits 1.

## Privacy and network

Nothing in this plugin uses the network, reads credentials, or sends data anywhere.

- The skills are Markdown instructions. When they say "token" they mean a **design token**, a named size such as `space16 = 11.68.asdp`. When the .NET skill says "host" it means the **UI framework** the app runs in (MAUI, WPF, WinForms, WinUI 3), and `AppDimensHost` is a class of the AppDimens.Net library.
- The hook (Claude Code and Codex) runs `node ${CLAUDE_PLUGIN_ROOT}/tools/appdimens-kit/hook.mjs` after each edit. It reads the edited files and, inside the project, `appdimens.config.json` and the build files that declare the AppDimens dependency (`build.gradle(.kts)`, `gradle/libs.versions.toml`), and writes its findings to the session. It has no dependencies and makes no network calls.
- The kit CLI (`tools/appdimens-kit/cli.mjs`) reads only the files and folders you pass it and prints to the terminal. It reads no environment variables.
- The Hermes plugin (`__init__.py`) only registers the skill files and the note about them. The OpenClaw entry (`openclaw/index.js`) does nothing. The Orca panel is one HTML page that does its math locally.
- The npm installer (`npx appdimens-skills`) is not part of the plugin's runtime. It checks whether folders such as `~/.claude` or `~/.codex` exist to detect installed agents and copies the skills into them; it does not read the files inside them.

## Quality

- `npm test` — lint rules, scale math (checked against the published AppDimens numbers), hook contract, design-token readers, platform detection, the Go / Rust / Java ports (skipped when the compiler isn't installed), installer (project/global install for every agent, idempotency, uninstall).
- `evals/intent-cases.json` + `evals/score.mjs` — 26 golden cases with machine-checkable asserts.
- `evals/visual/` — blind agents implement a Figma frame, a Claude Design prototype and an existing responsive page; screenshots on the base screen match within 0.2–1.3 % in size (the naive "same number" conversion is 25–37 % off).
- `docs/REVIEW.md` — three-reviewer audit, debate and the decisions taken.

## Develop

```bash
npm test                                  # all tests
npm run build:adapters                    # regenerate adapters/ after editing any SKILL.md
npm run check                             # adapters in sync + tests (CI, prepublish)
node scripts/verify-upstream.mjs <clones> # skill claims vs the AppDimens library sources
node scripts/verify-registries.mjs        # are the packages the skills name published?
```

---

## 🇧🇷 Resumo em português

Um **pacote de skills** que ensina agentes de IA a, antes de escrever código, **(1) identificar a tela base** em que os valores foram escolhidos (dimensões, resolução, densidade/pontos, orientação, proporção, escala de fonte) e **(2) interpretar a intenção do layout** (lista, grade, carrossel, card; preenche, abraça, rola ou é fixo). Só então o agente escolhe a **biblioteca AppDimens certa** (todas são cobertas, inclusive .NET e Games), a estratégia (scaled, auto, fluid, power… além de resize e units, ou uma **estratégia própria do projeto**, `custom:<id>`, definida em JSON com fórmulas livres) e o valor base, calculado pela CLI para manter a aparência na tela base.

**Instalação:** `npx appdimens-skills`. O instalador detecta os clientes e IDEs agênticos instalados na máquina (29 opções: Claude Code, Codex, Gemini CLI, Cursor, Copilot, Windsurf, Kiro, Trae, Continue, Antigravity, OpenCode, Junie, Cline, Zed…) e as plataformas do projeto, e você escolhe os agentes, as skills opcionais, o escopo (projeto ou usuário), o hook de validação e a criação do `appdimens.config.json`. Para automação: `--agents`, `--skills`, `--global` e `--yes`. Para remover: `npx appdimens-skills uninstall`.

**Os quatro fluxos:**
- implementar a partir do **Figma, Penpot, Sketch, Pencil, Zeplin, Framer, Webflow**, de um **arquivo de tokens**, de imagem ou de especificação;
- implementar ou criar o projeto a partir do **Claude Design** ou de **qualquer protótipo HTML/React** (Google Stitch, Figma Make, construtores de app com IA, Tailwind);
- **aplicar o AppDimens em telas existentes**;
- **criar telas novas** já com o AppDimens.

**Outras linguagens e plataformas:** a skill `any-platform` indica a biblioteca que já atende o caso (Electron, Tauri, Capacitor, Rails, Django, Laravel, Blazor, Avalonia…), o núcleo portátil em C99 ou um port pequeno das fórmulas, com versões completas em Go, Rust e Java testadas contra a CLI.

Um validador (`kit lint`, que roda como hook no Claude Code) pega os erros comuns. Detalhes em [docs/CONCEPT.md](docs/CONCEPT.md) e [docs/REVIEW.md](docs/REVIEW.md).

## License

Apache 2.0, see [LICENSE](LICENSE).
