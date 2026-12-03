// A local analysis of user-supplied observations. This module ships no pilot records.
export const pilotFields = [
  "request_id",
  "opened_on",
  "site_code",
  "part_family",
  "requested_qty",
  "stock_units_seen",
  "qualified",
  "offer_made",
  "offered_on",
  "fitted_qty",
  "outcome_on",
  "lead_days",
  "new_quote_gbp",
  "reuse_quote_gbp",
  "barrier_code",
];
export const pilotLimits = { fileBytes: 5_000_000, rows: 10_000 };
const barrierCodes = [
  "availability",
  "fitment",
  "condition",
  "traceability",
  "lead_time",
  "price",
  "permission",
  "other",
];
const dayMs = 86400000;
const displayDay = (day) => new Date(day * dayMs).toISOString().slice(0, 10);

function dateValue(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < "1900-01-01") return null;
  const day = Date.parse(value + "T00:00:00Z") / dayMs;
  return Number.isFinite(day) && displayDay(day) === value ? day : null;
}

function csvRecords(input) {
  const records = [];
  let fields = [],
    cell = "",
    quoted = false,
    closedQuote = false,
    line = 1,
    startLine = 1;
  function finish() {
    fields.push(cell);
    if (fields.length !== 1 || fields[0].trim())
      records.push({ line: startLine, fields });
    fields = [];
    cell = "";
    closedQuote = false;
    if (records.length > pilotLimits.rows + 1)
      throw new Error("The file exceeds the 10,000-record limit.");
  }
  const text = input.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
        closedQuote = true;
      } else {
        if (ch === "\n") line++;
        cell += ch;
      }
    } else if (ch === ",") {
      fields.push(cell);
      cell = "";
      closedQuote = false;
    } else if (ch === "\n") {
      finish();
      line++;
      startLine = line;
    } else if (ch === '"' && !cell && !closedQuote) {
      quoted = true;
    } else if (ch === '"' || closedQuote) {
      throw new Error(
        "Line " + line + ": unexpected character beside a quoted field.",
      );
    } else cell += ch;
    if (cell.length > 256 || fields.length > pilotFields.length)
      throw new Error(
        "Line " + line + ": field or column count exceeds the template limits.",
      );
  }
  if (quoted)
    throw new Error("Line " + startLine + ": unterminated quoted field.");
  finish();
  return records;
}

