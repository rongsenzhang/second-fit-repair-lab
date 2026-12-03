import {
  cases,
  defaults,
  assessCase,
  portfolio,
  analytics,
} from "./model/index.mjs";

const qs = (selector, root = document) => root.querySelector(selector);
const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char],
  );
const number = (value, digits = 1) =>
  Number(value).toLocaleString("en-GB", { maximumFractionDigits: digits });
const pounds = (value) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
const signed = (value, money = false) =>
  `${value < 0 ? "−" : value > 0 ? "+" : ""}${money ? pounds(Math.abs(value)) : number(Math.abs(value), 2)}`;
const percent = (value) => `${number(value * 100)}%`;
const labelled = {
  eligible: "Eligible",
  review: "Review",
  excluded: "Excluded",
  "no-stock": "No stock",
};
const outcomes = (status) => labelled[status] || status;
const badge = (status) =>
  `<span class="status" data-status="${esc(status)}">${esc(outcomes(status))}</span>`;
const key = "second-fit.workshop.actions.v1";
const choiceFields = [
  "extraKm",
  "prepMultiplier",
  "maxDays",
  "manufacturingMultiplier",
];
const bounds = {
  extraKm: [0, 2000],
  prepMultiplier: [0.25, 8],
  maxDays: [0, 30],
  manufacturingMultiplier: [0.25, 2],
};
const url = new URL(location.href);
const values = { ...defaults };
for (const name of choiceFields) {
  const param = url.searchParams.get(name);
  const num = Number(param);
  if (
    param &&
    Number.isFinite(num) &&
    num >= bounds[name][0] &&
    num <= bounds[name][1]
  )
    values[name] = num;
}
let activeCase =
  cases.find((x) => x.id === url.searchParams.get("case"))?.id || cases[0].id;
let activeOffer = url.searchParams.get("offer") || null;
let activeView = null;
let filter = "all";
let trainingIndex = 0;
let feedback = null;
let messageTimer;
let memoryOnlyActions = null;
let plan = portfolio(values);
const reference = portfolio(defaults);

function actions() {
  if (memoryOnlyActions) return memoryOnlyActions;
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(data)
      ? data.filter(
          (x) =>
            x &&
            typeof x.action === "string" &&
            cases.some((c) => c.id === x.caseId),
        )
      : [];
  } catch {
    return [];
  }
}

function saveActions(records) {
  try {
    localStorage.setItem(key, JSON.stringify(records));
    memoryOnlyActions = null;
    return true;
  } catch {
    memoryOnlyActions = records;
    qs("#note-help").textContent =
      "Browser storage is unavailable. Download the review pack before closing this page.";
    return false;
  }
}

function announce(message) {
  const el = qs("#workspace-status");
  el.textContent = message;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => {
    el.textContent = "";
  }, 5000);
}

function caseLink(id, tab = "cases", offerId = null) {
  const link = new URL("workspace.html", location.href);
  link.searchParams.set("case", id);
  if (offerId) link.searchParams.set("offer", offerId);
  choiceFields
    .filter((name) => values[name] !== defaults[name])
    .forEach((name) => link.searchParams.set(name, values[name]));
  link.hash = tab;
  return link;
}
function syncAddress() {
  history.replaceState(
    null,
    "",
    caseLink(activeCase, activeView || "cases", activeOffer),
  );
}
function referenceScenario() {
  return choiceFields.every((name) => values[name] === defaults[name]);
}
function scenarioSummary() {
  return `${number(values.extraKm)} extra km · ${number(values.prepMultiplier, 2)}× preparation · ${number(values.maxDays)} day limit · ${number(values.manufacturingMultiplier, 2)}× new manufacturing`;
}

function currentCase() {
  const recommended = assessCase(activeCase, values);
  if (activeOffer && recommended.candidates.some((x) => x.id === activeOffer))
    return assessCase(activeCase, values, activeOffer);
  activeOffer = null;
  return recommended;
}

