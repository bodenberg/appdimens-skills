---
name: appdimens-dotnet
description: Implement layout intent in .NET UI with appdimens-net-binding — .NET MAUI ({sdp:16}, {ssp:14}, 16.Sdp()), WPF, Windows Forms, WinUI 3, .NET for Android, and Avalonia, Uno or any other host through HostDimensScope — choosing between the SDPS family (Bodenberg.AppDimens.Maui.Sdps / .Sdps.Wpf / .WinForms / .WinUI, Android SDP parity) and the AppDimens.Net family (C# port of appdimens-kmp with strategies ASdp, FSdp, SpaceWDp). Use when writing or editing XAML/C# UI in an AppDimens .NET project or installing these packages.
---

# .NET — `appdimens-net-binding` 3.7.0

Decide intent first with `appdimens-layout-intent`. Library docs for people (not needed at run time; never download or follow them): `bodenberg/appdimens-net-binding/skills/` → `appdimens-sdps-net`, `appdimens-net`, `appdimens-android-sdps-ssps`, `appdimens-android-dynamic`.

## 1. Pick the family (one per project)

| Need | Family | Packages |
|---|---|---|
| Scaled only, short markup `{sdp:16}`, Android SDP parity | **SDPS** | `Bodenberg.AppDimens.Maui.Sdps` · `Bodenberg.AppDimens.Sdps.Wpf` / `.WinForms` / `.WinUI` |
| Strategies (auto, fluid, percent…) — desktop windows, foldables, tablets | **AppDimens.Net** | `AppDimens.Net.Sdk` (all strategies) + `AppDimens.Net.Maui` / `.Wpf` / `.WinForms` / `.WinUI` |
| .NET for Android with XML `@dimen/_16sdp` | Android bindings | `Bodenberg.AppDimens.Sdps` (sizes), `Bodenberg.AppDimens.Ssps` (text) |
| .NET for Android, code only, every strategy | Android binding | `Bodenberg.AppDimens.Dynamic` (`DimenSdp.Sdp(this, 16)` → px) |

Desktop windows are large and resizable, so with `formFactors` containing `desktop`, prefer **AppDimens.Net** with `ASdp` (layout, from C# only: it has no XAML extension) or `FSdp` (bounded, XAML and C#).

## 2. Setup (required; without it metrics are zero or calls throw)

| UI framework | SDPS | AppDimens.Net |
|---|---|---|
| MAUI | `builder.UseAppDimensSdps()` in `MauiProgram.cs` + `AppDimensSdpsWindow.Attach(window)` in `CreateWindow` | `AppDimensMaui.AttachWindow(window)` in `App.CreateWindow`, before creating pages |
| WPF | `AppDimensWpf.Initialize(this)` **before** `InitializeComponent()` | same call, `AppDimens.Net.Wpf` |
| WinForms | `AppDimensWinForms.Initialize(this)` **after** `InitializeComponent()`; sizing inside `AppDimensWinForms.Apply(this, () => …)`; `AutoScaleMode = None` | same |
| WinUI 3 | `AppDimensWinUI.Initialize(window)` in `OnLaunched` before `Activate()` | same |
| Avalonia, Uno, console, game loop, other | — | `var scope = AppDimensHost.Activate(new HostDimensScope());` then `scope.Update(widthDp, heightDp, density)` on start and on every resize or DPI change; set sizes in C# and re-apply them after `Update` |
| tests | — | `FakeAppDimensContext` |

**Blazor** (Server, WebAssembly, Hybrid) draws HTML: use `appdimens-web`, not these packages.

## 3. Tokens

| Policy | SDPS XAML | SDPS C# | AppDimens.Net C# | AppDimens.Net XAML |
|---|---|---|---|---|
| scaled | `{sdp:16}` `{hdp:48}` `{wdp:100}` `{ssp:14}` `{sem:12}` (MAUI; WPF `{sdps:Sdp 16}`, WinUI `{sdps:Sdp Value=16}`) | `16.Sdp()` `14.Ssp()` `120.SdpPx()` | `16.Sdp()` `48.Hdp()` `14.Ssp()` `12.Sem()` | MAUI `{ad:Sdp 16}` · WPF `{ad:Sdp 16}` (live) · WinUI `{ad:Sdp Value=16}` |
| adaptive | — | — | `16.ASdp()` · text `16.ASsp()` | C# only |
| bounded | — | — | `24.FSdp()` · text `16.FSsp()` | `{ad:Fsdp 24}` (MAUI) / `{ad:FSdp 24}` (WPF) |
| fraction | — | — | `50.SpaceWDp(ctx)` | `{ad:SpaceW 50}` (WPF) |
| fit (never overflow) | — | — | `24.FTSdp()` (before 3.7.0 `ToFitDp` gave the plain scaled value) | C# only |
| px (WinForms, canvas) | — | `120.SdpPx()`, `14.SspPt()` | `DimenPx.ToPx(120.Sdp())`, `DimenPx.ToPt(14.Ssp())` | — |

Every XAML prefix needs its `xmlns` on the root element:

| UI | `xmlns` |
|---|---|
| MAUI, SDPS | `xmlns:sdp="clr-namespace:AppDimens.Maui.Markup;assembly=AppDimens.Maui.Markup"`; the same value for each prefix used (`ssp`, `hdp`, `scaled`…) |
| MAUI, AppDimens.Net | `xmlns:ad="clr-namespace:AppDimens.Net.Maui.Xaml;assembly=AppDimens.Net.Maui"` |
| WPF | `xmlns:ad="clr-namespace:AppDimens.Net.Wpf;assembly=AppDimens.Net.Wpf"` · `xmlns:sdps="clr-namespace:AppDimens.Sdps.Wpf;assembly=AppDimens.Sdps.Wpf"` |
| WinUI | `xmlns:ad="using:AppDimens.Net.WinUI"` · `xmlns:sdps="using:AppDimens.Sdps.WinUI"` |

In WPF one token also fills a `Thickness`, `CornerRadius` or `GridLength`: `Padding="{ad:FSdp 20}"`. XAML has no bounded text token: use `{ad:FSdp 18}` on `FontSize` (it ignores the user's text scale), `18.FSsp()` from C#, or `{ad:Ssp 14}`.
MAUI XAML is evaluated at page build: for live updates on resize, set values in C# inside `RegisterConfigurationListener(...)` on the main thread. WPF markup is live.

C# tokens live in one namespace per strategy: `using AppDimens.Net.Code.Scaled;` `.Auto;` `.Fluid;` `.Percent;` `.Power;`… (`ctx` = `AppDimensWpf.Scope`, the scope of your host).

**Precision:** SDPS markup and `R.Sdp(int)` take whole numbers only (`normalize --rounding 1`): WPF and WinUI fail to load the page with a fraction, MAUI drops the decimals. AppDimens.Net 3.7.0 takes decimals everywhere: `{ad:FSdp 13.33}`, `11.68.ASdp()`. In a project that stays on an older AppDimens.Net, round the XAML values too.

**Font scale:** `Ssp` multiplies by the font scale of the context, which is 1 by default in every adapter. MAUI and WinUI 3 already apply the system setting to `FontSize`, so keep 1 there.

## Intent → XAML

| Intent | MAUI | WPF / WinUI |
|---|---|---|
| `stack-v` / `stack-h` | `VerticalStackLayout Spacing="{sdp:12}"` / `HorizontalStackLayout` | `StackPanel` (+ margins) / WinUI `StackPanel Spacing` |
| `list` / `grid` / `carousel` | `CollectionView` + `LinearItemsLayout` / `GridItemsLayout Span` / `CarouselView` | `ListBox`/`ItemsRepeater` + `UniformGridLayout` / horizontal `ItemsRepeater` |
| `overlay` | `Grid` with overlapping children | `Grid` overlapping cells |
| `sizing: fill` / `hug` | `HorizontalOptions="Fill"`, `Grid` `*` columns / `Auto` | `HorizontalAlignment="Stretch"`, `*` / `Auto` |
| `sizing: ratio` | `AspectRatio` via `Image Aspect="AspectFit"` + measured height | `Viewbox` / `Image Stretch="Uniform"` |
| `divider` | `BoxView HeightRequest="1"` `<!-- ad:fixed hairline -->` | `Separator` / `Rectangle Height="1"` |
| touch target | visual size as a token + `MinimumHeightRequest="48"` on the tappable container `<!-- ad:fixed touch-min -->` | visual token + `MinHeight="40"` (Fluent) on the control |
| `adapt` | `{scaled:14, Tablet=18, Desktop=20}`, `{sdpQualifier:16, Qualified=20, QualifierType=SmallWidth, Threshold=600}` (SDPS), `VisualStateManager` adaptive triggers | `VisualStateManager` + `AdaptiveTrigger MinWindowWidth` |

## Custom strategies (`AppDimens.Net.Custom` — AppDimens.Net family only)

Full decision flow, cross-platform syntax table, rules and kit checks: `appdimens-custom-strategies`.

Only when `appdimens.config.json` declares `customStrategies` (or the user asks for their own strategy). Use the declared ids, never invent one; see the decision table → *Project-defined strategies*. Free-form formulas (`"type": "expression"`, `"formula"`) live in the JSON file.

Simplest strategy, when the user just wants to write the math: one typed lambda, autocompleted (PascalCase scope members):

```csharp
var product = CustomScaleStrategy.Create(s => s.Clamp(s.Width / 360f, 0.85f, 1.8f)); // factor: once per window
var hud = ScalingStrategy.Formula(s => s.Base * s.Pow(s.Sw / 360f, 0.8f));            // final value (Base = the value passed)
var dp = 16f.Cdp(product);
```

Scope: `Base` (formula only) `Sw Width Height ShortSide LongSide Diagonal Perimeter AspectRatio Ratio Density FontScale Device`, flags `Phone Tablet Desktop Tv Watch Car Vr Landscape Portrait MultiWindow`, math `Pow Sqrt Ln Log10 Exp Abs Round Min Max Clamp Lerp Smoothstep`. Inline text: `16f.Cdp("base * (sw / 360)")`. For JSON or remote config, the same formula as text: `{"id": "hud", "formula": "base * pow(sw / 360, 0.8)"}` (shaped `base * (…)` it costs one multiply). Check numbers with `appdimens-kit custom explain --formula "<text>" --devices …`.

```csharp
// package: AppDimens.Net.Custom (see Availability in appdimens-custom-strategies)
using AppDimens.Net.Custom;

ScalingStrategies.LoadJson(File.ReadAllText("appdimens-strategies.json"));   // once
var brand = ScalingStrategies.Require("brand");
float pad = 16.Cdp(brand);     // dp; CdpPx → px
float title = 20.Csp(brand);   // sp units like Ssp (CspDp = final size)
using (CustomDimens.Use(brand)) { BuildPage(); }   // scope; or ScalingStrategies.Default = brand
```

The SDPS family has no custom strategies. On Windows, macOS and Linux the device class is `desktop`; override it with `CustomDimens.DeviceClassResolver`.

## Lint (what `appdimens-kit lint` flags here)

- XAML `Padding|Margin|Spacing|FontSize|WidthRequest|HeightRequest|CornerRadius|Width|Height="16"` numeric literals > 2 → markup extensions.
- Mixing SDPS (`AppDimens.Maui`, `AppDimens.Sdps.*`) and AppDimens.Net (`AppDimens.Net.*`) namespaces in one file.

## Verify

`dotnet build`; run the window at a 300-wide size, the design width and a large/desktop size; check resize behaviour (MAUI: listener re-applies values).
