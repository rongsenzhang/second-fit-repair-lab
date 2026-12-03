import { materialFlow, materialFlowRates } from "./model/materials.mjs";

const metric = document.getElementById("material-metric");
const rates = materialFlowRates();
const numbers = new Intl.NumberFormat("en-GB");
const measures = {
  recycling: {
    tonnes: materialFlow.reuseAndRecyclingTonnes,
    percent: rates.reuseAndRecyclingPercent,
  },
  recovery: {
    tonnes: materialFlow.reuseAndRecoveryTonnes,
    percent: rates.reuseAndRecoveryPercent,
  },
};
function showMaterialFlow() {
  const { tonnes, percent } = measures[metric.value];
  document.getElementById("material-rate").textContent =
    percent.toFixed(1) + "%";
  document.getElementById("material-equation").textContent =
    numbers.format(tonnes) +
    " t ÷ " +
    numbers.format(materialFlow.generatedTonnes) +
    " t × 100";
}
metric.addEventListener("change", showMaterialFlow);
showMaterialFlow();
