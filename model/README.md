# Reproduce the decision and modelling results

The workbench runs locally in a browser after the page loads. It combines a procurement queue of 12 fictional repair requests and 12 donor-unit records with a separate, reproducible history of 2,593 fictional requests. The history trains and evaluates two statistical models. Names, vehicles, volumes, prices, stages and outcomes are examples created for the application. DESNZ supplies the road freight emission factor.

## Run the same calculation

From the repository root, use Node 20 or newer. No packages or API keys are needed.

```sh
node --test tests/model.test.mjs
node --input-type=module -e "import {portfolio} from './model/index.mjs'; console.table(portfolio().parts)"
node --input-type=module -e "import {assessCase} from './model/index.mjs'; console.log(assessCase('C-1043',{prepMultiplier:3,manufacturingMultiplier:0.5}).impact)"
node --input-type=module -e "import {analytics} from './model/index.mjs'; console.log(JSON.stringify(analytics,null,2))"
```

- [fixtures.mjs](./fixtures.mjs) contains every queue entry, material assumption, quote, condition and route time.
- [index.mjs](./index.mjs) contains the gates, allocation policy, signed route comparisons and portfolio aggregation.
- [learning.mjs](./learning.mjs) contains the seeded history, both fitting procedures, model coefficients and evaluation scores. Import `history` from index.mjs to inspect or export every generated row.

## How the case and portfolio work

Each request needs one component. A part family and exact fictional variant form a SKU. An offer links one physical unit to one donor, supplier, trace record, condition grade, inspection result, price and regional delivery route. The reference classes are front wings, door glass, door mouldings and tailgate trim. An airbag request demonstrates a policy exclusion. The family allowlist and fictional evidence fields make the eligibility logic inspectable. Fitment, OEM method checks and human sign-off for real vehicles require engineering evidence specific to each repair.

1. Check family, exact variant and available stock. A wrong variant or a failed inspection is excluded. A missing donor record, outstanding inspection or unsuitable documented grade requires review.
2. Check the delivery estimate against the smaller of the case deadline and the policy window. Offers arriving after that window go to review.
3. Among eligible offers, choose the lowest landed price, breaking ties by delivery time and unit ID. The user can inspect the reasoning for every other offer, including cheaper offers with missing evidence.
4. In the portfolio, allocate one unit per eligible request, ordered by earliest repair deadline with case ID as the tie-break. A consumed donor cannot be used again. A single-case what-if starts from a fresh copy of stock. C-1050 therefore has a possible match when explored on its own and no stock after allocation in the queue.
5. Report the total effect for allocated units. All remaining repairs have zero incremental effect against the reference route, with a reason for each. Category availability counts physical stock even where fitment or evidence prevents its use. An eligible unit can have a negative carbon, cost or waste difference. The data do not establish actual purchases or savings.

Gate fields reflect the VRA emphasis on identification, grading and traceability and the IMI occupational standard's attention to condition, manufacturer guidance and customer requirements. Grades A and B are the exercise's acceptance threshold. The VRA grades depend on component category and certification applies to a recycler's audited operations. [VRA reclaimed parts standard, sections 7 and 9](https://www.vracertification.org.uk/wp-content/uploads/2021/07/UK_Standard_for_Reclaimed_Parts_from_ELVs_2020_v1.2-FINAL-1.pdf) · [IMI grading competence](https://www.ukstandards.org.uk/en/nos-finder/IMIVRC05/grade-reclaimed-vehicle-parts)

## Screening inventory and commercial calculation

The functional unit is **one equivalent component delivered to the repair centre for a specified repair**, assuming equivalent fit, performance and service life. A cut-off allocation assigns the donor's first life to its first user. The new part carries manufacturing, packaging and outbound freight. The reclaimed part carries recovery and preparation, packaging and outbound freight. Packing materials travel with the part. The opportunity is conditional on a single reclaimed part displacing a single new order.

For the new route, the screening total in kg CO₂e is the assumed manufacturing footprint times its sensitivity multiplier, plus packing production and freight. For the reclaimed route, it is the category's recovery/preparation footprint times the unit's preparation load and the scenario multiplier, plus packing production and freight. Each stage is displayed separately. A positive difference means the new route has a larger footprint.

