# Porting the AppDimens formulas

For stacks with no AppDimens library (see SKILL.md, section 1, first). The constants are the same in every library, so a correct port gives the same sizes as the Android, iOS or web app.

## Formulas

`w × h` is the window in logical units. `d` is the axis: `s` = min(w, h), `h` = height, `w` = width. `short` and `long` are the smaller and larger side.

| Strategy | Factor |
|---|---|
| scaled, percent | `d / 300` |
| auto | `d ≤ 480`: `d / 300`; above: `1.6 + 0.4 · ln(1 + (d − 480) / 300)` |
| power | `(d / 300) ^ 0.75` |
| fluid | `0.8` up to 320, `1.2` from 768, linear between |
| interpolated | `0.5 + 0.5 · d / 300` |
| logarithmic | `1 + 0.4 · ln(d / 300)` |
| diagonal | `√(short² + long²) / 611.6305` |
| perimeter | `(short + long) / 833` |
| fit / fill | min / max of `short / 300` and `long / 533` |
| density | `dpi / 160` |
| suffix `a` | `L = ln(long / short / 1.78)`; scaled: `1 + (d − 300) · (1/300 + 0.08/30 · L)`; others: `factor · (1 + 0.08/30 · L)` |

`dp` = value × factor. `sp` = value × factor × font scale. `em` = value × factor. `spaceW(p)` = p % of the width.

## Rules

- Keep full precision; round only when the toolkit needs integers, at the last step.
- A window with zero size (minimised, not laid out yet) must keep the previous factors.
- Swap an immutable snapshot on resize, so one frame never mixes two window sizes.
- Hand out sizes from the project's theme (`spaceMd`, `textBody`), with base values converted from the base screen. Widgets shouldn't call the port with raw design numbers.

## Test vectors

Compare to 4 decimals. `sdpa` is scaled with the `a` suffix.

<!-- vectors:start -->
| screen (dpi) | scaled | auto | power | fluid | interpolated | logarithmic | diagonal | perimeter | fit | fill | density | hdp | wdp | sdpa | asdpa |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 300×533 (160) | 1.0000 | 1.0000 | 1.0000 | 0.8000 | 1.0000 | 1.0000 | 1.0000 | 1.0000 | 1.0000 | 1.0000 | 1.0000 | 1.7767 | 1.0000 | 1.0000 | 1.0000 |
| 320×568 (160) | 1.0667 | 1.0667 | 1.0496 | 0.8000 | 1.0333 | 1.0258 | 1.0659 | 1.0660 | 1.0657 | 1.0667 | 1.0000 | 1.8933 | 1.0667 | 1.0665 | 1.0667 |
| 411×914 (420) | 1.3700 | 1.3700 | 1.2663 | 0.8813 | 1.1850 | 1.1259 | 1.6385 | 1.5906 | 1.3700 | 1.7148 | 2.6250 | 3.0467 | 1.3700 | 1.4359 | 1.3708 |
| 393×852 (480) | 1.3100 | 1.3100 | 1.2245 | 0.8652 | 1.1550 | 1.1080 | 1.5340 | 1.4946 | 1.3100 | 1.5985 | 3.0000 | 2.8400 | 1.3100 | 1.3589 | 1.3107 |
| 673×841 (420) | 2.2433 | 1.7987 | 1.8330 | 1.1152 | 1.6217 | 1.3232 | 1.7611 | 1.8175 | 1.5779 | 2.2433 | 2.6250 | 2.8033 | 2.2433 | 1.8915 | 1.7970 |
| 1280×800 (320) | 2.6667 | 1.8904 | 2.0868 | 1.2000 | 1.8333 | 1.3923 | 2.4679 | 2.4970 | 2.4015 | 2.6667 | 2.0000 | 2.6667 | 4.2667 | 2.5245 | 1.8898 |
| 960×540 (320) | 1.8000 | 1.6729 | 1.5540 | 0.9964 | 1.4000 | 1.2351 | 1.8008 | 1.8007 | 1.8000 | 1.8011 | 2.0000 | 1.8000 | 3.2000 | 1.7992 | 1.6729 |
| 1440×1024 (160) | 3.4133 | 2.0137 | 2.5112 | 1.2000 | 2.2067 | 1.4911 | 2.8889 | 2.9580 | 2.7017 | 3.4133 | 1.0000 | 3.4133 | 4.8000 | 2.9583 | 2.0125 |
<!-- vectors:end -->

