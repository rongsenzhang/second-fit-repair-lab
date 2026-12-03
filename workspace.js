import { fieldCases } from "./model/field-evidence.mjs";

const $ = (selector) => document.querySelector(selector);
const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (key) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        key
      ],
  );
const integer = (value) => value.toLocaleString("en-GB");
const signedCount = (value) =>
  (value > 0 ? "+" : value < 0 ? "−" : "") + integer(Math.abs(value));
const labels = {
  cases: "Case desk",
  portfolio: "Portfolio",
  workshop: "Workshop",
};
const storageKey = "second-fit.public-evidence.actions.v1";
const directData =
  "https://assets.publishing.service.gov.uk/media/6aad4b12086ce7c57b8186f3/df_VEH0120_UK.csv";
const catalogue =
  "https://www.gov.uk/government/statistical-data-sets/vehicle-licensing-statistics-data-files";
const url = new URL(location.href);
const caseDefault =
  fieldCases.find((c) => c.id === "esure-bonnet") || fieldCases[0];
let selected =
  fieldCases.find((c) => c.id === url.searchParams.get("case")) || caseDefault;
let view = Object.hasOwn(labels, location.hash.slice(1))
  ? location.hash.slice(1)
  : "cases";
let model = url.searchParams.get("model") || "FORD FIESTA";
let quarter = url.searchParams.get("quarter") || "";
let fleet = [];
let fleetState = "loading";
let answer = null;
let transientNotes = null;
let messageTimer;
const models = () => [...new Set(fleet.map((r) => r.model))];
const quarters = () => [...new Set(fleet.map((r) => r.quarter))].sort();

const guidance = {
  "esure-bonnet": {
    owner: "Repair operations",
    action:
      "Link the delivery note to the job card and confirm which unit was fitted.",
    stages: [
      ["Offer", "Grade A bonnet sourced"],
      ["Dispatch", "Same day"],
      ["Fit", "Fitting date unreported"],
      ["Carbon", "Case footprint unreported"],
    ],
    prompt: "Which event can the team record from the supplier account?",
    choices: [
      "The repairer fitted the bonnet that day.",
      "The supplier dispatched a Grade A bonnet that day.",
      "The bonnet achieved a measured carbon saving.",
    ],
    correct: 1,
    explanation:
      "The documented event is dispatch. Confirm arrival, installation and the repair outcome from repair-centre records.",
  },
  "aviva-repair-authority": {
    owner: "Claims",
    action:
      "Record who can authorise the repair method before treating a quote as an accepted repair.",
    stages: [
      ["Offer", "Alternative repair quote"],
      ["Authority", "Finance company objected"],
      ["Fit", "Proposed route did not proceed"],
      ["Carbon", "Case footprint unreported"],
    ],
    prompt: "What does the £4,100 amount describe?",
    choices: [
      "The price of one reclaimed part.",
      "Realised savings from a completed installation.",
      "An alternative repair quotation that informed a proposed cash settlement.",
    ],
    correct: 2,
    explanation:
      "The Ombudsman describes an alternative repair quotation and a proposed cash-in-lieu settlement. It does not establish a purchased component or a realised saving.",
  },
  "ageas-donor-loop": {
    owner: "Sustainability",
    action:
      "Ask for fitted-unit records, comparison boundaries and part-specific data before allocating a programme total to individual repairs.",
    stages: [
      ["Supply", "Own donor vehicles reported"],
      ["Use", "Parts used in customer repairs"],
      ["Carbon", "Programme total reported"],
      ["Case carbon", "Per-part result unreported"],
    ],
    prompt: "How should the reported carbon figure be used?",
    choices: [
      "Describe it as a programme-wide figure reported by Ageas.",
      "Assign the same saving to every fitted part.",
      "Apply it to the Birmingham repair network.",
    ],
    correct: 0,
    explanation:
      "The published total belongs to the Ageas programme and its reporting period. Individual parts and sites require their own evidence.",
  },
  "stechford-customer-choice": {
    owner: "Repair operations",
    action:
      "Check whether the trial ran and request offer, consent and fitting outcomes for its actual cohort.",
    stages: [
      ["Setting", "Repair-centre trial"],
      ["Status", "Plan announced"],
      ["Fit", "Trial fit counts unreported"],
      ["Carbon", "Trial result unreported"],
    ],
    prompt: "What can the published announcement support?",
    choices: [
      "Every customer accepted a reclaimed part.",
      "The company intended to trial offering customers green parts.",
      "The trial achieved a measured carbon reduction.",
    ],
    correct: 1,
    explanation:
      "An announcement identifies the intended trial. Establish participation and results from subsequent operating records.",
  },
  "birmingham-dismantlers": {
    owner: "Supply chain",
    action:
      "Confirm permit scope, supplier certification, actual stock and delivery coverage directly with each operator.",
    stages: [
      ["Source", "Public permit register"],
      ["Unit", "Permit record"],
      ["Stock", "Availability unreported"],
      ["Carbon", "No repair measured"],
    ],
    prompt: "What is the unit counted in this extract?",
    choices: [
      "An approved supplier with compatible stock.",
      "A donor part available today.",
      "A permit returned by the documented register search.",
    ],
    correct: 2,
    explanation:
      "Permits provide a starting point for supplier research. Individual units, approval and stock must be checked separately.",
  },
  "uk-fleet-exposure": {
    owner: "Procurement",
    action:
      "Match the model group to actual claims, exact part variants and repair dates before estimating demand.",
    stages: [
      ["Source", "DfT licensing records"],
      ["Unit", "Licensed car"],
      ["Requests", "No repair records"],
      ["Carbon", "No repair measured"],
    ],
    prompt: "Which question can the licensing data answer?",
    choices: [
      "How many licensed cars were in this model group at quarter end?",
      "How many customers accepted a reclaimed unit?",
      "How many left-hand bonnets were required?",
    ],
    correct: 0,
    explanation:
      "The published denominator is licensed cars. Claims, offers, parts requested and fitting outcomes come from different records.",
  },
};