| Input or outcome | Unit and treatment |
|---|---|
| Manufacturing and preparation | Illustrative kg CO₂e per piece, exposed per part family in fixtures.mjs. The preparation load represents grading, recovery, cleaning or remedial work. |
| Packaging | Illustrative 1.15 kg CO₂e per kg of disposable packing material. The same packing-production factor applies to both routes. |
| Freight | (part mass + packing mass) / 1,000 × route km × 0.24279 kg CO₂e per tonne-km. Both routes assume shared average-laden non-refrigerated diesel rigid HGV freight. DESNZ 2026 records 27_304_3124_14_1 (0.19947 operational) and 28_907_3124_14_1 (0.04332 well-to-tank) supply the factor. |
| Landed cost | Quoted price + allocated delivery (£6 + £0.035/km). The reclaimed route adds £6 × preparation load × preparation multiplier. The new quote already includes manufacturing. |
| Modelled waste | New-route discarded packaging compared with reclaimed-route packaging plus preparation scrap. Waste may increase even where the carbon comparison favours reuse. |
| Material retained | Component mass returned to use. Measured virgin material displacement, vehicle disposal and eventual landfill require different data. |
| Controls | Extra reclaimed-route km (0–2,000), preparation multiplier (0.25–8), maximum delivery window (0–30 days), new manufacturing multiplier (0.25–2). Distance affects the apportioned freight and cost. The delivery-window control independently represents promised lead time. |

Fitting labour, common use and end-of-life, return journeys outside the allocated freight factor, variable returns/rework, packaging end-of-life GHG, facility overhead and differences in durability fall outside this screening boundary. The model excludes credits for prior use or avoided disposal. All manufacturing and preparation intensities are assumed. An audited product comparison would require primary quantities, functional equivalence, service-life evidence, a justified comparison rule, measured logistics and an uncertainty assessment. The scenario controls explore sensitivity to selected inputs rather than a statistical confidence interval. [DESNZ 2026 factors, revised flat file](https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2026) · [GHG Protocol Product Standard](https://ghgprotocol.org/product-standard) · [VRA sector assessment and assumptions](https://www.vracertification.org.uk/wp-content/uploads/2024/08/VRA-CARBON-EMISSION-SAVINGS-REPORT-1-20-08-24-LOW-RES.pdf)

## Statistical models

Seed 10410 generates a 72-week stream for the five request families and three fictional regions. Weekly volumes have trend, a 13-week cycle and noise. The model receives that 13-week feature by design. Records include the part, region, days inside the proposed delivery window, landed-price discount, grade, eligibility and a sampled offer-acceptance outcome. The latter is defined only for qualified offers. This record stream and the 12-case workshop queue are separate populations with different purposes.

| Model | Training and validation | Result on this simulation |
|---|---|---|
| Weekly demand | Ridge regression on time trend, calendar sine/cosine and previous week's observed intake. Weeks 1–52 are the training period, giving 51 lagged training examples. One fixed set of coefficients issues a rolling one-week-ahead forecast for weeks 53–72. The baseline repeats the last observed week. | Mean absolute error 2.297 requests/week against 4.650 for the baseline. The next one-week forecast rounds to 28 requests across all families and regions. |
| Adoption propensity | L2-regularised logistic regression on lead-time headroom, landed-price discount and recorded grade A. It fits 910 qualified offers in weeks 1–52 and scores 413 qualified offers in weeks 53–72. The comparator is the training acceptance rate. | Brier score 0.203 against 0.248 for the constant comparator. Lower scores represent lower squared probability error. Case scoring is withheld outside the observed training range for continuous features. |

Held-out eligible offers with 0–1 days of headroom were declined 80 times in 135 observations. Offers with 2+ days were declined 103 times in 278 observations. This is an association generated by the simulation; it supplies a question for a repairer workshop without identifying a causal effect. The procurement rule uses fitment, checks, delivery and cost. It never allows the adoption score to override a failed check.

Both evaluation periods draw from the same authored generator. The tests demonstrate reproducibility, time ordering and baseline comparison. Pilot use would require linked real repair and inventory outcomes, dates and source coverage, documentation of why offers were declined, and independent validation across repair centres, part classes and time periods.

## Reference outputs and edge cases

The default queue allocates 6 of 12 requests, with 2 requiring review, 2 excluded and 2 unavailable. For allocated units the scenario differences total **91.78 kg CO₂e**, **£538.85** (unrounded model total £538.845), **19.30 kg of components retained**, and **2.10 kg less process/packing waste**. Currency totals sum raw estimates before display rounding.

- **C-1041** has two eligible wings and a cheaper offer that lacks donor trace evidence. Comparing U-711 and U-712 changes delivery, price, preparation and environmental impact.
- **C-1043** is a small moulding. Tripling preparation and halving the new-part manufacturing estimate reverses the carbon comparison. It also illustrates how extra packaging/preparation waste can coexist with a carbon advantage under the default settings.
- **C-1044** holds for inspection, **C-1045** has depleted exact-variant stock, and **C-1046** is excluded by the family rule.
- **C-1051** becomes feasible when the policy window reaches six days. **C-1052** has a failed unit inspection.
