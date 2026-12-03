import { cases, offers, analytics } from "./model/index.mjs";

const counts = {
  cases: cases.length,
  offers: offers.length,
  history: analytics.historyCount,
};
for (const [name, count] of Object.entries(counts)) {
  document.getElementById("count-" + name).textContent =
    count.toLocaleString("en-GB");
}
