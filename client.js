import {accessDraft,accessError,busyMessage,clockState,checkCodeTime,codeClock} from "./access.js";
import {setupCountry,countries} from "./countries.js";
import {entryView,entryPages,demoEmail,cleanCode} from "./entry.js";
import {groupOffers, optionsFor, chooseOffer} from "./formats.js";
const chosenFormats = new Set();
import { quartiers } from "./mamou.js";
import { catalog, english, cases, taux } from "./catalog.js";
import { fiches, avertissement } from "./fiches.js";
import { parrainage, prime, messageParrain } from "./famille.js";
import { texteLegal, lienLegal, DOCUMENTS } from "./legal.js";
import { modeApi, urlApi } from "./natif.js";
import { estimer, remboursable, repartirPack } from "./remboursement.js";
import { PAYS, drapeau, paysDe, devisePays, devinerPays, paysPourDevise } from "./pays.js";
import {
  fresh,
  demoProducts,
  restore,
  advance,
  cancel,
  steps, avancement,
  mergeOrders, availableDays,
} from "./customer.js";
import { sum, change } from "./model.js";
import {
  esc as e,
  button as b,
  submit,
  field,
  consent,
  icon,
  normalize,
} from "./ui.js";
const main = document.querySelector("main"),
  alert = document.querySelector("[role=alert]");
const api = modeApi();
const key = "dokkal-demo-v3";
let s = fresh();
if (!api)
  try {
    s = JSON.parse(sessionStorage.getItem(key)) || s;
  } catch {}
// Premier lancement : pays deviné d'après le téléphone, la devise suit.
if (!s.pays) {
  s.pays = s.currencyChosen ? paysPourDevise(s.iso) : devinerPays();
  if (!s.currencyChosen) s.iso = devisePays(s.pays, api);
}
s.demandes ||= [];
const registration=accessDraft("dokkal.registration."+(api?"pilot":"demo"));
const resume=registration.read();
let codeAddress="",temporaryName=null;
const firstKey = "dokkal.intro.v1";
let firstVisit = !s.profile && !s.entered;
try { if (localStorage.getItem(firstKey)) firstVisit=false; } catch {}
let entryOrigin="intro", mode="new", provider="", sentAt=0, attempts=0, resendTimer;
function markEntered() {
  registration.clear(); temporaryName=null;
  s.entered=true;
  try { localStorage.setItem(firstKey,"1"); } catch {}
}
if (!api && !s.profile && new URLSearchParams(location.search).has("bienvenue")) {
  firstVisit=true;
  history.replaceState(null,"",location.pathname);
}
const resumeLogin=resume.pending && !s.profile;
let listPosition = 0;
let products = api ? [] : demoProducts(s.iso),
  zones = api ? [] : quartiers.map(q=>({district:q.district, get fee_cents(){return q[s.iso]}}));
let token = "",
  contact = s.email || "",
  refresh = "",
  page = resumeLogin ? "login" : firstVisit ? "intro" : "shop",
  index = 0,
  query = "",
  category = "all",
  busy = false,
  timer,
  address = s.people[s.selectedPerson] || {},
  quote,
  editing = -1,
  back = "products",
  destination = "account",
  proof = "",
  attempt = "",
  savedCart,
  device = crypto.randomUUID();
if(resumeLogin) {
  destination=resume.destination==="address" && Object.keys(s.cart).length?"address":resume.destination==="account"?"account":"shop";
  entryOrigin=destination==="address"?"cart":destination==="account"?"account":"intro";
  mode=resume.mode==="returning"?"returning":"new";
}
const t = (fr, en) => (s.lang === "en" ? en : fr);
// Offres trouvées des demandes de produit (une fois `t` prêt).
if (!api) products = avecDemandes(products);
import { createSupport, supportLinks } from "./support.js";
const support = createSupport({
  t,
  getZones: () => zones,
  navigate: (id) => run(() => action(id)),
});
const label = (v) => e(t(v, english[v] || v));
// Espace insécable normale : certaines polices n’affichent pas l’espace fine (« 1015000 GNF »).
// « 134 $ », « 115 € », « 345 000 GNF » : pas de centimes quand le montant est rond.
const money = (n, iso = s.iso) => {
  const v = n / 100;
  return v.toLocaleString(t("fr-FR", "en-US"), {
    style: "currency",
    currency: iso,
    currencyDisplay: iso === "GNF" ? "code" : "narrowSymbol",
    minimumFractionDigits: Number.isInteger(v) ? 0 : 2,
    maximumFractionDigits: 2,
  }).replace(/\u202f/g, "\u00a0");
};
// Prix en francs guinéens, pour repère seulement : le paiement reste en dollars ou en euros.
const gnf = (cents, iso = s.iso) => iso === "GNF" ? "" :
  taux[iso] ? (Math.round((cents / 100) * taux[iso] / 1000) * 1000).toLocaleString("fr-FR").replace(/\u202f|\u00a0/g, " ") + " GNF" : "";
// Prix barré : promotion datée, ou pack moins cher que ses articles achetés un par un.
const economie = (p) => (p.avant_cents > p.amount_cents ? p.avant_cents - p.amount_cents : 0);
const prixCarte = (p) =>
  economie(p) ? `<span class="prixBarre"><s>${money(p.avant_cents)}</s><strong>${money(p.amount_cents)}</strong></span>` : `<strong>${money(p.amount_cents)}</strong>`;
const badgePromo = (p, court = false) =>
  !economie(p) ? "" : `<span class="badgePromo">${p.avant_type === "promo" ? "−" + Math.round((economie(p) / p.avant_cents) * 100) + " %"
    : court ? "−" + Math.round(economie(p) / 100) + (s.iso === "EUR" ? " €" : s.iso === "GNF" ? " GNF" : " $") : t("Économie ", "Save ") + money(economie(p))}</span>`;
function prixDetail(p) {
  const eco = economie(p);
  const note = !eco ? "" : p.avant_type === "promo"
    ? t(`Promotion jusqu’au ${date(p.promo_fin)} : vous économisez ${money(eco)}.`, `On offer until ${date(p.promo_fin)}: you save ${money(eco)}.`)
    : t(`Au lieu de ${money(p.avant_cents)} en achetant les articles un par un : vous économisez ${money(eco)}, une seule livraison.`, `Instead of ${money(p.avant_cents)} buying each item separately: you save ${money(eco)}, one delivery.`);
  const repere = s.iso === "GNF"
    ? t("+ livraison à la porte : ", "+ door delivery: ") + money(zones[0]?.fee_cents || 0) + t(" par commande · paiement Orange Money", " per order · Orange Money payment")
    : t("Soit environ ", "About ") + gnf(p.amount_cents);
  return `<div class="prixDetail">${eco ? `<s>${money(p.avant_cents)}</s>` : ""}<h2>${money(p.amount_cents)}</h2>${prixUnite(p)}${badgePromo(p)}</div>
    <p class="gnf">${repere}</p>
    ${note ? `<p class="economieNote">${note}</p>` : ""}`;
}
const date = (d) =>
  new Date(d.length === 10 ? d + "T12:00Z" : d).toLocaleDateString(
    t("fr-FR", "en-US"),
    { dateStyle: "long", timeZone: "UTC" },
  );
const status = (v) =>
  ({
    awaiting_payment: t("Paiement en attente", "Awaiting payment"),
    confirmed: t("Confirmée", "Confirmed"),
    purchasing: t("Achats en cours", "Shopping"),
    preparing: t("Préparation", "Packing"),
    in_delivery: t("En route", "Out for delivery"),
    delivered: t("Livrée", "Delivered"),
    completed: t("Terminée", "Completed"),
    incident: t("Incident", "On hold"),
    cancelled: t("Annulée", "Cancelled"),
  })[v] || e(v);
const form = (id, body, text) =>
  `<form data-action="${id}">${body}${submit(text)}</form>`;
const link = (id, text) => b(id, text, "wide soft");
const heading = (title, target = "account") =>
  b(target, t("‹ Retour", "‹ Back"), "link") + `<h1>${title}</h1>`;

// Lecture des messages vocaux (démo : fichiers ElevenLabs ; pilote : voix du téléphone).
let speaking = "";
const markSpeaking = () =>
  document.querySelectorAll("[data-action]").forEach((el) => el.classList.toggle("playing", !!speaking && el.dataset.action === speaking));
let lecteur = null;
function stopSpeaking() {
  speaking = "";
  window.speechSynthesis?.cancel();
  lecteur?.pause();
  markSpeaking();
}
function speak(text, id) {
  const synth = window.speechSynthesis;
  if (!synth || !text) return notice(t("La lecture à voix haute n’est pas disponible sur ce téléphone.", "Read-aloud is not available on this phone."), "info");
  if (speaking === id) return stopSpeaking();
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = s.lang === "en" ? "en-US" : "fr-FR";
  u.rate = 0.9;
  u.onend = u.onerror = () => { if (speaking === id) { speaking = ""; markSpeaking(); } };
  speaking = id;
  synth.speak(u);
  setTimeout(markSpeaking, 0);
}
// Démo : exemples enregistrés avec ElevenLabs (voix de Sandra Madie et de Moussa).
function playAudio(src, id) {
  if (speaking === id) return stopSpeaking();
  stopSpeaking();
  lecteur = new Audio(src);
  lecteur.onended = lecteur.onerror = () => { if (speaking === id) { speaking = ""; markSpeaking(); } };
  speaking = id;
  lecteur.play().catch(() => { speaking = ""; markSpeaking(); });
  setTimeout(markSpeaking, 0);
}

// Messages vocaux au proche : il n’a besoin ni de lire, ni d’un smartphone.
const langues = { pular: "pular", soussou: "soussou", malinke: "malinké", francais: "français" };
// Messages de l’application (25/12/2026) : le serveur les fabrique pour chaque commande avec ElevenLabs
// (voix Sandra Madie), prénoms du proche et du livreur compris, et les renvoie dans o.voix.annonce / o.voix.code
// ({ url, langue, duree_s, cree_le }). Voir VOIX_AUTOMATIQUES.md. Le merci reste enregistré par la famille.
const prenomLivreur = (o) => (o.livreur?.prenom || "").trim() || (api ? "" : "Alpha");
// Les vocaux sont privés : on les télécharge avec la connexion du client, puis on les joue depuis le téléphone
// (la règle de sécurité n’autorise que les sons de l’application et les blob:). Gardés en mémoire le temps de la visite.
const vocauxCharges = new Map();
async function voixPrivee(url) {
  if (vocauxCharges.has(url)) return vocauxCharges.get(url);
  const headers = token ? { Authorization: "Bearer " + token } : {};
  const r = await fetch(/^https?:/.test(url) ? url : urlApi(url.replace(/^\/?(v1\/)?/, "")), { headers, signal: AbortSignal.timeout(18000) });
  if (!r.ok) throw Error("voix " + r.status);
  const lien = URL.createObjectURL(await r.blob());
  vocauxCharges.set(url, lien);
  return lien;
}
const dureeVoix = (o, kind, demo) => {
  const sec = Math.round(o.voix?.[kind]?.duree_s || 0);
  return sec ? Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0") : demo;
};
function texteVoix(kind, o, code = "") {
  const who = nickname(o.person) || "";
  if (kind === "merci")
    return t("Merci beaucoup ! Nous avons bien reçu les courses. Qu’Allah te bénisse et te protège.", "Thank you so much! We received the groceries. May God bless and protect you.");
  if (kind === "code") {
    const digits = code.split("").join(", ");
    const liv = prenomLivreur(o);
    if (liv) return t(`Bonjour ${who}. ${liv}, votre livreur Dokkal, est en route vers chez vous. Votre code de remise est : ${digits}. Je répète : ${digits}. Donnez ce code à ${liv} seulement quand vous avez reçu toutes vos courses.`,
      `Hello ${who}. ${liv}, your Dokkal driver, is on the way to you. Your delivery code is: ${digits}. Again: ${digits}. Give this code to ${liv} only once you have received everything.`);
    return t(`Bonjour ${who}. Le livreur de Dokkal arrive bientôt. Votre code de remise est : ${digits}. Je répète : ${digits}. Donnez ce code au livreur seulement quand vous avez reçu toutes vos courses.`,
      `Hello ${who}. The Dokkal driver is on the way. Your delivery code is: ${digits}. Again: ${digits}. Give this code to the driver only once you have received everything.`);
  }
  const when = o.due_on ? new Date(o.due_on + "T12:00:00").toLocaleDateString(s.lang, { weekday: "long", day: "numeric", month: "long" }) : "";
  const sender = (typeof s.profile === "string" && s.profile.trim().split(/\s+/)[0]) || t("Votre famille", "Your family");
  const items = Object.entries(o.items || {}).map(([id, q]) => {
    const p = products.find((x) => x.id === id);
    return p ? (q.quantity ?? q) + " " + t(p.nom, english[p.nom] || p.nom) : "";
  }).filter(Boolean).join(", ");
  const what = o.person?.surprise
    ? t("Une surprise vous attend !", "A surprise is waiting for you!")
    : t(`${sender} vous envoie des courses : ${items}.`, `${sender} is sending you groceries: ${items}.`);
  const liv = prenomLivreur(o);
  const venue = liv ? t(`Votre livreur s’appelle ${liv}. Il viendra ${when}.`, `Your driver is ${liv}. They will come on ${when}.`)
    : t(`Le livreur viendra ${when}.`, `The driver will come on ${when}.`);
  return t(`Bonjour ${who}. C’est Dokkal, à Mamou. ${what} ${venue} Nous vous appellerons avant d’arriver.`,
    `Hello ${who}. This is Dokkal, in Mamou. ${what} ${venue} We will call you before arriving.`);
}
function voix(o, done, stage) {
  const who = nickname(o.person);
  if (!who || o.status === "cancelled" || (stage < 1 && !done)) return "";
  const langue = langues[o.person?.langue] || "pular";
  const ligne = (id, titre, duree) =>
    `<li><button type="button" class="voixPlay" data-action="${id}">${icon("play")}<span><span class="voixTitre">${titre}</span><small>${t("Envoyé en ", "Sent in ")}${langue} · ${duree}</small></span></button></li>`;
  const lignes = [ligne("voix:annonce", t("Annonce de la livraison", "Delivery announcement"), dureeVoix(o, "annonce", "0:13"))];
  if (o.status === "in_delivery" || done)
    lignes.push(ligne("voix:code", t("Code de remise, dit à voix haute", "Delivery code, read aloud"), dureeVoix(o, "code", "0:19")));
  const onde = [4, 9, 14, 8, 18, 11, 6, 15, 20, 12, 7, 16, 10, 5, 13, 19, 9, 6, 14, 8, 11, 4].map((h) => `<i style="height:${h}px"></i>`).join("");
  const merci = !done ? "" : `<section class="merci">
      <div class="merciTete">${icon("heart")}<span><span class="voixTitre">${t("Le merci de ", "A thank-you from ")}${e(who)}</span><small>${t("Message vocal enregistré à la remise, avec son accord", "Voice message recorded at handover, with their consent")}</small></span></div>
      <button type="button" class="merciPlay" data-action="voix:merci">${icon("play")}<span class="onde">${onde}</span><small>0:06</small></button>
    </section>`;
  // Photo de remise : prise par le livreur, montre les courses à la porte (pas de visage sans accord).
  const imgs = Object.keys(o.items || {}).flatMap((id) => products.find((x) => x.id === id)?.images || []).slice(0, 3);
  const heure = typeof o.remise === "string" && Number.isFinite(Date.parse(o.remise))
    ? new Date(o.remise).toLocaleString(s.lang, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Conakry" }) : "";
  const photoRemise = !done || !imgs.length ? "" : `<section class="photoRemise">
      <div class="photoCadre">${imgs.map((f) => `<img src="${e(f)}.webp" alt="">`).join("")}<span class="photoLieu">${icon("pin")}${e(o.person?.quartier || city)} · ${city}</span></div>
      <div class="photoLegende">${icon("camera")}<span><span class="voixTitre">${t("Photo de la livraison", "Delivery photo")}</span><small>${t("Prise par le livreur à la remise", "Taken by the driver at handover")}${heure ? " · " + e(heure) : ""}</small></span></div>
      <small class="demoNote">${t("Démo : photo d’exemple. En vrai, la photo des courses devant la porte de votre proche.", "Demo: sample photo. For real, a photo of the groceries at your relative’s door.")}</small>
    </section>`;
  const nb = lignes.length;
  const titre = `<h3>${icon("sound")}${nb === 1 ? t("1 message vocal envoyé à ", "1 voice message sent to ") : nb + t(" messages vocaux envoyés à ", " voice messages sent to ")}${e(who)}</h3>`;
  return `${photoRemise}${merci}<details class="vocaux"><summary>${titre}</summary>
    <p>${t("Votre proche n’a pas besoin de savoir lire ni d’avoir un smartphone : Dokkal l’appelle ou lui envoie un vocal WhatsApp dans sa langue.", "Your relative doesn’t need to read or own a smartphone: Dokkal calls them or sends a WhatsApp voice note in their language.")}</p>
    <ul>${lignes.join("")}</ul>
    ${api ? "" : `<small class="demoNote">${t("Démo : exemple en français, adressé à « Aïssatou », livreur « Alpha ». En vrai, chaque message est fabriqué pour votre commande, avec le prénom de votre proche et celui du livreur.", "Demo: French example addressed to “Aïssatou”, driver “Alpha”. For real, each message is made for your order, with your relative’s and the driver’s names.")}</small>`}
  </details>`;
}

// Pour un nouveau client : ce que fait Dokkal, en 3 images.
function commentCaMarche() {
  if (s.orders.length) return "";
  const etapes = [
    ["cart", t("Vous choisissez", "You choose")],
    ["moto", t("Nous achetons à Mamou et livrons", "We buy in Mamou and deliver")],
    ["camera", t("Photo, code et message vocal", "Photo, code and voice note")],
  ];
  return `<section class="commentMarche" aria-label="${t("Comment ça marche", "How it works")}">
    ${etapes.map(([ic, txt], i) => `<div><span class="cmIcone">${icon(ic)}</span><small><i>${i + 1}</i>${txt}</small></div>`).join("")}
  </section>`;
}
// « Comme d’habitude » : les dernières courses, recommandées en un appui.
function habitude() {
  const i = s.orders.findIndex((o) => o.status !== "cancelled" && Object.keys(o.items || {}).length);
  if (i < 0) return "";
  const o = s.orders[i];
  const lignes = Object.entries(o.items).map(([id, q]) => {
    const p = products.find((x) => x.id === id);
    return p ? (q.quantity ?? q) + " × " + label(p.nom) : "";
  }).filter(Boolean);
  if (!lignes.length) return "";
  const pour = nickname(o.person);
  return `<button type="button" class="habitude" data-action="repeat:${i}">
    <span class="habitudeIcone">${icon("refresh")}</span>
    <span class="habitudeTexte"><span class="habitudeTitre">${t("Comme d’habitude", "Your usual")}</span>
      <small>${pour ? t("Pour ", "For ") + e(pour) + " · " : ""}${e(lignes.slice(0, 2).join(" · "))}${lignes.length > 2 ? " · +" + (lignes.length - 2) : ""}</small></span>
    <span class="habitudeAction">${t("Recommander", "Reorder")}</span>
  </button>`;
}
// Pack Ramadan : mis en avant sur l’accueil jusqu’à la fin du mois de jeûne.
const ramadanVisible = () => new Date().toISOString().slice(0, 10) < "2027-03-12" && products.some((p) => p.id === "pack-ramadan");
// Début du jeûne prévu (date indicative, à ajuster selon l'annonce officielle).
const debutRamadan = Date.UTC(2027, 1, 8);
function ramadan() {
  if (!ramadanVisible()) return "";
  const i = products.findIndex((p) => p.id === "pack-ramadan"), p = products[i];
  const jours = Math.ceil((debutRamadan - Date.now()) / 864e5);
  const quand = jours > 1 ? t(`Ramadan · dans ${jours} jours`, `Ramadan · in ${jours} days`)
    : jours === 1 ? t("Ramadan · demain", "Ramadan · tomorrow") : t("Ramadan · bon mois à tous", "Ramadan Mubarak");
  // Croissant de lune doré et étoiles : même langage que l'animation de lancement.
  const ciel = `<svg class="ramadanCiel" aria-hidden="true" viewBox="0 0 120 70">
    <defs><radialGradient id="lueurLune"><stop offset="0" stop-color="#FFC94D" stop-opacity=".45"/><stop offset="1" stop-color="#FFC94D" stop-opacity="0"/></radialGradient>
      <mask id="croissant"><rect width="120" height="70" fill="#fff"/><circle cx="96" cy="24" r="15" fill="#000"/></mask></defs>
    <circle class="lueur" cx="88" cy="30" r="30" fill="url(#lueurLune)"/>
    <circle cx="88" cy="30" r="16" fill="#FFC94D" mask="url(#croissant)"/>
    <path class="et e1" d="M40 14l1.6 3.4 3.4 1.6-3.4 1.6L40 24l-1.6-3.4L35 19l3.4-1.6z"/>
    <path class="et e2" d="M62 46l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1z"/>
    <circle class="et e3" cx="112" cy="12" r="1.6"/><circle class="et e1" cx="20" cy="40" r="1.3"/></svg>`;
  return `<button type="button" class="ramadan${ramadanAnime ? "" : " attente"}" data-action="detail:${i}">${ciel}
    <span class="ramadanTexte"><small>${quand}</small>
      <span class="ramadanTitre">${t("Le mois de vos parents, livré avant le jeûne", "Your parents’ month, delivered before the fast")}</span>
      <span class="ramadanLigne">${t("Riz, sucre, huile pour tout le mois", "Rice, sugar and oil for the whole month")}</span>
      <span class="ramadanPrix">${prixCarte(p)}${economieCarte(p)}</span>
      <span class="ramadanVoir">${t("Voir le pack", "See the pack")} <i aria-hidden="true">›</i></span></span>
    ${photo(p)}
  </button>`;
}
// Les produits montent une seule fois par visite, quand la bannière entre à l'écran.
let ramadanAnime = false, suiviRamadan;
function observerRamadan() {
  suiviRamadan?.disconnect();
  const carte = main.querySelector(".ramadan.attente");
  if (!carte) return;
  suiviRamadan = new IntersectionObserver(([entree]) => {
    if (!entree.isIntersecting) return;
    ramadanAnime = true;
    carte.classList.replace("attente", "anime");
    suiviRamadan.disconnect();
  }, { threshold: 0.4 });
  suiviRamadan.observe(carte);
}
const check = (id, text, val = false) =>
  `<label class="check"><input type="checkbox" name="${id}" ${val ? "checked" : ""}><span>${text}</span></label>`;
const select = (name, text, values, value) =>
  `<label>${text}<select name="${name}" required>${values.some(([id]) => id === value) ? "" : `<option value="" selected disabled>${t("Choisir dans la liste", "Choose from the list")}</option>`}${values.map(([id, title]) => `<option value="${e(id)}" ${id === value ? "selected" : ""}>${title}</option>`).join("")}</select></label>`;
const total = () => sum(products, s.cart);
// ton : "ok" (réussite, coche verte), "info" (pastille mauve), "erreur" (pastille rouge).
const notice = (text, ton = "ok") => {
  const added = ton === true;
  alert.dataset.ton = added ? "ok" : ton;
  alert.classList.toggle("added", added);
  clearTimeout(timer);
  alert.textContent = text;
  timer = setTimeout(() => {
    alert.textContent = "";
    alert.classList.remove("added");
  }, added ? 1500 : 5000);
};
// Confirmation brève après un ajout (3 s), sans rien cacher durablement.
const toast = document.createElement("div");
toast.className = "ajoutToast";
toast.setAttribute("role", "status");
document.body.append(toast);
let bienvenue = "", signalerOuvert = "", toastTimer, rebond = false, reprendreDevis = false, enregistrerProche = false;
function ajoutToast(p) {
  clearTimeout(toastTimer);
  toast.innerHTML = `${icon("check")}<span><strong>${label(p.nom)}</strong> ${t("ajouté", "added")} · ${t("Total", "Total")} ${money(total())}</span><button type="button">${t("Voir", "View")}</button>`;
  toast.querySelector("button").onclick = () => { toast.classList.remove("visible"); run(() => action("cart")); };
  toast.classList.add("visible");
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 3000);
}
const remember = () => {
  if (!api)
    try {
      sessionStorage.setItem(key, JSON.stringify(s));
    } catch {
      notice(t("Vos choix ne peuvent pas être gardés sur ce téléphone.", "Your choices can’t be saved on this phone."), "info");
    }
};
function clear() {
  registration.clear(); temporaryName=null;
  chosenFormats.clear();
  const lang = s.lang;
  s = fresh();
  s.lang = lang;
  address = {};
  quote = savedCart = null;
  token = refresh = proof = contact = "";
  page = "shop";
  query = "";
  category = "all";
  destination = "account";
  device = crypto.randomUUID();
  if (!api) products = avecDemandes(demoProducts("USD"));
}
async function request(path, data, retry = true) {
  if (!navigator.onLine) throw Error(t("Hors ligne. Reconnectez-vous pour continuer.","Offline. Reconnect to continue."));
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = "Bearer " + token;
  const r = await fetch(urlApi(path), {
    headers,
    method: data ? "POST" : "GET",
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(18000),
  });
  if (r.ok) return r.json();
  if (path==="verifier" && r.status===401) attempts++;
  if (r.status===429)throw Error(t("Trop de demandes. Réessayez dans un instant.","Too many requests. Please try again shortly."));
  if (r.status === 401 && token) {
    if (retry && refresh) {
      const session = await request("renouveler", { refresh }, false);
      token = session.token;
      refresh = session.refresh;
      return request(path, data, false);
    }
    const cart=s.cart;
    clear();
    s.cart=cart;
    entryOrigin="shop";
    destination=Object.keys(cart).length?"cart":"account";
    mode="returning";
    page="login";
    render();
    throw Error(t("Session expirée. Reconnectez-vous pour continuer.","Session expired. Sign in again to continue."));
  }
  throw Error(
    {
      400: t("Vérifiez les informations saisies.", "Check your information."),
      401: t("Code incorrect ou expiré.", "Invalid or expired code."),
      403: t("Accès refusé pour ce compte.", "Access denied for this account."),
      409: t(
        "Cette information a changé entre-temps. Rechargez la page, puis réessayez.",
        "This changed in the meantime. Reload the page, then try again.",
      ),
      404: t(
        "Fonction indisponible sur ce serveur de test.",
        "Unavailable on this test server.",
      ),
    }[r.status] || t("Service indisponible.", "Service unavailable."),
  );
}
async function sync(notifications = s.notify) {
  const r = await request("sync", {
    appareil: device,
    version: "1.0.0",
    notifications,
  });
  s.notify = r.notifications;
  s.orders = mergeOrders(s.orders, r.reservations);
  savedCart = restore(r.panier?.cart?.items || {}, products);
  for (const a of r.alertes)
    if (!s.alerts.some((x) => x.id && x.id === a.id)) s.alerts.unshift(a);
}
const sections = () => ({
  all: t("Tous", "All"),
  packs: t("Packs", "Bundles"),
  riz: t("Riz", "Rice"),
  huile: t("Huile", "Oil"),
  epicerie: t("Épicerie", "Groceries"),
  fav: t("Favoris", "Favorites"),
  cart: t("Au panier", "In cart"),
});
function photo(p) {
  return `<span class="photos ${p.rayon === "packs" ? "bundle" : ""}">${p.images?.length ? p.images.map((f) => `<img src="${e(f)}.webp" alt="">`).join("") : '<img src="icon.svg" alt="">'}</span>`;
}
function quantity(p, i) {
  const n = s.cart[p.id] || 0;
  return `<div class="quantity ${n ? "selected" : ""}">${n ? `<button aria-label="${t("Retirer", "Remove")} ${label(p.nom)} · ${label(p.detail)}" data-action="minus:${i}" ${n === 1 && page === "cart" ? "disabled" : ""}>${n === 1 && page !== "cart" ? icon("trash") : "−"}</button><span>${n}</span>` : ""}<button aria-label="${t("Ajouter", "Add")} ${label(p.nom)} · ${label(p.detail)}" data-action="add:${i}">+${n ? "" : " <span>" + t("Ajouter", "Add") + "</span>"}</button></div>`;
}
const heart = (p, i) =>
  `<button class="love" aria-label="${t("Favoris", "Favorites")} · ${label(p.nom)}" aria-pressed="${s.fav.includes(p.id)}" data-action="fav:${i}">${icon("heart")}</button>`;
