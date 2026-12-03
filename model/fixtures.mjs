// Fictional inputs. The part reference identifies a material and comparison specification,
// not an OEM catalogue entry. Prices exclude labour for fitting, assumed common to both routes.
export const specifications = {
  'Front wing': { massKg: 5.8, newPrice: 222, productionKg: 38, prepKg: 7, newKm: 560, newPackingKg: 1.8, reusePackingKg: 0.75, prepWasteKg: 0.16 },
  'Door glass': { massKg: 4.2, newPrice: 164, productionKg: 16, prepKg: 3.8, newKm: 610, newPackingKg: 1.45, reusePackingKg: 1.1, prepWasteKg: 0.07 },
  'Door moulding': { massKg: 0.8, newPrice: 84, productionKg: 4.8, prepKg: 2.05, newKm: 420, newPackingKg: 0.32, reusePackingKg: 0.27, prepWasteKg: 0.08 },
  'Tailgate trim': { massKg: 1.9, newPrice: 119, productionKg: 10.8, prepKg: 3.5, newKm: 520, newPackingKg: 0.61, reusePackingKg: 0.39, prepWasteKg: 0.08 },
};
export const categories = [...Object.keys(specifications), 'Airbag'];
export const regions = ['West Midlands', 'East Midlands', 'North West'];
const [wing, glass, moulding, trim, airbag] = categories;
const [west, east, north] = regions;

// Each request is for one interchangeable component of one exact synthetic SKU.
const requests = [
  [1041, wing, 'Kestrel / left', west, 4, 'The estimator needs a left front wing. Compare two documented offers with a cheaper unit missing its donor record.'],
  [1042, glass, 'Merlin / right', east, 3, 'A right-hand pane is required. The unetched variant cannot substitute for the etched specification.'],
  [1043, moulding, 'Kestrel / rear left', west, 5, 'A low-mass trim makes the choice sensitive to cleaning and packing burdens.'],
  [1044, trim, 'Heron / upper', north, 3, 'One matching unit is listed, but its condition inspection remains open.'],
  [1045, glass, 'Heron / fixed', north, 4, 'The centre needs a fixed pane. The inventory has no matching unit on hand.'],
  [1046, airbag, 'Merlin / driver', west, 2, 'A restraint system falls outside the demonstration parts policy.'],
  [1047, wing, 'Kestrel / left', east, 5, 'This order can draw on the same left-wing stock as another site. Each donor unit can fulfil one order.'],
  [1048, moulding, 'Heron / rear right', east, 5, 'A documented moulding is available for a planned return-to-customer date.'],
  [1049, trim, 'Merlin / lower', west, 3, 'A verified lower trim is offered by a regional dismantler.'],
  [1050, glass, 'Merlin / right', north, 4, 'A second centre needs the same etched glass. The shared unit may already be allocated.'],
  [1051, wing, 'Heron / right', north, 7, 'A qualified right wing is available on a slower delivery service.'],
  [1052, moulding, 'Merlin / front left', east, 6, 'The matching part has a recorded inspection failure.'],
];
export const cases = requests.map(([number, part, variant, region, deadlineDays, description]) => ({
  id: 'C-' + number, title: part + ' · ' + variant, part, variant, region, deadlineDays, description,
  sku: part + '/' + variant,
}));

const suppliers = ['Foundry Salvage', 'Brook Vale Dismantlers', 'Pennine Parts'];
const delivery = {
  [west]: [[35, 1], [84, 2], [149, 3]],
  [east]: [[78, 2], [26, 1], [128, 3]],
  [north]: [[137, 3], [122, 3], [32, 1]],
};
// [id, family, variant, supplier, quote, grade, prep load, local flags]
const stock = [
  [711, wing, 'Kestrel / left', 0, 94, 'A', 0.85],
  [712, wing, 'Kestrel / left', 1, 105, 'B', 1.5],
  [713, wing, 'Kestrel / left', 2, 68, 'A', 1.15, { traceRef: null }],
  [714, glass, 'Merlin / right', 1, 79, 'A', 0.8],
  [715, glass, 'Merlin / right, unetched', 1, 68, 'A', 0.9],
  [716, moulding, 'Kestrel / rear left', 0, 46, 'A', 1.1],
  [717, trim, 'Heron / upper', 2, 61, 'B', 1.6, { inspection: 'unverified' }],
  [718, glass, 'Heron / fixed', 2, 67, 'A', 1, { inStock: false }],
  [719, moulding, 'Heron / rear right', 1, 39, 'A', 0.9],
  [720, trim, 'Merlin / lower', 0, 58, 'A', 1],
  [721, wing, 'Heron / right', 2, 86, 'B', 1.4, { additionalDays: 5 }],
  [722, moulding, 'Merlin / front left', 1, 37, 'U', 1.2, { inspection: 'failed' }],
];
export const offers = stock.map(([number, part, variant, supplierIndex, quote, grade, prepLoad, flags]) => ({
  id: 'U-' + number, donorId: 'D-' + (number + 2300), part, variant, sku: part + '/' + variant,
  supplier: suppliers[supplierIndex], supplierIndex, quote, grade, prepLoad, traceRef: 'TR-' + number,
  inspection: 'verified', inStock: true, additionalDays: 0, ...flags,
}));
export function routeTo(offer, region) {
  const [km, days] = delivery[region][offer.supplierIndex];
  return { km, days: days + offer.additionalDays };
}
