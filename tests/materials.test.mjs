import assert from "node:assert/strict";
import { test } from "node:test";
import {
  materialFlow as flow,
  materialFlowRates,
} from "../model/materials.mjs";

test("UK ELV Table Four retains the displayed national observations and their units", () => {
  assert.equal(flow.country, "United Kingdom");
  assert.equal(flow.year, 2018);
  assert.deepEqual(
    [
      flow.vehicles,
      flow.generatedTonnes,
      flow.reusedTonnes,
      flow.recycledTonnes,
      flow.recoveredTonnes,
      flow.reuseAndRecyclingTonnes,
      flow.reuseAndRecoveryTonnes,
    ],
    [1406975, 1589882, 39883, 1314125, 1435332, 1354008, 1475215],
  );
  assert.equal(
    flow.reusedTonnes + flow.recycledTonnes,
    flow.reuseAndRecyclingTonnes,
  );
  assert.equal(
    flow.reusedTonnes + flow.recoveredTonnes,
    flow.reuseAndRecoveryTonnes,
  );
  assert.ok(flow.recycledTonnes <= flow.recoveredTonnes);
});

test("both official indicators reproduce to one decimal place from displayed tonne weights", () => {
  assert.deepEqual(materialFlowRates(), {
    reuseAndRecyclingPercent: 85.2,
    reuseAndRecoveryPercent: 92.8,
  });
  assert.equal(
    materialFlowRates().reuseAndRecyclingPercent,
    flow.reportedReuseAndRecyclingPercent,
  );
  assert.equal(
    materialFlowRates().reuseAndRecoveryPercent,
    flow.reportedReuseAndRecoveryPercent,
  );
});

test("domestic treatment observations retain their narrower boundary", () => {
  assert.equal(flow.domesticTyresReusedTonnes, 16961); // Table_One B16
  assert.equal(flow.domesticShreddingDisposalTonnes, 114667); // Table_Two H14
  assert.ok(flow.domesticTyresReusedTonnes < flow.reusedTonnes);
});

test("the source fingerprint and conflicting year labelling travel with the figures", () => {
  assert.equal(
    flow.workbookSha256,
    "4d2e3242a79ccd849cf214873811f338368102addcc8daaa315094283c9899a9",
  );
  assert.equal(
    new URL(flow.sources.workbook).pathname.split("/").pop(),
    "elv-waste-statistics-2018.ods",
  );
  assert.equal(new URL(flow.sources.review).hostname, "www.oecd.org");
  assert.match(flow.qualification, /Draft/);
  assert.match(flow.qualification, /2017/);
});
