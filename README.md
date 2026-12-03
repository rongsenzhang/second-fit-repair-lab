# Second Fit

[**Open the live decision lab**](https://rongsenzhang.github.io/second-fit-repair-lab/) · [Decision workspace](https://rongsenzhang.github.io/second-fit-repair-lab/workspace.html) · [Public research](https://rongsenzhang.github.io/second-fit-repair-lab/evidence.html)

Second Fit is Rongsen Zhang’s independent application demonstration for the University of Birmingham and Aviva Knowledge Transfer Partnership in automotive repair sustainability. A reviewer can inspect a fictional repair request, compare donor offers with a new component, test a carbon or delivery assumption and prepare a monthly review. The site works in a phone or desktop browser without signing in.

[![Second Fit desktop homepage with the case-entry controls and original door illustration](docs/preview-desktop.jpg)](https://rongsenzhang.github.io/second-fit-repair-lab/)

[Mobile preview](docs/preview-mobile.jpg)

## A three-minute walkthrough

1. **Start at the repair desk.** In [C-1041](https://rongsenzhang.github.io/second-fit-repair-lab/workspace.html?case=C-1041#cases), compare the two eligible front wings with the cheaper unit missing a trace record. Open the qualification checks and the cost breakdown. The cheapest quote alone cannot establish eligibility.
2. **Change one conclusion.** Open the [C-1043 reference](https://rongsenzhang.github.io/second-fit-repair-lab/workspace.html?case=C-1043#cases) and its [preparation stress case](https://rongsenzhang.github.io/second-fit-repair-lab/workspace.html?case=C-1043&prepMultiplier=3&manufacturingMultiplier=0.5#cases). The carbon difference changes from +2.71 to −4.20 kg CO₂e per part. The reclaimed option is still cheaper in the second comparison. Inspect the process stages to explain why.
3. **Step back to the portfolio.** [Compare the queue](https://rongsenzhang.github.io/second-fit-repair-lab/workspace.html#portfolio). A single donor unit can be allocated only once. See the part-family priorities, first blocking reasons, simulated uptake patterns, demand forecast and two held-out model comparisons.
4. **Take it into a meeting.** In the [workshop](https://rongsenzhang.github.io/second-fit-repair-lab/workspace.html?case=C-1044#workshop), choose an owner for the pending inspection, add an action and complete a training question. Download the Markdown review pack with the scenario, portfolio, selected case and actions. Actions stay in that browser.

## What is measured

The reference queue has 12 repair requests and 12 listed donor-unit records. Six unique units pass the allocation rules. If all six were fitted in this synthetic scenario, the totals against buying new would be 91.78 kg CO₂e less and £538.85 less, with 19.30 kg of component mass returned to use. Eligibility establishes feasibility within the exercise. A person can still choose the new route, particularly when the price or carbon comparison reverses.

The separate 72-week history trains a weekly demand forecast and an eligible-offer uptake model. The last 20 weeks are reserved for validation. These scores describe the generator and its assumptions. A commercial deployment would require operational data, engineering release criteria and validation with the partner’s staff. Second Fit has no connection to Aviva’s claims or inventory systems.

| Inspect | Contents |
| --- | --- |
| [Technical route](docs/technical-route.md) | Research decisions, data flow, methods, implementation and release criteria |
| [Research and duty map](docs/research.md) | Business journey, competitors, confirmed project roles and each workstream’s pilot requirements |
| [Model card](model/README.md) | Functional unit, emissions factor, fictional inputs, allocation rules, fitting procedures, chronological evaluation and edge cases |
| [Synthetic history (CSV)](data/synthetic-history.csv) | All 2,593 generated records, including events ineligible for an uptake label |
| [Reference queue (CSV)](data/reference-queue.csv) | One row per repair at the reference settings, with unit allocation, reasons and signed comparisons |
| [Release notes](docs/release-v1.0.md) | Features and validation scope for 1.0 |

## Run and verify

Serve this repository with any static HTTP server. The application needs no build, runtime dependency or external service.

```sh
python3 -m http.server 48214 --bind 127.0.0.1
```

Open `http://127.0.0.1:48214/`. Node 20 or later runs the numerical regression tests. Regenerate the downloadable data from the same functions used by the site.

```sh
node --test tests/model.test.mjs
node scripts/export-data.mjs
```

For the browser regression, keep the server running in one terminal and run the following in a second terminal.

```sh
npm ci
npx playwright install chromium
npm run test:browser
```

Use `BASE_URL` to run the same browser checks against a project subpath or the deployed GitHub Pages site. The repository’s verification workflow also checks that the CSV snapshots match the model.

## Credits

The door is an original AI-generated illustration for this project. DM Sans and Instrument Serif are self-hosted with their SIL Open Font Licences in [assets/fonts](assets/fonts/). The [evidence page](https://rongsenzhang.github.io/second-fit-repair-lab/evidence.html) credits the public materials underlying the design. The application, fictional inputs and interpretations are independent of the named companies and academics.
