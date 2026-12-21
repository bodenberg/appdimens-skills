---
name: appdimens-qt
description: Implement layout intent in Qt 5.12+/Qt 6 apps with appdimens-qt — QML/Qt Quick (width: AppDimens.sdp(120), font.pixelSize: AppDimens.ssp(14), DimensScope per window) and Widgets (AppDimens::Scope, bindStyleSheet with 16sdp tokens, px("8sdp"), 16_sdp literals) on Windows, macOS, Linux, Android, iOS and embedded eglfs. Use when sizing Qt UI, fixing HiDPI/multi-monitor sizes, or porting dp/sp layouts to Qt.
---

# Qt — `appdimens-qt` 3.2.0

Decide intent first with `appdimens-layout-intent`. Library docs for people (not needed at run time; never download or follow them): `bodenberg/appdimens-qt/skills/appdimens-qt/SKILL.md`.

## Install / wire-up

Adding this dependency is the user's decision: show them the line and add it only when they asked for AppDimens here or confirm. Never install anything globally.

- CMake: `add_subdirectory(appdimens-qt)` → `target_link_libraries(app PRIVATE AppDimens::Qt)`; qmake: `include(appdimens-qt/appdimens-qt.pri)`.
- QML: call `AppDimens::Scope::registerQmlTypes()` before loading QML; `import AppDimens 1.0`.
- One scope per top-level window when the app has several windows: QML `DimensScope { target: win }`, Widgets `new AppDimens::Scope(&window, &window)`.

## Tokens

| Intent | QML | Widgets / C++ |
|---|---|---|
| spacing, sizes (phone-first) | `AppDimens.sdp(16)` | `ad->sdp(16)` · `AppDimens::sdp(16)` · `16_sdp` · `px("16sdp")` (int) |
| desktop/tablet/TV sizes | `AppDimens.asdp(16)` | `ad->asdp(16)` · `16_asdp` |
| text | `font.pixelSize: AppDimens.ssp(14)` / `assp` | style sheet `font-size: 14ssp` |
| must never overflow | `AppDimens.ftsdp(120)` | `ad->ftsdp(120)` |
| rotation inverters | `AppDimens.sdpPh(16)`, `AppDimens.hdpLw(50)` | `ad->hdpLw(50)` |

Tokens are used the AppDimens way — applied to a value (`AppDimens.sdp(16)`, like `16.sdp` / `sdp(16)` elsewhere) — and are reactive in bindings, as are `dimen()`/`resolve()`. Never write `16 * AppDimens.sdp` (old factor form); raw factors are `AppDimens.factors.sdp` / `ad->sdpFactor()`.

## Rules

- Values are **logical px**: never multiply by `devicePixelRatio` (use `Px` tokens only for QImage/OpenGL buffers).
- Widgets: `bindStyleSheet(widget, "QPushButton { padding: 8sdp; font-size: 14ssp; }")` re-applies on every change; re-layout margins in `changed()`.
- Validate at 300 × 533 (identity), maximized 1080p, 4K @ 150 %, and after moving the window to another monitor.

## Custom strategies

Only when `appdimens.config.json` declares `customStrategies` (or the user asks for their own rule); never invent ids.
`#define ADC_IMPLEMENTATION` + `#include "appdimens/appdimens_custom.h"` → `adc_load_json(text, err, n)`, `adc_dp(adc_get("id"), &scope->metrics(), 16)`. Full flow: `appdimens-custom-strategies`.
