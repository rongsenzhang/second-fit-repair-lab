import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  adoptionModel,
  demandForecast,
  parsePilotCsv,
  pilotFields,
  summarisePilot,
} from "../model/pilot.mjs";

// Artificial boundary inputs live only in regression tests. They are never published
// as operational data, rendered as a demo, or supplied to the application's models.
const header = pilotFields.join(",");
const day = (s) => Date.parse(s + "T00:00:00Z") / 86400000;
const date = (v) => new Date(v * 86400000).toISOString().slice(0, 10);
const iso = (k) => date(day("2023-01-02") + k);
function entry(id, rest = {}) {
  return {
    request_id: "unit-" + id,
    opened_on: iso(0),
    site_code: "X",
    part_family: "Test family",
    requested_qty: "1",
    ...rest,
  };
}
function serialise(row, fields = pilotFields) {
  return fields
    .map((key) => '"' + String(row[key] ?? "").replaceAll('"', '""') + '"')
    .join(",");
}
const csv = (...rows) =>
  [header, ...rows.map((row) => serialise(row))].join("\r\n");
function offered(id, rest = {}) {
  return entry(id, {
    qualified: "yes",
    offer_made: "yes",
    offered_on: iso(0),
    fitted_qty: "0",
    outcome_on: iso(0),
    lead_days: "1",
    new_quote_gbp: "10",
    reuse_quote_gbp: "7",
    ...rest,
  });
}

test("bundled template is header only and models emit no estimates for empty intake", () => {
  const source = readFileSync(
    new URL("../data/pilot-observation-template.csv", import.meta.url),
    "utf8",
  );
  assert.equal(source.trim(), header);
  assert.deepEqual(parsePilotCsv(source), []);
  assert.equal(adoptionModel([]).ready, false);
  assert.equal(demandForecast([]).ready, false);
});

test("CSV supports BOM, quoted commas/quotes, reordered header and chronological reordering", () => {
  const reverse = [...pilotFields].reverse();
  const first = entry(1, { opened_on: iso(4), part_family: 'A, "B"' }),
    second = entry(2);
  const data =
    "\uFEFF" +
    reverse.join(",") +
    "\r\n" +
    serialise(first, reverse) +
    "\r\n" +
    serialise(second, reverse) +
    "\r\n";
  const parsed = parsePilotCsv(data);
  assert.equal(parsed[0].id, "unit-2");
  assert.equal(parsed[1].part, 'A, "B"');
  assert.equal(parsed[0].stock, null);
});

test("bad schema, duplicates, malformed CSV and later invalid rows reject the whole intake", () => {
  for (const data of [
    header + ",extra\n",
    header.replace("opened_on", "request_id"),
    csv(entry(1), entry(1)),
    header + '\n"unterminated',
    header + '\n"close"x,',
    csv(entry(1), entry(2, { opened_on: "2023-02-29" })),
    csv(entry(1, { opened_on: iso(9) })),
  ]) {
    assert.throws(() => parsePilotCsv(data, day(iso(5))));
  }
});

test("business chronology, known outcomes and quantity constraints are checked", () => {
  for (const row of [
    offered(1, { offered_on: iso(-1) }),
    offered(1, { outcome_on: iso(-1) }),
    offered(1, { qualified: "no" }),
    offered(1, { fitted_qty: "2" }),
    offered(1, { fitted_qty: "" }),
    offered(1, { outcome_on: "" }),
    offered(1, { new_quote_gbp: "0" }),
    entry(1, { requested_qty: "0" }),
    entry(1, { stock_units_seen: "-2" }),
    entry(1, { barrier_code: "personal details" }),
  ]) {
    assert.throws(() => parsePilotCsv(csv(row)), /Line 2/);
  }
});