## Go

```go
package appdimens

import "math"

// Metrics is an immutable snapshot of one window, in logical units.
type Metrics struct{ W, H, FontScale, DPI float64 }

func (m Metrics) axis(a byte) float64 {
	switch a {
	case 'h':
		return m.H
	case 'w':
		return m.W
	}
	return math.Min(m.W, m.H)
}

// Factor returns the multiplier of one strategy on axis 's', 'h' or 'w'.
func (m Metrics) Factor(strategy string, axis byte, aspect bool) float64 {
	d, short, long := m.axis(axis), math.Min(m.W, m.H), math.Max(m.W, m.H)
	k := 0.08 / 30 * math.Log(long/short/1.78)
	var f float64
	switch strategy {
	case "scaled", "percent":
		if aspect {
			return 1 + (d-300)*(1.0/300+k)
		}
		return d / 300
	case "auto":
		f = d / 300
		if d > 480 {
			f = 1.6 + 0.4*math.Log(1+(d-480)/300)
		}
	case "power":
		f = math.Pow(d/300, 0.75)
	case "fluid":
		f = math.Min(1.2, math.Max(0.8, 0.8+0.4*(d-320)/448))
	case "interpolated":
		f = 0.5 + 0.5*d/300
	case "logarithmic":
		f = 1 + 0.4*math.Log(d/300)
	case "diagonal":
		f = math.Hypot(short, long) / 611.6305
	case "perimeter":
		f = (short + long) / 833
	case "fit":
		f = math.Min(short/300, long/533)
	case "fill":
		f = math.Max(short/300, long/533)
	case "density":
		f = m.DPI / 160
	default:
		panic("appdimens: unknown strategy " + strategy)
	}
	if aspect {
		f *= 1 + k
	}
	return f
}

func (m Metrics) Sdp(v float64) float64  { return v * m.Factor("scaled", 's', false) }
func (m Metrics) Hdp(v float64) float64  { return v * m.Factor("scaled", 'h', false) }
func (m Metrics) Wdp(v float64) float64  { return v * m.Factor("scaled", 'w', false) }
func (m Metrics) Ssp(v float64) float64  { return m.Sdp(v) * m.FontScale }
func (m Metrics) Asdp(v float64) float64 { return v * m.Factor("auto", 's', false) }
func (m Metrics) Assp(v float64) float64 { return m.Asdp(v) * m.FontScale }
```

## Rust

