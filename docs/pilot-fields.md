# Recording a repair opportunity

[Download the header-only template](../data/pilot-observation-template.csv) and [open the local intake](https://rongsenzhang.github.io/second-fit-repair-lab/pilot.html). Keep one row for each request for a component family at one site. Include requests for which no usable unit was found. Choose an operational scope, such as one site and a stable set of part families, and capture all requests within it. Use the same opportunity ID throughout; replace the row when the outcome is known. A multi-family job can generate distinct opportunity IDs. Count the available stock observed for this exact request at the sourcing check.

The intake runs in the open browser tab. It stores no records in a database or browser storage and makes no upload request. Clearing the page releases its records. Use authorised de-identified data only, with opaque site and opportunity codes. Leave customer names, VINs, registrations, claim references, addresses and free-text case notes out of the file. De-identification and source accuracy need to be checked by the person preparing the extract.

## Fields

UTF-8 CSV with one header row. The exact columns below are required; their order can change. Missing optional observations use an empty cell. Numbers have no grouping separators or currency symbols. Dates use YYYY-MM-DD. Booleans accept yes/no, regardless of case. The file limit is 5 MB and 10,000 data rows per local session.

| Column | Meaning |
|---|---|
| request_id | Required unique opaque opportunity ID. Use up to 60 letters, digits, underscores, dots and hyphens, starting with a letter or digit. |
| opened_on | Required date this part request first arose. Future dates and impossible calendar dates are rejected. |
| site_code | Required opaque identifier for the repair site, using the same syntax as request_id. |
| part_family | Required stable component-family label, up to 80 characters. Use a consistent spelling. |
| requested_qty | Required positive whole number of units required for this opportunity. |
| stock_units_seen | Whole number of exact-variant stock units observed at that sourcing check. Zero means checked and none seen. Empty means unknown. Repeated snapshots can include the same physical unit. |
| qualified | Whether the opportunity was eligible for a reclaimed-part offer under the partner’s documented checks. Empty means undetermined. Have the partner document its approval standard and record ID mappings in its own system. |
| offer_made | Whether a formal qualified reclaimed offer for this opportunity was made. Mark no only when that outcome is known. Leave blank for missing information. A yes needs qualified=yes. |
| offered_on | Date of the recorded qualified offer. Required exactly when offer_made=yes. It must be on or after opened_on. |
| fitted_qty | Whole number of offered reclaimed units actually fitted when the offer outcome was final. Explicit zero records a known outcome with no units fitted. Leave open outcomes blank. Maximum is requested_qty. |
| outcome_on | Date the final fitting outcome became known. Requires the fitted quantity, including zero, and cannot precede offered_on. |
| lead_days | Promised delivery time, in non-negative whole calendar days, known when the offer was made. Use the initial promise for model input. |
| new_quote_gbp | Positive contemporaneous delivered quote, in GBP, for the new alternative for the same requested units. Use consistent inclusion of VAT and comparable scope. |
| reuse_quote_gbp | Comparable delivered reclaimed quote in GBP at time of offer, zero or greater. Quote values can have up to two decimal places. |
| barrier_code | Optional primary recorded obstacle from the categories availability, fitment, condition, traceability, lead_time, price, permission, other. A blank means no coded observation. |

Non-date numerical fields are capped at 1 billion. All supplied records must pass ID uniqueness, schema, quantity, date and field-consistency checks before any aggregate is shown. Row order in an export can vary. Chronological operations use the dates. The intake does not verify equivalence, stock ownership, engineering suitability, declared stage completeness or customer consent. Resolve these against the partner’s source system.

## Counts for a monthly review

- Requests and requested units have different denominators. A two-unit request is one opportunity.
- Positive stock is the number of requests with stock_units_seen greater than zero divided by the number with known stock observations. This is availability at request level. Unique inventory across a depot would require donor-unit IDs and inventory events.
- Qualification is the number with qualified=yes divided by the number with a recorded yes or no. Qualification applies the partner’s own documented criteria.
- Offer rate is the number with a qualified offer divided by qualified requests with known offer status. The page reports the number of qualified requests with missing offer status separately.
- Fitting rate uses the number of resolved offers with at least one unit fitted divided by all offers with a known final outcome. A partially fitted multi-unit request counts once here. Total fitted units is a separate measure.
- Outcome coverage is resolved offers divided by all qualified offers, including those awaiting an outcome. Inspect coverage alongside fitting rate; pending or missing outcomes can differ from resolved ones.
- Component-family counts and recorded barrier codes support workshop follow-up. A coded obstacle indicates an observation; its prevalence alone cannot establish a cause.
- Commercial comparison uses formal qualified offers with both contemporaneous delivered GBP quotes, including open or declined offers. The importer relies on the data owner to establish the same quantity, delivery scope and VAT treatment. Both amounts cover the entire request, so each enters its family total once regardless of quantity fitted. The signed gap is the total new quote less the total reclaimed quote. A positive value indicates the new route was quoted higher. A negative value indicates the reclaimed route was quoted higher. Families are ranked by paired-offer count. Missing one or both quotes excludes the whole pair from both sums and is counted once. A family with no paired offers has no quoted total. These amounts describe the recorded offers only. Invoices, actual fits and like-for-like costs would be necessary to assess realised expenditure or savings.

The schema targets a minimal sourcing-to-fit review. To verify an environmental or financial benefit for a real job, the partner would also need equivalent alternatives, baseline scope, actual invoices, packed weights, route and mode, treatment of returns, service life, energy and relevant processing data. Stage records by themselves do not measure carbon savings.

## Model checks

The following thresholds are analytic choices made for the demo. Operational teams and university researchers would agree sample-size, validation and governance requirements before a pilot.

**Weekly requested units.** The person supplying the file must confirm continuous coverage for an explicit historical period and all represented sites/families, including intervals with no requests. The end date must precede today. The app keeps only complete Monday–Sunday weeks. With at least 16 complete weeks and a recorded request in them, it assigns zero to covered weeks with no rows and sums requested_qty by opened_on. For each week in the final quarter, it compares the mean of the four earlier observed weeks with the last observed week as a simple baseline. It reports both mean absolute errors in units/week and a one-week-ahead estimate. Missing requests within an asserted complete period bias the result. Unstable site or family coverage, annual seasonality and major changes in the claims mix need separate modelling.

**Qualified-offer uptake.** The target is any fitted reclaimed unit among qualified offers. Only features known at offer time are used: promised lead days and delivered discount, calculated as (new quote − reuse quote) / new quote. The training boundary is the calendar date at position floor(0.75 × number of distinct offer dates), counting from zero. All offers on the boundary date enter the later period. Earlier outcomes must have become known strictly before the boundary; unresolved or incomplete early examples are excluded and counted. Every later offer must have both features and a final outcome. This rule prevents a score that silently drops incomplete later cases.

The fit requires at least 12 distinct offer dates, 30 eligible training examples and 12 eligible later observations, at least two fitted and two unfitted offers in each group, and variation in at least one training feature. For each feature the app subtracts its training mean and divides by its training standard deviation. Constant training features contribute zero. It then fits a logistic regression by 200 full-batch gradient descent iterations at step size 0.35. The L2 penalty of 0.03 applies to slopes. Brier score is the average squared difference between predicted probability and observed binary outcome. The baseline always predicts the training fit rate. Lower is better for both Brier scores. The UI also shows coefficient directions on the standardised scale, held-out sample size and omitted early records.

These are within-file evaluations. They can reveal when a baseline performs better. A causal change in uptake, generalisation to another repair network, and safe use on individual cases require further evidence. Where the recorded data do not support an estimate, the page shows the missing condition.

## Reproduce locally

Run `node --test tests/pilot.test.mjs` from the repository root. Artificial edge-case inputs inside the test suite exercise parsing, rates, chronology, holdout completeness, zero weeks and failure paths. The website and downloadable template contain zero prefilled pilot observations. [Analysis implementation](../model/pilot.mjs)
