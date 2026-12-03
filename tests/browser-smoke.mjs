import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const base = new URL(process.env.BASE_URL || "http://127.0.0.1:48214/");
if (!base.pathname.endsWith("/")) base.pathname += "/";
const route = (path) => new URL(path, base).href;
const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROME_EXECUTABLE_PATH
    ? { executablePath: process.env.CHROME_EXECUTABLE_PATH }
    : {}),
});
const issues = [];

async function newPage(width) {
  const page = await browser.newPage({
    viewport: { width, height: 880 },
    isMobile: width < 500,
    hasTouch: width < 500,
    acceptDownloads: true,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(12_000);
  page.on("pageerror", (error) => issues.push("Runtime: " + error.name));
  page.on("response", (response) => {
    const resource = new URL(response.url());
    if (
      resource.origin === base.origin &&
      resource.pathname.startsWith(base.pathname) &&
      response.status() >= 400
    ) {
      issues.push(
        response.status() + " " + resource.pathname.slice(base.pathname.length),
      );
    }
  });
  return page;
}

async function checkLayout(page, name) {
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const fits = await page.evaluate(
    (width) => document.documentElement.scrollWidth <= width,
    page.viewportSize().width,
  );
  assert.ok(
    fits,
    name + " exceeds the " + page.viewportSize().width + "px viewport",
  );
}

async function changeView(page, name) {
  await page.locator('.work-tabs [data-view="' + name + '"]').click();
  await page.locator("#" + name).waitFor({ state: "visible" });
}

async function downloadFrom(page, control) {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    control.click(),
  ]);
  assert.equal(await download.failure(), null);
  return {
    name: download.suggestedFilename(),
    body: await readFile(await download.path(), "utf8"),
  };
}

async function caseChoice(page, id) {
  if (page.viewportSize().width < 500) {
    await page.selectOption("#quick-case", id);
  } else {
    await page.locator('[data-case="' + id + '"]').click();
  }
}

async function verifyCarbon(page) {
  await page.goto(route("index.html"));
  assert.match(await page.locator("#poster-routes").innerText(), /112\.5/);
  await checkLayout(page, "Home");
  await page
    .getByRole("link", { name: "Check the carbon calculation" })
    .click();
  await page
    .locator("#study-case option")
    .first()
    .waitFor({ state: "attached" });
  assert.equal(
    await page.locator("#study-equation").innerText(),
    "112.5 − 43.8 = 68.7 kg CO₂e",
  );
  assert.match(
    await page.locator("#top-source").getAttribute("href"),
    /#page=12$/,
  );
  await page.locator("#process-details summary").click();
  await page.locator("#open-basket").click();
  assert.equal(await page.inputValue("#study-case"), "basket");
  assert.equal(
    await page.locator("#study-equation").innerText(),
    "282.6 − 131.8 = 150.8 kg CO₂e",
  );
  assert.match(
    await page.locator("#study-stages").innerText(),
    /Painting and curing/,
  );
  await page.selectOption("#study-scenario", "solar");
  await page.selectOption("#study-base", "repair");
  await page.selectOption("#study-alt", "reuse");
  assert.equal(
    await page.locator("#study-equation").innerText(),
    "81.5 − 97.5 = -16.0 kg CO₂e",
  );
  assert.match(await page.locator("#delta-unit").innerText(), /higher/);
  await page.reload();
  assert.equal(await page.inputValue("#study-case"), "basket");
  assert.equal(await page.inputValue("#study-scenario"), "solar");
  assert.match(
    await page.locator("#chart-source").getAttribute("href"),
    /#page=19$/,
  );

  // Boundary input: exactly one tonne-km reproduces the official factor.
  await page.fill("#mass", "1000");
  await page.fill("#km", "1");
  await page.locator('#freight-form [type="submit"]').click();
  assert.match(
    await page.locator("#freight-result").innerText(),
    /0\.24279 kg CO₂e/,
  );
  await page.fill("#km", "2");
  assert.equal(await page.locator("#freight-result").innerText(), "");
  await checkLayout(page, "Carbon lab");
}

