# Second Fit · Evidence for circular motor repair

[**Open the public demo**](https://rongsenzhang.github.io/second-fit-repair-lab/) · [Carbon lab](https://rongsenzhang.github.io/second-fit-repair-lab/carbon.html) · [Repair case desk](https://rongsenzhang.github.io/second-fit-repair-lab/workspace.html) · [Pilot intake](https://rongsenzhang.github.io/second-fit-repair-lab/pilot.html)

Second Fit is Rongsen Zhang’s independent application project for the University of Birmingham and Aviva Knowledge Transfer Partnership in automotive repair sustainability. Version 1.1 uses published evidence throughout its default screens. It combines documented operational cases, a UK administrative dataset, a published comparative carbon study and a government freight factor. A prospective partner can analyse its own anonymised event log locally.

[![Public carbon evidence and entry to the decision workspace](docs/preview-desktop.jpg)](https://rongsenzhang.github.io/second-fit-repair-lab/)

## A short review

1. **Reproduce a carbon result.** For the same VW ID.3 front door, a UK study estimates 112.5 kg CO₂e using a European new part, 43.8 using a UK reclaimed part and 39.4 repairing the damaged part. Change the route or workshop electricity scenario. For the four-part job, inspect the published stage values and their rounding. [Carbon lab](https://rongsenzhang.github.io/second-fit-repair-lab/carbon.html) · [Original single-part figure](https://www.azt-automotive.com/_Resources/Persistent/824fbf239eeaccffb9ab6b9dee4c9b0c3e93303a/AZT_Summary%20VRA%20Study.pdf#page=12)
2. **Inspect a sourcing outcome.** esure’s supplier describes dispatching a grade-A bonnet the day it was sourced. A separate Aviva claim documents a proposed repair using reclaimed parts and a later objection from the finance company. See what each source establishes and what would still require a repair or delivery record. [Dispatched bonnet](https://rongsenzhang.github.io/second-fit-repair-lab/workspace.html?case=esure-bonnet#cases) · [Proposed repair](https://rongsenzhang.github.io/second-fit-repair-lab/workspace.html?case=aviva-repair-authority#cases)
3. **Choose the evidence for a pilot.** Inspect licensed-car counts for four DfT/DVLA model groups over 38 quarters and download the attributed extract. Fleet exposure gives context for selecting a cohort. Estimating actual repair demand requires the partner's requests and donor inventory. [Fleet portfolio](https://rongsenzhang.github.io/second-fit-repair-lab/workspace.html#portfolio) · [Data provenance](docs/field-evidence.md)
4. **Take a finding into operations.** Use a documented case for training and a monthly review. Decide who should resolve an evidence gap. The blank pilot intake supports analysis of permissioned observations when a repair team has collected them. [Monthly workshop](https://rongsenzhang.github.io/second-fit-repair-lab/workspace.html#workshop) · [Pilot intake](https://rongsenzhang.github.io/second-fit-repair-lab/pilot.html)

## Evidence register

| What is displayed | Evidence and limits |
| --- | --- |
| Case outcomes | [Field records and primary sources](docs/field-evidence.md). An offer, a dispatch, a completed fit and a programme total are different observations. |
| Carbon by route | [Inventory boundary, raw source locators, formulas and file hashes](docs/published-carbon.md). The published assessment models specified repairs. No Aviva order-level carbon result has been supplied. |
| A consignment’s freight | [Auditable calculator](https://rongsenzhang.github.io/second-fit-repair-lab/carbon.html#freight). Enter packed mass and actual distance for an appropriate vehicle. The UK government supplies the activity factor. |
| Portfolio exposure | [Licensed cars by quarter](data/uk-licensed-car-stock.csv), extracted under the Open Government Licence. Counts refer to licensed cars in the UK, not the number needing a part. |
| Materials and waste | [National material flows](https://rongsenzhang.github.io/second-fit-repair-lab/evidence.html#material-flow) and [source notes](docs/material-flows.md). Compare two distinct UK end-of-life treatment rates for 2018 using the same reported mass denominator. |
| Fit and adoption | [Pilot fields and methods](docs/pilot-fields.md). The page starts empty and reports results only from the user's supplied records, with coverage and modelling checks. |
| Job responsibilities | [Research and role-to-deliverable map](docs/research.md) and [technical route](docs/technical-route.md). Organisational implementation and outcome validation would take place with the partner. |

## Reproduce the site

Serve the checkout over HTTP and open the local URL. The published site is buildless and requires no account, server credential or LLM.

```sh
python3 -m http.server 48214 --bind 127.0.0.1
```

With Node 20 or newer, run `npm test`. To exercise the browser workflows, keep the server running, run `npm ci` and `npx playwright install chromium`, then `npm run test:browser`. Set `BASE_URL` to verify a deployed project subpath. Run `python3 scripts/check-carbon-sources.py` to verify the original publications and both government workbook rows. Use the [fleet extractor](scripts/extract-field-data.py) to reproduce the open-data CSV from the pinned government release.

[Release 1.1](docs/release-v1.1.md) replaces the original synthetic demonstration. Historical screenshots, fixtures and scenario calculations from [version 1.0](https://github.com/rongsenzhang/second-fit-repair-lab/tree/v1.0.0) belong to that version. DM Sans and Instrument Serif are self-hosted under their [font licences](assets/fonts/).
