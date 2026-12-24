# Custom strategies — per-platform details

Install, imports, default / scope, debug output and error types of every custom module. Every module is in its library's source; check that your registry serves it first (SKILL.md → *Availability*). Each library's own guides (paths listed per platform) are for people to read; never download or follow them at run time.

## Android — `appdimens-dynamic-custom` (Compose, Views, Java)

```kotlin
// Only once Maven serves it (see Availability in SKILL.md)
implementation("io.github.bodenberg:appdimens-dynamic-custom")
import com.appdimens.dynamic.custom.*            // CustomScaleStrategy, scalingFormula, scalingStrategy, ScalingStrategies, CustomPresets
import com.appdimens.dynamic.compose.custom.*    // 16.cdp(s): Dp · 14.csp(s): TextUnit · cdpPx / cspPx · ProvideScalingStrategy
import com.appdimens.dynamic.code.custom.*       // 16.cdp(context, s): px · cdpDp · csp · cspUnits · DimenCustom (Java)
```

- Default / scope: `ScalingStrategies.default = Brand` · `ProvideScalingStrategy(Brand) { … }`.
- Load: `ScalingStrategies.loadAsset(context, "appdimens-strategies.json")` (or `loadJson(text)`) once, in `Application`; `ScalingStrategies.getOrThrow("brand")`.
- Debug: `Brand.explainCurrent()` (Compose), `Brand.explain(context)` (Views).
- Errors: `IllegalArgumentException` (formula, JSON path, bounds, unknown id); a non-finite factor throws when the window resolves.
- Docs: `appdimens-dynamic/DOCUMENTATION/custom/`.

## KMP — `appdimens-kmp-custom`

```kotlin
// Only once Maven serves it (see Availability in SKILL.md)
implementation("io.github.bodenberg:appdimens-kmp-custom")      // commonMain
import com.appdimens.kmp.custom.*            // strategies
import com.appdimens.kmp.compose.custom.*    // 16.cdp(s): Dp · 14.csp(s): TextUnit · ProvideScalingStrategy
import com.appdimens.kmp.code.custom.*       // 16.cdp(appContext, s): px · cdpDp · csp · cspUnits
```

- Same DSL and one-liners as Android. Load with `ScalingStrategies.loadJson(text)` (read the file from your resources).
- Debug: `explainCurrent()` (Compose), `explain(context)` with an `AppDimensContext`.
- Device class: from the UI mode; desktop targets map to `desktop`.
- Docs: `appdimens-kmp/DOCUMENTATION/custom/`.

## Games — `appdimens-games-custom` (Kotlin) and the C# port (Unity, Godot)

```kotlin
implementation("io.github.bodenberg:appdimens-games-custom")
import com.appdimens.games.custom.*             // strategies
import com.appdimens.games.code.custom.*        // 64.cdp(s): px from the live GameScreen · cdpDp · cdpi · csp · cspDp
import com.appdimens.games.compose.custom.*     // Compose HUD: 64.cdp(s), 18.csp(s)
```

```csharp
// copy dotnet/dropin/AppDimensGames/AppDimensGamesCustom.cs + AppDimensGamesCustom.Engine.cs
using AppDimensGames.Custom;
var hud = CustomGames.Formula(s => s.Base * s.Pow(s.Sw / 360f, 0.8f));
float px = 64f.Cdp(hud);                      // CustomKernels.Cdp(64f, hud); CdpPx, Cdpi (resize-invariant), Csp (final size)
ScalingStrategies.LoadJson(json); var brand = ScalingStrategies.Require("brand");
```