async function verifyFieldCases(page) {
  await page.goto(route("index.html"));
  await page.getByRole("link", { name: "Explore a repair case" }).click();
  await page.locator("#case-detail h2").waitFor();
  assert.match(await page.locator("#case-detail").innerText(), /Same day/);
  assert.match(await page.locator(".case-metrics").innerText(), /<50%/);
  assert.match(
    await page.locator("#case-detail").innerText(),
    /Case footprint unreported/,
  );
  assert.match(
    await page
      .locator("#case-detail .source-list a")
      .first()
      .getAttribute("href"),
    /synetiq\.co\.uk/,
  );
  for (const [id, figure] of [
    ["aviva-repair-authority", "£4,100"],
    ["ageas-donor-loop", "13,221"],
    ["stechford-customer-choice", "£2,000,000"],
    ["birmingham-dismantlers", "44"],
    ["uk-fleet-exposure", "1,259,187"],
  ]) {
    await caseChoice(page, id);
    assert.ok(
      (await page.locator(".case-metrics").innerText()).includes(figure),
      id,
    );
    assert.ok((await page.locator("#case-detail .source-list a").count()) > 0);
    assert.equal(new URL(page.url()).searchParams.get("case"), id);
    await checkLayout(page, id);
  }
}

async function verifyPortfolio(page) {
  await changeView(page, "portfolio");
  await page.locator("#fleet-trend").waitFor();
  assert.match(await page.locator(".fleet-number").innerText(), /1,259,187/);
  await page.selectOption("#fleet-model", "LAND ROVER RANGE ROVER");
  await page.selectOption("#fleet-quarter", "2026 Q2");
  assert.match(await page.locator(".fleet-number").innerText(), /90,764/);
  assert.match(await page.locator(".fleet-change").innerText(), /\+334 cars/);
  assert.equal(await page.locator("#fleet-table tbody tr").count(), 4);
  await page.selectOption("#fleet-quarter", "2017 Q1");
  assert.match(await page.locator(".fleet-number").innerText(), /85,472/);
  assert.match(
    await page.locator(".fleet-change").innerText(),
    /First quarter/,
  );
  await page.locator("#fleet-result details summary").click();
  assert.equal(
    await page.locator("#fleet-result details tbody tr").count(),
    38,
  );
  await checkLayout(page, "Fleet history");
  const link = page.locator('a[download][href$="uk-licensed-car-stock.csv"]');
  assert.equal(
    await link.evaluate((a) => a.href),
    route("data/uk-licensed-car-stock.csv"),
  );
  const file = await downloadFrom(page, link);
  const lines = file.body.trimEnd().split(/\r?\n/);
  assert.equal(lines[0], "quarter,make,generic_model,licensed_cars");
  assert.equal(lines.length - 1, 152);
  assert.ok(lines.includes("2026 Q2,LAND ROVER,LAND ROVER RANGE ROVER,90764"));
}

async function verifyWorkshop(page) {
  await changeView(page, "workshop");
  await page.selectOption("#note-case", "aviva-repair-authority");
  for (const [option, feedback] of [
    ["0", /Reconsider/],
    ["2", /Correct/],
  ]) {
    await page.locator('#training-form [value="' + option + '"]').check();
    await page.getByRole("button", { name: "Check answer" }).click();
    assert.match(
      await page.locator(".training-feedback").innerText(),
      feedback,
    );
  }
  const note = "Check who authorised the proposed repair.";
  await page.selectOption('[name="owner"]', "Claims");
  await page.fill('[name="action"]', note);
  await page.getByRole("button", { name: "Save review action" }).click();
  await page.reload();
  await page.locator("#action-list li").waitFor();
  assert.ok((await page.locator("#action-list").innerText()).includes(note));
  const briefing = await downloadFrom(page, page.locator("#download-review"));
  assert.match(
    briefing.name,
    /^second-fit-monthly-review-\d{4}-\d{2}-\d{2}\.md$/,
  );
  assert.ok(briefing.body.includes(note));
  assert.match(briefing.body, /DRN-5989059\.pdf/);
  assert.match(briefing.body, /2017 Q1: 85,472/);
  assert.ok(
    briefing.body.includes(route("workspace.html?case=aviva-repair-authority")),
  );
  await page.locator("[data-remove]").click();
  assert.match(await page.locator("#action-list").innerText(), /No actions/);
  await checkLayout(page, "Workshop");
}

async function pilotUpload(page, contents) {
  await page.locator("#pilot-file").setInputFiles({
    name: "browser-regression.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(contents),
  });
}

