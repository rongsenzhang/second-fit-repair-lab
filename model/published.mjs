// Selected factual results from published UK repair scenarios. Each route total is
// reported by the study. The freight worksheet uses its own activity boundary and factor vintage.
const vraStudy =
  "https://www.vracertification.org.uk/wp-content/uploads/2024/09/ODH-report-19-08-24-EU.pdf";
const aztStudy =
  "https://www.azt-automotive.com/_Resources/Persistent/824fbf239eeaccffb9ab6b9dee4c9b0c3e93303a/AZT_Summary%20VRA%20Study.pdf";
export const publishedSources = {
  basket: vraStudy + "#page=19",
  parts: aztStudy + "#page=12",
  scope: vraStudy + "#page=9",
  freight:
    "https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2026",
  freightWorkbook:
    "https://assets.publishing.service.gov.uk/media/6a6c9748862aaf18d9c62ac9/ghg-conversion-factors-2026-flat-format-revised.xlsx",
  wingBenchmark:
    "https://www.vracertification.org.uk/wp-content/uploads/2024/08/VRA-CARBON-EMISSION-SAVINGS-REPORT-1-20-08-24-LOW-RES.pdf#page=32",
};

export const publishedRoutes = [
  { id: "new-eu", label: "New · European manufacture" },
  { id: "reuse", label: "Reclaimed · UK supply" },
  { id: "repair", label: "Repair existing part" },
  { id: "new-china", label: "New · Chinese manufacture" },
];

export const publishedScenarios = [
  { id: "main", label: "UK workshop electricity mix" },
  { id: "solar", label: "On-site solar workshop electricity" },
];

const partMetadata = [
  ["front-door", "Front door"],
  ["bonnet", "Bonnet"],
  ["bumper", "Front bumper"],
  ["headlight", "Headlight"],
];

export const publishedCases = [
  {
    id: "basket",
    title: "Four-part repair basket",
    unit: "One each of four VW ID.3 component repairs",
    sourceUrl: publishedSources.basket,
    sourceLabel: "VRA / Oakdene Hollins · p. 19, tables 2 and 3",
  },
  ...partMetadata.map(([id, title]) => ({
    id,
    title,
    unit: "One damaged VW ID.3 " + title.toLowerCase() + " restored to service",
    sourceUrl: publishedSources.parts,
    sourceLabel: "Allianz Center for Technology · p. 12, figure 10",
  })),
];

// These totals are independent transcriptions of the publisher's one-decimal display.
// Do not recompute basket totals from already rounded stages or individual results.
const routeTotals = {
  basket: {
    main: { "new-eu": 282.6, reuse: 131.8, repair: 113.0, "new-china": 309.0 },
    solar: { "new-eu": 252.0, reuse: 97.5, repair: 81.5, "new-china": 278.3 },
  },
  "front-door": {
    main: { "new-eu": 112.5, reuse: 43.8, repair: 39.4 },
    solar: { "new-eu": 102.1, reuse: 31.9, repair: 28.7 },
  },
  bonnet: {
    main: { "new-eu": 68.2, reuse: 41.4, repair: 37.9 },
    solar: { "new-eu": 58.2, reuse: 29.8, repair: 27.6 },
  },
  bumper: {
    main: { "new-eu": 53.2, reuse: 40.8, repair: 34.9 },
    solar: { "new-eu": 42.8, reuse: 30.4, repair: 24.5 },
  },
  headlight: {
    main: { "new-eu": 48.7, reuse: 5.8, repair: 0.8 },
    solar: { "new-eu": 48.7, reuse: 5.5, repair: 0.8 },
  },
};

// Only the basket offers numeric stages at the source precision used here.
// Use the same keys for all pathways, including stages reported as 0.0.
const stageNames = [
  "New-part manufacture",
  "Recovery processing",
  "Cleaning",
  "Transport",
  "Repair work",
  "Packaging",
  "Painting and curing",
  "Waste treatment",
];
const stageAmounts = {
  main: {
    "new-eu": [155.8, 0, 0, 6.8, 0, 15.4, 101.5, 3.1],
    reuse: [0, 7.0, 1.4, 5.6, 3.8, 10.2, 101.5, 2.4],
    repair: [0, 0, 0, 0, 11.5, 0, 101.5, 0],
    "new-china": [178.5, 0, 0, 10.4, 0, 15.4, 101.5, 3.1],
  },
  solar: {
    "new-eu": [155.8, 0, 0, 6.8, 0, 15.4, 70.8, 3.1],
    reuse: [0, 7.0, 1.4, 5.6, 0.1, 10.2, 70.8, 2.4],
    repair: [0, 0, 0, 0, 10.7, 0, 70.8, 0],
    "new-china": [178.5, 0, 0, 10.4, 0, 15.4, 70.8, 3.1],
  },
};