function formatPicker(product, options) {
  if (options.length < 2) return "";
  // Le format le moins cher au kilo (ou au litre) reçoit une petite étiquette.
  const unite = ({p}) => { const c = contenance(p); return c ? p.amount_cents / c.n : Infinity; };
  const prixUnites = options.map(unite), meilleur = Math.min(...prixUnites);
  const marque = isFinite(meilleur) && new Set(prixUnites).size > 1 ? prixUnites.indexOf(meilleur) : -1;
  return `<div class="formatPicker" role="group" aria-label="${t("Format", "Size")} · ${label(product.nom)}">
    ${options.map(({p,i,size,kind}, k) => `<button type="button" data-action="format:${i}"
      aria-pressed="${p.id === product.id}" aria-label="${label(p.nom)} · ${size} · ${money(p.amount_cents)}${k === marque ? " · " + t("meilleur prix au kilo", "best price per kilo") : ""}${s.cart[p.id] ? " · " + s.cart[p.id] + t(" au panier"," in cart") : ""}">
      ${k === marque ? `<em class="meilleurPrix" aria-hidden="true">${t("Meilleur prix au kg", "Best price per kg")}</em>` : ""}
      <span>${size}</span>${kind ? `<small>${kind}</small>` : ""}<small class="formatPrix">${money(p.amount_cents)}</small>
      ${s.cart[p.id] ? `<i class="formatPastille" aria-hidden="true">${s.cart[p.id]}</i>` : ""}
    </button>`).join("")}
  </div>`;
}
// Poids ou volume lu dans la description (« sac de 50 kg », « Bidon de 20 L »). Les packs n'en ont pas.
function contenance(p) {
  if (p.rayon === "packs") return null;
  const m = [...String(p.detail).matchAll(/(\d+(?:[.,]\d+)?)\s?(kg|L)\b/gi)].pop();
  return m ? { n: Number(m[1].replace(",", ".")), u: m[2].toLowerCase() === "l" ? "L" : "kg" } : null;
}
const poidsPastille = (p) => {
  if (p.rayon === "packs" && (p.contenu || []).length) return `<span class="poidsPastille">${p.contenu.length} ${t("produits", "items")}</span>`;
  const c = contenance(p); return c ? `<span class="poidsPastille">${c.n} ${c.u}</span>` : "";
};
// Économie écrite en vert à côté du prix (promotion ou pack moins cher que ses produits).
const economieCarte = (p) => !economie(p) ? "" : `<small class="economieCarte">${p.avant_type === "promo" ? "−" + Math.round((economie(p) / p.avant_cents) * 100) + " %" : t("Économie ", "Save ") + money(economie(p))}</small>`;
// Prix au kilo ou au litre : le client compare les formats d'un coup d'œil.
const prixUnite = (p) => { const c = contenance(p); return c ? `<small class="prixUnite">${money(Math.round(p.amount_cents / c.n))}/${c.u}</small>` : ""; };
function cardDetail(p) {
  if (p.rayon !== "packs") return `<small>${label(p.detail)}</small>`;
  // Contenu écrit toujours pareil : « Riz 50 kg · Sucre 50 kg · Huile 10 L ».
  const court = { Riz: "Rice", Sucre: "Sugar", Huile: "Oil", Oignons: "Onions" };
  const parts = (p.contenu || []).map((id) => products.find((x) => x.id === id)).filter(Boolean).map((v) => {
    const mot = String(v.nom).split(" ")[0], c = contenance(v);
    return `${t(mot, court[mot] || mot)}${c ? " " + c.n + " " + c.u : ""}`;
  });
  const pour = p.pour ? `<small class="packPour">${e(t(p.pour[0], p.pour[1]))}</small>` : "";
  return `<small class="packContents">${parts.length ? parts.join(" · ") : label(p.detail)}</small>${pour}`;
}
// « Je ne trouve pas mon produit » (25/12/2026) : le client demande un produit absent du catalogue.
// L'équipe de Mamou le cherche et propose un prix AVANT tout paiement ; le client l'ajoute alors au panier.
// Serveur : POST /v1/demandes, GET /v1/demandes (voir CONTRAT_FRONT_BACK.md, « Demandes de produit »).
const WHATSAPP_DOKKAL = "19295419405";
let brouillon = { quoi: "", quantite: "", proche: "", vocal: null, vocalDuree: 0, photo: "" };
let enregistreur = null, debutVocal = 0, arretVocal;
// Protection de l'essai (25/12/2026) : tant que le serveur ne connaît pas /v1/demandes,
// la demande part sur WhatsApp avec le message déjà écrit. Le serveur prend le relais tout seul dès qu'il répond.
let demandesServeur = false;
async function verifierDemandes() {
  if (!api) return;
  try {
    const r = await fetch(urlApi("demandes"), { headers: token ? { Authorization: "Bearer " + token } : {}, signal: AbortSignal.timeout(8000) });
    demandesServeur = r.status !== 404 && r.status !== 405 && r.status < 500;
  } catch { demandesServeur = false; }
}
const demandesEnLigne = () => api && token && demandesServeur;
function messageDemande() {
  const pour = s.people[Number(brouillon.proche)] ? nickname(s.people[Number(brouillon.proche)]) : "";
  const joint = [brouillon.vocal ? t("un vocal", "a voice note") : "", brouillon.photo ? t("une photo", "a photo") : ""].filter(Boolean).join(t(" et ", " and "));
  return t(`Bonjour Dokkal, je cherche : ${brouillon.quoi || "…"}${brouillon.quantite ? ", " + brouillon.quantite : ""}${pour ? ", pour " + pour : ""}.${joint ? ` Je vous envoie aussi ${joint} juste après.` : ""}`,
    `Hello Dokkal, I am looking for: ${brouillon.quoi || "…"}${brouillon.quantite ? ", " + brouillon.quantite : ""}${pour ? ", for " + pour : ""}.${joint ? ` I will also send ${joint} right after.` : ""}`);
}
const ouvrirWhatsApp = () => window.open(`https://wa.me/${WHATSAPP_DOKKAL}?text=${encodeURIComponent(messageDemande())}`, "_blank", "noopener");
function majuscule(v = "") { return v.charAt(0).toUpperCase() + v.slice(1); }
function produitDemande(d) {
  return { id: "demande-" + d.id, nom: majuscule(d.quoi) || t("Produit demandé", "Requested product"), detail: d.quantite || "", rayon: "demandes",
    images: [], compris: [(d.quoi || "") + (d.quantite ? " · " + d.quantite : "")], amount_cents: d.prix?.[s.iso] ?? d.amount_cents ?? 0,
    avant_cents: 0, avant_type: "", demande: true };
}
// Les offres trouvées s'ajoutent à la liste des produits (pour le panier), sans apparaître dans le catalogue.
function avecDemandes(list) {
  return [...list.filter((p) => !p.demande),
    ...(s.demandes || []).filter((d) => d.statut === "trouve" && (d.prix?.[s.iso] ?? d.amount_cents)).map(produitDemande)];
}
function demandeVide() {
  return `<div class="videAccueil demandeVide"><span>${icon("search")}</span>
    <h2>${t(`Pas encore de « ${e(query)} » chez Dokkal`, `No “${e(query)}” at Dokkal yet`)}</h2>
    <p>${t("Dites-nous ce que vous voulez : notre équipe le cherche au marché de Mamou et vous donne le prix avant tout paiement.", "Tell us what you need: our team looks for it at the Mamou market and gives you the price before any payment.")}</p>
    ${b("demander", t("Demander ce produit", "Request this product"), "wide")}
    ${b("filter:all", t("Voir tous les produits", "See all products"), "wide soft")}</div>`;
}
function demandePage() {
  const proches = s.people.map((a, i) => [String(i), nickname(a)]).filter(([, n]) => n);
  const vocal = enregistreur
    ? `<button type="button" class="demandeMedia enCours" data-action="demandeMicro">${icon("micro")}<span>${t("Enregistrement… touchez pour arrêter", "Recording… tap to stop")}</span></button>`
    : brouillon.vocal
      ? `<div class="demandeJoint">${icon("micro")}<span>${t("Vocal enregistré", "Voice note recorded")} · ${Math.max(1, brouillon.vocalDuree)} s</span>${b("demandeEcouter", t("Écouter", "Play"), "link")}${b("demandeSansVocal", t("Retirer", "Remove"), "link")}</div>`
      : `<button type="button" class="demandeMedia" data-action="demandeMicro">${icon("micro")}<span>${t("Le dire au micro", "Say it out loud")}</span></button>`;
  const photo = brouillon.photo
    ? `<div class="demandeJoint">${`<img src="${brouillon.photo}" alt="">`}<span>${t("Photo jointe", "Photo attached")}</span>${b("demandeSansPhoto", t("Retirer", "Remove"), "link")}</div>`
    : `<label class="demandeMedia">${icon("camera")}<span>${t("Envoyer une photo", "Send a photo")}</span><input type="file" name="demandePhoto" accept="image/*" hidden></label>`;
  return `${heading(t("Demander un produit", "Request a product"), "products")}
    <p class="demandeIntro">${t("Nous le cherchons à Mamou et vous donnons le prix avant tout paiement.", "We look for it in Mamou and give you the price before any payment.")}</p>
    <form data-action="demandeEnvoyer" class="demandeForm">
      <label>${t("Quel produit ?", "Which product?")}<input name="quoi" autocapitalize="sentences" value="${e(brouillon.quoi)}" placeholder="${t("Par exemple : tomates fraîches", "For example: fresh tomatoes")}" autocomplete="off"></label>
      <p class="demandeOu">${t("Ou, si c’est plus simple :", "Or, if it’s easier:")}</p>
      <div class="demandeMedias">${vocal}${photo}</div>
      <label>${t("Combien ? (si vous savez)", "How much? (if you know)")}<input name="quantite" value="${e(brouillon.quantite)}" placeholder="${t("Par exemple : 5 kg", "For example: 5 kg")}" autocomplete="off"></label>
      ${proches.length ? `<fieldset class="demandeProche"><legend>${t("Pour qui ?", "For whom?")}</legend>${proches.map(([v, n]) =>
        `<label><input type="radio" name="proche" value="${v}" ${brouillon.proche === v ? "checked" : ""}><span>${e(n)}</span></label>`).join("")}</fieldset>` : ""}
      ${submit(t("Envoyer ma demande", "Send my request"))}
    </form>
    ${b("demandeWhatsApp", icon("phone") + t("Ou demander sur WhatsApp", "Or ask on WhatsApp"), "wide demandeWa")}
    <p class="demandeNote">${t("Réponse sous 24 h · Aucun paiement maintenant", "Reply within 24 h · No payment now")}</p>
    ${!api ? `<small class="demoNote">${t("Démo : la demande reste sur ce téléphone, rien n’est envoyé.", "Demo: the request stays on this phone, nothing is sent.")}</small>`
      : demandesEnLigne() ? "" : `<small class="demoNote">${t("Pour l’instant, « Envoyer ma demande » ouvre WhatsApp avec votre message déjà écrit.", "For now, “Send my request” opens WhatsApp with your message already written.")}</small>`}`;
}
function demandesPage() {
  const etats = { recherche: [t("On cherche à Mamou…", "Searching in Mamou…"), "recherche"], trouve: [t("Trouvé à Mamou", "Found in Mamou"), "trouve"], introuvable: [t("Introuvable à Mamou", "Not found in Mamou"), "introuvable"], whatsapp: [t("Envoyée sur WhatsApp · réponse là-bas", "Sent on WhatsApp · reply there"), "recherche"] };
  const quand = (iso) => iso ? new Date(iso).toLocaleDateString(s.lang, { day: "numeric", month: "long" }) : "";
  const cartes = s.demandes.map((d) => {
    const [texte, cls] = etats[d.statut] || etats.recherche;
    const prix = d.prix?.[s.iso] ?? d.amount_cents;
    const pour = d.proche ? t(`Pour ${e(d.proche)} · `, `For ${e(d.proche)} · `) : "";
    const joints = [d.vocal ? t("vocal", "voice note") : "", d.photo ? t("photo", "photo") : ""].filter(Boolean).join(" + ");
    const dansPanier = s.cart["demande-" + d.id];
    return `<article class="demandeCarte">
      <h2>${e(majuscule(d.quoi) || t("Produit demandé", "Requested product"))}${d.quantite ? " · " + e(d.quantite) : ""}</h2>
      <small>${pour}${t("demandé le ", "requested on ")}${quand(d.cree_le)}${joints ? " · " + joints : ""}</small>
      <span class="demandeEtat ${cls}">${texte}${d.statut === "trouve" && prix ? " · " + money(prix) : ""}</span>
      ${d.statut === "trouve" && prix ? `<div class="demandeActions">${dansPanier ? b("cart", t("Dans le panier ›", "In your cart ›"), "link") : b("demandePanier:" + d.id, "+ " + t("Ajouter au panier", "Add to cart"), "ajoutDemande")}<small>${t("Prix garanti 48 h", "Price held 48 h")}</small></div>` : ""}
      ${d.statut === "recherche" && !api ? b("demandeSimuler:" + d.id, t("Démo · Simuler la réponse de l’équipe", "Demo · Simulate the team’s reply"), "link") : ""}
    </article>`;
  }).join("");
  return `${heading(t("Mes demandes", "My requests"))}
    <p class="demandeIntro">${t("Les produits que vous avez demandés. Le prix vous est proposé avant tout paiement.", "Products you asked for. You get the price before any payment.")}</p>
    ${cartes || `<div class="videAccueil"><span>${icon("search")}</span><h2>${t("Aucune demande", "No requests")}</h2><p>${t("Un produit manque ? Demandez-le, nous le cherchons à Mamou.", "Something missing? Ask for it, we look for it in Mamou.")}</p></div>`}
    ${b("demander", "+ " + t("Demander un autre produit", "Request another product"), "wide soft")}`;
}
async function photoDemande(file) {
  if (!file?.size || file.size > 12000000) throw Error(t("Choisissez une photo de moins de 12 Mo.", "Choose a photo under 12 MB."));
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1280 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = img.width * k; c.height = img.height * k;
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  img.close();
  return c.toDataURL("image/jpeg", 0.78);
}
const lireDataUrl = (blob) => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(blob); });
function garderBrouillon() {
  const f = main.querySelector('form[data-action="demandeEnvoyer"]');
  if (!f) return;
  const d = Object.fromEntries(new FormData(f));
  brouillon.quoi = d.quoi ?? brouillon.quoi; brouillon.quantite = d.quantite ?? brouillon.quantite; brouillon.proche = d.proche ?? brouillon.proche;
}
function cards() {
  const rows = products
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => {
      const match =
        category === "all" ||
        category === p.rayon ||
        (category === "cart" && s.cart[p.id]) ||
        (category === "fav" && s.fav.includes(p.id));
      return (
        !p.demande &&
        match &&
        normalize(
          [p.nom, p.detail, english[p.nom], english[p.detail]].join(" "),
        ).includes(normalize(query))
      );
    });
  if (!rows.length && query && !["fav", "cart"].includes(category) && products.length) return demandeVide();
  if (!rows.length)
    return products.length
      ? `<div class="videAccueil"><span>${icon(category === "fav" ? "heart" : category === "cart" ? "cart" : "search")}</span>
          <h2>${category === "fav" ? t("Pas encore de favori", "No favourites yet") : category === "cart" ? t("Votre panier est vide", "Your cart is empty") : t("Aucun produit trouvé", "No products found")}</h2>
          <p>${category === "fav" ? t("Touchez ♡ sur un produit pour le retrouver ici.", "Tap ♡ on a product to find it here.") : category === "cart" ? t("Ajoutez du riz, de l’huile ou un pack pour votre famille.", "Add rice, oil or a pack for your family.") : t("Essayez un autre mot, par exemple « riz » ou « huile ».", "Try another word, such as “rice” or “oil”.")}</p>
          ${b("filter:all", t("Voir tous les produits", "See all products"))}</div>`
      : link("reload", t("Réessayer", "Try again"));
  const home = page === "shop" && !query;
  if (home) {
    const featured = [
      "riz-chameau-50",
      "pack-essentiel",
      "huile-20",
      "oignons-10",
    ];
    const rank = (p) =>
      featured.includes(p.id) ? featured.indexOf(p.id) : featured.length;
    rows.sort((a, b) => rank(a.p) - rank(b.p));
  }
  return (
    (home ? '<div class="selection">' : '<div class="selection catalogList">') +
    groupOffers(rows, chosenFormats)
      .slice(0, home ? 4 : rows.length)
      .map(
        ({ p, i, options }) =>
          `<article class="pick${options.length > 1 ? " adjustable" : ""}${s.cart[p.id] || options.some((o) => s.cart[o.p.id]) ? " dansPanier" : ""}">
            <button class="product" data-action="detail:${i}">${photo(p)}${poidsPastille(p)}
            <span class="pickInfo"><span>${label(p.nom)}</span>${cardDetail(p)}${prixCarte(p)}${prixUnite(p)}${economieCarte(p)}</span></button>
            <div class="pickActions">${heart(p,i)}${quantity(p,i)}</div>
            ${formatPicker(p,options)}
          </article>`,
      )
      .join("") +
    "</div>"
  );
}
const departmentArt = {
  packs: '<path fill="white" d="m5 13 15-8 15 8v16l-15 8-15-8z"/><path fill="var(--accent)" d="m20 21 15-8v16l-15 8z"/><path d="m5 13 15 8 15-8M20 21v16M12 9l15 8v6"/>',
  riz: '<path fill="white" d="M6 21c0-4 2-7 6-8 1-5 6-7 10-5 4-1 8 2 8 6 3 0 5 3 5 7Z"/><path fill="var(--accent)" d="M4 21h32c-2 9-7 13-16 13S6 30 4 21Z"/><path d="M14 35h12M14 16l2-2m4-2 2 2m2 4 2-2"/>',
  huile: '<rect x="13" y="4" width="10" height="5" rx="1" fill="var(--accent)"/><path fill="white" d="M14 9h8v3l5 5v16q0 3-3 3H12q-3 0-3-3V17l5-5Z"/><path fill="var(--accent)" d="M9 20h18v11H9zM32 9q-8 11 0 11t0-11Z"/>',
  epicerie: '<path fill="white" d="M9 24 5 10q-1-6 4-6 3 0 5 5l5 14M22 23V10h10v13"/><path d="m7 13 5-3m-4 8 5-3M24 10V6h6v4"/><path fill="var(--accent)" d="M4 18h32l-4 17H8Z"/><path d="m13 23 1 7m6-7v7m7-7-1 7"/>',
};
function departments() {
  return `<div class="departments">${Object.entries(departmentArt)
    .filter(([k]) => products.some((p) => p.rayon === k))
    .map(([k, art]) =>
      `<button data-action="department:${k}"><span><svg aria-hidden="true" width="36" height="36" viewBox="0 0 40 40" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round" stroke-linecap="round">${art}</svg></span>${sections()[k]}</button>`
    ).join("")}</div>`;
}
const city = "Mamou";
const nickname = (a) => a?.surnom?.trim() || a?.nom?.trim() || "";
function recipientLine(action = "choose") {
  const name = nickname(address);
  const label = name
    ? t("Modifier", "Edit")
    : t("Qui reçoit ?", "Who receives it?");
  // Diaspora, sur l'accueil : une seule ligne « Espagne → Maman · Mamou ».
  const voyage = !api && s.pays !== "GN" && page === "shop";
  const lieu = voyage
    ? `<span class="targetCity trajet">${drapeau(s.pays)}<span>${e(nomPays(s.pays))}</span><i aria-hidden="true">→</i>${drapeau("GN")}${name ? `<strong>${e(name)}</strong><span>·</span>` : ""}<span>${city}</span></span>`
    : `${icon("pin")}<span class="targetCity">${t("Livraison à", "Delivery to")}
    ${name ? `<strong>${e(name)}</strong><span>·</span>` : ""}<span>${city}</span></span>`;
  return `<button class="recipientLine" data-action="${action}">
    ${lieu}
    <span class="targetAction">${label}</span></button>`;
}
function chooseRecipient() {
  return heading(t("À qui livrer ?", "Who is this for?"), "shop") +
    s.people.map((a,i) => `<button class="recipientChoice" data-action="choosePerson:${i}" aria-pressed="${s.selectedPerson === i}">
      ${icon("pin")}<span><strong>${e(nickname(a))}</strong><small>${e(a.nom)} · ${e(a.quartier)}, ${city}</small></span>
      ${s.selectedPerson === i ? icon("check") : ""}</button>`).join("") +
    b("newRecipient", t("Ajouter un destinataire", "Add recipient"));
}
const demoDays = () => [3,4,5].map(n=>new Date(Date.now()+86400000*n).toISOString().slice(0,10));
let catalogueDays = [], catalogueFailed = false;
function nextSlot(days, demo=false) {
  const [first] = availableDays(days);
  if (!first) return "";
  return `<p class="nextSlot">${demo ? t("Démo · Livraison dès le ","Demo · Delivery as early as ") : t("Prochaine livraison disponible le ","Next delivery available on ")}${date(first)}</p>`;
}
function welcome() {
  return `<div class="welcome" ${query ? "hidden" : ""}>
    <section class="familyHeader">
      ${recipientLine()}
      ${nextSlot(api ? catalogueDays : demoDays(),!api)}
    </section>
    ${habitude()}
    ${departments()}</div>`;
}
// Après les produits : la vitrine du moment, puis le mode d'emploi (nouveau client seulement).
const apresProduits = () => `<div class="apresProduits">${ramadan()}${commentCaMarche()}</div>`;
function shop() {
  const home = page === "shop";
  return `<div class="lookup">${icon("search")}<input type="search" enterkeyhint="search" autocapitalize="none" autocorrect="off" spellcheck="false" aria-label="${t("Recherche", "Search")}" placeholder="${t("Chercher un produit", "Search products")}" value="${e(query)}"><button type="button" class="aideEntete" data-action="aideContact" aria-label="${t("Aide et WhatsApp", "Help and WhatsApp")}">${icon("help")}<span>${t("Aide", "Help")}</span></button></div>
 ${home ? welcome() : ""}
 ${home ? `<h1 class="pourLecteur">${t("Dokkal · courses livrées à Mamou", "Dokkal · groceries delivered in Mamou")}</h1>` : ""}<div class="section-title">${home ? `<h2>${query ? t("Résultats", "Results") : t("Les essentiels", "Essentials")}</h2>` : `<h1>${t("Produits", "Products")}</h1>`}${home && !query ? b("products", t(`Voir les ${products.filter((p) => !p.demande).length} ›`, `See all ${products.filter((p) => !p.demande).length} ›`), "link") : ""}</div>
 ${
   home
     ? ""
     : `<div class="filters">${Object.entries(sections())
         .filter(
           ([k]) =>
             ["all", "fav"].includes(k) ||
             products.some((p) => p.rayon === k),
         )
         .map(
           ([k, v]) =>
             `<button data-action="filter:${k}" aria-pressed="${category === k}">${category === k ? icon("check") : ""}${k === "fav" ? icon("heart") : ""}${v}</button>`,
         )
         .join(
           "",
         )}</div>`
 }
 ${!home && category === "fav" && s.fav.length ? b("toutAjouter", icon("cart") + t("Tout ajouter au panier", "Add all to cart"), "wide soft toutAjouter") : ""}
 <div id="results">${cards()}</div>
 ${!home && !query && category === "all" ? `<div class="demandeBas"><span>${t("Un produit manque ?", "Something missing?")}</span>${b("demander", t("Demandez-le", "Ask for it"), "link")}</div>` : ""}
 ${home && !query ? apresProduits() : ""}`;
}
// Repère provisoire : environ 100 kg de riz par personne et par an en Guinée, soit 1,65 kg par jour pour 6 personnes.
function dureeSac(p) {
  const c = contenance(p);
  if (p.rayon !== "riz" || !c || c.u !== "kg") return "";
  const semaines = Math.max(1, Math.round(c.n / 1.65 / 7));
  const duree = semaines >= 4 ? t(`environ ${Math.round(semaines / 4)} mois`, `about ${Math.round(semaines / 4)} month${semaines >= 8 ? "s" : ""}`) : t(`environ ${semaines} semaine${semaines > 1 ? "s" : ""}`, `about ${semaines} week${semaines > 1 ? "s" : ""}`);
  const sablier = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/></svg>';
  return `<div class="ligne"><span class="pastille">${sablier}</span><p><b>${t("Combien de temps il dure", "How long it lasts")}</b>${t(`Un sac de ${c.n} kg nourrit une famille de 6 personnes ${duree}.`, `A ${c.n} kg bag feeds a family of 6 for ${duree}.`)}</p></div>`;
}
// Fiche courte : à quoi sert le produit, et à qui il faut faire attention.
function fiche(p) {
  const f = fiches[p.id];
  if (!f) return "";
  const x = (pair) => e(t(pair[0], pair[1]));
  const feuille = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19c0-8 6-13 14-14-1 8-6 14-14 14Zm0 0 7-7"/></svg>';
  const coeur = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/></svg>';
  return `<section class="fiche" aria-label="${t("Bon à savoir", "Good to know")}">
  <h3>${t("Bon à savoir", "Good to know")}</h3>
  <div class="ligne"><span class="pastille">${feuille}</span><p><b>${t("À quoi il sert", "What it’s for")}</b>${x(f.usage)}</p></div>
  ${dureeSac(p)}
  <div class="ligne sante"><span class="pastille">${coeur}</span><p><b>${t("Santé", "Health")}</b>${x(f.sante)}</p></div>
  <small>${x(avertissement)}</small>
