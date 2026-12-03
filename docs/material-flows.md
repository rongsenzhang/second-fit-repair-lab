# What happens to the weight of a scrapped vehicle?

In the UK's 2018 end-of-life vehicle (ELV) submission, **85.2% of vehicle weight went to reuse or recycling**. The broader reuse and recovery measure reached **92.8%**. The reporting population covers vehicles arising in the UK, including material exported for treatment. Both percentages use the same 1,589,882-tonne denominator. The OECD's review of the UK reports both percentages for 2018. [Office for Product Safety and Standards](https://www.gov.uk/guidance/elv) · [OECD review, section on end-of-life vehicles](https://www.oecd.org/en/publications/oecd-environmental-performance-reviews-united-kingdom-2022_b6a2be87-en/full-report/component-7.html)

## What the UK submission records

The cell references below are in `Table_Four`. Tonnes are transcribed at the workbook's displayed precision. Its underlying cells retain more decimal places. Each displayed percentage agrees to one decimal place when recalculated from the whole-tonne figures. [UK submission, ODS](https://assets.publishing.service.gov.uk/media/5fe1e48bd3bf7f089f999887/elv-waste-statistics-2018.ods)

| Published measure | Observed value | Cell |
| --- | ---: | --- |
| ELVs arising | 1,406,975 vehicles | B10 |
| Total ELV weight (W1) | 1,589,882 tonnes | B11 |
| Reuse | 39,883 tonnes | B12 |
| Recycling | 1,314,125 tonnes | B13 |
| Recovery, including recycling | 1,435,332 tonnes | B14 |
| Reuse and recycling (X1) | 1,354,008 tonnes | B15 |
| Reuse and recovery (X2) | 1,475,215 tonnes | B16 |
| X1 ÷ W1 × 100 | 85.2% | B17 |
| X2 ÷ W1 × 100 | 92.8% | B18 |

Recycling sits inside recovery. The wider measure also captures other recovery routes, including energy recovery. Adding the two percentages would count reused and recycled material twice. The returns include de-pollution, dismantling, shredding and treatment abroad. The workbook flags the weight exported and overseas recycling and recovery as rough estimates. [UK reporting workbook, Tables One to Four](https://assets.publishing.service.gov.uk/media/5fe1e48bd3bf7f089f999887/elv-waste-statistics-2018.ods) · [Commission reporting method and annex](https://eur-lex.europa.eu/eli/dec/2005/293/oj/eng)

## Two observations within the UK treatment boundary

- **16,961 tonnes of tyres went to reuse** during de-pollution and dismantling of UK-origin vehicles treated in the UK. The figure is a subset of reported reuse by weight. The return provides no repair order, tyre count or evidence of fitment. [Table One, B16](https://assets.publishing.service.gov.uk/media/5fe1e48bd3bf7f089f999887/elv-waste-statistics-2018.ods)
- **114,667 tonnes went to disposal** following shredding of UK-origin vehicles treated in the UK. This is a specific treatment stage. Applying it to a repair network would require identifying that network's material, recording its weights and following its treatment destinations. [Table Two, H14](https://assets.publishing.service.gov.uk/media/5fe1e48bd3bf7f089f999887/elv-waste-statistics-2018.ods)

For the KTP, the operational question is how many kilograms of eligible components at a site reach each destination. To investigate it, a partner would need component identifiers, a consistent weighing method, dates and records of transfer, fitting, return or disposal. Measuring waste prevented would also require a defensible comparison of what would otherwise have happened. This national return supplies treatment quantities. It provides no attribution to a particular insurer, level of workshop demand or carbon saving.

## Why the reference year is shown with a qualification

OPSS lists the file among aggregated figures provided to the European Commission and dates it to 2018. Row 7 of all four sheets identifies the UK and gives both year and reference period as 2018, with status `Draft`. Row 8 reads `2017 - Annual`. The OECD independently identifies both headline rates as the UK's 2018 figures. The tonne weights come from the displayed OPSS workbook. The OECD supplies corroboration for the year and rates only. [UK publication index](https://www.gov.uk/guidance/elv) · [OECD review](https://www.oecd.org/en/publications/oecd-environmental-performance-reviews-united-kingdom-2022_b6a2be87-en/full-report/component-7.html)

## Verify the public extract

The 9,002-byte ODS retrieved on 3 December 2026 had SHA-256 `4d2e3242a79ccd849cf214873811f338368102addcc8daaa315094283c9899a9`. Run this from the repository root to fetch the exact upstream file, check its fingerprint and print the displayed cells. A changed fingerprint calls for review of the new publication. The local tests also check the rates without a network connection. [Frozen observations](../model/materials.mjs) · [Regression tests](../tests/materials.test.mjs)

```sh
python3 - <<'PY'
from hashlib import sha256
from io import BytesIO
from urllib.request import urlopen
from xml.etree import ElementTree as ET
from zipfile import ZipFile

url = "https://assets.publishing.service.gov.uk/media/5fe1e48bd3bf7f089f999887/elv-waste-statistics-2018.ods"
with urlopen(url, timeout=30) as response:
    body = response.read()
assert sha256(body).hexdigest() == "4d2e3242a79ccd849cf214873811f338368102addcc8daaa315094283c9899a9"
table = "{urn:oasis:names:tc:opendocument:xmlns:table:1.0}"
text = "{urn:oasis:names:tc:opendocument:xmlns:text:1.0}"
with ZipFile(BytesIO(body)) as workbook:
    root = ET.fromstring(workbook.read("content.xml"))
sheets = {s.get(table + "name"): s for s in root.iter(table + "table")}
groups = {"Table_Four": [(r, 2) for r in range(10, 19)], "Table_One": [(16, 2)], "Table_Two": [(14, 8)]}
for name, coordinates in groups.items():
    rows = sheets[name].findall(table + "table-row")
    for row, column in coordinates:
        position = 0
        for cell in rows[row - 1]:
            if cell.tag not in (table + "table-cell", table + "covered-table-cell"):
                continue
            position += int(cell.get(table + "number-columns-repeated", 1))
            if position >= column:
                value = " ".join("".join(p.itertext()) for p in cell.findall(text + "p"))
                print(name, f"{chr(64 + column)}{row}", value)
                break
PY
node --test tests/materials.test.mjs
```

Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).
