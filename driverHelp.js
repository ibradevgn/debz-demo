import { esc, icon, button } from "./ui.js";
import { closed, phase } from "./rounds.js";
import { states } from "./model.js";

// Réponses en étapes courtes : le livreur lit debout, dans la rue.
const topics = {
  budget: ["Achats et budget", "cart", [
    ["Le prix dépasse le budget", ["Saisissez le montant exact du reçu, sans le réduire.", "Touchez « Demander une autorisation ».", "Attendez la réponse de Dokkal avant de valider."]],
    ["Comment demander une autorisation ?", ["La demande apparaît dès que le montant diffère du budget.", "Vérifiez la référence et les montants dans WhatsApp, puis envoyez.", "La demande seule ne vaut pas accord : attendez la réponse."]],
    ["Un produit est indisponible", ["Dans la mission, ouvrez « Signaler un incident ».", "Choisissez « Produit indisponible » et mettez la mission en pause.", "Prévenez Dokkal."]],
    ["Puis-je remplacer un produit ?", ["Non, pas de votre propre initiative : ni la marque, ni le format.", "Attendez les instructions de Dokkal.", "Si la liste reste incorrecte, gardez la mission en pause."]]
  ]],
  receipt: ["Produits et reçus", "document", [
    ["Comment photographier le reçu ?", ["Posez le reçu à plat, sans reflet.", "Touchez « Ajouter la photo du reçu ».", "Vérifiez que les articles, la date et le total se lisent."]],
    ["La photo du reçu est illisible", ["Touchez « Reprendre la photo ».", "Cadrez les quatre coins du reçu.", "Si la photo est refusée, choisissez une image de moins de 12 Mo."]],
    ["Un article est endommagé", ["Séparez l’article des autres courses.", "Signalez « Commande endommagée » depuis la mission.", "Contactez Dokkal avant de continuer."]]
  ]],
  delivery: ["Adresse et livraison", "pin", [
    ["Le destinataire ne répond pas", ["Essayez l’autre numéro s’il existe.", "Signalez « Destinataire injoignable » depuis la mission.", "Ne laissez jamais les courses sans confirmation."]],
    ["Je ne trouve pas l’adresse", ["Relisez le secteur et le repère.", "Ouvrez la carte si elle existe, ou appelez le destinataire.", "Si besoin, signalez « Adresse introuvable »."]],
    ["Comment préserver la surprise ?", ["Appelez sans dire le contenu ni le nom de l’expéditeur.", "Ne dites jamais le prix.", "À la remise, montrez le message seulement avec l’accord du destinataire."]],
    ["Comment reprendre une mission en pause ?", ["Une fois le problème réglé, rouvrez la mission.", "Touchez « Reprendre la mission ».", "Vérifiez l’étape et les articles avant de continuer."]]
  ]],
  code: ["Remise et code", "lock", [
    ["Comment confirmer la livraison ?", ["Vérifiez les courses avec le destinataire.", "Prenez la photo des courses devant la porte.", "Demandez les six chiffres du code et saisissez-les.", "Touchez « Confirmer la livraison » une seule fois et attendez."]],
    ["Comment prendre la photo de remise ?", ["Posez les courses devant la porte ou à l’entrée.", "Cadrez les courses et la porte, bien éclairées.", "Ni visage ni personne sur la photo.", "Vérifiez l’aperçu : la photo part en privé au client."]],
    ["Le code est incorrect", ["Vérifiez la référence de la commande.", "Redemandez les six chiffres au destinataire.", "Ne devinez pas le code et ne l’envoyez jamais sur WhatsApp."]],
    ["Le destinataire n’a pas le code", ["Demandez-lui de joindre l’expéditeur.", "Si le code reste indisponible, ouvrez « Problème avec le code ou la remise ? ».", "Ne confirmez pas la livraison."]],
    ["La validation est bloquée", ["Respectez le délai indiqué à l’écran.", "Si la connexion a coupé, actualisez la tournée et vérifiez le statut.", "Si le blocage continue, contactez Dokkal."]]
  ]],
  gains: ["Gains et missions", "card", [
    ["Combien je gagne ?", ["15 000 GNF par mission livrée.", "Le montant s’affiche avant d’accepter et à la fin de la livraison.", "Le total du jour est en haut de votre tournée."]],
    ["Quand suis-je payé ?", ["Le jour et le moyen de paiement sont fixés avec Dokkal.", "Pour une question sur un paiement, écrivez à Dokkal avec le numéro de la mission."]],
    ["Je ne peux pas faire une mission", ["Ouvrez la mission, avant de l’accepter.", "Touchez « Je ne peux pas faire cette mission ».", "Envoyez le message WhatsApp déjà rédigé : Dokkal la confie à un autre livreur."]]
  ]],
  urgence: ["Urgence", "shield", [
    ["J’ai eu un accident", ["Mettez-vous en sécurité, loin de la route.", "Si quelqu’un est blessé, demandez de l’aide autour de vous et appelez les secours.", "Prévenez Dokkal dès que possible : votre santé passe avant les courses."]],
    ["On m’a volé ou agressé", ["Ne résistez pas : votre sécurité passe avant les courses et l’argent.", "Mettez-vous à l’abri et demandez de l’aide.", "Prévenez Dokkal, puis signalez l’incident depuis la mission."]],
    ["J’ai un problème de transport", ["Arrêtez-vous en lieu sûr avant d’utiliser le téléphone.", "Signalez « Problème de transport » depuis la mission.", "Contactez Dokkal."]]
  ]]
};
// Numéro guinéen pour appeler Dokkal (sans internet). Vide tant que le fondateur ne l’a pas donné.
const TELEPHONE_DOKKAL_GN = "";
const appeler = () => TELEPHONE_DOKKAL_GN ? `<a class="rideWhatsApp appelDokkal" href="tel:${TELEPHONE_DOKKAL_GN}">${icon("phone")}Appeler Dokkal</a>` : "";
const etapes = (r) => Array.isArray(r) ? `<ol class="etapesAide">${r.map(x => `<li>${x}</li>`).join("")}</ol>` : `<p>${r}</p>`;
const whatsapp = '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 17a10 10 0 1 1 3 3L2 22Z"/><path fill="currentColor" stroke="none" d="M8 6.5q-3 2 0 6t7 5q2 0 2.6-2.8L14 13l-1.5 1.4q-2.4-1.3-3.4-3.5L10.5 10 9 6.5Z"/></svg>';
function contact(m, reason) {
  const lines = ["Bonjour Dokkal, j’ai besoin d’aide."];
  if (m) lines.push("Commande : " + m.numero, "Étape : " + states[phase(m)]);
  if (reason) lines.push("Motif : " + reason);
  const url = "https://wa.me/19295419405?text=" + encodeURIComponent(lines.join("\n"));
  return `<a class="rideWhatsApp" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${whatsapp}Contacter Dokkal sur WhatsApp</a>`;
}

