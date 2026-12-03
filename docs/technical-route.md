# Technical route · public evidence edition

**Objective.** Determine what public material establishes about sourcing and repair, reproduce a published carbon comparison, and give a KTP team a way to collect the operational evidence still missing.

| Layer | Input | Reproducible operation | Limit |
| --- | --- | --- | --- |
| Operational case desk | [Primary sources and transcriptions](field-evidence.md) | Read the cohort, recorded event, period and observation next to each figure. | Each case supports its own scope. A quoted price or a dispatch cannot establish a completed fit. |
| Repair comparison | [Published results](published-carbon.md) for the VW ID.3 | Select repair, reclaimed or new at the same unit and energy scenario. Recalculate differences from the authors' published route totals. Display stage rounding separately. | Source-modelled estimates for particular damage, component and site assumptions. |
| Freight | UK government freight and upstream fuel factors, plus visitor inputs | Convert packed kg to tonnes, multiply by road km, then apply the two factors. | An allocated freight leg for the stated HGV class. Apply new factors separately from the historical study. |
| Fleet context | DfT/DVLA VEH0120 UK licensed cars by quarter | Reproduce an attributed four-group extract, compare periods and inspect vehicle populations. | Fleet totals do not reveal donor stock, collision frequency, demand for a component variant or adoption rates. |
| Material flows | [UK end-of-life vehicle report and OECD cross-check](material-flows.md) | Recalculate reported reuse and recycling, or reuse and recovery, using the matching numerator and total vehicle weight. | Historical national treatment. The methods note identifies a conflicting label in the original workbook. |
| Intake | [Permissioned local observations](pilot-fields.md) | Validate records, retain missing outcomes and calculate only statistics that the inputs support. | Denominators, selection and time coverage determine interpretability. |
| Workshop | Public case and source links, reviewer-entered local action | Assign an owner, practise interpreting evidence and export a review. | The workshop is a prototype handover. The public programme and partner teams have not adopted it. |

## What makes the workflow useful

A reviewer can establish a carbon comparison from an original figure, then inspect a real claim where the binding decision was approval instead of a carbon ranking. Different datasets do not silently supply missing values for one another. The counterfactual for a part that can be repaired differs from the counterfactual for a part that must be replaced. The project preserves that distinction when proposing a pilot.

## Deployment and quality checks

The browser reads local ES modules, static HTML/CSS, local fonts and an attributed fleet extract from a public GitHub Pages repository. Every route works under its project subpath. Numerical tests cover route reversal, source precision, process-stage reconciliation, model scope and input constraints. Browser checks cover source navigation, controls and missing data, downloadable material, monthly review, mobile layout and locally supplied observations. Published reports remain on the original hosts.

## Pilot handover

Agree a scoped part family, document the technical approval path and record all eligible opportunities at one site. Test supply and demand using dated repair requests, variant-level donor stock, appointments and final fitting outcomes. Review the reason for every missed fit, including no offer, timing, customer choice, technical hold and changed approval. Interview the relevant teams to validate the recorded reasons. Include resource flows, rework, customer wait, costs and supplier-supported carbon boundaries in the evaluation. See the [duty map and primary research](research.md).