function publicSource(ref) {
  return `<a href="${esc(ref.url)}">${esc(ref.label)}</a>`;
}
function formatMeasure(m) {
  const value = String(m.value);
  const unit = String(m.unit || "");
  if (unit.toUpperCase() === "GBP")
    return value.startsWith("£") ? value : "£" + value;
  if (unit === "%" && !value.includes("%")) return value + "%";
  return value;
}
function measureUnit(m) {
  return m.unit && !["GBP", "%"].includes(String(m.unit).toUpperCase())
    ? m.unit
    : "";
}
function caseURL(id, tab = "cases") {
  const target = new URL("workspace.html", location.href);
  target.searchParams.set("case", id);
  if (fleet.length && (tab === "portfolio" || tab === "workshop")) {
    target.searchParams.set("model", model);
    target.searchParams.set("quarter", quarter);
  }
  target.hash = tab;
  return target;
}
function syncAddress() {
  history.replaceState(null, "", caseURL(selected.id, view));
}
function announce(message) {
  $("#workspace-status").textContent = message;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => {
    $("#workspace-status").textContent = "";
  }, 5000);
}
function renderCaseList() {
  $("#case-list").innerHTML = fieldCases
    .map(
      (c) =>
        `<button type="button" class="case-button" data-case="${esc(c.id)}" aria-pressed="${c.id === selected.id}"><small>${esc(c.year)} · ${esc(c.type)}</small><strong>${esc(c.title)}</strong></button>`,
    )
    .join("");
  const options = fieldCases
    .map((c) => `<option value="${esc(c.id)}">${esc(c.title)}</option>`)
    .join("");
  $("#quick-case").innerHTML = options;
  $("#note-case").innerHTML = options;
  $("#quick-case").value = selected.id;
  $("#note-case").value = selected.id;
}
function renderCase() {
  const c = selected;
  const g = guidance[c.id];
  const measures = c.measures
    .map(
      (m) =>
        `<div class="record-measure"><span>${esc(m.label)}</span><strong>${esc(formatMeasure(m))}</strong>${measureUnit(m) ? `<b>${esc(measureUnit(m))}</b>` : ""}<p>${esc(m.denominator)}</p></div>`,
    )
    .join("");
  $("#case-detail").innerHTML =
    `<section class="work-card case-head"><div class="record-meta"><span>${esc(c.type)}</span><span>${esc(c.year)}</span></div>
    <h2>${esc(c.title)}</h2><p class="record-issuer">${esc(c.organisation)}</p>
    <div class="case-outcome"><p class="eyebrow">Recorded outcome</p><h3>${esc(c.outcome)}</h3></div>
    ${measures ? `<div class="case-metrics" aria-label="Published measures">${measures}</div>` : ""}
    <p class="record-finding">${esc(c.finding)}</p><p class="measure-scope"><strong>Scope</strong> ${esc(c.scope)}</p>
    <div class="source-list"><strong>Primary evidence</strong>${c.sources.map(publicSource).join("")}</div>
  </section><section class="work-card"><h3>What the record establishes</h3><dl class="stage-list">${g.stages.map(([name, value]) => `<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl>
    <p>${esc(c.limitation)}</p><a class="work-link" href="carbon.html">Read the published carbon comparisons</a>
  </section><section class="work-card owner-action"><p class="eyebrow">Proposed follow-up / ${esc(g.owner)}</p><h3>Evidence to collect</h3><p>${esc(g.action)}</p><div class="desk-actions"><a class="button primary" data-go="workshop" href="${esc(caseURL(c.id, "workshop"))}">Discuss this case</a><a class="work-link" data-go="portfolio" href="${esc(caseURL(c.id, "portfolio"))}">Inspect fleet exposure</a></div></section>`;
}

function modelLabel(m) {
  return m.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}
function observation() {
  const rows = fleet.filter((r) => r.model === model);
  const index = rows.findIndex((r) => r.quarter === quarter);
  return { rows, current: rows[index], prior: rows[index - 1] };
}
function deltaSummary(current, prior) {
  if (!prior) return "First quarter in this extract";
  const change = current.cars - prior.cars;
  const relative = prior.cars
    ? ` (${change > 0 ? "+" : ""}${((100 * change) / prior.cars).toFixed(2)}%)`
    : "";
  return `${signedCount(change)} cars${relative} from ${prior.quarter}`;
}
function trendChart(series, active) {
  const W = 700,
    H = 204,
    left = 56,
    right = 16,
    top = 12,
    bottom = 31;
  const minimum = Math.min(...series.map((r) => r.cars));
  const maximum = Math.max(...series.map((r) => r.cars));
  const step =
    10 ** Math.floor(Math.log10(Math.max(1, (maximum - minimum) / 2)));
  const low = Math.max(0, Math.floor(minimum / step) * step);
  const high = Math.max(low + step, Math.ceil(maximum / step) * step);
  const x = (i) => left + (i / (series.length - 1 || 1)) * (W - left - right);
  const y = (v) => top + ((high - v) / (high - low)) * (H - top - bottom);
  const marker = series.findIndex((r) => r.quarter === active.quarter);
  const points = series
    .map((r, i) => `${x(i).toFixed(2)},${y(r.cars).toFixed(2)}`)
    .join(" ");
  const tick = (n) =>
    Intl.NumberFormat("en-GB", {
      notation: "compact",
      maximumFractionDigits: 2,
    }).format(n);
  return `<figure class="trend-figure"><figcaption><strong>${esc(modelLabel(model))} licensed cars</strong><span>${series[0].quarter} – ${series.at(-1).quarter}</span></figcaption>
    <svg id="fleet-trend" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="trend-title trend-description">
      <title id="trend-title">${esc(modelLabel(model))} quarter-end fleet</title><desc id="trend-description">Published vehicle counts in the UK. The axis starts at ${integer(low)} cars. The selected period ${quarter} contains ${integer(active.cars)} licensed cars. The complete series is available in the data table.</desc>
      ${[low, (low + high) / 2, high].map((n) => `<line x1="${left}" x2="${W - right}" y1="${y(n)}" y2="${y(n)}" stroke="#d4d9d4"/><text x="${left - 7}" y="${y(n) + 4}" text-anchor="end">${esc(tick(n))}</text>`).join("")}
      <polyline fill="none" stroke="#3344bb" stroke-width="3" stroke-linejoin="round" points="${points}"/><line x1="${x(marker)}" x2="${x(marker)}" y1="${top}" y2="${H - bottom}" stroke="#647149" stroke-dasharray="4 4"/><circle cx="${x(marker)}" cy="${y(active.cars)}" r="5.5" fill="#e3f24d" stroke="#273285" stroke-width="2"/>
      <text x="${left}" y="${H - 8}">${series[0].quarter}</text><text x="${W - right}" y="${H - 8}" text-anchor="end">${series.at(-1).quarter}</text>
    </svg><p>Source: DfT/DVLA, VEH0120_UK. Highlight marks the selected quarter.</p></figure>`;
}
function renderFleet() {
  if (fleetState === "loading") return;
  if (fleetState === "error") {
    $("#fleet-result").innerHTML =
      '<div class="work-card"><h3>Fleet records could not be loaded</h3><p>Open the DfT extract or try loading the records again.</p><a href="data/uk-licensed-car-stock.csv">Open the official data extract</a> <button class="work-link" id="retry-fleet">Retry</button></div>';
    $("#retry-fleet").addEventListener("click", loadFleet);
    return;
  }
  $("#fleet-model").innerHTML = models()
    .map((m) => `<option value="${esc(m)}">${esc(modelLabel(m))}</option>`)
    .join("");
  $("#fleet-quarter").innerHTML = quarters()
    .reverse()
    .map((q) => `<option>${esc(q)}</option>`)
    .join("");
  $("#fleet-model").value = model;
  $("#fleet-quarter").value = quarter;
  $("#fleet-model").disabled = false;
  $("#fleet-quarter").disabled = false;
  const { rows, current, prior } = observation();
  const priorQuarter = prior?.quarter;
  const comparison = fleet
    .filter((r) => r.quarter === quarter)
    .sort((a, b) => b.cars - a.cars);
  $("#fleet-result").innerHTML =
    `<section class="work-card fleet-main"><div class="record-meta"><span>Official fleet records</span><span>${esc(quarter)}</span></div><h3>${esc(modelLabel(model))}</h3>
    <div class="fleet-number"><strong>${integer(current.cars)}</strong><span>licensed cars at quarter end</span></div><p class="fleet-change">${esc(deltaSummary(current, prior))}</p>
    ${trendChart(rows, current)}<details><summary>Inspect this model’s quarterly counts</summary><div class="table-scroll"><table><thead><tr><th>Quarter</th><th>Licensed cars</th><th>Change in cars</th></tr></thead><tbody>${rows.map((r, i) => `<tr><th scope="row">${r.quarter}</th><td>${integer(r.cars)}</td><td>${i ? signedCount(r.cars - rows[i - 1].cars) : "First observation"}</td></tr>`).join("")}</tbody></table></div></details></section>
    <section class="work-card"><p class="eyebrow">Same quarter / UK</p><h3>Compare the four selected groups</h3><div class="table-scroll"><table id="fleet-table"><thead><tr><th>Generic model</th><th>Licensed cars</th><th>${priorQuarter ? "Change from " + esc(priorQuarter) : "Previous quarter"}</th></tr></thead><tbody>${comparison
      .map((r) => {
        const last = fleet.find(
          (p) => p.quarter === priorQuarter && p.model === r.model,
        );
        return `<tr><th scope="row">${esc(modelLabel(r.model))}</th><td>${integer(r.cars)}</td><td>${last ? signedCount(r.cars - last.cars) : "First observation"}</td></tr>`;
      })
      .join(
        "",
      )}</tbody></table></div><p>The denominator is licensed UK cars in each exact generic-model group. These four selected groups form a subset of the UK fleet. A change in stock is the difference between two quarter-end counts.</p>
    <div class="source-list"><strong>Data and attribution</strong><a href="./data/uk-licensed-car-stock.csv" download>Download the four-model extract (CSV)</a><a href="${esc(catalogue)}">DfT/DVLA source, definitions and disclosure rules</a><a href="${esc(directData)}">Original quarterly data file (CSV)</a></div><p class="field-help">Contains public sector information licensed under the <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/">Open Government Licence v3.0</a>.</p></section>`;
}

