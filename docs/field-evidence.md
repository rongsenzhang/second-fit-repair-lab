# Field evidence for UK motor repair sourcing

**Reviewed on 3 December 2026.** Two published cases document decisions on customer vehicles. Other records describe an insurer’s annual operations, a proposed trial at Stechford and two administrative data sources. Each has a different unit of observation. The [case records](../model/field-evidence.mjs) retain those units, the period, the source and what happened.

## Two repairs with different outcomes

### An available bonnet unlocked a stalled repair

A Range Rover repair was close to completion. The repairer still needed the bonnet. SYNETIQ states that its team found a grade A replacement and dispatched it to the repairer that day. An esure claims manager reports that it cost less than half the new-part price. The publisher dates the case to 28 March 2022. No event date beyond the publication date is provided. The source omits a new-part delivery date, the actual delivered prices, the receipt time and a component footprint. None can be reconstructed from the case. [Recycler and insurer account](https://www.synetiq.co.uk/casestudy/esure-and-synetiqs-mygreenparts-gets-policyholders-car-back-on-the-road/) · [Publisher’s dated record](https://www.synetiq.co.uk/wp-json/wp/v2/casestudy/1718)

A repairer could use a similar case to distinguish the time spent waiting for a part from the time spent repairing the car. Capture the required-fit date, supplier dispatch, arrival, inspection and time of vehicle handover. A same-day dispatch establishes a sourcing and logistics event. It does not give the hours taken out of the repair.

### Two estimates did not establish a saving

The Financial Ombudsman Service records two assessments of one financed electric vehicle insured by Aviva. The December 2024 assessment put the complete repair at **£9,444.25** and the vehicle’s market value at **£6,826**. The engineer considered it uneconomic to repair. A March 2025 report recorded an updated valuation of **£6,657** and a different garage’s initial repair estimate of **£4,485.38**. That garage subsequently offered to carry out the repair for **£4,100** using green parts. The finance company later disagreed with using them and the customer’s desired outcome also changed. The ombudsman upheld the complaint and recorded the redress that Aviva had agreed. [Financial Ombudsman Service decision DRN-5989059, pp. 3–6](https://www.financial-ombudsman.org.uk/decision/DRN-5989059.pdf#page=3)

The £4,100 figure is an offer for the whole repair. No completed green-parts repair or measured environmental benefit is documented. A claims team evaluating a similar proposal would need the two repair specifications, the current position of all parties, and the agreed route to settlement. Counting the difference between the quotations as reuse savings would confound different repairers, scopes and assessment dates.

## Programme, host-site and sourcing evidence

| Source and period | What is documented | What the project team could investigate |
| --- | --- | --- |
| **Ageas UK, calendar 2024** | 13,221 green parts used in repairs to Ageas customers’ cars and 677 tonnes of CO₂ savings reported across the programme. In the own-donor stream it reports 8,994 written-off insured vehicles salvaged and nearly 5,500 parts used for other Ageas customers. [Ageas sustainability disclosure](https://www.ageas.co.uk/about-ageas/sustainability/sustainable-operations/making-insurance-claims-more-sustainable/) | Track separate counts for donors received, units qualified, offers made and parts fitted. Neither the number of all repair requests nor the total number of eligible offers appears in the disclosure. It cannot supply an uptake rate or a transferable component emission factor. |
| **Direct Line Group, Stechford, 1 February 2022** | Direct Line announced £2 million of investment in the technology centre as a whole. Offering customers a choice of green parts was one proposed trial. At launch, it reported 22 UK repair centres in its network. [Stechford announcement](https://www.aviva.com/newsroom/news-and-research-overview/news-releases/2022/02/direct-line-group-launches-new-flagship-car-technology-centre--/) | Plan the denominator for an acceptance study. Retain offers declined, requests never offered and options that were chosen but could not be fitted. The launch announcement gives neither trial results nor a component-level budget. |
| **Solus and Aviva, operational practice, 2024–26** | Aviva’s 2024 claims guide describes pre-assessing parts, checking grading and donor recalls. An October 2026 industry discussion describes grade, supply, transit damage and delivery. Its 2025 climate disclosure refers to reclaimed components for older vehicles and where new items are unavailable. [Aviva claims guide, p. 5](https://static.aviva.io/content/dam/document-library/broker/claimstrendsguide.pdf#page=5) · [Aviva repair discussion](https://connect.avivab2b.co.uk/broker/articles/news/2026/insure-tv-masterclass--navigating-the-future-of-motor-claims-and/) · [Climate disclosure, printed p. 23](https://static.aviva.io/content/dam/aviva-corporate/documents/socialpurpose/pdfs/climate-related-financial-disclosure-2025.pdf#page=25) | Ask each team what constitutes a complete grade/inspection record and who verifies the donor-specific recall status. These sources document practice and context. They do not disclose a Solus adoption rate or provide line-item quotations. |
| **Environment Agency, register snapshot, 3 December 2026** | Searching the ELV authorised treatment facility register with the literal address filter `Birmingham` returned **44 distinct permit references**. The denominator is all permit references in the returned table at the time of the search. [Repeat the filtered query](https://environment.data.gov.uk/public-register/end-of-life-vehicles/registration?address-search=Birmingham) · [Description and search controls](https://environment.data.gov.uk/public-register/view/search-elv) | Identify potential sources for a procurement enquiry. A permit records a waste-treatment authorisation. A buyer would still need component availability, inspected grade, freight terms and an approved commercial relationship. The address-text query covers neither a defined radius nor a complete local-authority boundary. |

The Environment Agency operates a live register. To reproduce its count, run the linked query, read the **Permit Number** column and count its distinct nonblank entries across the results. The 44 refers to permits, so one operator could contribute more than one entry. The public demo provides the count and a link to the responsible agency. No national register, operator contacts or stock listings have been redistributed. [Environment Agency register-use conditions](https://environment.data.gov.uk/public-register/view/data-licence)

## Open observations and a repeatable extraction

The [downloadable extract](../data/uk-licensed-car-stock.csv) contains **152 observed model-quarter counts**. The source is the Department for Transport and Driver and Vehicle Licensing Agency's UK vehicle-licensing release for April–June 2026. It was published on 23 September 2026. This is an administrative series for registered vehicles. A model family with a large licensed population is worth exploring if claims data also indicate frequent repair demand. Population size alone does not establish collisions, insured exposure, fitment, parts requested, dismantler stock or adoption. [DfT statistical release](https://www.gov.uk/government/statistics/vehicle-licensing-statistics-april-to-june-2026) · [Dataset definitions and symbol key](https://www.gov.uk/government/statistical-data-sets/vehicle-licensing-statistics-data-files)

| Quarter-end observation | UK licensed cars, 2026 Q2 |
| --- | ---: |
| Ford Fiesta | 1,259,187 |
| Land Rover Range Rover | 90,764 |
| Nissan Qashqai | 703,391 |
| Volkswagen Golf | 952,492 |

The source is an immutable, versioned GOV.UK file named `df_VEH0120_UK.csv`. On this release the original has **41,061,831 bytes** and SHA-256 **`6a4c83265dcb524e73bec2c7996e249ec4e4df44938d9149bacd87b2883a257f`**. The extraction script verifies the checksum before reading any records. [Original CSV, approximately 41 MB](https://assets.publishing.service.gov.uk/media/6aad4b12086ce7c57b8186f3/df_VEH0120_UK.csv) · [Extraction code](../scripts/extract-field-data.py)

1. Select UK file rows with `BodyType = Cars` and `LicenceStatus = Licensed`.
2. Match four make / generic-model pairs exactly. The Range Rover selection uses `LAND ROVER / LAND ROVER RANGE ROVER`. Sport, Evoque and Velar are separate generic-model groups. Shared branding does not establish a shared bonnet.
3. For each group, sum the detailed model and fuel records within each quarter. The selection contains **1,786 source rows** and **38 consecutive quarters**, from 2017 Q1 through 2026 Q2. Every selected count is numeric for all quarters. The extractor stops on a suppressed or unavailable count. It never fills missing observations with zero.
4. Emit one row per quarter and generic model, sorted chronologically. Units are licensed UK cars **at quarter end**. Adding adjacent quarters would repeatedly count vehicles. Reproduce the file from the project root using the command below.

```sh
python3 scripts/extract-field-data.py
```

For an offline reproduction, supply the pinned original file. An alternative output location allows a byte-for-byte comparison with the committed extract.

```sh
python3 scripts/extract-field-data.py --source /path/to/df_VEH0120_UK.csv --output /tmp/verified-uk-stock.csv
cmp data/uk-licensed-car-stock.csv /tmp/verified-uk-stock.csv
```

**Attribution.** Contains public sector information licensed under the Open Government Licence v3.0. Source: Department for Transport and Driver and Vehicle Licensing Agency, `df_VEH0120_UK`, September 2026. The extract filters and aggregates the original counts. Separate rights apply to the external sources documenting individual cases. [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/) · [Official file catalogue](https://www.gov.uk/government/statistical-data-sets/vehicle-licensing-statistics-data-files)

## What an operational trial still needs

| Decision | Evidence to request from the partner | Outcome to measure |
| --- | --- | --- |
| Which component and repair combinations warrant a pilot? | Anonymised repair estimate lines with exact component variant, quantity, model, centre, claim date and required-fit date. Link to available stock at the time of the estimate. | Requests, eligible offers, matched units and completed installations per part family and per request. |
| Does switching route improve cost or completion time? | Comparable new and reclaimed quotations, freight, preparation, returns, inspection, arrival and actual handover. Identify changes in customer choice and finance approval. | Landed cost and repair cycle time by outcome. Keep cancelled, delayed and rejected routes visible. |
| What is the net environmental effect? | Component masses, manufacturing inventories, recovery and preparation energy, transport mode, distance, load allocation, packaging, returns and expected service life. | Comparable lifecycle inventories and sensitivity ranges per functional unit. Distinguish material retained from waste avoided. |
| Can we forecast useful stock or uptake? | Repeated, dated demand and supply snapshots, meaningful IDs and outcomes, including offers declined. Document the population eligible to receive an offer. | Prospective demand error and uptake calibration on later centres and periods, against an operational baseline. |

The public evidence can support a recruitment discussion about an individual case, a supplier question or the design of a pilot. Its different populations and observation units preclude a pooled insurer savings figure. [University vacancy and duties](https://edzz.fa.em3.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_6001/job/10410)
