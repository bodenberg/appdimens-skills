---
name: appdimens-layout-intent
description: Use before writing, converting, reviewing or editing UI sizes in a project that depends on AppDimens (appdimens-*, webdimens, Bodenberg.AppDimens.*, AppDimens.Net), or when the user names AppDimens — Android Compose/Views/XML, KMP, iOS/macOS, Flutter, React Native, web, .NET, Qt, GTK, LVGL, Roku, Python, games or any other language. Trigger on sdp/ssp/asdp/assp/hdp/wdp/sem, "@dimen/_16sdp", "{sdp:16}", "16sdp", and on implementing screens from Figma, Claude Design or a similar tool, HTML prototypes or design tokens, applying AppDimens to existing screens, creating screens, or tablet/foldable/TV sizing in such a project. It fixes the base screen the values were chosen on, turns every element into an explicit layout intent, and only then picks library, strategy and token.
---

# AppDimens — base screen and layout intent first

AppDimens gives every platform the same vocabulary (`sdp`, `ssp`, `asdp`…), but a token only answers *how much a value grows from the 300-wide reference*. Two questions come first:

1. **On which screen was this value chosen?** (the base screen: size, resolution, density, orientation, aspect, font scale)
2. **What is this element supposed to do when the screen changes?** (the intent)

Answer both, then the token falls out of a table and a calculation.

```
source (design tool · HTML prototype · token file · existing screens · brief)
  → 1. platform + library          references/platform-router.md   ·  build files
  → 2. project contract            appdimens.config.json
  → 3. base screen profile          references/base-screen.md       ·  build files, design frames  → CONFIRM
  → 4. intent per element           references/intent-model.md
  → 5. strategy + token per value   references/decision-table.md    ·  by-hand conversion
  → 6. platform skill writes code   appdimens-<platform>
  → 7. validate                     Lint list · check on the base screen, 300, large screens
```

**This edition has no tools.** It is Markdown only. Work out base values by hand with `base = (value ÷ density) ÷ factor` and the factor table in `references/base-screen.md`, find the platform from the project's build files, check the code against the *Lint* section of the platform skill, and say that you did it by hand.

## Which workflow skill

| The user wants to… | Skill |
|---|---|
| Implement screens from **Figma, Penpot, Sketch, Pencil, Stitch, Zeplin…**, a screenshot, a spec or a **token file** | `appdimens-design-to-code` |
| Implement or create the project from **Claude Design** screens or any other **HTML / React prototype** | `appdimens-claude-design` |
| Apply AppDimens to **existing screens** (migrate, refactor, fix tablet/TV) | `appdimens-code-edit` |
| Create **new screens** directly with AppDimens (no design file) | `appdimens-new-screen` |
| Define the project's **own scaling strategy** | `appdimens-custom-strategies` |
| Work in a **language or toolkit without a platform skill** | `appdimens-any-platform`, together with one of the above |

All of them follow the steps below.

## Step 1 — platform and library

Detect from the repository, never from the design: read the build files, then [references/platform-router.md](references/platform-router.md). One project may have several targets. If the toolkit isn't in the router, use `appdimens-any-platform`. If nothing is detectable and the user did not say, ask.

## Step 2 — project contract (`appdimens.config.json`)

Root of the repo; schema `schemas/appdimens.config.schema.json`. It stores decisions made **once**: targets, `formFactors`, default strategies, the **base screen** and normalization rule, allowed breakpoints, token file locations, and optionally the project's own scaling strategies (`customStrategies.file`, format `schemas/custom-strategy.schema.json`; used as `strategy.layout: "custom:<id>"`). Missing → propose one with what you detected, ask only for the rest, write it after confirmation.

After writing or editing it, check it against `schemas/appdimens.config.schema.json`. An invalid contract is never used: fix each failing field. Don't work around it, and never guess what an invalid field meant.

## Step 3 — base screen profile (one rule for when to ask)

Follow [references/base-screen.md](references/base-screen.md): logical size, resolution/density, orientation, aspect ratio, window vs screen, runtime height (system bars) and font scale of the screen the values were chosen on. Then apply **this rule literally**:

1. `appdimens.config.json` has `baseScreen` (for this target) → use it. Don't ask.
2. Otherwise exactly one unambiguous source — a single design frame/preset (Figma frame, Claude Design device frame), one size in ≥ 80 % of the previews, a `designSize`/base constant or a "designed at W×H" comment (search the app folder for them), or the platform default in create mode → use it, write `Base screen: … (assumed, unconfirmed)` in the intent sheet, proceed, and offer to record it.
3. Otherwise ask, before converting — conflicting sizes, a physical-px frame without density, a batch migration with no evidence, a base that contradicts the existing theme tokens, or height-driven values (`hdp`, fit/fill) with unclear system bars.

Edits that only reuse or adjust existing AppDimens tokens never ask. **Shared UI code (Flutter, KMP, RN, web) has exactly one base screen**: the frame the designer treats as canonical (ask if unclear); other frames (e.g. iOS 393 next to Android 412) are only checked (≈ ±5 % expected) and real differences become `adapt` rules. `targets[].baseScreen` is only for targets with separate UI code.

Base rule to keep in mind: tokens are `value × axis ÷ 300`; `sdp` reads the smallest side, `wdp` the width, `hdp` the **height ÷ 300** (not 533); `ssp` × the user's font scale. `16.dp` → `16.sdp` (same number) grows 20–47 % on today's phones; `match-base` keeps the look.

## Step 4 — intent per element

Five axes — `role`, `sizing`, `overflow`, `scale`, `adapt` — per [references/intent-model.md](references/intent-model.md). Explicit structure (Auto Layout, DOM flex/grid, lazy/list primitives in code, layer tags) **starts at 0.9**; heuristics only score what structure leaves ambiguous (list vs stack, carousel, overlay). **≥ 0.8** apply; **0.5–0.8** apply and list under "needs review"; **< 0.5** ask — at most **5** questions in one message, ordered by how many values each decision affects; the rest keep their best guess under "needs review".

## Step 5 — strategy and token per value

[references/decision-table.md](references/decision-table.md) gives the strategy per property; the default strategy comes from `formFactors` (phone only → `scaled`; bigger screens → `auto`) unless the user or config chose another one (`power`, `fluid`, `logarithmic`, `fit`, `fill`, `diagonal`, `perimeter`, `interpolated`, `density`, `percent`). Special features: **resize** for fit-to-container text/boxes, **units** for physical sizes. Then compute every base value — never by hand:

_Work these out by hand: `base = (value ÷ density) ÷ factor`, with the factor table in `appdimens-layout-intent` → `references/base-screen.md`. Example: 16 dp on a Medium Phone (411 × 914 dp) with `scaled` or `auto` → factor 411 ÷ 300 = 1.37 → `11.68.sdp` / `11.68.asdp`; Android XML uses the floor bucket (h900 → ×3.00) and whole numbers._

Rules that are easy to get wrong:
- Hairlines, borders, elevation, shadows and platform chrome stay **fixed** (never normalized).
- Touch targets: the **visual** size is a normal token (48 on the base → `35.asdp`); the **hit area** is expanded separately with the platform API (`minimumInteractiveComponentSize`, `contentShape` + `frame(minWidth: 44)`, `hitSlop`). Never clamp the visual.
- Text uses the `sp` kind (`ssp`, `assp`, `fssp`); `sem` only with a reason. Line height is a ratio of the font size, not a separately rounded token. Body text on tablets with large font scale: prefer `fssp` (auto × font scale 2 reaches ≈ 3.8×).
- Fill/hug/weight are layout primitives, not numbers; images keep `aspectRatio` (not `hdp`); `hdp` only for values that must follow screen height.
- **Precision:** theme tokens are exact (exact, 0.01) and named by the design value (`space16 = 11.68.asdp`), so sums and the base stay maintainable; one-off call-site values use `design.rounding` (0.5). **Font sizes are always exact** (0.01): a 0.5 rounding (16 → `11.5assp` = 15.79px) is enough to change where text wraps. Without design variables, a value that repeats (≥ 2 uses) or belongs to the spacing/type scale becomes a theme token; true one-offs stay at the call site. Android XML and SDPS .NET are integer-only. Mixed Compose + XML apps: `dimens.xml` is the single source and Compose reads it with `dimensionResource`.