async function loadFleet() {
  fleetState = "loading";
  try {
    const res = await fetch(
      new URL("./data/uk-licensed-car-stock.csv", location.href),
    );
    if (!res.ok) throw new Error("Unavailable extract");
    const lines = (await res.text())
      .trim()
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/);
    if (lines.shift() !== "quarter,make,generic_model,licensed_cars")
      throw new Error("Unexpected extract");
    const parsed = lines.map((line) => {
      // The checked-in extract defines four unquoted, comma-free fields.
      const cols = line.split(",");
      if (
        cols.length !== 4 ||
        !/^\d{4} Q[1-4]$/.test(cols[0]) ||
        !cols[2] ||
        !/^\d+$/.test(cols[3])
      )
        throw new Error("Invalid observation");
      return { quarter: cols[0], model: cols[2], cars: Number(cols[3]) };
    });
    if (!parsed.length) throw new Error("Empty extract");
    fleet = parsed.sort(
      (a, b) =>
        a.quarter.localeCompare(b.quarter) || a.model.localeCompare(b.model),
    );
    if (!models().includes(model)) model = models()[0];
    if (!quarters().includes(quarter)) quarter = quarters().at(-1);
    fleetState = "ready";
  } catch {
    fleetState = "error";
  }
  renderFleet();
  if (view === "workshop") renderBriefing();
}

