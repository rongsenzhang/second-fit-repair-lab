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

async function checkCsv(page, filename, header, count) {
  const link = page.locator('a[download][href$="' + filename + '"]');
  assert.equal(
    await link.evaluate((element) => element.href),
    route("data/" + filename),
  );
  const file = await downloadFrom(page, link);
  assert.equal(file.name, filename);
  const lines = file.body.trimEnd().split(/\r?\n/);
  assert.ok(lines[0].split(",").includes(header));
  assert.equal(lines.length - 1, count, "Unexpected row count for " + filename);
}

async function workshopChecks(page) {
  await page.locator("[data-workshop-case]").first().click();
  await page.selectOption("[name=owner]", "Procurement");
  await page.selectOption("[name=decision]", "Review supply or timing");
  const action = "Confirm alternative stock for this synthetic repair.";
  await page.fill("[name=action]", action);
  await page.getByRole("button", { name: "Save workshop action" }).click();
  await page.reload();
  assert.ok((await page.locator("#action-list").innerText()).includes(action));
  await page.locator('#training-form [value="0"]').check();
  await page.getByRole("button", { name: "Check answer" }).click();
  assert.match(
    await page.locator(".training-feedback").innerText(),
    /Reconsider/,
  );
  await page.locator('#training-form [value="1"]').check();
  await page.getByRole("button", { name: "Check answer" }).click();
  assert.match(await page.locator(".training-feedback").innerText(), /Correct/);

  const review = await downloadFrom(page, page.locator("#download-review"));
  assert.match(
    review.name,
    /^second-fit-monthly-review-\d{4}-\d{2}-\d{2}\.md$/,
  );
  assert.ok(review.body.includes(action));
  assert.ok(review.body.includes(route("workspace.html?case=C-1050")));
  assert.ok(review.body.includes(route("evidence.html#methods")));
  assert.match(review.body, /if all allocated donors are fitted/);
  await page.locator("[data-remove]").click();
  assert.match(
    await page.locator("#action-list").innerText(),
    /No workshop actions/,
  );
}

async function desktopChecks() {
  const page = await newPage(1440);
  await page.goto(route("index.html"));
  const historySize = Number(
    (await page.locator("#count-history").innerText()).replaceAll(",", ""),
  );
  const queueSize = Number(
    (await page.locator("#count-cases").innerText()).replaceAll(",", ""),
  );
  assert.ok(historySize > 2000 && queueSize >= 12);
  await page.getByRole("link", { name: "Explore a repair case" }).click();
  assert.equal(
    new URL(page.url()).pathname,
    new URL(route("workspace.html")).pathname,
  );
  await page.selectOption("#offer-select", "U-713");
  assert.match(
    await page.locator("#case-detail").innerText(),
    /Comparison withheld/,
  );
  await page.selectOption("#offer-select", "U-712");
  await page.getByText("Carbon by process stage", { exact: true }).click();
  assert.match(
    await page.locator(".stage-chart").innerText(),
    /Allocated road freight/,
  );

  await page.goto(route("workspace.html?case=C-1043&offer=invalid#cases"));
  assert.match(
    await page.locator("#case-detail h2").innerText(),
    /Door moulding/,
  );
  await page.locator("#scenario-panel summary").first().click();
  await page.locator("[data-preset=intensive]").click();
  assert.match(
    await page.locator("#case-detail").innerText(),
    /higher emissions/,
  );
  const scenarioUrl = page.url();
  await page.goto("about:blank");
  await page.goto(scenarioUrl);
  assert.match(
    await page.locator("#case-detail").innerText(),
    /higher emissions/,
  );
  await page.locator("#scenario-panel summary").first().click();
  await page.locator("[data-preset=reference]").click();
  assert.doesNotMatch(
    await page.locator("#case-detail").innerText(),
    /higher emissions/,
  );
  await page.selectOption("#case-filter", "no-stock");
  assert.match(await page.locator("#case-detail").innerText(), /C-1045/);

  await changeView(page, "portfolio");
  assert.match(await page.locator("#portfolio").innerText(), /6 \/ 12/);
  await page.locator(".forecast-chart").waitFor({ state: "visible" });
  await checkCsv(page, "synthetic-history.csv", "accepted", historySize);
  await checkCsv(page, "reference-queue.csv", "allocated_unit", queueSize);
  await page.getByRole("link", { name: "Review the research methods" }).click();
  assert.equal(page.url(), route("evidence.html#methods"));
  await page.locator("#methods").waitFor({ state: "visible" });
  await page.goBack();
  await page.locator("[data-open-case=C-1050]").click();
  assert.match(
    await page.locator("#case-detail").innerText(),
    /Already allocated/,
  );
  await workshopChecks(page);
  await page.close();
}

async function mobileChecks(width) {
  const page = await newPage(width);
  await page.goto(route("index.html"));
  await checkLayout(page, "Landing page");
  await page.getByRole("link", { name: "Explore a repair case" }).click();
  await page.locator("#quick-case").waitFor({ state: "visible" });
  await page.selectOption("#quick-case", "C-1046");
  assert.match(await page.locator("#case-detail").innerText(), /Excluded/);
  await page.selectOption("#quick-case", "C-1043");
  await page.locator("#scenario-panel summary").first().click();
  await page.locator("[data-preset=intensive]").click();
  await checkLayout(page, "Case explorer with scenario open");
  assert.match(
    await page.locator("#case-detail").innerText(),
    /higher emissions/,
  );
  await changeView(page, "portfolio");
  await page.getByText("Weekly demand and forecast", { exact: true }).click();
  await checkLayout(page, "Portfolio with forecast expanded");
  await page.locator(".forecast-chart").waitFor({ state: "visible" });
  await changeView(page, "workshop");
  await page.selectOption("#note-case", "C-1044");
  assert.match(await page.locator("#note-case-context").innerText(), /Review/);
  await checkLayout(page, "Workshop");
  await page.locator('.site-nav a[href="evidence.html"]').click();
  await checkLayout(page, "Evidence page");
  await page.close();
}

try {
  await desktopChecks();
  for (const width of [320, 390]) await mobileChecks(width);
  assert.deepEqual(issues, [], "Page or resource failures");
  console.log(
    "Browser smoke checks passed on desktop, 320px and 390px viewports.",
  );
} finally {
  await browser.close();
}
