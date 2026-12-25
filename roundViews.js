import { esc, button, submit, field, consent, icon } from "./ui.js";
import { packs } from "./mamou.js";
import { catalog } from "./catalog.js";
import { states, next } from "./model.js";
import {
  phase,
  closed,
  gnf,
  rounds, dayProgress, actionable, driverIdentity, dailyWork,
  today,
  reasons,
  weight,
  safeMap,
} from "./rounds.js";
const stages = [
  "confirmed",
  "purchasing",
  "preparing",
  "in_delivery",
  "delivered",
];
const date = (d) =>
  d && Number.isFinite(Date.parse(d))
    ? new Date(d).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Africa/Conakry",
      })
    : "Date à convenir";
const schedule = (m) =>
  closed(m)
    ? date(m.date)
    : m.proche?.jour
      ? "Prévu le " + date(m.proche.jour)
      : "Date à convenir";
export const support =
  '<a class="support" href="https://wa.me/19295419405" target="_blank" rel="noopener noreferrer">Écrire à Dokkal sur WhatsApp ↗</a>';
const badge = (m) =>
  `<b class="status" data-state="${esc(phase(m))}">${esc(states[phase(m)] || phase(m))}</b>`;
const load = (m) =>
  weight(m) ? " · " + weight(m).toLocaleString("fr-FR") + " kg env." : "";
