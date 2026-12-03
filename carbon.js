import {
  publishedCases,
  publishedScenarios,
  availableRoutes,
  comparePublished,
  publishedFreight,
  publishedSources,
} from "./model/published.mjs";

const byId = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const fmt = (value) =>
  value.toLocaleString("en-GB", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
const dec = (value) =>
  value.toLocaleString("en-GB", { maximumSignificantDigits: 7 });
const baseSelect = byId("study-base");
const altSelect = byId("study-alt");
const itemSelect = byId("study-case");
const energySelect = byId("study-scenario");

function fill(select, items, preferred) {
  select.replaceChildren(
    ...items.map(({ id, label, title }) => new Option(label ?? title, id)),
  );
  if (items.some((item) => item.id === preferred)) select.value = preferred;
}
const tabId = (values, requested, fallback) =>
  values.some((item) => item.id === requested) ? requested : fallback;
fill(
  itemSelect,
  publishedCases,
  tabId(publishedCases, params.get("part"), "front-door"),
);
fill(
  energySelect,
  publishedScenarios,
  tabId(publishedScenarios, params.get("energy"), "main"),
);
function configureRoutes(base, alt) {
  const options = availableRoutes(itemSelect.value);
  fill(baseSelect, options, tabId(options, base, "new-eu"));
  const alternatives = options.filter((item) => item.id !== baseSelect.value);
  fill(
    altSelect,
    alternatives,
    tabId(
      alternatives,
      alt,
      alternatives.find((item) => item.id === "reuse")?.id ??
        alternatives[0].id,
    ),
  );
}
configureRoutes(params.get("baseline"), params.get("alternative"));

function drawTable(result) {
  const box = byId("study-stages");
  if (!result.stages.length) {
    box.innerHTML =
      '<p>The component figure gives route totals. To inspect published numerical stage values, open the four-component repair in the same energy scenario.</p><button type="button" class="source-button" id="open-basket">Show four-part stages</button>';
    byId("open-basket").addEventListener("click", () => {
      itemSelect.value = "basket";
      configureRoutes(baseSelect.value, altSelect.value);
      render();
      byId("process-details").open = true;
      byId("process-details").querySelector("summary").focus();
    });
    return;
  }
  const table = document.createElement("table");
  table.className = "carbon-stages";
  const head = table.createTHead().insertRow();
  for (const label of [
    "Published stage",
    "Baseline (kg CO₂e)",
    "Alternative (kg CO₂e)",
  ]) {
    const th = document.createElement("th");
    th.scope = "col";
    th.textContent = label;
    head.append(th);
  }
  const body = table.createTBody();
  for (const stage of [
    ...result.stages,
    {
      label: "Published route total",
      baselineKg: result.baselineKg,
      alternativeKg: result.alternativeKg,
    },
  ]) {
    const row = body.insertRow();
    const label = document.createElement("th");
    label.scope = "row";
    label.textContent = stage.label;
    row.append(label);
    row.insertCell().textContent = fmt(stage.baselineKg);
    row.insertCell().textContent = fmt(stage.alternativeKg);
  }
  const scroller = document.createElement("div");
  scroller.className = "stage-scroller";
  scroller.tabIndex = 0;
  scroller.setAttribute("role", "region");
  scroller.setAttribute("aria-label", "Published stage emissions");
  scroller.append(table);
  const note = document.createElement("p");
  note.textContent =
    "The study rounds stages and totals separately. Displayed total minus the sum of displayed stages is " +
    fmt(result.rounding.baselineKg) +
    " kg CO₂e for the baseline and " +
    fmt(result.rounding.alternativeKg) +
    " for the alternative. The comparison uses the published totals.";
  box.replaceChildren(scroller, note);
}
function render() {
  const part = itemSelect.value,
    energy = energySelect.value;
  const result = comparePublished(
    part,
    energy,
    baseSelect.value,
    altSelect.value,
  );
  const alternatives = availableRoutes(part);
  const routeAction = {
    "new-eu": "fitting new parts made in Europe",
    "new-china": "fitting new parts made in China",
    reuse: "fitting UK reclaimed parts",
    repair: "repairing the existing damage",
  };
  const direction =
    result.deltaKg < 0 ? "higher" : result.deltaKg > 0 ? "lower" : "apart";
  byId("study-delta").textContent = fmt(Math.abs(result.deltaKg));
  byId("result-context").textContent =
    itemSelect.selectedOptions[0].text +
    " · " +
    energySelect.selectedOptions[0].text;
  byId("delta-unit").textContent = "kg CO₂e " + direction;
  byId("study-equation").textContent =
    fmt(result.baselineKg) +
    " − " +
    fmt(result.alternativeKg) +
    " = " +
    fmt(result.deltaKg) +
    " kg CO₂e";
  byId("study-explain").textContent =
    "The study estimates " +
    fmt(Math.abs(result.deltaPercent)) +
    "% " +
    (result.deltaKg < 0 ? "higher" : "lower") +
    " greenhouse gas emissions from " +
    routeAction[result.alternative] +
    " than from " +
    routeAction[result.baseline] +
    ".";
  byId("study-unit").textContent =
    result.unit +
    ". Units are kg CO₂e. Both compared routes use the same energy scenario.";
  const chart = byId("route-bars");
  chart.replaceChildren();
  const values = alternatives.map((route) => ({
    ...route,
    value: comparePublished(part, energy, route.id, route.id).baselineKg,
  }));
  const max = Math.max(...values.map((v) => v.value));
  for (const route of values) {
    const row = document.createElement("div");
    row.className = "route-row";
    row.dataset.relation =
      route.id === result.baseline
        ? "baseline"
        : route.id === result.alternative
          ? "alternative"
          : "other";
    const caption = document.createElement("span");
    caption.textContent = route.label;
    const track = document.createElement("span");
    track.className = "bar-track";
    track.setAttribute("aria-hidden", "true");
    const bar = document.createElement("i");
    bar.style.width = (100 * route.value) / max + "%";
    track.append(bar);
    const number = document.createElement("strong");
    number.textContent = fmt(route.value);
    row.append(caption, track, number);
    chart.append(row);
  }
  byId("chart-source").href = result.sourceUrl;
  byId("chart-source").textContent = result.sourceLabel;
  byId("top-source").href = result.sourceUrl;
  byId("top-source").textContent =
    part === "basket" ? "Open original table" : "Open original figure";
  drawTable(result);
  const url = new URL(location.href);
  for (const [key, value] of Object.entries({
    part,
    energy,
    baseline: result.baseline,
    alternative: result.alternative,
  }))
    url.searchParams.set(key, value);
  history.replaceState(null, "", url);
}
itemSelect.addEventListener("change", () => {
  configureRoutes(baseSelect.value, altSelect.value);
  render();
});
baseSelect.addEventListener("change", () => {
  configureRoutes(baseSelect.value, altSelect.value);
  render();
});
for (const control of [altSelect, energySelect])
  control.addEventListener("change", render);
render();

const freight = byId("freight-form");
freight.addEventListener("input", () => {
  byId("freight-result").replaceChildren();
});
freight.addEventListener("submit", (event) => {
  event.preventDefault();
  const box = byId("freight-result");
  try {
    const result = publishedFreight(
      byId("mass").valueAsNumber,
      byId("km").valueAsNumber,
    );
    const heading = document.createElement("strong");
    heading.textContent =
      dec(result.totalKg) + " kg CO₂e allocated to this consignment";
    const stages = document.createElement("p");
    stages.textContent =
      dec(result.tonneKm) +
      " tonne-km × " +
      result.totalFactor +
      " = " +
      dec(result.totalKg) +
      " kg CO₂e. Vehicle operation accounts for " +
      dec(result.operationalKg) +
      " kg and upstream fuel for " +
      dec(result.upstreamKg) +
      " kg.";
    const source = document.createElement("a");
    source.href = publishedSources.freightWorkbook;
    source.textContent = "Download the official factor workbook";
    box.replaceChildren(heading, stages, source);
  } catch {
    box.textContent =
      "Enter finite, non-negative measurements within the calculator’s numeric range.";
  }
});
