import {
  adoptionModel,
  demandForecast,
  parsePilotCsv,
  pilotLimits,
  summarisePilot,
} from "./model/pilot.mjs";

const el = (id) => document.getElementById(id);
const count = (value) => value.toLocaleString("en-GB");
const number = (value) =>
  value.toLocaleString("en-GB", { maximumFractionDigits: 2 });
const percent = (value) => (100 * value).toFixed(1) + "%";
const quoteMoney = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
});
const signedMoney = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  signDisplay: "exceptZero",
});
const metric = (n, d) =>
  d
    ? count(n) + " / " + count(d) + " · " + percent(n / d)
    : "No observed denominator";
let observations = [];
let fileVersion = 0;

function node(tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

function drawMetrics(target, pairs) {
  target.replaceChildren(
    ...pairs.map(([name, value]) => {
      const pair = document.createElement("div");
      pair.append(node("dt", name), node("dd", value));
      return pair;
    }),
  );
}

function displayUptake(result) {
  const output = el("uptake-result");
  if (!result.ready) {
    output.textContent = "Not estimable. " + result.reason;
    return;
  }
  const [lead, discount] = result.coefficients.slice(1);
  output.replaceChildren(
    node(
      "p",
      "A logistic model estimated the probability of any fitted unit, given a formal qualified offer. It fitted " +
        count(result.train) +
        " earlier complete records and evaluated " +
        count(result.held) +
        " later offers, beginning " +
        result.cutoff +
        ". Earlier records unavailable for training at that cutoff: " +
        count(result.omittedTrain) +
        ".",
    ),
    node(
      "p",
      "Held-out Brier score " +
        result.brier.toFixed(3) +
        " versus " +
        result.baselineBrier.toFixed(3) +
        " for the training fit-rate baseline. Lower is better. The training rate was " +
        percent(result.prevalence) +
        " and the later observed rate was " +
        percent(result.fittedRate) +
        ".",
    ),
    node(
      "p",
      "Fitted log-odds coefficients per training standard deviation: promised lead time " +
        number(lead) +
        "; quoted price discount " +
        number(discount) +
        ". These describe associations in the imported offers.",
    ),
  );
}
function displayDemand(result) {
  const output = el("demand-result");
  if (!result.ready) {
    output.textContent = "Not estimable. " + result.reason;
    return;
  }
  output.replaceChildren(
    node(
      "p",
      "The full weeks from " +
        result.start +
        " to " +
        result.end +
        " contain " +
        count(result.total) +
        " requested units over " +
        result.weeks +
        " weeks.",
    ),
    node(
      "p",
      "One-week-ahead estimate for " +
        result.nextWeek +
        ": " +
        number(result.forecast) +
        " requested units, from the last four observed weeks.",
    ),
    node(
      "p",
      "On the final " +
        result.series.length +
        " weeks, mean absolute error was " +
        number(result.mae) +
        " units/week versus " +
        number(result.baselineMae) +
        " when repeating the previous week. Each prediction uses only earlier observed weeks.",
    ),
  );
}
function render(rows) {
  observations = rows;
  const hasRows = rows.length > 0;
  el("pilot-results").hidden = !hasRows;
  el("clear-pilot").disabled = !hasRows;
  el("apply-coverage").disabled = !hasRows;
  el("coverage-form").reset();
  displayUptake(adoptionModel(rows));
  displayDemand(demandForecast(rows));
  if (!hasRows) {
    for (const id of [
      "pilot-counts",
      "pilot-rates",
      "pilot-barriers",
      "pilot-missing",
      "pilot-quote-coverage",
    ])
      el(id).replaceChildren();
    el("pilot-breakdown").tBodies[0].replaceChildren();
    el("pilot-quotes").tBodies[0].replaceChildren();
    return;
  }
  const s = summarisePilot(rows);
  el("pilot-quote-coverage").textContent =
    count(s.quotes.paired) +
    " of " +
    count(s.offered) +
    " qualified offers have both prices. " +
    count(s.quotes.missing) +
    " lack one or both.";
  const ranked = [...s.parts].sort(
    (a, b) =>
      b.quotes.paired - a.quotes.paired || a.label.localeCompare(b.label),
  );
  el("pilot-quotes").tBodies[0].replaceChildren(
    ...ranked.map((p) => {
      const row = document.createElement("tr");
      const family = node("th", p.label);
      family.scope = "row";
      row.append(family);
      for (const n of [p.offered, p.quotes.paired, p.quotes.missing])
        row.append(node("td", count(n)));
      for (const [amount, format] of [
        [p.quotes.newGbp, quoteMoney],
        [p.quotes.reclaimedGbp, quoteMoney],
        [p.quotes.gapGbp, signedMoney],
      ]) {
        row.append(node("td", amount === null ? "—" : format.format(amount)));
      }
      return row;
    }),
  );
  drawMetrics(el("pilot-counts"), [
    ["Recorded requests", count(s.requests)],
    ["Requested units", count(s.units)],
    ["Represented sites", count(s.sites)],
    ["Positive stock / requests checked", metric(s.positiveStock, s.checked)],
    ["Recorded as qualified", metric(s.qualified, s.eligibilityKnown)],
    ["Units fitted on resolved offers", count(s.fittedUnits)],
  ]);
  drawMetrics(el("pilot-rates"), [
    [
      "Offered / qualified with known offer status",
      metric(s.offered, s.knownOffer),
    ],
    ["Any fitted / offered with known outcome", metric(s.fitted, s.resolved)],
    ["Known fitting outcomes / all offers", metric(s.resolved, s.offered)],
  ]);
  el("pilot-missing").textContent =
    "Unknown stock: " +
    count(s.requests - s.checked) +
    ". Unknown qualification: " +
    count(s.requests - s.eligibilityKnown) +
    ". Qualified requests with unknown offer status: " +
    count(s.missingOffer) +
    ". Offered requests with an outstanding outcome: " +
    count(s.missingOutcome) +
    ".";
  const tbody = el("pilot-breakdown").tBodies[0];
  tbody.replaceChildren(
    ...s.parts.map((p) => {
      const row = document.createElement("tr"),
        label = node("th", p.label);
      label.scope = "row";
      row.append(label);
      for (const value of [
        p.requests,
        p.positiveStock,
        p.qualified,
        p.offered,
        p.resolved,
        p.fitted,
      ])
        row.append(node("td", count(value)));
      return row;
    }),
  );
  el("pilot-barriers").replaceChildren(
    ...(s.barriers.length
      ? s.barriers.map(([key, n]) =>
          node(
            "li",
            key.replaceAll("_", " ") + ": " + count(n) + " request(s)",
          ),
        )
      : [node("li", "No barrier codes recorded.")]),
  );
}

function status(message, error = false) {
  el("pilot-status").textContent = message;
  el("pilot-status").dataset.error = String(error);
}
el("pilot-file").addEventListener("change", async (event) => {
  const version = ++fileVersion,
    file = event.target.files[0];
  render([]);
  if (!file) {
    status("No observations loaded.");
    return;
  }
  status("Reading the selected local file…");
  try {
    if (file.size > pilotLimits.fileBytes)
      throw new Error("The file exceeds the 5 MB limit.");
    const bytes = await file.arrayBuffer();
    if (version !== fileVersion) return;
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const rows = parsePilotCsv(text);
    render(rows);
    if (!rows.length) el("pilot-file").value = "";
    status(
      rows.length
        ? count(rows.length) + " observations loaded locally."
        : "Valid blank template. Add actual observations to calculate results.",
    );
  } catch (error) {
    if (version !== fileVersion) return;
    el("pilot-file").value = "";
    render([]);
    status("No observations loaded. " + error.message, true);
  }
});
el("clear-pilot").addEventListener("click", () => {
  fileVersion++;
  el("pilot-file").value = "";
  render([]);
  status("Observations cleared from this page.");
});
el("coverage-form").addEventListener("submit", (event) => {
  event.preventDefault();
  displayDemand(
    demandForecast(observations, {
      start: el("coverage-start").value,
      end: el("coverage-end").value,
      complete: el("complete-coverage").checked,
    }),
  );
});
el("coverage-form").addEventListener("input", () => {
  displayDemand({
    ready: false,
    reason:
      "Evaluate the selected observation window to refresh the demand result.",
  });
});
// Drop any retained local data when navigating, including browsers with back/forward caching.
window.addEventListener("pagehide", () => {
  fileVersion++;
  el("pilot-file").value = "";
  render([]);
  status("No observations loaded.");
});
