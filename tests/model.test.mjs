import test from 'node:test';
import assert from 'node:assert/strict';
import { analytics, assessCase, cases, defaults, freightFactor, history, offers, portfolio } from '../model/index.mjs';
import { specifications } from '../model/fixtures.mjs';

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, actual + ' differs from ' + expected);

test('every request and unique physical unit has a stable identity', () => {
  assert.equal(new Set(cases.map(row => row.id)).size, cases.length);
  assert.equal(new Set(offers.map(row => row.donorId)).size, offers.length);
  assert.equal(new Set(offers.map(row => row.id)).size, offers.length);
  assert.ok(cases.every(row => assessCase(row.id).id === row.id));
});

test('stand-alone assessment picks the cheapest qualified landed offer; missing trace cannot win', () => {
  const row = assessCase('C-1041');
  assert.equal(row.selected.id, 'U-711');
  assert.equal(row.checks.every(check => check.pass), true);
  const alternatives = row.candidates.filter(c => c.status === 'eligible');
  assert.equal(alternatives.length, 2);
  assert.ok(row.impact.reuseCost <= alternatives[1].impact.reuseCost);
  assert.equal(assessCase('C-1041', {}, 'U-712').status, 'eligible');
  const missing = assessCase('C-1041', {}, 'U-713');
  assert.equal(missing.status, 'review');
  assert.equal(missing.impact, null);
  assert.equal(missing.propensity, null);
  assert.ok(missing.checks.some(check => !check.pass && check.label === 'Donor traceability'));
});

test('controls never override a wrong variant, failed inspection or excluded family', () => {
  const liberal = { maxDays: 30, manufacturingMultiplier: 2, prepMultiplier: 0.25 };
  assert.equal(assessCase('C-1042', liberal, 'U-715').status, 'excluded');
  assert.equal(assessCase('C-1052', liberal).status, 'excluded');
  assert.equal(assessCase('C-1046', liberal).status, 'excluded');
  assert.equal(assessCase('C-1044', liberal).status, 'review');
  assert.equal(assessCase('C-1045', liberal).status, 'no-stock');
});

test('deadline is capped by the individual request as well as the policy', () => {
  assert.equal(assessCase('C-1051').status, 'review');
  assert.equal(assessCase('C-1051', { maxDays: 6 }).status, 'eligible');
  assert.equal(assessCase('C-1041', { maxDays: 0 }).status, 'review');
  assert.equal(assessCase('C-1041', { maxDays: 20 }).effectiveDeadlineDays, 4);
});

test('network demand consumes each physical unit once', () => {
  const run = portfolio();
  const qualified = run.rows.filter(row => row.status === 'eligible');
  assert.equal(new Set(qualified.map(row => row.selected.id)).size, qualified.length);
  assert.equal(run.caseCount, run.reviewCount + run.eligibleCount + run.noStockCount + run.excludedCount);
  assert.deepEqual([run.eligibleCount, run.reviewCount, run.noStockCount, run.excludedCount], [6, 2, 2, 2]);
  assert.equal(run.rows.find(row => row.id === 'C-1050').status, 'no-stock');
  assert.equal(assessCase('C-1050').status, 'eligible');
  assert.deepEqual(portfolio(), run);
  assert.equal(run.parts.reduce((s, p) => s + p.demand, 0), run.caseCount);
  assert.equal(run.parts.reduce((s, p) => s + p.available, 0), offers.filter(o => o.inStock).length);
  assert.equal(run.barriers.reduce((s, p) => s + p.count, 0), run.caseCount - run.eligibleCount);
  for (const key of ['costDelta', 'carbonDeltaKg', 'massRetainedKg', 'wasteDeltaKg']) {
    close(qualified.reduce((s, row) => s + row.impact[key], 0), run[key]);
  }
});

test('new and reclaimed route totals reconcile to stages and landed costs', () => {
  const { impact } = assessCase('C-1041');
  for (const key of ['newKg', 'reuseKg']) close(impact[key], impact.stages.reduce((sum, s) => sum + s[key], 0));
  for (const key of ['newCost', 'reuseCost']) close(impact[key], impact.costs.reduce((sum, s) => sum + s[key], 0));
  close(impact.costDelta, impact.newCost - impact.reuseCost);
  close(impact.carbonDeltaKg, impact.newKg - impact.reuseKg);
  close(impact.wasteDeltaKg, impact.newWasteKg - impact.reuseWasteKg);
});

