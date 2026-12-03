// Run from any directory. The reference files use the same model as the browser.
import { mkdirSync, writeFileSync } from "node:fs";
import { history, portfolio } from "../model/index.mjs";

const output = new URL("../data/", import.meta.url);
mkdirSync(output, { recursive: true });

function writeCsv(file, records) {
  const columns = Object.keys(records[0]);
  const quote = (value) =>
    '"' + String(value ?? "").replaceAll('"', '""') + '"';
  const rows = records.map((record) =>
    columns.map((key) => quote(record[key])).join(","),
  );
  writeFileSync(
    new URL(file, output),
    [columns.join(","), ...rows, ""].join("\n"),
  );
}

writeCsv("synthetic-history.csv", history);
writeCsv(
  "reference-queue.csv",
  portfolio().rows.map((row) => ({
    request_id: row.id,
    part: row.part,
    region: row.region,
    variant: row.variant,
    deadline_days: row.deadlineDays,
    outcome: row.status,
    unit_considered: row.selected?.id,
    allocated_unit: row.status === "eligible" ? row.selected.id : "",
    first_blocking_reason: row.barrier,
    modelled_carbon_difference_kg_co2e: row.impact?.carbonDeltaKg.toFixed(4),
    modelled_cost_difference_gbp: row.impact?.costDelta.toFixed(2),
    retained_component_kg: row.impact?.massRetainedKg,
    modelled_waste_difference_kg: row.impact?.wasteDeltaKg.toFixed(4),
  })),
);