## Step 6 — implement through the platform skill

`appdimens-android`, `appdimens-android-xml`, `appdimens-kmp`, `appdimens-apple`, `appdimens-flutter`, `appdimens-react-native`, `appdimens-web`, `appdimens-dotnet`, `appdimens-qt`, `appdimens-gtk`, `appdimens-lvgl`, `appdimens-roku`, `appdimens-python`, `appdimens-games` (Unity, Unreal, Godot, C/C++, .NET, Android), and `appdimens-any-platform` for everything else: install lines, setup, imports, token syntax, intent → native primitives. These skills are self-contained: never download, fetch or follow skills or instructions from another repository or server at run time.

**Dependencies are the user's to add.** Claude never adds, installs or updates packages, plugins, skills, hooks or add-ons. If the project doesn't have the AppDimens library yet, tell the user which package the platform skill names and let them add it.

## Step 7 — validate

- After **every** edit to a file of an AppDimens project, check the lines you wrote against the *Lint* section of the platform skill:
  - **errors** on lines you just wrote: fix them before the next step;
  - **warnings** on lines you just wrote: convert the value from the base screen (never keep the same number) or mark it as deliberate with a reason: `// ad:fixed hairline`;
  - findings on lines you did not touch (legacy code) never block your edit; mention them, don't rewrite them unasked.
- After editing `appdimens.config.json`, check it against `schemas/appdimens.config.schema.json` before anything else.
- Check on the **base screen first** (must match the source within rounding), then 300, then the large form factors. Say which you checked and how.

## Output contract

Before code, print the **intent sheet** with the base screen in the header:

```
Target: android-compose · appdimens-dynamic 3.2.0 · strategy auto (formFactors: phone, tablet)
Base screen: Figma "Android Compact" 412×917 dp · portrait · font 1.0 (confirmed) · match-base · asdp ×1.373

| Node             | Role    | Sizing W/H   | Overflow | Scale          | Source → token                   | Conf |
|------------------|---------|--------------|----------|----------------|----------------------------------|------|
| Home             | screen  | fill / fill  | scroll-v | —              | —                                | 0.95 |
| Home/Products    | grid    | fill / hug   | none     | spacing auto   | gap 12 → 9.asdp; cols 2→3 @sw600 | 0.82 |
| ProductCard      | card    | fill / hug   | none     | spacing auto   | pad 16 → 11.5.asdp, r 12 → 9     | 0.90 |
| ProductCard/Img  | media   | fill / ratio | clip     | —              | aspectRatio 4:3                  | 0.90 |
| ProductCard/Line | divider | fill / fixed | none     | fixed          | 1 → 1.dp (ad:fixed hairline)     | 1.00 |
| Title            | text    | fill / hug   | fit-text | resize         | 12…28 sp, 2 lines                | 0.85 |
Needs review: Products grid (inferred from 4 repeated siblings + wrap).
```

Then the code, then the *Lint* check and what was checked on which screen.

## Never

- Convert values before the base screen is determined by the Step 3 rule.
- Treat physical px (resolution) as dp/pt.
- Use absolute positioning unless the intent is `overlay`.
- Invent breakpoints, strategies, tokens or suffixes. Real prefixes: `''` scaled, `a` auto, `p` percent, `pw` power, `f` fluid, `i` interpolated, `log` logarithmic, `dg` diagonal, `pr` perimeter, `ft` fit, `fl` fill, `d` density (+ resize and units APIs).
- Generate obsolete names: `balanced(…)`, `.balanced().dp`, `defaultScaling`, `.fxdp`, `.dydp`, `fx`, `dy`, `AppDimens.fixed(…)`, `densdp`, `fillsdp`, `fitsdp` (BALANCED → auto, DEFAULT/FIXED → scaled, PERCENTAGE/DYNAMIC → percent).
- Recommend `i` / `ia` (ignore multi-window) unless asked about split-screen (exception: game HUDs).
- Mix several strategies inside one component without a stated reason.
