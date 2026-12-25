import {accessError,accessDraft,busyMessage,codeClock,clockState,checkCodeTime} from "./access.js";
import {driverEntry,accessPages,demoDriver,needsActivation,invitationStates,numeroLivreur,VERSION_REGLES} from "./driverEntry.js";
import {cleanCode} from "./entry.js";
import { modeApi, urlApi } from "./natif.js";
import { next, demoAdvance } from "./model.js";
import { esc, button, icon } from "./ui.js";
const main = document.querySelector("main"),
  alert = document.querySelector("[role=alert]"),
  api = modeApi();
import { dashboard, mission, support, historyDetail } from "./roundViews.js";
import {
  phase, actionable,
  closed,
  key,
  today,
  amount,
  gnf,
  handoffMessage,
} from "./rounds.js";
import { accountPages, driverAccount } from "./driverAccount.js";
import { driverHelp } from "./driverHelp.js";
import { receipt } from "./driver.js";
let profile = {}, renderedDay = today();
let period = "all", filter = "active",
  selected = "",
  updated = "",
  refresh = "",
  stale = false;
const drafts = new Map();
// Ne conserver que le montant et les indices de produits cochés dans cet onglet.
const draftKey = "dokkal.ride.inputs.v1";
const draftIds = new Map();
function saveDrafts() {
  if (!api) return;
  try {
    const rows = [...drafts].filter(([id,d])=>draftIds.has(id) && (d.montant || d.checked?.length))
      .map(([id,d])=>[draftIds.get(id),{montant:d.montant,checked:d.checked}]);
    if (rows.length) sessionStorage.setItem(draftKey,JSON.stringify(rows));
    else sessionStorage.removeItem(draftKey);
  } catch { /* La saisie reste en mémoire. */ }
}
async function restoreDrafts(list) {
  draftIds.clear();
  try {
    const saved = new Map(JSON.parse(sessionStorage.getItem(draftKey) || "[]"));
    for (const m of list) {
      if (phase(m)!=="purchasing") continue;
      const id = key(m);
      const bytes = new TextEncoder().encode(JSON.stringify([contact,id,m.lignes]));
      const digest = await crypto.subtle.digest("SHA-256",bytes);
      const scope = btoa(String.fromCharCode(...new Uint8Array(digest)));
      draftIds.set(id,scope);
      const data = saved.get(scope);
      if (!data || drafts.has(id)) continue;
      const d = draft(m);
      if (/^[0-9 ]{1,16}$/.test(data.montant)) d.montant = data.montant;
      if (Array.isArray(data.checked)) d.checked = data.checked.filter(Number.isInteger);
      d.restored = true;
    }
  } catch { /* Brouillon invalide ignoré. */ }
}

function draft(m) {
  const id = key(m);
  if (!drafts.has(id)) drafts.set(id, { lines: JSON.stringify(m.lignes) });
  return drafts.get(id);
}
const current = () => missions.find((m) => key(m) === selected);
const params = new URLSearchParams(location.search);
const invitation = !api && params.has("invitation");
const expired = invitation && params.has("expiree");
const activation = !api && params.has("activation");
const demoKey = "dokkal.driver.entered";
let returning = false;
try { returning = !api && sessionStorage.getItem(demoKey)==="yes"; } catch {}
const inviteState=params.get("etat") || "pending";
const progressDraft=accessDraft("dokkal.driver.steps."+(api?"pilot":"demo"));
const savedStep=progressDraft.read();
let first=true, sentAt=0, attempts=0, resendTimer, codeAddress="", activationState;
let acceptedHere=false, acceptedAccount="";
const recipient = {
  jour: today(),
  secteur: "Secteur 2",
  langue: "Français",
  surprise: true,
  nom: "Mariam Diallo",
  tel: "620000000",
  quartier: "Abattoir I",
  repere: "Portail bleu près du marché",
};
let page = invitation ? "invitation" : activation ? "intro" : returning ? "route" : savedStep.pending ? "login" : "intro",
  token = "",
  contact = api ? "" : demoDriver,
  busy = false,
  timer;
