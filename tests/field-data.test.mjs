import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { fieldCases } from "../model/field-evidence.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const file = (path) =>
  readFileSync(new URL("../" + path, import.meta.url), "utf8");
const notes = file("docs/field-evidence.md");
const extract = file("data/uk-licensed-car-stock.csv");
const byId = new Map(fieldCases.map((record) => [record.id, record]));
const upstream =
  "https://assets.publishing.service.gov.uk/media/6aad4b12086ce7c57b8186f3/df_VEH0120_UK.csv";
const releaseHash =
  "6a4c83265dcb524e73bec2c7996e249ec4e4df44938d9149bacd87b2883a257f";
const extractHash =
  "2ac266c412c74d10c2e3ff13aaf6ad6146be56e72e7c0cacaf145e89d4d4b7e6";

const series = [
  { make: "FORD", model: "FORD FIESTA", first: 1519883, last: 1259187 },
  {
    make: "LAND ROVER",
    model: "LAND ROVER RANGE ROVER",
    first: 85472,
    last: 90764,
  },
  { make: "NISSAN", model: "NISSAN QASHQAI", first: 408221, last: 703391 },
  {
    make: "VOLKSWAGEN",
    model: "VOLKSWAGEN GOLF",
    first: 1059594,
    last: 952492,
  },
];

function measure(record, label) {
  const result = record.measures.find((item) => item.label === label);
  assert.ok(result, "Missing measure: " + label);
  return result;
}

test("the six field records identify the publication, cohort, unit, outcome and limits", () => {
  assert.equal(byId.size, fieldCases.length, "Repeated case identifier");
  assert.deepEqual(
    new Set(byId.keys()),
    new Set([
      "esure-bonnet",
      "aviva-repair-authority",
      "ageas-donor-loop",
      "stechford-customer-choice",
      "birmingham-dismantlers",
      "uk-fleet-exposure",
    ]),
  );
  for (const record of fieldCases) {
    for (const key of [
      "title",
      "organisation",
      "year",
      "type",
      "scope",
      "sourceType",
      "outcome",
      "finding",
      "question",
      "limitation",
    ]) {
      assert.ok(record[key]?.trim(), record.id + " lacks " + key);
    }
    assert.ok(record.measures.length > 0 && record.sources.length > 0);
    for (const item of record.measures) {
      assert.ok(
        item.label.trim() && item.value.trim() && item.denominator.trim(),
      );
      assert.equal(typeof item.unit, "string");
    }
    for (const source of record.sources) {
      assert.ok(source.label.trim());
      assert.equal(new URL(source.url).protocol, "https:");
    }
    assert.ok(
      record.sources.some((source) => notes.includes(source.url)),
      "No primary link in the notes for " + record.id,
    );
  }
});

test("the bonnet dispatch, quote bound and whole-vehicle proposals retain their original meaning", () => {
  const bonnet = byId.get("esure-bonnet");
  assert.equal(bonnet.year, "2022");
  assert.equal(measure(bonnet, "Dispatch after sourcing").value, "Same day");
  assert.deepEqual(
    [
      measure(bonnet, "Price relative to new").value,
      measure(bonnet, "Price relative to new").unit,
    ],
    ["<50", "%"],
  );
  assert.equal(measure(bonnet, "Recorded condition").value, "A");
  assert.match(bonnet.limitation, /delivery timestamp/);

  const claim = byId.get("aviva-repair-authority");
  assert.deepEqual(
    claim.measures.map(({ value, unit }) => [value, unit]),
    [
      ["9,444.25", "GBP"],
      ["6,826", "GBP"],
      ["4,100", "GBP"],
    ],
  );
  assert.match(
    measure(claim, "Initial repair estimate").denominator,
    /December 2024/,
  );
  assert.match(measure(claim, "Later repair offer").denominator, /March 2025/);
  assert.match(claim.outcome, /did not proceed/);
  assert.match(claim.sources[0].url, /DRN-5989059\.pdf/);
});

test("Ageas volumes, the Stechford announcement and public permits keep their distinct populations", () => {
  const ageas = byId.get("ageas-donor-loop");
  assert.equal(ageas.year, "2024");
  assert.deepEqual(
    ageas.measures.map(({ value, unit }) => [value, unit]),
    [
      ["13,221", "parts"],
      ["677", "tonnes CO₂"],
      ["8,994", "vehicles"],
      ["Nearly 5,500", "parts"],
    ],
  );
  assert.match(
    measure(ageas, "Green parts used").denominator,
    /customers.*cars/i,
  );
  assert.match(
    measure(ageas, "Own-donor parts fed back").denominator,
    /that salvage stream/,
  );
  assert.match(
    ageas.limitation,
    /no count of all part requests, eligible offers/i,
  );
  assert.match(notes, /677 tonnes of CO₂ (?:savings|saved)/);

  const stechford = byId.get("stechford-customer-choice");
  assert.equal(stechford.year, "2022");
  assert.equal(measure(stechford, "Facility investment").value, "2,000,000");
  assert.match(
    measure(stechford, "Facility investment").denominator,
    /whole.*centre/i,
  );
  assert.match(stechford.outcome, /announced/);
  const register = byId.get("birmingham-dismantlers");
  assert.equal(register.measures[0].value, "44");
  assert.equal(register.measures[0].unit, "permits");
  assert.match(register.scope, /3 December 2026/);
  assert.equal(
    new URL(register.sources[0].url).searchParams.get("address-search"),
    "Birmingham",
  );
});