function findCase(caseId) {
  const record = publishedCases.find((item) => item.id === caseId);
  if (!record) throw new RangeError("Unknown published case: " + caseId);
  return record;
}

export function availableRoutes(caseId = "basket") {
  findCase(caseId);
  return publishedRoutes.filter((route) =>
    Object.hasOwn(routeTotals[caseId].main, route.id),
  );
}

// The source publishes one decimal place. Integer tenths of a kilogram avoid binary rounding
// residues for sums and differences at that precision (one unit = 0.1 kg CO2e).
const tenths = (value) => Math.round(value * 10);
const difference = (a, b) => (tenths(a) - tenths(b)) / 10;
const sumStages = (values) =>
  values.reduce((sum, value) => sum + tenths(value), 0) / 10;

export function comparePublished(
  caseId = "basket",
  scenario = "main",
  baseline = "new-eu",
  alternative = "reuse",
) {
  const record = findCase(caseId);
  if (!publishedScenarios.some((item) => item.id === scenario))
    throw new RangeError("Unknown electricity scenario.");
  const totals = routeTotals[caseId][scenario];
  if (!Object.hasOwn(totals, baseline) || !Object.hasOwn(totals, alternative))
    throw new RangeError("Route unavailable for this published case.");
  const baselineKg = totals[baseline];
  const alternativeKg = totals[alternative];
  const deltaKg = difference(baselineKg, alternativeKg);
  const result = {
    caseId,
    scenario,
    baseline,
    alternative,
    baselineKg,
    alternativeKg,
    deltaKg,
    deltaPercent: (100 * deltaKg) / baselineKg,
    stages: [],
    rounding: null,
    unit: record.unit,
    sourceUrl: record.sourceUrl,
    sourceLabel: record.sourceLabel,
    sourcePrecisionKg: 0.1,
    sourceLocator:
      caseId === "basket"
        ? scenario === "main"
          ? "Page 19, table 2"
          : "Page 19, table 3"
        : "Page 12, figure 10",
  };
  if (caseId === "basket") {
    const base = stageAmounts[scenario][baseline];
    const alt = stageAmounts[scenario][alternative];
    result.stages = stageNames.map((label, i) => ({
      label,
      baselineKg: base[i],
      alternativeKg: alt[i],
      deltaKg: difference(base[i], alt[i]),
    }));
    result.rounding = {
      baselineKg: difference(baselineKg, sumStages(base)),
      alternativeKg: difference(alternativeKg, sumStages(alt)),
    };
  }
  return result;
}

export const freightFactors = {
  operationalFactor: 0.19947,
  upstreamFactor: 0.04332,
  totalFactor: 0.24279,
  operationalId: "27_304_3124_14_1",
  upstreamId: "28_907_3124_14_1",
  unit: "kg CO₂e per tonne-kilometre",
  vehicle: "Average laden non-refrigerated rigid diesel HGV",
  sourceUrl: publishedSources.freight,
  sourceLabel: "DESNZ 2026 · revised flat file, Factors by Category",
};

export function publishedFreight(massKg, distanceKm) {
  if (
    ![massKg, distanceKm].every((value) => Number.isFinite(value) && value >= 0)
  ) {
    throw new RangeError(
      "Freight mass and distance must be non-negative finite numbers.",
    );
  }
  const tonneKm = (massKg / 1000) * distanceKm;
  const operationalKg = tonneKm * freightFactors.operationalFactor;
  const upstreamKg = tonneKm * freightFactors.upstreamFactor;
  const totalKg = operationalKg + upstreamKg;
  if (!Number.isFinite(tonneKm) || !Number.isFinite(totalKg))
    throw new RangeError("Freight calculation exceeds numeric range.");
  return {
    massKg,
    distanceKm,
    tonneKm,
    operationalKg,
    upstreamKg,
    totalKg,
    ...freightFactors,
  };
}