</section>`;
}
function related(p) {
  const variants = optionsFor(p.id, products.map((p,i) => ({p,i})));
  const alternatives = products
    .map((v, i) => ({ v, i }))
    .filter(({ v }) => v.rayon === p.rayon && v.id !== p.id && !variants.some(row => row.p.id === v.id))
    .slice(0, 3);
  if (!alternatives.length) return "";
  return (
    "<h2>" +
    t("Dans le même rayon", "In this category") +
    "</h2>" +
    alternatives
      .map(({ v, i }) =>
        b(
          "related:" + i,
          photo(v) +
            "<span>" +
            label(v.nom) +
            "<small>" +
            label(v.detail) +
            "</small></span><strong>" +
            money(v.amount_cents) +
            "</strong>",
          "related",
        ),
      )
      .join("")
  );
}
// Ce qu'on achète vraiment avec Dokkal, rappelé sous le bouton.
const reperes = () => `<ul class="reperes">
  <li>${icon("pin")}${t("Livré à la porte à Mamou", "Delivered to the door in Mamou")}</li>
  <li>${icon("camera")}${t("Photo à la livraison", "Photo on delivery")}</li>
  <li>${icon("lock")}${t("Code secret à la livraison", "Secret code at delivery")}</li></ul>`;
// « Souvent pris avec » : ce qui complète naturellement le produit regardé.
const COMPLEMENTS = {
  riz: ["huile-5", "oignons-10", "sucre-25"],
  huile: ["riz-chameau-50", "oignons-10", "sel-25"],
  epicerie: ["riz-chameau-50", "huile-5"],
  packs: ["oignons-10", "huile-tournesol-5", "sel-25"],
};
function avec(p) {
  const ids = (COMPLEMENTS[p.rayon] || []).filter((id) => id !== p.id);
  const items = ids.map((id) => ({ v: products.find((x) => x.id === id), i: products.findIndex((x) => x.id === id) })).filter((x) => x.v).slice(0, 3);
  if (!items.length) return "";
  return `<h2>${t("Souvent pris avec", "Often bought with")}</h2>` + items.map(({ v, i }) =>
    b("related:" + i, photo(v) + "<span>" + label(v.nom) + "<small>" + label(v.detail) + "</small></span><strong>" + money(v.amount_cents) + "</strong>", "related")).join("");
}
function detail() {
  const p = products[index];
  return (
    heading(label(p.nom), "backList") +
    `<article class="detail">${heart(p, index)}<div class="detailPhoto">${photo(p)}${poidsPastille(p)}</div><p>${label(p.detail)}</p>${formatPicker(p, optionsFor(p.id, products.map((p,i) => ({p,i}))))}${prixDetail(p)}${livraisonPrevue()}${quantity(p, index)}${reperes()}${(p.compris || []).length ? `<div class="compris">${p.compris.map((k) => "<p>✓ " + label(k) + "</p>").join("")}</div>` : ""}${fiche(p)}</article>` +
    avec(p) +
    (total() ? link("cart", t("Voir le panier", "View cart")) : "") +
    related(p) +
    `<div class="barreAjout" aria-hidden="true"><span><strong>${label(p.nom)}</strong><small>${contenance(p) ? contenance(p).n + " " + contenance(p).u + " · " : ""}${money(p.amount_cents)}</small></span>${quantity(p, index)}</div>`
  );
}
// « Livré le … si vous commandez aujourd'hui » : la première date de livraison ouverte.
function livraisonPrevue() {
  const [first] = availableDays(api ? catalogueDays : demoDays());
  if (!first) return "";
  const jour = new Date(first + "T12:00Z").toLocaleDateString(t("fr-FR", "en-US"), { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  return `<p class="livraisonPrevue">${icon("pin")}<span>${t("Livré dès le ", "Delivered from ")}<strong>${jour}</strong>${t(" si vous commandez aujourd’hui", " if you order today")}</span></p>`;
}
// Barre « Ajouter » collée en bas, seulement quand le bouton principal est sorti de l'écran.
let suiviAjout;
function observerAjout() {
  suiviAjout?.disconnect();
  const barre = main.querySelector(".barreAjout"), bouton = main.querySelector(".detail > .quantity");
  if (!barre || !bouton) return;
  suiviAjout = new IntersectionObserver(([entree]) => {
    const visible = !entree.isIntersecting && entree.boundingClientRect.top < 0;
    barre.classList.toggle("visible", visible);
    barre.setAttribute("aria-hidden", String(!visible));
    barre.inert = !visible;
  });
  suiviAjout.observe(bouton);
}
let removedItem, editingFormat;
function cartItem(p, i) {
  const options = optionsFor(p.id, products.map((p,i) => ({p,i})));
  const current = options.find(option => option.i === i);
  const format = current ? `<button class="cartSize" data-action="cartSize:${i}" aria-expanded="${editingFormat === i}">
    ${current.size}${current.kind ? " · " + current.kind : ""} ${icon("chevron")}</button>` : cardDetail(p);
  return `<article class="basket">
    ${photo(p)}
    <div class="cartInfo"><h3>${label(p.nom)}</h3>${format}</div>
    <button class="removeItem" data-action="removeItem:${i}" aria-label="${t("Supprimer","Remove")} ${label(p.nom)} · ${label(p.detail)}">
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></svg>
    </button>
    ${editingFormat !== i ? "" : `<div class="cartOptions">${options.map(({p:v,i:j,size,kind}) =>
      `<button data-action="swap:${i}:${j}" aria-pressed="${i === j}">${size} ${kind || ""}<span>${money(v.amount_cents)}</span></button>`).join("")}</div>`}
    <div class="row">${quantity(p,i)}<div class="cartPrice"><strong>${money(s.cart[p.id]*p.amount_cents)}</strong>
    ${s.cart[p.id] > 1 ? `<small>${money(p.amount_cents)}${t(" l’unité"," each")}</small>` : ""}</div></div>
  </article>`;
}
// Une seule suggestion, qui complète le panier sans le surcharger.
function suggestionPanier() {
  const dedans = products.filter((p) => s.cart[p.id]);
  for (const p of dedans) {
    const id = (COMPLEMENTS[p.rayon] || []).find((c) => !s.cart[c]);
    const i = products.findIndex((x) => x.id === id);
    if (i < 0) continue;
    const v = products[i];
    return `<div class="cartSuggestion"><small>${t("Souvent pris avec", "Often bought with")}</small>
      <div>${photo(v)}<span><strong>${label(v.nom)}</strong><small>${label(v.detail)}</small></span><b class="sugPrix">${money(v.amount_cents)}</b>
      <button data-action="add:${i}" aria-label="${t("Ajouter", "Add")} ${label(v.nom)}">+</button></div></div>`;
  }
  return "";
}
function cart() {
  const restoreLink = savedCart && Object.keys(savedCart).length
    ? link("restore", t("Reprendre le panier enregistré", "Restore saved cart")) : "";
  const undo = removedItem ? `<div class="cartUndo"><span role="status">${label(removedItem.p.nom)} · ${t("Retiré","Removed")}</span>${b("undoItem",t("Annuler","Undo"),"link")}</div>` : "";
  const heading = `<h1>${t("Mon panier","My cart")}</h1>${restoreLink}${undo}`;
  if (!total()) return heading + `<div class="emptyCart">
    <svg width="128" height="112" viewBox="0 0 128 112" aria-hidden="true">
      <circle cx="64" cy="56" r="54" fill="var(--accent)"/>
      <g stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="white">
        <path d="M27 32h12l10 43h41M43 45h57l-7 22H47"/>
        <circle cx="55" cy="85" r="4"/><circle cx="85" cy="85" r="4"/>
        <path d="M69 37C42 22 65 14 69 24C76 14 95 23 69 37Z" fill="var(--brand)" stroke-width="2"/>
      </g>
    </svg>
    <h2>${t("Votre panier est vide","Your cart is empty")}</h2>
    <p>${t("Faites plaisir à vos proches en quelques gestes.","Treat your loved ones in just a few taps.")}</p>
    ${b("products",t("Choisir mes courses","Choose my groceries"))}
    ${(() => { const k = s.orders.findIndex((o) => o.status !== "cancelled" && Object.keys(o.items || {}).length); return k < 0 ? "" : b("repeat:" + k, icon("refresh") + t("Recommander comme la dernière fois", "Reorder like last time"), "wide soft recommander"); })()}</div>
    ${suggestionDepart()}`;
  const name = nickname(address);
  const zone = zones.find(z => z.district === address.quartier);
  const fee = zone?.fee_cents ?? Math.min(...zones.map(z => z.fee_cents));
  const fixedFee = zone || zones.every(z=>z.fee_cents===fee);
  return heading + (name ? recipientLine("address") : "") +
    products.map((p,i) => s.cart[p.id] ? cartItem(p,i) : "").join("") +
    suggestionPanier() +
    `<section class="cartSummary">
      <div class="row">${t("Sous-total","Subtotal")}<span>${money(total())}</span></div>
      ${zones.length ? (fixedFee
        ? `<div class="row livraisonLigne">${t("Livraison à la porte, à Mamou","Door delivery in Mamou")}<span class="${fee ? "" : "offerte"}">${fee ? money(fee) : icon("check") + t("Offerte","Free")}</span></div>
      <div class="row cartTotal">${t("Total","Total")}<strong>${money(total()+fee)}</strong></div>
      <small class="prixFinal">${t("Prix final, livraison comprise.","Final price, delivery included.")}</small>`
        : `<div class="row">${t("Livraison à Mamou dès","Delivery to Mamou from")}<span>${money(fee)}</span></div>
      <div class="row cartTotal">${t("Total estimé à partir de","Estimated total from")}<strong>${money(total()+fee)}</strong></div>
      <small>${t("Le devis confirmera le total selon le quartier.","The quote will confirm the total for the district.")}</small>`) : t("Aucun quartier ouvert.","No open districts.")}
    </section>
    ${zones.length ? b("address", name ? t("Continuer","Continue") : t("Choisir le destinataire","Select recipient")) : ""}
    ${link("products", t("Continuer mes achats", "Keep shopping"))}`;
}
import { localPhone, recipientFields } from "./checkout.js";
const personFields = (a) =>
  recipientFields(
    {
      t,
      field,
      e,
      select,
      zones: zones.map((z) => ({ ...z, price: z.fee_cents===0 ? t("Livraison incluse","Delivery included") : money(z.fee_cents) })),
    },
    a,
  );
const local = () =>
  "<p>" +
  t(
    "Données fictives uniquement. Enregistrement local dans cet onglet.",
    "Fictional data only. Saved locally in this tab.",
  ) +
  "</p>";
function people() {
  const title = heading(t("Mes destinataires", "My recipients"));
  const add = b("edit:-1",t("+ Ajouter un destinataire","+ Add recipient"), "wide soft");
  if (!s.people.length) return title + `<div class="emptyCart emptyPeople">
    <svg width="128" height="112" viewBox="0 0 128 112" aria-hidden="true">
      <circle cx="64" cy="56" r="54" fill="var(--accent)"/>
      <g stroke="currentColor" stroke-width="3.2" stroke-linecap="round" fill="white">
        <circle cx="48" cy="47" r="13"/><circle cx="83" cy="53" r="10"/>
        <path d="M69 83a16 16 0 0 1 32 0M25 83a23 21 0 0 1 46 0"/>
        <path fill="currentColor" stroke-width="1" d="M70 34C47 20 67 11 70 22C77 12 92 22 70 34Z"/>
      </g>
    </svg>
    <h2>${t("Enregistrez vos destinataires","Save your recipients")}</h2>
    <p>${t("Enregistrez leurs coordonnées pour leur envoyer des courses plus facilement.","Save their details to send groceries more easily.")}</p>
    ${add}</div>`;
  return title + s.people.map((a,i) => {
    const nom = nickname(a), parDefaut = s.defaultPerson === i;
    return `<article class="procheFiche">
      <div class="procheTete"><span class="initiales">${e((nom || "?").slice(0,1).toUpperCase())}</span>
        <div><h2>${e(nom)}${parDefaut ? `<span class="parDefaut">★ ${t("Par défaut","Default")}</span>` : ""}</h2><small>${e(a.nom)}</small></div>
        <div class="procheIcones">
          <button type="button" data-action="edit:${i}" aria-label="${t("Modifier","Edit")} ${e(nom)}">${icon("edit")}</button>
          <button type="button" data-action="remove:${i}" aria-label="${t("Supprimer","Delete")} ${e(nom)}">${icon("trash")}</button>
        </div></div>
      <p class="procheAdresse"><span>${icon("pin")}${city} · ${e(a.quartier)}${a.repere ? " · " + e(a.repere) : ""}</span>
        <span>${icon("phone")}+224 ${e(localPhone(a.tel).replace(/^(...)(..)(..)(..)$/, "$1 $2 $3 $4"))}</span></p>
      ${b("commanderPour:"+i, t("Commander pour ","Order for ") + e(nom), "wide")}
      ${parDefaut ? "" : b("defaultPerson:"+i, t("Choisir par défaut","Set as default"), "link")}
    </article>`;
  }).join("") + add;
}
function addressPage() {
  return (
    `<h1>${t("Votre destinataire", "Your recipient")}</h1>` +
    local() +
    (s.people.length ? `<div class="prochesCartes">${s.people.map((p, i) =>
      `<button type="button" class="procheCarte" data-action="pick:${i}"><span class="initiales">${e((nickname(p) || "?").slice(0, 1).toUpperCase())}</span><span><strong>${e(nickname(p))}</strong><small>${e(p.nom)} · ${e(p.quartier)}</small></span>${icon("chevron")}</button>`).join("")}</div>
      <p class="ouNouveau">${t("ou un nouveau destinataire :", "or a new recipient:")}</p>` : "") +
    form(
      "estimate",
      personFields(address) +
        check(
          "surprise",
          t(
            "Surprise · Masquer mon nom, le contenu et le prix avant la remise",
            "Surprise · Hide my name, contents and price before delivery",
          ),
          address.surprise,
        ) +
        check(
          "save",
          t(
            "Enregistrer ce destinataire pour la prochaine fois",
            "Save this recipient for next time",
          ),
          true,
        ),
      t("Voir le récapitulatif", "See summary"),
    ) +
    `<p class="rassure">${icon("phone")}${t("Nous l’appellerons avant d’arriver.", "We will call them before arriving.")}</p>`
  );
}
const summary = (items) =>
  Object.entries(items)
    .map(([id, n]) => {
      const p = products.find((p) => p.id === id);
      return (
        "<p>" +
        e(n?.quantity ?? n) +
        " × " +
        (p ? label(p.nom) + " · " + label(p.detail) : e(id)) +
        "</p>"
      );
    })
    .join("");
function review() {
  const fee = api ? 0 : zones.find(z=>z.district===address.quartier)?.fee_cents || 0;
  const nom = nickname(address);
  const tel = String(address.tel || "").replace(/^(\d{3})(\d{2})(\d{2})(\d{2})$/, "$1 $2 $3 $4");
  const jour = (d) => new Date(String(d).slice(0,10) + "T12:00Z").toLocaleDateString(t("fr-FR","en-US"), { weekday:"short", day:"numeric", month:"short", timeZone:"UTC" });
  return (
    `<h1>${t("Vérifier et payer", "Review and pay")}</h1>
    <article class="recapCommande">
      <div class="recapDestinataire"><span class="initiales">${e((nom || "?").slice(0,1).toUpperCase())}</span>
        <div><strong>${e(nom)}</strong>${nom !== address.nom ? `<small>${e(address.nom)}</small>` : ""}
        <small>${e(address.quartier)} · ${e(tel)}${address.repere ? " · " + e(address.repere) : ""}</small>
        ${address.surprise ? `<small class="surpriseTag">🎁 ${t("Surprise","Surprise")}</small>` : ""}</div>
        ${b("address", t("Modifier","Edit"), "link")}</div>
      ${summary(s.cart)}
      ${api ? "" : `<div class="row livraisonLigne">${t("Livraison à la porte","Door delivery")}<span class="${fee ? "" : "offerte"}">${fee ? money(fee) : icon("check") + t("Offerte","Free")}</span></div>`}
      <div class="row checkoutSum">${t("Total","Total")}<strong>${money(quote.quote.total_cents)}</strong></div>
      <small class="prixFinal">${t("Prix final, livraison comprise.","Final price, delivery included.")}</small>
    </article>` +
    form(
      "reserve",
      `<fieldset class="choixDate"><legend>${t("Jour de livraison", "Delivery day")}</legend><div class="pastilles">${quote.dates.map((d, i) =>
        `<label class="pastilleChoix"><input type="radio" name="jour" value="${e(d)}" ${i === 0 ? "checked" : ""}><span>${jour(d)}</span></label>`).join("")}</div></fieldset>` +
        consent((api ? t("Je confirme ma commande et j’accepte les ", "I confirm my order and accept the ") : t("Je confirme ma commande (test, aucun débit) et j’accepte les ", "I confirm my order (test, no charge) and accept the ")) + lienDoc("conditions", t("conditions de vente", "terms of sale")) + "."),
      t("Confirmer et payer · ", "Confirm and pay · ") + money(quote.quote.total_cents),
    )
  );
}
const caseText = (v) => e(cases.statuts[v]?.[t(0, 1)] || v);
const delivered = (o) => ["completed", "delivered"].includes(o.status);
const amount = (o) => money(o.total_cents, o.currency || "USD");
let orderFilter = "all";
const closedOrder = o => delivered(o) || o.status === "cancelled";
function orderBadge(o) {
  const text = o.status === "preparing" ? t("En préparation","Packing")
    : o.status === "in_delivery" ? t("En livraison","Out for delivery") : status(o.status);
  return `<span class="orderBadge" data-state="${e(o.status)}">${delivered(o) ? icon("check") : ""}${text}</span>`;
}
function orderDate(o) {
  if (delivered(o) && typeof o.remise==="string" && Number.isFinite(Date.parse(o.remise))) {
    const timed = /T\d{2}:\d{2}.*(Z|[+-]\d{2}:?\d{2})$/.test(o.remise);
    const time = timed ? new Date(o.remise).toLocaleTimeString(t("fr-FR","en-US"),{timeZone:"Africa/Conakry",hour:"2-digit",minute:"2-digit"}) : "";
    return t("Livrée le ", "Delivered on ") + date(o.remise) + (time ? " · "+time+t(" (Guinée)"," (Guinea)") : "");
  }
  if (!o.due_on || o.status === "cancelled") return "";
  const prefix = delivered(o) || o.retard ? t("Date prévue initialement : ", "Originally scheduled for ")
    : o.status === "awaiting_payment" ? t("Date choisie : ", "Selected date: ")
    : t("Livraison prévue le ", "Expected delivery on ");
  const day = new Date(o.due_on.slice(0,10) + "T12:00Z");
  return prefix + day.toLocaleDateString(t("fr-FR","en-US"), {day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
}
// Une commande à payer reste réservée 24 h ; ensuite elle expire (en démo ici, côté serveur en pilote).
const aPayer = (o) => o.status === "awaiting_payment" && o.paiement !== "a_la_livraison";
const echeance = (o) => (o.cree_le ? Date.parse(o.cree_le) + 86400000 : NaN);
const expiree = (o) => aPayer(o) && echeance(o) < Date.now();
function expirerImpayees() {
  if (api) return;
  for (const o of s.orders) if (expiree(o)) { o.status = "cancelled"; o.expiree = true; }
}
function avantLe(o) {
  const fin = echeance(o);
  if (!Number.isFinite(fin)) return "";
  const d = new Date(fin), auj = new Date();
  const demain = new Date(auj.getTime() + 86400000);
  const mm = String(d.getMinutes()).padStart(2, "0");
  const heure = s.lang === "fr" ? `${d.getHours()}\u00a0h${mm === "00" ? "" : "\u00a0" + mm}` : d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const jour = d.toDateString() === auj.toDateString() ? t("aujourd’hui", "today")
    : d.toDateString() === demain.toDateString() ? t("demain", "tomorrow")
    : d.toLocaleDateString(t("fr-FR", "en-US"), { day: "numeric", month: "short" });
  return `${jour}\u00a0${heure}`;
}
// Ce que le client veut savoir d'abord : le fait du moment, en clair.
function titreCommande(o) {
  const jour = (d) => new Date(String(d).slice(0, 10) + "T12:00Z").toLocaleDateString(t("fr-FR", "en-US"), { day: "numeric", month: "short", timeZone: "UTC" });
  if (o.status === "cancelled") return o.expiree ? t("Non payée, annulée", "Not paid, cancelled") : t("Commande annulée", "Order cancelled");
  if (delivered(o)) return o.remise ? t("Livrée le ", "Delivered on ") + jour(o.remise) : t("Livrée", "Delivered");
  if (o.status === "awaiting_payment") return o.paiement === "a_la_livraison" ? t("Paiement à la livraison", "Pay on delivery") : avantLe(o) ? t("À payer avant ", "Pay before ") + avantLe(o) : t("À payer pour confirmer", "Pay to confirm");
  if (o.status === "in_delivery") return t("En route vers Mamou", "On its way in Mamou");
  return o.due_on ? t("Arrivée prévue le ", "Arriving on ") + jour(o.due_on) : t("En préparation", "Being prepared");
}
function orderOverview(o, detail = false) {
  const who = nickname(o.person);
  const lines = Object.entries(o.items || {});
  const product = products.find(p => p.id === lines[0]?.[0]);
  const c = product && contenance(product);
  const preview = product ? `${label(product.nom)}${c ? " " + c.n + " " + c.u : ""}${lines.length > 1 ? " · +" + (lines.length - 1) + t(" article(s)", " item(s)") : ""}` : "";
  return `<div class="orderMeta">${orderBadge(o)}<span class="orderNumero">${e(o.number)}</span></div>
    <div class="orderOverview">
      ${product ? photo(product) : `<span class="orderParcel">${icon("orders")}</span>`}
      <div><h2>${detail ? (who ? e(who) + " · " + city : t("Commande ", "Order ") + e(o.number)) : titreCommande(o)}</h2>
      ${detail && o.person?.quartier ? `<small>${e(o.person.nom)} · ${e(o.person.quartier)}</small>` : ""}
      ${!detail && who ? `<small>${t("Pour ", "For ")}${e(who)} · ${city}</small>` : ""}
      ${!detail && preview ? `<small>${preview}</small>` : ""}
      <strong>${amount(o)}</strong>${!detail && o.cree_le ? `<small class="commandeLe">${t("Commandé le ", "Ordered on ")}${date(o.cree_le)}</small>` : ""}</div>
    </div>${detail ? "" : miniEtapes(o)}`;
}
// Avancement en 4 temps, lisible sans ouvrir la commande.
function miniEtapes(o) {
  const rang = { confirmed: 1, purchasing: 2, preparing: 2, in_delivery: 3 }[o.status];
  if (!rang) return "";
  const noms = [t("Confirmée", "Confirmed"), t("Achats", "Shopping"), t("En route", "On the way"), t("Livrée", "Delivered")];
  return `<ol class="miniEtapes" aria-label="${t("Avancement", "Progress")}">${noms.map((n, k) => `<li class="${k < rang ? "fait" : ""}" ${k === rang - 1 ? 'aria-current="step"' : ""}><span></span>${n}</li>`).join("")}</ol>`;
}
// Une première commande à deux gestes : le Pack Ramadan en saison, sinon le Riz Chameau 50 kg.
function suggestionDepart() {
  const id = ramadanVisible() ? "pack-ramadan" : "riz-chameau-50";
  const i = products.findIndex((p) => p.id === id);
  if (i < 0) return "";
  const p = products[i];
  return `<button type="button" class="suggestionDepart" data-action="detail:${i}">${photo(p)}
    <span><small>${id === "pack-ramadan" ? t("En ce moment", "Right now") : t("Pour commencer", "To get started")}</small><strong>${label(p.nom)}</strong>
    <em>${id === "pack-ramadan" ? t("Une seule livraison pour tout le mois", "One delivery for the whole month") : label(p.detail)}</em></span>
    <b class="sugPrix">${money(p.amount_cents)}</b></button>`;
}
let majCommandes = new Date();
function orders() {
  expirerImpayees();
  // Même aide que sur l’Accueil et Produits : un bouton « Aide » en haut, plus de bulle flottante.
  const title = `<div class="titreAide"><h1>${t("Commandes","Orders")}</h1><button type="button" class="aideEntete" data-action="aideContact" aria-label="${t("Aide et WhatsApp", "Help and WhatsApp")}">${icon("help")}<span>${t("Aide", "Help")}</span></button></div>`;
  if (!s.orders.length) return title + `<div class="emptyCart emptyOrders">
    <svg width="128" height="112" viewBox="0 0 128 112" aria-hidden="true">
      <circle cx="64" cy="56" r="54" fill="var(--accent)"/>
      <g stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" fill="white">
        <path d="M29 39 64 21l35 18v39L64 96 29 78Z"/>
        <path d="M29 39l35 18 35-18M64 57v39M46 30l36 18v11"/>
        <path fill="currentColor" stroke-width="1" d="M46 76C25 59 43 55 46 64C52 56 66 69 46 76Z"/>
      </g>
    </svg>
    <h2>${t("Aucune commande pour l’instant","No orders yet")}</h2>
    <ol class="apercuSuivi" aria-label="${t("Aperçu du suivi","Tracking preview")}">
      ${[["card", t("Payé","Paid")], ["cart", t("Acheté au marché","Bought at market")], ["moto", t("En route","On the way")], ["camera", t("Photo","Photo")]].map(([ic, txt]) => `<li><span>${icon(ic)}</span><small>${txt}</small></li>`).join("")}
    </ol>
    <p>${t("Ici, vous suivrez chaque étape, jusqu’à la photo de la livraison.","Here you will follow every step, up to the delivery photo.")}</p>
    ${b("products",t("Choisir mes courses","Choose my groceries"))}</div>
    ${suggestionDepart()}`;
  const nb = (k) => s.orders.filter((o) => k === "all" || closedOrder(o) === (k === "closed")).length;
  const filters = [["all", t("Toutes","All")],["active",t("En cours","In progress")],["closed",t("Terminées","Past orders")]].map(([k, txt]) => [k, `${txt} <span class="compte">${nb(k)}</span>`]);
  const impayees = s.orders.map((o, i) => ({ o, i })).filter(({ o }) => aPayer(o));
  const bandeau = !impayees.length ? "" : `<section class="bandeauPayer">${icon("card")}<div><strong>${impayees.length > 1 ? impayees.length + t(" commandes attendent votre paiement", " orders are waiting for payment") : t("1 commande attend votre paiement", "1 order is waiting for payment")}</strong>${avantLe(impayees[0].o) ? `<small>${t("Réservée jusqu’à ", "Held until ")}${avantLe(impayees[0].o)}</small>` : ""}</div>${b("payer:" + impayees[0].i, t("Payer ", "Pay ") + amount(impayees[0].o), "payerBandeau")}</section>`;
  const maj = `<p class="majCommandes">${t("Mis à jour à ", "Updated at ")}${majCommandes.toLocaleTimeString(t("fr-FR", "en-US"), { hour: "2-digit", minute: "2-digit" })}${api ? ` · <button class="link" data-action="orders">${t("Actualiser", "Refresh")}</button>` : ""}</p>`;
  const rows = s.orders.map((o,i)=>({o,i}))
    .filter(({o}) => orderFilter === "all" || closedOrder(o) === (orderFilter === "closed"))
    .sort((a,b) => Number(closedOrder(a.o)) - Number(closedOrder(b.o)));
  return `${title}${maj}${bandeau}
    <div class="filters orderFilters">${filters.map(([key,text]) => `<button data-action="orderFilter:${key}" aria-pressed="${orderFilter===key}">${orderFilter===key ? icon("check") : ""}${text}</button>`).join("")}</div>
    ${rows.map(({o,i}) => `<article class="orderCard ${aPayer(o) ? "aPayer" : ""}">${orderOverview(o)}
      <div class="orderActions">${aPayer(o) ? b("payer:" + i, t("Payer ", "Pay ") + amount(o), "wide soft") + (!api ? b("abandon:" + i, t("Annuler cette commande", "Cancel this order"), "link abandon") : "")
        : b("order:"+i, closedOrder(o) ? t("Détails","Details") : t("Suivre ma commande","Track my order"), closedOrder(o) ? "wide soft" : "")}
      ${delivered(o) && Object.keys(o.items || {}).length ? link("repeat:"+i,t("Commander à nouveau","Order again")) : ""}</div>
    </article>`).join("") || `<p>${orderFilter==="active" ? t("Aucune commande en cours.","No active orders.") : t("Aucune commande terminée.","No past orders.")}</p>`}
    <div class="espaceBulle" aria-hidden="true"></div>`;
}
function trackingSteps(o, stage, done, paid) {
  if (stage < 0 && !done) return "";
  const labels = [
    paid ? t("Paiement confirmé","Payment confirmed") : o.paiement === "a_la_livraison" ? t("Paiement à la livraison · Orange Money","Pay on delivery · Orange Money") : stage === 0 ? status(steps[0]) : t("Paiement","Payment"),
    t("Commande confirmée","Order confirmed"),
    stage > 2 || done ? t("Achats effectués","Shopping complete") : t("Achats","Shopping"),
    t("Préparation","Packing"), t("En livraison","Out for delivery"), t("Livrée","Delivered")
  ];
  const pictos = ["card", "document", "cart", "orders", "moto", "shop"];
  return `<ol class="orderSteps pictos">${labels.map((text,i) => {
    const complete = i === 0 ? paid : done || i < stage;
    const current = !done && i === stage && !complete;
    return `<li class="${complete ? "passed" : ""}" ${current ? 'aria-current="step"' : ""}>
      <span>${icon(pictos[i])}${complete ? `<em>${icon("check")}</em>` : ""}</span>${text}
      ${current ? `<small>${t("En cours","Current")}</small>` : ""}</li>`;
  }).join("")}</ol>`;
}
// Grand encadré d'état : l'étape en cours, en gros, avec une icône.
function etatHero(o, stage, done, message) {
  const pictos = ["card", "document", "cart", "orders", "moto", "shop"];
  const ic = o.status === "cancelled" ? "help" : done ? "check" : pictos[Math.max(0, stage)] || "orders";
  const titre = o.status === "cancelled" ? t("Commande annulée", "Order cancelled") : done ? t("Livrée", "Delivered")
    : o.status === "awaiting_payment" ? t("En attente de paiement", "Awaiting payment") : status(o.status);
  return `<section class="etatHero" data-state="${e(o.status)}"><span class="etatIcone">${icon(ic)}</span>
    <div><strong>${titre}</strong>${orderDate(o) ? `<small>${orderDate(o)}</small>` : ""}${message ? `<small class="pourQui">${message}</small>` : ""}</div>${barreSuivi(o)}</section>`;
}
// Barre en 6 morceaux sous l'état : on voit d'un coup d'œil où en est la commande.
function barreSuivi(o) {
  const a = avancement(o.status);
  if (!a) return "";
  const noms = { purchasing: t("Achats", "Shopping"), preparing: t("Préparation", "Packing"), in_delivery: t("En livraison", "Out for delivery"), delivered: t("Livrée", "Delivered") };
  return `<div class="barreSuivi"><ol aria-hidden="true">${steps.map((_, i) => `<li class="${i + 1 < a.rang ? "fait" : i + 1 === a.rang ? "enCours" : ""}"></li>`).join("")}</ol>
    <p>${t("Étape ", "Step ")}${a.rang}${t(" sur ", " of ")}${a.total} · ${t("ensuite : ", "next: ")}${noms[a.suivante]}</p></div>`;
}
// Remboursements (REMBOURSEMENTS.md, validé le 25/12/2026). En démo : dossier gardé sur le téléphone, réponse de l'équipe simulée.
// En mode réel, l'ancien « Signaler » reste en place tant que le serveur n'a pas le lot F.
let signalBrouillon = null, contestOuvert = "";
const CARTE_DEMO = "4242";
const etiquettesRb = () => ({
  demande: [t("Demande envoyée", "Request sent"), "ambre"], examen: [t("En examen", "Under review"), "ambre"],
  precision: [t("Une question pour vous", "A question for you"), "ambre"], accepte: [t("Accepté", "Accepted"), "vert"],
  envoye: [t("En cours", "In progress"), "ambre"], rembourse: [t("Remboursé", "Refunded"), "vert"],
  refuse: [t("Refusé", "Declined"), "rose"], conteste: [t("Contestation en cours", "Appeal in progress"), "lilas"],
  remplace: [t("Nouvelle livraison", "Redelivery"), "vert"], echec: [t("Problème de versement", "Payout problem"), "rose"],
  litige: [t("Litige bancaire en cours", "Bank dispute open"), "gris"],
});
const quandRb = (iso) => iso ? new Date(iso).toLocaleString(t("fr-FR", "en-US"), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).replace(/ à |, /, " · ") : "";
// Un pack est détaillé produit par produit : le client coche celui qui pose problème.
// Le prix du pack est réparti au prorata des prix à l'unité (repartirPack), au centime près.
function lignesCommande(o) {
  const cat = api ? products : demoProducts(o.currency || s.iso);
  return Object.entries(o.items || {}).flatMap(([id, q]) => {
    const p = cat.find((x) => x.id === id), quantite = Number(q?.quantity ?? q) || 0;
    if (!p || !quantite) return [];
    const composants = (p.contenu || []).map((cid) => cat.find((x) => x.id === cid));
    if (!composants.length || composants.some((c) => !c)) return [{ id, quantite, prix_cents: p.amount_cents, p }];
    const parts = repartirPack(p.amount_cents, composants.map((c) => ({ prix: c.amount_cents })));
    return composants.map((c, k) => ({ id: id + ">" + c.id, quantite, prix_cents: parts[k], p: c, pack: p }));
  });
}
const idProduit = (id) => String(id).split(">").pop();
function argentCommande(o) {
  const dossiers = (o.remboursements || []).filter((r) => r.evenements);
  const somme = (etats) => dossiers.filter((r) => etats.includes(r.statut)).reduce((n, r) => n + r.montant_cents, 0);
  const paye = o.total_cents || 0, rembourse = somme(["rembourse"]), enCours = somme(["accepte", "envoye"]);
  return { paye, rembourse, enCours, reste: Math.max(0, paye - rembourse - enCours), dossiers };
}
function estimationSignal(o) {
  const lignes = lignesCommande(o);
  const articles = lignes.reduce((n, l) => n + l.prix_cents * l.quantite, 0);
  const remise = Number(o.remise_cents) || 0;
  const r = estimer({ lignes, remise_cents: remise, choix: signalBrouillon?.choix || {}, livraison_cents: Math.max(0, (o.total_cents || 0) + remise - articles) });
  const { paye, rembourse, enCours } = argentCommande(o);
  return { ...r, total_cents: Math.min(r.total_cents, remboursable(paye, rembourse, enCours)), lignes };
}
const limiteSignal = (o) => typeof o.remise === "string" && Number.isFinite(Date.parse(o.remise)) ? new Date(Date.parse(o.remise) + 48 * 3600e3) : null;
// Quantités déjà couvertes par un dossier ouvert ou accordé : pas de doublon sur le même article.
function dejaDemande(o, id) {
  return (o.remboursements || []).filter((r) => r.evenements && r.statut !== "refuse").reduce((n, r) => n + (r.lignes.find((l) => l.id === id)?.quantite || 0), 0);
}
function signalerPage() {
  const o = s.orders[index];
  if (!o || !signalBrouillon) return heading(t("Signaler un problème", "Report a problem"), "order");
  const { detail, total_cents, lignes } = estimationSignal(o);
  const limite = limiteSignal(o);
  const motifs = ["missing", "damaged", "wrong", "other"];
  const nb = Object.values(signalBrouillon.choix).reduce((n, q) => n + q, 0);
  const pret = nb > 0 && signalBrouillon.motif;
  const reponse = new Date(Date.now() + 24 * 3600e3).toLocaleString(t("fr-FR", "en-US"), { weekday: "long", hour: "2-digit", minute: "2-digit" });
  const packsVus = new Set();
  const articles = lignes.map((l) => {
    let tete = "";
    if (l.pack && !packsVus.has(l.pack.id)) {
      packsVus.add(l.pack.id);
      const membres = lignes.filter((x) => x.pack?.id === l.pack.id);
      const tous = membres.every((x) => signalBrouillon.choix[x.id] || x.quantite - dejaDemande(o, x.id) <= 0);
      tete = `<div class="rbPack">${photo(l.pack)}<span><strong>${label(l.pack.nom)}</strong><small>${membres.length} ${t("produits", "items")} · ${l.quantite} × ${money(l.pack.amount_cents, o.currency)} · ${t("cochez seulement ce qui pose problème", "tick only what is wrong")}</small></span>${b("rbPack:" + l.pack.id, tous ? t("Aucun", "None") : t("Tout le pack", "Whole pack"), "link")}</div>`;
    }
    return tete + ligneArticle(l);
  }).join("");
  function ligneArticle(l) {
    const libre = l.quantite - dejaDemande(o, l.id);
    const q = signalBrouillon.choix[l.id] || 0;
    if (libre <= 0) return `<div class="rbArticle bloque${l.pack ? " dansPack" : ""}">${photo(l.p)}<span><strong>${label(l.p.nom)}</strong><small>${t("Déjà dans un dossier", "Already in a request")}</small></span></div>`;
    return `<div class="rbArticle${q ? " choisi" : ""}${l.pack ? " dansPack" : ""}"><button type="button" class="rbCase" data-action="rbArticle:${l.id}" aria-pressed="${!!q}" aria-label="${label(l.p.nom)}">${q ? icon("check") : ""}</button>${photo(l.p)}
      <span><strong>${label(l.p.nom)}</strong><small>${label(l.p.detail)} · ${l.pack ? t("valeur dans le pack : ", "value in the pack: ") + money(l.prix_cents, o.currency) + (l.quantite > 1 ? " × " + l.quantite : "") : l.quantite + " × " + money(l.prix_cents, o.currency)}${libre < l.quantite ? t(` · ${libre} encore à signaler`, ` · ${libre} left to report`) : ""}</small></span>
      ${q && libre > 1 ? `<span class="rbQte"><button type="button" data-action="rbQte:${l.id}~-1" aria-label="${t("Moins", "Less")}">−</button><em>${q} / ${libre}</em><button type="button" data-action="rbQte:${l.id}~1" aria-label="${t("Plus", "More")}">+</button></span>` : ""}</div>`;
  }
  const calcul = detail.length ? `<details class="rbCalcul"><summary>${t("Comment c’est calculé ?", "How is this calculated?")}</summary><dl>${detail.map((d) => {
    const l = lignes.find((x) => x.id === d.id);
    return `<dt>${d.quantite} × ${label(l.p.nom)}${l.pack ? ` <small>(${label(l.pack.nom)})</small>` : ""}</dt><dd>${money(d.prix_cents, o.currency)}</dd>${d.part_remise_cents ? `<dt>${t("Part de la remise", "Share of the discount")}</dt><dd>− ${money(d.part_remise_cents, o.currency)}</dd>` : ""}`;
  }).join("")}<dt><strong>${t("Total", "Total")}</strong></dt><dd><strong>${money(total_cents, o.currency)}</strong></dd></dl><p>${t("Les frais de paiement restent à la charge de Dokkal.", "Payment fees are paid by Dokkal.")}</p></details>` : "";
  const livrer = signalBrouillon.souhait === "livrer";
  return `${heading(t("Signaler un problème", "Report a problem"), "order")}
    <p class="rbSous">${t("Commande ", "Order ")}${e(o.number)}${limite ? t(" · vous avez jusqu’au ", " · you have until ") + quandRb(limite.toISOString()) : ""}</p>
    <h2 class="rbEtape"><i>1</i>${t("Quels articles ?", "Which items?")}</h2>${articles}
    <h2 class="rbEtape"><i>2</i>${t("Que s’est-il passé ?", "What happened?")}</h2>
    <div class="rbMotifs">${motifs.map((m) => `<button type="button" data-action="rbMotif:${m}" aria-pressed="${signalBrouillon.motif === m}">${e(cases.motifs[m]?.[t(0, 1)] || m)}</button>`).join("")}</div>
    <h2 class="rbEtape"><i>3</i>${t("Une photo", "A photo")} <small>${t("facultatif", "optional")}</small></h2>
    ${signalBrouillon.photo ? `<div class="demandeJoint"><img src="${signalBrouillon.photo}" alt=""><span>${t("Photo ajoutée", "Photo added")}</span>${b("rbSansPhoto", t("Retirer", "Remove"), "link")}</div>`
      : `<label class="demandeMedia rbPhoto">${icon("camera")}<span>${t("Ajouter une photo (celle de votre proche aussi)", "Add a photo (your relative’s works too)")}</span><input type="file" name="rbPhoto" accept="image/*" hidden></label>`}
    <label class="rbDetail">${t("Un mot pour l’équipe (facultatif)", "A note for the team (optional)")}<input name="rbDetail" maxlength="300" autocomplete="off" autocapitalize="sentences" value="${e(signalBrouillon.detail)}" placeholder="${t("La bouteille fuit", "The bottle is leaking")}"></label>
    <div class="rbPied">
      <div class="rbChoix" role="group" aria-label="${t("Ce que vous préférez", "What you prefer")}">${b("rbSouhait:rembourser", t("Me rembourser", "Refund me"), livrer ? "" : "on")}${b("rbSouhait:livrer", t("Nouvelle livraison", "Redeliver"), livrer ? "on" : "")}</div>
      ${livrer ? `<p class="rbEstim"><span>${t("Nous relivrons les articles choisis, sans frais.", "We redeliver the chosen items, free of charge.")}</span></p>`
        : `<p class="rbEstim"><span><small>${t("Vous serez remboursé de", "You will be refunded")}</small><strong class="rbMontant">${money(total_cents, o.currency)}</strong></span><small>${t("sur votre carte •••• ", "to your card •••• ")}${CARTE_DEMO}</small></p>${calcul}`}
      <button type="button" class="wide" data-action="rbEnvoyer" ${pret ? "" : "disabled"}>${t("Envoyer ma demande", "Send my request")}</button>
      <small class="rbNote">${pret ? t("Réponse avant ", "Reply before ") + reponse + t(" · Aucun frais", " · No fees") : t("Choisissez au moins un article et ce qui s’est passé.", "Choose at least one item and what happened.")}</small>
      ${api ? "" : `<small class="demoNote">${t("Démo : aucun remboursement réel, la réponse de l’équipe est simulée.", "Demo: no real refund, the team’s reply is simulated.")}</small>`}
    </div>`;
}
function resumeArgent(o) {
  const { paye, rembourse, enCours, reste, dossiers } = argentCommande(o);
  if (!dossiers.length) return "";
  const pc = (n) => paye ? Math.round((n / paye) * 1000) / 10 : 0;
  return `<section class="rbArgent" aria-label="${t("Argent de la commande", "Order money")}"><dl>
    <div><dt>${t("Payé", "Paid")}</dt><dd>${money(paye, o.currency)}</dd></div>
    ${rembourse ? `<div class="ok"><dt>${t("Remboursé", "Refunded")}</dt><dd>${money(rembourse, o.currency)}</dd></div>` : ""}
    ${enCours ? `<div class="en"><dt>${t("En cours", "In progress")}</dt><dd>${money(enCours, o.currency)}</dd></div>` : ""}
    <div><dt>${t("Reste", "Remaining")}</dt><dd>${money(reste, o.currency)}</dd></div></dl>
    <div class="rbJauge" aria-hidden="true"><i class="reste" style="width:${pc(reste)}%"></i><i class="cours" style="width:${pc(enCours)}%"></i><i class="rend" style="width:${pc(rembourse)}%"></i></div></section>`;
}
function texteEtape(r, ev, o, actuel) {
  const m = money(r.montant_cents, o.currency);
  return {
    demande: [t("Demande envoyée", "Request sent"), actuel ? t("Notre équipe vous répond avant ", "Our team replies before ") + quandRb(r.limite_reponse) + "." : ""],
    examen: [t("En examen", "Under review"), actuel ? t("Une personne de l’équipe regarde votre dossier.", "Someone from the team is looking at your request.") : ""],
    accepte: [r.souhait === "livrer" ? t("Accepté", "Accepted") : t("Accepté · ", "Accepted · ") + m, ""],
    envoye: [t("En cours vers votre carte •••• ", "On its way to your card •••• ") + (r.carte || CARTE_DEMO), actuel ? t("L’ordre est parti. L’argent apparaît en général sous 5 à 10 jours ouvrés, selon votre banque.", "The refund is on its way. It usually shows within 5 to 10 business days, depending on your bank.") : ""],
    rembourse: [t("Remboursé · ", "Refunded · ") + m, ""],
    refuse: [t("Refusé", "Declined"), ""],
    conteste: [t("Contestation envoyée", "Appeal sent"), actuel ? t("Une autre personne relit votre dossier. Réponse sous 24 h.", "Someone else reviews your request. Reply within 24 h.") : ""],
    remplace: [t("Nouvelle livraison prévue", "Redelivery planned"), actuel ? t("Nous vous prévenons du jour de livraison.", "We will tell you the delivery day.") : ""],
    echec: [t("Problème de versement", "Payout problem"), t("Votre banque a refusé le versement. Nous vous contactons.", "Your bank declined the payout. We will contact you.")],
  }[ev.statut] || [ev.statut, ""];
}
function dossierRemboursement(r, o) {
  const [etat, coul] = etiquettesRb()[r.statut] || [r.statut, "gris"];
  const finaux = ["rembourse", "remplace", "refuse", "echec"];
  const chemin = r.souhait === "livrer" ? ["demande", "accepte", "remplace"] : ["demande", "accepte", "envoye", "rembourse"];
  const vus = new Set(r.evenements.map((v) => v.statut));
  const futurs = chemin.includes(r.statut) ? chemin.filter((x) => !vus.has(x) && chemin.indexOf(x) > chemin.indexOf(r.statut)).slice(-1) : [];
  const frise = r.evenements.map((v, k) => {
    const actuel = k === r.evenements.length - 1 && !finaux.includes(v.statut);
    const [titre, aide] = texteEtape(r, v, o, actuel);
    return `<li class="${actuel ? "enCours" : v.statut === "refuse" || v.statut === "echec" ? "nonFait" : "fait"}"><span class="rond">${actuel ? "" : icon(v.statut === "refuse" || v.statut === "echec" ? "close" : "check")}</span><h4>${titre}</h4><time>${quandRb(v.le)}</time>${aide ? `<p>${aide}</p>` : ""}${v.message ? `<blockquote>« ${e(v.message)} »<small>${t("L’équipe Dokkal", "The Dokkal team")}</small></blockquote>` : ""}</li>`;
  }).join("") + futurs.map((f) => `<li class="avenir"><span class="rond"></span><h4>${f === "rembourse" ? t("Remboursé", "Refunded") : f === "remplace" ? t("Nouvelle livraison", "Redelivery") : t("Accepté", "Accepted")}</h4><p>${t("Nous vous prévenons dès que c’est fait.", "We will let you know as soon as it’s done.")}</p></li>`).join("");
  const lignes = r.lignes.map((l) => `<div class="rbLigne">${photo(products.find((x) => x.id === idProduit(l.id)) || {})}<span>${l.quantite} × ${label(l.nom)}${l.pack ? `<small>${t("du ", "from ")}${label(l.pack)}</small>` : ""}<small>${e(cases.motifs[r.motif]?.[t(0, 1)] || "")}${r.photo ? t(" · photo jointe", " · photo attached") : ""}</small></span>${r.souhait === "livrer" ? "" : `<b>${money(l.montant_cents, o.currency)}</b>`}</div>`).join("");
  const remise = typeof o.remise === "string" ? quandRb(o.remise) : "";
  const refus = r.statut !== "refuse" && r.statut !== "conteste" ? "" : `<div class="rbMotif"><h5>${t("Motif : ", "Reason: ")}${e(r.motif_refus)}</h5><p>${e(r.message_equipe)}</p></div>
    <div class="rbPreuves"><span>${icon("check")}<span>${t("Code vérifié", "Code verified")}<small>${remise || t("à la remise", "at handover")}</small></span></span><span>${icon("camera")}<span>${t("Photo de remise", "Handover photo")}<small>${t("avec l’accord du proche", "with the relative’s consent")}</small></span></span></div>
    ${r.statut === "refuse" && !r.conteste ? (contestOuvert === r.id
      ? form("rbContester", `<label>${t("Ce qui nous a échappé", "What we missed")}<textarea name="message" maxlength="500" required autocapitalize="sentences" enterkeyhint="enter"></textarea></label>`, t("Envoyer ma contestation", "Send my appeal"))
      : `${b("rbContest:" + r.id, t("Contester cette décision", "Appeal this decision"), "wide soft rbContest")}<small class="rbNote">${t("Une seule fois, jusqu’au ", "Once only, until ")}${quandRb(new Date(Date.parse(r.evenements.at(-1).le) + 7 * 864e5).toISOString())}${t(" · relu par une autre personne", " · reviewed by someone else")}</small>`) : ""}`;
  const recu = r.statut !== "rembourse" ? "" : `<div class="rbSucces"><span>${icon("check")}</span><strong>${money(r.montant_cents, o.currency)}</strong><p>${t("Remboursé le ", "Refunded on ")}${quandRb(r.evenements.at(-1).le)}${t(" sur votre carte •••• ", " to your card •••• ")}${r.carte || CARTE_DEMO}.<br>${t("Il apparaît en général sous 5 à 10 jours ouvrés.", "It usually shows within 5 to 10 business days.")}</p></div>
    <details class="rbRecu"><summary>${t("Reçu de remboursement", "Refund receipt")}</summary><dl>
      <dt>${t("Dossier", "Request")}</dt><dd>${e(r.numero)}</dd><dt>${t("Commande", "Order")}</dt><dd>${e(o.number)}</dd>
      ${r.lignes.map((l) => `<dt>${l.quantite} × ${label(l.nom)}${l.pack ? ` <small>(${label(l.pack)})</small>` : ""}</dt><dd>${money(l.prix_cents, o.currency)}</dd>${l.part_remise_cents ? `<dt>${t("Part de la remise", "Share of the discount")}</dt><dd>− ${money(l.part_remise_cents, o.currency)}</dd>` : ""}`).join("")}
      <dt>${t("Carte", "Card")}</dt><dd>•••• ${r.carte || CARTE_DEMO}</dd><dt>${t("Référence", "Reference")}</dt><dd>${e(r.reference || "—")}</dd>
      <dt class="fort">${t("Remboursé", "Refunded")}</dt><dd class="fort ok">${money(r.montant_cents, o.currency)}</dd>
      <dt>${t("Payé", "Paid")}</dt><dd>${money(o.total_cents, o.currency)}</dd><dt>${t("Reste de la commande", "Order balance")}</dt><dd>${money(argentCommande(o).reste, o.currency)}</dd></dl>
      ${b("rbPartager:" + r.id, t("Partager le reçu", "Share the receipt"), "wide soft")}</details>`;
  const demo = api ? "" : ({
    demande: b("rbSim:" + r.id + "~ok", t("Démo · Simuler l’accord de l’équipe", "Demo · Simulate team approval"), "link") + b("rbSim:" + r.id + "~non", t("Démo · Simuler un refus", "Demo · Simulate a refusal"), "link"),
    envoye: b("rbSim:" + r.id + "~verse", t("Démo · Simuler le versement Stripe", "Demo · Simulate the Stripe payout"), "link"),
    conteste: b("rbSim:" + r.id + "~ok", t("Démo · Simuler la relecture (accord)", "Demo · Simulate the review (approved)"), "link"),
  }[r.statut] || "");
  return `<section class="rbDossier" aria-label="${t("Remboursement ", "Refund ")}${e(r.numero)}">
    <header><h3>${r.souhait === "livrer" ? t("Nouvelle livraison", "Redelivery") : t("Remboursement", "Refund")}</h3><span class="puceRb ${coul}">${etat}</span></header>
    <button type="button" class="rbNumero" data-action="rbCopier:${r.id}" aria-label="${t("Copier le numéro ", "Copy number ")}${e(r.numero)}">${e(r.numero)}</button>
    ${lignes}${recu}<ol class="rbFrise">${frise}</ol>${refus}${demo ? `<div class="rbDemo">${demo}</div>` : ""}</section>`;
}
function order() {
  const o = s.orders[index],
    done = delivered(o),
    paid = ["paid", "partially_refunded", "refunded"].includes(o.paiement),
    stage = steps.indexOf(o.status);
  const reason = field("detail", t("Détails", "Details"), 'maxlength="300"');
  const actions = [];
  if (!api && stage > 0 && stage < 5)
    actions.push(
      link(
        "advance",
        t("Simuler la suite · ", "Simulate next step · ") +
          status(steps[stage + 1]),
      ),
    );
  const handover = o.status !== "in_delivery" ? "" :
    `<div class="handover">${proof
      ? `<strong>${e(proof)}</strong>${link("hide", t("Masquer le code","Hide code"))}`
      : b("proof",t("Voir le code de remise","View delivery code"))}
      <small>${t("Partagez ce code avec votre proche uniquement à la remise. Dokkal ne vous le demandera jamais, ni par appel ni par message.","Share this code with your recipient only at handover. Dokkal will never ask you for it, by call or by message.")}</small>
      ${o.paiement === "a_la_livraison" ? `<small class="omRappel">${t(`À l’arrivée, ${amount(o)} sont payés par Orange Money au numéro marchand Dokkal. Le livreur remet les courses dès que Dokkal confirme le paiement : il ne touche jamais d’argent liquide.`, `On arrival, ${amount(o)} is paid by Orange Money to the Dokkal merchant number. The driver hands over once Dokkal confirms payment; no cash is handled.`)}</small>` : ""}
    </div>`;
  if (
    o.retard &&
    !o.attend &&
    !done &&
    !o.annulation &&
    o.status !== "cancelled"
  )
    actions.push(
      link("delay:wait", t("Attendre", "Wait")),
      link("delay:cancel", t("Annuler pour retard", "Cancel due to delay")),
    );
  if (o.annulation)
    actions.push(
      "<p>" +
        t("Annulation", "Cancellation") +
        " · " +
        caseText(o.annulation.etat) +
        "</p>",
    );
  const aide = [];
  if (!o.annulation &&
    !o.retard &&
    (stage === 1 ||
      (!api && stage === 0) ||
      (api && paid && !done && o.status !== "cancelled"))
  )
    aide.push(
      "<details><summary>" +
        t("Annuler la commande", "Cancel order") +
        "</summary>" +
        form(
          "cancel",
          reason +
            consent(t("Je confirme ma demande.", "I confirm my request.")),
          t("Demander l’annulation", "Request cancellation"),
        ) +
        "</details>",
    );
  const note = Number(o.note?.livraison) || 0;
  const noter = !done ? "" : `<section class="noter"><h3>${note ? t("Merci pour votre avis !", "Thanks for your rating!") : t("Comment s’est passée la livraison ?", "How was the delivery?")}</h3>
    <div class="etoiles" role="group" aria-label="${t("Note sur 5", "Rating out of 5")}">${[1, 2, 3, 4, 5].map((n) => note
      ? `<span class="etoile${n <= note ? " pleine" : ""}" aria-hidden="true">★</span>`
      : `<button type="button" class="etoile" data-action="noter:${n}" aria-label="${n} / 5">★</button>`).join("")}</div></section>`;
  const icMotif = { missing: "orders", damaged: "alerts", not_received: "moto", other: "document" };
  const signalement = signalerOuvert !== o.number ? "" : form("report",
    `<fieldset class="motifsTuiles"><legend>${t("Que s’est-il passé ?", "What happened?")}</legend><div class="tuiles">${Object.entries(cases.motifs).map(([k, v], j) =>
      `<label class="tuile"><input type="radio" name="motif" value="${k}" ${j === 0 ? "checked" : ""}><span>${icon(icMotif[k] || "help")}${v[t(0, 1)]}</span></label>`).join("")}</div></fieldset>
    <label>${t("Détails (facultatif)", "Details (optional)")}<input name="detail" maxlength="300" autocomplete="off" autocapitalize="sentences" placeholder="${t("Il manque le bidon d’huile", "The oil container is missing")}"></label>
    <label class="photoAjout">${icon("camera")}<span>${t("Ajouter une photo (facultatif)", "Add a photo (optional)")}</span><input type="file" name="photoSignalement" accept="image/*"></label>`,
    t("Envoyer", "Send")) + `<small class="promesse">${t("Nous vous répondons sous 24 h : remboursement ou nouvelle livraison.", "We reply within 24 h: refund or new delivery.")}</small>`;
  const waUrl = "https://wa.me/19295419405?text=" + encodeURIComponent(t("Bonjour Dokkal, j’ai besoin d’aide concernant ma commande ", "Hello Dokkal, I need help with my order ") + o.number + ".");
  const who = nickname(o.person);
  const message = done && typeof o.remise==="string" && Number.isFinite(Date.parse(o.remise)) && who
    ? e(who) + t(" a bien reçu ses courses à ", " received their groceries in ") + city + "."
    : stage > 0 && stage < 5 && !done && who && !o.retard ? e(who) + t(" recevra sa commande à ", " will receive their order in ") + city + "." : "";
  const again = Object.keys(o.items || {}).length ? b("again",t("Commander à nouveau","Order again"),done ? "wide" : "wide soft") : "";
  const title = done ? t("Commande livrée","Order delivered") : o.status === "in_delivery"
    ? t("Votre commande est en route","Your order is on its way") : t("Suivi de commande","Order tracking");
  // En cours : la progression d'abord (code de remise au-dessus pendant la livraison), les vocaux repliés plus bas.
  const aPayerHaut = o.status === "awaiting_payment";
  const apercu = orderOverview(o,true) + (aPayerHaut ? b("pay", o.currency === "GNF" ? t("Payer avec Orange Money", "Pay with Orange Money") : t("Paiement de test", "Test payment"), "wide payerHaut") : "");
  const alertes = o.status==="confirmed" && !s.alertChoice && !s.notify ? `<div class="entryHint"><strong>${t("Suivre ma commande","Track my order")}</strong><p>${t("Afficher les alertes dans Dokkal à l’ouverture de l’application.","Show in-app updates when you open Dokkal.")}</p>${b("alertChoice:yes",t("Activer les alertes","Enable alerts"))}${link("alertChoice:later",t("Plus tard","Later"))}</div>` : "";
  const contenu = o.items ? `<div class="orderContents">${summary(o.items)}</div>` : "";
  return (
    heading(title,"orders") +
    etatHero(o, stage, done, message) +
    resumeArgent(o) +
    argentCommande(o).dossiers.map((r) => dossierRemboursement(r, o)).join("") +
    `<article class="orderCard orderDetail">${done ? `${apercu}${alertes}${handover}${voix(o, done, stage)}${noter}
      ${o.items && Object.keys(o.items).length ? `<p class="deliveryCount">${t("Articles commandés","Items ordered")} · ${Object.values(o.items).reduce((sum,v)=>sum+Number(v.quantity??v),0)}</p>` : ""}
      ${again}
      <details class="etapesFinies"><summary>${icon("check")}${t("Étapes terminées", "Steps completed")}<span>${t("Voir", "View")}</span></summary>${trackingSteps(o,stage,done,paid)}</details>
      ${contenu}${actions.join("")}`
      : `${aPayerHaut ? apercu : ""}${handover}${trackingSteps(o,stage,done,paid)}${aPayerHaut ? "" : apercu}${alertes}${contenu}${voix(o, done, stage)}${actions.join("")}${again}`}
    </article>
    <section class="aideCommande"><h3>${t("Un souci avec cette commande ?", "A problem with this order?")}</h3>
      <p>${t("Nous répondons en moins de 24 h.", "We reply within 24 hours.")}</p>
      <div class="aideBoutons"><a class="aideWa" href="${e(waUrl)}" target="_blank" rel="noopener noreferrer">${icon("phone")}WhatsApp</a>${(api ? paid || done : done && (!limiteSignal(o) || limiteSignal(o) > new Date())) ? `<button type="button" class="aideSignaler" data-action="${api ? "signaler" : "rbOuvrir"}" aria-expanded="${signalerOuvert === o.number}">${icon("alerts")}${t("Signaler", "Report")}</button>` : ""}</div>
      ${!api && done && limiteSignal(o) && limiteSignal(o) <= new Date() ? `<small class="rbNote">${t("Le délai de 48 h pour signaler un article est passé. Écrivez-nous sur WhatsApp.", "The 48-hour window to report an item has passed. Message us on WhatsApp.")}</small>` : ""}
      ${signalement}
      ${aide.length ? `<div class="annulerDiscret">${aide.join("")}</div>` : ""}
    </section>` +
    (o.dossiers || [])
      .map(
        (d) =>
          "<article><h3>" +
          e(cases.motifs[d.motif]?.[t(0, 1)] || d.motif) +
          "</h3><p>" +
          e(d.detail) +
          "</p>" +
          caseText(d.decision || t("En attente", "Pending")) +
          " " +
          e(d.reponse) +
          "</article>",
      )
      .join("") +
    (o.remboursements || []).filter((r) => !r.evenements)
      .map(
        (r) =>
          "<article>" +
          t("Remboursement", "Refund") +
          " · " +
          money(r.montant, r.devise) +
          "<p>" +
          caseText(r.etat) +
          "</p></article>",
      )
      .join("")
  );
}
function initials(name) {
  const parts = name.trim().split(/\s+/);
  return e([parts[0], ...(parts.length > 1 ? [parts.at(-1)] : [])]
    .map(word => Array.from(word)[0]).join("").toLocaleUpperCase());
}
function account() {
  const connected = api ? !!token : !!s.profile;
  const name = s.profile || t("Mon profil","My profile");
  const row = (action, image, text, value = "") =>
    b(action, icon(image) + `<span>${text}</span><small>${value}</small>` + icon("chevron"), "accountRow");
  const group = (title, content) => `<section class="accountGroup"><h2>${title}</h2><div>${content}</div></section>`;
  const count = (n, single, plural) => n ? n + " " + (n === 1 ? single : plural) : "";
  return `<h1>${t("Mon compte","My account")}</h1>
    <div class="identityCard">
      <div class="identityName">
        <span class="monogram">${connected && s.profile ? initials(name) : icon("account")}</span>
        <div><h2>${connected ? e(name) : t("Bienvenue chez Dokkal","Welcome to Dokkal")}</h2>
        ${connected ? (contact ? `<small>${e(contact)}</small>` : "")
          : `<small>${t("Retrouvez vos destinataires, vos favoris et vos commandes.","Find your recipients, favorites and orders.")}</small>`}
        </div>
      </div>
      ${connected ? `<div class="compteChiffres">
        <button type="button" data-action="orders"><strong>${s.orders.filter(delivered).length}</strong><small>${t("livrées","delivered")}</small></button>
        <button type="button" data-action="parrainage"><strong>${money(s.parrain?.gagne || 0)}</strong><small>${t("de crédit","credit")}</small></button>
        <button type="button" data-action="people"><strong>${s.people.length}</strong><small>${s.people.length > 1 ? t("destinataires","recipients") : t("destinataire","recipient")}</small></button>
      </div>` : b("login",t("Se connecter ou créer un compte","Sign in or create an account"))}
    </div>
    ${group(t("Mon espace","My space"),
      row(connected ? "profile" : "login","account",t("Mes informations","My profile")) +
      row("people","people",t("Mes destinataires","Recipients"),count(s.people.length,t("destinataire","recipient"),t("destinataires","recipients"))) +
      row("favorites","heart",t("Mes favoris","Favorites"),count(s.fav.length,t("produit","product"),t("produits","products"))) +
      row("demandes","search",t("Mes demandes de produits","My product requests"),count(s.demandes.length,t("demande","request"),t("demandes","requests"))) +
      row("parrainage","gift",t("Inviter un ami","Invite a friend"),money(prime(s.iso)).replace(/,00(?=\D|$)/, "") + t(" offerts"," off")))}
    ${group(t("Préférences","Preferences"),
      (api && !token ? row("login","alerts","Notifications",t("Se connecter","Sign in")) :
        `<button type="button" class="accountRow notifySwitch" role="switch" aria-checked="${s.notify}" data-action="toggle">
          ${icon("alerts")}<span class="notifTexte">Notifications<small>${t("Suivi de livraison et code de remise","Delivery tracking and handover code")}</small></span><i aria-hidden="true"></i></button>` +
        row("alerts","history",t("Historique des alertes","Alert history"))) +
      row("settings","globe",t("Pays, langue et devise","Country, language and currency"),drapeau(s.pays)+" "+s.iso))}
    ${group(t("Assistance et confidentialité","Support and privacy"),
      row("help","help",t("Aide et WhatsApp","Help and WhatsApp")) +
      row("privacy","shield",t("Confidentialité et conditions","Privacy and terms")))}
    ${connected ? `<section class="accountGroup sessionCompte"><h2>${t("Connexion","Sign-in")}</h2>
      ${contact || provider ? `<p class="connecteAvec">${icon("lock")}<span>${t("Connecté avec ","Signed in with ")}<strong>${e(contact || provider)}</strong></span></p>` : ""}
      ${b("logout",t("Se déconnecter","Sign out"),"deconnexion")}
      ${b("supprimerCompte",t("Supprimer mon compte","Delete my account"),"link supprimerCompte")}
    </section>` : ""}
    ${!api ? b("switch",t("Démo · Mode livreur","Demo · Driver mode"),"link modeLivreur") : ""}`;
}
// Résumé montré à l'inscription, avec les liens vers les textes complets.
const lienDoc = (doc, texte) => `<a href="${lienLegal(doc, s.lang)}" target="_blank" rel="noopener">${texte}</a>`;
const terms = () =>
  (api ? "" : t("Démo : aucun débit, achat ou remboursement réel. Utilisez des coordonnées fictives. ", "Demo: no real charge, purchase or refund. Use fictional details. ")) +
  t("Prix final livraison comprise, annulation gratuite avant les achats, remboursement si la livraison n’a pas lieu. Nous ne vendons jamais vos données. Lire les ",
    "Final price with delivery, free cancellation before shopping starts, refund if delivery does not happen. We never sell your data. Read the ") +
  lienDoc("conditions", t("conditions de vente", "terms of sale")) + t(" et la ", " and the ") +
  lienDoc("confidentialite", t("politique de confidentialité", "privacy policy")) + ".";
// Les quatre pages légales en grille 2 × 2 (vue de l'application → document de legal.js), dans l'ordre de la page publique.
const PAGES_LEGALES = [["terms", "conditions"], ["refunds", "remboursement"], ["privacy", "confidentialite"], ["legalContact", "contact"]];
const ongletsLegal = (actif) => `<div class="ongletsLegal">${PAGES_LEGALES
  .map(([id, doc]) => `<button type="button" data-action="${id}"${id === actif ? ' aria-current="page"' : ""}>${DOCUMENTS[doc].onglet[s.lang === "en" ? "en" : "fr"]}</button>`).join("")}</div>`;
const demoLegal = () => api ? "" : `<p class="legalDemo">${t("Démo : rien n’est débité ni livré. Ces textes s’appliqueront à l’ouverture.", "Demo: nothing is charged or delivered. These terms will apply at launch.")}</p>`;
const famille = () => ({ t, e, money, heading, b, link, date });
const views = {
  parrainage: () => parrainage(famille(), s),
  demande: demandePage,
  demandes: demandesPage,
  signaler: signalerPage,
  shop,
  products: shop,
  detail,
  cart,
  address: addressPage,
  quote: review,
  orders,
  order,
  account,
  people,
  choose: chooseRecipient,
  newRecipient: () => heading(t("Ajouter un destinataire", "Add recipient"), s.people.length ? "choose" : "shop") +
    local() + form("saveRecipient",personFields({}),t("Enregistrer et choisir", "Save and select")),
  person: () =>
    heading(t("Coordonnées", "Recipient details"), "people") +
    local() +
    form(
      "savePerson",
      personFields(s.people[editing] || {}),
      t("Enregistrer", "Save"),
    ),
  profile: () =>
    heading(t("Mes informations", "My profile")) +
    (api ? "<p>" + t("La modification du nom affiché vaut uniquement pour cette session.", "Your display name changes only for this session.") + "</p>" : local()) +
    `<button type="button" class="accountRow paysLigneProfil" data-action="settings">${icon("globe")}<span>${t("Pays","Country")}</span><small>${drapeau(s.pays)} ${e(nomPays(s.pays))}</small>${icon("chevron")}</button>` +
    form(
      "saveProfile",
      field(
        "nom",
        t("Votre nom", "Your name"),
        'maxlength="100" autocomplete="name" autocapitalize="words" autocorrect="off" spellcheck="false" value="' + e(s.profile) + '"',
      ) +
      `<label>${t("Téléphone WhatsApp (facultatif)", "WhatsApp phone (optional)")}<input name="telephone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="+1 929 000 0000" value="${e(s.telephone || "")}"><small class="aideChamp">${t("Pour recevoir le suivi et le code de remise.", "To receive tracking and the handover code.")}</small></label>` +
      (contact ? `<label>${t("E-mail", "Email")}<input value="${e(contact)}" readonly aria-readonly="true"></label>` : "") +
        (s.profile || token
          ? ""
          : consent(
              t(
                "Je crée un profil local de test.",
                "Create a local test profile.",
              ),
            )),
      t("Enregistrer", "Save"),
    ),
  alerts: () =>
    heading(t("Historique des alertes","Alert history")) +
    "<p>" +
    t(
      "Alertes dans l’application, actualisées à la consultation.",
      "In-app alerts refresh when opened.",
    ) +
    "</p>" +
    (s.alerts
      .map((a) => `<article>${e(a.numero)} · ${status(a.etat)}</article>`)
      .join("") || `<div class="videAccueil"><span>${icon("alerts")}</span><h2>${t("Aucune alerte pour l’instant", "No alerts yet")}</h2><p>${t("Vous verrez ici chaque étape de vos livraisons.", "You will see every delivery step here.")}</p></div>`),
  terms: () =>
    heading(t("Confidentialité et conditions","Privacy and terms")) + ongletsLegal("terms") + demoLegal() +
    texteLegal("conditions", s.lang) + link("refunds", t("Lire la page Remboursement", "Read the refunds page")),
  refunds: () =>
    heading(t("Confidentialité et conditions","Privacy and terms")) + ongletsLegal("refunds") + demoLegal() +
    texteLegal("remboursement", s.lang) + link("privacy", t("Lire la confidentialité", "Read the privacy policy")),
  legalContact: () =>
    heading(t("Confidentialité et conditions","Privacy and terms")) + ongletsLegal("legalContact") + demoLegal() +
    texteLegal("contact", s.lang) + b("assistant", t("Écrire à l’assistance", "Message support"), "wide"),
  // L'essentiel d'abord ; « Gérer mes données » reste visible sous la promesse, et revient en bas après la lecture.
  privacy: () =>
    heading(t("Confidentialité et conditions","Privacy and terms")) + ongletsLegal("privacy") + demoLegal() +
    texteLegal("confidentialite", s.lang, b("delete", t("Gérer mes données ›", "Manage my data ›"), "lienBref")) +
    link("delete",t("Gérer mes données","Manage my data")) +
    link("terms",t("Conditions de vente","Terms of sale")),
  delete: () =>
    heading(t("Gérer mes données", "Manage my data"), "privacy") +
    `<section class="donneesCarte"><h3>${icon("document")}${t("Télécharger mes données", "Download my data")}</h3>
      <p>${t("Votre profil, vos destinataires, vos favoris et vos commandes, dans un fichier.", "Your profile, recipients, favourites and orders, in one file.")}</p>
      ${b("exportData", t("Télécharger", "Download"), "wide soft")}</section>
    <h3 class="effacerTitre">${t("Supprimer mes données", "Delete my data")}</h3>` +
    "<p>" +
    (api ? t("Cette action ferme la session et efface les données locales. Le compte et les commandes sur le serveur sont conservés.","This signs you out and clears local data. Your server account and orders are kept.")
      : t("Le profil de démo, les destinataires, les favoris, le panier et les commandes de cet onglet seront effacés définitivement.","Your demo profile, recipients, favorites, cart and orders in this tab will be permanently cleared.")) +
    "</p>" +
    form(
      "erase",
      consent(
        api
          ? t(
              "Effacer les données locales et fermer la session. Le compte serveur sera conservé.",
              "Clear local data and sign out. The server account will remain.",
            )
          : t(
              "Supprimer mon profil de démonstration, mes destinataires et mes commandes.",
              "Delete my demo profile, recipients and orders.",
            ),
      ),
      t("Effacer les données locales", "Erase local data"),
    ).replace('<form data-action="erase">', '<form data-action="erase" class="effacerForm">'),
  help: () =>
    heading(t("Centre d’aide", "Help center")) +
    `<section class="aideCommande"><h3>${t("Une question ?", "A question?")}</h3>
      <p>${t("Nous répondons en moins de 24 h.", "We reply within 24 hours.")}</p>
      <div class="aideBoutons"><a class="aideWa" href="https://wa.me/19295419405" target="_blank" rel="noopener noreferrer">${icon("phone")}WhatsApp</a><button type="button" class="aideSignaler" data-action="assistant">${icon("help")}${t("Discuter ici", "Chat here")}</button></div>
    </section>
    <h2 class="faqTitre">${t("Questions fréquentes", "Frequently asked questions")}</h2>` +
    [
      [t("Combien coûte la livraison ?", "How much is delivery?"), t("En dollars ou en euros, la livraison à la porte est comprise dans le prix. En Guinée, elle coûte 20 000 GNF par commande, dans tous les quartiers de Mamou.", "In dollars or euros, door delivery is included in the price. In Guinea it costs 20,000 GNF per order, in every district of Mamou.")],
      [t("Quand mon destinataire sera-t-il livré ?", "When will my recipient get the delivery?"), t("Vous choisissez la date proposée au moment de réserver. Nous appelons votre destinataire avant d’arriver.", "You pick an available date when you book. We call your recipient before arriving.")],
      [t("Comment payer ?", "How do I pay?"), t("Depuis l’étranger : par carte bancaire. En Guinée : par Orange Money, tout de suite ou à la livraison.", "From abroad: by card. In Guinea: by Orange Money, now or on delivery.")],
      [t("Mon destinataire doit-il payer ?", "Does my recipient pay?"), t("Non, tout est payé à la commande. Il donne seulement le code de remise au livreur. Seule exception : si vous avez choisi de payer à la livraison par Orange Money.", "No, everything is paid when you order. They only give the handover code to the driver. Only exception: if you chose to pay on delivery with Orange Money.")],
      [t("Comment vérifier la remise ?", "How is delivery verified?"), t("Votre destinataire reçoit un code par message vocal. Il le donne au livreur seulement quand il a tout reçu. Vous recevez ensuite la photo de la livraison.", "Your recipient gets a code by voice message and gives it to the driver only once everything is received. You then get the delivery photo.")],
      [t("Il manque un article ou un produit est abîmé ?", "An item is missing or damaged?"), t("Ouvrez la commande et touchez « Signaler ». Nous répondons sous 24 h : remboursement ou nouvelle livraison.", "Open the order and tap “Report”. We reply within 24 hours: refund or new delivery.")],
      [t("Quelqu’un m’appelle ou m’écrit au nom de Dokkal ?", "Someone calls or writes to me on behalf of Dokkal?"), t("Dokkal ne vous demandera jamais le code de remise, votre code de connexion ni un paiement par message. Notre seul numéro WhatsApp est le +1 929 541 9405. En cas de doute, ne répondez pas et écrivez-nous depuis l’application.", "Dokkal will never ask you for the handover code, your sign-in code or a payment by message. Our only WhatsApp number is +1 929 541 9405. If in doubt, do not reply and message us from the app.")],
      [t("Mes données sont-elles protégées ?", "Is my data protected?"), t("Vos reçus et les photos de livraison sont privés : seuls vous et l’équipe Dokkal les voient. Vous pouvez télécharger ou supprimer vos données dans Compte, Confidentialité et conditions.", "Receipts and delivery photos are private: only you and the Dokkal team can see them. You can download or delete your data in Account, Privacy and terms.")],
    ].map(([q, r]) => `<details class="faq"><summary>${q}</summary><p>${r}</p></details>`).join(""),
  pay: () => s.orders[index].currency === "GNF" ? orangeMoney(s.orders[index]) : paiementCarte(s.orders[index]),
};
// Paiement par carte (démo) : rassurer au moment où le client hésite le plus.
function paiementCarte(o) {
  const n = Object.values(o.items || {}).reduce((a, v) => a + Number(v.quantity ?? v), 0);
  const who = nickname(o.person) || city;
  return heading(t("Paiement", "Payment"), "order") +
    `<article class="paiementCarte">
      <p class="securise">${icon("lock")}${t("Paiement sécurisé", "Secure payment")}</p>
      <div class="recap">
        <div><span>${n} ${n > 1 ? t("articles", "items") : t("article", "item")} ${t("pour", "for")} ${e(who)}</span><span>${amount(o)}</span></div>
        <div><span>${t("Livraison à la porte, à Mamou", "Door delivery in Mamou")}</span><span>${t("Incluse", "Included")}</span></div>
        <div class="recapTotal"><span>${t("Total", "Total")}</span><strong>${amount(o)}</strong></div>
      </div>
      <p class="moyens">${icon("card")}${t("Carte bancaire · Visa, Mastercard", "Card · Visa, Mastercard")}</p>
      ${form("simulate", consent(t("Je confirme le paiement fictif.", "I confirm this simulated payment.")), t("Payer ", "Pay ") + amount(o))}
      <small class="demoNote">${t("Démo : aucune carte requise, aucun débit réel.", "Demo: no card needed, no real charge.")}</small>
    </article>
    <section class="ensuite"><h3>${t("Et ensuite ?", "What happens next?")}</h3><ol>
      <li><span>${icon("cart")}</span>${t("Nous achetons vos courses au marché de Mamou.", "We buy your groceries at the Mamou market.")}</li>
      <li><span>${icon("moto")}</span>${t(`Le livreur les apporte chez ${e(who)}.`, `The driver brings them to ${e(who)}.`)}</li>
      <li><span>${icon("camera")}</span>${t("Vous recevez la photo, le code et le merci.", "You get the photo, the code and the thank-you.")}</li>
    </ol></section>`;
}
// Paiement Orange Money (démo) : Dokkal ne voit jamais le code secret, il se tape sur le téléphone du client.
const omLogo = `<span class="omLogo" aria-hidden="true">OM</span>`;
let omNumero = "";
function orangeMoney(o) {
  if (omNumero)
    return heading(t("Validez sur votre téléphone", "Confirm on your phone"), "order") +
      `<article class="omCarte">${omLogo}
        <p>${t(`Une demande de paiement de <strong>${amount(o)}</strong> a été envoyée au <strong>+224 ${e(omNumero.replace(/^(\d{3})(\d{2})(\d{2})(\d{2})$/, "$1 $2 $3 $4"))}</strong>.`, `A payment request for <strong>${amount(o)}</strong> was sent to <strong>+224 ${e(omNumero.replace(/^(\d{3})(\d{2})(\d{2})(\d{2})$/, "$1 $2 $3 $4"))}</strong>.`)}</p>
        <ol class="omEtapes"><li>${t("Regardez votre téléphone", "Check your phone")}</li><li>${t("Tapez votre code secret Orange Money", "Enter your Orange Money PIN")}</li><li>${t("La commande passe à « Payée » toute seule", "The order switches to “Paid” by itself")}</li></ol>
        <small>${t("Dokkal ne voit jamais votre code secret.", "Dokkal never sees your PIN.")}</small>
        ${b("omValide", t("Démo · Simuler la validation", "Demo · Simulate confirmation"), "wide")}
        ${link("omRenvoyer", t("Je n’ai rien reçu · Renvoyer la demande", "Nothing received · Send again"))}
        ${b("omAnnule", t("Changer de numéro", "Change number"), "link")}
      </article>`;
  return heading(t("Payer avec Orange Money", "Pay with Orange Money"), "order") +
    `<article class="omCarte">${omLogo}
      <small>${t("Total à payer, livraison incluse", "Total due, delivery included")}</small>
      <h2>${amount(o)}</h2>
      ${form("omPay", `<label>${t("Numéro Orange Money", "Orange Money number")}<span class="guineaPhone"><span>+224</span><input required name="om" type="tel" inputmode="numeric" placeholder="620 00 00 00" pattern="6[0-9]{8}" autocomplete="tel-national"></span></label>`, t("Payer maintenant", "Pay now"))}
      <div class="omOu"><span>${t("ou", "or")}</span></div>
      ${b("omLater", t("Payer à la livraison par Orange Money", "Pay on delivery with Orange Money"), "wide soft")}
      <small>${t("À la livraison, votre proche paie par Orange Money au numéro marchand Dokkal. Le livreur ne transporte jamais d’argent liquide. Démo : aucun paiement réel.", "On delivery, your relative pays by Orange Money to the Dokkal merchant number. The driver never carries cash. Demo: no real payment.")}</small>
    </article>`;
}
const nomPays = (code) => { const p = paysDe(code); return t(p[1], p[3]); };
const paiementPays = (iso) => iso === "GNF" ? "Orange Money" : t("carte", "card");
function preferencesMenu() {
  const fixed = api || page === "quote";
  const ligne = (p) => {
    const iso = devisePays(p[0], api);
    return `<label class="paysLigne"><input type="radio" name="pays" value="${p[0]}" ${s.pays === p[0] ? "checked" : ""}>
      <span class="paysCarte">${drapeau(p[0])}<span class="paysTexte"><strong>${t(p[1], p[3])}</strong><small>${iso} · ${paiementPays(iso)}</small></span></span></label>`;
  };
  const diaspora = PAYS.filter((p) => p[0] !== "GN").sort((a, b) => (b[0] === s.pays) - (a[0] === s.pays));
  const guinee = PAYS.filter((p) => p[0] === "GN");
  const listes = fixed
    ? `<div class="paysListe">${PAYS.filter((p) => p[0] === s.pays).map(ligne).join("")}</div>
       <p>${api ? t("Pilote disponible en USD uniquement.", "USD only in this pilot.") : t("Pays et devise du devis en cours.", "Country and currency of this quote.")}</p>`
    : `<div class="paysListe deuxColonnes" role="radiogroup" aria-label="${t("Pays", "Country")}">${diaspora.map(ligne).join("")}</div>
       <h3 class="paysTitre">${t("Vous vivez en Guinée ?", "Living in Guinea?")}</h3>
       <div class="paysListe">${guinee.map(ligne).join("")}</div>`;
  return `<form id="preferences" class="sheet" popover="auto" data-action="preferences" aria-labelledby="preferencesTitre">
    <span class="sheetPoignee" aria-hidden="true"></span>
    <div class="sheetTete"><h2 id="preferencesTitre">${t("Pays, langue et devise", "Country, language and currency")}</h2><button type="button" class="sheetFermer" popovertarget="preferences" popovertargetaction="hide" aria-label="${t("Fermer", "Close")}">${icon("close")}</button></div>
    <fieldset class="langue"><legend>${t("Langue", "Language")}</legend>
      ${[["fr", "Français"], ["en", "English"]].map(([v, txt]) => `<label><input type="radio" name="lang" value="${v}" ${s.lang === v ? "checked" : ""}><span>${txt}</span></label>`).join("")}
    </fieldset>
    <h3 class="sheetSection">${t("Où êtes-vous ?", "Where are you?")}</h3>
    <p class="sheetAide">${t("Les prix et le paiement s’adaptent à votre pays.", "Prices and payment adapt to your country.")}</p>
    ${listes}
    ${submit(t("Valider", "Confirm"))}
  </form>`;
}

