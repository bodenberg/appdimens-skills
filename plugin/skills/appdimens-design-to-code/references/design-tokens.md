# Design tokens → AppDimens theme

A token file is the best source of sizes: names and values are explicit. Convert it **once**, into the theme, for the base screen. Screens then use names.

## Formats

| Source | Looks like | Note |
|---|---|---|
| **W3C design tokens** (DTCG 2025.10; `.tokens`, `.tokens.json`) | `"md": { "$type": "dimension", "$value": { "value": 16, "unit": "px" } }` | Units are only `px` and `rem`. `$type` can come from a parent group. Aliases: `{spacing.md}` or `$ref`. Groups can inherit with `$extends`. |
| **Tokens Studio, Style Dictionary** | `"md": { "value": "16", "type": "spacing" }` | Aliases leave out the token set's name. Plain math (`{sm} * 2`, `(16px + 1rem) / 2`) is resolved; functions like `roundTo()` must be resolved by the exporter. |
| **Figma variables** (REST response) | `valuesByMode`, `scopes`, `defaultModeId` | The scopes say what a number is: `GAP`, `CORNER_RADIUS`, `FONT_SIZE`, `STROKE_FLOAT`… |
| **Pencil** | `variables` in the `.pen` file | Values can depend on a theme. |
| **CSS / SCSS** | `--space-md: 16px`, `$space-md: 1rem` | The first declaration is the base; later ones are themes or media queries. |
| **Tailwind v4** | `@theme { --spacing: 0.25rem; --text-sm: 0.875rem }` | `--spacing` is a multiplier: `p-4` = 4 × 4px. In a web project that keeps Tailwind, convert the multiplier (`appdimens-web`). For another platform, convert each step in use. |
| **Plain JSON scale** | `{ "spacing": { "4": 16 } }` | Kind inferred from the names. |

_Work these out by hand: `base = (value ÷ density) ÷ factor`, with the factor table in `appdimens-layout-intent` → `references/base-screen.md`. Example: 16 dp on a Medium Phone (411 × 914 dp) with `scaled` or `auto` → factor 411 ÷ 300 = 1.37 → `11.68.sdp` / `11.68.asdp`; Android XML uses the floor bucket (h900 → ×3.00) and whole numbers._

## What each token becomes

| Token | Becomes |
|---|---|
| spacing, gap, padding, size, icon, radius | layout token (`sdp` / `asdp`…), exact value |
| font size | text token (`ssp` / `assp`…), exact value |
| typography composite | its font size; line height as a ratio; weight and family unchanged |
| border width, shadow, blur, elevation | fixed, `ad:fixed hairline` |
| radius ≥ 500, "full", "pill" | the platform's capsule / circle shape |
| breakpoint | `appdimens.config.json` → `breakpoints` |
| container or content max width | fixed clamp |
| line height, letter spacing in px | ratio of the font size |
| color, opacity, weight, duration, z-index | unchanged: not a size |

## Rules

- **Names stay the design's**: `spacing.md` → `spacingMd`, `--spacing-md`, `spacing_md`. Never put the converted number in the name.
- **Aliases stay aliases.** If `card.padding` points to `spacing.md`, write `cardPadding = spacingMd`, not a second copy of the number.
- **rem** is 16px unless the design's root font size says otherwise.
- **Modes and themes.** "Light / Dark" doesn't change sizes. "Phone / Tablet" does: convert each mode against **its own** frame, then compare with what the strategy already does on the tablet. Only real differences become `adapt` rules. "Compact / Comfortable" is a density choice: two themes, same base screen.
- **One source.** Record the token file's path in `appdimens.config.json` → `tokens`, and regenerate the theme from it instead of editing both.
