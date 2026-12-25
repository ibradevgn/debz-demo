import { natif } from "./natif.js";
// Nouveau nom (25/12/2026) : ce que le téléphone gardait sous « debz… » passe sous « dokkal… »,
// une seule fois et avant tout le reste, pour que personne ne perde son panier ni ses réglages.
for (const memoire of [globalThis.localStorage, globalThis.sessionStorage]) {
  try {
    for (const ancien of Object.keys(memoire).filter((k) => k.startsWith("debz"))) {
      const nouveau = "dokkal" + ancien.slice(4);
      if (memoire.getItem(nouveau) === null) memoire.setItem(nouveau, memoire.getItem(ancien));
      memoire.removeItem(ancien);
    }
  } catch { /* mémoire indisponible (navigation privée) : rien à transférer */ }
}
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
// Réseau lent (24/12/2026) : on applique les styles annoncés dans index.html, et on demande tout de suite
// tous les fichiers de l'application choisie, en une seule vague au lieu de trois.
// Ces listes doivent suivre les imports de client.js et tour.js (vérifié par model.test.js).
const MODULES_CLIENT = ["client.js", "access.js", "catalog.js", "checkout.js", "countries.js", "customer.js", "entry.js", "famille.js", "fiches.js", "formats.js", "legal.js", "mamou.js", "model.js", "pays.js", "remboursement.js", "support.js", "ui.js"];
const MODULES_LIVREUR = ["tour.js", "access.js", "catalog.js", "driver.js", "driverAccount.js", "driverEntry.js", "driverHelp.js", "entry.js", "legal.js", "mamou.js", "model.js", "pays.js", "roundViews.js", "rounds.js", "ui.js", "weights.js"];
for (const href of driver ? MODULES_LIVREUR : MODULES_CLIENT)
  document.head.append(Object.assign(document.createElement("link"), { rel: "modulepreload", href }));
const styles = [...document.querySelectorAll('link[rel="preload"][as="style"]')].map((lien) => new Promise((pret) => {
  lien.onload = lien.onerror = pret;
  lien.rel = "stylesheet";
  setTimeout(pret, 15000);
}));
const SAC_DE_SECOURS = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Cpath d='M30 22h40l6 8-4 56H28l-4-56z' fill='%23EFEAF2' stroke='%23C9C0CF' stroke-width='3' stroke-linejoin='round'/%3E%3Cpath d='M38 22c0-7 24-7 24 0' fill='none' stroke='%23C9C0CF' stroke-width='3'/%3E%3C/svg%3E";
// Sur réseau mobile faible, une image peut échouer : on la redemande deux fois avant d'abandonner.
addEventListener("error", (e) => {
  const img = e.target;
  if (!(img instanceof HTMLImageElement)) return;
  const tries = Number(img.dataset.retry || 0);
  if (tries >= 2) {
    // Photo de produit introuvable (réseau coupé) : un simple dessin de sac à la place d'un cadre vide.
    if (img.closest(".photos") && !img.src.startsWith("data:")) { img.src = SAC_DE_SECOURS; img.style.objectFit = "contain"; }
    else img.style.visibility = "hidden";
    return;
  }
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

// Clavier (25/12/2026) : la touche Entrée passe au champ suivant (« Suivant »), comme dans une application native.
// Seul le dernier champ valide le formulaire (« OK », « Aller » ou « Envoyer »). La recherche ferme le clavier.
const champTexte = 'input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden]):not([type=submit]):not([type=button]):not([readonly]):not([disabled]), select, textarea';
const champsVisibles = (form) => [...form.querySelectorAll(champTexte)].filter((el) => el.getClientRects().length && !el.closest("[hidden], [inert]"));
function preparerClavier() {
  for (const form of document.querySelectorAll("form")) {
    const champs = champsVisibles(form).filter((el) => el.tagName === "INPUT");
    const seul = champs.length === 1;
    champs.forEach((el, i) => {
      if (el.dataset.toucheAuto === undefined && el.hasAttribute("enterkeyhint")) return;
      el.dataset.toucheAuto = "";
      el.setAttribute("enterkeyhint", i < champs.length - 1 ? "next" : seul ? "go" : "done");
    });
  }
}
let clavierPrevu = 0;
new MutationObserver(() => { cancelAnimationFrame(clavierPrevu); clavierPrevu = requestAnimationFrame(preparerClavier); })
  .observe(document.body, { childList: true, subtree: true });
addEventListener("keydown", (e) => {
  if (e.key !== "Enter" || e.isComposing || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return;
  const el = e.target;
  if (!el.matches?.(champTexte) || el.tagName === "TEXTAREA" || el.tagName === "SELECT") return;
  if (el.type === "search") { e.preventDefault(); el.blur(); return; }
  const form = el.form;
  if (!form) return;
  const champs = champsVisibles(form);
  const suivant = champs[champs.indexOf(el) + 1];
  if (!suivant) return; // dernier champ : le formulaire est envoyé normalement
  e.preventDefault();
  if (suivant.tagName === "SELECT") { el.blur(); suivant.scrollIntoView({ block: "center", behavior: "smooth" }); }
  suivant.focus({ preventScroll: suivant.tagName === "SELECT" });
}, true);
// Formulaire envoyé : le clavier se ferme (sinon il reste ouvert sur l'écran suivant).
addEventListener("submit", () => { if (saisie(document.activeElement)) document.activeElement.blur(); }, true);
// Zoom à deux doigts permis sur le web (accessibilité) ; bloqué seulement dans l'application installée.
if (window.Capacitor?.isNativePlatform?.()) {
  const vue = document.querySelector('meta[name="viewport"]');
  if (vue) vue.content += ",maximum-scale=1,user-scalable=no";
}
// L'écran logo est déjà dans index.html ; on le retire dès que l'application est prête.
const splash = document.getElementById("splash") || document.createElement("div");
if (driver && params.has("invitation")) splash.remove();
try { await Promise.all(styles); await import(driver ? "./tour.js" : "./client.js"); }
finally {
  splash.remove();
  // Polices Dokkal (fonts.css, le fichier le plus lourd) : demandées seulement une fois l'application ouverte ;
  // en attendant, le texte utilise la police du téléphone (réseau 2G, 24/12/2026).
  document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: "fonts.css" }));
}