test("pinned attribution and every compact data byte match the verified DfT release extract", () => {
  const script = file("scripts/extract-field-data.py");
  assert.ok(script.includes(releaseHash) && notes.includes(releaseHash));
  assert.ok(script.includes(upstream) && notes.includes(upstream));
  assert.ok(
    byId
      .get("uk-fleet-exposure")
      .sources.some((source) => source.url === upstream),
  );
  assert.match(notes, /Open Government Licence v3\.0/);
  assert.equal(createHash("sha256").update(extract).digest("hex"), extractHash);
});

test("each quarter has four distinct UK model counts and the dates join to the published endpoints", () => {
  const [header, ...lines] = extract.trimEnd().split("\n");
  assert.equal(header, "quarter,make,generic_model,licensed_cars");
  assert.equal(lines.length, 38 * series.length);
  for (let index = 0; index < 38; index++) {
    const quarter = 2017 + Math.floor(index / 4) + " Q" + ((index % 4) + 1);
    for (const [offset, expected] of series.entries()) {
      const [period, make, model, rawCount] =
        lines[index * series.length + offset].split(",");
      assert.deepEqual(
        [period, make, model],
        [quarter, expected.make, expected.model],
      );
      assert.match(rawCount, /^\d+$/);
      const count = Number(rawCount);
      assert.ok(Number.isSafeInteger(count));
      if (index === 0) assert.equal(count, expected.first);
      if (index === 37) {
        assert.equal(count, expected.last);
        const card = byId
          .get("uk-fleet-exposure")
          .measures.find((item) => item.label.toUpperCase() === expected.model);
        assert.equal(card.unit, "cars");
        assert.equal(Number(card.value.replaceAll(",", "")), count);
      }
    }
  }
});

test("the extractor rejects a changed release and never silently converts suppressed or missing values to zero", () => {
  // Exercise the parser offline against the four verified, aggregated real series.
  // Override its checksum only inside this subprocess to reach data-validation paths.
  const check = String.raw`
import csv, hashlib, io, runpy
from pathlib import Path

namespace = runpy.run_path('scripts/extract-field-data.py')
extract = namespace['extract']
periods = namespace['PERIODS']
with Path('data/uk-licensed-car-stock.csv').open(newline='') as f:
    groups = {}
    for row in csv.DictReader(f):
        key = (row['make'], row['generic_model'])
        groups.setdefault(key, {})[row['quarter']] = row['licensed_cars']

def payload(rows, fields):
    output = io.StringIO(newline='')
    writer = csv.DictWriter(output, fieldnames=fields, extrasaction='ignore')
    writer.writeheader()
    writer.writerows(rows)
    return output.getvalue().encode()

def fails(data, expected, pin=False):
    if pin:
        extract.__globals__['SHA256'] = hashlib.sha256(data).hexdigest()
    try:
        extract(data)
    except ValueError as err:
        assert expected in str(err), err
    else:
        raise AssertionError('Unexpected success for ' + expected)

fields = ['BodyType', 'Make', 'GenModel', 'LicenceStatus'] + periods
rows = [dict(BodyType='Cars', Make=m, GenModel=g, LicenceStatus='Licensed', **values)
        for (m, g), values in groups.items()]
source = payload(rows, fields)
fails(source, 'differs from the pinned DfT release')
extract.__globals__['SHA256'] = hashlib.sha256(source).hexdigest()
counts, contributing = extract(source)
assert counts[('FORD','FORD FIESTA')]['2026 Q2'] == 1259187 and len(contributing) == 4
for marker in ('[c]', '[x]', '[z]', ''):
    bad = [dict(row) for row in rows]
    bad[0]['2026 Q2'] = marker
    fails(payload(bad, fields), 'Unresolved count', True)
fails(payload(rows, fields[:-1]), 'Missing source columns', True)
fails(payload(rows[1:], fields), 'No matching records', True)
`;
  execFileSync("python3", ["-c", check], { cwd: root, encoding: "utf8" });
});