// Ouvrir depuis l’en-tête ou le compte, sans quitter l’écran en cours.
function openPreferences(trigger) {
  const menu = main.querySelector("#preferences");
  if (menu.matches(":popover-open")) return menu.hidePopover();
  menu.reset();
  menu.showPopover();
  menu.querySelector("input:checked").focus({preventScroll:true});
}

function applyPreferences(d) {
  const fields = [...main.querySelectorAll(".screen form [name]")].map(el =>
    [el.name, el.type === "checkbox" ? el.checked : el.value]);
  const y = scrollY;
  s.lang = d.lang === "en" ? "en" : "fr";
  if (page !== "quote" && d.pays && PAYS.some((p) => p[0] === d.pays)) {
    s.pays = d.pays;
    s.paysVu = true;
    const iso = devisePays(d.pays, api);
    if (iso !== s.iso) {
      s.currencyChosen = true;
      s.iso = iso;
      products = avecDemandes(demoProducts(s.iso));
    }
  }
  main.querySelector("#preferences").hidePopover();
  render(y);
  for (const [name, value] of fields) {
    const el = main.querySelector(`.screen form [name="${CSS.escape(name)}"]`);
    if (!el) continue;
    if (el.type === "checkbox") el.checked = value;
    else el.value = value;
  }
  main.querySelector('[data-action="settings"]')?.focus({preventScroll:true});
}