function convert(record, head, latest) {
  function invalid(field, reason) {
    throw new Error("Line " + record.line + ", " + field + ": " + reason);
  }
  if (record.fields.length !== head.length)
    invalid("columns", "expected " + head.length + " fields.");
  const raw = Object.fromEntries(
    head.map((field, i) => [field, record.fields[i].trim()]),
  );
  function date(field, required = false) {
    if (!raw[field] && !required) return null;
    const day = dateValue(raw[field]);
    if (day === null || day > latest)
      invalid(field, "use a valid, observed date in YYYY-MM-DD form.");
    return day;
  }
  function number(field, minimum, decimal = false, required = false) {
    if (!raw[field] && !required) return null;
    const syntax = decimal ? /^\d+(?:\.\d{1,2})?$/ : /^\d+$/;
    const n = Number(raw[field]);
    if (
      !syntax.test(raw[field]) ||
      !Number.isFinite(n) ||
      n < minimum ||
      n > 1e9
    ) {
      invalid(
        field,
        decimal
          ? "supply a non-negative GBP amount with at most two decimal places; a new quote must exceed zero."
          : "supply a whole number within the documented range.",
      );
    }
    return n;
  }
  function yesNo(field) {
    const value = raw[field].toLowerCase();
    if (!value) return null;
    if (value === "yes" || value === "no") return value === "yes";
    invalid(field, "use yes, no or an empty cell.");
  }
  for (const field of ["request_id", "site_code"]) {
    if (!/^[a-z0-9][a-z0-9_.-]{0,59}$/i.test(raw[field]))
      invalid(field, "use an opaque code up to 60 characters.");
  }
  if (
    !raw.part_family ||
    raw.part_family.length > 80 ||
    /[\x00-\x1f<>@]/.test(raw.part_family)
  )
    invalid("part_family", "use a short component family label.");
  if (raw.barrier_code && !barrierCodes.includes(raw.barrier_code))
    invalid("barrier_code", "choose a documented code or leave blank.");
  const opened = date("opened_on", true),
    offeredOn = date("offered_on"),
    outcomeOn = date("outcome_on");
  const requested = number("requested_qty", 1, false, true),
    stock = number("stock_units_seen", 0);
  const qualified = yesNo("qualified"),
    offered = yesNo("offer_made"),
    fitted = number("fitted_qty", 0);
  if (offered === true && qualified !== true)
    invalid("qualified", "a formal qualified offer requires a recorded yes.");
  if ((offered === true) !== (offeredOn !== null))
    invalid("offered_on", "supply a date exactly when offer_made is yes.");
  if (offeredOn !== null && offeredOn < opened)
    invalid("offered_on", "the offer predates the request.");
  if ((outcomeOn !== null) !== (fitted !== null))
    invalid(
      "outcome_on",
      "supply the outcome date and fitted quantity together.",
    );
  if (outcomeOn !== null && (offeredOn === null || outcomeOn < offeredOn))
    invalid(
      "outcome_on",
      "a fitting outcome needs an earlier or same-day qualified offer.",
    );
  if (fitted !== null && fitted > requested)
    invalid("fitted_qty", "fitted quantity exceeds the requested quantity.");
  const lead = number("lead_days", 0),
    newQuote = number("new_quote_gbp", 0.01, true),
    reuseQuote = number("reuse_quote_gbp", 0, true);
  return {
    id: raw.request_id,
    opened,
    site: raw.site_code,
    part: raw.part_family,
    requested,
    stock,
    qualified,
    offered,
    offeredOn,
    fitted,
    outcomeOn,
    lead,
    newQuote,
    reuseQuote,
    barrier: raw.barrier_code,
  };
}

function currentDay() {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / dayMs;
}
export function parsePilotCsv(text, latestDay = currentDay()) {
  if (typeof text !== "string" || text.length > pilotLimits.fileBytes)
    throw new Error("Choose a UTF-8 CSV of 5 MB or less.");
  const [header, ...data] = csvRecords(text);
  const head = header?.fields.map((value) => value.trim()) || [];
  if (
    head.length !== pilotFields.length ||
    new Set(head).size !== head.length ||
    !pilotFields.every((key) => head.includes(key))
  ) {
    throw new Error(
      "The header must contain each template column once, with no additional columns.",
    );
  }
  const ids = new Set();
  const rows = data.map((record) => {
    const row = convert(record, head, latestDay);
    if (ids.has(row.id))
      throw new Error(
        "Line " +
          record.line +
          ": request_id is duplicated. Keep one final record per opportunity.",
      );
    ids.add(row.id);
    return row;
  });
  return rows.sort((a, b) => a.opened - b.opened || a.id.localeCompare(b.id));
}

