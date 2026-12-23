// Reference values come from the Python library machine-design-calcs
// (itself tested against Shigley / ISO 898-1) and from hand calculation.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as c from "../calc.js";

const close = (a, b, rel = 1e-3) =>
  assert.ok(Math.abs(a - b) <= rel * Math.abs(b), a + " is not within " + rel + " of " + b);

test("M10 coarse stress area matches ISO (58.0 mm2)", () => {
  close(c.tensileStressArea(10), 58.0, 2e-3);
});

test("M10 8.8 reusable preload and torque", () => {
  const r = c.boltTorque({ d: 10, propertyClass: "8.8" });
  close(r.Fi, 25225.42, 1e-4);          // N, same as Python mdcalc
  close(r.T, 50.45, 1e-3);              // N·m
});

test("permanent joint uses 90 % of proof load", () => {
  const a = c.boltTorque({ d: 12, reusable: true });
  const b = c.boltTorque({ d: 12, reusable: false });
  close(b.Fi / a.Fi, 0.9 / 0.75, 1e-9);
});

test("torque from power: 3 kW at 1450 rpm", () => {
  close(c.torqueFromPower(3, 1450), 19.757, 1e-4);
});

test("shaft example matches Python mdcalc (22.23 mm)", () => {
  const T = c.torqueFromPower(3, 1450);
  close(c.shaftMinDiameter({ M: 150, T, Sy: 350, n: 2.5 }), 22.2292, 1e-4);
});

test("beam: cantilever, simply supported and UDL formulas", () => {
  const base = { L: 500, E: 210000, b: 20, h: 40 };
  const cant = c.beam({ kind: "cantilever-end", F: 1000, ...base });
  close(cant.I, 106666.667, 1e-6);
  close(cant.delta, (1000 * 500 ** 3) / (3 * 210000 * cant.I), 1e-12);
  const pt = c.beam({ kind: "simple-center", F: 1000, ...base });
  const udl = c.beam({ kind: "simple-udl", w: 1000 / 500, ...base });
  close(udl.delta / pt.delta, 5 / 8, 1e-12);       // same total load
  close(pt.sigma, (1000 * 500 / 4) * 20 / pt.I, 1e-12);
});

test("fin spacing matches the heat-sink-cfd estimate (1.296 mm at L = 50 mm, 20 Pa)", () => {
  close(c.finSpacing({ L: 50, dp: 20 }).S, 1.296, 2e-3);
});

test("the fin count leaves room for the fins themselves", () => {
  const { S, fins } = c.finSpacing({ L: 50, dp: 20, W: 50, t: 1 });
  assert.equal(fins, 22);                               // 22 fins + 21 gaps = 49.2 mm; one more would not fit
  assert.ok(fins * 1 + (fins - 1) * S <= 50 && (fins + 1) * 1 + fins * S > 50);
  assert.equal(c.finSpacing({ L: 50, dp: 20, W: 0.5, t: 1 }).fins, 0);
});

test("zero and negative inputs are refused with a message; an empty field is not an error", () => {
  assert.throws(() => c.boltTorque({ d: 10, nutFactor: -0.2 }), /Nut factor K must be greater than zero/);
  assert.throws(() => c.torqueFromPower(3, 0), /Speed/);
  assert.throws(() => c.shaftMinDiameter({ M: 1, T: 1, Sy: -350 }), /Yield strength/);
  assert.throws(() => c.beam({ kind: "simple-udl", w: 1, L: 500, E: 210000, b: 20, h: -40 }), /Height h/);
  assert.throws(() => c.finSpacing({ L: 50, dp: 20, W: 50, t: 0 }), /Fin thickness/);
  assert.ok(Number.isNaN(c.boltTorque({ d: 10, nutFactor: NaN }).T));
});

test("bad inputs throw", () => {
  assert.throws(() => c.boltTorque({ d: 11 }));
  assert.throws(() => c.boltTorque({ d: 10, propertyClass: "7.7" }));
  assert.throws(() => c.beam({ kind: "nope", L: 1, E: 1, b: 1, h: 1 }));
});

test("class 8.8 is 580 MPa up to M16 and 600 MPa above (ISO 898-1)", () => {
  assert.equal(c.proofStrength("8.8", 16), 580);
  assert.equal(c.proofStrength("8.8", 20), 600);
  assert.equal(c.boltTorque({ d: 10 }).Sp, 580);
  assert.throws(() => c.boltTorque({ d: 20, propertyClass: "9.8" }), /M16/);
});