function connectionStatus() {
  const el = main.querySelector("#network");
  if (!el) return;
  el.textContent = navigator.onLine ? "" : t("Hors ligne · Aucune transmission au serveur.","Offline · Nothing is being sent to the server.");
  if (catalogueFailed && navigator.onLine) el.innerHTML = t("Catalogue indisponible. ","Catalog unavailable. ")+b("retryCatalogue",t("Réessayer","Retry"),"link");
}
addEventListener("online",connectionStatus);
addEventListener("offline",connectionStatus);
function countdown(){
  clearTimeout(resendTimer);
  if(codeClock(main,sentAt,attempts,busy,t))resendTimer=setTimeout(countdown,500);
}
function registrationFields(){
  const form=main.querySelector("form[data-action=create]");
  const saved=registration.read();
  const store=prefs=>registration.save({pending:true,mode,destination,...prefs});
  setupCountry(form,{lang:s.lang,api,locked:!!s.currencyChosen || total()>0,draft:{country: s.pays && s.pays !== "ZZ" ? s.pays : undefined,...saved,store},t});
  if(temporaryName?.address===contact && temporaryName.until>Date.now()){
    form.elements.prenom.value=temporaryName.prenom;
    form.elements.nom.value=temporaryName.nom;
  }
  form.addEventListener("input",()=>{
    temporaryName={prenom:form.elements.prenom.value,nom:form.elements.nom.value,address:contact,until:Date.now()+900000};
  });
}
// Typographie française : espaces insécables avant ? ! ; : et dans les guillemets, pour qu'aucun signe ne reste seul en début de ligne.
function typographie(racine) {
  if (s.lang !== "fr" || !racine) return;
  const parcours = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => /[?!;:»«]/.test(n.nodeValue) && !n.parentElement?.closest("script,style,textarea,input,code") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
  });
  const noeuds = [];
  while (parcours.nextNode()) noeuds.push(parcours.currentNode);
  for (const n of noeuds) {
    const v = n.nodeValue
      .replace(/ ([?!;])/g, "\u202f$1")
      .replace(/ :(?=\s|$)/g, "\u00a0:")
      .replace(/« /g, "«\u00a0")
      .replace(/ »/g, "\u00a0»");
    if (v !== n.nodeValue) n.nodeValue = v;
  }
}
function render(y = 0) {
  if (reprendreDevis && page === "address" && (api ? token : s.profile)) {
    reprendreDevis = false;
    const d = { ...address, surprise: address.surprise ? "on" : "", save: enregistrerProche ? "on" : "" };
    setTimeout(() => run(() => action("estimate", d)).then(() => { if (bienvenue) { notice(bienvenue); bienvenue = ""; } }), 0);
  }
  remember();
  document.documentElement.lang = s.lang;
  clearTimeout(resendTimer);
  document.querySelector('meta[name="theme-color"]').content=page==="intro" || page==="shop" ? "#33223B" : "#ffffff";
  if(entryPages.includes(page)){
    support.update(page,null);
    main.dataset.page=page;
    main.className="entry";
    main.innerHTML=`<div class="entryWrap"><div id="network" role="status"></div>${entryView({page,api,t,contact,lang:s.lang,iso:s.iso,mode,provider,name:s.profile,destination,terms,pays:s.pays})}</div>`;
    if(api) connectionStatus();
    if(page==="register") registrationFields();
    if(page==="code" || page==="register") registration.save({...registration.read(),pending:true,mode,destination});
    if(page==="login" && registration.read().pending)main.querySelector("form").insertAdjacentHTML("beforebegin", '<div class="entryHint">'+t("Pour reprendre, vérifiez à nouveau votre adresse.","Verify your email again to continue.")+"</div>");
    if(page==="code") countdown();
    typographie(main);
    window.scrollTo(0,0);
    return;
  }
  const tabs = {
    shop: t("Accueil", "Home"),
    products: t("Produits", "Products"),
    cart: t("Panier", "Cart"),
    orders: t("Commandes", "Orders"),
    account: t("Compte", "Account"),
  };
  const count = Object.values(s.cart).reduce((a, n) => a + n, 0);
  if (!["orders","order","pay"].includes(page)) orderFilter = "all";
  if (page !== "cart") removedItem = editingFormat = undefined;
  const progress = ["cart", "address", "quote", "pay"].indexOf(page);
  const active =
    progress >= 0 && page !== "pay"
      ? "cart"
      : ["order", "pay", "signaler"].includes(page)
        ? "orders"
        : ["detail", "demande"].includes(page)
          ? "products"
          : ["choose","newRecipient"].includes(page) ? "shop" : tabs[page]
            ? page
            : "account";
  main.className = "";
  if (page === "cart") toast.classList.remove("visible");
  main.dataset.page = page;
  const homeHeader = page === "shop" ? `<header><button class="brand" data-action="shop" aria-label="${t("Accueil Dokkal", "Dokkal home")}"><img src="dokkal-entete.svg" alt="Dokkal"></button><small>${api ? t("Pilote", "Pilot") : t("Démo", "Demo")}</small>
  <button type="button" popovertarget="preferences" class="currency pastille" aria-label="${t("Pays, langue et devise","Country, language and currency")} · ${e(nomPays(s.pays))} · ${t("Français","English")} · ${s.iso}" data-action="settings">
    ${drapeau(s.pays)}${s.iso} ${icon("chevron")}
  </button></header>` : "";
  const rebondFait = rebond; rebond = false;
  main.innerHTML = `${homeHeader}${["shop","account","profile"].includes(page) ? preferencesMenu() : ""}
 ${progress < 0 || (page === "cart" && !total()) ? "" : `<div class="progress">${[tabs.cart, t("Destinataire", "Recipient"), t("Vérification", "Review"), t("Paiement", "Payment")].map((v, i) => `<span class="${i <= progress ? "done" : ""}${i === progress ? " actuel" : ""}">${i + 1}.<b>&nbsp;${v}</b></span>`).join("")}</div>`}
 <div id="network" role="status"></div><div class="screen">${views[page]()}</div><nav aria-label="Navigation">${Object.entries(
   tabs,
 )
   .map(
     ([k, v]) =>
       `<button data-action="${k}" ${k === active ? 'aria-current="page"' : ""}>${icon(k)}${k === "cart" && count ? `<sup class="${rebondFait ? "rebond" : ""}">${count}</sup>` : ""}${v}</button>`,
   )
   .join("")}</nav>`;
  const activeFilter = main.querySelector('.filters [aria-pressed="true"]');
  if (activeFilter) {
    const strip = activeFilter.parentElement;
    strip.scrollLeft = activeFilter.getBoundingClientRect().left - strip.getBoundingClientRect().left
      - (strip.clientWidth - activeFilter.offsetWidth) / 2;
  }
  // Le dégradé à droite n'apparaît que s'il reste des rayons à voir (25/12/2026).
  for (const strip of main.querySelectorAll(".filters")) {
    const suite = () => strip.classList.toggle("aSuivre", strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 2);
    suite();
    strip.addEventListener("scroll", suite, { passive: true });
  }
  window.scrollTo(0, y);
  if (page === "cart") main.querySelector(".cartOptions")?.scrollIntoView({block:"nearest"});
  connectionStatus();
  support.update(page, page === "order" ? s.orders[index]?.number : null);
  if (page === "detail") observerAjout(); else suiviAjout?.disconnect();
  if (page === "shop") observerRamadan(); else suiviRamadan?.disconnect();
  typographie(main);
}
function record(o) {
  if (s.notify) s.alerts.unshift({ numero: o.number, etat: o.status });
}
const confirmReplace = () =>
  !total() ||
  confirm(t("Remplacer votre panier actuel ?", "Replace your current cart?"));
