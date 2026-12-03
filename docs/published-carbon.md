# Published carbon calculations

The carbon evidence view recalculates differences between UK industry study results. Its inputs are published modelled footprints, expressed in kg CO₂e. A second calculation applies UK government freight factors to an entered freight activity. Neither source gives measured carbon emissions for a particular Aviva, Solus or Direct Line repair.

## What the UK repair study measures

The 2024 VRA collaboration with Oakdene Hollins, SYNETIQ, Allianz and Metsims investigated a damaged Volkswagen ID.3. A component result represents restoring one damaged component to service. Its scope covers the applicable production or recovery processes, transport, the repair shop, and treatment of repair-generated waste. The comparison ends when the vehicle returns to use. Later vehicle use and final end of life are assumed identical. The study specifies a 1% cut-off for global warming impact. The recovered-part inventory uses SYNETIQ’s Bentley Moor Lane operations as a representative process. Changing the site, damage severity, energy source, part service life or delivery method can change the outcome. [Study scope, p. 9](https://www.vracertification.org.uk/wp-content/uploads/2024/09/ODH-report-19-08-24-EU.pdf#page=9) · [Recovery operations, p. 10](https://www.vracertification.org.uk/wp-content/uploads/2024/09/ODH-report-19-08-24-EU.pdf#page=10)

The four-component case is the study’s combined result for a front bumper, bonnet, front door and headlight. Each of these components contributes once. The grid case uses the UK workshop electricity mix assumed by the authors. The solar case supplies the final repair workshop with on-site photovoltaic electricity. Upstream manufacture and all freight retain the study’s assumptions. [UK study, scenarios and four-part totals](https://www.vracertification.org.uk/wp-content/uploads/2024/09/ODH-report-19-08-24-EU.pdf#page=16)

## Worked comparisons

| Case and scenario | Reference → alternative | Arithmetic in kg CO₂e | Relative difference |
|---|---|---|---|
| Four components, UK workshop mix | European new → UK reclaimed | 282.6 − 131.8 = **150.8** | 150.8 / 282.6 = **53.4%** |
| Same components and workshop | Chinese new → UK reclaimed | 309.0 − 131.8 = **177.2** | 177.2 / 309.0 = **57.3%** |
| Same components and workshop | Repair existing → UK reclaimed | 113.0 − 131.8 = **−18.8** | −18.8 / 113.0 = **−16.6%** |
| Same components, solar workshop | European new → UK reclaimed | 252.0 − 97.5 = **154.5** | 154.5 / 252.0 = **61.3%** |
| One VW ID.3 front door, UK workshop mix | European new → UK reclaimed | 112.5 − 43.8 = **68.7** | 68.7 / 112.5 = **61.1%** |

The denominator is always the selected reference. A positive value means the alternative’s modelled emissions are lower. Selecting the reverse routes reverses the kg difference and changes the percentage denominator. Both routes must describe the same scope and electricity scenario. Component results support repair, UK reuse and European new. The Chinese manufacturing scenario is published for the combined case in the tables used here. [Four-component totals and stages, p. 19, tables 2–3](https://www.vracertification.org.uk/wp-content/uploads/2024/09/ODH-report-19-08-24-EU.pdf#page=19) · [Single-component results, p. 12, figure 10](https://www.azt-automotive.com/_Resources/Persistent/824fbf239eeaccffb9ab6b9dee4c9b0c3e93303a/AZT_Summary%20VRA%20Study.pdf#page=12)

**Where the difference comes from.** In the main combined comparison the study allocates 155.8 kg CO₂e to manufacture for the European-new route and zero to new manufacture for the reused route. The reused route includes 7.0 for processing and 1.4 for cleaning. Painting and curing contribute 101.5 to *each* route, so they affect both total footprints and contribute zero to this particular difference. The study has separate transport, repair, packaging and waste-treatment stages. The app transcribes the published stages and displays the selected pair. The common treatment means that comparing manufacturing emissions alone would give a different decision quantity. [VRA / Oakdene Hollins, p. 19, table 2](https://www.vracertification.org.uk/wp-content/uploads/2024/09/ODH-report-19-08-24-EU.pdf#page=19)

**Precision.** The publication rounds each stage and each route total to 0.1 kg CO₂e. For the reclaimed main route, the displayed stages sum to 131.9 while the reported total is 131.8. The app uses 131.8 in the comparison and records a reconciliation residual of −0.1. Component figures and combined totals also have independent display rounding. The app uses the source’s printed total at the selected level of aggregation. It does not infer a component-stage split from the combined table. The published results do not provide a statistical confidence interval for each selection. [VRA combined table](https://www.vracertification.org.uk/wp-content/uploads/2024/09/ODH-report-19-08-24-EU.pdf#page=19) · [AZT component figure](https://www.azt-automotive.com/_Resources/Persistent/824fbf239eeaccffb9ab6b9dee4c9b0c3e93303a/AZT_Summary%20VRA%20Study.pdf#page=12)

## How to read another VRA carbon result

VRA commissioned a separate JEL Consulting assessment of 61 part types. For one front wing over one use cycle, it reports a **26.8 kg CO₂e** difference in its passenger-car case and **37.5 kg CO₂e** for its SUV case. The authors combine material composition, part weight and life-cycle inventory factors, assume equivalent life and function, and exclude post-extraction repair and refurbishment. The study's representations draw on generic vehicle classes and, where necessary, 2015 BMW models. Its wing figures are net differences. They cannot be entered as a new wing's production emissions, a reclaimed wing's footprint, a universal saving, or evidence of an Aviva repair. The calculator preserves the distinction between these studies. [JEL results, p. 32](https://www.vracertification.org.uk/wp-content/uploads/2024/08/VRA-CARBON-EMISSION-SAVINGS-REPORT-1-20-08-24-LOW-RES.pdf#page=32) · [JEL goal, scope and exclusions, pp. 40–42](https://www.vracertification.org.uk/wp-content/uploads/2024/08/VRA-CARBON-EMISSION-SAVINGS-REPORT-1-20-08-24-LOW-RES.pdf#page=40)

The Allianz Center for Technology publication summarizes the same VRA/Oakdene project. Cross-checking its results against VRA verifies transcription. The publications provide one industry study rather than two independent observations. The available publications do not establish an independent ISO critical review or verification of this application's calculations. The code tests reproduce arithmetic and dimensional consistency; full replication of the investigators’ background life-cycle inventories would require their original model and licensed datasets. [AZT’s description of the project](https://www.azt-automotive.com/en/topics/Current-study-on-the-use-of-used-spare-parts)

## A freight calculation from primary government factors

The July 2026 revision of the DESNZ flat workbook provides two compatible factors for average-laden, non-refrigerated, rigid diesel HGV road freight. Both use **kg CO₂e per tonne-kilometre**. Read the total-greenhouse-gases column rows, excluding separate gas-specific entries to avoid double counting. [DESNZ 2026 conversion factors and update history](https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2026)

| Workbook record in “Factors by Category” | Meaning | Value |
|---|---|---|
| 27_304_3124_14_1, J6197 | Operational freight emissions | 0.19947 |
| 28_907_3124_14_1, J7180 | Well-to-tank emissions from providing fuel | 0.04332 |
| Sum used here | Operational + fuel supply | **0.24279** |

By definition, moving one tonne through one kilometre produces one tonne-kilometre of freight activity. Applying the government operating and fuel-supply factors gives **0.19947 + 0.04332 = 0.24279 kg CO₂e per tonne-kilometre**. For a specific leg, multiply the measured gross consignment mass in tonnes by the actual distance in kilometres and the combined factor.

The live freight calculator accepts measured packed mass and route distance when available. Changing the load type requires matching the factor to that movement. A dedicated journey whose trip emissions all belong to one part needs vehicle-km or measured fuel accounting, with any relevant empty legs specified. This two-factor estimate covers the movement and fuel supply. A complete footprint also needs the remaining lifecycle stages. The published UK study keeps its own transport figures and vintage. [Government factor methodology, freight transport](https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2026)

## Audit the inputs and outputs

The attributed numeric inputs are readable in [published.mjs](../model/published.mjs). Unit tests cover the printed totals, decimal precision, all route pairs in both electricity scenarios, individual-component availability, published freight units and signs. From the repository root run:

```sh
node --test tests/published.test.mjs
node --input-type=module -e "import {comparePublished} from './model/published.mjs'; console.log(comparePublished('front-door','main','new-eu','reuse'))"
node --input-type=module -e "import {publishedFreight} from './model/published.mjs'; console.log(publishedFreight(1000,1))"
```

To verify the original sources again, run the dependency-free Python checker from the repository root. It downloads the three publisher PDFs and the revised government workbook, checks each file against the pinned SHA-256 edition, and verifies both workbook IDs, cells, units, loading basis, factors and sum. A changed source returns a nonzero exit status so the transcriptions can be reviewed before a publication update. The checks below identify the source editions; the PDF tables and figure labels were read visually.

```sh
python3 scripts/check-carbon-sources.py
```

For an offline check against already downloaded original files use `--source-dir DIRECTORY`. Run `--help` for the four local filenames. Source fingerprints:

| Source edition | SHA-256 for the checked public file |
|---|---|
| [VRA / Oakdene Hollins, August 2024](https://www.vracertification.org.uk/wp-content/uploads/2024/09/ODH-report-19-08-24-EU.pdf) | b71170d45515aa9fe315b2a519d09d201c9988dcd97b3cbc91f7833cb14f9f9b |
| [AZT, 2025 summary](https://www.azt-automotive.com/_Resources/Persistent/824fbf239eeaccffb9ab6b9dee4c9b0c3e93303a/AZT_Summary%20VRA%20Study.pdf) | 4e22d4f60c0a19b12e05aa86a3887b2b58ff0873fe159a2bcf84cde016ff48c5 |
| [VRA / JEL Consulting, August 2024](https://www.vracertification.org.uk/wp-content/uploads/2024/08/VRA-CARBON-EMISSION-SAVINGS-REPORT-1-20-08-24-LOW-RES.pdf) | b833e0017ececa2ab2099dd558fb644d0439ad8be2e5a9169f3cfbb7047e5991 |
| [DESNZ, July 2026 revised flat workbook](https://assets.publishing.service.gov.uk/media/6a6c9748862aaf18d9c62ac9/ghg-conversion-factors-2026-flat-format-revised.xlsx) | a9a455ab396dae226d510c7be6233748416d490c41a5d20f3dc7a0c45feecd5e |

The VRA and Allianz publications retain their publishers’ copyrights. This repository references selected numerical findings with independent implementation and original displays. The original figures, PDFs, photographs and underlying licensed inventory databases are available subject to their owners’ terms. The government factors contain public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).