function newTour() {
  return [
      {
        numero: "DOK-MAM-2026-000001",
        etat: "confirmed",
        revision: 1,
        articles: { "riz-subhada-50": 1 },
        creneau: "Matin · 8 h – 12 h",
        achatPrevu: 300000,
        proche: {...recipient},
        lignes: ["1 × Riz Subhada · 50 kg"],
      },
      {
        numero: "DOK-MAM-2026-000002",
        etat: "confirmed",
        revision: 1,
        achatPrevu: 95000,
        creneau: "Après-midi · 14 h – 18 h",

        proche: {
          nom: "Aïssatou Barry",
          repere: "Portail vert",
          quartier: "Abattoir I",
          jour: today(),
          message: "Bon anniversaire !",
        },
        articles: { "huile-5": 1 },
        lignes: ["1 × Huile végétale Ciao · 5 L"],
      },
    ];
}
let missions = returning && page==="route" ? newTour() : [];
function notice(t) {
  clearTimeout(timer);
  alert.textContent = t;
  timer = setTimeout(() => (alert.textContent = ""), 4500);
}
async function request(path, data, retry = true) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = "Bearer " + token;
  const r = await fetch(urlApi(path), {
    headers,
    method: data ? "POST" : "GET",
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(18000),
  });
  if (!r.ok) {
    if(path==="verifier" && r.status===401) attempts++;
    if(r.status===429) throw Error("Trop de demandes. Réessayez dans un instant.");
    if (r.status === 401 && token && retry && refresh) {
      const session = await request("renouveler", { refresh }, false);
      token = session.token;
      refresh = session.refresh;
      return request(path, data, false);
    }
    if (r.status === 401 && token) {
      reset();
      render();
      throw Error("Session expirée. Reconnectez-vous pour continuer.");
    }
    if (r.status===403 && path==="tournee") {
      const previous={first,contact};
      reset();
      first=previous.first;
      contact=previous.contact;
      render();
    } else if ([403,409].includes(r.status) && token && !accessPages.includes(page)) {
      missions = [];
      drafts.clear(); saveDrafts();
      selected = "";
      page = "route";
      stale = true;
      render();
    }
    throw Error(
      {
        400: "Vérifiez les champs et le format des données.",
        401: "Code incorrect ou session expirée.",
        403: path==="tournee" ? "Accès livreur refusé. Vérifiez votre numéro avec Dokkal sur WhatsApp." : "Accès refusé pour ce compte.",
        409: "Données modifiées ou action refusée. Actualisez avant de réessayer.",
        413: "Reçu trop volumineux.",
      }[r.status] || "Service indisponible. Réessayez plus tard.",
    );
  }
  return r.json();
}
function reset() {
  if (!api) try { sessionStorage.removeItem(demoKey); } catch {}
  first=false;
  progressDraft.clear();
  codeAddress="";
  sentAt=attempts=0;
  profile = {};
  token = refresh = contact = selected = updated = "";
  filter = "active";
  drafts.clear(); saveDrafts();
  stale = false;
  missions = [];
  page = "login";
}
const capabilities = {sound: !!window.AudioContext, vibrate: typeof navigator.vibrate === "function"};
const prefs = {notify:true,sound:false,vibrate:false,disponible:true};
const prefKey = "dokkal.driver.alerts";
// Accord aux règles : gardé sur le téléphone en attendant le serveur (regles_version, regles_acceptees_le).
const reglesKey = "dokkal.driver.regles";
function accordRegles() {
  if (profile?.regles_acceptees_le) return { date: profile.regles_acceptees_le, version: profile.regles_version };
  try {
    const a = JSON.parse(localStorage.getItem(reglesKey));
    return a && a.contact === contact ? a : null;
  } catch { return null; }
}
try {
  const saved = JSON.parse(localStorage.getItem(prefKey));
  for (const k of Object.keys(prefs)) if (typeof saved?.[k] === "boolean") prefs[k] = saved[k];
} catch {}
let audio;
function signal(text) {
  if (!prefs.notify) return;
  const preview = main.querySelector("#alertPreview");
  if (preview) preview.textContent = text;
  else notice(text);
  if (prefs.vibrate && capabilities.vibrate) navigator.vibrate(160);
  if (prefs.sound && capabilities.sound) {
    try {
      audio ??= new AudioContext();
      if (audio.state === "suspended") audio.resume().catch(()=>{});
      const note = audio.createOscillator(), volume = audio.createGain();
      note.frequency.value = 660;
      volume.gain.setValueAtTime(.08,audio.currentTime);
      volume.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.32);
      note.connect(volume).connect(audio.destination);
      note.start();
      note.stop(audio.currentTime+.33);
    } catch { notice("Son indisponible sur cet appareil."); }
  }
}
function resendState() {
  clearTimeout(resendTimer);
  if(codeClock(main,sentAt,attempts,busy))resendTimer=setTimeout(resendState,500);
}
function render() {
  clearTimeout(resendTimer);
  const entry=accessPages.includes(page);
  main.classList.toggle("entry",entry);
  main.classList.toggle("riderEntry",entry);
  document.querySelector('meta[name="theme-color"]').content=["intro","ready","route"].includes(page) ? "#33223B":"#ffffff";
  if(entry) {
    main.classList.remove("driverProfile","accepting");
    main.dataset.view=page;
    main.dataset.page=page;
    main.innerHTML=`<div class="entryWrap"><div id="network" role="status"></div>${driverEntry({page,api,contact,profile,missions,first,expired,inviteState})}</div>`;
    if(["code","reviewDriver","commitments"].includes(page)) progressDraft.save({pending:true});
    if(page==="login" && progressDraft.read().pending)main.querySelector("form").insertAdjacentHTML("beforebegin",'<div class="entryHint">Confirmez à nouveau votre numéro pour reprendre votre activation.</div>');
    network();
    resendState();
    window.scrollTo(0,0);
    return;
  }
  renderedDay = today();
  const tabs = {
    route: "Tournée",
    history: "Historique",
    help: "Aide",
    account: "Compte",
  };
  const active = ["route", "mission"].includes(page)
    ? filter === "history"
      ? "history"
      : "route"
    : accountPages.includes(page) ? "account" : page;
  main.classList.toggle("driverProfile",accountPages.includes(page));
  main.dataset.view = page;
  main.classList.toggle(
    "accepting",
    page === "mission" && phase(current()) === "confirmed",
  );
  main.dataset.page = "driver";
  main.innerHTML = `<div id="network" role="status"></div><div class="work">${views[page]()}</div><nav aria-label="Navigation">${Object.entries(
    tabs,
  )
    .map(
      ([id, label]) =>
        `<button data-action="${id === "history" ? "filter:history" : id === "route" ? "next" : id}" ${active === id ? 'aria-current="page"' : ""}>${icon(id)}${label}</button>`,
    )
    .join("")}</nav>`;
  if (page === "mission") {
    const d = draft(current());
    const receiptCheck = main.querySelector('.mission input[type=checkbox]:not([data-line])');
    if (receiptCheck) receiptCheck.checked = !!d.verified;
    const incident = main.querySelector(".incidentForm");
    if (incident && d.incidentDraft) {
      incident.open = true;
      incident.querySelector("select").value = d.incidentDraft.motif;
      incident.querySelector("input").value = d.incidentDraft.raison;
    }
  }
  main.scrollTop = 0;
  network();
  variance();
  checklist();
  manque();
  window.scrollTo(0, 0);
}
const views = {
  help: () => driverHelp(current()),
  route: () => dashboard(missions, filter, api, updated, period, profile, prefs.disponible),
  mission: () => filter === "history" && closed(current()) ? historyDetail(current(), api) :
    mission(current(), missions.indexOf(current()), draft(current()), api, missions.filter(m => actionable(m)).length),
  ...Object.fromEntries(accountPages.map(id => [id, () =>
    driverAccount({page:id,missions,api,token,contact,prefs,period,capabilities,profile,regles:accordRegles()})])),
};
function network() {
  main.toggleAttribute("data-offline", !navigator.onLine);
  const el = main.querySelector("#network");
  if (el)
    el.textContent = !navigator.onLine
      ? page === "help" ? "Pas d’internet pour le moment. Les conseils restent lisibles. Pour écrire à Dokkal ou envoyer une étape, attendez le retour du réseau."
        : accessPages.includes(page) ? "Pas d’internet pour le moment. Vous pourrez vous connecter dès le retour du réseau."
        : "Pas d’internet pour le moment. Rien n’est envoyé à Dokkal avant le retour du réseau."
      : stale
        ? (accessPages.includes(page) ? "" : "Tournée non actualisée. Revenez à la tournée et actualisez.")
        : "";
  if (el && page === "route" && stale && navigator.onLine) {
    el.innerHTML = "Échec de l’actualisation. " + button("syncNow","Réessayer","link");
  }
  // Connexion : le bouton attend le réseau au lieu d’échouer après la saisie.
  for (const b of main.querySelectorAll('form[data-action="send"] button.wide')) {
    b.dataset.label ??= b.textContent;
    b.disabled = !navigator.onLine;
    b.textContent = navigator.onLine ? b.dataset.label : "En attente du réseau…";
  }
  const timestamp = main.querySelector(".manualSync");
  if (timestamp) {
    timestamp.disabled = !navigator.onLine;
    timestamp.textContent = !navigator.onLine ? "Hors ligne · Dernière mise à jour "+(updated || "inconnue") :
      stale ? "Actualiser la tournée" : updated ? "En ligne · Synchronisée à "+updated : "Actualiser";
  }
}
function checklist() {
  const counter = main.querySelector("#checked");
  if (!counter) return;
  const done = main.querySelectorAll("[data-line]:checked").length;
  const total = main.querySelectorAll("[data-line]").length;
  counter.textContent = done + " / " + total;
  counter.classList.toggle("ready", done === total);
}
// Le bouton reste actif (les messages précis s'affichent au clic), mais une ligne dit ce qui manque encore.
function manque() {
  const node = main.querySelector("#manque");
  if (!node) return;
  const d = draft(current()), reste = [];
  const lignes = main.querySelectorAll("[data-line]"), cochees = main.querySelectorAll("[data-line]:checked").length;
  if (lignes.length && cochees < lignes.length) reste.push(lignes.length - cochees === 1 ? "cocher 1 article" : "cocher " + (lignes.length - cochees) + " articles");
  if (main.querySelector("[name=montant]") && !amount(main.querySelector("[name=montant]").value)) reste.push("le montant");
  const fictif = main.querySelector('.mission input[type=checkbox]:not([data-line])');
  if (main.querySelector("[name=recu]") && !(d.recu || (!api && fictif?.checked))) reste.push("la photo du reçu");
  if (main.querySelector("[name=photoRemise]") && !(d.photoRemise || (!api && fictif?.checked))) reste.push("la photo des courses");
  const code = main.querySelector(".codeBoxes input");
  if (code && code.value.length < 6) reste.push("le code à 6 chiffres");
  node.textContent = reste.length ? "Il reste : " + reste.join(" · ") : "";
  [...(node.closest("form")?.querySelectorAll("button.wide") || [])].at(-1)?.classList.toggle("incomplet", reste.length > 0);
}
function variance() {
  const node = main.querySelector("#variance");
  if (!node) return;
  const value = amount(main.querySelector("[name=montant]").value);
  const diff = value - current().achatPrevu;
  const approval = main.querySelector("#approval");
  approval.hidden = !value || !diff;
  if (!approval.hidden) {
    const msg = "Bonjour Dokkal, puis-je valider " + gnf(value) + " pour " + current().numero + " ? Budget prévu : " + gnf(current().achatPrevu);
    approval.querySelector("a").href = "https://wa.me/19295419405?text=" + encodeURIComponent(msg);
  }
  node.dataset.ton = diff > 0 ? "depasse" : diff < 0 ? "economie" : "ok";
  node.textContent = !value
    ? ""
    : !diff
      ? "Écart : 0 GNF · Budget respecté"
      : (diff > 0 ? "Payé " + gnf(diff) + " de plus que le budget" : "Payé " + gnf(-diff) + " de moins que le budget");
}
async function sync(silent = false) {
  if (!api || !token) return;
  const before = current();
  let list;
  try {
    list = (await request("tournee", {})).resultat;
    if (!Array.isArray(list)) throw Error("Tournée indisponible. Réessayez.");
  } catch (err) {
    stale = !!token;
    network();
    throw err;
  }
  await restoreDrafts(list);
  const active = list.find((m) => key(m) === selected);
  for (const id of drafts.keys())
    if (!list.some((m) => key(m) === id && !closed(m))) drafts.delete(id);
  const changed = renderedDay !== today() || JSON.stringify(missions) !== JSON.stringify(list);
  const incoming = updated && list.filter(m => phase(m)==="confirmed" && !missions.some(old=>old.numero===m.numero));
  missions = list;
  if (incoming.length) signal(incoming.length === 1 ? "Nouvelle mission à accepter" : incoming.length + " nouvelles missions à accepter");
  stale = false;
  updated = new Date().toLocaleTimeString("fr-FR", {
    timeZone: "Africa/Conakry",
    hour: "2-digit",
    minute: "2-digit",
  });
  for (const m of list) {
    const d = drafts.get(key(m));
    if (d && d.lines !== JSON.stringify(m.lignes)) drafts.delete(key(m));
  }
  saveDrafts();
  if (page === "mission" && !active) {
    selected = "";
    page = "route";
    notice("Mission modifiée ou réaffectée. Vérifiez la tournée.");
    render();
    return;
  }
  if (
    silent &&
    (page === "mission"
      ? JSON.stringify(active) !== JSON.stringify(before)
      : changed)
  ) {
    const y = scrollY;
    render();
    window.scrollTo(0, y);
  }
  network();
}
async function navigate(target) {
  if (target === "route") {
    selected = "";
    if (api && !token) target = "login";
    else if (api) {
      page = "route";
      render();
      await sync();
    }
  }
  page = target;
}
async function updateMission(m, cmd, data) {
  const d = draft(m);
  const op = cmd === "incident" ? "incident" : next[phase(m)][0];
  const payload = { numero: m.numero, revision: m.revision };
  if (op === "incident")
    payload.raison = [data.motif, data.raison.trim()]
      .filter(Boolean)
      .join(" · ");
  if (op === "achats") {
    payload.montant = amount(data.montant);
    if (!payload.montant)
      throw Error("Saisissez un montant entier positif en GNF.");
    if (!api && payload.montant !== m.achatPrevu)
      throw Error("Écart non autorisé en démo. Signalez un incident.");
    if (api && !d.recu) throw Error("Ajoutez une photo lisible du reçu.");
    payload.lignes = m.lignes;
    payload.recu = d.recu;
  }
  if (op === "livrer") {
    if (api && !d.photoRemise) throw Error("Prenez la photo des courses devant la porte.");
    payload.photo = d.photoRemise;
    if (d.code !== data.code) {
      d.code = data.code;
      d.attempt = crypto.randomUUID();
    }
    payload.code = data.code;
    payload.tentative = d.attempt;
  }
  if (api) {
    if (!navigator.onLine || stale)
      throw Error("Actualisez la tournée avant de continuer.");
    let resultat;
    try {
      ({ resultat } = await request(op, payload));
    } catch (err) {
      if (err instanceof TypeError || err instanceof DOMException) {
        stale = true;
        network();
      }
      throw err;
    }
    if (op === "livrer") {
      const error = handoffMessage(resultat);
      delete d.code;
      delete d.attempt;
      if (error) throw Error(error);
    }
  } else {
    // Après la remise, le proche est effacé ; seul le quartier reste pour l'historique du livreur.
    const lieu = m.proche && { quartier: m.proche.quartier, secteur: m.proche.secteur };
    demoAdvance(m, op, payload);
    if (closed(m) && !m.proche && lieu) m.lieu = lieu;
    if (op === "achats") { m.montantPaye = payload.montant; if (payload.recu) m.recu = payload.recu; }
    if (op === "livrer" && payload.photo) m.photo = payload.photo;
    if (closed(m)) { m.date = today(); m.livree_a = new Date().toISOString(); }
  }
  if (op === "incident") {
    delete d.incidentDraft;
    d.reason = payload.raison;
    d.time = new Date().toLocaleTimeString("fr-FR",{timeZone:"Africa/Conakry",hour:"2-digit",minute:"2-digit"});
    delete d.code;
    delete d.attempt;
  }
  if (op === "reprendre") delete d.reason;
  if (op === "achats" || op === "livrer" ) { drafts.delete(key(m)); saveDrafts(); }
  if (api) {
    main.innerHTML = "<p>Actualisation de la tournée…</p>";
    try {
      await sync();
    } catch (err) {
      page = token ? "route" : "login";
      missions = [];
      render();
      throw err;
    }
  }
}
async function perform(action, data) {
  const [cmd, i] = action.split(":");
  if (cmd === "count") {
    if (i === "today") {
      period = "today";
      filter = "history";
    } else filter = filter === i ? "active" : i;
  } else if (cmd === "syncNow") {
    await refreshRoute();
    return;
  } else if (cmd === "stats") {
    period = i;
  } else if (cmd === "resumeJob") {
    if (api && navigator.onLine) await sync();
    if (current() && !closed(current())) page = "mission";
    else {
      filter = "active";
      page = "route";
      notice("Mission modifiée ou clôturée. Vérifiez votre tournée.");
    }
  } else if (cmd === "period") {
    period = i;
  } else if (cmd === "nextJob") {
    filter = "active";
    const job = missions.find(m => actionable(m) && phase(m)!=="incident") || missions.find(m => actionable(m));
    if (job) { selected = key(job); page = "mission"; }
    else await navigate("route");
  } else if (cmd === "filter") {
    filter = i;
    if (page !== "route" || (api && i === "history")) await navigate("route");
  } else if (cmd === "open") {
    selected = key(missions[i]);
    page = "mission";
  } else if (cmd === "next") {
    filter = "active";
    await navigate("route");
  } else if (cmd === "switch" || cmd === "logout") {
    if (cmd === "switch" && api) return;
    if (cmd === "logout" && !confirm("Vous déconnecter de ce téléphone ? Votre tournée reste enregistrée chez Dokkal.")) return;
    if (token) await request("sortir", {});
    if (cmd === "switch") return location.replace(api ? "/?api" : "/");
    reset();
  } else if (["start","firstLogin","returnLogin"].includes(cmd)) {
    // Un seul bouton : les étapes d’activation s’affichent après le code, seulement si le compte en a besoin.
    first=false;
    if(!api && !contact) contact=demoDriver;
    page="login";
  } else if (cmd==="send" || cmd==="resend") {

    if(cmd==="send") contact=numeroLivreur(data.contact);
    if(codeAddress===contact && clockState(sentAt).wait){page="code";render();return;}
    if(api) await request("envoyer",{contact});
    else if(contact!==demoDriver) throw Error("En démonstration, utilisez le numéro 622 00 00 00.");
    codeAddress=contact;
    sentAt=Date.now();
    attempts=0;
    page="code";
  } else if (cmd==="verify" || cmd==="checkRoute") {
    if(cmd==="verify")checkCodeTime(sentAt,attempts);
    if(api){
      if(cmd==="verify"){
        const session=await request("verifier",{contact,code:data.code});
        if(!session.token) throw Error("Connexion non confirmée.");
        token=session.token;
        refresh=session.refresh;
        const identity=session.livreur || session.profil || session;
        activationState=identity.invitationStatus || session.invitationStatus;
        if(["expired","revoked","suspended","disabled"].includes(activationState)){
          reset();render();throw Error(invitationStates[activationState][1]);
        }
        profile={prenom:identity.prenom,ville:identity.ville,identifiant:identity.identifiant || identity.driver_id,telephone:identity.telephone || identity.tel};
        codeAddress="";
      }
      page="permission";
      try { await sync(); } catch(error) { render(); throw error; }
    }else{

      if(data.code!=="482916"){attempts++; throw Error("Code incorrect. Vérifiez les six chiffres.");}
      missions=newTour();
      profile={identifiant:"DOK-LV-0001",telephone:"+224 ••• •• •• ••"};
      codeAddress="";
    }
    first=needsActivation(activationState,api ? acceptedAccount===contact : (returning || acceptedHere));
    page=first?"reviewDriver":"route";
    if(!first)progressDraft.clear();
    if(!api && !first) try { sessionStorage.setItem(demoKey,"yes"); } catch {}
  } else if(cmd==="wrongDriver"){
    if(token) await request("sortir",{});
    reset();
    page="inviteHelp";
  } else if(cmd==="confirmDriver"){
    page="commitments";
  } else if(cmd==="acceptPledge"){
    if(page!=="commitments") throw Error("Acceptez les règles pour continuer.");
    acceptedHere=true;
    if(api)acceptedAccount=contact;
    try { localStorage.setItem(reglesKey, JSON.stringify({ version: VERSION_REGLES, date: new Date().toISOString(), contact })); } catch {}
    progressDraft.clear();
    page="ready";
  } else if(cmd==="startRoute"){
    if(api) await sync();
    else try { sessionStorage.setItem(demoKey,"yes"); } catch {}
    page="route";
    if(activation) history.replaceState(null,"","/?livreur");
  } else if (cmd === "advance" || cmd === "incident") {
    const m = current();
    if (!m || closed(m)) throw Error("Mission indisponible.");
    await updateMission(m, cmd, data);
  } else {
    if (cmd === "activity" && api && token && navigator.onLine) await sync();
    await navigate(cmd);
  }
  render();
}
async function run(task) {
  if (busy) return;
  busy = true;
  const stopPending=busyMessage(main);
  notice("");
  main.setAttribute("aria-busy", "true");
  main.querySelectorAll("button").forEach((b) => (b.disabled = true));
  try {
    await task();
  } catch (e) {
    const code = main.querySelector(".codeBoxes input");
    const money = main.querySelector("[name=montant]");
    const warning=main.querySelector(".entryError");
    if(warning) {
      warning.textContent=accessError(e);
      const input=main.querySelector(".entryOtp input");
      if(input) {
        input.value="";
        input.dispatchEvent(new Event("input",{bubbles:true}));
        input.focus();
      }
      warning.scrollIntoView({block:"nearest"});
    } else if (code && /^(Code incorrect|Trop d’essais)/.test(e.message)) {
      fieldError(code,e.message);
      code.focus();
      code.select();
    } else if (money && /^(Écart|Saisissez un montant)/.test(e.message)) {
      fieldError(money,e.message);
      money.focus();
    } else notice(
      e instanceof TypeError || e instanceof DOMException
        ? "Action non confirmée. Vérifiez votre connexion et actualisez."
        : e.message,
    );
  } finally {
    main.querySelectorAll("button").forEach((b) => (b.disabled = false));
    stopPending();
    main.removeAttribute("aria-busy");
    busy = false;
    network();
    resendState();
  }
}
main.addEventListener("toggle", event => {
  const panel = event.target;
  if (panel.open && panel.matches(".mission details, .helpAnswers details"))
    panel.scrollIntoView({block:"nearest"});
},true);
main.onclick = (e) => {
  // Disponibilité : le message WhatsApp part, et l'état affiché change sur ce téléphone.
  const dispo = e.target.closest("[data-dispo]");
  if (dispo) {
    prefs.disponible = dispo.dataset.dispo === "1";
    try { localStorage.setItem(prefKey,JSON.stringify(prefs)); } catch {}
    setTimeout(render, 0);
    return;
  }
  const toggle = e.target.closest("[data-pref]");
  if (toggle) {
    if (toggle.getAttribute("aria-disabled")==="true") return;
    const setting = toggle.dataset.pref;
    prefs[setting] = !prefs[setting];
    try { localStorage.setItem(prefKey,JSON.stringify(prefs)); }
    catch { notice("Réglages valables uniquement pour cette session."); }
    const y = main.scrollTop;
    render();
    main.scrollTop = y;
    main.querySelector('[data-pref="'+setting+'"]').focus({preventScroll:true});
    if (setting==="sound" && prefs.sound) signal("Son des alertes activé.");
    if (setting==="vibrate" && prefs.vibrate) navigator.vibrate(160);
    return;
  }
  if (e.target.closest('[data-action="tryAlert"]')) {
    signal("Alerte de test · Nouvelle mission à accepter");
    return;
  }
  const topic = e.target.closest("[data-topic]");
  if (topic) {
    const target = topic.getAttribute("aria-controls");
    main.querySelectorAll("[data-topic]").forEach(b => b.setAttribute("aria-pressed", b === topic));
    main.querySelectorAll(".helpAnswers").forEach(panel => panel.hidden = panel.id !== target);
    main.querySelector(".helpTopics").scrollIntoView({block:"start"});
    return;
  }
  const b = e.target.closest("button[data-action]");
  if (b) run(() => perform(b.dataset.action));
};
function fieldError(input,text) {
  const label = input.closest("label");
  if (!label) return;
  const warning = label.querySelector(".rideError") || document.createElement("span");
  warning.className = "rideError";
  warning.setAttribute("aria-live","assertive");
  warning.id = "ride-error-" + Array.from(main.querySelectorAll("label")).indexOf(label);
  input.setAttribute("aria-describedby",warning.id);
  warning.textContent = text;
  label.append(warning);
  input.setAttribute("aria-invalid","true");
  requestAnimationFrame(keepVisible);
}
main.addEventListener("invalid", e => {
  const input = e.target;
  if (!input.closest("label")) return;
  e.preventDefault();
  const message = {code:"Saisissez les six chiffres du code.",montant:"Indiquez le montant payé.",recu:"Ajoutez une photo lisible du reçu.",photoRemise:"Prenez la photo des courses devant la porte.",motif:"Choisissez le motif de l’incident."};
  fieldError(input, message[input.name] || (input.type==="checkbox"?"Cochez après vérification.":"Vérifiez ce champ."));
  if (input === input.form.querySelector(":invalid")) {
    input.focus();
    requestAnimationFrame(keepVisible);
  }
},true);
function keepVisible() {
  const field = document.activeElement;
  main.style.setProperty("--ride-keyboard",Math.max(0,innerHeight-(window.visualViewport?.height || innerHeight))+"px");
  if (!field?.matches("input,select") || !main.contains(field)) return;
  const box = field.closest("label")?.getBoundingClientRect();
  if (!box) return;
  const viewport = window.visualViewport;
  const top = viewport?.offsetTop || 0;
  const bottom = Math.min(main.querySelector("nav")?.getBoundingClientRect().top ?? innerHeight,top+(viewport?.height || innerHeight))-16;
  if (box.bottom>bottom) scrollBy(0,box.bottom-bottom);
  else if (box.top<top) scrollBy(0,box.top-top-12);
}
main.addEventListener("focusin",()=>requestAnimationFrame(keepVisible));
window.visualViewport?.addEventListener("resize",keepVisible);
main.onsubmit = (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  run(() => perform(e.target.dataset.action, data));
};

