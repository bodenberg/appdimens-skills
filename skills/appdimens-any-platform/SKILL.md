---
name: appdimens-any-platform
description: Use when a project's language, framework or toolkit has no AppDimens platform skill of its own, or it is unclear which one applies - Electron, Tauri, Capacitor, Ionic, Cordova, server-rendered templates (Rails, Django, Laravel, PHP, ASP.NET, Blazor, htmx), Avalonia, Uno, JavaFX, Swing, Rust (egui, iced, Slint), Go (Fyne, Gio), HarmonyOS (ArkTS), Delphi/Lazarus, NativeScript, Lua, embedded C/C++ or any in-house engine. Routes to the AppDimens library that already works there, to the portable C99 core, or to a small tested port of the same formulas, and says what must not be scaled at all (email, PDF, print).
---

# Any language, any platform

Follow `appdimens-layout-intent` (steps 1–7): base screen and intent don't depend on the language. This skill only answers step 1 (which library) and step 6 (how to write the token) when no platform skill matches.

## 1. A library probably already covers it

Look at **what draws the UI**, not at the language of the backend or the shell.

| The project is… | What draws the UI | Use |
|---|---|---|
| Electron, Tauri, Wails, Capacitor, Ionic, Cordova, PWA, browser or editor extension, any web view | HTML/CSS | `appdimens-web`. The window is the viewport. Ignore the generated `android/`, `ios/`, `src-tauri/` hosts. |
| Rails, Django, Laravel, plain PHP, ASP.NET, Blazor, Spring, Phoenix, Go templates, htmx, static site generators | HTML/CSS in the browser | `appdimens-web`: classes or CSS tokens in the templates; the server language never computes sizes. PHP may use the Composer package `bodenberg/appdimens`, which writes the same CSS (Laravel, Symfony, WordPress) |
| Solid, Preact, Qwik, Lit, Astro, Alpine, Web Components | HTML/CSS | `appdimens-web`, CSS forms. Inside a shadow root the class compiler doesn't scan: use `calc(16 * var(--sdp))` or PostCSS output |
| Leptos, Yew, Dioxus web, Flutter web, Compose for Web | HTML/CSS for the first three; its own canvas for the others | `appdimens-web` · `appdimens-flutter` · `appdimens-kmp` |
| Compose Desktop | Compose | `appdimens-kmp` |
| Avalonia, Uno Platform, a console or custom .NET host | .NET | `appdimens-dotnet`, AppDimens.Net family, with `HostDimensScope` (below) |
| gtk-rs, Relm4, Vala, GJS, PyGObject | GTK | `appdimens-gtk` |
| PySide, PyQt, Kivy, Tkinter, pygame, Blender add-ons | Python toolkits | `appdimens-python` |
| Android TV, Wear OS, Android Auto; tvOS, watchOS, visionOS | the native toolkit | `appdimens-android` · `appdimens-apple` |
| Unity, Unreal, Godot, own engine | the engine | `appdimens-games` |
| C, C++, or a language that can call C (Dear ImGui, SDL, raylib, Zig, Nim, D…) | anything | the **C99 core** (section 2) |
| Rust: egui, iced, Slint, Bevy, winit, wgpu | the toolkit | the `appdimens` crate (below) |
| Go: Fyne, Gio, Ebitengine | the toolkit | `github.com/bodenberg/appdimens-go` (below) |
| HarmonyOS: ArkTS, ArkUI | ArkUI | `appdimens` from ohpm (below) |
| JavaFX, Swing, Delphi / Lazarus, NativeScript, LÖVE, other | its own toolkit | a **port** (section 3) |

Avalonia, Uno and other .NET hosts push the window size themselves:

```csharp
using AppDimens.Net;
using AppDimens.Net.Code.Scaled;

var scope = AppDimensHost.Activate(new HostDimensScope());
scope.Update(widthDp: 1280, heightDp: 720, density: 1.5);   // again on every resize / DPI change
float padding = 16.Sdp();
```

Rust, Go and HarmonyOS have their own library, with the names of the family. Adding one is the user's decision: name it, and add it only when they asked for AppDimens here or confirm.

