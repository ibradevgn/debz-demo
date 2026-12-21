import { catalog } from "./catalog.js";
export const fresh = () => ({
  profile: "",
  people: [],
  fav: [],
  orders: [],
  alerts: [],
  notify: true,
  cart: {},
  iso: "USD",
  lang: "fr",
});
export function demoProducts(iso) {
  return catalog.map((p) => ({
    ...p,
    amount_cents: p[iso.toLowerCase()] * 100,
  }));
}
export function restore(items, products) {
  const cart = {};
  for (const [id, item] of Object.entries(items)) {
    const n = item.quantity ?? item;
    if (
      !products.some((p) => p.id === id) ||
      !Number.isInteger(n) ||
      n < 1 ||
      n > 20
    )
      return null;
    cart[id] = n;
  }
  return cart;
}
export const steps = [
  "awaiting_payment",
  "confirmed",
  "purchasing",
  "preparing",
  "in_delivery",
  "delivered",
];
export function advance(order) {
  const i = steps.indexOf(order.status);
  if (i < 0 || i >= steps.length - 1) throw Error("Invalid step");
  order.status = steps[i + 1];
  if (i === 0) order.paiement = "paid";
  if (order.status === "delivered") order.remise = new Date().toISOString();
}
export function cancel(order) {
  if (!steps.slice(0, 2).includes(order.status)) throw Error("Invalid step");
  if (order.paiement === "paid")
    order.remboursements = [
      { montant: order.total_cents, devise: order.currency, etat: "succeeded" },
    ];
  order.status = "cancelled";
}
// The API owns status and totals. Only retain local details for the same session and order.
export function mergeOrders(previous, latest) {
  return latest.map((order) => {
    const cached = previous.find((p) => p.number === order.number);
    return cached
      ? { items: cached.items, person: cached.person, ...order }
      : order;
  });
}

export function availableDays(values, today = new Date().toISOString().slice(0,10)) {
  if (!Array.isArray(values)) return [];
  return [...new Set(values.filter(d=>typeof d==="string" && /^\d{4}-\d\d-\d\d$/.test(d)
    && d>=today && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().startsWith(d)))].sort();
}