async function go(target) {
  stopSpeaking();
  if ((api ? !token : !s.profile) && (target === "login" || (api && ["orders","alerts"].includes(target)))) {
    entryOrigin=page;
    destination=target==="login"?"account":target;
    mode=target==="login"?"returning":"new";
    contact=provider="";
    page="login";
    return;
  }
  if (api && ["orders", "alerts"].includes(target)) await sync();
  if (target === "orders") majCommandes = new Date();
  if (api && ["shop","products","cart"].includes(target)) await loadCatalogue();
  if (target === "shop" || target === "products") {
    query = "";
    category = "all";
  }
  page = target;
}
async function action(id, d = {}) {
  if (id==="retryCatalogue") {
    try { await loadCatalogue(); } finally { render(); }
    return;
  }
  const [cmd, arg] = id.split(":"),
    i = Number(arg),
    p = products[i],
    o = s.orders[index];
  if (cmd !== "proof") proof = "";
  if (speaking && cmd !== "voix") stopSpeaking();
  let y = 0;
  switch (cmd) {
    case "entryLang":
      s.lang=s.lang==="fr"?"en":"fr";
      break;
    case "guest":
      markEntered();
      page="shop";
      break;
    case "begin":
    case "returning":
      entryOrigin="intro";
      destination="shop";
      mode=cmd==="begin"?"new":"returning";
      contact=provider="";
      page="login";
      break;
    case "newProfile":
      mode="new";
      page="register";
      break;
    case "entryBack":
      registration.clear();
      temporaryName=null;
      contact=provider="";
      page=entryOrigin;
      break;
    case "entryCancel":
      registration.clear();
      if(api && token) await request("sortir",{});
      token=refresh="";
      page="login";
      provider="";
      break;
    case "entryLogin":
      registration.clear();
      provider="";
      page="login";
      break;
    case "entryFinish":
      page=destination;
      break;
    case "phone":
      if(api) return;
      page="phone";
      break;
    case "provider":
      if(api || !["Apple","Google"].includes(arg)) return;
      provider=arg;
      page="provider";
      break;
    case "providerDemo":
      if(api || !provider) return;
      contact=provider.toLowerCase()+"@example.invalid";
      if(s.demoIdentity?.email===contact){
        s.profile=s.demoIdentity.name;
        s.email=contact;
        markEntered();
        page=destination;
      }else page=mode==="returning"?"unknown":"register";
      break;
    case "alertChoice":
      if(arg==="yes" && api) await sync(true);
      s.notify=arg==="yes";
      s.alertChoice=true;
      break;
    case "reload":
      return location.reload();
    case "format":
      chooseOffer(chosenFormats, p.id);
      if (page === "detail") index = i;
      y = scrollY;
      break;
    case "filter":
      category = arg;
      if (arg === "all") { query = ""; if (page === "shop") page = "products"; }
      break;
    case "department":
      await go("products");
      category = arg;
      break;
    case "backList":
      page = back;
      y = listPosition;
      break;
    case "related":
      index = i;
      break;
    case "detail":
      listPosition = scrollY;
      index = i;
      back = page;
      page = "detail";
      break;
    case "fav":
      s.fav = s.fav.includes(p.id)
        ? s.fav.filter((x) => x !== p.id)
        : [...s.fav, p.id];
      y = scrollY;
      break;
    case "favorites":
      await go("products");
      category = "fav";
      break;
    case "demander":
      await verifierDemandes();
      brouillon = { quoi: query || "", quantite: "", proche: s.selectedPerson >= 0 && s.people[s.selectedPerson] ? String(s.selectedPerson) : "", vocal: null, vocalDuree: 0, photo: "" };
      page = "demande";
      break;
    case "demandeWhatsApp": {
      garderBrouillon();
      ouvrirWhatsApp();
      y = scrollY;
      break;
    }
    case "demandeMicro":
      garderBrouillon();
      y = scrollY;
      if (enregistreur) { enregistreur.stop(); clearTimeout(arretVocal); await new Promise((ok) => enregistreur.addEventListener("stop", ok, { once: true })); enregistreur = null; break; }
      if (!window.MediaRecorder || !navigator.mediaDevices?.getUserMedia) throw Error(t("Ce téléphone ne permet pas d’enregistrer ici. Utilisez « Demander sur WhatsApp ».", "This phone can’t record here. Use “Ask on WhatsApp”."));
      try {
        const flux = await navigator.mediaDevices.getUserMedia({ audio: true });
        const morceaux = [];
        enregistreur = new MediaRecorder(flux);
        enregistreur.ondataavailable = (ev) => ev.data.size && morceaux.push(ev.data);
        enregistreur.onstop = () => {
          flux.getTracks().forEach((piste) => piste.stop());
          brouillon.vocal = new Blob(morceaux, { type: enregistreur?.mimeType || "audio/webm" });
          brouillon.vocalDuree = Math.round((Date.now() - debutVocal) / 1000);
          if (enregistreur?.state === "inactive" && page === "demande" && !busy) { enregistreur = null; render(scrollY); }
        };
        debutVocal = Date.now();
        enregistreur.start();
        arretVocal = setTimeout(() => enregistreur?.state === "recording" && enregistreur.stop(), 60000);
      } catch {
        enregistreur = null;
        throw Error(t("Micro refusé. Autorisez le micro, ou utilisez « Demander sur WhatsApp ».", "Microphone blocked. Allow it, or use “Ask on WhatsApp”."));
      }
      break;
    case "demandeEcouter":
      if (brouillon.vocal) playAudio(URL.createObjectURL(brouillon.vocal), "demandeEcouter");
      y = scrollY;
      break;
    case "demandeSansVocal":
      garderBrouillon(); brouillon.vocal = null; brouillon.vocalDuree = 0; y = scrollY;
      break;
    case "demandeSansPhoto":
      garderBrouillon(); brouillon.photo = ""; y = scrollY;
      break;
    case "demandeEnvoyer": {
      brouillon.quoi = (d.quoi || "").trim(); brouillon.quantite = (d.quantite || "").trim(); brouillon.proche = d.proche ?? brouillon.proche;
      if (!brouillon.quoi && !brouillon.vocal && !brouillon.photo)
        throw Error(t("Écrivez le produit, ou ajoutez un vocal ou une photo.", "Write the product, or add a voice note or a photo."));
      const proche = s.people[Number(brouillon.proche)];
      const nouvelle = { quoi: brouillon.quoi, quantite: brouillon.quantite, proche: proche ? nickname(proche) : "" };
      if (api && !demandesEnLigne()) {
        ouvrirWhatsApp();
        s.demandes.unshift({ ...nouvelle, id: "wa-" + Date.now().toString(36), statut: "whatsapp", cree_le: new Date().toISOString(), vocal: !!brouillon.vocal, photo: !!brouillon.photo });
        brouillon = { quoi: "", quantite: "", proche: "", vocal: null, vocalDuree: 0, photo: "" };
        notice(t("WhatsApp s’ouvre avec votre demande. Envoyez le message : notre équipe vous répond là-bas.", "WhatsApp opens with your request. Send the message: our team replies there."));
        page = "demandes";
        break;
      }
      if (api) {
        const r = await request("demandes", { ...nouvelle, proche: proche ? { surnom: nickname(proche), quartier: proche.quartier || "" } : null,
          vocal: brouillon.vocal ? await lireDataUrl(brouillon.vocal) : null, photo: brouillon.photo || null, langue: s.lang });
        s.demandes.unshift(r.demande || r);
      } else s.demandes.unshift({ ...nouvelle, id: crypto.randomUUID().slice(0, 8), statut: "recherche", cree_le: new Date().toISOString(), vocal: !!brouillon.vocal, photo: !!brouillon.photo });
      brouillon = { quoi: "", quantite: "", proche: "", vocal: null, vocalDuree: 0, photo: "" };
      notice(t("Demande envoyée. Notre équipe à Mamou vous répond sous 24 h.", "Request sent. Our team in Mamou replies within 24 h."));
      page = "demandes";
      break;
    }
    case "demandes":
      if (demandesEnLigne()) s.demandes = [...((await request("demandes")).demandes || []), ...s.demandes.filter((x) => x.statut === "whatsapp")];
      products = avecDemandes(products);
      page = "demandes";
      break;
    case "demandeSimuler": {
      const dm = s.demandes.find((x) => x.id === arg);
      if (dm) { dm.statut = "trouve"; dm.prix = { USD: 900, EUR: 800, GNF: 85000 }; products = avecDemandes(products); }
      y = page === "demandes" ? scrollY : 0;
      break;
    }
    case "demandePanier": {
      const pid = "demande-" + arg;
      products = avecDemandes(products);
      if (products.some((x) => x.id === pid)) { s.cart[pid] = 1; notice(t("Ajouté au panier.", "Added to cart.")); }
      y = scrollY;
      break;
    }
    case "cartSize":
      editingFormat = editingFormat === i ? undefined : i;
      y = scrollY;
      break;
    case "swap": {
      const target = products[Number(id.split(":")[2])];
      if (target.id !== p.id) {
        if ((s.cart[target.id] || 0) + s.cart[p.id] > 20)
          throw Error(t("Maximum 20 par article.", "Maximum 20 per item."));
        change(s.cart, target.id, s.cart[p.id]);
        delete s.cart[p.id];
        chooseOffer(chosenFormats, target.id);
      }
      editingFormat = undefined;
      y = scrollY;
      break;
    }
    case "undoItem":
      if (removedItem) change(s.cart, removedItem.p.id, removedItem.count);
      removedItem = undefined;
      break;
    case "removeItem":
      removedItem = {p, count:s.cart[p.id]};
      delete s.cart[p.id];
      editingFormat = undefined;
      break;
    case "add":
    case "minus":
      if (cmd === "add" && s.cart[p.id] >= 20)
        throw Error(t("Maximum 20 par article.", "Maximum 20 per item."));
      if (page === "cart" && cmd === "minus" && s.cart[p.id] === 1)
        return action("removeItem:" + i);
      change(s.cart, p.id, cmd === "add" ? 1 : -1);
      if (cmd === "add" && page !== "cart") { ajoutToast(p); rebond = true; }
      y = scrollY;
      break;
    case "saveProfile":
      s.profile = d.nom.trim();
      s.telephone = String(d.telephone || "").trim();
      if(s.demoIdentity) s.demoIdentity.name=s.profile;
      page = "account";
      break;
    case "choose":
      page = s.people.length ? "choose" : "newRecipient";
      break;
    case "saveRecipient":
      d.surnom = d.surnom.trim();
      s.people.push(d);
      s.selectedPerson = s.people.length - 1;
      address = { ...d };
      page = "shop";
      break;
    case "choosePerson":
      s.selectedPerson = i;
      address = { ...s.people[i] };
      page = "shop";
      break;
    case "edit":
      editing = i;
      page = "person";
      break;
    case "savePerson":
      d.surnom = d.surnom.trim();
      if (editing < 0) s.people.push(d);
      else s.people[editing] = d;
      if (editing >= 0 && editing === s.selectedPerson) address = { ...d };
      page = "people";
      break;
    case "defaultPerson":
      if (s.defaultPerson === i) {
        delete s.defaultPerson;
        if (!total() && s.selectedPerson === i) {
          delete s.selectedPerson;
          address = {};
        }
      } else {
        s.defaultPerson = i;
        if (!total() || !nickname(address)) {
          s.selectedPerson = i;
          address = { ...s.people[i] };
        }
      }
      y = scrollY;
      break;
    case "remove":
      if (confirm(t("Supprimer ce destinataire ?", "Delete recipient?"))) {
        s.people.splice(i, 1);
        if (s.defaultPerson === i) delete s.defaultPerson;
        else if (s.defaultPerson > i) s.defaultPerson--;
        if (s.selectedPerson === i) {
          s.selectedPerson = s.defaultPerson;
          address = { ...s.people[s.defaultPerson] };
        } else if (s.selectedPerson > i) s.selectedPerson--;
      }
      break;
    case "commanderPour":
      s.selectedPerson = i;
      address = { ...s.people[i] };
      await go("products");
      notice(t(`Vos courses seront livrées à ${nickname(address)}.`, `Your groceries will go to ${nickname(address)}.`));
      break;
    case "toutAjouter": {
      let n = 0;
      for (const id of s.fav) if (products.some((p) => p.id === id) && (s.cart[id] || 0) < 20) { change(s.cart, id, 1); n++; }
      if (n) { rebond = true; notice(t(`${n} produit(s) ajouté(s) au panier.`, `${n} product(s) added to cart.`)); }
      break;
    }
    case "partager": {
      const texte = messageParrain({ t, money }, s);
      if (navigator.share) await navigator.share({ text: texte }).catch(() => {});
      else { await navigator.clipboard?.writeText(texte).catch(() => {}); notice(t("Message copié : collez-le où vous voulez.", "Message copied: paste it anywhere.")); }
      break;
    }
    case "pick":
      s.selectedPerson = i;
      address = { ...s.people[i] };
      break;
    case "toggle":
      s.alertChoice=true;
      if (api && !token) return;
      if (api) await sync(!s.notify);
      else s.notify = !s.notify;
      remember();
      main.querySelector(".notifySwitch")?.setAttribute("aria-checked", String(s.notify));
      return;
    // Exigé par Apple et Google : supprimer son compte depuis l'application, avec double confirmation.
    case "supprimerCompte":
      if (!confirm(t("Supprimer votre compte Dokkal ? Vos destinataires, favoris et informations seront effacés. Les factures de vos commandes sont gardées, comme la loi l’exige.", "Delete your Dokkal account? Your recipients, favorites and details will be erased. Order invoices are kept, as the law requires."))) return;
      if (!confirm(t("Dernière vérification : la suppression est définitive. Continuer ?", "Last check: deletion is permanent. Continue?"))) return;
      if (api) return notice(t("La suppression en ligne arrive bientôt. En attendant, écrivez-nous sur WhatsApp : nous la faisons pour vous.", "Online deletion is coming soon. Meanwhile, message us on WhatsApp and we will do it for you."), "info");
      clear();
      notice(t("Votre compte a été supprimé.", "Your account has been deleted."));
      break;
    case "logout":
    case "erase":
    case "switch":
      if (cmd === "switch" && api) return;
      if (cmd === "erase" && !confirm(t("Effacer définitivement les données locales ?", "Permanently clear local data?"))) return;
      if (cmd === "logout" && !confirm(t("Vous déconnecter de ce téléphone ? Vos commandes restent enregistrées.", "Sign out on this phone? Your orders stay saved."))) return;
      if (token) await request("sortir", {});
      if (cmd === "switch")
        return location.replace("/?livreur");
      const identity=s.demoIdentity;
      clear();
      if(cmd==="logout" && !api) s.demoIdentity=identity;
      break;
    case "send":
    case "resend":

      if(cmd==="send") contact=d.telephone ? "+" + String(d.telephone).replace(/\D/g,"") : d.contact.trim().toLowerCase();
      if(contact===codeAddress && clockState(sentAt).wait){page="code";break;}
      if(api) await request("envoyer",{contact});
      codeAddress=contact;
      sentAt=Date.now();
      attempts=0;
      page="code";
      break;
    case "verify": {
      checkCodeTime(sentAt,attempts,t);
      if(!api){

        if(d.code!=="123456"){
          attempts++;
          throw Error(t("Code incorrect. Vérifiez les six chiffres.","Incorrect code. Check all six digits."));
        }
        codeAddress="";
        const profile=s.demoIdentity?.email===contact?s.demoIdentity.name:contact===demoEmail?"Aminata Diallo":"";
        if(!profile){page=mode==="returning"?"unknown":"register";break;}
        s.profile=profile;
        s.email=contact;
      } else {
        const r=await request("verifier",{contact,code:d.code});
        codeAddress="";
        token=r.token;
        refresh=r.refresh;
        let compte;
        try {
          ({compte}=await request("compte"));
        } catch(error) {
          token=refresh="";
          page="login";
          render();
          throw error;
        }
        if(!compte){page=mode==="returning"?"unknown":"register";break;}
        s.profile=compte.nom || compte.full_name || "";
        try { await sync(); }
        catch(error) {
          if(!token) throw error;
          notice(t("Connecté. Vos commandes s’afficheront au retour de la connexion.","Signed in. Your orders will show once you’re back online."), "info");
        }
      }
      markEntered();
      page=destination;
      break;
    }
    case "create": {
      const nom=d.prenom.trim()+" "+d.nom.trim();
      if(api) await request("creer",{nom,accord:true});
      else {
        s.email=contact;
        s.demoIdentity={email:contact,name:nom};
        s.iso=["EUR","GNF"].includes(d.iso)?d.iso:"USD";
        if(PAYS.some(p=>p[0]===d.country)) s.pays=d.country;
        else if(d.country) s.pays="ZZ";
        s.paysVu=true;
        products=avecDemandes(demoProducts(s.iso));
      }
      s.country=countries(s.lang).find(item=>item.code===d.country)?.name || "";
      s.profile=nom;
      s.notify=false;
      markEntered();
      page = reprendreDevis ? destination : "ready";
      if (reprendreDevis) bienvenue = t(`Compte créé · Bienvenue ${nom.split(" ")[0]} !`, `Account created · Welcome ${nom.split(" ")[0]}!`);
      if(api) {
        try { await sync(false); }
        catch { notice(t("Compte créé. Vos commandes s’afficheront au retour de la connexion.","Account created. Your orders will show once you’re back online."), "info"); }
      }
      break;
    }
    case "estimate": {
      // En démo, le client voit son récapitulatif sans compte : la connexion est demandée au moment de payer.
      // En mode réel, le serveur exige encore une session pour le devis (à lever côté serveur, voir CONTRAT_FRONT_BACK.md).
      if (api && !token) {
        const { save, surprise, ...a } = d;
        address = { ...a, surprise: !!surprise };
        enregistrerProche = !!save;
        reprendreDevis = true;
        entryOrigin = page;
        destination = "address";
        mode = "new";
        contact = provider = "";
        page = "login";
        break;
      }
      const { save, surprise, lien, ...a } = d;
      a.surnom = (a.surnom || "").trim() || lien || String(a.nom || "").trim().split(/\s+/)[0] || "";
      address = { ...a, surprise: !!surprise };
      if (save && !s.people.some((x) => x.tel === a.tel && x.nom === a.nom))
        s.people.push(a);
      s.selectedPerson = s.people.findIndex(x => x.nom === a.nom && x.tel === a.tel && x.quartier === a.quartier && x.repere === a.repere);
      if (s.selectedPerson >= 0) s.people[s.selectedPerson] = { ...a };
      if (api) {
        const { surnom, langue, lien, ...deliveryAddress } = address;
        const { buyer, cart } = await request("cart", {});
        quote = {
          ...(await request("quote", {
            buyer,
            revision: cart.revision,
            panier: s.cart,
            proche: deliveryAddress,
            remplacer: true,
          })),
          buyer,
        };
      } else
        quote = {
          quote: { total_cents: total() + zones.find(z=>z.district===address.quartier).fee_cents },
          dates: demoDays(),
        };
      quote.dates = availableDays(quote.dates);
      if (!quote.dates.length)
        throw Error(t("Aucune date disponible.", "No dates available."));
      page = "quote";
      break;
    }
    case "reserve": {
      // Connexion au moment de payer : le devis est recalculé après, au cas où la devise du compte change.
      if (!api && !s.profile) {
        reprendreDevis = true;
        enregistrerProche = false;
        entryOrigin = "quote";
        destination = "address";
        mode = "new";
        contact = provider = "";
        page = "login";
        break;
      }
      const { buyer, version, quote: approved } = quote;
      const memePanier = (o) => JSON.stringify(Object.entries(o.items || {}).sort()) === JSON.stringify(Object.entries(s.cart).sort());
      const memeProche = (o) => o.person?.nom === address.nom && o.person?.tel === address.tel;
      const deja = s.orders.findIndex((o) => aPayer(o) && !expiree(o) && o.currency === s.iso && memePanier(o) && memeProche(o) && (!api || o.due_on?.slice(0, 10) === d.jour));
      if (deja >= 0) {
        if (!api) s.orders[deja].due_on = d.jour;
        s.cart = {};
        savedCart = null;
        quote = null;
        index = deja;
        attempt = crypto.randomUUID();
        page = "pay";
        notice(t("Cette commande vous attendait déjà : nous l’avons reprise, sans doublon.", "This order was already waiting: we picked it up, no duplicate."), "info");
        break;
      }
      const order = api
        ? await request("reserve", {
            buyer,
            version,
            quote: approved,
            jour: d.jour,
            accord: true,
          })
        : {
            number: "DOK-" + (1000 + s.orders.length + 1),
            due_on: d.jour,
            total_cents: approved.total_cents,
            currency: s.iso,
            status: "awaiting_payment",
          };
      // Si le serveur ne renvoie pas le montant, on garde celui du devis accepté (sinon le paiement afficherait « NaN »).
      if (!Number.isFinite(order.total_cents)) order.total_cents = approved.total_cents;
      order.currency ??= approved.currency || approved.iso || s.iso;
      order.items = { ...s.cart };
      order.person = address;
      order.cree_le ??= new Date().toISOString();
      s.orders.unshift(order);
      if (!api) record(order);
      s.cart = {};
      savedCart = null;
      if (s.people[s.defaultPerson]) s.selectedPerson = s.defaultPerson;
      address = { ...s.people[s.selectedPerson] };
      quote = null;
      index = 0;
      attempt = crypto.randomUUID();
      page = "pay";
      break;
    }
    case "signaler":
      signalerOuvert = signalerOuvert === o.number ? "" : o.number;
      break;
    case "rbOuvrir":
      signalBrouillon = { numero: o.number, choix: {}, motif: "", photo: "", souhait: "rembourser", detail: "" };
      page = "signaler";
      break;
    case "rbArticle": {
      const ch = signalBrouillon.choix;
      if (ch[arg]) delete ch[arg]; else if (lignesCommande(o).some((l) => l.id === arg && l.quantite - dejaDemande(o, arg) > 0)) ch[arg] = 1;
      y = scrollY;
      break;
    }
    case "rbQte": {
      const [pid, pas] = arg.split("~");
      const l = lignesCommande(o).find((x) => x.id === pid);
      if (l) signalBrouillon.choix[pid] = Math.min(Math.max(1, (signalBrouillon.choix[pid] || 1) + Number(pas)), l.quantite - dejaDemande(o, pid));
      y = scrollY;
      break;
    }
    case "rbPack": {
      const membres = lignesCommande(o).filter((l) => l.pack?.id === arg && l.quantite - dejaDemande(o, l.id) > 0);
      const tous = membres.every((l) => signalBrouillon.choix[l.id]);
      for (const l of membres) if (tous) delete signalBrouillon.choix[l.id]; else signalBrouillon.choix[l.id] = l.quantite - dejaDemande(o, l.id);
      y = scrollY;
      break;
    }
    case "rbMotif": signalBrouillon.motif = arg; y = scrollY; break;
    case "rbSouhait": signalBrouillon.souhait = arg; y = scrollY; break;
    case "rbSansPhoto": signalBrouillon.photo = ""; y = scrollY; break;
    case "rbEnvoyer": {
      const b0 = signalBrouillon;
      if (!b0 || !Object.keys(b0.choix).length || !b0.motif) throw Error(t("Choisissez au moins un article et ce qui s’est passé.", "Choose at least one item and what happened."));
      const { detail, total_cents, lignes } = estimationSignal(o);
      const nb = s.orders.reduce((n, x) => n + (x.remboursements || []).filter((r) => r.evenements).length, 0);
      const maintenant = new Date();
      (o.remboursements ??= []).unshift({
        id: crypto.randomUUID().slice(0, 8), numero: "DOK-R-" + String(nb + 1).padStart(4, "0"), statut: "demande",
        motif: b0.motif, souhait: b0.souhait, detail: b0.detail.trim(), photo: !!b0.photo, carte: CARTE_DEMO,
        montant_cents: b0.souhait === "livrer" ? 0 : total_cents,
        lignes: detail.map((x) => { const l = lignes.find((y) => y.id === x.id); return { ...x, nom: l.p.nom, pack: l.pack?.nom || "" }; }),
        limite_reponse: new Date(maintenant.getTime() + 24 * 3600e3).toISOString(),
        evenements: [{ statut: "demande", le: maintenant.toISOString() }],
      });
      signalBrouillon = null;
      notice(t("Demande envoyée. Notre équipe vous répond sous 24 h.", "Request sent. Our team replies within 24 h."));
      page = "order";
      break;
    }
    case "rbSim": {
      const [rid, issue] = arg.split("~");
      const r = (o.remboursements || []).find((x) => x.id === rid);
      if (!r) break;
      const le = (min) => new Date(Date.now() + min * 60e3).toISOString();
      if (issue === "ok") {
        const livrer = r.souhait === "livrer";
        r.evenements.push({ statut: "accepte", le: le(0), message: livrer
          ? t("Désolés pour ce désagrément. Nous relivrons les articles signalés, sans frais.", "Sorry for the trouble. We will redeliver the reported items, free of charge.")
          : t("Désolés pour ce désagrément. Nous remboursons les articles signalés, remise comprise.", "Sorry for the trouble. We are refunding the reported items, discount included.") });
        r.statut = livrer ? "remplace" : "envoye";
        r.evenements.push({ statut: r.statut, le: le(1) });
      } else if (issue === "non") {
        r.statut = "refuse";
        r.motif_refus = t("remise confirmée", "delivery confirmed");
        r.message_equipe = t("Le code a été vérifié à la remise et la photo montre les articles. Si quelque chose nous a échappé, dites-le nous : une autre personne relira votre dossier.", "The code was verified at handover and the photo shows the items. If we missed something, tell us: someone else will review your request.");
        r.evenements.push({ statut: "refuse", le: le(0) });
      } else if (issue === "verse") {
        r.statut = "rembourse";
        r.reference = "re_…" + Math.random().toString(36).slice(2, 6);
        r.evenements.push({ statut: "rembourse", le: le(0) });
        const { paye, rembourse } = argentCommande(o);
        o.paiement = rembourse >= paye ? "refunded" : "partially_refunded";
      }
      y = scrollY;
      break;
    }
    case "rbContest": contestOuvert = arg; y = scrollY; break;
    case "rbContester": {
      const r = (o.remboursements || []).find((x) => x.id === contestOuvert);
      if (!r || r.conteste) break;
      if (!(d.message || "").trim()) throw Error(t("Dites-nous ce qui nous a échappé.", "Tell us what we missed."));
      r.conteste = true;
      r.statut = "conteste";
      r.evenements.push({ statut: "conteste", le: new Date().toISOString() });
      contestOuvert = "";
      notice(t("Contestation envoyée. Une autre personne relit votre dossier.", "Appeal sent. Someone else will review your request."));
      y = scrollY;
      break;
    }
    case "rbCopier": {
      const r = (o.remboursements || []).find((x) => x.id === arg);
      if (r) { await navigator.clipboard?.writeText(r.numero).catch(() => {}); notice(t("Numéro copié : ", "Number copied: ") + r.numero, "info"); }
      y = scrollY;
      break;
    }
    case "rbPartager": {
      const r = (o.remboursements || []).find((x) => x.id === arg);
      if (!r) break;
      const texte = `${t("Reçu de remboursement Dokkal", "Dokkal refund receipt")} ${r.numero} · ${t("commande", "order")} ${o.number} · ${money(r.montant_cents, o.currency)} · •••• ${r.carte || CARTE_DEMO} · ${quandRb(r.evenements.at(-1).le)}`;
      if (navigator.share) await navigator.share({ text: texte }).catch(() => {});
      else { await navigator.clipboard?.writeText(texte).catch(() => {}); notice(t("Reçu copié.", "Receipt copied."), "info"); }
      y = scrollY;
      break;
    }
    case "exportData": {
      const donnees = { exporte_le: new Date().toISOString(), profil: s.profile, email: contact || s.email || "", telephone: s.telephone || "", pays: s.pays, langue: s.lang, devise: s.iso, destinataires: s.people, favoris: s.fav, commandes: s.orders };
      const lien = document.createElement("a");
      lien.href = URL.createObjectURL(new Blob([JSON.stringify(donnees, null, 2)], { type: "application/json" }));
      lien.download = "dokkal-mes-donnees.json";
      lien.click();
      setTimeout(() => URL.revokeObjectURL(lien.href), 2000);
      notice(t("Fichier téléchargé.", "File downloaded."));
      break;
    }
    case "ecouterMerci":
      playAudio("voix-merci.mp3", "ecouterMerci");
      return;
    case "noter":
      return action("rate", { produits: i, livraison: i });
    case "omPay":
      omNumero = String(d.om || "").replace(/\D/g, "").slice(0, 9);
      page = "pay";
      break;
    case "omRenvoyer":
      notice(t("Nouvelle demande envoyée. Regardez votre téléphone.", "New request sent. Check your phone."));
      page = "pay";
      break;
    case "omAnnule":
      omNumero = "";
      page = "pay";
      break;
    case "omValide":
      omNumero = "";
      advance(o);
      o.moyen = "orange_money";
      record(o);
      notice(t("Paiement Orange Money confirmé.", "Orange Money payment confirmed."));
      page = "order";
      break;
    case "omLater":
      o.paiement = "a_la_livraison";
      o.moyen = "orange_money";
      advance(o);
      record(o);
      notice(t("Commande confirmée. Paiement à la livraison par Orange Money.", "Order confirmed. Pay on delivery with Orange Money."));
      page = "order";
      break;
      break;
    case "voix": {
      if (!api) { playAudio(`voix-${arg}.mp3`, "voix:" + arg); break; }
      if (o.voix?.[arg]?.url) {
        try { playAudio(await voixPrivee(o.voix[arg].url), "voix:" + arg); break; }
        catch { /* fichier indisponible : on garde la voix du téléphone */ }
      }
      const code = arg === "code" ? (await request("preuve", { numero: o.number })).code || "" : "";
      speak(texteVoix(arg, o, code), "voix:" + arg);
      break;
    }
    case "copyCode":
      await navigator.clipboard?.writeText(s.parrain?.code || "").catch(() => {});
      alert.textContent = t("Code copié.", "Code copied.");
      break;
    case "orderFilter":
      orderFilter = arg;
      break;
    case "payer":
      index = i;
      attempt = crypto.randomUUID();
      page = "pay";
      break;
    case "abandon": {
      const cible = s.orders[i];
      if (!cible || !aPayer(cible) || !confirm(t("Annuler cette commande non payée ?", "Cancel this unpaid order?"))) return;
      cancel(cible);
      notice(t("Commande annulée. Rien n’a été payé.", "Order cancelled. Nothing was charged."));
      break;
    }
    case "order":
      if (Number.isInteger(i)) index = i;
      attempt = crypto.randomUUID();
      page = "order";
      break;
    case "restore":
    case "repeat":
    case "again": {
      const source = cmd === "repeat" ? s.orders[i] : o;
      const basket = restore(cmd === "restore" ? savedCart : source.items, products);
      if (!basket) throw Error(t("Article indisponible.", "Item unavailable."));
      if (confirmReplace()) {
        if (cmd !== "restore" && source.person) {
          const { surprise, ...person } = source.person;
          address = person;
          s.selectedPerson = s.people.findIndex(a => a.nom === person.nom && a.tel === person.tel);
        }
        s.cart = basket;
        page = "cart";
      }
      break;
    }
    case "proof":
      proof = api
        ? (await request("preuve", { numero: o.number })).code
        : "123456";
      if (!proof) notice(t("Code pas encore disponible. Réessayez dans un instant.", "Code not available yet. Try again shortly."), "info");
      break;
    case "hide":
      break;
    case "simulate":
    case "advance":
    case "cancel":
    case "delay":
    case "rate":
    case "report": {
      if (cmd === "report") {
        const f = d.photoSignalement;
        delete d.photoSignalement;
        d.detail = d.detail || "";
        if (!api && f && f.name) d.photo = f.name;
        signalerOuvert = "";
      }
      if (
        cmd === "delay" &&
        arg === "cancel" &&
        !confirm(t("Confirmer l’annulation ?", "Confirm cancellation?"))
      )
        return;
      if (api) {
        const [path, body] = {
          simulate: ["simuler", { accord: true }],
          cancel: ["annuler", d],
          delay: ["retard", { choix: arg }],
          rate: ["noter", { produits: +d.produits, livraison: +d.livraison }],
          report: [
            "signaler",
            { ...d, cle: (attempt ||= crypto.randomUUID()) },
          ],
        }[cmd];
        await request(path, { numero: o.number, ...body });
        page = "orders";
        render();
        await sync();
        index = s.orders.findIndex((x) => x.number === o.number);
        if (index < 0) break;
        attempt = crypto.randomUUID();
      } else {
        if (cmd === "rate") o.note = { ...d };
        else if (cmd === "report") {
          (o.dossiers ??= []).push(d);
          notice(t("Signalement envoyé. Réponse sous 24 h.", "Report sent. Reply within 24 h."));
        }
        else {
          if (cmd === "cancel") cancel(o);
          else advance(o);
          record(o);
        }
      }
      page = "order";
      break;
    }
    default:
      await go(cmd);
  }
  render(y);
}
async function run(fn) {
  if (busy) return;
  busy = true;
  notice("");
  const stopPending=main.classList.contains("entry") ? busyMessage(main,t) : ()=>{};
  main.inert = true;
  main.setAttribute("aria-busy", "true");
  try {
    await fn();
  } catch (err) {
    const error = main.querySelector(".entryError");
    if (error) {
      error.textContent=accessError(err,t);
      const code=main.querySelector(".entryOtp input");
      if(code){code.value="";paintCode(code);}
      error.scrollIntoView({block:"nearest"});
    } else notice(
      err instanceof TypeError || err instanceof DOMException
        ? t(
            "Un souci de connexion. Réessayez dans un instant.",
            "A connection problem. Please try again in a moment.",
          )
        : err.message,
      "erreur",
    );
  } finally {
    stopPending();
    main.inert = false;
    main.removeAttribute("aria-busy");
    busy = false;
    if(page==="code")countdown();
  }
}
main.onclick = (ev) => {
  const el = ev.target.closest("button[data-action]");
  if (el?.dataset.action === "settings") {
    ev.preventDefault();
    return openPreferences(el);
  }
  if (el?.dataset.action === "assistant") return support.open();
  if (el?.dataset.action === "aideContact") return support.contact();
  if (el) {
    const id = el.dataset.action;
    run(() => action(id)).then(() => {
      if (id === "toggle" && el.isConnected) el.focus({preventScroll:true});
      if (id.startsWith("format:")) main.querySelector(`[data-action="${id}"]`)?.focus({preventScroll:true});
    });
  }
};
function showFieldError(input) {
  const label = input.closest("label");
  if (!label) return;
  let error = label.querySelector(".fieldError");
  if (input.validity.valid) {
    error?.remove();
    input.removeAttribute("aria-invalid");
    input.removeAttribute("aria-describedby");
    return;
  }
  if (!error) {
    error = document.createElement("span");
    error.className = "fieldError";
    error.id = "error-" + Array.from(main.querySelectorAll("label")).indexOf(label);
    label.append(error);
  }
  error.textContent = input.type === "checkbox"
    ? t("Cochez cette case pour continuer.", "Check this box to continue.")
    : input.validity.valueMissing
      ? t("Ce champ est obligatoire.", "This field is required.")
      : input.name === "tel"
        ? t("Saisissez 9 chiffres commençant par 6.", "Enter 9 digits starting with 6.")
        : input.validationMessage;
  input.setAttribute("aria-invalid", "true");
  input.setAttribute("aria-describedby", error.id);
}
// Le clavier peut réduire la zone visible sans redimensionner la page (iOS, Android).
let recipientFrame;
function positionRecipientField() {
  cancelAnimationFrame(recipientFrame);
  recipientFrame = requestAnimationFrame(() => {
    const input = document.activeElement;
    if (main.classList.contains("entry") && input?.matches("input,select") && window.visualViewport) {
      const v=window.visualViewport;
      const box=input.closest("label")?.getBoundingClientRect();
      if(box && box.bottom>v.offsetTop+v.height-24) window.scrollBy(0,box.bottom-v.offsetTop-v.height+24);
      return;
    }
    const editing = input?.matches("input:not([type=checkbox])") &&
      input.form?.querySelector(".guineaPhone");
    const viewport = window.visualViewport;
    const height = viewport?.height ?? innerHeight;
    const offset = viewport?.offsetTop ?? 0;
    const covered = Math.max(0, innerHeight - height);
    const wasOpen = main.style.getPropertyValue("--keyboard-space");
    if (editing && covered > 0 && viewport.scale === 1) {
      main.style.setProperty("--keyboard-space", covered + "px");
    } else {
      main.style.removeProperty("--keyboard-space");
    }
    if (!editing && !wasOpen) return;
    const form = main.querySelector("form:has(.guineaPhone)");
    if (!form) return;
    const navTop = main.querySelector("nav")?.getBoundingClientRect().top ?? innerHeight;
    const bottom = Math.min(navTop, offset + height) - 16;
    if (wasOpen && covered < 1 && form.getBoundingClientRect().bottom + scrollY <= navTop - 8) {
      window.scrollTo(0, 0);
      return;
    }
    if (!editing) return;
    const back = main.querySelector(".screen > .link:first-child");
    const top = offset + (back?.offsetHeight ?? 0) + 12;
    const box = input.closest("label").getBoundingClientRect();
    const submit = input.name === "repere" && input.form.querySelector("button.wide");
    const end = submit && submit.getBoundingClientRect().bottom - box.top <= bottom - top
      ? submit.getBoundingClientRect().bottom : box.bottom;
    if (end > bottom) window.scrollBy(0, end - bottom);
    else if (box.top < top) window.scrollBy(0, box.top - top);
  });
}
for (const event of ["focusin", "focusout", "input"]) {
  main.addEventListener(event, positionRecipientField);
}
window.addEventListener("resize", positionRecipientField);
window.visualViewport?.addEventListener("resize", positionRecipientField);
window.visualViewport?.addEventListener("scroll", positionRecipientField);