const actions = {
  confirmed: "Nouvelle mission",
  purchasing: "Faire les achats",
  preparing: "Préparer le départ",
  in_delivery: "Vérifier la remise",
  incident: "Mission en pause",
};
function picture(m, j = 0) {
  // shopping() ordonne les références et décompose les packs par position.
  const ids = Object.keys(m.articles || {}).sort().flatMap(id => packs[id] || [id]);
  const item = ids.length === m.lignes?.length && catalog.find(p => p.id === ids[j]);
  return `<span class="parcelPic">${item?.images?.length
    ? (item.rayon === "packs" ? item.images : item.images.slice(0,1)).map(f => `<img src="${esc(f)}.webp" alt="">`).join("")
    : icon("orders")}</span>`;
}
// « DOK-MAM-2026-000001 » → « N° 001 » : plus facile à lire et à dire au téléphone.
export const court = (numero) => "N° " + (String(numero).match(/(\d+)$/)?.[1].replace(/^0+(?=\d{3})/, "") || numero);
const creneau = (m) => m.creneau ? `<span class="creneau">${icon("clock")}${esc(m.creneau)}</span>` : "";
// Le livreur est payé par mission (décision du 23/12/2026). Le serveur enverra gain_gnf ; la démo montre 15 000 GNF.
export const GAIN_DEMO_GNF = 15000;
export const gain = (m, api) => m.gain_gnf ?? (api ? null : GAIN_DEMO_GNF);
const heureRemise = (m) => {
  if (!m.livree_a || !Number.isFinite(Date.parse(m.livree_a))) return "";
  const [h, mn] = new Date(m.livree_a).toLocaleTimeString("fr-FR", {hour:"2-digit", minute:"2-digit", timeZone:"Africa/Conakry"}).split(":");
  return `${Number(h)}\u00a0h\u00a0${mn}`;
};
const area = p => [p?.quartier || "Mamou",p?.secteur].filter(Boolean).map(esc).join(" · ");
function card(m,i,api) {
  const state = phase(m), finished = closed(m);
  const named = !finished && state !== "confirmed" && m.acceptee !== false && m.proche?.nom;

  const lines = m.lignes || [];
  const cost = m.montantPaye ?? (finished ? null : m.achatPrevu);
  const g = finished && state !== "cancelled" ? gain(m, api) : null;
  return `<button class="job" data-state="${esc(state)}" data-action="open:${i}" data-ref="${esc(m.numero)}">
    <span class="row">${badge(m)}<small>${finished ? court(m.numero) : ""}</small></span>
    <span class="destination">${picture(m)}<span>
      <strong>${finished ? esc(lines[0] || "Détails de la mission") : named ? esc(m.proche.nom) : area(m.proche)}</strong>
      ${named ? `<span class="meta">${area(m.proche)}</span>` : finished && (m.proche || m.lieu || heureRemise(m)) ? `<span class="meta">${[m.proche || m.lieu ? area(m.proche || m.lieu) : "", heureRemise(m) ? "livrée à " + heureRemise(m) : ""].filter(Boolean).join(" · ")}</span>` : ""}
      <span class="parcelLines">${esc(lines.slice(finished ? 1 : 0).join(", "))}</span>
    </span>${icon("chevron")}</span>
    ${cost != null ? `<span class="row jobFoot"><span>${m.montantPaye != null ? "Achats payés" : "Budget"}</span><strong>${gnf(cost)}</strong></span>` : ""}
    ${g != null ? `<span class="row jobGain"><span>Votre gain</span><strong>+ ${gnf(g)}</strong></span>` : ""}
    ${finished ? "" : `<span class="row jobRefs"><small class="jobRef">${court(m.numero)}</small>${creneau(m)}</span>`}
  </button>`;
}
export function historyPeriod(list, period, day = today()) {
  const monday = new Date(day + "T00:00Z");
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay()+6)%7);
  const start = monday.toISOString().slice(0,10);
  return list.filter(m => {
    const d = m.date?.slice(0,10);
    return period === "all" || (period === "today" ? d === day : d >= start && d <= day);
  });
}
function historyList(rows,list,api) {
  if (!rows.length) return `<article class="emptyJob">
    <svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linejoin="round">
      <path d="M6 18 27 7l21 11v20L27 52 6 41zM6 18l21 11 21-11M27 29v23M16 13l21 11"/>
      <circle cx="45" cy="43" r="14" fill="white"/><path d="M45 34v9l6 4"/>
    </svg><h2>${list.some(closed) ? "Aucune livraison pour cette période" : "Votre première livraison arrive bientôt"}</h2><p>Vos livraisons terminées apparaîtront ici, avec vos gains et vos photos.</p></article>`;
  const days = new Map();
  for (const m of rows) {
    const day = m.date?.slice(0,10) || "";
    if (!days.has(day)) days.set(day,[]);
    days.get(day).push(m);
  }
  return [...days].map(([day,items])=>`<section class="rideDay"><h2>${day ? date(day) : "Date indisponible"}</h2>
    ${items.map(m=>card(m,list.indexOf(m),api)).join("")}</section>`).join("") + '<p id="noMatch" hidden>Aucune mission pour cette référence.</p>';
}
// Le matin : ce qu'il peut gagner. Ensuite : ce qu'il a gagné, sur le total possible, avec une barre.
function gainJour(list, api, {done,total}) {
  const jour = today();
  const prevues = list.filter(m => m.etat !== "cancelled" && (m.proche?.jour || (closed(m) && m.date?.slice(0,10))) === jour);
  const livrees = list.filter(m => m.etat === "delivered" && (m.date || "").slice(0,10) === jour);
  const somme = arr => arr.reduce((a,b)=>a+b,0);
  const gains = livrees.map(m => gain(m, api)), possibles = prevues.map(m => gain(m, api));
  if ([...gains, ...possibles].some(g => g == null) || (api && !list.some(m => m.gain_gnf != null))) return null;
  if (!total) return "";
  const gagne = somme(gains), possible = Math.max(somme(possibles), gagne);
  if (!done) return `<div class="gainJour" role="img" aria-label="À gagner aujourd’hui : ${gnf(possible)}">
    <small>À gagner aujourd’hui</small><strong>${gnf(possible)}</strong><span>pour ${total} mission${total>1?"s":""}</span></div>`;
  const pct = possible ? Math.round(100 * gagne / possible) : 100;
  return `<div class="gainJour" role="img" aria-label="Gagné aujourd’hui : ${gnf(gagne)} sur ${gnf(possible)}">
    <small>Gagné aujourd’hui</small><strong>${gnf(gagne)}</strong><span>sur ${gnf(possible)}</span>
    <span class="gainBarre" aria-hidden="true"><i style="width:${pct}%"></i></span></div>`;
}
function ring({done,total,percent}) {
  if (!total) return "";
  return `<div class="dayRing" role="img" aria-label="Aujourd’hui, ${done} livraisons sur ${total}, ${percent} %">
    <svg viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="33"/>
    <circle cx="36" cy="36" r="33" pathLength="100" stroke-dasharray="${percent} 100"/></svg>
    <strong>${percent} %</strong><span>${done} sur ${total}</span></div>`;
}
function routeGroups(rows,list,progress,filter,api) {
  const groups = new Map();
  for (const m of rows) {
    const day = m.proche?.jour || "";
    if (!groups.has(day)) groups.set(day,[]);
    groups.get(day).push(card(m,list.indexOf(m),api));
  }
  const finished = progress.total && progress.done === progress.total && filter === "active" && !rows.some(m=>actionable(m));
  const end = finished ? `<article class="emptyJob dayEnd">${icon("check")}<h2>Tournée du jour terminée</h2>
    <p>${progress.done === 1 ? "1 livraison confirmée" : progress.done+" livraisons confirmées"}.<br>Merci pour votre travail !</p>
    ${button("count:today","Voir les livraisons du jour","link")}</article>` : "";
  return end + [...groups.keys()].sort((a,b)=>(a||"9999").localeCompare(b||"9999")).map(d=>{
    const label = !d ? "Date à convenir" : d===today() ? "Aujourd’hui" : (d>today()?"À venir · ": "En retard · ")+date(d);
    return `<section class="routeDay${d && d<today() ? " overdue" : ""}"><h2>${label}</h2>${groups.get(d).join("")}</section>`;
  }).join("") || '<article class="emptyJob"><h2>'+(filter==="active"?"Aucune mission prévue":"Aucune mission dans cette liste")+'</h2></article>';
}

