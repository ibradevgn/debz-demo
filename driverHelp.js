import { esc, icon, button } from "./ui.js";
import { closed, phase } from "./rounds.js";
import { states } from "./model.js";

const topics = {
  budget: ["Achats et budget", "cart", [
    ["Le prix dépasse le budget", "Saisissez le montant exact. Touchez « Demander une autorisation » et attendez la réponse de DEBZ avant de valider. Ne réduisez pas le montant saisi."],
    ["Comment demander une autorisation ?", "La demande apparaît dès que le montant diffère du budget. Vérifiez la référence et les montants dans WhatsApp avant d’envoyer. La demande seule ne vaut pas accord."],
    ["Un produit est indisponible", "Dans la mission, ouvrez « Signaler un incident », sélectionnez « Produit indisponible » et mettez la mission en pause. Prévenez DEBZ."],
    ["Puis-je remplacer un produit ?", "Attendez les instructions de DEBZ. Ne changez ni la marque ni le format de votre propre initiative. Si la liste reste incorrecte, gardez la mission en pause."]
  ]],
  receipt: ["Produits et reçus", "document", [
    ["Comment photographier le reçu ?", "Posez le reçu à plat, sans reflet. Touchez « Ajouter la photo du reçu » et vérifiez que les articles, la date et le total sont lisibles avant de valider."],
    ["La photo du reçu est illisible", "Touchez « Reprendre la photo ». Cadrez les quatre coins du reçu, puis vérifiez l’aperçu. Si le fichier est refusé, choisissez une image de moins de 12 Mo."],
    ["Un article est endommagé", "Séparez l’article des autres courses. Signalez « Commande endommagée » depuis la mission et contactez DEBZ avant de poursuivre."]
  ]],
  delivery: ["Adresse et livraison", "pin", [
    ["Le destinataire ne répond pas", "Essayez l’autre numéro s’il est disponible. Signalez « Destinataire injoignable » depuis la mission. Ne laissez pas les courses sans confirmation."],
    ["Je ne trouve pas l’adresse", "Vérifiez le secteur et le repère. Ouvrez la carte si elle est disponible ou appelez le destinataire. Si nécessaire, signalez « Adresse introuvable »."],
    ["Comment préserver la surprise ?", "Appelez pour convenir de la remise sans dévoiler le contenu ni le nom de l’expéditeur. Ne communiquez pas le prix. Montrez le message à la remise avec l’accord du destinataire."],
    ["J’ai un problème de transport", "Arrêtez-vous en lieu sûr avant d’utiliser le téléphone. Signalez « Problème de transport » depuis la mission et contactez DEBZ."],
    ["Comment reprendre une mission en pause ?", "Une fois le problème réglé, rouvrez la mission et touchez « Reprendre la mission ». Vérifiez l’étape et les articles avant de continuer."]
  ]],
  code: ["Code de remise", "lock", [
    ["Le code est incorrect", "Vérifiez la référence de la commande et redemandez les six chiffres au destinataire. Ne devinez pas le code et ne l’envoyez pas sur WhatsApp."],
    ["Le destinataire n’a pas le code", "Demandez-lui de joindre l’expéditeur. Si le code reste indisponible, ouvrez « Problème avec le code ou la remise ? » et signalez l’incident. Ne confirmez pas la livraison."],
    ["La validation est bloquée", "Respectez le délai indiqué. Si la connexion a été interrompue, actualisez la tournée et vérifiez le statut avant tout nouvel essai. Si le blocage persiste, contactez DEBZ."],
    ["Comment confirmer la livraison ?", "Sur place, vérifiez les courses avec le destinataire. Saisissez les six chiffres, touchez « Confirmer la livraison » une fois et attendez la confirmation. Ne photographiez pas le destinataire."]
  ]]
};

const whatsapp = '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 17a10 10 0 1 1 3 3L2 22Z"/><path fill="currentColor" stroke="none" d="M8 6.5q-3 2 0 6t7 5q2 0 2.6-2.8L14 13l-1.5 1.4q-2.4-1.3-3.4-3.5L10.5 10 9 6.5Z"/></svg>';
function contact(m, reason) {
  const lines = ["Bonjour DEBZ, j’ai besoin d’aide."];
  if (m) lines.push("Commande : " + m.numero, "Étape : " + states[phase(m)]);
  if (reason) lines.push("Motif : " + reason);
  const url = "https://wa.me/19295419405?text=" + encodeURIComponent(lines.join("\n"));
  return `<a class="rideWhatsApp" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${whatsapp}Contacter DEBZ sur WhatsApp</a>`;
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
      <div><h2>Besoin d’aide immédiate ?</h2><p>L’équipe DEBZ vous accompagne pendant votre tournée.</p></div></div>
      ${contact(m)}</section>
    <h2>Comment pouvons-nous vous aider ?</h2>
    <div class="helpTopics">${keys.map(k => `<button data-topic="${k}" aria-controls="faq-${k}" aria-pressed="${k===first}">${icon(topics[k][1])}${topics[k][0]}</button>`).join("")}</div>
    ${keys.map(k => `<section class="helpAnswers" id="faq-${k}" ${k===first?"":"hidden"}>
      <h2>${topics[k][0]}</h2>
      ${topics[k][2].map(([q,a])=>`<details name="driver-question"><summary>${q}${icon("chevron")}</summary><p>${a}</p>${contact(m,q)}</details>`).join("")}
    </section>`).join("")}`;
}
