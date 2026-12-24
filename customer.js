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
export function demoProducts(iso, today = new Date().toISOString().slice(0, 10)) {
  const k = iso.toLowerCase();
  // Prix des produits du pack achetés un par un.
  const separe = (p) => (p.contenu || []).reduce((n, id) => n + (catalog.find((x) => x.id === id)?.[k] || 0), 0);
  return catalog.map((p) => {
    const promo = p.promo && today <= p.promo.fin && p.promo[k] < p[k];
    const avant = promo ? p[k] : separe(p) > p[k] ? separe(p) : 0;
    return {
      ...p,
      amount_cents: (promo ? p.promo[k] : p[k]) * 100,
      avant_cents: avant * 100,
      avant_type: promo ? "promo" : avant ? "pack" : "",
      promo_fin: promo ? p.promo.fin : "",
    };
  });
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
// Barre du suivi : rang de l'étape (sur 6) et l'étape suivante. Rien avant le paiement ni après la livraison.
export function avancement(status) {
  const i = steps.indexOf(status);
  if (i < 1 || i >= steps.length - 1) return null;
  return { rang: i + 1, total: steps.length, suivante: steps[i + 1] };
}
export function advance(order) {
  const i = steps.indexOf(order.status);
  if (i < 0 || i >= steps.length - 1) throw Error("Invalid step");
  order.status = steps[i + 1];
  if (i === 0 && order.paiement !== "a_la_livraison") order.paiement = "paid";
  if (order.status === "delivered") {
    order.remise = new Date().toISOString();
    // Paiement Orange Money à la remise : encaissé avant que le livreur laisse les sacs.
    if (order.paiement === "a_la_livraison") order.paiement = "paid";
  }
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