test("denominators distinguish raw requests, known offer status, resolved outcome, positive stock, fitted units", () => {
  const rows = parsePilotCsv(
    csv(
      offered(1, {
        requested_qty: "3",
        fitted_qty: "2",
        stock_units_seen: "4",
      }),
      offered(2),
      offered(3, { fitted_qty: "", outcome_on: "" }),
      entry(4, {
        qualified: "yes",
        offer_made: "no",
        stock_units_seen: "0",
        barrier_code: "availability",
      }),
      entry(5, { qualified: "yes" }),
      entry(6, { qualified: "no" }),
      entry(7),
    ),
  );
  const s = summarisePilot(rows);
  assert.deepEqual(
    [
      s.requests,
      s.units,
      s.checked,
      s.positiveStock,
      s.eligibilityKnown,
      s.qualified,
      s.knownOffer,
      s.offered,
      s.resolved,
      s.fitted,
      s.fittedUnits,
    ],
    [7, 9, 2, 1, 6, 5, 4, 3, 2, 1, 2],
  );
  assert.equal(s.missingOffer, 1);
  assert.equal(s.missingOutcome, 1);
  assert.equal(s.parts.length, 1);
  assert.deepEqual(s.barriers, [["availability", 1]]);
});

test("commercial gaps compare paired whole-request quotes, including open and negative cases", () => {
  const rows = parsePilotCsv(
    csv(
      offered(1, {
        part_family: "Wing",
        requested_qty: "3",
        fitted_qty: "1",
        new_quote_gbp: "10.03",
        reuse_quote_gbp: "12.18",
      }),
      offered(2, {
        part_family: "Wing",
        fitted_qty: "",
        outcome_on: "",
        new_quote_gbp: "1.15",
        reuse_quote_gbp: "0",
      }),
      offered(3, {
        part_family: "Glass",
        new_quote_gbp: "",
        reuse_quote_gbp: "4.99",
      }),
      offered(4, {
        part_family: "Glass",
        new_quote_gbp: "12.50",
        reuse_quote_gbp: "",
      }),
      offered(5, {
        part_family: "Glass",
        new_quote_gbp: "",
        reuse_quote_gbp: "",
      }),
      entry(6, {
        part_family: "Glass",
        qualified: "yes",
        offer_made: "no",
        new_quote_gbp: "99",
        reuse_quote_gbp: "1",
      }),
      offered(7, {
        part_family: "Trim",
        new_quote_gbp: "4.20",
        reuse_quote_gbp: "1.30",
      }),
    ),
  );
  const result = summarisePilot(rows);
  const quotesFor = (family) =>
    result.parts.find((p) => p.label === family).quotes;
  assert.deepEqual(quotesFor("Wing"), {
    paired: 2,
    missing: 0,
    newGbp: 11.18,
    reclaimedGbp: 12.18,
    gapGbp: -1,
  });
  assert.deepEqual(quotesFor("Glass"), {
    paired: 0,
    missing: 3,
    newGbp: null,
    reclaimedGbp: null,
    gapGbp: null,
  });
  assert.deepEqual(quotesFor("Trim"), {
    paired: 1,
    missing: 0,
    newGbp: 4.2,
    reclaimedGbp: 1.3,
    gapGbp: 2.9,
  });
  assert.deepEqual(result.quotes, {
    paired: 3,
    missing: 3,
    newGbp: 15.38,
    reclaimedGbp: 13.48,
    gapGbp: 1.9,
  });
});

