# MechCalc — pocket machine design for your phone

![tests](https://github.com/tunassahin/mechcalc/actions/workflows/tests.yml/badge.svg)

**Open it on your iPhone: [tunasahin.com/mechcalc](https://tunasahin.com/mechcalc/) → Share → *Add to Home Screen*.** It installs like an app, opens full-screen and works with no signal — on the shop floor, in a lecture, next to a machine.

Four calculations I actually reach for, with the formulas unit-tested against my Python library [machine-design-calcs](https://github.com/tunassahin/machine-design-calcs):

| Tab | What it gives you |
|---|---|
| **Bolt** | Tightening torque, preload and stress area for ISO metric coarse bolts, property classes 4.6 – 12.9, reusable or permanent joints |
| **Shaft** | Minimum solid-shaft diameter from power, speed and bending moment (von Mises, static) and the next standard size up |
| **Beam** | Deflection, bending stress and second moment for 4 load cases and 5 materials — steel to 3D-printed PLA |
| **Heat sink** | Optimum plate-fin gap for a given fan pressure (Bejan & Sciubba), plus the CFD-informed value from my [heat-sink-cfd](https://github.com/tunassahin/heat-sink-cfd) study |

## How it is built

- **Progressive Web App:** one HTML page, a pure-function calculation module (`calc.js`), a web manifest and a service worker that caches everything for offline use. No framework, no build step, no tracking.
- **Native feel on iOS:** standalone display, safe-area insets for the notch and home indicator, a bottom tab bar, numeric keypads on every input, automatic dark mode.
- **Tested maths:** `calc.js` has no DOM code, so it runs under Node's built-in test runner in CI. Reference values (e.g. M10 8.8 → 52.2 N·m, Ø 22.23 mm shaft, 1.30 mm fin gap) are cross-checked against the Python implementations.
- **Icons** are drawn by a small Pillow script and rendered by GitHub Actions.

```bash
node --test tests/calc.test.js      # 8 tests
python3 -m http.server              # then open http://localhost:8000
```

## Roadmap

- Bearing life (L10) and spur-gear Lewis stress tabs
- Unit toggle (SI / imperial)
- Native SwiftUI version sharing the same test vectors

## Disclaimer

Engineering estimates for quick checks. Verify safety-critical designs with full analysis and the relevant standards.

## License

MIT
