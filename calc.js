// MechCalc — pocket machine-design calculations.
// Pure functions, SI-mm units (N, mm, MPa, N·mm) unless noted.
// Ported from the tested Python library github.com/tunassahin/machine-design-calcs
// and the Bejan & Sciubba (1992) fin-spacing scaling used in heat-sink-cfd.

// ISO 898-1 proof strength [MPa]. Class 8.8 has two values: 600 is for d > 16 mm,
// smaller bolts are only good for 580. proofStrength() picks the right one.
export const PROOF_STRENGTH = { "4.6": 225, "5.8": 380, "8.8": 600, "9.8": 650, "10.9": 830, "12.9": 970 };
export const COARSE_PITCH = { 3: 0.5, 4: 0.7, 5: 0.8, 6: 1.0, 8: 1.25, 10: 1.5, 12: 1.75, 14: 2.0, 16: 2.0, 20: 2.5, 24: 3.0, 30: 3.5, 36: 4.0 };

/** Proof strength Sp [MPa] of a property class at nominal diameter d [mm], ISO 898-1. */
export function proofStrength(propertyClass, d) {
  const Sp = PROOF_STRENGTH[propertyClass];
  if (!Sp) throw new Error("unknown property class");
  if (propertyClass === "9.8" && d > 16) throw new Error("Class 9.8 is only defined up to M16.");
  return propertyClass === "8.8" && d <= 16 ? 580 : Sp;
}

/** ISO tensile stress area At = pi/4 (d - 0.9382 p)^2 [mm^2]. */
export function tensileStressArea(d, pitch = COARSE_PITCH[d]) {
  if (!(pitch > 0)) throw new Error("unknown thread: give a pitch");
  return (Math.PI / 4) * (d - 0.9382 * pitch) ** 2;
}

/** Throws if a value is zero or negative. An empty field (NaN) passes: it gives no result, not a warning. */
function positive(values) {
  for (const [name, v] of Object.entries(values)) if (v <= 0) throw new Error(name + " must be greater than zero.");
}

/** Preload and tightening torque for a metric bolt. Returns { At, Sp [MPa], Fi [N], T [N·m] }. */
export function boltTorque({ d, pitch, propertyClass = "8.8", nutFactor = 0.2, reusable = true }) {
  positive({ "Nut factor K": nutFactor });
  const At = tensileStressArea(d, pitch ?? COARSE_PITCH[d]);
  const Sp = proofStrength(propertyClass, d);
  const Fi = (reusable ? 0.75 : 0.9) * At * Sp;
  return { At, Sp, Fi, T: (nutFactor * Fi * d) / 1000 };
}

/** Shaft torque [N·m] from power [kW] and speed [rpm]. */
export function torqueFromPower(powerKw, rpm) {
  positive({ Speed: rpm });
  if (powerKw < 0) throw new Error("Power cannot be negative.");   // zero is fine: bending only
  return (powerKw * 1000) / ((2 * Math.PI * rpm) / 60);
}

/** Minimum solid-shaft diameter [mm], distortion energy, static.
 *  M and T in N·m, yield strength in MPa. */
export function shaftMinDiameter({ M, T, Sy, n = 2 }) {
  positive({ "Yield strength": Sy, "Safety factor": n });
  const Mm = M * 1000, Tm = T * 1000;
  return ((16 * n) / (Math.PI * Sy) * Math.sqrt(4 * Mm ** 2 + 3 * Tm ** 2)) ** (1 / 3);
}

/** Rectangular beam: deflection [mm] and max bending stress [MPa].
 *  F [N] (point load) or w [N/mm] (UDL), L [mm], E [MPa], b, h [mm]. */
export function beam({ kind, F = 0, w = 0, L, E, b, h }) {
  positive({ "Span L": L, "Width b": b, "Height h": h });
  const I = (b * h ** 3) / 12;
  const c = h / 2;
  let delta, M;
  switch (kind) {
    case "cantilever-end":   delta = (F * L ** 3) / (3 * E * I);         M = F * L;          break;
    case "cantilever-udl":   delta = (w * L ** 4) / (8 * E * I);         M = (w * L ** 2) / 2; break;
    case "simple-center":    delta = (F * L ** 3) / (48 * E * I);        M = (F * L) / 4;    break;
    case "simple-udl":       delta = (5 * w * L ** 4) / (384 * E * I);   M = (w * L ** 2) / 8; break;
    default: throw new Error("unknown load case");
  }
  return { I, delta, M, sigma: (M * c) / I };
}

// dry air at 300 K
export const AIR = { rho: 1.177, mu: 1.846e-5, k: 0.02624, cp: 1007 };

/** Optimum plate-fin gap [mm] from Bejan & Sciubba (1992): S = 2.726 L Be^(-1/4).
 *  L [mm], dp [Pa]. Also returns the Bejan number and, for a base of width W [mm] and fins of
 *  thickness t [mm], how many fins fit with a fin at each edge: n t + (n - 1) S <= W. */
export function finSpacing({ L, dp, W = null, t = 1, air = AIR }) {
  positive({ "Flow length L": L, "Fan pressure": dp, "Fin thickness": t });
  if (W !== null) positive({ "Base width W": W });
  const Lm = L / 1000;
  const alpha = air.k / (air.rho * air.cp);
  const Be = (dp * Lm ** 2) / (air.mu * alpha);
  const S = 2.726 * Lm * Be ** -0.25 * 1000;
  return { S, Be, fins: W === null ? null : W < t ? 0 : Math.floor((W + S) / (t + S)) };
}