test("forecast requires explicit complete coverage and uses lagged full weeks only", () => {
  const pattern = Array.from({ length: 20 }, (_, i) => i % 7);
  const rows = pattern.flatMap((n, i) =>
    n ? [{ opened: day(iso(7 * i)), requested: n }] : [],
  );
  const options = { start: iso(0), end: iso(139), complete: true };
  assert.equal(
    demandForecast(rows, { ...options, complete: false }).ready,
    false,
  );
  assert.equal(
    demandForecast(rows, { ...options, end: iso(100) }).ready,
    false,
  );
  const output = demandForecast(rows, options);
  assert.equal(output.ready, true);
  assert.equal(output.weeks, 20);
  assert.equal(output.series.length, 5);
  assert.equal(output.nextWeek, iso(140));
  for (const [j, obs] of output.series.entries()) {
    const i = j + 15;
    assert.equal(obs.baseline, pattern[i - 1]);
    assert.equal(obs.actual, pattern[i]);
    assert.equal(
      obs.predicted,
      pattern.slice(i - 4, i).reduce((a, b) => a + b) / 4,
    );
  }
  const restricted = demandForecast(rows, {
    ...options,
    start: iso(2),
    end: iso(138),
  });
  assert.equal(restricted.start, iso(7));
  assert.equal(restricted.end, iso(132));
  assert.equal(restricted.weeks, 18);
});

function testCohort() {
  return Array.from({ length: 64 }, (_, i) => ({
    id: String(i),
    offered: true,
    offeredOn: day(iso(i)),
    outcomeOn: day(iso(i + 1)),
    fitted: i % 2 ? 1 : 0,
    lead: (i % 4) + 1,
    newQuote: 100,
    reuseQuote: 50 + (i % 7),
  }));
}
test("uptake training excludes outcomes unknown at cutoff and uses train-only baseline", () => {
  const rows = testCohort(),
    output = adoptionModel([...rows].reverse());
  assert.equal(output.ready, true);
  assert.equal(output.cutoff, iso(48));
  assert.equal(output.train, 47);
  assert.equal(output.held, 16);
  assert.equal(output.omittedTrain, 1);
  assert.equal(output.prevalence, 23 / 47);
  const expected = (output.prevalence ** 2 + (1 - output.prevalence) ** 2) / 2;
  assert.ok(Math.abs(output.baselineBrier - expected) < 1e-10);
  assert.ok(output.brier >= 0 && output.brier <= 1);
  rows[63].fitted = 0;
  const differentHoldout = adoptionModel(rows);
  for (let i = 0; i < 3; i++)
    assert.ok(
      Math.abs(output.coefficients[i] - differentHoldout.coefficients[i]) <
        1e-10,
    );
});
test("uptake withholds incomplete holdout, constant features, mono-class outcomes and concentrated dates", () => {
  const base = testCohort();
  for (const rows of [
    base.slice(0, 10),
    base.map((r) => ({ ...r, lead: 1, newQuote: 2, reuseQuote: 1 })),
    base.map((r) => ({ ...r, fitted: 1 })),
    base.map((r) => ({ ...r, offeredOn: 1 })),
    base.map((r, i) =>
      i === 63 ? { ...r, outcomeOn: null, fitted: null } : r,
    ),
    base.map((r, i) => (i === 52 ? { ...r, lead: null } : r)),
  ]) {
    assert.equal(adoptionModel(rows).ready, false);
  }
});

test("post-cutoff evidence cannot change coefficients learned before the cutoff", () => {
  const original = testCohort();
  const checked = adoptionModel(original);
  const cutoffDay = day(checked.cutoff);
  const changed = original.map((row) => {
    // This earlier offer closed on the cutoff day, so its label was unavailable for fitting.
    if (row.offeredOn < cutoffDay && row.outcomeOn === cutoffDay)
      return { ...row, fitted: 1 - row.fitted, lead: 200, reuseQuote: 1 };
    // All these inputs belong to later offers. They can affect scores, never the fit.
    if (row.offeredOn >= cutoffDay)
      return { ...row, lead: row.lead + 2, reuseQuote: row.reuseQuote + 4 };
    return row;
  });
  const scored = adoptionModel(changed);
  assert.equal(scored.ready, true);
  assert.deepEqual(scored.coefficients, checked.coefficients);
  assert.deepEqual(scored.featureMeans, checked.featureMeans);
  assert.deepEqual(scored.featureScales, checked.featureScales);
  assert.equal(scored.baselineBrier, checked.baselineBrier);
  assert.notEqual(scored.brier, checked.brier);
});