function metrics(items) {
  return `<div class="metric-grid">${items
    .map(
      ([label, value, detail]) =>
        `<div class="work-metric"><span>${esc(label)}</span><strong>${esc(value)}</strong><small>${esc(detail)}</small></div>`,
    )
    .join("")}</div>`;
}
function card(kicker, title, body, cls = "") {
  return `<section class="work-card ${cls}"><div class="work-card-head"><p class="eyebrow">${esc(kicker)}</p><h3>${esc(title)}</h3></div>${body}</section>`;
}
function table(headers, rows, cls = "") {
  return `<div class="table-scroll" tabindex="0" role="region" aria-label="Table: ${esc(headers.join(", "))}"><table class="work-table ${cls}"><thead><tr>${headers.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
}
function setView(name, write = true) {
  activeView = ["cases", "portfolio", "workshop"].includes(name)
    ? name
    : "cases";
  document
    .querySelectorAll(".work-panel")
    .forEach((panel) => (panel.hidden = panel.id !== activeView));
  document.querySelectorAll(".work-tabs a").forEach((a) => {
    if (a.dataset.view === activeView) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  qs("#scenario-panel").hidden = activeView === "workshop";
  if (activeView === "cases") renderCases();
  if (activeView === "portfolio") renderPortfolio();
  if (activeView === "workshop") renderWorkshop();
  if (write) syncAddress();
}

function stageDisplay(stages) {
  const scale = Math.max(1, ...stages.flatMap((s) => [s.newKg, s.reuseKg]));
  const meter = (v, cls) =>
    `<span class="stage-cell"><span class="stage-track" aria-hidden="true"><i class="stage-bar ${cls}" style="width:${Math.max(0, (100 * v) / scale)}%"></i></span><span>${number(v, 2)}</span></span>`;
  return table(
    ["Process stage", "New · kg CO₂e", "Reclaimed · kg CO₂e"],
    stages.map(
      (s) =>
        `<tr class="stage-row"><th scope="row">${esc(s.label)}</th><td>${meter(s.newKg, "stage-new")}</td><td>${meter(s.reuseKg, "stage-reuse")}</td></tr>`,
    ),
    "stage-chart",
  );
}

function impactContent(item) {
  const m = item.impact;
  if (!m)
    return card(
      "Route comparison",
      "Comparison withheld",
      `<p>${esc(item.reason)} No environmental or cost benefit is counted for this option.</p>
    <a class="work-link" href="#workshop" data-workshop-case="${esc(item.id)}">Assign a follow-up in workshop</a>`,
    );
  const disadvantages = [
    m.carbonDeltaKg < 0 && "higher emissions",
    m.costDelta < 0 && "higher cost",
    m.wasteDeltaKg < 0 && "more waste",
  ].filter(Boolean);
  const tradeoff = disadvantages.length
    ? `<p class="work-notice"><strong>Trade-off to review.</strong> This eligible reclaimed route has ${disadvantages.join(" and ")} than buying new. Keep the new-part option available and check the assumptions with procurement and sustainability.</p>`
    : "";
  return card(
    "Route comparison",
    "New and reclaimed",
    `${metrics([
      [
        "Carbon difference",
        `${signed(m.carbonDeltaKg)} kg CO₂e`,
        "New minus reclaimed",
      ],
      ["Cost difference", signed(m.costDelta, true), "New minus reclaimed"],
      [
        "Material retained",
        `${number(m.massRetainedKg)} kg`,
        "Mass of the reused component",
      ],
      [
        "Waste difference",
        `${signed(m.wasteDeltaKg)} kg`,
        "New minus reclaimed",
      ],
    ])}${tradeoff}${table(
      ["Measure", "Buy new", "Use reclaimed"],
      [
        `<tr><th scope="row">Modelled emissions</th><td>${number(m.newKg, 2)} kg CO₂e</td><td>${number(m.reuseKg, 2)} kg CO₂e</td></tr>`,
        `<tr><th scope="row">Modelled cost</th><td>${pounds(m.newCost)}</td><td>${pounds(m.reuseCost)}</td></tr>`,
      ],
    )}<p class="field-help">A positive difference favours reclaimed. Quantities are modelled per replacement part. <a href="evidence.html#methods">Read assumptions and boundaries</a>.</p>
    <details class="work-disclosure"><summary>Carbon by process stage</summary>${stageDisplay(m.stages)}</details>
    <details class="work-disclosure"><summary>Cost and waste by route</summary>${table(["Item", "New", "Reclaimed"], [...m.costs.map((x) => `<tr><th scope="row">${esc(x.label)}</th><td>${pounds(x.newCost)}</td><td>${pounds(x.reuseCost)}</td></tr>`), `<tr><th scope="row">Modelled waste</th><td>${number(m.newWasteKg, 2)} kg</td><td>${number(m.reuseWasteKg, 2)} kg</td></tr>`])}</details>`,
  );
}

function renderCaseDetail() {
  const c = cases.find((x) => x.id === activeCase);
  const item = currentCase();
  const selected = item.selected;
  const candidates = item.candidates;
  const livePlan = plan.rows.find((row) => row.id === activeCase);
  const buttons = candidates.length
    ? `<label class="work-field offer-select">Candidate unit<select id="offer-select">${candidates
        .map(
          (o) =>
            `<option value="${esc(o.id)}"${o.id === selected?.id ? " selected" : ""}>${esc(o.id)} · ${esc(o.supplier)} · ${esc(outcomes(o.status))}</option>`,
        )
        .join("")}</select></label>`
    : "";
  const candidateRows =
    candidates.length > 1
      ? `<details class="work-disclosure"><summary>Compare candidate offers (${candidates.length})</summary>${table(
          ["Unit", "Supplier", "Quote", "Outcome", "Evidence"],
          candidates.map(
            (o) =>
              `<tr><th scope="row"><button type="button" class="work-link" data-inspect-offer="${esc(o.id)}">${esc(o.id)}</button></th><td>${esc(o.supplier)}</td><td>${pounds(o.quote)}</td><td>${badge(o.status)}</td><td>${esc(o.reason)}</td></tr>`,
          ),
        )}</details>`
      : "";
  const evidence = selected
    ? `<dl class="unit-facts"><div><dt>Unit / donor</dt><dd>${esc(selected.id)} / ${esc(selected.donorId)}</dd></div><div><dt>Grade / inspection</dt><dd>${esc(selected.grade)} / ${esc(selected.inspection)}</dd></div><div><dt>Trace record</dt><dd>${esc(selected.traceRef || "Missing")}</dd></div><div><dt>Journey</dt><dd>${number(selected.distanceKm)} km · ${number(selected.days)} days</dd></div></dl>`
    : "";
  const checks = `<ul class="check-list">${item.checks
    .map(
      (check) =>
        `<li class="check-item" data-pass="${check.pass === true ? "yes" : check.pass === false ? "no" : "na"}"><span class="check-mark" aria-hidden="true">${check.pass === true ? "✓" : check.pass === false ? "!" : "–"}</span><div><strong>${esc(check.label)}</strong><p>${esc(check.detail)}</p></div></li>`,
    )
    .join("")}</ul>`;
  const prob =
    item.propensity == null
      ? item.status === "eligible"
        ? '<p class="field-help">Uptake estimate withheld: these assumptions sit outside the synthetic training range.</p>'
        : ""
      : `<p class="field-help">The synthetic model estimates a ${percent(item.propensity)} chance of uptake in its training setting. Engineering eligibility is decided by the checks above.</p>`;
  qs("#case-detail").innerHTML =
    `<section class="work-card case-summary"><div class="work-card-head"><p class="eyebrow">${esc(c.id)} / ${esc(c.region)}</p><h2>${esc(c.title)}</h2></div><p>${esc(c.description)}</p><div class="case-verdict">${badge(item.status)} <strong>${esc(item.reason)}</strong></div>
    <p class="field-help">Case deadline ${number(c.deadlineDays)} days · Effective limit ${number(item.effectiveDeadlineDays)} days.</p>
    ${buttons}${evidence}${candidateRows}</section>
    ${impactContent(item)}
    ${card("Qualification", "Evidence checks", checks + prob + '<p class="field-help">A pilot would also need OEM guidance, donor age and current recall evidence verified by the responsible engineer.</p>')}
    ${card(
      "Network allocation",
      "This case in the portfolio",
      `<div class="case-verdict">${badge(livePlan.status)} <strong>${esc(livePlan.selected?.id || "No allocation eligible")}${livePlan.status === "eligible" ? " allocated" : ""}</strong></div><p>${esc(livePlan.reason)} The portfolio allocates each eligible donor unit once. This explorer compares units independently.</p><div class="work-actions"><a class="work-link" href="#portfolio">View portfolio</a><a class="work-link" href="#workshop" data-workshop-case="${esc(c.id)}">Record a case action</a></div>`,
    )}
  `;
  const selector = qs("#offer-select");
  if (selector)
    selector.addEventListener("change", () => {
      activeOffer = selector.value;
      renderCaseDetail();
      syncAddress();
      qs("#offer-select")?.focus({ preventScroll: true });
      announce("Case comparison updated.");
    });
}

function renderCases() {
  const rows = cases.map((c) => ({ c, r: assessCase(c.id, values) }));
  const visible = rows.filter(
    ({ r }) => filter === "all" || r.status === filter,
  );
  if (visible.length && !visible.some(({ c }) => c.id === activeCase)) {
    activeCase = visible[0].c.id;
    activeOffer = null;
  }
  qs("#case-filter").value = filter;
  qs("#case-list").innerHTML =
    visible
      .map(
        ({ c, r }) =>
          `<button class="case-button" type="button" data-case="${esc(c.id)}" aria-pressed="${c.id === activeCase}"><span class="case-id">${esc(c.id)}</span><strong>${esc(c.part)}</strong><span class="case-region">${esc(c.region)}</span>${badge(r.status)}</button>`,
      )
      .join("") ||
    '<p class="field-help">No cases match this outcome under the active assumptions.</p>';
  const quick = qs("#quick-case");
  quick.innerHTML = visible
    .map(
      ({ c }) =>
        `<option value="${esc(c.id)}">${esc(c.id)} · ${esc(c.title)}</option>`,
    )
    .join("");
  quick.value = activeCase;
  quick.disabled = !visible.length;
  if (visible.length) renderCaseDetail();
  else
    qs("#case-detail").innerHTML = card(
      "Case explorer",
      "No matching cases",
      "<p>Choose another outcome or restore the reference assumptions.</p>",
    );
}
function frictionList(barriers) {
  if (!barriers.length)
    return "<p>Every request has an eligible allocation.</p>";
  const max = Math.max(1, ...barriers.map((b) => b.count));
  return `<ul class="friction-list">${barriers
    .map(
      (b) =>
        `<li><div><strong>${esc(b.label)}</strong><b>${number(b.count)}</b></div><span class="friction-track" aria-hidden="true"><i style="width:${(100 * b.count) / max}%"></i></span></li>`,
    )
    .join("")}</ul>`;
}

function demandPlot(demand) {
  const series = demand.series;
  const floor =
    Math.floor(
      Math.min(
        ...series.flatMap((x) => [x.actual, x.predicted]),
        demand.forecast,
      ) / 5,
    ) * 5;
  const ceil =
    Math.ceil(
      Math.max(
        ...series.flatMap((x) => [x.actual, x.predicted]),
        demand.forecast,
      ) / 5,
    ) * 5;
  const width = 480,
    height = 142,
    left = 32,
    right = 16,
    top = 14,
    bottom = 25;
  const x = (week) =>
    left +
    ((week - series[0].week) / (demand.forecastWeek - series[0].week)) *
      (width - left - right);
  const y = (n) =>
    top + ((ceil - n) / (ceil - floor || 1)) * (height - top - bottom);
  const points = (field) =>
    series
      .map((item) => `${x(item.week).toFixed(1)},${y(item[field]).toFixed(1)}`)
      .join(" ");
  const ticks = [floor, (floor + ceil) / 2, ceil];
  const last = series.at(-1);
  return `<figure class="forecast-figure"><figcaption>Weekly demand <span>· parts per week</span></figcaption>
    <svg class="forecast-chart" width="480" height="142" viewBox="0 0 480 142" style="max-width:100%;height:auto" role="img" aria-labelledby="forecast-title forecast-desc">
      <title id="forecast-title">Actual and predicted weekly demand</title><desc id="forecast-desc">Comparison over ${series.length} held-out weeks, followed by a demand estimate of ${number(demand.forecast)} parts for week ${demand.forecastWeek}. Values are in the weekly data table.</desc>
      ${ticks.map((t) => `<line x1="${left}" x2="${width - right}" y1="${y(t)}" y2="${y(t)}" stroke="#cad1cd"/><text x="${left - 6}" y="${y(t) + 3}" text-anchor="end" fill="#40534b" font-size="10">${number(t)}</text>`).join("")}
      <polyline fill="none" stroke="#182b22" stroke-width="2.5" points="${points("actual")}"/>
      <polyline fill="none" stroke="#224bd9" stroke-width="2.5" stroke-dasharray="5 3" points="${points("predicted")}"/>
      <line x1="${x(last.week)}" x2="${x(demand.forecastWeek)}" y1="${y(last.predicted)}" y2="${y(demand.forecast)}" stroke="#224bd9" stroke-width="2" stroke-dasharray="2 3"/>
      <circle cx="${x(demand.forecastWeek)}" cy="${y(demand.forecast)}" r="4" fill="#224bd9"/>
      <text x="${left}" y="${height - 6}" fill="#40534b" font-size="10">Week ${series[0].week}</text><text x="${width - right}" y="${height - 6}" text-anchor="end" fill="#40534b" font-size="10">Week ${demand.forecastWeek}</text>
    </svg><div class="forecast-legend"><span>━ Actual</span><span>┄ Predicted</span><span>● Next week</span></div></figure>`;
}

function actionPrompts(plan) {
  const top = [...plan.parts]
    .filter((p) => p.eligible > 0)
    .sort((a, b) => b.carbonDeltaKg - a.carbonDeltaKg)[0];
  const delayed = plan.rows.find((r) => r.barrier === "Delivery window");
  const evidence = plan.rows.find(
    (r) =>
      r.status === "review" &&
      ["Donor trace missing", "Inspection evidence", "Grade evidence"].includes(
        r.barrier,
      ),
  );
  const rows = [];
  if (top)
    rows.push([
      "Sustainability & procurement",
      `Check the ${top.part.toLowerCase()} assumptions first. Across ${top.eligible} allocated ${top.eligible === 1 ? "unit" : "units"}, the modelled carbon difference is ${signed(top.carbonDeltaKg)} kg CO₂e.`,
    ]);
  if (delayed)
    rows.push([
      "Repair planning",
      `Confirm the delivery window with the supplier for ${delayed.id}. The current estimate of ${delayed.selected.days} days exceeds the ${delayed.effectiveDeadlineDays}-day limit.`,
    ]);
  if (evidence)
    rows.push([
      "Engineering",
      `Follow up ${evidence.id} before considering release. ${evidence.reason}`,
    ]);
  const shortage = plan.rows.find((r) => r.status === "no-stock");
  if (shortage)
    rows.push([
      "Supply chain",
      `Check alternative documented stock for ${shortage.id}. ${shortage.reason}`,
    ]);
  return rows
    .map(
      ([owner, action]) =>
        `<li><strong>${esc(owner)}</strong><p>${esc(action)}</p></li>`,
    )
    .join("");
}

function renderPortfolio() {
  const gap = (current, standard, unit) =>
    `${signed(current - standard, unit === "£")}${unit === "£" ? "" : unit} vs reference`;
  const categories = [...plan.parts].sort(
    (a, b) => b.carbonDeltaKg - a.carbonDeltaKg || b.demand - a.demand,
  );
  const priors = analytics.propensity;
  const d = analytics.demand;
  const forecastValue = number(d.forecast);
  const modelTable = table(
    ["Model", "Held-out set", "Model error", "Baseline error"],
    [
      `<tr><th scope="row">Uptake · Brier score</th><td>${number(priors.testN)} requests</td><td>${number(priors.brier, 4)}</td><td>${number(priors.baselineBrier, 4)}</td></tr>`,
      `<tr><th scope="row">Demand · mean absolute error</th><td>${number(d.testWeeks)} weeks</td><td>${number(d.mae, 2)} parts</td><td>${number(d.baselineMae, 2)} parts</td></tr>`,
    ],
  );
  qs("#portfolio-content").innerHTML =
    `<header class="work-section-head"><p class="eyebrow">Portfolio</p><h2 id="portfolio-title">Allocation across the network</h2><p>One unit can fulfil one repair. Compare this queue with the reference assumptions before choosing which constraint to investigate.</p></header>
    <div class="work-card portfolio-summary">${metrics([
      [
        "Eligible allocations",
        `${plan.eligibleCount} / ${plan.caseCount}`,
        gap(plan.eligibleCount, reference.eligibleCount, ""),
      ],
      [
        "Carbon difference",
        `${signed(plan.carbonDeltaKg)} kg CO₂e`,
        gap(plan.carbonDeltaKg, reference.carbonDeltaKg, " kg"),
      ],
      [
        "Cost difference",
        signed(plan.costDelta, true),
        gap(plan.costDelta, reference.costDelta, "£"),
      ],
      [
        "Material retained",
        `${number(plan.massRetainedKg)} kg`,
        `${signed(plan.wasteDeltaKg)} kg waste difference`,
      ],
    ])}<p class="field-help">Potential differences assume every eligible allocated unit is fitted. These figures describe the synthetic queue under the chosen assumptions.</p><p class="field-help">Inspect the generated training and evaluation history or the reference queue under default assumptions.</p><div class="work-actions"><a class="work-link" href="./data/synthetic-history.csv" download>Download synthetic history (CSV)</a><a class="work-link" href="./data/reference-queue.csv" download>Download reference queue (CSV)</a></div></div>
    ${card(
      "Supply and demand",
      "Which parts warrant attention?",
      `<p>Ranked by the total modelled carbon difference on allocated jobs. Stock includes listed units whose evidence or fit may prevent use.</p>${table(
        [
          "Part family",
          "Requests",
          "Stock units",
          "Allocated",
          "Carbon difference",
          "Cost difference",
        ],
        categories.map(
          (row) =>
            `<tr><th scope="row">${esc(row.part)}</th><td>${number(row.demand)}</td><td>${number(row.available)}</td><td>${number(row.eligible)}</td><td>${signed(row.carbonDeltaKg)} kg</td><td>${signed(row.costDelta, true)}</td></tr>`,
        ),
      )}`,
    )}
    <div class="portfolio-grid">
      ${card(
        "Adoption barriers",
        "Where the queue stalls",
        `<p>${plan.reviewCount} in review · ${plan.excludedCount} excluded · ${plan.noStockCount} without stock.</p>${frictionList(plan.barriers)}<details class="work-disclosure"><summary>Uptake and delivery headroom</summary>${table(
          ["Delivery margin", "Declined / offers", "Decline rate"],
          analytics.behaviour.map(
            (g) =>
              `<tr><th scope="row">${esc(g.label)}</th><td>${g.declined} / ${g.offers}</td><td>${percent(g.declineRate)}</td></tr>`,
          ),
        )}<p class="field-help">Observed in held-out synthetic eligible offers. The association suggests a question for repair planners about confidence in delivery dates.</p></details>`,
      )}
      ${card(
        "Model evaluation",
        "Predictions on unseen synthetic data",
        `<p>${esc(priors.name)} estimates uptake. ${esc(d.name)} estimates weekly demand. Lower errors are better for both measures.</p>${modelTable}${demandPlot(d)}<p class="field-help">The demand series includes all repair requests, including excluded component families. Uptake trained on ${number(priors.trainN)} requests. Demand trained on ${number(d.trainWeeks)} weeks. These results describe a synthetic history and need validation on operational data.</p><details class="work-disclosure"><summary>Weekly demand and forecast</summary><p>Week ${d.forecastWeek} demand estimate: <strong>${esc(forecastValue)} parts</strong>.</p>${table(
          ["Week", "Observed", "Model", "Baseline"],
          d.series.map(
            (w) =>
              `<tr><th scope="row">${esc(w.week)}</th><td>${number(w.actual)}</td><td>${number(w.predicted, 2)}</td><td>${number(w.baseline, 2)}</td></tr>`,
          ),
        )}</details><a class="work-link" href="evidence.html#methods">Review the research methods</a>`,
      )}
    </div>
    ${card("Project actions", "Follow up the current constraints", `<ul class="next-actions">${actionPrompts(plan)}</ul><a class="work-link" href="#workshop">Assign an owner in the workshop</a>`)}
    ${card(
      "Allocation register",
      "Inspect a repair request",
      `<p>Open a row to inspect its candidate offers and evidence. The explorer also shows the network allocation alongside the standalone comparison.</p>${table(
        ["Case", "Requested part", "Outcome", "Unit considered", "Reason"],
        plan.rows.map(
          (r) =>
            `<tr><th scope="row"><a class="work-link" href="${esc(caseLink(r.id, "cases", r.selected?.id))}" data-open-case="${esc(r.id)}" data-offer="${esc(r.selected?.id || "")}">${esc(r.id)}</a></th><td>${esc(r.part)}</td><td>${badge(r.status)}</td><td>${esc(r.selected?.id || "—")}</td><td>${esc(r.reason)}</td></tr>`,
        ),
      )}<div class="work-actions"><a class="work-link" href="#workshop">Open monthly review</a></div>`,
    )}
  `;
}

const lessons = [
  {
    name: "Traceability",
    prompt:
      "A supplier offers the right wing at half the new price. The donor record is missing. What should the repair planner do?",
    choices: [
      "Reserve the part because it is cheaper.",
      "Ask the supplier for the missing trace record before release.",
      "Use the uptake model to authorise the part.",
    ],
    answer: 1,
    why: "The trace record links the offer to a donor and is an eligibility check. Procurement can request the record and engineering can verify it before the job proceeds.",
  },
  {
    name: "Scarce stock",
    prompt:
      "Two repair centres can use the same documented pane. Each standalone case shows a saving. How should the monthly review count it?",
    choices: [
      "Count both savings because both cases are eligible.",
      "Give half a pane to each case.",
      "Allocate the unit once and record the unfilled demand.",
    ],
    answer: 2,
    why: "A donor unit can be fitted once. The portfolio identifies the second request and makes its supply constraint visible.",
  },
  {
    name: "Carbon trade-off",
    prompt:
      "A small trim is well documented, but a longer delivery and extra preparation reverse its modelled carbon benefit. What belongs in the review?",
    choices: [
      "Report the signed difference and test the transport and preparation assumptions.",
      "Remove the result from the report.",
      "Treat all eligible reclaimed parts as automatically lower carbon.",
    ],
    answer: 0,
    why: "Eligibility concerns suitability. Environmental and cost comparisons depend on what happens along each route, so a disadvantage belongs in the review alongside its assumptions.",
  },
];

function renderTraining() {
  const task = lessons[trainingIndex];
  qs("#training-content").innerHTML =
    `<form id="training-form"><fieldset><legend>${esc(task.prompt)}</legend><div class="training-options">${task.choices
      .map(
        (choice, i) =>
          `<label><input type="radio" name="response" value="${i}" required ${feedback === i ? "checked" : ""}><span>${esc(choice)}</span></label>`,
      )
      .join(
        "",
      )}</div></fieldset><div class="work-actions"><button class="button secondary" type="submit">Check answer</button><button type="button" id="next-lesson" class="work-link">${trainingIndex === lessons.length - 1 ? "Back to first exercise" : "Next exercise"}</button></div></form>
    <div aria-live="polite" class="training-feedback">${feedback == null ? "" : `<p class="work-notice"><strong>${feedback === task.answer ? "Correct." : "Reconsider this choice."}</strong> ${esc(task.why)}</p>`}</div>`;
  qs("#training-form").addEventListener("submit", (e) => {
    e.preventDefault();
    feedback = Number(new FormData(e.currentTarget).get("response"));
    renderTraining();
    const message = qs(".training-feedback");
    message.setAttribute("tabindex", "-1");
    message.focus({ preventScroll: true });
  });
  qs("#next-lesson").addEventListener("click", () => {
    trainingIndex = (trainingIndex + 1) % lessons.length;
    feedback = null;
    renderTraining();
    qs("#training-form input").focus();
  });
}

function renderNotes() {
  const records = actions();
  qs("#action-list").innerHTML = records.length
    ? `<h4>Saved actions (${records.length})</h4><ul class="action-list">${records
        .map(
          (x) =>
            `<li><div><strong>${esc(x.caseId)} · ${esc(x.owner)}</strong><span>${esc(x.decision)}${x.due ? " · Due " + esc(x.due) : ""}</span><p>${esc(x.action)}</p></div><button type="button" class="work-link" data-remove="${esc(x.id)}" aria-label="Remove action for ${esc(x.caseId)}">Remove</button></li>`,
        )
        .join("")}</ul>`
    : '<p class="field-help">No workshop actions saved yet.</p>';
}
function workshopContext() {
  const item = currentCase();
  qs("#note-case-context").textContent =
    `${item.id} · ${outcomes(item.status)}. ${item.reason}`;
}
function renderWorkshop() {
  const list = qs("#note-case");
  list.innerHTML = cases
    .map(
      (c) =>
        `<option value="${esc(c.id)}">${esc(c.id)} · ${esc(c.title)}</option>`,
    )
    .join("");
  list.value = activeCase;
  workshopContext();
  renderNotes();
  renderTraining();
}
function markdownPack() {
  const c = currentCase();
  const m = c.impact;
  const p = plan;
  const a = analytics;
  const flatten = (value) =>
    String(value ?? "")
      .replace(/[\\|\r\n]+/g, " ")
      .trim();
  const noteLines = actions().map(
    (x, i) =>
      `${i + 1}. ${flatten(x.caseId)} · ${flatten(x.owner)} · ${flatten(x.decision)}${x.due ? " · due " + flatten(x.due) : ""}\n   ${flatten(x.action)}\n   At recording: ${flatten(x.outcome)}; ${flatten(x.unit || "no selected unit")}; ${flatten(x.scenario)}.`,
  );
  return [
    "# Second Fit — monthly project review",
    "",
    `Prepared ${new Date().toISOString().slice(0, 10)}. Independently built synthetic demonstrator; all figures are scenario estimates.`,
    "",
    "## Scenario and portfolio",
    "",
    scenarioSummary(),
    "",
    `Eligible donor allocations: ${p.eligibleCount} of ${p.caseCount} (reference ${reference.eligibleCount}). Review: ${p.reviewCount}. Excluded: ${p.excludedCount}. No stock: ${p.noStockCount}.`,
    `New minus reclaimed: ${signed(p.carbonDeltaKg)} kg CO₂e; ${signed(p.costDelta, true)}; ${signed(p.wasteDeltaKg)} kg modelled waste. Retained component mass: ${number(p.massRetainedKg)} kg.`,
    `Reference: ${signed(reference.carbonDeltaKg)} kg CO₂e and ${signed(reference.costDelta, true)}. These are potential differences if all allocated donors are fitted. Negative values favour buying new. Each unit is counted once.`,
    "",
    "| Case | Requested part | Outcome | Unit considered | Reason |",
    "|---|---|---|---|---|",
    ...p.rows.map(
      (r) =>
        `| ${flatten(r.id)} | ${flatten(r.part)} | ${outcomes(r.status)} | ${flatten(r.selected?.id || "—")} | ${flatten(r.reason)} |`,
    ),
    "",
    "## Constraints and priorities",
    "",
    ...p.barriers.map((x) => `- ${flatten(x.label)}: ${x.count}`),
    "",
    "| Part family | Requests | Stock | Allocations | Carbon difference (kg CO₂e) | Cost difference (£) |",
    "|---|---:|---:|---:|---:|---:|",
    ...p.parts.map(
      (x) =>
        `| ${flatten(x.part)} | ${x.demand} | ${x.available} | ${x.eligible} | ${signed(x.carbonDeltaKg)} | ${signed(x.costDelta)} |`,
    ),
    "",
    "## Selected case comparison",
    "",
    `${c.id} · ${c.title} · ${outcomes(c.status)}. ${c.reason}`,
    `Candidate: ${c.selected?.id || "none"}; effective limit ${c.effectiveDeadlineDays} days.`,
    ...(m && (m.carbonDeltaKg < 0 || m.costDelta < 0 || m.wasteDeltaKg < 0)
      ? [
          "Trade-off: at least one comparison favours buying new. Review the assumptions and keep the new option available.",
        ]
      : []),
    ...c.checks.map((x) => `- ${flatten(x.label)}: ${flatten(x.detail)}`),
    ...(m
      ? [
          `New: ${number(m.newKg, 2)} kg CO₂e and ${pounds(m.newCost)}. Reclaimed: ${number(m.reuseKg, 2)} kg CO₂e and ${pounds(m.reuseCost)}.`,
          `Potential difference: ${signed(m.carbonDeltaKg)} kg CO₂e and ${signed(m.costDelta, true)}; component mass retained ${number(m.massRetainedKg)} kg.`,
        ]
      : ["No eligible impact estimate."]),
    "",
    "## Model checks",
    "",
    `Uptake: Brier ${number(a.propensity.brier, 4)} vs reference ${number(a.propensity.baselineBrier, 4)}, ${a.propensity.testN} held-out requests.`,
    `Demand: mean absolute error ${number(a.demand.mae, 2)} vs reference ${number(a.demand.baselineMae, 2)}, ${a.demand.testWeeks} held-out weeks.`,
    "The weekly demand series includes all requests. Holdouts are synthetic. Probability does not authorise a component for use. Transport distance changes freight burden and cost; quoted ETA is held fixed. A pilot also requires current OEM guidance, recalls and donor-age evidence.",
    "",
    "## Agreed workshop actions",
    "",
    ...(noteLines.length ? noteLines : ["No actions recorded."]),
    "",
    `[Reopen selected case and scenario](${caseLink(activeCase, "cases", activeOffer).href})`,
    `[Reopen portfolio](${caseLink(activeCase, "portfolio").href})`,
    `[Evidence and model boundaries](${new URL("evidence.html#methods", location.href).href})`,
    "",
  ].join("\n");
}
function downloadReview() {
  const blob = new Blob([markdownPack()], {
    type: "text/markdown;charset=utf-8",
  });
  const objectURL = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectURL;
  a.download = `second-fit-monthly-review-${new Date().toISOString().slice(0, 10)}.md`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(objectURL), 2000);
  announce("Monthly review prepared for download.");
}
function syncScenarioForm() {
  const form = qs("#scenario-form");
  choiceFields.forEach(
    (name) => (form.elements[name].value = String(values[name])),
  );
  qs("#scenario-name").textContent = referenceScenario()
    ? "Reference assumptions"
    : scenarioSummary();
}
function applyScenario(overrides) {
  Object.assign(values, overrides);
  plan = portfolio(values);
  syncScenarioForm();
  setView(activeView);
  announce(
    referenceScenario()
      ? "Reference assumptions restored."
      : "Scenario applied to cases and portfolio.",
  );
}
function selectCase(id, offerId = null, view = "cases") {
  if (!cases.some((item) => item.id === id)) return;
  activeCase = id;
  activeOffer = offerId;
  if (
    view === "cases" &&
    filter !== "all" &&
    assessCase(id, values).status !== filter
  )
    filter = "all";
  setView(view);
}
qs("#scenario-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const data = new FormData(e.currentTarget);
  applyScenario(
    Object.fromEntries(
      choiceFields.map((name) => [name, Number(data.get(name))]),
    ),
  );
});
qs("#case-filter").addEventListener("change", (e) => {
  filter = e.target.value;
  renderCases();
  syncAddress();
});
qs("#quick-case").addEventListener("change", (e) => selectCase(e.target.value));
document.addEventListener("click", (e) => {
  const target = e.target.closest("a,button");
  if (!target) return;
  if (
    target.tagName === "A" &&
    (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
  )
    return;
  if (target.dataset.preset) {
    const presets = {
      reference: defaults,
      transport: { ...defaults, extraKm: 850 },
      intensive: {
        ...defaults,
        extraKm: 0,
        prepMultiplier: 3,
        manufacturingMultiplier: 0.5,
      },
    };
    applyScenario(presets[target.dataset.preset]);
    return;
  }
  if (target.dataset.case) {
    selectCase(target.dataset.case);
    qs('.case-button[aria-pressed="true"]')?.focus({ preventScroll: true });
    return;
  }
  if (target.dataset.inspectOffer) {
    activeOffer = target.dataset.inspectOffer;
    renderCaseDetail();
    syncAddress();
    qs("#offer-select")?.focus({ preventScroll: true });
    announce("Selected unit updated.");
    return;
  }
  if (target.dataset.openCase) {
    e.preventDefault();
    selectCase(target.dataset.openCase, target.dataset.offer || null);
    qs(".work-tabs").scrollIntoView({ block: "start" });
    qs("#case-detail h2")?.setAttribute("tabindex", "-1");
    qs("#case-detail h2")?.focus({ preventScroll: true });
    return;
  }
  if (target.dataset.workshopCase) {
    e.preventDefault();
    selectCase(target.dataset.workshopCase, activeOffer, "workshop");
    qs(".work-tabs").scrollIntoView({ block: "start" });
    qs("#workshop-title").setAttribute("tabindex", "-1");
    qs("#workshop-title").focus({ preventScroll: true });
    return;
  }
  if (target.dataset.remove) {
    const fresh = actions().filter((item) => item.id !== target.dataset.remove);
    saveActions(fresh);
    renderNotes();
    qs("#download-review").focus({ preventScroll: true });
    announce("Workshop action removed.");
    return;
  }
  const href = target.getAttribute("href");
  if (["#cases", "#portfolio", "#workshop"].includes(href)) {
    e.preventDefault();
    setView(href.slice(1));
    if (!target.dataset.view) {
      qs(".work-tabs").scrollIntoView({ block: "start" });
      qs(`.work-tabs [data-view="${activeView}"]`).focus({
        preventScroll: true,
      });
    }
  }
});
qs("#note-case").addEventListener("change", (e) => {
  activeCase = e.target.value;
  activeOffer = null;
  workshopContext();
  syncAddress();
});
qs("#note-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  const data = new FormData(form);
  const instruction = String(data.get("action")).trim();
  if (!instruction) {
    form.elements.action.setCustomValidity("Describe the next action.");
    form.elements.action.reportValidity();
    return;
  }
  const c = currentCase();
  const entry = {
    id: crypto.randomUUID(),
    caseId: c.id,
    unit: c.selected?.id || null,
    outcome: outcomes(c.status),
    owner: data.get("owner"),
    decision: data.get("decision"),
    action: instruction,
    due: data.get("due"),
    scenario: scenarioSummary(),
  };
  const stored = saveActions([entry, ...actions()]);
  form.elements.action.value = "";
  form.elements.due.value = "";
  renderNotes();
  announce(
    stored
      ? "Action saved in this browser."
      : "Action saved for this session. Download a copy to keep it.",
  );
});
qs("#note-form textarea").addEventListener("input", (e) =>
  e.target.setCustomValidity(""),
);
qs("#download-review").addEventListener("click", downloadReview);
window.addEventListener("storage", (e) => {
  if (e.key === key && activeView === "workshop") renderNotes();
});
window.addEventListener("hashchange", () => setView(location.hash.slice(1)));
syncScenarioForm();
setView(location.hash.slice(1), false);