function counts(rows) {
  const checked = rows.filter((r) => r.stock !== null);
  const qualified = rows.filter((r) => r.qualified === true);
  const knownOffer = qualified.filter((r) => r.offered !== null);
  const offers = rows.filter((r) => r.offered === true);
  const pairedOffers = offers.filter(
    (r) => r.newQuote !== null && r.reuseQuote !== null,
  );
  // Each quote covers the complete request. Sum in pence before calculating its difference.
  const newPence = pairedOffers.reduce(
    (total, row) => total + Math.round(row.newQuote * 100),
    0,
  );
  const reclaimedPence = pairedOffers.reduce(
    (total, row) => total + Math.round(row.reuseQuote * 100),
    0,
  );
  const resolved = offers.filter((r) => r.fitted !== null);
  const fits = resolved.filter((r) => r.fitted > 0);
  return {
    requests: rows.length,
    units: rows.reduce((n, r) => n + r.requested, 0),
    checked: checked.length,
    positiveStock: checked.filter((r) => r.stock > 0).length,
    eligibilityKnown: rows.filter((r) => r.qualified !== null).length,
    qualified: qualified.length,
    knownOffer: knownOffer.length,
    offered: offers.length,
    quotes: {
      paired: pairedOffers.length,
      missing: offers.length - pairedOffers.length,
      newGbp: pairedOffers.length ? newPence / 100 : null,
      reclaimedGbp: pairedOffers.length ? reclaimedPence / 100 : null,
      gapGbp: pairedOffers.length ? (newPence - reclaimedPence) / 100 : null,
    },
    resolved: resolved.length,
    fitted: fits.length,
    fittedUnits: resolved.reduce((n, r) => n + r.fitted, 0),
    missingOffer: qualified.length - knownOffer.length,
    missingOutcome: offers.length - resolved.length,
  };
}
export function summarisePilot(rows) {
  const parts = new Map(),
    barriers = new Map();
  for (const row of rows) {
    if (!parts.has(row.part)) parts.set(row.part, []);
    parts.get(row.part).push(row);
    if (row.barrier)
      barriers.set(row.barrier, (barriers.get(row.barrier) || 0) + 1);
  }
  return {
    ...counts(rows),
    sites: new Set(rows.map((r) => r.site)).size,
    parts: [...parts]
      .map(([label, group]) => ({ label, ...counts(group) }))
      .sort(
        (a, b) => b.requests - a.requests || a.label.localeCompare(b.label),
      ),
    barriers: [...barriers].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
    ),
  };
}

const unavailable = (reason) => ({ ready: false, reason });
function modelInputs(row) {
  if (row.lead === null || row.newQuote === null || row.reuseQuote === null)
    return null;
  return [row.lead, (row.newQuote - row.reuseQuote) / row.newQuote];
}
const sigmoid = (z) => 1 / (1 + Math.exp(-z));
const mean = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;

