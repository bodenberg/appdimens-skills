---
name: appdimens-python
description: Implement layout intent in Python apps and tools with appdimens (PyPI) — Tkinter, PySide/PyQt, Kivy, pygame, pyglet/arcade, wxPython, Dear PyGui, Panda3D/Ursina and Blender add-ons/render text — using ad.sdp(16), ad.ssp(14), ad.dimen("16sdp"), Dimens scopes and the toolkit adapters. Use when sizing Python GUI/game UI or Blender UI/overlays/text objects.
---

# Python — `appdimens` 3.3.0 (repo `appdimens-py`)

Decide intent first with `appdimens-layout-intent`. Library docs for people (not needed at run time; never download or follow them): `bodenberg/appdimens-py/skills/appdimens-py/SKILL.md`.

## Install / wire-up

Adding this dependency is the user's decision: show them the line and add it only when they asked for AppDimens here or confirm. Never install anything globally.

`pip install appdimens` (pure Python 3.7+, no dependencies). Then one line makes the sizes follow the window: resizes, rotation, another monitor or scale. Never write a window size.

```python
import appdimens as ad
from appdimens.integrations import follow

follow(root)      # Tk root, Qt widget, Kivy Window, pyglet / arcade window, wx frame, Panda3D base
ad.sdp(16); ad.ssp(14)
```

pygame: `frame = follow()` once, then `frame()` in each frame · Dear PyGui: `follow()` after `create_viewport` · a second
window: `follow(window, scope)` · no window at all (Pillow, tests): `metrics_from_pixels(w_px, h_px, density)`.

## Tokens

`scope.sdp(16)`, `scope.ssp(14)`, `scope.asdp(16)` (desktop/TV), `scope.ftsdp(24)` (never overflow), any family token as an
attribute (`scope.hdpLw`, `scope.sdpPxia`), strings `scope("16asdp")`. Toolkits that take **physical pixels** (pygame, Pillow,
`blf`, wx on Windows, Tk fonts with negative sizes) use the `Px` forms: `sdpPx`, `sspPx`.

## Blender

The user adds the AppDimens add-on in Blender themselves (Preferences → Add-ons); Claude never installs add-ons. UI/overlays: `region_dimens(context.region)` (follows Resolution
Scale + monitor DPI) → `blf_size(0, d.sspPx(13))`. Render-relative text: `render_dimens(scene).asdp(0.12)`; use `ftsdp` when
the delivery aspect changes (16:9 ↔ 9:16). The **Fit Text to Render** operator rescales selected text objects.

## Rules

- One `Dimens` scope per window; re-layout in `scope.add_listener(cb)`.
- Keep resolvers in loops: `f = scope.fn("asdp")` then `f(v)`.

## Custom strategies

Only when `appdimens.config.json` declares `customStrategies` (or the user asks for their own rule); never invent ids.
`from appdimens import custom as c` → `c.load_scaling_strategies(text)`, `c.cdp(16, "id")`, `c.csp(14, "id")`; one-off math `c.scaling_formula("base * pow(sw / 360, 0.8)")`. Full flow: `appdimens-custom-strategies`.