export function dashboard(list, filter, api, updated, period = "all", profile = {}, disponible = true) {
  const progress = dayProgress(list);
  const {name,city} = driverIdentity(list,api,profile);
  const daily = dailyWork(list);
  const r = rounds(list), history = filter === "history";
  const past = historyPeriod(r.history,period);
  const completed = past.filter(m => m.etat !== "cancelled");
  const paid = past.filter(m=>m.montantPaye!=null);
  const deliveredToday = progress.done;
  const ongoing = daily.active.filter(m=>phase(m)!=="confirmed");
  const rows = filter==="ongoing" ? ongoing : filter==="fresh" ? daily.fresh : r.active;
  const priority = {incident:0,in_delivery:1,preparing:2,purchasing:3,confirmed:4};
  // Même étape et même jour : d'abord l'heure du créneau, puis le quartier pour éviter les allers-retours.
  const heure = (m) => Number(m.creneau?.match(/(\d{1,2})\s*h/)?.[1] ?? 99);
  rows.sort((a,b)=>(priority[phase(a)]??5)-(priority[phase(b)]??5) ||
    (a.proche?.jour || "9999").localeCompare(b.proche?.jour || "9999") ||
    heure(a) - heure(b) ||
    [a.proche?.quartier,a.proche?.secteur].join(" ").localeCompare([b.proche?.quartier,b.proche?.secteur].join(" "),"fr"));
  const counter = (key,text,n)=>`<button data-action="count:${key}" ${key==="today"?"":`aria-pressed="${filter===key}"`}><strong>${n}</strong>${text}${key==="fresh" && n ? " ›" : ""}</button>`;
  const day = new Date().toLocaleDateString("fr-FR",{timeZone:"Africa/Conakry",weekday:"long",day:"numeric",month:"long"});
  return `<div class="roundTop"><div>${history ? "" : `<div class="routeBrand"><img src="dokkal-blanc.svg" alt="Dokkal"><small>${api?"Pilote":"Démo"}</small></div>`}<h1>${history?"Historique":name?"Bonjour, "+esc(name):"Bonjour"}</h1>
    ${history?"":`<p>${city ? icon("pin")+esc(city)+" · " : ""}${day}</p>`}${history || disponible ? "" : `<button class="pauseNote" data-action="availability"><i aria-hidden="true"></i>En pause<span>Reprendre ›</span></button>`}</div>${history?"":(gainJour(list,api,progress) ?? ring(progress))}</div>
    <section class="balance">
      ${history ? (() => {
        const achats = gnf(paid.reduce((sum,m)=>sum+m.montantPaye,0));
        const gains = completed.map(m => gain(m, api));
        const connu = !gains.some(g => g == null) && (!api || !completed.length || completed.some(m => m.gain_gnf != null));
        return `<div class="pastTotals"><span>Livraisons<strong>${completed.length}</strong></span>
      ${connu ? `<span>Gagné<strong class="gainTotal">${gnf(gains.reduce((a,b)=>a+b,0))}</strong><small>Achats payés · ${achats}</small></span>`
        : `<span>Achats payés<strong>${achats}</strong></span>`}</div>`; })() :
      `<div class="rideCounts">${counter("fresh","À accepter",daily.fresh.length)}${counter("ongoing","En cours",ongoing.length)}${counter("today","Livrées du jour",deliveredToday)}</div>
      <div class="rideBudget"><span>${icon("cart")}Argent des courses restant</span><strong>${gnf(daily.budget)}</strong></div>`}
    </section>
    ${history ? `<div class="historyTools"><div class="driverFilters">${[["today","Aujourd’hui"],["week","Cette semaine"],["all","Toutes"]].map(([id,name])=>`<button data-action="period:${id}" aria-pressed="${period===id}">${name}</button>`).join("")}</div>
      ${past.length>=5?'<input type="search" id="historySearch" aria-label="Rechercher par référence" placeholder="Rechercher par référence">':""}</div>` : ""}
    <div class="jobList">${history ? historyList(past,list,api) : routeGroups(rows,list,progress,filter,api)}</div>
    ${api ? `<button class="syncInfo manualSync" data-action="syncNow" aria-label="Actualiser la tournée">${updated ? "Dernière mise à jour · "+esc(updated) : "Actualiser"}</button>` : '<p class="syncInfo">Données de démonstration</p>'}`;
}
export function historyDetail(m, api) {
  const cancelled = m.etat==="cancelled";
  const msg = encodeURIComponent("Bonjour Dokkal, j’ai une question concernant la mission "+m.numero+".");
  const g = cancelled ? null : gain(m, api);
  const preuve = (src, titre) => src ? `<figure class="preuve"><img src="${esc(src)}" alt="${titre}"><figcaption>${titre}</figcaption></figure>` : "";
  const preuves = preuve(m.photo_url || m.photo, "Photo de remise") + preuve(m.recu_url || m.recu, "Photo du reçu");
  return button("route","‹ Historique","link")+`<h1>Détails de la livraison</h1>
    <article class="pastDetail">${badge(m)}
      <h2>${cancelled?"Mission annulée":"Livraison confirmée"}</h2>
      <p class="pastRef">${court(m.numero)} · ${esc(m.numero)}</p>
      <p>${m.date ? date(m.date) : "Date indisponible"}${heureRemise(m) ? " · " + heureRemise(m) : ""}</p>
      ${m.proche || m.lieu ? `<p class="pastLieu">${icon("pin")}${area(m.proche || m.lieu)}</p>` : ""}
      ${(m.lignes||[]).map((line,i)=>`<div class="goodsLine">${picture(m,i)}${esc(line)}</div>`).join("")}
      ${m.montantPaye!=null ? `<div class="cost">Achats payés<strong>${gnf(m.montantPaye)}</strong></div>` : ""}
      ${g != null ? `<div class="cost pastGain">Votre gain<strong>+ ${gnf(g)}</strong></div>` : ""}
      ${preuves ? `<h3 class="preuvesTitre">Preuves</h3><div class="preuves">${preuves}</div>` : ""}
    </article><a class="rideWhatsApp discret" href="https://wa.me/19295419405?text=${msg}" target="_blank" rel="noopener noreferrer">${icon("phone")} Un problème avec cette livraison ?</a>`;
}
function call(tel,label) {
  if (!tel) return "";
  const digits = String(tel).replace(/\D/g,"").replace(/^(?:00)?224(?=\d{9}$)/,"");
  if (!/^\d{9}$/.test(digits)) return "";
  return `<div class="rideCall"><small>+224 ${digits.replace(/^(...)(..)(..)(..)$/, "$1 $2 $3 $4")}</small><a href="tel:+224${digits}">${icon("phone")}${label}</a></div>`;
}
function recipient(p,state) {
  if (!p) return "";
  const map = safeMap(p.position);
  return `<section class="recipient"><h2>${icon("pin")}${esc(p.nom)}</h2>
    <p>${area(p)}<br>${esc(p.repere)}${p.langue ? `<br><span class="langueProche">Langue : <b>${esc(p.langue)}</b></span>` : ""}</p>
    ${call(p.tel,"Appeler le destinataire")}${call(p.telBis,"Autre numéro")}
    ${map ? `<a href="${esc(map)}" target="_blank" rel="noopener noreferrer">Voir le repère sur la carte ↗</a>` : ""}
    ${p.surprise ? '<p class="caution">Surprise · Gardez le contenu et le nom de l’expéditeur secrets jusqu’à la remise. Ne révélez pas le prix.</p>' : ""}
    ${p.instructions ? "<p>"+esc(p.instructions)+"</p>" : ""}
    ${state==="in_delivery" && (p.message || p.occasion) ? `<details><summary>À montrer à la remise, avec accord</summary><strong>${esc(p.occasion || "Un mot pour vous")}</strong><p>${esc(p.message)}</p></details>`:""}</section>`;
}
function shopping(m,d,api) {
  return `${d.restored ? "<p class=rideHint>Brouillon repris. Vérifiez les articles et le montant, puis ajoutez le reçu.</p>" : ""}<div class="cost">Budget prévu<strong>${gnf(m.achatPrevu)}</strong></div>
    <label>Montant payé en GNF<input name="montant" inputmode="numeric" required placeholder="Montant inscrit sur le reçu" value="${esc(d.montant)}"></label>
    <p id="variance" role="status"></p>
    <div id="approval" hidden>Le montant ne correspond pas au budget : demandez l’accord de Dokkal avant de valider.
    <a class="support" target="_blank" rel="noopener noreferrer" href="https://wa.me/19295419405">Demander une autorisation ↗</a></div>
    <label class="receipt">${icon("camera")}<span id="receiptLabel">${d.recu?"Reprendre la photo":"Ajouter la photo du reçu"}</span><input type="file" name="recu" accept="image/*" ${api&&!d.recu?"required":""}></label>
    <img class="receiptPreview" alt="Aperçu du reçu" ${d.recu?'src="'+esc(d.recu)+'"':"hidden"}>
    <small id="receiptState" role="status">${d.recu?"Photo prête à envoyer":""}</small>
    ${api?"":consent("Reçu fictif vérifié")}`;
}
function handoff(api,d={}) {
  return `<p>Vérifiez les courses avec le destinataire, prenez la photo, puis demandez le code.</p>
    <label class="receipt photoRemise">${icon("camera")}<span id="photoLabel">${d.photoRemise?"Reprendre la photo":"Photo des courses devant la porte"}</span><input type="file" name="photoRemise" accept="image/*" capture="environment" ${api&&!d.photoRemise?"required":""}></label>
    <small class="photoConsigne">Les courses et la porte seulement, sans le visage du proche. Le client la reçoit en privé.</small>
    <img class="photoPreview receiptPreview" alt="Aperçu de la photo de livraison" ${d.photoRemise?'src="'+esc(d.photoRemise)+'"':"hidden"}>
    <small id="photoState" role="status">${d.photoRemise?"Photo prête à envoyer":""}</small>
    ${api?"":consent("Photo fictive des courses prise")}
    <label class="codeLabel">Code de remise
      <span class="codeBoxes"><input required name="code" inputmode="numeric" pattern="[0-9]{6}" autocomplete="off" aria-label="Code de remise à 6 chiffres">
      <span aria-hidden="true">${"<i></i>".repeat(6)}</span></span>
    </label>${api?"":"<small>Code de démonstration · 123456</small>"}`;
}
export function mission(m,i,d,api,remaining=0) {
  const state=phase(m), step=next[state], n=stages.indexOf(state);
  const shop=state==="purchasing", route=state==="in_delivery", paused=state==="incident", fresh=state==="confirmed";
  const header=`<div class="row missionHead">${button("route",closed(m)?"‹ Retour":"‹ Ma tournée","link")}<small>${esc(m.numero)}</small></div>`;
  if (closed(m)) return header+`<article class="outcome">${icon(state==="cancelled"?"history":"check")}${badge(m)}
    ${state==="cancelled"?"<h1>Mission annulée</h1><p>Ne livrez pas cette commande. Conservez les articles déjà achetés et contactez Dokkal.</p>"+support:
    "<h1>Livraison réussie</h1><p>La remise a été confirmée.<br>Merci pour votre travail.</p>"}
    <p>${schedule(m)}</p>${m.montantPaye!=null?"<p>Achats · "+gnf(m.montantPaye)+"</p>":""}${state!=="cancelled"&&gain(m,api)!=null?`<p class="gainGagne">+ ${gnf(gain(m,api))} gagnés</p>`:""}</article>
    <p class="remaining">${remaining ? remaining+" mission"+(remaining>1?"s":"")+" restante"+(remaining>1?"s":"") : "Aucune mission restante"}</p>
    ${remaining?button("nextJob","Voir la prochaine mission"):""}${button("next","Retour à ma tournée",remaining?"wide soft":"wide")}`;
  const goods=`<div class="row"><h3>Courses${load(m)}</h3>${shop?'<b id="checked" role="status"></b>':""}</div>
    ${(m.lignes||[]).map((line,j)=>shop?`<label class="check"><input type="checkbox" data-line="${j}" required ${d.checked?.includes(j)?"checked":""}>${picture(m,j)}${esc(line)}</label>`:`<div class="goodsLine">${picture(m,j)}${esc(line)}</div>`).join("")}
    ${shop?shopping(m,d,api):`<div class="cost">${m.montantPaye!=null?"Achats réglés":"Budget prévu"}<strong>${gnf(m.montantPaye??m.achatPrevu)}</strong></div>`}`;
  const who=fresh||m.acceptee===false ? `<h2>${icon("pin")}${area(m.proche)}</h2><p>Coordonnées disponibles après acceptation.</p>` : recipient(m.proche,state);
  return header+`<section class="stageHead"><div class="row">${badge(m)}<small>${n>=0?"Étape "+(n+1)+"/5":""}</small></div>
    <h1>${route?"Confirmer la remise":esc(actions[state]||state)}</h1>
    ${paused?"":`<div class="track">${stages.map((_,j)=>`<i class="${j<=n?"done":""}"></i>`).join("")}</div>`}</section>
    <article class="mission" data-status="${esc(state)}">
    ${paused?`<section class="caution"><h3>${esc(d.reason||"Incident signalé")}</h3><p>${d.time?"Signalé à "+esc(d.time)+" · ":""}Mission suspendue. Contactez Dokkal avant toute substitution.</p>${support}</section>`:""}
    ${fresh?"<p>"+schedule(m)+"</p>"+creneau(m)+(gain(m,api)!=null?`<p class="gainMission">${icon("check")}<span>Vous gagnez <strong>${gnf(gain(m,api))}</strong> pour cette mission</span></p>`:""):""}
    ${fresh||state==="preparing"?who:""}
    <form data-action="advance:${i}">
    ${route?handoff(api,d):paused?"":state==="preparing"?"<p>Appelez le destinataire avant de partir.</p>":goods}
    ${shop||route?'<p class="manque" id="manque" aria-live="polite"></p>':""}${step?submit(route?"Confirmer la livraison":step[1]):""}</form>
    ${step&&!paused&&!fresh?`<details class="incidentForm"><summary>${route?"Problème avec le code ou la remise ?":"Signaler un incident"}</summary>
    <form data-action="incident:${i}"><label>Motif<select required name="motif"><option value="">Choisir un motif</option>${[...reasons,...(route?["Code de remise indisponible"]:[])].map(v=>"<option>"+v+"</option>").join("")}</select></label>
    <label>Précisions facultatives<input name="raison" maxlength="260"></label>${submit("Mettre en pause")}</form></details>`:""}
    ${fresh?`<a class="refuserMission" target="_blank" rel="noopener noreferrer" href="https://wa.me/19295419405?text=${encodeURIComponent("Bonjour Dokkal, je ne peux pas faire la mission "+m.numero+". Pouvez-vous la confier à un autre livreur ?")}">Je ne peux pas faire cette mission</a>`:""}
    ${shop?`<details><summary>Destinataire et consignes</summary>${who}</details>`:""}
    ${route||paused?who:""}
    ${route||paused||state==="preparing"?goods:""}</article>`;
}
