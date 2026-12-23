// « Où êtes-vous ? » : le client choisit son pays, la devise et le moyen de paiement suivent.
// Le dollar canadien et la livre ne sont pas encore pris en charge : Canada et autres pays paient en USD.

// [code, nom en français, préposition, nom en anglais, devise]
export const PAYS = [
  ["US", "États-Unis", "aux", "the United States", "USD"],
  ["CA", "Canada", "au", "Canada", "USD"],
  ["FR", "France", "en", "France", "EUR"],
  ["BE", "Belgique", "en", "Belgium", "EUR"],
  ["ES", "Espagne", "en", "Spain", "EUR"],
  ["IT", "Italie", "en", "Italy", "EUR"],
  ["DE", "Allemagne", "en", "Germany", "EUR"],
  ["ZZ", "Autre pays", "dans un", "Another country", "USD"],
  ["GN", "Guinée", "en", "Guinea", "GNF"],
];

// Drapeaux dessinés (les emojis changent selon le téléphone et s'affichent en lettres sur Windows).
const bandes = (sens, couleurs) => couleurs.map((c, i) => sens === "v"
  ? `<rect x="${i * 10}" width="10" height="20" fill="${c}"/>` : `<rect y="${(i * 20) / couleurs.length}" width="30" height="${20 / couleurs.length}" fill="${c}"/>`).join("");
const DESSINS = {
  FR: bandes("v", ["#0055A4", "#fff", "#EF4135"]),
  BE: bandes("v", ["#1a1a1a", "#FAE042", "#ED2939"]),
  IT: bandes("v", ["#009246", "#fff", "#CE2B37"]),
  GN: bandes("v", ["#CE1126", "#FCD116", "#009460"]),
  DE: bandes("h", ["#1a1a1a", "#DD0000", "#FFCE00"]),
  ES: `<rect width="30" height="20" fill="#AA151B"/><rect y="5" width="30" height="10" fill="#F1BF00"/>`,
  US: `<rect width="30" height="20" fill="#B22234"/>${[1, 3, 5, 7, 9, 11].map((i) => `<rect y="${(i * 20) / 13}" width="30" height="${20 / 13}" fill="#fff"/>`).join("")}<rect width="13" height="${(7 * 20) / 13}" fill="#3C3B6E"/>${[2.2, 6.5, 10.8].flatMap((x) => [2.2, 5.4, 8.6].map((y) => `<circle cx="${x}" cy="${y}" r=".75" fill="#fff"/>`)).join("")}`,
  CA: `<rect width="30" height="20" fill="#fff"/><rect width="7.5" height="20" fill="#D52B1E"/><rect x="22.5" width="7.5" height="20" fill="#D52B1E"/><path fill="#D52B1E" d="M15 3.6l1.2 2.4 1.4-.6-.4 3.2 2.1-1.6.4 1.4 1.9-.4-.6 2.2 1 .6-3.4 2.6.4 1.2-3.6-.4V17h-.8v-2.8l-3.6.4.4-1.2L8 10.8l1-.6-.6-2.2 1.9.4.4-1.4 2.1 1.6-.4-3.2 1.4.6z"/>`,
};
const GLOBE = `<svg class="flag globe" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c-5 5-5 14 0 19 5-5 5-14 0-19"/></svg>`;
export const drapeau = (code) =>
  DESSINS[code] ? `<svg class="flag" viewBox="0 0 30 20" aria-hidden="true" preserveAspectRatio="none">${DESSINS[code]}</svg>` : GLOBE;

export const paysDe = (code) => PAYS.find((p) => p[0] === code) || PAYS[0];

// Le pilote ne connaît que le dollar.
export const devisePays = (code, api = false) => (api ? "USD" : paysDe(code)[4]);

// Devine le pays d'après le fuseau horaire du téléphone, puis sa langue.
export function devinerPays() {
  let tz = "";
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch {}
  const fuseaux = {
    "Africa/Conakry": "GN", "Europe/Paris": "FR", "Europe/Brussels": "BE", "Europe/Madrid": "ES",
    "Europe/Rome": "IT", "Europe/Berlin": "DE",
  };
  if (fuseaux[tz]) return fuseaux[tz];
  if (/^America\/(Toronto|Montreal|Vancouver|Halifax|Winnipeg|Edmonton|Regina|St_Johns|Moncton)$/.test(tz)) return "CA";
  if (tz.startsWith("America/")) return "US";
  let region = "";
  try { region = new Intl.Locale(navigator.language).maximize().region || ""; } catch {}
  return PAYS.some((p) => p[0] === region) ? region : "US";
}

// Pour une session déjà commencée : un pays cohérent avec la devise déjà choisie.
export const paysPourDevise = (iso) => (iso === "GNF" ? "GN" : iso === "EUR" ? "FR" : "US");