export function adoptionModel(rows) {
  const offered = rows.filter((row) => row.offered === true);
  if (offered.length < 42)
    return unavailable(
      "At least 42 qualified offers are needed to attempt a chronological split.",
    );
  const dates = [...new Set(offered.map((row) => row.offeredOn))].sort(
    (a, b) => a - b,
  );
  if (dates.length < 12)
    return unavailable("At least 12 distinct offer dates are needed.");
  // Pick the cutoff on offer dates before looking at fitting outcomes.
  const cutoff = dates[Math.floor(dates.length * 0.75)];
  const before = offered.filter((r) => r.offeredOn < cutoff),
    after = offered.filter((r) => r.offeredOn >= cutoff);
  const training = before.filter(
    (r) => r.outcomeOn !== null && r.outcomeOn < cutoff && modelInputs(r),
  );
  const held = after.filter((r) => r.outcomeOn !== null && modelInputs(r));
  if (
    before.length < 30 ||
    after.length < 12 ||
    training.length < 30 ||
    held.length < 12
  ) {
    return unavailable(
      "Need 30 earlier complete, resolved examples and 12 later ones. Earlier outcomes must already be known at the split date.",
    );
  }
  if (held.length !== after.length)
    return unavailable(
      "Every held-out qualified offer needs a final outcome and both quote and lead-time predictors, to avoid selectively scoring only completed cases.",
    );
  const labels = (sample) => sample.map((r) => Number(r.fitted > 0));
  const ys = labels(training),
    yTest = labels(held);
  for (const group of [ys, yTest]) {
    const positives = group.reduce((a, b) => a + b, 0);
    if (Math.min(positives, group.length - positives) < 2)
      return unavailable(
        "Each time period needs at least two fitted and two unfitted offers.",
      );
  }
  const X = training.map(modelInputs);
  const means = [0, 1].map((j) => mean(X.map((x) => x[j])));
  const scales = [0, 1].map((j) =>
    Math.sqrt(mean(X.map((x) => (x[j] - means[j]) ** 2))),
  );
  if (scales.every((s) => s < 1e-8))
    return unavailable(
      "The training lead times and discounts have no usable variation.",
    );
  const standard = (x) =>
    x.map((v, j) => (scales[j] < 1e-8 ? 0 : (v - means[j]) / scales[j]));
  const xTrain = X.map(standard);
  const weights = [0, 0, 0],
    prevalence = mean(ys);
  weights[0] = Math.log(prevalence / (1 - prevalence));
  const score = (x) =>
    sigmoid(weights[0] + weights[1] * x[0] + weights[2] * x[1]);
  // Full-batch logistic fit, L2 penalty 0.03 on slopes, train-only standardisation.
  for (let step = 0; step < 200; step++) {
    const gradient = [0, 0, 0];
    for (let i = 0; i < xTrain.length; i++) {
      const x = xTrain[i],
        error = score(x) - ys[i];
      gradient[0] += error;
      gradient[1] += error * x[0];
      gradient[2] += error * x[1];
    }
    for (let j = 0; j < 3; j++)
      weights[j] -=
        0.35 * (gradient[j] / xTrain.length + (j ? 0.03 * weights[j] : 0));
  }
  const preds = held.map((r) => score(standard(modelInputs(r))));
  return {
    ready: true,
    cutoff: displayDay(cutoff),
    train: training.length,
    held: held.length,
    omittedTrain: before.length - training.length,
    prevalence,
    fittedRate: mean(yTest),
    brier: mean(yTest.map((y, i) => (preds[i] - y) ** 2)),
    baselineBrier: mean(yTest.map((y) => (prevalence - y) ** 2)),
    coefficients: weights,
    featureMeans: means,
    featureScales: scales,
  };
}

export function demandForecast(
  rows,
  { start = "", end = "", complete = false } = {},
) {
  if (!rows.length || !complete)
    return unavailable(
      "Confirm a continuous observation window with complete request coverage, including zero-request weeks.",
    );
  const first = dateValue(start),
    last = dateValue(end);
  if (first === null || last === null || last < first || last >= currentDay())
    return unavailable(
      "Choose valid, completed observation dates; the end must precede today.",
    );
  // 1970-01-01 was Thursday. Align to fully covered Monday-to-Sunday weeks.
  const monday = first + ((7 - ((((first + 3) % 7) + 7) % 7)) % 7);
  const weeks = Math.floor((last - monday + 1) / 7);
  if (weeks < 16)
    return unavailable(
      "At least 16 full Monday-to-Sunday weeks of complete coverage are required.",
    );
  const volumes = Array(weeks).fill(0);
  for (const row of rows) {
    const i = Math.floor((row.opened - monday) / 7);
    if (i >= 0 && i < weeks) volumes[i] += row.requested;
  }
  const total = volumes.reduce((a, b) => a + b, 0);
  if (!total)
    return unavailable(
      "The covered full weeks contain no recorded requested units.",
    );
  const split = Math.floor(0.75 * weeks),
    series = [];
  for (let i = split; i < weeks; i++) {
    series.push({
      week: displayDay(monday + 7 * i),
      actual: volumes[i],
      predicted: mean(volumes.slice(i - 4, i)),
      baseline: volumes[i - 1],
    });
  }
  return {
    ready: true,
    start: displayDay(monday),
    end: displayDay(monday + 7 * weeks - 1),
    weeks,
    total,
    split,
    nextWeek: displayDay(monday + 7 * weeks),
    forecast: mean(volumes.slice(-4)),
    series,
    mae: mean(series.map((r) => Math.abs(r.actual - r.predicted))),
    baselineMae: mean(series.map((r) => Math.abs(r.actual - r.baseline))),
  };
}