async function verifyPilot(page) {
  await page.goto(route("pilot.html"));
  const blank = await downloadFrom(
    page,
    page.getByRole("link", { name: "Download blank CSV" }),
  );
  assert.equal(blank.name, "pilot-observation-template.csv");
  const header = blank.body.trim();
  assert.equal(header.split(/\r?\n/).length, 1);
  const columns = header.split(",");
  assert.ok(columns.includes("request_id") && columns.includes("outcome_on"));
  // Isolated validation inputs only. They contain no personal or operational data.
  const seed = {
    opened_on: "2023-01-02",
    site_code: "TEST",
    part_family: "Input check",
    requested_qty: "1",
  };
  const row = (fields) =>
    columns.map((c) => ({ ...seed, ...fields })[c] || "").join(",");
  const fixture = [
    header,
    row({
      request_id: "test-fit",
      stock_units_seen: "1",
      qualified: "yes",
      offer_made: "yes",
      offered_on: "2023-01-02",
      fitted_qty: "1",
      outcome_on: "2023-01-03",
      lead_days: "1",
      new_quote_gbp: "10",
      reuse_quote_gbp: "7",
    }),
    row({
      request_id: "test-await",
      qualified: "yes",
      offer_made: "yes",
      offered_on: "2023-01-02",
    }),
    row({
      request_id: "test-none",
      stock_units_seen: "0",
      qualified: "yes",
      offer_made: "no",
      barrier_code: "availability",
    }),
  ].join("\n");
  await pilotUpload(page, header);
  await page.getByText(/Valid blank template/).waitFor();
  assert.ok(await page.locator("#pilot-results").isHidden());
  await pilotUpload(page, fixture);
  await page.getByText("3 observations loaded locally.").waitFor();
  assert.match(
    await page.locator("#pilot-rates").innerText(),
    /2 \/ 3 · 66\.7%/,
  );
  assert.match(
    await page.locator("#pilot-rates").innerText(),
    /1 \/ 1 · 100\.0%/,
  );
  assert.match(
    await page.locator("#pilot-missing").innerText(),
    /outstanding outcome: 1/,
  );
  assert.match(
    await page.locator("#uptake-result").innerText(),
    /Not estimable/,
  );
  await page
    .getByText("Component families and recorded barriers", { exact: true })
    .click();
  assert.match(
    await page.locator("#pilot-barriers").innerText(),
    /availability/i,
  );
  await page.fill("#coverage-start", "2023-01-02");
  await page.fill("#coverage-end", "2023-01-08");
  await page.check("#complete-coverage");
  await page.locator("#apply-coverage").click();
  assert.match(
    await page.locator("#demand-result").innerText(),
    /Not estimable/,
  );
  await checkLayout(page, "Pilot intake with data");
  await pilotUpload(page, header + "\ninvalid");
  await page.locator('#pilot-status[data-error="true"]').waitFor();
  assert.ok(await page.locator("#pilot-results").isHidden());
  await pilotUpload(page, fixture);
  await page.getByText("3 observations loaded locally.").waitFor();
  await page.locator("#clear-pilot").click();
  assert.ok(await page.locator("#pilot-results").isHidden());
  await pilotUpload(page, fixture);
  await page.getByText("3 observations loaded locally.").waitFor();
  await page.reload();
  assert.ok(await page.locator("#pilot-results").isHidden());
}

try {
  for (const width of [1440, 390, 320]) {
    const page = await newPage(width);
    await verifyCarbon(page);
    await verifyFieldCases(page);
    await verifyPortfolio(page);
    await verifyWorkshop(page);
    await verifyPilot(page);
    await page.goto(route("evidence.html#material-flow"));
    assert.equal(await page.locator("#material-rate").innerText(), "85.2%");
    await page.selectOption("#material-metric", "recovery");
    assert.equal(await page.locator("#material-rate").innerText(), "92.8%");
    assert.match(
      await page.locator("#material-equation").innerText(),
      /1,475,215 t ÷ 1,589,882 t/,
    );
    await checkLayout(page, "Evidence");
    await page.close();
  }
  assert.deepEqual(issues, [], "Page or resource failures");
  console.log(
    "Browser checks passed for the public evidence and pilot workflows at 1440px, 390px and 320px.",
  );
} finally {
  await browser.close();
}
