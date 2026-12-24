---
name: appdimens-code-edit
description: Use when applying AppDimens to existing screens or editing/refactoring/reviewing UI in an AppDimens project — converting dp/sp/pt/px/@dimen literals to AppDimens tokens, migrating from another scaling library (flutter_screenutil, react-native-size-matters…), upgrading old AppDimens APIs (balanced, fxdp, dydp), changing strategy (sdp → asdp), adding tablet/foldable support or fixing "looks wrong on tablet/TV". Finds the base screen the existing screens were built and previewed on, recovers each element's intent from the code, and converts values so they keep their look on that screen.
---

# Applying AppDimens to existing screens (edit mode)

Existing screens were tuned **on some screen**: the developer's emulator, the `@Preview` device, the design frame they were built from. Converting `16.dp` to `16.sdp` changes the look on that very screen by 20–47 %. So: find the base, recover intent, then convert. Model and tables: `appdimens-layout-intent`.

## 1. Find the base screen of the existing screens

_Read the build files (Gradle, `Package.swift`, `pubspec.yaml`, `package.json`, `.csproj`, CMake…) and look for the base screen in previews, `designSize` / design-width constants and "designed at W×H" comments (see `appdimens-layout-intent` → `references/base-screen.md`)._

Evidence: preview devices (`@Preview(device = …)`, `widthDp`, `.previewDevice("iPhone 15")`), declared design sizes (`flutter_screenutil` `designSize`, `guidelineBaseWidth`, `BASE_WIDTH`) and test viewports. Then:

- One size in ≥ 80 % of the evidence → use it as "assumed, unconfirmed" and proceed (core Step 3 rule). Otherwise ask. Either way the app gets **one** base; report the shift for screens previewed elsewhere (14 on 411 + 2 on 360 → the 360 screens come out ≈ 12 % smaller on their own preview).
- Tuned on a physical device not in the catalog: `adb shell wm size` + `adb shell wm density` → dp = px ÷ (density ÷ 160).
- Edits that only reuse or adjust existing AppDimens tokens never ask.
- Migrating **from another scaling library**: its declared base is the base (e.g. `designSize: Size(375, 812)`), and its calls (`16.w`, `scale(16)`) are already relative to it: convert them from that base, not from the raw number.
- Nothing found → ask: "Which device were these screens built and checked on?" (offer the platform default from `references/base-screen.md`).
- Confirm the full profile (size, density, orientation, font scale) and record it in `design.baseScreen`.

## 2. Recover intent from the code

| In the code | Intent it already states |
|---|---|
| `LazyColumn`, `List`, `ListView.builder`, `FlatList`, `RecyclerView` | `list` (keep it lazy) |
| `LazyVerticalGrid`, `LazyVGrid`, `GridView`, `numColumns`, CSS grid | `grid` |
| `fillMaxWidth`, `weight`, `.frame(maxWidth: .infinity)`, `Expanded`, `flex: 1`, `match_parent`/`0dp` | `fill` — no number |
| `wrapContentHeight`, `wrap_content`, intrinsic size | `hug` |
| `aspectRatio(…)` | `ratio` — keep |
| `1.dp`, `0.5.dp`, `Dp.Hairline`, `StyleSheet.hairlineWidth`, `1px` border | fixed hairline — **do not convert** |
| elevation / shadows | fixed |
| `sizeIn(min = 48.dp)`, `minHeight: 44`, `minimumInteractiveComponentSize()` | fixed minimum — keep; scale the visual size separately |
| Material/Cupertino/Fluent component defaults | `platform` — don't override |
| `values-sw600dp/dimens.xml`, `if (isTablet)`, size-class branches | existing overrides: after migrating, the strategy grows too → compare each value by hand (the tablet value against what the strategy gives on the tablet): `delete-override` (would scale twice) or `keep-as-adapt` (facilitator / builder / qualifier with the computed base) |
| literal spacing/radius/icon/control sizes | designed sizes → layout strategy (`custom:<id>` → `cdp`/`csp` when the config sets one) |
| several `if (isTv)` / `if (isWatch)` / size-class multipliers on the same values | the project wants its own growth law → propose a `customStrategies` JSON with `rules` per device class (or a free-form `expression`), check it by hand, then replace the branches with `cdp` |
| literal font sizes | text → `sp` kind |
| `autoSizeText`, `AutoSizeText`, `adjustsFontSizeToFitWidth` | `fit-text` → AppDimens **resize** |
| mm/inch conversions | **units** |
| existing AppDimens tokens / `// ad:fixed …` | decisions already made — preserve unless the task is to change them |

When code and design disagree, ask.

## 3. Plan the conversion, show it, then edit

Compute base values against the base screen and strategy, per axis — theme tokens (exact, named by the design value), call-site literals without:

_Work these out by hand: `base = (value ÷ density) ÷ factor`, with the factor table in `appdimens-layout-intent` → `references/base-screen.md`. Example: 16 dp on a Medium Phone (411 × 914 dp) with `scaled` or `auto` → factor 411 ÷ 300 = 1.37 → `11.68.sdp` / `11.68.asdp`; Android XML uses the floor bucket (h900 → ×3.00) and whole numbers._

Print the migration table before editing:

```
Base screen: Medium Phone 411×914 dp · auto · match-base (asdp ×1.37)
| File:line          | Before           | Intent        | After                 | On base screen |
|--------------------|------------------|---------------|-----------------------|----------------|
| HomeScreen.kt:42   | padding(16.dp)   | spacing       | padding(11.5.asdp)    | 15.8 dp        |
| HomeScreen.kt:57   | height(1.dp)     | divider fixed | unchanged (ad:fixed)  | 1 dp           |
| ProductCard.kt:20  | fontSize = 14.sp | body text     | fontSize = 10.assp    | 13.7 sp        |
| ProductCard.kt:31  | size(48.dp) icon button | touch target | size(35.asdp) + minimumInteractiveComponentSize() | 48 dp visual, ≥ 48 dp hit area |
```

Scope: list the files/screens first; full migrations go screen by screen with a check after each.

## 4. Rules

1. **Default `match-base`**: values keep their look on the base screen. `as-is` (same number) only when the team asks for it, stating the growth (+37 % on a 411 phone).
2. Hairlines, elevation, shadows and platform chrome stay as they are. Touch targets: the visual size is converted; the hit area stays a fixed platform minimum through its API (`minimumInteractiveComponentSize`, `contentShape` + `frame(minWidth: 44)`, `hitSlop`).
3. **Theme first**: if spacing/typography live in a theme (`Dimens.kt`, `Spacing.swift`, `theme.ts`, `dimens.xml`), convert there as exact values; line heights become a ratio of the font size. Mixed Compose + XML: `dimens.xml` (integers) is the single source and Compose reads it with `dimensionResource`.
4. **Name what you use**: a new strategy needs its module (the user adds the package, platform skill names it) and its import (you add it).
5. **One strategy per screen**; when moving to `auto` for tablets, move layout and text together.
6. **Obsolete APIs**: BALANCED/`balanced` → auto, DEFAULT/FIXED/`fxdp` → scaled, PERCENTAGE/DYNAMIC/`dydp` → percent.
7. **Don't widen the change**: report layouts that should be restructured (absolute positions that are really lists) as follow-ups.

## 5. Validate

- no *Lint* finding (platform skill) on the changed lines.
- Build + previews/screenshots on the **base screen first**: before vs after must match within rounding. Then 300 and 600+ when tablets are in `formFactors`.
- Report what changed, what stayed fixed (and why), and what you could not verify.