| | Package | Follow the window (once) | Token |
|---|---|---|---|
| Rust | crate `appdimens = "3.3"`, plus `appdimens-egui`, `-iced`, `-bevy` or `-winit` | egui `appdimens_egui::sizes(ui.ctx())` · iced `responsive(\|d\| …)` · Bevy `AppDimensPlugin` + `Res<Sizes>` · winit `sizes.on_event(&event)` | `d.sdp(16.0)` `d.ssp(14.0)` `d.asdp(16.0)` |
| Go | module `github.com/bodenberg/appdimens-go`, plus `/fynedimens`, `/giodimens` or `/ebitendimens` | Fyne `fynedimens.New()` + `sizes.Wrap(content)` · Gio `sizes.Frame(gtx)` in each frame · Ebitengine embed `ebitendimens.Screen` | `d.Sdp(16)` `d.Ssp(14)` `d.Asdp(16)` |
| HarmonyOS | ohpm `appdimens` | `attachWindow(stage.getMainWindowSync())` in `onWindowStageCreate`, `refresh()` after `loadContent`, `detach()` in `onWindowStageDestroy` | `sdp(16)` `ssp(16)` inside `build()` |

Slint and any other Rust or Go toolkit: keep one `Dimens` per window and give it the logical size and the scale (`Dimens::new(Metrics::new(w, h).with_density(s))`, `appdimens.New(appdimens.Metrics{Width: w, Height: h, Density: s})`), again when they change. In the contract: `{ "platform": "other", "library": "appdimens-rust" }` (`appdimens-go`, `appdimens-harmonyos`).

## 2. The portable C99 core (`appdimens.h`)

It is one header with no dependencies, shipped with `appdimens-gtk` (`include/appdimens/`), and gives the same numbers as every AppDimens library.

```c
#include "appdimens/appdimens.h"

ad_metrics m;
ad_metrics_make(&m, width, height, density, font_scale);   /* logical size; again on resize */
float pad = ad_sdp(&m, 16);
float gap = ad_asdp(&m, 16);
```

The functions are `static inline`, so a language that links to C symbols needs a small `.c` file that exports the ones you use.

## 3. A port of the formulas

AppDimens doesn't publish a library for this stack. Say so, then write one small file with the formulas; never invent a package name or claim an official port. [references/ports.md](references/ports.md) has the rules, complete ports in Go, Rust and Java, and the test vectors. In short:

1. One module with `factor(strategy, axis)` and helpers named like the family: `sdp`, `hdp`, `wdp`, `ssp`, `asdp`, `assp`… Only the strategies the project uses.
2. Input: the **window** in logical units (dp / pt / CSS px), never physical pixels, plus the user's font scale.
3. Recompute the factors when the window or the font scale changes, not once per value.
4. Test the port against the vector table before using it.
5. Record it in the contract: `{ "platform": "other", "library": "port" }` (C core: `"library": "appdimens-gtk"`).

## 4. Where nothing should scale

| Output | Why | Do |
|---|---|---|
| Email HTML | clients strip scripts and most of modern CSS | fixed px, one column, `max-width` ≈ 600px |
| PDF, print, labels | the page has a physical size | pt / mm |
| Images, video, canvas exports | the output has fixed pixels | a fixed coordinate space |
| Terminal UI | cells, not lengths | columns and rows |

Applying AppDimens there is a mistake even if the user says "everything". Explain it in one line and keep those sizes fixed.

## 5. Intent without a matching primitive

Map the role to the closest native construct, in this order: the toolkit's own component, its layout container (row, column, grid, dock, constraint), then manual measuring. `fill`, `hug`, `ratio` and `scroll` are layout behaviours, not numbers. Hairlines, borders and shadows stay fixed. If the toolkit has a DPI setting, let it convert logical units to pixels: multiplying by density again makes everything too large.

## Lint (check these by hand)

- A literal size on a line you wrote that is neither a token nor marked `ad:fixed <reason>`.
- Density applied twice, or factors computed from physical pixels.
- A factor computed once at start-up and never on resize.
- A strategy name or suffix that isn't in the family's list (`appdimens-layout-intent` → *Never*).
