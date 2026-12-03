import { comparePublished } from "./model/published.mjs";

const rows = [...document.querySelectorAll("#poster-routes > div")];
const routes = ["new-eu", "reuse", "repair"];
const totals = routes.map(
  (route) => comparePublished("front-door", "main", route, route).baselineKg,
);
const maximum = Math.max(...totals);
rows.forEach((row, index) => {
  row.querySelector("dd").textContent = totals[index].toFixed(1);
  row.style.setProperty("--route-share", (100 * totals[index]) / maximum + "%");
});
