#!/usr/bin/env python3
"""Verify the carbon lab's pinned public source editions and UK factor rows."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from urllib.error import URLError
from urllib.request import Request, urlopen
from xml.etree import ElementTree as ET
from zipfile import ZipFile
import posixpath
import sys
import time


ROOT = Path(__file__).resolve().parents[1]
MAX_BYTES = 25_000_000
SOURCES = {
    "vra-uk-study.pdf": (
        "https://www.vracertification.org.uk/wp-content/uploads/2024/09/ODH-report-19-08-24-EU.pdf",
        "b71170d45515aa9fe315b2a519d09d201c9988dcd97b3cbc91f7833cb14f9f9b",
    ),
    "azt-overview.pdf": (
        "https://www.azt-automotive.com/_Resources/Persistent/824fbf239eeaccffb9ab6b9dee4c9b0c3e93303a/AZT_Summary%20VRA%20Study.pdf",
        "4e22d4f60c0a19b12e05aa86a3887b2b58ff0873fe159a2bcf84cde016ff48c5",
    ),
    "vra-jel-study.pdf": (
        "https://www.vracertification.org.uk/wp-content/uploads/2024/08/VRA-CARBON-EMISSION-SAVINGS-REPORT-1-20-08-24-LOW-RES.pdf",
        "b833e0017ececa2ab2099dd558fb644d0439ad8be2e5a9169f3cfbb7047e5991",
    ),
    "desnz-2026-revised.xlsx": (
        "https://assets.publishing.service.gov.uk/media/6a6c9748862aaf18d9c62ac9/ghg-conversion-factors-2026-flat-format-revised.xlsx",
        "a9a455ab396dae226d510c7be6233748416d490c41a5d20f3dc7a0c45feecd5e",
    ),
}
FACTORS = {
    "27_304_3124_14_1": ("6197", "Freighting goods", "HGV (non-refrigerated, all diesel)", Decimal("0.19947")),
    "28_907_3124_14_1": ("7180", "WTT- delivery vehs & freight", "WTT- HGV (non-refrigerated, all diesel)", Decimal("0.04332")),
}
NS = {
    "s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
    "p": "http://schemas.openxmlformats.org/package/2006/relationships",
}


def download(url):
    request = Request(url, headers={"User-Agent": "SecondFit source-verification/1.1"})
    for attempt in range(2):
        try:
            with urlopen(request, timeout=25) as response:
                return response.read(MAX_BYTES + 1)
        except (URLError, TimeoutError):
            if attempt:
                raise
            time.sleep(0.3)


def worksheet_path(archive, sheet_name):
    """Resolve the named worksheet via its OOXML relationship instead of guessing sheet2."""
    workbook = ET.fromstring(archive.read("xl/workbook.xml"))
    rels = ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))
    for sheet in workbook.findall("s:sheets/s:sheet", NS):
        if sheet.get("name") == sheet_name:
            rel_id = sheet.get("{" + NS["r"] + "}id")
            break
    else:
        raise ValueError("worksheet 'Factors by Category' was not found")
    for link in rels.findall("p:Relationship", NS):
        if link.get("Id") == rel_id:
            target = link.get("Target")
            return target.lstrip("/") if target.startswith("/") else posixpath.normpath(posixpath.join("xl", target))
    raise ValueError("worksheet relationship is missing")


def verify_workbook(content):
    matches = {}
    with ZipFile(BytesIO(content)) as archive:
        strings_xml = ET.fromstring(archive.read("xl/sharedStrings.xml"))
        strings = ["".join(t.text or "" for t in item.findall(".//s:t", NS))
                   for item in strings_xml.findall("s:si", NS)]
        sheet = ET.fromstring(archive.read(worksheet_path(archive, "Factors by Category")))
        for row in sheet.findall("s:sheetData/s:row", NS):
            row_number = row.attrib["r"]
            values = {}
            for cell in row.findall("s:c", NS):
                value = cell.findtext("s:v", namespaces=NS)
                if value is not None:
                    column = cell.attrib["r"][:-len(row_number)]
                    values[column] = strings[int(value)] if cell.get("t") == "s" else value
            key = values.get("A")
            if key not in FACTORS:
                continue
            if key in matches:
                raise ValueError("duplicate DESNZ factor ID " + key)
            printed_row, family, vehicle, expected = FACTORS[key]
            required = {"B": "Scope 3", "C": family, "D": vehicle,
                        "E": "Average non-refrigerated rigids", "G": "Average laden",
                        "H": "tonne.km", "I": "kg CO2e"}
            if row_number != printed_row or any(values.get(c) != val for c, val in required.items()):
                raise ValueError(f"row, vehicle, unit, scope or loading changed for {key} at row {row_number}")
            actual = Decimal(values["J"])
            # The sheet stores binary floating-point representations of decimal publications.
            if abs(actual - expected) > Decimal("1e-12"):
                raise ValueError(f"{key} at J{row_number}: expected {expected}, got {actual}")
            matches[key] = expected
    if set(matches) != set(FACTORS):
        raise ValueError("missing DESNZ identifiers: " + ", ".join(sorted(set(FACTORS) - set(matches))))
    if sum(matches.values()) != Decimal("0.24279"):
        raise ValueError("operational and fuel-supply factors failed to reconcile")
    return "; ".join(f"{key} J{FACTORS[key][0]} = {value}" for key, value in matches.items())


def verify(name, local, documentation):
    url, expected = SOURCES[name]
    if expected not in documentation:
        raise ValueError("documented source fingerprint differs from the verifier manifest")
    if local:
        with (local / name).open("rb") as stream:
            content = stream.read(MAX_BYTES + 1)
    else:
        content = download(url)
    if len(content) > MAX_BYTES:
        raise ValueError("source exceeds the expected size limit")
    actual = sha256(content).hexdigest()
    if actual != expected:
        raise ValueError(f"original source edition changed or URL returned another file; expected SHA-256 {expected}, got {actual}. Inspect the publisher's file and the referenced tables before revising the manifest.")
    if name.endswith(".pdf") and not content.startswith(b"%PDF-"):
        raise ValueError("response did not contain a PDF")
    details = verify_workbook(content) if name.endswith(".xlsx") else "pinned PDF edition"
    return f"OK  {name}: {details}"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-dir", type=Path, help="Use previously downloaded originals named " + ", ".join(SOURCES))
    args = parser.parse_args()
    docs = (ROOT / "docs/published-carbon.md").read_text(encoding="utf-8")
    ok = True
    with ThreadPoolExecutor(max_workers=4) as pool:
        jobs = {name: pool.submit(verify, name, args.source_dir, docs) for name in SOURCES}
        for name, job in jobs.items():
            try:
                print(job.result())
            except Exception as exc:
                print(f"FAIL {name}: {exc}", file=sys.stderr)
                ok = False
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