function notes() {
  if (transientNotes) return transientNotes;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return Array.isArray(saved)
      ? saved.filter(
          (n) =>
            n &&
            typeof n.text === "string" &&
            typeof n.owner === "string" &&
            fieldCases.some((c) => c.id === n.caseId),
        )
      : [];
  } catch {
    return [];
  }
}
function writeNotes(items) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(items));
    transientNotes = null;
  } catch {
    transientNotes = items;
    $("#note-help").textContent =
      "Storage is unavailable. Download the review to keep these session notes.";
  }
}
function renderNotes() {
  const actions = notes();
  $("#action-list").innerHTML = actions.length
    ? `<h4>Saved follow-ups</h4><ul>${actions
        .map((n) => {
          const c = fieldCases.find((x) => x.id === n.caseId);
          return `<li><div><strong>${esc(n.owner)}${n.due ? " · " + esc(n.due) : ""}</strong><span>${esc(c.title)}</span><p>${esc(n.text)}</p></div><button data-remove="${esc(n.id)}" class="work-link" type="button" aria-label="Remove action for ${esc(n.owner)}">Remove</button></li>`;
        })
        .join("")}</ul>`
    : '<p class="field-help">No actions saved yet.</p>';
}
function renderTraining() {
  const g = guidance[selected.id];
  $("#training-content").innerHTML =
    `<form id="training-form"><fieldset><legend>${esc(g.prompt)}</legend>
    ${g.choices.map((choice, i) => `<label class="training-choice"><input required type="radio" name="response" value="${i}"${answer === i ? " checked" : ""}><span>${esc(choice)}</span></label>`).join("")}
    </fieldset><button class="button secondary" type="submit">Check answer</button></form><p class="training-feedback" aria-live="polite">${answer == null ? "" : `<strong>${answer === g.correct ? "Correct." : "Reconsider this choice."}</strong> ${esc(g.explanation)}`}</p>`;
  $("#training-form").addEventListener("submit", (event) => {
    event.preventDefault();
    answer = Number(new FormData(event.currentTarget).get("response"));
    renderTraining();
    $(".training-feedback").tabIndex = -1;
    $(".training-feedback").focus({ preventScroll: true });
  });
}
function renderBriefing() {
  const info =
    fleetState === "ready"
      ? `Fleet selection: ${modelLabel(model)}, ${quarter}, ${integer(observation().current.cars)} UK licensed cars.`
      : fleetState === "loading"
        ? "Loading the fleet selection…"
        : "Fleet extract unavailable. The briefing records this limitation.";
  $("#briefing-summary").textContent =
    `The download includes the case evidence, its limits, the team’s saved actions and the sources. ${info}`;
  $("#download-review").disabled = fleetState === "loading";
}
function renderWorkshop() {
  $("#note-case").value = selected.id;
  $("#note-case-context").textContent =
    selected.outcome + ". " + selected.question;
  renderTraining();
  renderNotes();
  renderBriefing();
}
function markdownPack() {
  const c = selected;
  const g = guidance[c.id];
  const clean = (value) =>
    String(value ?? "")
      .replace(/[\r\n]+/g, " ")
      .trim();
  const asMeasure = (m) =>
    `${m.label}: ${formatMeasure(m)}${measureUnit(m) ? " " + measureUnit(m) : ""}. ${m.denominator}`;
  const actionLines = notes().map((n, i) => {
    const item = fieldCases.find((record) => record.id === n.caseId);
    return `${i + 1}. ${clean(n.owner)}${n.due ? " · due " + clean(n.due) : ""} · ${clean(n.text)}\n   Case: ${item.title}. [Primary source](${item.sources[0].url})`;
  });
  const fleetLines =
    fleetState === "ready"
      ? [
          `${modelLabel(model)} at ${quarter}: ${integer(observation().current.cars)} licensed UK cars. ${deltaSummary(observation().current, observation().prior)}.`,
          "Unit: UK licensed cars at quarter end in the exact generic-model group. Repair demand, compatible stock and insurer uptake require separate records.",
          `[Reopen selected fleet view](${caseURL(c.id, "portfolio")})`,
        ]
      : [
          "The vehicle-stock extract could not be loaded. No fleet count is included.",
        ];
  return [
    "# Second Fit — monthly evidence review",
    "",
    `Prepared ${new Date().toISOString().slice(0, 10)}.`,
    "",
    "## Documented case",
    "",
    `${c.title} · ${c.organisation} · ${c.year}`,
    c.scope,
    "",
    c.outcome + ". " + c.finding,
    "",
    ...c.measures.map((m) => "- " + asMeasure(m)),
    "",
    c.limitation,
    "",
    ...c.sources.map((s) => `- [${s.label}](${s.url})`),
    "",
    "## Fleet exposure",
    "",
    ...fleetLines,
    `Source: [DfT/DVLA VEH0120_UK](${catalogue}) · [original extract](${directData}). Contains public sector information licensed under the Open Government Licence v3.0.`,
    "",
    "## Records to obtain",
    "",
    `Question: ${c.question}`,
    `Proposed next step for ${g.owner}: ${g.action}`,
    "Pilot definitions: count eligible requests, qualified offers, approvals and recorded fits with their dates; capture declined offers and reasons. Link actual part and transport evidence before calculating case carbon.",
    "",
    "## Workshop actions",
    "",
    ...(actionLines.length ? actionLines : ["No actions recorded."]),
    "",
    `[Reopen selected case](${caseURL(c.id)})`,
    "",
  ].join("\n");
}
function downloadReview() {
  const file = new Blob([markdownPack()], {
    type: "text/markdown;charset=utf-8",
  });
  const objectURL = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = objectURL;
  link.download = `second-fit-monthly-review-${new Date().toISOString().slice(0, 10)}.md`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(objectURL), 2000);
  announce("Review briefing ready to download.");
}
function openView(tab, { update = true } = {}) {
  view = Object.hasOwn(labels, tab) ? tab : "cases";
  document
    .querySelectorAll(".work-panel")
    .forEach((el) => (el.hidden = el.id !== view));
  document.querySelectorAll(".work-tabs a").forEach((a) => {
    if (a.dataset.view === view) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
    a.href = caseURL(selected.id, a.dataset.view);
  });
  if (view === "cases") {
    renderCaseList();
    renderCase();
  }
  if (view === "portfolio") renderFleet();
  if (view === "workshop") {
    renderCaseList();
    renderWorkshop();
  }
  if (update) syncAddress();
}
function chooseCase(id) {
  const c = fieldCases.find((x) => x.id === id);
  if (!c) return;
  if (c.id !== selected.id) answer = null;
  selected = c;
  openView(view);
}
$("#quick-case").addEventListener("change", (event) =>
  chooseCase(event.target.value),
);
$("#note-case").addEventListener("change", (event) =>
  chooseCase(event.target.value),
);
$("#fleet-model").addEventListener("change", (event) => {
  model = event.target.value;
  renderFleet();
  syncAddress();
});
$("#fleet-quarter").addEventListener("change", (event) => {
  quarter = event.target.value;
  renderFleet();
  syncAddress();
});
$("#note-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const text = form.elements.action.value.trim();
  if (!text) {
    form.elements.action.setCustomValidity("Describe a follow-up action.");
    form.elements.action.reportValidity();
    return;
  }
  writeNotes([
    {
      id: crypto.randomUUID(),
      caseId: selected.id,
      owner: form.elements.owner.value,
      due: form.elements.due.value,
      text,
    },
    ...notes(),
  ]);
  form.reset();
  renderNotes();
  announce("Action recorded.");
});
$("#note-form textarea").addEventListener("input", (e) =>
  e.target.setCustomValidity(""),
);
$("#download-review").addEventListener("click", downloadReview);
document.addEventListener("click", (event) => {
  const el = event.target.closest("button,a");
  if (
    !el ||
    (el.tagName === "A" &&
      (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey))
  )
    return;
  const tab = el.dataset.view || el.dataset.go;
  if (tab) {
    event.preventDefault();
    openView(tab);
    if (el.dataset.go) {
      $(".work-tabs").scrollIntoView({ block: "start" });
      $(`.work-tabs [data-view="${tab}"]`).focus({ preventScroll: true });
    }
  } else if (el.dataset.case) {
    chooseCase(el.dataset.case);
    $(".case-button[aria-pressed=true]")?.focus({ preventScroll: true });
  } else if (el.dataset.remove) {
    writeNotes(notes().filter((n) => n.id !== el.dataset.remove));
    renderNotes();
    announce("Action removed.");
    $("#download-review").focus({ preventScroll: true });
  }
});
window.addEventListener("hashchange", () => {
  const tab = location.hash.slice(1);
  if (Object.hasOwn(labels, tab)) openView(tab);
});
window.addEventListener("storage", (e) => {
  if (e.key === storageKey && view === "workshop") renderNotes();
});
openView(view, { update: false });
loadFleet();
