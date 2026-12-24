---
name: appdimens-new-screen
description: Use when creating new screens or components directly in code with AppDimens, without a design file — "create a login screen", "add a settings page", "build a product card" — on any platform. Fixes the base screen the agent designs for (e.g. Medium Phone 411×914 dp, iPhone 15 393×852 pt), picks the strategy from the form factors, defines a token scale once in the theme, and builds the layout from explicit intent so it looks right on the base screen and grows correctly elsewhere.
---

# New screens directly with AppDimens (create mode)

Follow `appdimens-layout-intent` (steps 1–7). Without a design, **you** are the designer, so you must state the screen you are designing for, exactly as a designer's frame would.

## 1. Decide the base screen and the strategy (once per project)

- Base screen: `appdimens.config.json → design.baseScreen`; else the platform default (`../appdimens-layout-intent/references/base-screen.md` §5: Android Medium Phone 411×914 dp, Apple iPhone 15/16 393×852 pt, web 390×844…) stated as "assumed, unconfirmed" — no question needed; offer to record it.
- Strategy: from `formFactors` (phone only → `scaled`; tablets/TV/desktop → `auto`) or the user's choice (`power`, `fluid`, `logarithmic`…). A project strategy (`strategy.layout: "custom:<id>"`) wins: use its `cdp`/`csp` tokens and the by-hand conversion. If the user wants a growth law no built-in curve gives (per-device rules, a formula), propose a `customStrategies` JSON (free-form `"type": "expression"` / `"formula"`) and check it by hand before using it. Text uses the same strategy's `sp` kind unless the config says otherwise.
- Normalization: if the project already has a theme in AppDimens base values, **reuse it**. Otherwise:
  - `match-base` (default): think in sizes on the base screen (padding 16 dp on a Medium Phone) and convert by hand → `11.5.sdp`;
  - `design-at-300`: define a clean scale directly at the 300 reference (`4, 8, 12, 16…` as `sdp`), knowing it renders ×1.37 on a 411 phone. Defensible for new products whose tokens are shared with web or other apps.
  - Ask only if the project has no theme and the user cares about matching a specific device; otherwise default to `match-base`.

## 2. Define the token scale in the theme first

Never scatter raw numbers across screens. Create (or extend) one theme file per platform with spacing, radius, icon/control sizes and typography as AppDimens base values:

_Work these out by hand: `base = (value ÷ density) ÷ factor`, with the factor table in `appdimens-layout-intent` → `references/base-screen.md`. Example: 16 dp on a Medium Phone (411 × 914 dp) with `scaled` or `auto` → factor 411 ÷ 300 = 1.37 → `11.68.sdp` / `11.68.asdp`; Android XML uses the floor bucket (h900 → ×3.00) and whole numbers._

Theme tokens are exact values named by the design number (`space16 = 11.68.asdp // 16 on base screen`), so sums and ratios hold and the base can change in one place. Line height = ratio of the font size. Keep fixed tokens separate and named for their reason: `hairline = 1.dp`, `maxContentWidth = 600.dp`; touch hit areas come from the platform API, not a token.

## 3. Build from intent

Write the intent sheet first (roles, sizing, overflow, scale, adapt) for the screen you are creating, then the code through the platform skill:

- Containers fill or hug; never fixed widths for content that shares space.
- Repeated content → lazy list / grid / pager with one item component.
- Scrolling is decided per screen (static `scroll-v` vs lazy list).
- Text: typography tokens; long titles → `truncate` or **resize** (min/max sizes) when they must fit a box.
- Physical sizes (a card preview at 85.6 mm) → **units**.
- Tablet/foldable support: only the breakpoints in the config (or asked); value changes via facilitators/builders, structural changes via window size classes.
- Accessibility: touch minimums, `ssp` (not `sem`) for text, content descriptions.

## 4. Validate

*Lint* section of the platform skill; previews/screenshots at the **base screen** (must look as you intended), at 300 and at the largest form factor. Report what you checked.
