export const materialFlow = Object.freeze({
  country: "United Kingdom",
  year: 2018,
  vehicles: 1406975,
  generatedTonnes: 1589882,
  reusedTonnes: 39883,
  recycledTonnes: 1314125,
  recoveredTonnes: 1435332,
  reuseAndRecyclingTonnes: 1354008,
  reuseAndRecoveryTonnes: 1475215,
  reportedReuseAndRecyclingPercent: 85.2,
  reportedReuseAndRecoveryPercent: 92.8,
  domesticTyresReusedTonnes: 16961,
  domesticShreddingDisposalTonnes: 114667,
  scope:
    "National end-of-life vehicles arising in the UK, including vehicles and parts treated abroad.",
  qualification:
    "OPSS identifies the workbook as its 2018 submission. It also carries a Draft flag and a conflicting 2017 label. OECD corroborates both published rates for 2018.",
  workbookSha256:
    "4d2e3242a79ccd849cf214873811f338368102addcc8daaa315094283c9899a9",
  sources: Object.freeze({
    publication: "https://www.gov.uk/guidance/elv",
    workbook:
      "https://assets.publishing.service.gov.uk/media/5fe1e48bd3bf7f089f999887/elv-waste-statistics-2018.ods",
    review:
      "https://www.oecd.org/en/publications/oecd-environmental-performance-reviews-united-kingdom-2022_b6a2be87-en/full-report/component-7.html",
    method: "https://eur-lex.europa.eu/eli/dec/2005/293/oj/eng",
  }),
});

export function materialFlowRates() {
  const percentOfWeight = (tonnes) =>
    Number(((tonnes / materialFlow.generatedTonnes) * 100).toFixed(1));
  return {
    reuseAndRecyclingPercent: percentOfWeight(
      materialFlow.reuseAndRecyclingTonnes,
    ),
    reuseAndRecoveryPercent: percentOfWeight(
      materialFlow.reuseAndRecoveryTonnes,
    ),
  };
}
