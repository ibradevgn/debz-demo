import { weights } from "./weights.js";
export const reasons = [
  "Destinataire injoignable",
  "Produit indisponible",
  "Adresse introuvable",
  "Prix supérieur au budget",
  "Problème de transport",
  "Commande endommagée",
  "Autre difficulté",
];
export const closed = (m) =>
  ["completed", "delivered", "cancelled"].includes(m.etat);
export const phase = (m) =>
  !closed(m) && m.acceptee === false && m.etat !== "incident"
    ? "confirmed"
    : m.etat;
export const key = (m) => m.numero + ":" + m.revision;
export const today = () => new Date().toISOString().slice(0, 10);
export const gnf = (n) => Number(n).toLocaleString("fr-FR").replace(/\s/g," ") + " GNF";
export function amount(value) {
  const raw = String(value).replace(/\s/g, "");
  return /^\d{1,10}$/.test(raw) && Number(raw) > 0 ? Number(raw) : null;
}
export function weight(m) {
  const entries = Object.entries(m.articles || {});
  if (!entries.length || entries.some(([id]) => !weights[id])) return null;
  return entries.reduce((n, [id, q]) => n + weights[id] * q, 0);
}
export function rounds(list, day = today()) {
  const active = list.filter((m) => !closed(m));
  const driving = active.filter((m) => m.etat === "in_delivery");
  return {
    active,
    driving,
    day: active.filter(
      (m) => m.proche?.jour === day || m.etat === "in_delivery",
    ),
    fresh: active.filter((m) => phase(m) === "confirmed"),
    history: list
      .filter(closed)
      .sort((a, b) => (b.date || "").localeCompare(a.date || "")),
    budget: active.reduce(
      (n, m) => n + (m.montantPaye == null ? m.achatPrevu || 0 : 0),
      0,
    ),
    road: driving.length,
  };
}
export function safeMap(position) {
  try {
    const url = new URL(position);
    if (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      [
        "maps.google.com",
        "www.google.com",
        "maps.app.goo.gl",
        "maps.apple.com",
        "www.openstreetmap.org",
        "goo.gl",
      ].includes(url.hostname)
    )
      return url.href;
  } catch {}
  return null;
}
export function handoffMessage(result) {
  if (result === "delivered") return "";
  if (result === "incorrect")
    return "Code incorrect. Vérifiez les six chiffres avec le proche.";
  if (result === "locked") return "Trop d’essais. Réessayez dans 15 minutes.";
  return "Remise non confirmée. Actualisez la tournée.";
}

export function dayProgress(list, day = today()) {
  const planned = list.filter(m => m.etat !== "cancelled" &&
    (m.proche?.jour || (closed(m) && m.date?.slice(0,10))) === day);
  const done = planned.filter(closed).length;
  const total = planned.length;
  return {done, total, percent: total ? Math.floor(100 * done / total) : 0};
}
export function actionable(m, day = today()) {
  return !closed(m) && (!m.proche?.jour || m.proche.jour <= day);
}

export function driverIdentity(list, api, profile = {}) {
  if (!api) return {name:"Mamadou",city:"Mamou"};
  const cities = [...new Set(list.filter(m=>!closed(m)).map(m=>m.proche?.ville).filter(Boolean))];
  return {name:profile.prenom?.trim() || "",city:profile.ville?.trim() || (cities.length===1 ? cities[0] : "")};
}

export function dailyWork(list,day=today()) {
  const active = list.filter(m=>!closed(m) && m.proche?.jour===day);
  return rounds(active,day);
}
