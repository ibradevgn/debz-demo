export const states = {
  confirmed: "À accepter",
  purchasing: "Achats",
  preparing: "Prête au départ",
  in_delivery: "En route",
  incident: "En pause",
  delivered: "Livrée",
  completed: "Terminée",
  cancelled: "Annulée",
  awaiting_payment: "Paiement en attente",
};
export const next = {
  confirmed: ["accepter", "Accepter la mission", "purchasing"],
  purchasing: ["achats", "Valider les achats", "preparing"],
  preparing: ["partir", "Démarrer la livraison", "in_delivery"],
  in_delivery: ["livrer", "Confirmer la remise", "delivered"],
  incident: ["reprendre", "Reprendre la mission"],
};
export const sum = (products, cart) =>
  products.reduce((s, p) => s + p.amount_cents * (cart[p.id] || 0), 0);
export function change(cart, id, delta) {
  const n = (cart[id] || 0) + delta;
  if (n > 20) throw Error("Maximum de 20 unités par article.");
  if (n > 0) cart[id] = n;
  else delete cart[id];
}
export function demoAdvance(m, action, data) {
  if (
    action === "incident" &&
    ["purchasing", "preparing", "in_delivery"].includes(m.etat)
  ) {
    m.before = m.etat;
    m.etat = "incident";
    return;
  }
  const step = next[m.etat];
  if (!step || step[0] !== action) throw Error("Étape indisponible.");
  if (action === "livrer" && data.code !== "123456")
    throw Error("Code incorrect. Vérifiez avec le destinataire.");
  m.etat = step[2] || m.before;
  if (m.etat === "delivered") m.proche = null;
}
