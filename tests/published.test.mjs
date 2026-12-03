import test from "node:test";
import assert from "node:assert/strict";
import {
  availableRoutes,
  comparePublished,
  freightFactors,
  publishedCases,
  publishedFreight,
  publishedScenarios,
} from "../model/published.mjs";

const near = (actual, expected) =>
  assert.ok(
    Math.abs(actual - expected) < 1e-9,
    actual + " differs from " + expected,
  );

test("VRA main scenario uses independently printed totals, preserving the signed stage-rounding residual", () => {
  const result = comparePublished();
  assert.equal(result.baselineKg, 282.6);
  assert.equal(result.alternativeKg, 131.8);
  assert.equal(result.deltaKg, 150.8);
  near(result.deltaPercent, 100 * (150.8 / 282.6));
  assert.equal(result.stages.length, 8);
  const subtotal = result.stages.reduce((v, s) => v + s.alternativeKg, 0);
  near(subtotal, 131.9);
  assert.deepEqual(result.rounding, { baselineKg: 0, alternativeKg: -0.1 });
  assert.deepEqual(
    result.stages.find((s) => s.label === "Painting and curing"),
    {
      label: "Painting and curing",
      baselineKg: 101.5,
      alternativeKg: 101.5,
      deltaKg: 0,
    },
  );
  assert.equal(
    comparePublished("basket", "main", "new-china", "reuse").deltaKg,
    177.2,
  );
  assert.equal(
    comparePublished("basket", "main", "repair", "reuse").deltaKg,
    -18.8,
  );
});

test("solar is another published scenario and does not recompute the grid case by a scale factor", () => {
  const result = comparePublished("basket", "solar", "new-eu", "reuse");
  assert.equal(result.baselineKg, 252);
  assert.equal(result.alternativeKg, 97.5);
  assert.equal(result.deltaKg, 154.5);
  assert.equal(
    comparePublished("basket", "solar", "new-china", "repair").deltaKg,
    196.8,
  );
  assert.match(result.sourceLocator, /table 3/);
});

test("VW ID.3 component figures compare like-for-like single repairs in figure 10", () => {
  const door = comparePublished("front-door", "main", "new-eu", "reuse");
  assert.equal(door.baselineKg, 112.5);
  assert.equal(door.alternativeKg, 43.8);
  assert.equal(door.deltaKg, 68.7);
  assert.deepEqual(door.stages, []);
  assert.equal(door.rounding, null);
  assert.equal(door.sourcePrecisionKg, 0.1);
  assert.equal(
    comparePublished("bonnet", "main", "new-eu", "reuse").deltaKg,
    26.8,
  );
  assert.equal(
    comparePublished("bumper", "solar", "new-eu", "reuse").deltaKg,
    12.4,
  );
  assert.equal(
    comparePublished("headlight", "main", "new-eu", "repair").deltaKg,
    47.9,
  );
  assert.deepEqual(
    availableRoutes("front-door").map((r) => r.id),
    ["new-eu", "reuse", "repair"],
  );
});

test("all available route pairs are reversible within the same case and scenario", () => {
  for (const { id } of publishedCases)
    for (const { id: scenario } of publishedScenarios) {
      const routes = availableRoutes(id);
      for (const base of routes)
        for (const alt of routes) {
          const a = comparePublished(id, scenario, base.id, alt.id);
          const b = comparePublished(id, scenario, alt.id, base.id);
          near(a.deltaKg + b.deltaKg, 0);
          near((a.deltaPercent * a.baselineKg) / 100, a.deltaKg);
          if (base.id === alt.id) assert.equal(a.deltaKg, 0);
          if (a.rounding) {
            near(
              a.stages.reduce((s, v) => s + v.baselineKg, 0) +
                a.rounding.baselineKg,
              a.baselineKg,
            );
            near(
              a.stages.reduce((s, v) => s + v.alternativeKg, 0) +
                a.rounding.alternativeKg,
              a.alternativeKg,
            );
          }
        }
    }
});

test("unavailable cases, routes, and electricity scenarios do not create invented comparisons", () => {
  assert.throws(
    () => comparePublished("bonnet", "main", "new-china", "reuse"),
    RangeError,
  );
  assert.throws(() => comparePublished("missing"), RangeError);
  assert.throws(() => comparePublished("basket", "renewables"), RangeError);
  assert.throws(
    () => comparePublished("basket", "main", "constructor", "reuse"),
    RangeError,
  );
});

test("freight reproduces the two published UK factors for their definition of one tonne-kilometre", () => {
  const r = publishedFreight(1000, 1);
  near(r.tonneKm, 1);
  near(r.operationalKg, 0.19947);
  near(r.upstreamKg, 0.04332);
  near(r.totalKg, 0.24279);
  near(publishedFreight(1000, 1).totalKg, 0.24279);
  near(
    freightFactors.operationalFactor + freightFactors.upstreamFactor,
    freightFactors.totalFactor,
  );
  assert.equal(publishedFreight(0, 100).totalKg, 0);
  assert.equal(publishedFreight(100, 0).totalKg, 0);
  assert.equal(r.operationalId, "27_304_3124_14_1");
  assert.equal(r.upstreamId, "28_907_3124_14_1");
});

test("freight inputs enforce dimensional, sign and numeric-range constraints", () => {
  for (const [mass, distance] of [
    [0, -1],
    [-5, 100],
    [NaN, 0],
    ["10", 20],
    [100, Infinity],
    [Number.MAX_VALUE, Number.MAX_VALUE],
  ]) {
    assert.throws(() => publishedFreight(mass, distance), RangeError);
  }
});