main.addEventListener("invalid", ev => {
  const input = ev.target;
  if ((!input.required && input.id!=="findCountry") || !input.closest("label")) return;
  ev.preventDefault();
  showFieldError(input);
  if (input !== input.form?.querySelector(":invalid")) return;
  input.focus();
  // Une fois tous les messages affichés, garder le premier champ en vue.
  requestAnimationFrame(() => {
    if (!input.isConnected) return;
    if (input.form.querySelector(".guineaPhone") && window.visualViewport?.height < innerHeight) {
      positionRecipientField();
      return;
    }
    const last = Array.from(input.form.querySelectorAll(".fieldError")).pop();
    if (!last) return;
    const bottom = main.querySelector("nav")?.getBoundingClientRect().top ?? innerHeight;
    const top = input.closest("label").getBoundingClientRect().top;
    const submit = input.form.querySelector("button.wide");
    const end = submit && last.compareDocumentPosition(submit) & Node.DOCUMENT_POSITION_FOLLOWING ? submit : last;
    const overlap = end.getBoundingClientRect().bottom + 16 - bottom;
    const back = input.form.querySelector(".guineaPhone")
      && main.querySelector(".screen > .link:first-child");
    const inset = back ? back.offsetHeight + (parseFloat(getComputedStyle(back).top) || 0) : 0;
    // Montrer tout le formulaire si la place le permet, sinon privilégier le champ en erreur.
    if (back && end.getBoundingClientRect().bottom + window.scrollY <= bottom - 8) {
      window.scrollTo(0, 0);
    } else {
      window.scrollBy(0, Math.min(top - inset - 16, Math.max(0, overlap)));
    }
  });
}, true);
main.addEventListener("input", (ev) => { if (ev.target.name === "rbDetail" && signalBrouillon) signalBrouillon.detail = ev.target.value; });
main.addEventListener("change", (ev) => {
  if (ev.target.name === "rbPhoto" && ev.target.files?.[0] && signalBrouillon) { run(async () => { signalBrouillon.photo = await photoDemande(ev.target.files[0]); render(scrollY); }); return; }
  if (ev.target.name !== "demandePhoto" || !ev.target.files?.[0]) return;
  garderBrouillon();
  run(async () => { brouillon.photo = await photoDemande(ev.target.files[0]); render(scrollY); });
});
main.onsubmit = (ev) => {
  ev.preventDefault();
  const d = Object.fromEntries(new FormData(ev.target));
  if (ev.target.id === "preferences") return applyPreferences(d);
  run(() => action(ev.target.dataset.action, d));
};
function paintCode(input) {
  input.closest(".entryOtp").querySelectorAll("i").forEach((el,i)=>{
    el.textContent=input.value[i]||"";
    el.classList.toggle("current",i===input.value.length);
  });
}
main.oninput = (ev) => {
  const input = ev.target;
  if (input.name==="code" && page==="code") {
    input.value=cleanCode(input.value);
    if (input.hasAttribute("aria-invalid")) showFieldError(input);
    paintCode(input);
    main.querySelector(".entryError").textContent="";
    if(input.value.length===6) input.form.requestSubmit();
    countdown();
    return;
  }
  if (input.name === "tel") {
    const number = localPhone(input.value);
    if (number !== input.value) input.value = number;
  }
  if (input.hasAttribute("aria-invalid")) showFieldError(input);
  if (ev.target.type === "search") query = ev.target.value;
  else return;
  const hero = main.querySelector(".welcome");
  if (hero) {
    hero.hidden = !!query;
    main.querySelector(".section-title h2").textContent = query
      ? t("Résultats", "Results")
      : t("Les essentiels", "Essentials");
  }
  main.querySelector("#results").innerHTML = cards();
  support.position();
};
async function loadCatalogue() {
    catalogueFailed = true;
    verifierDemandes();
    const r = await request("catalogue");
    catalogueDays = availableDays(r.dates);
    const rank = new Map(catalog.map((p,i)=>[p.id,i]));
    products = avecDemandes(r.offres
      .filter((p) => p.available && p.iso === "USD")
      .map((p) => ({
        ...p.fiche,
        id: p.id,
        amount_cents: p.amount_cents,
        images: catalog.find((c) => c.id === p.id)?.images,
      }))
      .sort((a,b)=>(rank.get(a.id) ?? Infinity)-(rank.get(b.id) ?? Infinity)));
    zones = r.zones.filter((z) => z.available);
    const missing = Object.keys(s.cart).filter(id=>!products.some(p=>p.id===id));
    if (missing.length) {
      for (const id of missing) delete s.cart[id];
      notice(t("Quelques articles ne sont plus disponibles : nous les avons retirés du panier.","Some items are no longer available, so we removed them from your cart."), "info");
    }
    catalogueFailed = false;
}
if (api) await run(loadCatalogue);
render();
