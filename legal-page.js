// Page publique des pages légales (legal.html) : conditions, remboursement, confidentialité, contact.
import { DOCUMENTS, texteLegal, lienLegal } from "./legal.js";
const q = new URLSearchParams(location.search);
const lang = q.get("lang") === "en" ? "en" : "fr";
const autre = lang === "en" ? "fr" : "en";
const doc = DOCUMENTS[q.get("doc")] ? q.get("doc") : "conditions";
document.documentElement.lang = lang;
document.title = "Dokkal · " + DOCUMENTS[doc].titre[lang];
// Quatre onglets en grille 2 × 2 pour les documents ; la langue à part, en haut à droite.
document.querySelector("nav").innerHTML = Object.keys(DOCUMENTS)
  .map((d) => `<a href="${lienLegal(d, lang)}"${d === doc ? ' aria-current="page"' : ""}>${DOCUMENTS[d].onglet[lang]}</a>`).join("");
const langue = document.querySelector(".langue");
langue.href = lienLegal(doc, autre);
langue.lang = autre;
langue.textContent = autre.toUpperCase();
langue.setAttribute("aria-label", autre === "en" ? "English" : "Français");
// Changer d'onglet ou de langue ne s'empile pas : « Retour » ramène toujours à la page d'avant.
document.querySelectorAll("nav a, .langue").forEach((a) =>
  a.addEventListener("click", (e) => { e.preventDefault(); location.replace(a.getAttribute("href")); }));
if (history.length > 1) {
  const retour = document.createElement("a");
  retour.href = "#"; retour.className = "retour"; retour.textContent = lang === "en" ? "‹ Back" : "‹ Retour";
  retour.addEventListener("click", (e) => { e.preventDefault(); history.back(); });
  document.querySelector(".barre").prepend(retour);
}
document.getElementById("contenu").innerHTML = `<h1>${DOCUMENTS[doc].titre[lang]}</h1>` + texteLegal(doc, lang);
document.querySelector(".decouvrir a").textContent = lang === "en" ? "Discover Dokkal" : "Découvrir Dokkal";
document.querySelector("footer").textContent = lang === "en" ? "Dokkal · Groceries delivered in Mamou, Guinea" : "Dokkal · Courses livrées à Mamou, en Guinée";
