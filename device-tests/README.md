# Device tests

`npm test` checks the kit's formulas. These tests check that the **libraries, on real toolkits, give the sizes the skills promise**, with screens that agents wrote from the skills (the `evals/` cases).

Each test draws a screen, measures it and prints `ADRESULT {json}` lines. `check.mjs` compares every line with the kit: the size of each token on that window, and the design size of each node on the base screen.

| Folder | Runs on | What it covers |
|---|---|---|
| `android/` | Emulator, API 35, at 360 × 800, 411 × 914 and 800 × 1280 dp | Compose tokens of every strategy, XML resources, a Views list, a grid, a theme from Figma variables; custom strategies and `appdimens-games` built from source |
| `flutter/` | Host and Android emulator | Tokens and a product list |
| `ios/` | iPhone simulator, 5 window sizes | SwiftUI tokens and a settings screen |
| `compose-desktop/` | Linux, real windows | KMP tokens and window resize |
| `wpf/` | Windows, real windows | C# tokens and live XAML extensions |

They run in `.github/workflows/device-tests.yml` when this folder or the formulas change, or by hand (*Run workflow*). They aren't part of the npm package or the plugin.