test('freight uses tonne-kilometres and the additional route applies to reclaimed delivery only', () => {
  const baseline = assessCase('C-1041').impact;
  const shifted = assessCase('C-1041', { extraKm: 1000 }).impact;
  close(freightFactor, 0.24279);
  close(shifted.newKg, baseline.newKg);
  const spec = specifications['Front wing'];
  close(shifted.reuseKg - baseline.reuseKg, (spec.massKg + spec.reusePackingKg) * freightFactor);
  close(shifted.reuseCost - baseline.reuseCost, 35);
});

test('environmental and commercial differences retain their signs under stress', () => {
  const base = assessCase('C-1043');
  const stressed = assessCase('C-1043', { prepMultiplier: 8, manufacturingMultiplier: 0.25, extraKm: 2000 });
  assert.ok(base.impact.carbonDeltaKg > 0);
  assert.ok(stressed.impact.carbonDeltaKg < 0);
  assert.ok(stressed.impact.costDelta < 0);
  assert.ok(base.impact.wasteDeltaKg < 0);
  assert.equal(stressed.impact.massRetainedKg, base.impact.massRetainedKg);
  assert.equal(stressed.propensity, null);
  assert.match(stressed.propensityNote, /Outside the training range/);
  assert.ok(base.propensity > 0 && base.propensity < 1);
});

test('empty feasible set reports zero totals and keeps per-case gate evidence', () => {
  const run = portfolio({ maxDays: 0 });
  assert.equal(run.eligibleCount, 0);
  for (const key of ['costDelta', 'carbonDeltaKg', 'massRetainedKg', 'wasteDeltaKg']) assert.equal(run[key], 0);
  assert.ok(run.rows.every(row => row.impact === null && row.checks.length));
});

test('invalid identifiers and invalid inputs report errors instead of silently selecting another case', () => {
  assert.throws(() => assessCase('missing'), RangeError);
  assert.throws(() => assessCase('C-1041', {}, 'U-720'), RangeError);
  for (const scenario of [{ maxDays: -1 }, { extraKm: Infinity }, { prepMultiplier: NaN }, { typo: 1 }]) {
    assert.throws(() => portfolio(scenario), RangeError);
  }
  assert.deepEqual(defaults, { extraKm: 0, prepMultiplier: 1, maxDays: 5, manufacturingMultiplier: 1 });
});

test('adoption uses qualified pre-decision offers and honest chronological evaluation', () => {
  const prop = analytics.propensity;
  const testRows = history.filter(row => row.week > prop.trainEndWeek && row.eligible);
  const trainRows = history.filter(row => row.week <= prop.trainEndWeek && row.eligible);
  assert.equal(prop.trainN, trainRows.length);
  assert.equal(prop.testN, testRows.length);
  assert.ok(history.filter(row => !row.eligible).every(row => row.accepted === null));
  const baseline = trainRows.reduce((s, r) => s + r.accepted, 0) / trainRows.length;
  close(prop.baselineBrier, testRows.reduce((s, r) => s + (baseline - r.accepted) ** 2, 0) / testRows.length);
  const rechecked = testRows.reduce((acc, row) => {
    const x = [1, row.margin / 3, row.discount * 3, Number(row.gradeA)];
    const logit = prop.coefficients.reduce((dot, w, i) => dot + w * x[i], 0);
    return acc + (1 / (1 + Math.exp(-logit)) - row.accepted) ** 2;
  }, 0) / testRows.length;
  close(prop.brier, rechecked);
  assert.ok(prop.brier < prop.baselineBrier);
  assert.equal(analytics.behaviour.reduce((s, bin) => s + bin.offers, 0), testRows.length);
});

test('weekly demand validation uses only earlier counts for each forecast', () => {
  const d = analytics.demand;
  assert.equal(d.series[0].week, d.trainWeeks + 1);
  assert.equal(d.series.length, d.testWeeks);
  for (const row of d.series) {
    const lastWeek = history.filter(event => event.week === row.week - 1).length;
    assert.equal(row.baseline, lastWeek);
    assert.equal(row.actual, history.filter(event => event.week === row.week).length);
    const angle = 2 * Math.PI * row.week / 13;
    const feature = [1, row.week / d.trainWeeks, Math.sin(angle), Math.cos(angle), lastWeek / 40];
    close(row.predicted, Math.max(0, d.coefficients.reduce((s, w, j) => s + w * feature[j], 0)));
  }
  close(d.mae, d.series.reduce((s, r) => s + Math.abs(r.predicted - r.actual), 0) / d.testWeeks);
  assert.ok(d.mae < d.baselineMae);
  assert.ok(Number.isFinite(d.forecast));
});
