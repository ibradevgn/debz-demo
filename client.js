import {accessDraft,accessError,busyMessage,clockState,checkCodeTime,codeClock} from "./access.js";
import {setupCountry,countries} from "./countries.js";
import {entryView,entryPages,demoEmail,cleanCode} from "./entry.js";
import {groupOffers, optionsFor, chooseOffer} from "./formats.js";
const chosenFormats = new Set();
import { quartiers } from "./mamou.js";
import { catalog, english, cases } from "./catalog.js";
import {
  fresh,
  demoProducts,
  restore,
  advance,
  cancel,
  steps,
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
const api = new URLSearchParams(location.search).has("api");
const key = "debz-demo-v3";
let s = fresh();
if (!api)
  try {
    s = JSON.parse(sessionStorage.getItem(key)) || s;
  } catch {}
const registration=accessDraft("debz.registration."+(api?"pilot":"demo"));
const resume=registration.read();
let codeAddress="",temporaryName=null;
const firstKey = "debz.intro.v1";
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
import { createSupport, supportLinks, whatsapp } from "./support.js";
const support = createSupport({
  t,
  getZones: () => zones,
  navigate: (id) => run(() => action(id)),
});
const label = (v) => e(t(v, english[v] || v));
const money = (n, iso = s.iso) =>
  (n / 100).toLocaleString(t("fr-FR", "en-US"), {
    style: "currency",
    currency: iso,
  });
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
const check = (id, text, val = false) =>
  `<label class="check"><input type="checkbox" name="${id}" ${val ? "checked" : ""}>${text}</label>`;
const select = (name, text, values, value) =>
  `<label>${text}<select name="${name}" required>${values.map(([id, title]) => `<option value="${e(id)}" ${id === value ? "selected" : ""}>${title}</option>`).join("")}</select></label>`;
const total = () => sum(products, s.cart);
const notice = (text, added = false) => {
  alert.classList.toggle("added", added);
  clearTimeout(timer);
  alert.textContent = text;
  timer = setTimeout(() => {
    alert.textContent = "";
    alert.classList.remove("added");
  }, added ? 1500 : 5000);
};
const remember = () => {
  if (!api)
    try {
      sessionStorage.setItem(key, JSON.stringify(s));
    } catch {
      notice(t("Sauvegarde locale indisponible", "Local storage unavailable"));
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
  if (!api) products = demoProducts("USD");
}
async function request(path, data, retry = true) {
  if (!navigator.onLine) throw Error(t("Hors ligne. Reconnectez-vous pour continuer.","Offline. Reconnect to continue."));
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = "Bearer " + token;
  const r = await fetch("/v1/" + path, {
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
        "Action refusée ou données modifiées. Actualisez.",
        "Action declined or data changed. Refresh first.",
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
  return `<span class="photos ${p.rayon === "packs" ? "bundle" : ""}">${p.images?.length ? p.images.map((f) => `<img src="${e(f)}.webp" alt="">`).join("") : '<img src="192.png" alt="">'}</span>`;
}
function quantity(p, i) {
  const n = s.cart[p.id] || 0;
  return `<div class="quantity ${n ? "selected" : ""}">${n ? `<button aria-label="${t("Retirer", "Remove")} ${label(p.nom)} · ${label(p.detail)}" data-action="minus:${i}">−</button><span>${n}</span>` : ""}<button aria-label="${t("Ajouter", "Add")} ${label(p.nom)} · ${label(p.detail)}" data-action="add:${i}">+${n ? "" : " <span>" + t("Ajouter", "Add") + "</span>"}</button></div>`;
}
const heart = (p, i) =>
  `<button class="love" aria-label="${t("Favoris", "Favorites")} · ${label(p.nom)}" aria-pressed="${s.fav.includes(p.id)}" data-action="fav:${i}">${icon("heart")}</button>`;
function formatPicker(product, options) {
  if (options.length < 2) return "";
  return `<div class="formatPicker" role="group" aria-label="${t("Format", "Size")} · ${label(product.nom)}">
    ${options.map(({p,i,size,kind}) => `<button type="button" data-action="format:${i}"
      aria-pressed="${p.id === product.id}" aria-label="${label(p.nom)} · ${size}${p.id === "riz-ciao-50" ? t(" transparent", " clear bag") : ""}${s.cart[p.id] ? " · " + s.cart[p.id] + t(" au panier"," in cart") : ""}">
      <span>${size}</span>${kind ? `<small>${p.id === "riz-ciao-50" ? t("Transparent", "Clear bag") : kind}</small>` : ""}
      ${s.cart[p.id] ? `<b>×${s.cart[p.id]}</b>` : ""}
    </button>`).join("")}
  </div>`;
}
function cardDetail(p) {
  if (p.rayon !== "packs") return `<small>${label(p.detail)}</small>`;
  const contents = {
    "pack-essentiel": t("10 kg d’oignons + 5 L d’huile", "10 kg onions + 5 L oil"),
    "pack-famille": t("50 kg de riz + 20 L d’huile", "50 kg rice + 20 L oil"),
    "pack-grande-famille": t("50 kg de riz + 20 L d’huile + 50 kg de sucre", "50 kg rice + 20 L oil + 50 kg sugar"),
  };
  return `<small class="packContents">${contents[p.id] || label(p.detail)}</small>`;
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
        match &&
        normalize(
          [p.nom, p.detail, english[p.nom], english[p.detail]].join(" "),
        ).includes(normalize(query))
      );
    });
  if (!rows.length)
    return products.length
      ? "<p>" +
          t("Aucun produit dans cette sélection.", "No matching products.") +
          "</p>" +
          link("products", t("Tout afficher", "Show all"))
      : link("reload", t("Réessayer", "Try again"));
  const home = page === "shop" && !query;
  if (home) {
    const featured = [
      "riz-premium-50",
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
          `<article class="pick${options.length > 1 ? " adjustable" : ""}">
            <button class="product" data-action="detail:${i}">${photo(p)}
            <span class="pickInfo"><span>${label(p.nom)}</span>${cardDetail(p)}<strong>${money(p.amount_cents)}</strong></span></button>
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
  return `<button class="recipientLine" data-action="${action}">
    ${icon("pin")}<span class="targetCity">${t("Livraison à", "Delivery to")}
    ${name ? `<strong>${e(name)}</strong><span>·</span>` : ""}<span>${city}</span></span>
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
  return `<p class="nextSlot">${demo ? t("Démo · Livraison dès le ","Demo · Delivery from ") : t("Prochaine livraison disponible le ","Next delivery available on ")}${date(first)}</p>`;
}
function welcome() {
  return `<div class="welcome" ${query ? "hidden" : ""}>
    <section class="familyHeader">
      ${recipientLine()}
      ${nextSlot(api ? catalogueDays : demoDays(),!api)}
    </section>
    ${departments()}</div>`;
}
function shop() {
  const home = page === "shop";
  return `<div class="lookup">${icon("search")}<input type="search" aria-label="${t("Recherche", "Search")}" placeholder="${t("Chercher un produit", "Search products")}" value="${e(query)}"></div>
 ${home ? welcome() : ""}
 <div class="section-title"><h2>${home ? (query ? t("Résultats", "Results") : t("Les essentiels", "Essentials")) : t("Produits", "Products")}</h2>${home ? b("products", t("Tout voir", "View all"), "link") : ""}</div>
 ${
   home
     ? ""
     : `<div class="filters">${Object.entries(sections())
         .filter(
           ([k]) =>
             ["all", "fav", "cart"].includes(k) ||
             products.some((p) => p.rayon === k),
         )
         .map(
           ([k, v]) =>
             `<button data-action="filter:${k}" aria-pressed="${category === k}">${v}</button>`,
         )
         .join(
           "",
         )}</div>`
 }
 <div id="results">${cards()}</div>`;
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
function detail() {
  const p = products[index];
  return (
    heading(label(p.nom), "backList") +
    `<article class="detail">${heart(p, index)}${photo(p)}<p>${label(p.detail)}</p>${formatPicker(p, optionsFor(p.id, products.map((p,i) => ({p,i}))))}${(p.compris || []).map((k) => "<p>✓ " + label(k) + "</p>").join("")}<h2>${money(p.amount_cents)}</h2>${quantity(p, index)}</article>` +
    link("cart", t("Voir le panier", "View cart")) +
    related(p)
  );
}
let removedItem, editingFormat;
function cartItem(p, i) {
  const options = optionsFor(p.id, products.map((p,i) => ({p,i})));
  const current = options.find(option => option.i === i);
  const format = current ? `<button class="cartSize" data-action="cartSize:${i}" aria-expanded="${editingFormat === i}">
    ${current.size}${current.kind ? " · " + (p.id === "riz-ciao-50" ? t("Transparent","Clear bag") : current.kind) : ""} ${icon("chevron")}</button>` : cardDetail(p);
  return `<article class="basket">
    ${photo(p)}
    <div class="cartInfo"><h3>${label(p.nom)}</h3>${format}</div>
    <button class="removeItem" data-action="removeItem:${i}" aria-label="${t("Supprimer","Remove")} ${label(p.nom)} · ${label(p.detail)}">
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></svg>
    </button>
    ${editingFormat !== i ? "" : `<div class="cartOptions">${options.map(({p:v,i:j,size,kind}) =>
      `<button data-action="swap:${i}:${j}" aria-pressed="${i === j}">${size} ${v.id === "riz-ciao-50" ? t("Transparent","Clear bag") : kind || ""}<span>${money(v.amount_cents)}</span></button>`).join("")}</div>`}
    <div class="row">${quantity(p,i)}<div class="cartPrice"><strong>${money(s.cart[p.id]*p.amount_cents)}</strong>
    <small>${money(p.amount_cents)}${t(" l’unité"," each")}</small></div></div>
  </article>`;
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
    ${b("products",t("Explorer les produits","Browse products"))}</div>`;
  const name = nickname(address);
  const zone = zones.find(z => z.district === address.quartier);
  const fee = zone?.fee_cents ?? Math.min(...zones.map(z => z.fee_cents));
  const fixedFee = zone || zones.every(z=>z.fee_cents===fee);
  return heading + (name ? recipientLine("address") : "") +
    products.map((p,i) => s.cart[p.id] ? cartItem(p,i) : "").join("") +
    `<section class="cartSummary">
      <div class="row">${t("Sous-total","Subtotal")}<span>${money(total())}</span></div>
      ${zones.length ? `<div class="row">${t("Livraison à Mamou","Delivery to Mamou")}${fixedFee ? "" : t(" dès"," from")}<span>${!fee && fixedFee ? t("Incluse","Included") : money(fee)}</span></div>
      <div class="row cartTotal">${fixedFee ? t("Total estimé","Estimated total") : t("Total estimé à partir de","Estimated total from")}<strong>${money(total()+fee)}</strong></div>
      <small>${t("Le devis confirmera le total selon le quartier.","The quote will confirm the total for the district.")}</small>` : t("Aucun quartier ouvert.","No open districts.")}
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
  const title = heading(t("Mes proches", "My recipients"));
  const add = b("edit:-1",t("+ Ajouter un destinataire","+ Add recipient"));
  if (!s.people.length) return title + `<div class="emptyCart emptyPeople">
    <svg width="128" height="112" viewBox="0 0 128 112" aria-hidden="true">
      <circle cx="64" cy="56" r="54" fill="var(--accent)"/>
      <g stroke="currentColor" stroke-width="3.2" stroke-linecap="round" fill="white">
        <circle cx="48" cy="47" r="13"/><circle cx="83" cy="53" r="10"/>
        <path d="M69 83a16 16 0 0 1 32 0M25 83a23 21 0 0 1 46 0"/>
        <path fill="currentColor" stroke-width="1" d="M70 34C47 20 67 11 70 22C77 12 92 22 70 34Z"/>
      </g>
    </svg>
    <h2>${t("Gardez vos proches à portée de main","Keep your loved ones close")}</h2>
    <p>${t("Enregistrez leurs coordonnées pour leur envoyer des courses plus facilement.","Save their details to send groceries more easily.")}</p>
    ${add}</div>`;
  return title + `<p class="defaultNote">${t("Le destinataire par défaut est présélectionné pour vos prochaines commandes.","Your default recipient is preselected for future orders.")}</p>` +
    s.people.map((a,i) => `<article class="personCard">
      <div class="identityName"><span class="monogram">${initials(nickname(a))}</span>
      <div><h2>${e(nickname(a))}</h2><small>${e(a.nom)}</small></div>
      ${b("edit:"+i,t("Modifier","Edit"),"link")}</div>
      <p>${city} · ${e(a.quartier)}<br>${e(a.repere)}<br>+224 ${e(localPhone(a.tel).replace(/^(...)(..)(..)(..)$/, "$1 $2 $3 $4"))}</p>
      <div class="row"><button class="link defaultPerson" aria-pressed="${s.defaultPerson===i}" data-action="defaultPerson:${i}">
      ${s.defaultPerson===i ? icon("check")+t("Par défaut","Default") : t("Définir par défaut","Set as default")}</button>
      ${b("remove:"+i,t("Supprimer","Delete"),"link removePerson")}</div></article>`).join("") + add;
}
function addressPage() {
  return (
    "<h1>" +
    t("Votre proche", "Your recipient") +
    "</h1>" +
    local() +
    s.people
      .map((p, i) => link("pick:" + i, e(nickname(p)) + " · " + e(p.quartier)))
      .join("") +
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
            "Enregistrer ce proche sur cet appareil",
            "Save recipient on this device",
          ),
        ) +
        (api
          ? consent(
              t(
                "Remplacer mon panier de test enregistré.",
                "Replace my saved test cart.",
              ),
            )
          : ""),
      t("Obtenir le devis", "Get a quote"),
    )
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
  return (
    `<h1>${t("Vérifier la réservation", "Review reservation")}</h1><article><h3>${e(address.nom)}</h3><p>${e(address.tel)} · ${e(address.quartier)}<br>${e(address.repere)}</p>${address.surprise ? "<b>Surprise</b>" : ""}${summary(s.cart)}${api ? "" : "<p>" + t("Livraison", "Delivery") + " · " + money(zones.find(z=>z.district===address.quartier).fee_cents) + "</p>"}<div class="row checkoutSum">${t("Total du devis","Quote total")}<strong>${money(quote.quote.total_cents)}</strong></div><small>${t("Livraison incluse","Delivery included")} · ${s.iso}</small></article>${nextSlot(quote.dates)}` +
    form(
      "reserve",
      select(
        "jour",
        t("Date de livraison", "Delivery date"),
        quote.dates.map((d) => [d, date(d)]),
      ) +
        consent(
          t(
            "Je confirme ces articles, ce montant et cette date pour un test sans débit.",
            "I confirm the items, price and date for a test with no charge.",
          ),
        ),
      t("Réserver en test", "Test reservation"),
    ) +
    link("address", t("Modifier", "Edit"))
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
function orderOverview(o, detail = false) {
  const who = nickname(o.person);
  const lines = Object.entries(o.items || {});
  const product = products.find(p => p.id === lines[0]?.[0]);
  const preview = product ? `${e(lines[0][1]?.quantity ?? lines[0][1])} × ${label(product.nom)} · ${label(product.detail)}${lines.length > 1 ? " +" + (lines.length - 1) : ""}` : "";
  return `<div class="orderMeta">${orderBadge(o)}<span>${e(o.number)}</span></div>
    <div class="orderOverview">
      ${product ? photo(product) : `<span class="orderParcel">${icon("orders")}</span>`}
      <div><h2>${who ? e(who) + " · " + city : t("Commande ", "Order ") + e(o.number)}</h2>
      ${detail && o.person?.quartier ? `<small>${e(o.person.nom)} · ${e(o.person.quartier)}</small>` : ""}
      ${orderDate(o) ? `<small>${orderDate(o)}</small>` : ""}
      ${!detail && preview ? `<small>${preview}</small>` : ""}
      <strong>${amount(o)}</strong></div>
    </div>`;
}
function orders() {
  const title = `<h1>${t("Commandes","Orders")}</h1>`;
  if (!s.orders.length) return title + `<div class="emptyCart emptyOrders">
    <svg width="128" height="112" viewBox="0 0 128 112" aria-hidden="true">
      <circle cx="64" cy="56" r="54" fill="var(--accent)"/>
      <g stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" fill="white">
        <path d="M29 39 64 21l35 18v39L64 96 29 78Z"/>
        <path d="M29 39l35 18 35-18M64 57v39M46 30l36 18v11"/>
        <path fill="currentColor" stroke-width="1" d="M46 76C25 59 43 55 46 64C52 56 66 69 46 76Z"/>
      </g>
    </svg>
    <h2>${t("Vous n’avez pas encore de commande","No orders yet")}</h2>
    <p>${t("Suivez ici vos courses, de la préparation à la livraison à vos proches.","Track your groceries here, from preparation to delivery to your loved ones.")}</p>
    ${b("products",t("Explorer les produits","Browse products"))}</div>`;
  const filters = [["all", t("Toutes","All")],["active",t("En cours","In progress")],["closed",t("Terminées","Past orders")]];
  const rows = s.orders.map((o,i)=>({o,i}))
    .filter(({o}) => orderFilter === "all" || closedOrder(o) === (orderFilter === "closed"))
    .sort((a,b) => Number(closedOrder(a.o)) - Number(closedOrder(b.o)));
  return `<div class="row">${title}<button data-action="orders" class="orderRefresh" aria-label="${t("Actualiser les commandes","Refresh orders")}">${icon("refresh")}</button></div>
    <div class="filters orderFilters">${filters.map(([key,text]) => `<button data-action="orderFilter:${key}" aria-pressed="${orderFilter===key}">${text}</button>`).join("")}</div>
    ${rows.map(({o,i}) => `<article class="orderCard">${orderOverview(o)}
      <div class="orderActions">${b("order:"+i, closedOrder(o) ? t("Voir les détails","View details") : o.status === "awaiting_payment" ? t("Reprendre le paiement","Continue to payment") : t("Suivre ma commande","Track my order"))}
      ${delivered(o) && Object.keys(o.items || {}).length ? link("repeat:"+i,t("Commander à nouveau","Order again")) : ""}</div>
    </article>`).join("") || `<p>${orderFilter==="active" ? t("Aucune commande en cours.","No active orders.") : t("Aucune commande terminée.","No past orders.")}</p>`}`;
}
function trackingSteps(o, stage, done, paid) {
  if (stage < 0 && !done) return "";
  const labels = [
    paid ? t("Paiement confirmé","Payment confirmed") : stage === 0 ? status(steps[0]) : t("Paiement","Payment"),
    t("Commande confirmée","Order confirmed"),
    stage > 2 || done ? t("Achats effectués","Shopping complete") : t("Achats","Shopping"),
    t("Préparation","Packing"), t("En livraison","Out for delivery"), t("Livrée","Delivered")
  ];
  return `<ol class="orderSteps">${labels.map((text,i) => {
    const complete = i === 0 ? paid : done || i < stage;
    const current = !done && i === stage && !complete;
    return `<li class="${complete ? "passed" : ""}" ${current ? 'aria-current="step"' : ""}>
      <span>${complete ? icon("check") : ""}</span>${text}
      ${current ? `<small>${t("En cours","Current")}</small>` : ""}</li>`;
  }).join("")}</ol>`;
}
function order() {
  const o = s.orders[index],
    done = delivered(o),
    paid = ["paid", "partially_refunded"].includes(o.paiement),
    stage = steps.indexOf(o.status);
  const score = (name) =>
    select(
      name,
      name === "livraison"
        ? t("Livraison", "Delivery")
        : t("Produits", "Products"),
      [
        ["", t("Choisir une note", "Select a rating")],
        ...[5, 4, 3, 2, 1].map((n) => [n, n + " / 5"]),
      ],
    );
  const reason = field("detail", t("Détails", "Details"), 'maxlength="300"');
  const actions = [];
  if (o.status === "awaiting_payment")
    actions.push(b("pay", t("Paiement de test", "Test payment")));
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
      <small>${t("Partagez ce code avec votre proche uniquement à la remise.","Share this code with your recipient only at handover.")}</small>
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
  else if (
    !o.retard &&
    (stage === 1 ||
      (!api && stage === 0) ||
      (api && paid && !done && o.status !== "cancelled"))
  )
    actions.push(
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
  if (done && !o.note)
    actions.push(
      "<details><summary>" +
        t("Donner mon avis", "Rate order") +
        "</summary>" +
        form(
          "rate",
          score("livraison") + score("produits"),
          t("Envoyer mon avis", "Submit rating"),
        ) +
        "</details>",
    );
  if (o.note)
    actions.push("<p>" + t("Avis enregistré", "Rating recorded") + "</p>");
  if (paid || done)
    actions.push(
      "<details><summary>" +
        t("Signaler un problème", "Report a problem") +
        "</summary>" +
        form(
          "report",
          select(
            "motif",
            t("Motif", "Reason"),
            Object.entries(cases.motifs).map(([k, v]) => [k, v[t(0, 1)]]),
          ) + reason,
          t("Envoyer le signalement", "Send report"),
        ) +
        "</details>",
    );
  const who = nickname(o.person);
  const message = done && typeof o.remise==="string" && Number.isFinite(Date.parse(o.remise)) && who
    ? e(who) + t(" a bien reçu ses courses à ", " received their groceries in ") + city + "."
    : o.status === "confirmed" && who && o.due_on && !o.retard
      ? e(who) + t(" recevra sa commande à ", " will receive their order in ") + city + t(" d’ici le ", " by ") + date(o.due_on) + "." : "";
  const again = Object.keys(o.items || {}).length ? b("again",t("Commander à nouveau","Order again"),done ? "wide" : "wide soft") : "";
  const title = done ? t("Commande livrée","Order delivered") : o.status === "in_delivery"
    ? t("Votre commande est en route","Your order is on its way") : t("Suivi de commande","Order tracking");
  return (
    heading(title,"orders") +
    (message ? `<p class="familyNote">${message}</p>` : "") +
    `<article class="orderCard orderDetail">${orderOverview(o,true)}
      ${o.status==="confirmed" && !s.alertChoice && !s.notify ? `<div class="entryHint"><strong>${t("Suivre ma commande","Track my order")}</strong><p>${t("Afficher les alertes dans DEBZ à l’ouverture de l’application.","Show in-app updates when you open DEBZ.")}</p>${b("alertChoice:yes",t("Activer les alertes","Enable alerts"))}${link("alertChoice:later",t("Plus tard","Later"))}</div>` : ""}
      ${handover}
      ${done && o.items && Object.keys(o.items).length ? `<p class="deliveryCount">${t("Articles commandés","Items ordered")} · ${Object.values(o.items).reduce((sum,v)=>sum+Number(v.quantity??v),0)}</p>` : ""}
      ${done ? again : ""}
      ${trackingSteps(o,stage,done,paid)}
      ${o.items ? `<div class="orderContents">${summary(o.items)}</div>` : ""}
      ${actions.join("")}${done ? "" : again}
    </article>${supportLinks(t,o.number)}` +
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
    (o.remboursements || [])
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
        <div><h2>${connected ? e(name) : t("Bienvenue chez DEBZ","Welcome to DEBZ")}</h2>
        ${connected ? (contact ? `<small>${e(contact)}</small>` : "") +
          b("profile",t("Modifier mon profil","Edit my profile"),"link")
          : `<small>${t("Retrouvez vos proches, vos favoris et vos commandes.","Find your recipients, favorites and orders.")}</small>`}
        </div>
      </div>
      ${connected ? "" : b("login",t("Se connecter ou créer un compte","Sign in or create an account"))}
    </div>
    ${group(t("Mon espace","My space"),
      row(connected ? "profile" : "login","account",t("Mes informations","My profile")) +
      row("people","people",t("Mes proches","Recipients"),count(s.people.length,t("destinataire","recipient"),t("destinataires","recipients"))) +
      row("favorites","heart",t("Mes favoris","Favorites"),count(s.fav.length,t("produit","product"),t("produits","products"))))}
    ${group(t("Préférences","Preferences"),
      (api && !token ? row("login","alerts","Notifications",t("Se connecter","Sign in")) :
        `<button type="button" class="accountRow notifySwitch" role="switch" aria-checked="${s.notify}" data-action="toggle">
          ${icon("alerts")}<span>Notifications</span><i aria-hidden="true"></i></button>` +
        row("alerts","history",t("Historique des alertes","Alert history"))) +
      row("settings","globe",t("Langue et devise","Language and currency"),t("Français","English")+" · "+s.iso))}
    ${group(t("Assistance et confidentialité","Support and privacy"),
      row("help","help",t("Centre d’aide","Help center")) + whatsapp(t, null, true) +
      row("terms","document",t("Conditions d’utilisation","Terms of use")) +
      row("privacy","shield",t("Confidentialité","Privacy")) +
      row("credits","document",t("Crédits photos","Photo credits")) +
      row("delete","lock",t("Gérer mes données","Manage my data")))}
    ${!api ? link("switch",t("Démo · Mode livreur","Demo · Driver mode")) : ""}
    ${connected ? link("logout",t("Se déconnecter","Sign out")) : ""}`;
}
const terms = () =>
  t(
    "Pilote fictif à Mamou. Les prix et dates servent aux essais. Aucun débit, achat ou remboursement réel. Utilisez des coordonnées fictives. La démo utilise le stockage de cet onglet. Le pilote transmet les données saisies pour les commandes et le compte au serveur local. Effacer les données locales ne supprime pas les enregistrements du pilote.",
    "Fictional Mamou pilot. Prices and dates are for testing only. No real charge, purchase or refund. Use fictional details. The demo uses tab storage. The pilot sends order and account details to the local server. Clearing local data does not delete pilot records.",
  );
const views = {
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
    form(
      "saveProfile",
      (contact ? "<p>" + e(contact) + "</p>" : "") +
      (s.country ? "<p>"+e(s.country)+"</p>" : "") +
      field(
        "nom",
        t("Nom affiché", "Display name"),
        'maxlength="100" value="' + e(s.profile) + '"',
      ) +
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
      .join("") || "<p>" + t("Aucune alerte.", "No alerts.") + "</p>"),
  terms: () =>
    heading(t("Conditions et confidentialité", "Terms and privacy")) +
    "<article>" +
    terms() +
    "</article>",
  privacy: () =>
    heading(t("Confidentialité","Privacy")) +
    "<article><h2>" + t("Vos données","Your information") + "</h2><p>" +
    (api ? t("Le pilote transmet les informations du compte et des commandes au serveur local. Les proches enregistrés ici restent en mémoire pendant cette session.","The pilot sends account and order details to the local server. Saved recipients are kept in memory for this session.")
      : t("Le profil de démo, les proches, les favoris et les commandes sont enregistrés dans cet onglet. Utilisez uniquement des données fictives.","Your demo profile, recipients, favorites and orders are saved in this tab. Only use fictional information.")) +
    "</p><p>" + t("WhatsApp s’ouvre séparément. Vous choisissez d’envoyer le message.","WhatsApp opens separately. You decide whether to send a message.") + "</p></article>" +
    link("delete",t("Gérer mes données","Manage my data")),
  // Page obligatoire tant que ces photos de Wikimedia Commons sont affichées (même liste que web/…/credits).
  credits: () =>
    heading(t("Crédits photos","Photo credits")) +
    "<article><p>" + t("Photos partagées par leurs auteurs sur Wikimedia Commons. Nous les avons recadrées et réduites.","Photos shared by their authors on Wikimedia Commons. We cropped and resized them.") + "</p>" +
    [
      [t("Bol de sucre","Bowl of sugar"), "Douglas P Perkins", "Bowl_of_white_sugar.jpg", "CC BY 3.0", "https://creativecommons.org/licenses/by/3.0/"],
      [t("Bol de riz étuvé","Bowl of parboiled rice"), "Uthman salma", "A_Bowl_of_Raw_Parboiled_Rice.jpg", "CC0", "https://creativecommons.org/publicdomain/zero/1.0/"],
    ].map(([title, author, file, licence, url]) =>
      `<p><a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}" target="_blank" rel="noopener noreferrer"><strong>${title}</strong></a><br>${author} · <a href="${url}" target="_blank" rel="noopener noreferrer">${licence}</a></p>`
    ).join("") +
    "<p>" + t("Les images des produits sont des illustrations. L’emballage livré peut varier.","Product images are illustrations. The delivered packaging may vary.") + "</p></article>",
  delete: () =>
    heading(t("Gérer mes données", "Manage my data")) +
    "<p>" +
    (api ? t("Cette action ferme la session et efface les données locales. Le compte et les commandes sur le serveur sont conservés.","This signs you out and clears local data. Your server account and orders are kept.")
      : t("Le profil de démo, les proches, les favoris, le panier et les commandes de cet onglet seront effacés définitivement.","Your demo profile, recipients, favorites, cart and orders in this tab will be permanently cleared.")) +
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
              "Supprimer mon profil de démonstration, mes proches et mes commandes.",
              "Delete my demo profile, recipients and orders.",
            ),
      ),
      t("Effacer les données locales", "Erase local data"),
    ),
  help: () =>
    heading(t("Centre d’aide", "Help center")) +
    supportLinks(t) +
    [
      [
        t("Où livrez-vous ?", "Where do you deliver?"),
        t(
          "À Mamou. Les quartiers ouverts et leurs frais figurent à l’étape Proche.",
          "In Mamou. Areas and fees are shown at the recipient step.",
        ),
      ],
      [
        t("Mon proche doit-il payer ?", "Does my recipient pay?"),
        t(
          "Non. Aucun paiement réel dans cet essai.",
          "No. No real payments in this test.",
        ),
      ],
      [
        t("Comment vérifier la remise ?", "How is delivery verified?"),
        t(
          "Quand la commande est en route, ouvrez son suivi. Transmettez le code au proche à l’arrivée du livreur.",
          "Open tracking while the order is out for delivery. Share the code with your recipient when the driver arrives.",
        ),
      ],
      [
        t("Un problème ?", "Need help?"),
        t(
          "Ouvrez la commande pour signaler un problème et consulter les réponses et remboursements.",
          "Open the order to report a problem and check replies and refunds.",
        ),
      ],
    ]
      .map(
        ([a, d]) =>
          "<details><summary>" + a + "</summary><p>" + d + "</p></details>",
      )
      .join("") +
    link("orders", t("Mes commandes", "My orders")),
  pay: () =>
    heading(t("Paiement simulé", "Simulated payment"), "order") +
    `<article><strong>${e(nickname(s.orders[index].person) || city)} · ${e(s.orders[index].number)}</strong>
    <p>${orderDate(s.orders[index])}</p>
    <small>${t("Total à payer, livraison incluse","Total due including delivery")} · ${e(s.orders[index].currency || "USD")}</small>
    <h2>${amount(s.orders[index])}</h2><p>` +
    t(
      "Aucune carte requise. Aucun débit réel.",
      "No card needed. No real charge.",
    ) +
    "</p>" +
    form(
      "simulate",
      consent(
        t(
          "Je confirme le paiement fictif.",
          "I confirm this simulated payment.",
        ),
      ),
      t("Simuler le paiement", "Simulate payment"),
    ) +
    "</article>",
};
function preferencesMenu() {
  const options = (name, title, values) =>
    `<fieldset><legend>${title}</legend>${values.map(([value, text]) =>
      `<label><input type="radio" name="${name}" value="${value}" ${s[name] === value ? "checked" : ""}><span>${text}</span></label>`
    ).join("")}</fieldset>`;
  const currencies = [["USD", t("Dollar US", "US dollar") + " · USD"], ["EUR", "Euro · EUR"]];
  const fixed = api || page === "quote";
  return `<form id="preferences" popover="auto" data-action="preferences">
    ${options("lang", t("Langue", "Language"), [["fr","Français"],["en","English"]])}
    ${options("iso", t("Devise", "Currency"), fixed ? currencies.filter(([code]) => code === s.iso) : currencies)}
    ${fixed ? `<p>${api ? t("Pilote disponible en USD uniquement.", "USD only in this pilot.") : t("Devise du devis en cours.", "Currency of this quote.")}</p>` : ""}
    ${submit(t("Appliquer","Apply"))}
  </form>`;
}

// Ouvrir depuis l’en-tête ou le compte, sans quitter l’écran en cours.
function openPreferences(trigger) {
  const menu = main.querySelector("#preferences");
  if (menu.matches(":popover-open")) return menu.hidePopover();
  menu.reset();
  const rect = trigger.getBoundingClientRect();
  menu.style.right = Math.max(12, Math.min(innerWidth - 306, innerWidth - rect.right)) + "px";
  menu.style.top = Math.max(8, Math.min(rect.bottom + 5, innerHeight - 340)) + "px";
  menu.showPopover();
  menu.querySelector("input:checked").focus({preventScroll:true});
}

function applyPreferences(d) {
  const fields = [...main.querySelectorAll(".screen form [name]")].map(el =>
    [el.name, el.type === "checkbox" ? el.checked : el.value]);
  const y = ["cart","account","people"].includes(page) ? main.scrollTop : scrollY;
  s.lang = d.lang === "en" ? "en" : "fr";
  if (!api && page !== "quote" && d.iso !== s.iso) {
    s.currencyChosen=true;
    s.iso = d.iso === "EUR" ? "EUR" : "USD";
    products = demoProducts(s.iso);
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

const bottomNavSize = new ResizeObserver(([entry]) => {
  if (entry.target.isConnected)
    main.style.setProperty("--cart-nav", entry.target.offsetHeight + "px");
});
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
  setupCountry(form,{lang:s.lang,api,locked:!!s.currencyChosen || total()>0,draft:{...saved,store},t});
  if(temporaryName?.address===contact && temporaryName.until>Date.now()){
    form.elements.prenom.value=temporaryName.prenom;
    form.elements.nom.value=temporaryName.nom;
  }
  form.addEventListener("input",()=>{
    temporaryName={prenom:form.elements.prenom.value,nom:form.elements.nom.value,address:contact,until:Date.now()+900000};
  });
}
function render(y = 0) {
  bottomNavSize.disconnect();
  remember();
  document.documentElement.lang = s.lang;
  clearTimeout(resendTimer);
  document.querySelector('meta[name="theme-color"]').content=page==="intro" || page==="shop" ? "#33223B" : "#ffffff";
  if(entryPages.includes(page)){
    support.update(page,null);
    main.dataset.page=page;
    main.className="entry";
    main.innerHTML=`<div class="entryWrap"><div id="network" role="status"></div>${entryView({page,api,t,contact,lang:s.lang,iso:s.iso,mode,provider,name:s.profile,destination,terms})}</div>`;
    if(api) connectionStatus();
    if(page==="register") registrationFields();
    if(page==="code" || page==="register") registration.save({...registration.read(),pending:true,mode,destination});
    if(page==="login" && registration.read().pending)main.querySelector("form").insertAdjacentHTML("beforebegin", '<div class="entryHint">'+t("Pour reprendre, vérifiez à nouveau votre adresse.","Verify your email again to continue.")+"</div>");
    if(page==="code") countdown();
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
  const progress = ["cart", "address", "quote"].indexOf(page);
  const active =
    progress >= 0
      ? "cart"
      : ["order", "pay"].includes(page)
        ? "orders"
        : page === "detail"
          ? "products"
          : ["choose","newRecipient"].includes(page) ? "shop" : tabs[page]
            ? page
            : "account";
  const quickCart = count > 0 && ["shop", "products"].includes(page);
  main.className = quickCart ? "has-cart" : "";
  main.dataset.page = page;
  const homeHeader = page === "shop" ? `<header><button class="brand" data-action="shop" aria-label="${t("Accueil DEBZ", "DEBZ home")}"><img src="debz-entete.svg" alt="DEBZ"></button><small>${api ? t("Pilote", "Pilot") : t("Démo", "Demo")}</small>
  <button type="button" popovertarget="preferences" class="currency" aria-label="${t("Langue et devise","Language and currency")} · ${t("Français","English")} · ${s.iso}" data-action="settings">
    ${icon("globe")}${t("FR","EN")} · ${s.iso} ${icon("chevron")}
  </button></header>` : "";
  main.innerHTML = `${homeHeader}${["shop","account"].includes(page) ? preferencesMenu() : ""}
 ${progress < 0 || (page === "cart" && !total()) ? "" : `<div class="progress">${[tabs.cart, t("Destinataire", "Recipient"), t("Vérification", "Review")].map((v, i) => `<span class="${i <= progress ? "done" : ""}">${i + 1}. ${v}</span>`).join("")}</div>`}
 <div id="network" role="status"></div><div class="screen">${views[page]()}</div>${quickCart ? b("cart", `<span>${count}</span><span class="cartLabel">${t("Voir le panier", "View cart")}</span><span class="cartAdded">${t("Ajouté au panier", "Added to cart")}</span><strong>${money(total())}</strong>`, "quick") : ""}<nav aria-label="Navigation">${Object.entries(
   tabs,
 )
   .map(
     ([k, v]) =>
       `<button data-action="${k}" ${k === active ? 'aria-current="page"' : ""}>${icon(k)}${k === "cart" && count ? "<sup>" + count + "</sup>" : ""}${v}</button>`,
   )
   .join("")}</nav>`;
  const activeFilter = main.querySelector('.filters [aria-pressed="true"]');
  if (activeFilter) {
    const strip = activeFilter.parentElement;
    strip.scrollLeft = activeFilter.getBoundingClientRect().left - strip.getBoundingClientRect().left
      - (strip.clientWidth - activeFilter.offsetWidth) / 2;
  }
  if (["cart","account","people"].includes(page)) {
    bottomNavSize.observe(main.querySelector("nav"));
    main.scrollTop = y;
    main.querySelector(".cartOptions")?.scrollIntoView({block:"nearest"});
  } else window.scrollTo(0, y);
  connectionStatus();
  support.update(page, page === "order" ? s.orders[index]?.number : null);
}
function record(o) {
  if (s.notify) s.alerts.unshift({ numero: o.number, etat: o.status });
}
const confirmReplace = () =>
  !total() ||
  confirm(t("Remplacer votre panier actuel ?", "Replace your current cart?"));
async function go(target) {
  if ((api ? !token : !s.profile) && (["login","address"].includes(target) || (api && ["orders","alerts"].includes(target)))) {
    entryOrigin=page;
    destination=target==="login"?"account":target;
    mode=target==="login"?"returning":"new";
    contact=provider="";
    page="login";
    return;
  }
  if (api && ["orders", "alerts"].includes(target)) await sync();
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
    case "cartSize":
      editingFormat = editingFormat === i ? undefined : i;
      y = page === "cart" ? main.scrollTop : scrollY;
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
      y = page === "cart" ? main.scrollTop : scrollY;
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
      if (cmd === "add" && page !== "cart") notice(t("Ajouté au panier", "Added to cart"), true);
      y = page === "cart" ? main.scrollTop : scrollY;
      break;
    case "saveProfile":
      s.profile = d.nom.trim();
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
      y = main.scrollTop;
      break;
    case "remove":
      if (confirm(t("Supprimer ce proche ?", "Delete recipient?"))) {
        s.people.splice(i, 1);
        if (s.defaultPerson === i) delete s.defaultPerson;
        else if (s.defaultPerson > i) s.defaultPerson--;
        if (s.selectedPerson === i) {
          s.selectedPerson = s.defaultPerson;
          address = { ...s.people[s.defaultPerson] };
        } else if (s.selectedPerson > i) s.selectedPerson--;
      }
      break;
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
    case "logout":
    case "erase":
    case "switch":
      if (cmd === "switch" && api) return;
      if (cmd === "erase" && !confirm(t("Effacer définitivement les données locales ?", "Permanently clear local data?"))) return;
      if (token) await request("sortir", {});
      if (cmd === "switch")
        return location.replace("/?livreur");
      const identity=s.demoIdentity;
      clear();
      if(cmd==="logout" && !api) s.demoIdentity=identity;
      break;
    case "send":
    case "resend":

      if(cmd==="send") contact=d.contact.trim().toLowerCase();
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
          notice(t("Connecté. Actualisez vos commandes après reconnexion.","Signed in. Refresh orders when online."));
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
        s.iso=d.iso==="EUR"?"EUR":"USD";
        products=demoProducts(s.iso);
      }
      s.country=countries(s.lang).find(item=>item.code===d.country)?.name || "";
      s.profile=nom;
      s.notify=false;
      markEntered();
      page="ready";
      if(api) {
        try { await sync(false); }
        catch { notice(t("Compte créé. Actualisez vos commandes après reconnexion.","Account created. Refresh orders when online.")); }
      }
      break;
    }
    case "estimate": {
      const { save, surprise, ...a } = d;
      address = { ...a, surprise: !!surprise };
      if (save && !s.people.some((x) => x.tel === a.tel && x.nom === a.nom))
        s.people.push(a);
      s.selectedPerson = s.people.findIndex(x => x.nom === a.nom && x.tel === a.tel && x.quartier === a.quartier && x.repere === a.repere);
      if (s.selectedPerson >= 0) s.people[s.selectedPerson] = { ...a };
      if (api) {
        const { surnom, ...deliveryAddress } = address;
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
      const { buyer, version, quote: approved } = quote;
      const order = api
        ? await request("reserve", {
            buyer,
            version,
            quote: approved,
            jour: d.jour,
            accord: true,
          })
        : {
            number: "TEST-" + (s.orders.length + 1),
            due_on: d.jour,
            total_cents: approved.total_cents,
            currency: s.iso,
            status: "awaiting_payment",
          };
      order.items = { ...s.cart };
      order.person = address;
      s.orders.unshift(order);
      if (!api) record(order);
      s.cart = {};
      savedCart = null;
      if (s.people[s.defaultPerson]) s.selectedPerson = s.defaultPerson;
      address = { ...s.people[s.selectedPerson] };
      quote = null;
      index = 0;
      attempt = crypto.randomUUID();
      page = "order";
      break;
    }
    case "orderFilter":
      orderFilter = arg;
      break;
    case "order":
      index = i;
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
      if (!proof) notice(t("Code indisponible.", "Code unavailable."));
      break;
    case "hide":
      break;
    case "simulate":
    case "advance":
    case "cancel":
    case "delay":
    case "rate":
    case "report": {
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
        else if (cmd === "report") (o.dossiers ??= []).push(d);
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
            "Action non confirmée. Actualisez avant de réessayer.",
            "Not confirmed. Refresh before retrying.",
          )
        : err.message,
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
    const r = await request("catalogue");
    catalogueDays = availableDays(r.dates);
    const rank = new Map(catalog.map((p,i)=>[p.id,i]));
    products = r.offres
      .filter((p) => p.available && p.iso === "USD")
      .map((p) => ({
        ...p.fiche,
        id: p.id,
        amount_cents: p.amount_cents,
        images: catalog.find((c) => c.id === p.id)?.images,
      }))
      .sort((a,b)=>(rank.get(a.id) ?? Infinity)-(rank.get(b.id) ?? Infinity));
    zones = r.zones.filter((z) => z.available);
    const missing = Object.keys(s.cart).filter(id=>!products.some(p=>p.id===id));
    if (missing.length) {
      for (const id of missing) delete s.cart[id];
      notice(t("Articles indisponibles retirés du panier.","Unavailable items removed from your cart."));
    }
    catalogueFailed = false;
}
if (api) await run(loadCatalogue);
render();
