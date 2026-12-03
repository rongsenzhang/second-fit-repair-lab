"""Rebuild the licensed UK car stock extract with the Python standard library."""
import argparse
import csv
import hashlib
import io
import os
from pathlib import Path
import tempfile
from urllib.request import urlopen

SOURCE = "https://assets.publishing.service.gov.uk/media/6aad4b12086ce7c57b8186f3/df_VEH0120_UK.csv"
SHA256 = "6a4c83265dcb524e73bec2c7996e249ec4e4df44938d9149bacd87b2883a257f"
DEFAULT_OUTPUT = Path(__file__).resolve().parents[1] / "data" / "uk-licensed-car-stock.csv"
MODELS = [
    ("FORD", "FORD FIESTA"),
    ("LAND ROVER", "LAND ROVER RANGE ROVER"),
    ("NISSAN", "NISSAN QASHQAI"),
    ("VOLKSWAGEN", "VOLKSWAGEN GOLF"),
]
PERIODS = [
    f"{year} Q{quarter}"
    for year in range(2017, 2027)
    for quarter in range(1, 5)
    if (year, quarter) <= (2026, 2)
]


def extract(payload):
    digest = hashlib.sha256(payload).hexdigest()
    if digest != SHA256:
        raise ValueError(f"The input differs from the pinned DfT release. Received SHA-256 {digest}.")
    counts = {model: dict.fromkeys(PERIODS, 0) for model in MODELS}
    contributing = {model: 0 for model in MODELS}
    with io.TextIOWrapper(io.BytesIO(payload), encoding="utf-8-sig", newline="") as source:
        rows = csv.DictReader(source)
        required = {"BodyType", "Make", "GenModel", "LicenceStatus", *PERIODS}
        missing = required.difference(rows.fieldnames or [])
        if missing:
            raise ValueError(f"Missing source columns {sorted(missing)}")
        for row in rows:
            model = (row["Make"], row["GenModel"])
            if model not in counts or row["BodyType"] != "Cars" or row["LicenceStatus"] != "Licensed":
                continue
            contributing[model] += 1
            for period in PERIODS:
                raw = row[period]
                if not raw.isascii() or not raw.isdecimal():
                    raise ValueError(f"Unresolved count for {model} in {period}: {raw!r}")
                counts[model][period] += int(raw)
    if not all(contributing.values()):
        raise ValueError("No matching records for at least one model.")
    return counts, contributing


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, help="Use a local copy of the exact upstream release.")
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    options = parser.parse_args()
    if options.source:
        payload = options.source.read_bytes()
    else:
        with urlopen(SOURCE, timeout=90) as response:
            payload = response.read()
    counts, contributing = extract(payload)
    options.output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile("w", newline="", encoding="utf-8", dir=options.output.parent, delete=False) as out:
        temp_path = Path(out.name)
        writer = csv.writer(out, lineterminator="\n")
        writer.writerow(["quarter", "make", "generic_model", "licensed_cars"])
        for period in PERIODS:
            for make, model in MODELS:
                writer.writerow([period, make, model, counts[(make, model)][period]])
    os.replace(temp_path, options.output)
    print(f"Wrote {len(PERIODS) * len(MODELS)} observations from {sum(contributing.values())} source rows to {options.output}")


if __name__ == "__main__":
    main()