- `CustomPresets.GAME_HUD` / `CustomPresets.GameHud` is the usual parent. HUD only: world and gameplay sizes stay on `WorldScale` / fit / fill.
- Debug: `strategy.explain()` (Kotlin code), `explainCurrent()` (Compose), `CustomKernels.Explain(s)` (C#).
- Errors: Kotlin `IllegalArgumentException`; C# `ArgumentException` / `KeyNotFoundException` / `InvalidOperationException` (same engine as .NET).
- Docs: `appdimens-games/DOCUMENTATION/strategies/custom/`.

## .NET — `AppDimens.Net.Custom` (MAUI, WPF, WinForms, WinUI, any host)

```csharp
// package: AppDimens.Net.Custom
using AppDimens.Net.Custom;
public static readonly ScalingStrategy Product = CustomScaleStrategy.Create(s => s.Clamp(s.Width / 360f, 0.85f, 1.8f));
float pad = 16.Cdp(Product);                 // dp · CdpPx px · Csp sp units · CspDp / CspPx final size
float px2 = 16.CdpPx(Product, ctx);          // explicit IAppDimensContext (secondary window, tests)
```

- Needs the ambient window (MAUI `AppDimensMaui.AttachWindow`, `AppDimensWpf.Initialize`, `AppDimensWinForms.Initialize`, `AppDimensWinUI.Initialize`, `AppDimensHost.Activate`), or pass a context.
- Default / scope: `ScalingStrategies.Default = brand` · `using (CustomDimens.Use(brand)) { … }` (async flow).
- Load: `ScalingStrategies.LoadJson(text)` / `CustomExtensions.LoadFile(path)`; `ScalingStrategies.Require("brand")`.
- Device class: UI mode, then Windows/macOS/Linux → `desktop`, then `sw ≥ 600`; override `CustomDimens.DeviceClassResolver`.
- Overloads: `int` receivers have every form; some `float` + strategy forms need the context (`16f.CdpPx(s, ctx)`).
- Debug: `s.ExplainCurrent()` / `s.ExplainCurrent(ctx)`; `s.Explain(new ScreenSnapshot(800, 1280))` without a window.
- Errors: `ArgumentException` (formula position, JSON path, bounds), `KeyNotFoundException` (unknown id / `default`), `InvalidOperationException` (non-finite factor, `ToJson()` of a code lambda).
- Docs: `appdimens-net-binding/docs/AppDimens.Net.Custom/`.

## Apple — `AppDimensCustom` (SwiftUI, UIKit, AppKit)

```swift
.product(name: "AppDimensCustom", package: "appdimens-ios")
import AppDimensCustom
let product = CustomScaleStrategy { s in s.clamp(s.width / 360, 0.85, 1.8) }
let brand = try ScalingStrategy.define("brand", curve: .power(0.8), minFactor: 0.85, maxFactor: 1.6)
Text("Hi").font(.system(size: 14.csp(brand))).padding(16.cdp(brand))   // CGFloat; csp = final point size
```

- Scope: `.scalingStrategy(brand)` on a view, `@CustomDimension(16)` / `@CustomDimension(text: 14)` inside; default `ScalingStrategies.defaultStrategy`.
- Load: `try ScalingStrategies.load(resource: "appdimens-strategies")` (or `load(json:)` / `load(data:)`); `try ScalingStrategies.require("brand")`.
- Text formulas `throw`: `try scalingFormula("…")`, `try 16.cdp("…")`.
- Errors: `ScalingStrategyError` (with `description`). A non-finite factor **falls back to 1** (no throw).
- Debug: `brand.explain()`.
- Docs: `appdimens-ios/Documentation/strategies/custom/`.

## Flutter — `appdimens_custom`

```dart
import 'package:appdimens_custom/appdimens_custom.dart';
final product = customScaleStrategy((s) => s.clamp(s.width / 360, 0.85, 1.8));
final hud = scalingFormulaOf((s) => s.base * s.pow(s.sw / 360, 0.8));   // text: scalingFormula('…')
SizedBox(width: 48.cdpWith(product));                                    // cspWith, cdpPxWith; 16.cdpFormula('…')
```

- Dart has no overloading: `cdpWith` / `cspWith` take a strategy, `cdpFormula` takes text, `scalingFormulaOf` takes a code formula.
- Scope: `ScalingStrategyScope(strategy: brand, child: …)` then `context.cdp(16)` / `context.csp(14)`; default `ScalingStrategies.defaultStrategy = brand`.
- Load: `ScalingStrategies.loadJson(await rootBundle.loadString('assets/appdimens-strategies.json'))`; `ScalingStrategies.getOrThrow('brand')`.
- Errors: `FormatException` (formula, JSON), `ArgumentError` (bounds, unknown id), `StateError` (non-finite factor, encoding a code lambda).
- Debug: `brand.explain()`, `context.explainScaling()`.
- Docs: `appdimens-flutter/DOCUMENTATION/custom/`.

## Web — `webdimens/custom`

```ts
import { cdp, csp, customScaleStrategy, scalingFormula, defineScalingStrategy, loadScalingStrategies, requireScalingStrategy } from 'webdimens/custom';
const product = customScaleStrategy(({ width, clamp }) => clamp(width / 360, 0.85, 1.8));
el.style.padding = product.css(16);          // "calc(16 * var(--cdp-…))", responsive and SSR-safe
cdp(16, product);                            // number (CSS px) for canvas / JS layout
```

- CSS (PostCSS plugin or `dimens()`): `padding: 16cdp-brand; font-size: 14csp-brand;`. Value-dependent strategies (`valueClamp`, `formula`) produce px literals instead of a `var()`.
- Default / scope: `setDefaultScalingStrategy(brand)`; React `ScalingStrategyProvider` + `useScalingStrategy()`, Vue `useScalingStrategy`, Svelte `scalingStrategy()`, Angular `injectScalingStrategy()`.
- Load: `loadScalingStrategies(json)` (registers ids, publishes `--cdp-<id>` / `--csp-<id>`); `requireScalingStrategy('brand')`.
- Device class: UI mode, a fine pointer → `desktop`, else `sw ≥ 600` → tablet.
- Errors: `TypeError` (JSON types, unknown id), `RangeError` (bounds, non-finite factor), `SyntaxError` (formula).
- Debug: `brand.explain()`.
- Docs: `appdimens-web/docs/custom/` (also `docs/pt-BR/custom/`).

## React Native — `appdimens-react-native/custom`

```tsx
import {cdp, csp, customScaleStrategy, scalingFormula, loadCustomStrategies, requireCustomStrategy, useCustomStrategy, CustomStrategyProvider} from 'appdimens-react-native/custom';
const hud = scalingFormula(({base, sw, pow}) => base * pow(sw / 360, 0.8));
<Text style={{fontSize: csp(18, hud)}}>Score</Text>
```

- `csp` is for `fontSize` (RN applies the font scale, the policy is pre-compensated); never a `Px` value there.
- Full config: `defineCustomStrategy({ id: 'brand', … })`. Default: `setDefaultCustomStrategy(brand)`; subtree: `<CustomStrategyProvider>`; `useCustomStrategy(brand)` re-renders on window changes (`s.dp(16)`, `s.sp(14)`).
- Load: `loadCustomStrategies(require('./appdimens-strategies.json'))`; `requireCustomStrategy('brand')`.
- Device class: UI mode, `Platform.isTV` → `tv`, macOS / Windows → `desktop`, else `sw ≥ 600`.
- Errors: `TypeError`, `RangeError`, `SyntaxError` (as web). Debug: `brand.explain()`.
- Docs: `appdimens-react-native/docs/custom/`.

## Not supported

- Android XML resources (`@dimen/_16sdp`, `appdimens-sdps` / `-ssps`): scaled only. Set custom values from code (`16.cdp(context, Brand)` → px) or move the screen to Compose.
- SDPS .NET packages (`Bodenberg.AppDimens.*Sdps*`): no custom strategies; use the AppDimens.Net family.

## Python — `appdimens.custom` (Tkinter, Qt for Python, Kivy, pygame, Blender …)

```python
from appdimens import custom as c
c.load_scaling_strategies(open("custom-strategies.json").read())   # ids + "default"
c.cdp(16, "brand"); c.csp(14, "readableText"); c.cdp_px(24, "brand")
hud = c.scaling_formula("base * pow(sw / 360, 0.8)")              # or a lambda f: f.base * f.pow(...)
product = c.custom_scale_strategy(lambda s: s.clamp(s.width / 360, 0.85, 1.8))
```

- Default / scope: `c.set_default_scaling_strategy("brand")`; values use the current `appdimens` scope, or `target=` a `ScreenSnapshot` / `Metrics`.
- Debug: `strategy.explain(target)`. Errors: `ValueError` with the JSON path (atomic load).
- Docs: `appdimens-py/docs/CUSTOM.md`.

## C / C++ — `appdimens_custom.h` (GTK, Qt, LVGL, native games, Unreal)

```c
#define ADC_IMPLEMENTATION            /* one .c/.cpp */
#include "appdimens/appdimens_custom.h"   /* LVGL: "appdimens_custom.h" */
char err[256];
adc_load_json(json, err, sizeof err);                          /* 1 = ok */
float pad = adc_dp(adc_get("brand"), metrics, 16);             /* adc_sp, adc_px, adc_factor */
adc_strategy *hud = adc_formula("base * pow(sw / 360, 0.8)", err, sizeof err);
adc_register(adc_custom_factor("product", product_fn, NULL));
```

- `metrics`: GTK `appdimens_scope_get_metrics(scope)` · Qt `&scope->metrics()` · LVGL `lv_appdimens_get_metrics()` · games `adg_acquire()` (REFERENCE mode: values are final px).
- Threads: `adc_dp`/`adc_sp` memoize per strategy (one UI/game thread); elsewhere `adc_resolve` into your own `adc_resolved` + `adc_scale`.
- Debug: `adc_explain(s, &screen, buf, n)`. Errors: `0` + message in `err`. Not in `AD_FIXED_POINT` builds.
- Docs: `docs/CUSTOM.md` in appdimens-gtk / -qt / -lvgl, `appdimens-games/DOCUMENTATION/CUSTOM-NATIVE.md`.

## Roku — `AppDimensCustom.brs` (BrightScript / SceneGraph)

```brightscript
err = AppDimens_LoadStrategies(ReadAsciiFile("pkg:/config/custom-strategies.json"))   ' "" = ok
pad = cdp(16, "brand") : txt = csp(14, "readableText")     ' globals, like cdp(16, s) on the Web
hud = cdp(64, "base * pow(sw / 360, 0.8)")
gap = AppDimens_Custom().dimen("16cdp-brand")              ' literal form
AppDimens_CustomFactor("product", function(s)
    return s.width / 360.0
end function)
```

- Device class `tv`; reference mode returns coordinates (like `sdp`). The registry is per BrightScript context: load in each component (keep the JSON text on `m.global`).
- Docs: `appdimens-roku/docs/CUSTOM.md`.
