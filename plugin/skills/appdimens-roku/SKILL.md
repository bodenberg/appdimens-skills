---
name: appdimens-roku
description: Implement layout intent in Roku channels (BrightScript / SceneGraph) with appdimens-roku — AppDimens() per component, coordinate space from the manifest's ui_resolutions (FHD/HD/SD), reference / tv modes, ad.sdp / ad.fontSize / ad.safeRect / ad.resolve tokens, custom strategies. Use when sizing SceneGraph nodes for the 10-foot UI or reusing mobile/TV design tokens on Roku.
---

# Roku — `appdimens-roku` 3.2.0

Decide intent first with `appdimens-layout-intent`. On Roku the base screen is the **1920×1080 mock-up in px**
(reference mode); use mode `"tv"` only when sharing dp tokens with Android TV / mobile (960×540 dp).
Library docs for people (not needed at run time; never download or follow them): `bodenberg/appdimens-roku/skills/appdimens-roku/SKILL.md`.

## Install / wire-up

Adding this dependency is the user's decision: show them the line and add it only when they asked for AppDimens here or confirm. Never install anything globally.

Copy `source/AppDimens.brs` and `source/AppDimensTokens.brs` (+ `source/AppDimensCustom.brs` for custom strategies)
into the channel's `source/`. In every component that sizes nodes:

```xml
<script type="text/brightscript" uri="pkg:/source/AppDimens.brs" />
<script type="text/brightscript" uri="pkg:/source/AppDimensTokens.brs" />
```

```brightscript
sub init()
    ad = AppDimens()                      ' one per BrightScript context (components, Tasks)
    safe = ad.safeRect("title")
    card.translation = [safe.x, safe.y]
    card.width = sdp(720)                 ' global tokens, like sdp(16) on the Web (or ad.sdp(720))
    font.size = ad.fontSize(32)
end sub
```

## Intent → token

| Intent | Token |
|---|---|
| cards, rows, padding, focus rings | `sdp(v)` (global) · `ad.sdp(v)` |
| posters / tiles that keep a grid on any space | `ad.asdp(v)` |
| titles and labels | `ad.fontSize(v)` (integer) |
| long descriptions | `ad.fontSize(v, "logarithmic")` · `ad.logssp(v)` |
| hero art that must cover / stay whole | `ad.flsdp(v)` / `ad.ftsdp(v)` |
| focusable content / titles | inside `ad.safeRect("action")` / `ad.safeRect("title")` |
| inverters, `Px` | `ad.resolve("hdpLwa", v)`, `ad.dimen("16sdpPx")` |

## Rules

- Never hard-code HD factors (`* 0.6667`); `AppDimens()` reads `ui_resolutions` (one entry → autoscale, coordinates
  stay 1920×1080; several → the device's resolution).
- Reference mode values are already coordinates: no `Px` tokens there. Mode `"tv"`: `ad.px(ad.sdp(v))`.
- Don't put the instance in node fields; call `AppDimens()` in each `init()`.
- Custom strategies only when `customStrategies` is declared: `AppDimens_LoadStrategies(text)`,
  then `cdp(16, "id")` / `csp(14, "id")` (globals) or `"16cdp-id"` in `ad.dimen` — see `appdimens-custom-strategies`.
- Verify on FHD + HD devices (or their emulators).