export function driverHelp(selected) {
  const m = selected && !closed(selected) ? selected : null;
  const first = !m || phase(m) === "purchasing" ? "budget" : phase(m) === "in_delivery" ? "code" : "delivery";
  const keys = [first, ...Object.keys(topics).filter(k => k !== first)];
  return `<h1>Centre d’aide</h1>
    ${m ? `<section class="resumeRide"><div><small>Mission · ${esc(states[phase(m)])}</small><h2>${esc(m.proche?.quartier || "Mamou")}</h2><small>${esc(m.numero)}</small></div>
      ${button("resumeJob","Reprendre ma mission","resumeBtn")}</section>` : ""}
    <section class="helpIntro">
      <div><svg aria-hidden="true" viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">
      <circle cx="28" cy="28" r="28" fill="white" stroke="none"/><path d="M12 30v-4a16 16 0 0 1 32 0v8q0 10-14 10"/><rect x="11" y="25" width="8" height="13" rx="4"/><rect x="37" y="25" width="8" height="13" rx="4"/><path d="M26 44h4"/></svg>
      <div><h2>Besoin d’aide immédiate ?</h2><p>L’équipe Dokkal vous accompagne pendant votre tournée.</p></div></div>
      ${contact(m)}${appeler()}</section>
    <h2>Comment pouvons-nous vous aider ?</h2>
    <div class="helpTopics">${keys.map(k => `<button data-topic="${k}" aria-controls="faq-${k}" aria-pressed="${k===first}"${k==="urgence"?' class="sujetUrgence"':""}>${icon(topics[k][1])}${topics[k][0]}</button>`).join("")}</div>
    ${keys.map(k => `<section class="helpAnswers" id="faq-${k}" ${k===first?"":"hidden"}>
      <h2>${topics[k][0]}</h2>
      ${topics[k][2].map(([q,a])=>`<details name="driver-question"><summary>${q}${icon("chevron")}</summary>${etapes(a)}${contact(m,q)}${k==="urgence"?appeler():""}</details>`).join("")}
    </section>`).join("")}`;
}