```rust
/// Immutable snapshot of one window, in logical units.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Metrics { pub w: f64, pub h: f64, pub font_scale: f64, pub dpi: f64 }

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Axis { Smallest, Height, Width }

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Strategy { Scaled, Percent, Auto, Power, Fluid, Interpolated, Logarithmic, Diagonal, Perimeter, Fit, Fill, Density }

impl Metrics {
    pub fn factor(&self, strategy: Strategy, axis: Axis, aspect: bool) -> f64 {
        let (short, long) = (self.w.min(self.h), self.w.max(self.h));
        let d = match axis { Axis::Smallest => short, Axis::Height => self.h, Axis::Width => self.w };
        let k = 0.08 / 30.0 * (long / short / 1.78).ln();
        let f = match strategy {
            Strategy::Scaled | Strategy::Percent if aspect => return 1.0 + (d - 300.0) * (1.0 / 300.0 + k),
            Strategy::Scaled | Strategy::Percent => d / 300.0,
            Strategy::Auto if d > 480.0 => 1.6 + 0.4 * (1.0 + (d - 480.0) / 300.0).ln(),
            Strategy::Auto => d / 300.0,
            Strategy::Power => (d / 300.0).powf(0.75),
            Strategy::Fluid => (0.8 + 0.4 * (d - 320.0) / 448.0).clamp(0.8, 1.2),
            Strategy::Interpolated => 0.5 + 0.5 * d / 300.0,
            Strategy::Logarithmic => 1.0 + 0.4 * (d / 300.0).ln(),
            Strategy::Diagonal => short.hypot(long) / 611.6305,
            Strategy::Perimeter => (short + long) / 833.0,
            Strategy::Fit => (short / 300.0).min(long / 533.0),
            Strategy::Fill => (short / 300.0).max(long / 533.0),
            Strategy::Density => self.dpi / 160.0,
        };
        if aspect { f * (1.0 + k) } else { f }
    }
    pub fn sdp(&self, v: f64) -> f64 { v * self.factor(Strategy::Scaled, Axis::Smallest, false) }
    pub fn hdp(&self, v: f64) -> f64 { v * self.factor(Strategy::Scaled, Axis::Height, false) }
    pub fn wdp(&self, v: f64) -> f64 { v * self.factor(Strategy::Scaled, Axis::Width, false) }
    pub fn ssp(&self, v: f64) -> f64 { self.sdp(v) * self.font_scale }
    pub fn asdp(&self, v: f64) -> f64 { v * self.factor(Strategy::Auto, Axis::Smallest, false) }
    pub fn assp(&self, v: f64) -> f64 { self.asdp(v) * self.font_scale }
}
```

## Java (JavaFX, Swing)

```java
/** Immutable snapshot of one window, in logical units. */
public final class AppDimensMetrics {
    private final double w, h, fontScale, dpi;

    public AppDimensMetrics(double w, double h, double fontScale, double dpi) {
        this.w = w; this.h = h; this.fontScale = fontScale; this.dpi = dpi;
    }

    /** axis: 's' smallest side, 'h' height, 'w' width. */
    public double factor(String strategy, char axis, boolean aspect) {
        double lo = Math.min(w, h), hi = Math.max(w, h);
        double d = axis == 'h' ? h : axis == 'w' ? w : lo;
        double k = 0.08 / 30 * Math.log(hi / lo / 1.78);
        double f;
        switch (strategy) {
            case "scaled": case "percent":
                return aspect ? 1 + (d - 300) * (1.0 / 300 + k) : d / 300;
            case "auto": f = d <= 480 ? d / 300 : 1.6 + 0.4 * Math.log(1 + (d - 480) / 300); break;
            case "power": f = Math.pow(d / 300, 0.75); break;
            case "fluid": f = Math.min(1.2, Math.max(0.8, 0.8 + 0.4 * (d - 320) / 448)); break;
            case "interpolated": f = 0.5 + 0.5 * d / 300; break;
            case "logarithmic": f = 1 + 0.4 * Math.log(d / 300); break;
            case "diagonal": f = Math.hypot(lo, hi) / 611.6305; break;
            case "perimeter": f = (lo + hi) / 833; break;
            case "fit": f = Math.min(lo / 300, hi / 533); break;
            case "fill": f = Math.max(lo / 300, hi / 533); break;
            case "density": f = dpi / 160; break;
            default: throw new IllegalArgumentException("Unknown strategy: " + strategy);
        }
        return aspect ? f * (1 + k) : f;
    }

    public double sdp(double v) { return v * factor("scaled", 's', false); }
    public double hdp(double v) { return v * factor("scaled", 'h', false); }
    public double wdp(double v) { return v * factor("scaled", 'w', false); }
    public double ssp(double v) { return sdp(v) * fontScale; }
    public double asdp(double v) { return v * factor("auto", 's', false); }
    public double assp(double v) { return asdp(v) * fontScale; }
}
```

Other languages: translate the closest of the three line by line, then run it through the vectors.
