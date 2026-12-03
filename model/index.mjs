import { cases, categories, offers, routeTo, specifications } from './fixtures.mjs';
import { predictAdoption, withinTrainingRange } from './learning.mjs';
export { cases, categories, offers };
export { analytics, history } from './learning.mjs';

export const defaults = { extraKm: 0, prepMultiplier: 1, maxDays: 5, manufacturingMultiplier: 1 };
export const limits = { extraKm: [0, 2000], prepMultiplier: [0.25, 8], maxDays: [0, 30], manufacturingMultiplier: [0.25, 2] };

// 2026 DESNZ flat file, IDs 27_304_3124_14_1 and 28_907_3124_14_1, operational
// plus well-to-tank, average laden non-refrigerated rigid diesel HGV.
export const freightFactor = 0.19947 + 0.04332;
const packingFactor = 1.15; // illustrative kg CO2e / kg of packaging
const freightCost = km => 6 + 0.035 * km; // illustrative allocated consignment cost, GBP
const freightCarbon = (kg, km) => kg / 1000 * km * freightFactor;
const total = (rows, key) => rows.reduce((sum, row) => sum + row[key], 0);

function settings(overrides) {
  const result = { ...defaults };
  for (const [key, value] of Object.entries(overrides)) {
    if (!Object.hasOwn(defaults, key)) throw new RangeError('Unknown scenario control: ' + key);
    const [low, high] = limits[key];
    if (!Number.isFinite(value) || value < low || value > high) {
      throw new RangeError(key + ' must be between ' + low + ' and ' + high + '.');
    }
    result[key] = value;
  }
  return result;
}

function compareRoutes(part, offer, km, scenario) {
  const spec = specifications[part];
  const prep = offer.prepLoad * scenario.prepMultiplier;
  const stages = [
    { label: 'New manufacture', newKg: spec.productionKg * scenario.manufacturingMultiplier, reuseKg: 0 },
    { label: 'Recovery and preparation', newKg: 0, reuseKg: spec.prepKg * prep },
    { label: 'Packaging production', newKg: spec.newPackingKg * packingFactor, reuseKg: spec.reusePackingKg * packingFactor },
    { label: 'Allocated road freight', newKg: freightCarbon(spec.massKg + spec.newPackingKg, spec.newKm), reuseKg: freightCarbon(spec.massKg + spec.reusePackingKg, km) },
  ];
  const newKg = total(stages, 'newKg');
  const reuseKg = total(stages, 'reuseKg');
  const costs = [
    { label: 'Component quote', newCost: spec.newPrice, reuseCost: offer.quote },
    { label: 'Additional preparation', newCost: 0, reuseCost: 6 * prep },
    { label: 'Delivery', newCost: freightCost(spec.newKm), reuseCost: freightCost(km) },
  ];
  const newCost = total(costs, 'newCost');
  const reuseCost = total(costs, 'reuseCost');
  // Packaging is discarded at the shop. Prep also creates scrap at the recycler.
  const newWasteKg = spec.newPackingKg;
  const reuseWasteKg = spec.reusePackingKg + spec.prepWasteKg * prep;
  return {
    newKg, reuseKg, carbonDeltaKg: newKg - reuseKg, stages,
    newCost, reuseCost, costDelta: newCost - reuseCost, costs,
    massRetainedKg: spec.massKg, newWasteKg, reuseWasteKg, wasteDeltaKg: newWasteKg - reuseWasteKg,
    newRouteKm: spec.newKm, reuseRouteKm: km, freightFactor, prepMultiplier: scenario.prepMultiplier,
  };
}

const statusOrder = { eligible: 0, review: 1, excluded: 2, 'no-stock': 3 };
function check(label, pass, detail, whenFailed, barrier) {
  return { label, pass, detail, whenFailed, barrier };
}
function inspectOffer(request, offer, scenario, allocated) {
  const route = routeTo(offer, request.region);
  const distanceKm = route.km + scenario.extraKm;
  const effectiveDays = Math.min(request.deadlineDays, scenario.maxDays);
  const available = offer.inStock && !allocated.has(offer.id);
  const recognisedGrade = ['A', 'B'].includes(offer.grade);
  const checks = [
    check('Part family', true, 'Permitted exterior component in this exercise.', 'excluded', 'Part family outside scope'),
    check('Exact fitment', offer.sku === request.sku, offer.sku === request.sku ? 'Recorded variant matches the request.' : 'Recorded variant differs from the required specification.', 'excluded', 'Variant mismatch'),
    check('Stock allocation', available, available ? 'One physical donor unit is available.' : offer.inStock ? 'Already allocated to an earlier eligible request.' : 'The matching inventory record has zero available units.', 'no-stock', 'No available stock'),
    check('Inspection record', offer.inspection === 'verified', { verified: 'Inspection evidence is recorded.', failed: 'Recorded inspection failed.', unverified: 'Inspection evidence is awaiting verification.' }[offer.inspection], offer.inspection === 'failed' ? 'excluded' : 'review', 'Inspection evidence'),
    check('Donor traceability', Boolean(offer.traceRef), offer.traceRef ? 'Linked trace record ' + offer.traceRef + '.' : 'The donor trace record is missing.', 'review', 'Donor trace missing'),
    check('Condition grade', recognisedGrade, 'Recorded grade ' + offer.grade + '. Demo policy accepts grades A and B.', 'review', 'Grade evidence'),
    check('Delivery window', route.days <= effectiveDays, route.days + ' delivery day(s) against a ' + effectiveDays + '-day limit.', 'review', 'Delivery window'),
  ];
  // A mismatching SKU is never a candidate for automatic selection. No availability
  // precludes procurement even when other evidence is absent.
  const failure = checks.find(item => !item.pass);
  const status = failure?.whenFailed || 'eligible';
  const result = {
    ...offer, distanceKm, days: route.days, checks, status,
    reason: failure?.detail || 'Fitment, trace, condition and delivery checks pass.',
    barrier: failure?.barrier || null,
  };
  if (status === 'eligible') {
    result.impact = compareRoutes(request.part, offer, distanceKm, scenario);
    const { newCost, costDelta } = result.impact;
    const margin = effectiveDays - route.days;
    const discount = costDelta / newCost;
    result.propensity = withinTrainingRange(margin, discount) ? predictAdoption(margin, discount, offer.grade === 'A') : null;
    result.propensityNote = result.propensity === null ? 'Outside the training range for discount or delivery margin.' : 'Within the synthetic training feature range.';
  }
  return result;
}

