import {pledgeList} from "./driverEntry.js";
import { button, esc, icon } from "./ui.js";
import { rounds, today, gnf, driverIdentity } from "./rounds.js";
import { historyPeriod, gain, court } from "./roundViews.js";
import { lienLegal } from "./legal.js";

export const accountPages = ["account","driverInfo","activity","preferences","zone","security","rules","privacy","availability","earnings"];
const row = (id, image, label, value="") => button(id,
  icon(image) + "<span>" + label + "</span><small>" + esc(value) + "</small>" + icon("chevron"), "accountRow");
const group = (name,body) => `<section class="accountGroup"><h2>${name}</h2><div>${body}</div></section>`;
const heading = title => button("account","‹ Mon compte","link") + `<h1>${title}</h1>`;
const info = (title,text) => `<article class="rideInfo"><h2>${title}</h2><p>${text}</p></article>`;
const fact = (name,value) => `<div class="rideFact"><span>${name}</span><strong>${esc(value)}</strong></div>`;
export function activityCounts(list,day=today()) {
  const delivered = rounds(list,day).history.filter(m => m.etat !== "cancelled");
  return ["today","week","all"].map(period => historyPeriod(delivered,period,day).length);
}
const stats = list => `<div class="rideStats">${activityCounts(list).map((n,i)=>
  `<div><strong>${n}</strong>${["Aujourd’hui","Cette semaine","Total"][i]}</div>`).join("")}</div>`;
// Gains du livreur (15 000 GNF par mission livrée) par période ; null si le serveur ne les fournit pas.
function gainsParPeriode(list, api, day = today()) {
  const livrees = rounds(list,day).history.filter(m => m.etat !== "cancelled");
  if (livrees.some(m => gain(m, api) == null)) return null;
  return ["today","week","all"].map(p => historyPeriod(livrees,p,day).reduce((t,m) => t + gain(m, api), 0));
}
const gainsBloc = (g) => `<div class="rideStats gainsStats">${g.map((n,i)=>
  `<div><strong>${gnf(n)}</strong>${["Aujourd’hui","Cette semaine","Total"][i]}</div>`).join("")}</div>`;
const toggle = (id,image,title,prefs,available=true) => `<button type="button" class="accountRow notifySwitch"
  data-pref="${id}" role="switch" aria-checked="${Boolean(available && prefs[id])}" ${available?"":"aria-disabled=\"true\""}>
  ${icon(image)}<span>${title}</span><i aria-hidden="true"></i></button>`;
