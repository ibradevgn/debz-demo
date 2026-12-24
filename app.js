import { natif } from "./natif.js";
// L'application installée (Capacitor) a déjà ses fichiers : pas de service worker.
if ("serviceWorker" in navigator && !natif) navigator.serviceWorker.register("sw.js");
const params = new URLSearchParams(location.search);
// Application installée : les pages légales s'ouvrent dans l'application, pas dans un onglet externe.
if (natif) addEventListener("click", (e) => {
  const lien = e.target.closest?.('a[href^="legal.html"]');
  if (!lien) return;
  e.preventDefault();
  location.href = lien.getAttribute("href");
});
const driver = params.has("livreur");
// Sur réseau mobile faible, une image peut échouer : on la redemande deux fois avant d'abandonner.
addEventListener("error", (e) => {
  const img = e.target;
  if (!(img instanceof HTMLImageElement)) return;
  const tries = Number(img.dataset.retry || 0);
  if (tries >= 2) { img.style.visibility = "hidden"; return; }
  img.dataset.retry = tries + 1;
  setTimeout(() => { if (img.isConnected) img.src = img.src.split("#")[0] + "#r" + (tries + 1); }, 1200 * (tries + 1));
}, true);
// Comme une vraie application : pas de zoom avec deux doigts (décision du fondateur, 23/12/2026).
// Safari sur iPhone ignore souvent user-scalable=no ; on bloque donc aussi ses gestes de pincement.
for (const type of ["gesturestart", "gesturechange", "gestureend"]) addEventListener(type, (e) => e.preventDefault(), { passive: false });
addEventListener("touchmove", (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
// Pendant la saisie au clavier (téléphone) : on cache la barre du bas et les boutons flottants,
// et on garde le champ visible au-dessus du clavier (23/12/2026).
const tactile = matchMedia("(pointer: coarse)");
const saisie = (el) => el?.matches?.('input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=button]):not([type=submit]):not([type=range]), textarea');
let finSaisie;
function garderVisible() {
  const el = document.activeElement;
  if (!saisie(el) || !el.isConnected) return;
  const v = window.visualViewport;
  const haut = (v?.offsetTop ?? 0) + 8, bas = (v?.offsetTop ?? 0) + (v?.height ?? innerHeight) - 12;
  const r = (el.closest("label") || el).getBoundingClientRect();
  if (r.bottom > bas && r.height < bas - haut) scrollBy(0, r.bottom - bas);
  else if (r.top < haut) scrollBy(0, r.top - haut);
}
addEventListener("focusin", (e) => {
  if (!saisie(e.target)) return;
  clearTimeout(finSaisie);
  if (tactile.matches) document.documentElement.classList.add("enSaisie");
  setTimeout(garderVisible, 350);
});
addEventListener("focusout", () => {
  clearTimeout(finSaisie);
  finSaisie = setTimeout(() => { if (!saisie(document.activeElement)) document.documentElement.classList.remove("enSaisie"); }, 150);
});
window.visualViewport?.addEventListener("resize", () => setTimeout(garderVisible, 60));
const splash = document.createElement("div");
if (!driver || !params.has("invitation")) {
  splash.className = "entrySplash";
  splash.innerHTML = '<img src="debz-blanc.svg" alt="DEBZ">';
  document.body.append(splash);
}
try { await import(driver ? "./tour.js" : "./client.js"); }
finally { splash.remove(); }