main.oninput = (ev) => {
  if (ev.target.id === "historySearch") {
    searchHistory(ev.target.value);
    return;
  }
  const label = ev.target.closest("label");
  label?.querySelector(".rideError")?.remove();
  if (ev.target.hasAttribute("aria-invalid")) ev.target.removeAttribute("aria-describedby");
  ev.target.removeAttribute("aria-invalid");
  if (ev.target.closest(".entryOtp")) {
    const digits=cleanCode(ev.target.value);
    ev.target.value=digits;
    ev.target.parentElement.querySelectorAll("i").forEach((cell,j)=>{
      cell.textContent=digits[j] || "";
      cell.classList.toggle("current",j===digits.length);
    });
    if(digits) main.querySelector(".entryError").textContent="";
    if(digits.length===6) ev.target.form.requestSubmit();
    resendState();
    return;
  }
  if (ev.target.closest(".codeBoxes")) {
    const digits = ev.target.value.replace(/\D/g,"").slice(0,6);
    if (digits !== ev.target.value) ev.target.value = digits;
    ev.target.parentElement.querySelectorAll("i").forEach((cell,j)=>cell.textContent=digits[j] || "");
  }
  const m = current();
  if (!m) return;
  const d = draft(m);
  if (ev.target.closest(".incidentForm")) {
    const {motif,raison} = ev.target.form.elements;
    d.incidentDraft = {motif:motif.value,raison:raison.value};
  }
  if (ev.target.type === "checkbox" && !ev.target.hasAttribute("data-line")) d.verified = ev.target.checked;
  if (ev.target.name === "montant") {
    const input = ev.target;
    const digits = input.value.replace(/\s/g, "");
    if (/^\d+$/.test(digits)) {
      const before = input.value.slice(0,input.selectionStart).replace(/\s/g,"").length;
      input.value = digits.replace(/\B(?=(\d{3})+(?!\d))/g," ");
      let cursor = 0, seen = 0;
      while (seen < before && cursor < input.value.length) if (input.value[cursor++] !== " ") seen++;
      input.setSelectionRange(cursor,cursor);
    }
    d.montant = digits.match(/^\d{1,10}$/) ? input.value : "";
    variance();
  }
  checklist();
  if (ev.target.hasAttribute("data-line"))
    d.checked = Array.from(main.querySelectorAll("[data-line]:checked"), (el) =>
      Number(el.dataset.line),
    );
  if (ev.target.name === "montant" || ev.target.hasAttribute("data-line")) saveDrafts();
  manque();
};
main.onchange = (ev) => {
  const input = ev.target;
  if (input.type === "checkbox") manque();
  const photo = { recu: ["recu", "#receiptLabel", ".receiptPreview:not(.photoPreview)", "#receiptState", "Ajouter la photo du reçu"],
    photoRemise: ["photoRemise", "#photoLabel", ".photoPreview", "#photoState", "Photo des courses devant la porte"] }[input.name];
  if (!photo || !input.files.length) return;
  const [champ, labelSel, previewSel, stateSel, labelVide] = photo;
  const m = current(),
    d = draft(m);
  run(async () => {
    const img = main.querySelector(previewSel);
    delete d[champ];
    main.querySelector(stateSel).textContent = "";
    img.hidden = true;
    main.querySelector(labelSel).textContent = labelVide;
    input.required = api;
    try {
      d[champ] = await receipt(input.files[0]);
      if (d[champ].length > 1398104)
        throw Error("Photo trop volumineuse. Choisissez une autre photo.");
      img.src = d[champ];
      img.hidden = false;
      main.querySelector(labelSel).textContent = "Reprendre la photo";
      main.querySelector(stateSel).textContent = "Photo prête à envoyer";
      input.required = false;
      // En démo, une vraie photo vaut la case « fictive ».
      const fictif = main.querySelector('.mission input[type=checkbox]:not([data-line])');
      if (!api && fictif) { fictif.checked = true; d.verified = true; }
    } catch {
      delete d[champ];
      input.value = "";
      fieldError(input,"Photo illisible ou trop lourde. Choisissez une image de moins de 12 Mo.");
    }
    manque();
  });
};
function searchHistory(value) {
  const query = value.toLowerCase().trim();
  let found = false;
  for (const day of main.querySelectorAll(".rideDay")) {
    for (const job of day.querySelectorAll(".job")) {
      job.hidden = !(job.dataset.ref + " " + job.querySelector("small").textContent).toLowerCase().includes(query);
      if (!job.hidden) found = true;
    }
    day.hidden = !day.querySelector(".job:not([hidden])");
  }
  main.querySelector("#noMatch").hidden = found;
}
async function refreshRoute() {
  if (page !== "route") return;
  if (api && !navigator.onLine) return network();
  const query = main.querySelector("#historySearch")?.value;
  if (api) await sync();
  render();
  const input = main.querySelector("#historySearch");
  if (query && input) {
    input.value = query;
    searchHistory(query);
  }
  notice(api ? "Tournée actualisée." : "Démonstration · Liste actualisée.");
}
let startY = null, pullReady = false;
main.addEventListener("touchstart", e => {
  startY = page === "route" && scrollY <= 0 && e.touches.length === 1 && !busy
    ? e.touches[0].clientY : null;
}, {passive:true});
main.addEventListener("touchmove", e => {
  if (startY === null) return;
  const delta = e.touches[0].clientY - startY;
  if (delta < 0 || e.touches.length !== 1 || scrollY > 0) return resetPull();
  if (e.cancelable) e.preventDefault();
  pullReady = delta >= 72;
  main.dataset.pull = pullReady ? "Relâchez pour actualiser" : "Tirez pour actualiser";
}, {passive:false});
function resetPull() {
  startY = null;
  pullReady = false;
  delete main.dataset.pull;
}
main.addEventListener("touchcancel",resetPull);
main.addEventListener("touchend", () => {
  if (pullReady) run(refreshRoute);
  resetPull();
});
async function poll() {
  if (
    busy ||
    main.querySelector("#historySearch")?.value ||
    !api ||
    !token ||
    document.hidden ||
    !navigator.onLine ||
    !["mission", "route"].includes(page)
  )
    return;
  run(() => sync(true));
}
addEventListener("offline", network);
addEventListener("online", () => {
  network();
  poll();
});
document.addEventListener("visibilitychange", poll);
if (api) setInterval(poll, 30000);
render();
