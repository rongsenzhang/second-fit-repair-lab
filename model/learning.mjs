// Two small models train in the browser from regenerated fictional observations.
// The same module runs in Node without training services or external libraries.
import { categories, regions } from './fixtures.mjs';

const seed = 10410;
const totalWeeks = 72;
const splitWeek = 52;

function randomSource(initial) {
  let state = initial >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
const sum = values => values.reduce((total, value) => total + value, 0);
const mean = values => sum(values) / values.length;
const inner = (left, right) => sum(left.map((value, i) => value * right[i]));
const sigmoid = value => 1 / (1 + Math.exp(-value));
const seasonal = week => 2 * Math.PI * week / 13;

function historyForTraining() {
  const random = randomSource(seed);
  const rows = [];
  for (let week = 1; week <= totalWeeks; week++) {
    const wave = 10 * Math.sin(seasonal(week)) + 3 * Math.cos(seasonal(week));
    const intake = Math.round(31 + week * 0.12 + wave + (random() - 0.5) * 8);
    for (let order = 1; order <= intake; order++) {
      const part = categories[Math.floor(random() * categories.length)];
      const region = regions[Math.floor(random() * regions.length)];
      const gradeA = random() < 0.64;
      const discount = -0.08 + random() * 0.67;
      const margin = Math.floor(random() * 8) - 2;
      const eligible = part !== 'Airbag' && margin >= 0 && random() < 0.84;
      // Latent variation and a Bernoulli draw leave overlapping choices among similar offers.
      const latent = (random() - 0.5) * 1.15;
      const probability = sigmoid(-1.7 + 0.27 * margin + 4.6 * discount + 0.6 * Number(gradeA) + latent);
      const acceptanceDraw = random();
      rows.push({
        id: 'H-' + week + '-' + order, week, part, region, margin, discount, gradeA, eligible,
        accepted: eligible ? Number(acceptanceDraw < probability) : null,
      });
    }
  }
  return rows;
}
export const history = historyForTraining();

function adoptionFeatures(margin, discount, gradeA) {
  return [1, margin / 3, discount * 3, Number(gradeA)];
}
const featureRows = history.filter(row => row.eligible).map(row => ({
  week: row.week, x: adoptionFeatures(row.margin, row.discount, row.gradeA), y: row.accepted,
}));
const train = featureRows.filter(row => row.week <= splitWeek);
const test = featureRows.filter(row => row.week > splitWeek);
function trainLogistic(rows) {
  const weights = [0, 0, 0, 0];
  // Full-batch gradient descent with a small ridge penalty, excluding the intercept.
  for (let step = 0; step < 420; step++) {
    const gradient = [0, 0, 0, 0];
    for (const { x, y } of rows) {
      const error = sigmoid(inner(x, weights)) - y;
      for (let j = 0; j < weights.length; j++) gradient[j] += x[j] * error;
    }
    for (let j = 0; j < weights.length; j++) {
      const penalty = j ? 0.004 * weights[j] : 0;
      weights[j] -= 0.5 * (gradient[j] / rows.length + penalty);
    }
  }
  return weights;
}
const weights = trainLogistic(train);
const trainingOffers = history.filter(event => event.week <= splitWeek && event.eligible);
const priceRange = [Math.min(...trainingOffers.map(row => row.discount)), Math.max(...trainingOffers.map(row => row.discount))];
const marginRange = [Math.min(...trainingOffers.map(row => row.margin)), Math.max(...trainingOffers.map(row => row.margin))];
export function withinTrainingRange(margin, discount) {
  return margin >= marginRange[0] && margin <= marginRange[1] && discount >= priceRange[0] && discount <= priceRange[1];
}
const trainRate = mean(train.map(row => row.y));
export function predictAdoption(margin, discount, gradeA) {
  return sigmoid(inner(adoptionFeatures(margin, discount, gradeA), weights));
}
const brier = probability => mean(test.map(row => (probability(row) - row.y) ** 2));

// Fit a linear model with auditably small normal equations and partial pivoting.
function solve(system, targets) {
  const n = targets.length;
  const a = system.map((row, i) => [...row, targets[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    }
    if (Math.abs(a[pivot][col]) < 1e-12) throw new Error('Singular demand model.');
    [a[col], a[pivot]] = [a[pivot], a[col]];
    const diagonal = a[col][col];
    for (let j = col; j <= n; j++) a[col][j] /= diagonal;
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const scale = a[row][col];
      for (let j = col; j <= n; j++) a[row][j] -= scale * a[col][j];
    }
  }
  return a.map(row => row[n]);
}
const weekly = Array(totalWeeks).fill(0);
for (const event of history) weekly[event.week - 1]++;
function demandFeatures(week, previous) {
  return [1, week / splitWeek, Math.sin(seasonal(week)), Math.cos(seasonal(week)), previous / 40];
}
function fitDemand(counts) {
  const columns = 5;
  const gram = Array.from({ length: columns }, () => Array(columns).fill(0));
  const rhs = Array(columns).fill(0);
  // Week 1 provides the starting lag. These rows never reference future volumes.
  for (let i = 1; i < counts.length; i++) {
    const x = demandFeatures(i + 1, counts[i - 1]);
    for (let j = 0; j < columns; j++) {
      rhs[j] += x[j] * counts[i];
      for (let k = 0; k < columns; k++) gram[j][k] += x[j] * x[k];
    }
  }
  for (let i = 1; i < columns; i++) gram[i][i] += 0.08;
  return solve(gram, rhs);
}
const coefficients = fitDemand(weekly.slice(0, splitWeek));
const forecastWeek = (week, previous) => Math.max(0, inner(coefficients, demandFeatures(week, previous)));
const series = weekly.slice(splitWeek).map((actual, i) => {
  const week = splitWeek + i + 1;
  const baseline = weekly[week - 2];
  return { week, actual, baseline, predicted: forecastWeek(week, baseline) };
});
export const analytics = {
  seed, historyCount: history.length, eligibleHistoryCount: featureRows.length,
  propensity: {
    name: 'Eligible-offer adoption · logistic regression', trainN: train.length, testN: test.length,
    features: ['Days inside the delivery window', 'Landed price discount against new', 'Recorded grade A'],
    coefficients: weights, trainEndWeek: splitWeek, trainRate, priceRange, marginRange,
    brier: brier(row => sigmoid(inner(row.x, weights))), baselineBrier: brier(() => trainRate),
  },
  demand: {
    name: 'Weekly repair demand · ridge regression', trainWeeks: splitWeek, fitRows: splitWeek - 1,
    testWeeks: series.length, coefficients, series,
    features: ['Week trend', '13-week calendar sine and cosine', 'Previous week’s observed demand'],
    mae: mean(series.map(row => Math.abs(row.predicted - row.actual))),
    baselineMae: mean(series.map(row => Math.abs(row.baseline - row.actual))),
    forecast: forecastWeek(totalWeeks + 1, weekly.at(-1)), forecastWeek: totalWeeks + 1,
  },
};

// Descriptive training-workshop view. These strata describe the held-out fictional
// sample and are never fed back into fitting or allocation.
const eligibleHoldout = history.filter(row => row.eligible && row.week > splitWeek);
analytics.behaviour = [
  { label: '0–1 days of delivery headroom', includes: row => row.margin <= 1 },
  { label: '2+ days of delivery headroom', includes: row => row.margin >= 2 },
].map(({ label, includes }) => {
  const rows = eligibleHoldout.filter(includes);
  const declined = rows.filter(row => row.accepted === 0).length;
  return { label, offers: rows.length, declined, declineRate: declined / rows.length };
});