// Date d'acceptation des règles, en heure de Mamou (« 23 décembre 2026 »).
const dateAccord = (iso) => new Date(iso).toLocaleDateString("fr-FR", { day:"numeric", month:"long", year:"numeric", timeZone:"Africa/Conakry" });
export function driverAccount({page,missions,api,token,contact,prefs,period,capabilities,profile,regles}) {
  const identity = driverIdentity(missions,api,profile);
  const dispo = prefs.disponible !== false;
  const g = gainsParPeriode(missions, api);
  const name = identity.name || (token && contact) || "Livreur Dokkal";
  const initials = identity.name ? identity.name[0].toUpperCase() : "";
  const city = identity.city || "Zone à confirmer";
  const card = `<div class="identityCard"><div class="identityName">
    <span class="monogram">${esc(initials) || icon("account")}</span>
    <div><h2>${esc(name)}</h2><small>Livreur Dokkal · ${esc(city)}</small></div></div>
    ${button("availability", `<i aria-hidden="true"></i>${dispo ? "Disponible" : "En pause"}<small>Changer</small>`, "dispoChip" + (dispo ? "" : " pause"))}</div>`;
  const auth = token ? button("logout","Se déconnecter","wide soft") : api ?
    button("login","Se connecter") : button("switch","Démo · Mode client","wide soft");
  const r = rounds(missions);
  const areas = [...new Set(r.active.map(m=>m.proche?.quartier).filter(Boolean))];
  const preview = api && !token ? "" : g ? group("Gagné",gainsBloc(g)) : group("Livraisons effectuées",stats(missions));
  switch(page) {
    case "account": return `<h1>Mon compte</h1>${card}${preview}` +
      group("Mon espace professionnel",
        row("driverInfo","account","Mes informations") +
        row("zone","pin","Ma zone de livraison",city) +
        row("earnings","card","Mes gains et missions",g ? gnf(g[0]) : "")) +
      group("Réglages",row("preferences","tune","Préférences") + row("availability","calendar","Ma disponibilité",dispo ? "Disponible" : "En pause")) +
      group("Assistance",
        `<a class="accountRow" href="https://wa.me/19295419405" target="_blank" rel="noopener noreferrer">${icon("phone")}<span>Écrire à Dokkal sur WhatsApp</span><small></small><span>↗</span></a>` +
        row("rules","shield","Règles et confidentialité")) + auth;
    case "driverInfo": return heading("Mes informations") + card +
      group("Profil professionnel",fact("Rôle","Livreur") + (profile?.identifiant ? fact("Identifiant",profile.identifiant):"") + (profile?.telephone ? fact("Téléphone",profile.telephone):"") + fact("Ville",city) + fact("Pays","Guinée") +
      fact("Session",api ? token ? "Pilote connecté" : "Non connectée" : "Démonstration")) +
      info("Modifier mes informations","Pour corriger vos coordonnées ou votre zone, contactez Dokkal.") + button("help","Contacter Dokkal","wide soft");
    case "zone": return heading("Ma zone de livraison") + info(esc(city),"Les quartiers ci-dessous correspondent aux missions ouvertes dans votre tournée.") +
      group("Quartiers de la tournée",areas.map(a=>fact(a,r.active.filter(m=>m.proche?.quartier===a).length)).join("") || '<p>Aucun quartier pour le moment.</p>') + button("next","Voir ma tournée");
    case "activity":
    case "earnings": {
      const history = historyPeriod(r.history,period);
      const paid = history.filter(m=>m.montantPaye != null);
      const livrees = history.filter(m=>m.etat!=="cancelled");
      const gains = livrees.map(m => gain(m, api));
      const connu = !gains.some(x => x == null);
      return heading("Mes gains et missions") +
        `<div class="driverFilters">${[["today","Aujourd’hui"],["week","Cette semaine"],["all","Toutes"]].map(([k,t])=>`<button data-action="stats:${k}" aria-pressed="${k===period}">${t}</button>`).join("")}</div>` +
        (connu ? `<div class="gainPeriode"><small>Gagné sur la période</small><strong>${gnf(gains.reduce((a,b)=>a+b,0))}</strong><span>${livrees.length} livraison${livrees.length>1?"s":""} × ${gnf(gains[0] ?? 15000)}</span></div>` : "") +
        group("Bilan",fact("Livraisons réussies",livrees.length)+fact("Missions annulées",history.length-livrees.length)+
        fact("Achats payés",paid.length ? gnf(paid.reduce((sum,m)=>sum+m.montantPaye,0)) : "—")) +
        '<p class="rideHint">Les achats sont l’argent des courses des clients. Ils ne font pas partie de vos gains.</p>' +
        (connu && livrees.length ? group("Détail par mission", livrees.map(m => fact(court(m.numero) + " · " + (m.date ? new Date(m.date).toLocaleDateString("fr-FR",{day:"numeric",month:"short",timeZone:"Africa/Conakry"}) : ""), "+ " + gnf(gain(m, api)))).join("")) : "") +
        '<p class="rideHint">Le jour et le moyen de paiement de vos gains sont fixés avec Dokkal.</p>' +
        button("filter:history","Voir l’historique","wide soft");
    }
    case "preferences": return heading("Préférences") +
      group("Alertes de mission",toggle("notify","alerts","Notifications",prefs) +
        toggle("sound","sound","Son des alertes",prefs,prefs.notify && capabilities.sound) +
        toggle("vibrate","vibrate","Vibrations",prefs,prefs.notify && capabilities.vibrate)) +
      `<p class="rideHint">Les nouvelles missions sont signalées quand la tournée est ouverte et actualisée. Réglages enregistrés sur cet appareil.</p>
      ${!capabilities.vibrate?'<p class="rideHint">Vibrations indisponibles sur ce navigateur.</p>':""}
      ${!capabilities.sound?'<p class="rideHint">Son indisponible sur ce navigateur.</p>':""}
      ${prefs.notify ? button("tryAlert","Tester une alerte","wide soft") : ""}
      <p id="alertPreview" role="status"></p>`;
    case "availability": return heading("Ma disponibilité") +
      info("Informer Dokkal","Choisissez le message à préparer dans WhatsApp. Seule l’équipe Dokkal peut confirmer un changement d’affectation. Vos missions actuelles restent dans votre tournée.") +
      // L'état actuel est affiché comme une carte ; un seul bouton propose le changement (25/12/2026).
      `<div class="etatDispo ${dispo ? "ok" : "pause"}" role="status"><span class="point" aria-hidden="true"></span><span><strong>${dispo ? "Disponible" : "En pause"}</strong><small>${dispo ? "Vous recevez de nouvelles missions." : "Vous ne recevez plus de nouvelles missions."}</small></span></div>` +
      [["Je souhaite suspendre les nouvelles affectations.","Me mettre en pause",0],["Je suis disponible pour de nouvelles missions.","Redevenir disponible",1]].filter(([, , v]) => !!v !== dispo).map(([text,label,v])=>
        `<a class="rideWhatsApp" data-dispo="${v}" target="_blank" rel="noopener noreferrer" href="https://wa.me/19295419405?text=${encodeURIComponent("Bonjour Dokkal, "+text)}">${icon("phone")}${label}</a>`).join("");
    case "security": return heading("Sécurité du compte") +
      info("Protéger mon accès","Gardez votre code de connexion confidentiel. Sur un appareil partagé, déconnectez-vous après la tournée.")+
      info("Code de remise","Saisissez-le uniquement sur place pour la commande concernée. Ne l’envoyez jamais par messagerie.") + (api?auth:"");
    // Deux blocs : les 6 règles acceptées (avec leur date), puis ce que Dokkal garde, sans répéter les règles.
    case "rules": return heading("Règles et confidentialité") +
      (api ? "" : `<p class="legalDemo">Démo : données fictives, aucune livraison ni paiement réel.</p>`) +
      group("Mes règles", pledgeList() +
        (regles?.date ? `<p class="reglesAccord">${icon("check")}<span>Acceptées le ${dateAccord(regles.date)}${regles.version ? " · version " + esc(String(regles.version)) : ""}</span></p>` : "")) +
      group("Mes données", `<div class="mesDonnees"><ul>
        <li>Dokkal garde votre nom, votre numéro, votre zone, vos missions, vos reçus, vos gains et le numéro Orange Money qui sert à vous payer. Seule l’équipe Dokkal les voit. Rien n’est vendu.</li>
        <li>Photographiez les courses, jamais la famille. Après la livraison, ses coordonnées sont masquées.</li>
        <li>Gardez votre code de connexion pour vous. Sur un téléphone partagé, déconnectez-vous après la tournée.</li>
        <li><strong>Dokkal ne vous demandera jamais votre code de connexion ni le code de remise.</strong> Un appel ou un message qui le demande est une arnaque : ne répondez pas et prévenez Dokkal.</li></ul>
        <a class="lienLegal" href="${lienLegal("confidentialite")}" target="_blank" rel="noopener">Lire la politique de confidentialité complète</a></div>`);
    case "privacy": return heading("Confidentialité") +
      info("Données des destinataires","Utilisez les coordonnées uniquement pour assurer la livraison. Ne photographiez pas le destinataire. Les coordonnées sont masquées dans l’historique.")+
      info("Vos données de livreur","Dokkal garde votre nom, votre numéro, votre zone, vos missions, vos reçus et vos gains, et le numéro Orange Money qui sert à vous payer. Seule l’équipe Dokkal les voit. Rien n’est vendu.")+
      info("Sur cet appareil","Les préférences d’alerte sont locales. Les brouillons de mission restent en mémoire pendant la session. Les messages WhatsApp sont envoyés uniquement après votre intervention.")+
      `<a class="lienLegal" href="${lienLegal("confidentialite")}" target="_blank" rel="noopener">Lire la politique de confidentialité complète</a>`;
  }
}