function compareCandidates(a, b) {
  return statusOrder[a.status] - statusOrder[b.status] ||
    (a.impact?.reuseCost ?? a.quote) - (b.impact?.reuseCost ?? b.quote) ||
    a.days - b.days || a.id.localeCompare(b.id);
}

function evaluate(request, scenario, allocated, offerId) {
  const base = {
    ...request, effectiveDeadlineDays: Math.min(request.deadlineDays, scenario.maxDays), candidates: [], selected: null,
    impact: null, propensity: null, checks: [], scenario: { ...scenario },
  };
  if (!specifications[request.part]) {
    if (offerId !== null) throw new RangeError('This request has no candidate donor units.');
    const reason = 'Restraint components are outside the exercise policy.';
    return { ...base, status: 'excluded', reason, barrier: 'Part family outside scope', checks: [check('Part family', false, reason, 'excluded', 'Part family outside scope')] };
  }
  const candidates = offers.filter(offer => offer.part === request.part)
    .map(offer => inspectOffer(request, offer, scenario, allocated)).sort(compareCandidates);
  const matching = candidates.filter(offer => offer.sku === request.sku);
  // Choose among available matches before considering exhausted records; a recorded
  // inspection failure remains visible when that unit is physically on hand.
  let selected = matching.find(offer => offer.status !== 'no-stock') ?? matching[0] ?? null;
  if (offerId !== null) {
    selected = candidates.find(offer => offer.id === offerId);
    if (!selected) throw new RangeError('Unknown donor unit for this part family: ' + offerId);
  }
  if (!selected) {
    const detail = 'No exact-variant donor unit is listed.';
    return { ...base, candidates, status: 'no-stock', reason: detail, barrier: 'No available stock', checks: [check('Stock allocation', false, detail, 'no-stock', 'No available stock')] };
  }
  return {
    ...base, candidates, selected, status: selected.status, reason: selected.reason, barrier: selected.barrier,
    checks: selected.checks, impact: selected.impact ?? null, propensity: selected.propensity ?? null, propensityNote: selected.propensityNote ?? null,
  };
}

/** Stand-alone offer comparison. Each call starts with a fresh snapshot of the inventory. */
export function assessCase(caseId, overrides = {}, offerId = null) {
  const request = cases.find(item => item.id === caseId);
  if (!request) throw new RangeError('Unknown repair request: ' + caseId);
  return evaluate(request, settings(overrides), new Set(), offerId);
}

/** Greedy procurement simulation, earliest repair deadline first, stable request-ID tie-break. */
export function portfolio(overrides = {}) {
  const scenario = settings(overrides);
  const allocated = new Set();
  const priority = [...cases].sort((a, b) => a.deadlineDays - b.deadlineDays || a.id.localeCompare(b.id));
  const decisions = new Map();
  for (const request of priority) {
    const row = evaluate(request, scenario, allocated, null);
    if (row.status === 'eligible') allocated.add(row.selected.id);
    decisions.set(request.id, row);
  }
  const rows = cases.map(request => decisions.get(request.id));
  const eligibleRows = rows.filter(row => row.status === 'eligible');
  const impacts = eligibleRows.map(row => row.impact);
  const parts = categories.map(part => {
    const partRows = rows.filter(row => row.part === part);
    const eligible = partRows.filter(row => row.status === 'eligible');
    return {
      part, demand: partRows.length, available: offers.filter(offer => offer.part === part && offer.inStock).length,
      eligible: eligible.length, carbonDeltaKg: total(eligible.map(row => row.impact), 'carbonDeltaKg'),
      costDelta: total(eligible.map(row => row.impact), 'costDelta'),
    };
  });
  const counts = new Map();
  for (const row of rows.filter(row => row.barrier)) counts.set(row.barrier, (counts.get(row.barrier) || 0) + 1);
  return {
    scenario, caseCount: rows.length, eligibleCount: eligibleRows.length,
    reviewCount: rows.filter(row => row.status === 'review').length,
    excludedCount: rows.filter(row => row.status === 'excluded').length, noStockCount: rows.filter(row => row.status === 'no-stock').length,
    carbonDeltaKg: total(impacts, 'carbonDeltaKg'), costDelta: total(impacts, 'costDelta'),
    massRetainedKg: total(impacts, 'massRetainedKg'), wasteDeltaKg: total(impacts, 'wasteDeltaKg'),
    parts, rows, barriers: [...counts].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)),
  };
}
