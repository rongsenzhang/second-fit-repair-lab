# Technical route for release 1.0

**Review question.** For one requested replacement, is there a documented reclaimed component that can arrive in time, what would change if it displaced a new order, and what should the repair team investigate before repeating the decision across its network?

## Design decisions

1. **Establish the host’s operating context.** Read the vacancy, university grant record, named researchers’ university profiles, Solus’s repair process and digital-platform description, Aviva and Direct Line publications, and UK competitors’ own programmes. The [evidence register](research.md) records the sources and directions they informed. Published project roles and personal preferences require different evidence. This project uses documented roles and professional work.
2. **Represent two scales of work.** Use a small queue a recruiter can audit row by row and a separate historical event stream large enough for model fitting. Give each donor unit and repair a stable ID. Version the fixtures, generated data, assumptions and release together.
3. **Separate qualification from preference.** Apply deterministic evidence and availability checks before pricing or adoption analysis. Record the reason for a withholding decision. Keep the commercial, carbon and material effects separate so that trade-offs remain visible.
4. **Model the comparison at the point of purchase.** The unit of analysis is one equivalent part delivered, assuming one-for-one displacement and equal service life. Track kg CO₂e, pounds, retained part mass and process waste. Use the published road-freight factor and label the fictional inventory assumptions. Show where a plausible direction of change could reverse the result.
5. **Evaluate both modelling tasks.** Use pre-decision variables, train on earlier weeks and preserve a later time block. Report the error of each model and a simple comparator. Make assumptions, data definitions and weaknesses accessible from the interface.
6. **Give the output to a working team.** A reviewer can try the constraints, compare a decision with the baseline, nominate an action owner, practise a case and export the evidence for a monthly meeting. The [duty map](research.md#role-coverage-and-the-work-a-real-pilot-would-require) identifies which responsibilities need a real company pilot, including stakeholder workshops and adoption monitoring.

## Architecture and data flow

```mermaid
flowchart LR
    A[Repair queue and donor units] --> B[Qualification checks]
    B --> C[Single-case comparison]
    B --> D[Deadline-ordered allocation]
    I[Stage inventory and scenario controls] --> C
    I --> D
    H[Seeded historical repair requests] --> L[Fit and test two models by week]
    L --> C
    L --> P[Portfolio review]
    D --> P
    C --> W[Workshop and downloadable review]
    P --> W
```

| Layer | Implementation | What a reviewer can reproduce |
| --- | --- | --- |
| Synthetic data | [Fixtures](../model/fixtures.mjs), seeded [history](../model/learning.mjs) and [CSV export](../scripts/export-data.mjs) | Regenerate every observation and the default queue. Retain missing outcomes for ineligible offers. |
| Decisions | [Browser and Node ES module](../model/index.mjs) | Inspect eligibility and signed stage differences. Compare alternative units, deadlines and assumptions. Explain why isolated and allocated answers can differ. |
| Prediction | Ridge regression for weekly demand and regularised logistic regression for qualified-offer uptake | Refit on weeks 1–52, verify forecasts and probability scores on weeks 53–72. Demand covers all request families. The models do not decide whether a part is safe. |
| Research and interfaces | Three static pages, shared CSS, responsive native forms, local fonts and an illustration | Enter a case directly from a URL, inspect a family portfolio, review sources and practise a decision on desktop or mobile. |
| Handover | Browser-local actions, scenario URLs, generated Markdown and two audit CSVs | Share the same case and assumptions. Export the meeting record to carry local actions between devices. |
| Delivery | Public GitHub repository, GitHub Pages, pinned version tag, model and browser regression tests | Inspect the source behind the release and rerun checks without an API account. |

## Acceptance checks

- A cheap unit with insufficient trace or inspection evidence remains withheld. A failed inspection or excluded family cannot accrue a modelled benefit.
- Two repairs cannot both consume one physical unit. Reference and altered scenario results can be reconciled to individual rows.
- Every stage uses explicit units. Cost, carbon and waste changes retain their sign. The door-moulding stress case reverses the carbon conclusion while retaining a cost advantage.
- Model errors can be recalculated against their baselines. Cases outside the synthetic training range do not receive an uptake score.
- A reviewer can change cases or assumptions, inspect the forecast, save and reopen an action, download a review with usable links and recover the baseline. The pages fit narrow phone widths with tables scrolling within their own containers.
- Anonymous visitors can load the public URL, local fonts, ES modules, illustration and datasets without signing in or supplying an API key.

## Operational handover

A first partner workshop would agree the event definitions, component compatibility rules, referral thresholds and ownership of technical release. A pilot would need historic demand and salvage data with dated stock snapshots, matched offer, decline and fit outcomes; supplier activity quantities; transport and return routes; primary price, wait-time and service-life evidence; and customer-choice handling. Compare observed delivery, uptake, rework and commercial results with a baseline before claiming realised change. Each operating team would need a training session and a named owner for updating rules and data. See the [pilot evidence requirements for each advertised duty](research.md#role-coverage-and-the-work-a-real-pilot-would-require).
