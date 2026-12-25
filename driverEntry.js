import {steps} from "./access.js";
// Règles acceptées par le livreur avant sa première tournée (version 2 du 23/12/2026).
export const VERSION_REGLES = 2;
export const obligations=[
  ["liste","Vérifier les articles et les quantités avant de partir."],
  ["camera","Prendre la photo du reçu, puis la photo de remise."],
  ["card","Ne jamais demander d’argent à la famille : tout est déjà payé."],
  ["lock","Ne jamais partager le numéro ni l’adresse des familles."],
  ["shield","Demander le code de remise seulement sur place, une fois les courses vérifiées."],
  ["alerts","Prévenir Dokkal en cas de problème, et avant tout changement de prix."]
];
export const pledgeList=()=>'<ul class="ridePledge">'+obligations.map(([pic,text])=>'<li><span class="reglePic">'+icon(pic)+'</span>'+text+'</li>').join("")+'</ul>';
export const invitationStates={
  pending:["Invitation en attente","Bonjour Mamadou, Dokkal vous invite à rejoindre l’équipe de livraison de Mamou."],
  accepted:["Invitation acceptée","Votre numéro a été vérifié. Reconnectez-vous pour terminer votre activation."],
  active:["Accès activé","Votre compte livreur est déjà actif. Connectez-vous pour retrouver vos missions."],
  expired:["Invitation expirée","Ce lien n’est plus valable. Écrivez à Dokkal pour recevoir une nouvelle invitation."],
  revoked:["Invitation révoquée","Dokkal a annulé cette invitation. Écrivez-nous si vous pensez qu’il s’agit d’une erreur."],
  suspended:["Accès suspendu","Votre accès livreur est temporairement suspendu. Écrivez à Dokkal pour en savoir plus."],
  disabled:["Accès désactivé","Ce compte ne peut plus accéder aux tournées. Écrivez à Dokkal pour en savoir plus."]
};
export function needsActivation(status,completed){
  return status==="active"?false:status==="accepted" || status==="pending" || !completed;
}
import {button,esc,field,icon,submit} from "./ui.js";
import {maskedEmail} from "./entry.js";
import {driverIdentity} from "./rounds.js";

// Le livreur se connecte avec son numéro guinéen (+224 et 9 chiffres commençant par 6).
// Un e-mail reste accepté pour les comptes du pilote local créés avant ce changement.
export const demoDriver = "+224622000000";
export function numeroLivreur(saisie) {
  const brut = String(saisie || "").trim();
  if (brut.includes("@")) return brut.toLowerCase();
  let d = brut.replace(/\D/g, "");
  if (d.startsWith("00224")) d = d.slice(5);
  else if (d.startsWith("224") && d.length === 12) d = d.slice(3);
  if (!/^6\d{8}$/.test(d)) throw Error("Entrez les 9 chiffres de votre numéro, par exemple 622 00 00 00.");
  return "+224" + d;
}
const guineen = n => /^\+2246\d{8}$/.test(n);
export const numeroLisible = n => guineen(n) ? `+224 ${n.slice(4,7)} ${n.slice(7,9)} ${n.slice(9,11)} ${n.slice(11)}` : n;
export const numeroMasque = n => guineen(n) ? `+224 ${n[4]}•• •• •• ${n.slice(11)}` : maskedEmail(n);
const whatsappDokkal = texte => `<a class="entryWa" href="https://wa.me/19295419405?text=${encodeURIComponent(texte)}" target="_blank" rel="noopener noreferrer">${icon("phone")}Écrire à Dokkal sur WhatsApp</a>`;
export const accessPages = ["commitments","invitation","intro","login","code","permission","reviewDriver","ready","inviteHelp"];
export function driverEntry({page,api,contact,profile,missions,first,expired,inviteState="pending"}) {
  const badge = api ? "Pilote local" : "Démo";
  const progress=first?steps(["Numéro","Code","Profil","Règles"],["login","code","reviewDriver","commitments"].indexOf(page)):"";
  const panel = (back,body)=>`<div class="entryBar">${back ? button(back,"‹ Retour","entryLink") : '<img class="entryLogo" src="dokkal-entete.svg" alt="Dokkal">'}<small>${badge}</small></div>${progress}${body}<div class="entryError" aria-live="assertive"></div>`;
  const title = (text,detail)=>`<h1>${text}</h1><p>${detail}</p>`;
  const help = button("inviteHelp","Besoin d’aide ?","entryLink");
  const {name,city}=driverIdentity(missions,api,profile);
  switch(page) {
    case "invitation":
      if(api) return "";
      const state=expired?"expired":Object.hasOwn(invitationStates,inviteState)?inviteState:"expired";
      const open=["pending","accepted","active"].includes(state);
      return panel("",`<div class="rideInvite">${icon("document")} Aperçu du SMS</div>`+
        title(...invitationStates[state])+
        (open?`<div class="entryHint">Invitation personnelle pour le <strong>${numeroLisible(demoDriver)}</strong></div>
        <p>Ouvrez Dokkal Livreur, puis confirmez votre numéro avec le code reçu par SMS. Ne donnez jamais ce code à personne.</p>
        <a class="inviteOpen" href="/?livreur&amp;activation">Ouvrir Dokkal Livreur ${icon("arrow")}</a>
        <p class="inviteNote">Si vous n’attendiez pas cette invitation, ignorez ce message.</p>`:
        '<p class="inviteNote">Dokkal peut vérifier votre dossier et vous indiquer la prochaine étape.</p>'));
    case "intro":
      return `<div class="entryBar"><img class="entryLogo" src="dokkal-blanc.svg" alt="Dokkal"><small>${badge}</small></div>
      <div class="welcomeArt"><img src="ride.svg" alt=""></div>
      <h1>Bienvenue dans<br>l’équipe <em>Dokkal.</em></h1>
      <p>Achetez les courses à Mamou, livrez les familles et gagnez <strong>15 000 GNF</strong> par mission.</p>
      <div class="entryChoices">${button("start","Me connecter"+icon("arrow"))}
      ${button("inviteHelp","Je n’ai pas reçu mon invitation","entryLink")}</div>`;
    case "login":
      return panel("intro",title("Connexion livreur","Entrez le numéro que vous avez donné à Dokkal. Vous recevrez un code par SMS.")+
        `<form data-action="send"><label>Numéro de téléphone<span class="numeroGn"><span aria-hidden="true">🇬🇳 +224</span><input required name="contact" type="tel" inputmode="tel" autocomplete="tel-national" maxlength="16" aria-label="Numéro de téléphone, sans le +224" value="${esc(contact.startsWith("+224")?numeroLisible(contact).slice(5):contact)}" placeholder="622 00 00 00"></span></label>
        <small>${api?"Compte du pilote local. Le code apparaît dans le terminal du serveur.":"Démonstration : le numéro est déjà rempli. Aucun SMS envoyé."}</small>
        ${submit("Recevoir mon code")}</form>`+help);
    case "code":
      return panel("login",title("Entrez le code reçu",(api||contact.includes("@")?"":"Envoyé par SMS au ")+esc(numeroMasque(contact)))+
        `<div class="entryHint">${api?"Consultez le terminal du pilote.":"Code de démonstration · <strong>482916</strong>"}</div>
        <form data-action="verify"><label>Code de connexion à 6 chiffres<span class="entryOtp"><input name="code" type="text" inputmode="numeric" autocomplete="one-time-code" required pattern="[0-9]{6}"><span aria-hidden="true">${"<i></i>".repeat(6)}</span></span></label>
        <small>Ce code est personnel. Le code de remise du destinataire sert uniquement à la livraison.</small><span class="codeClock"></span><button class="wide verifyManual" hidden>Vérifier mon accès</button></form>
        ${button("resend","Renvoyer le code","entryLink")}${button("login","Modifier mon numéro","entryLink")}`);
    case "permission":
      return panel("",title("Accès à la tournée","La vérification de votre tournée a été interrompue. Vérifiez votre connexion et réessayez.")+button("checkRoute","Réessayer")+button("logout","Se déconnecter","entryLink"));
    case "reviewDriver":
      return panel("",title("Est-ce bien vous ?","Vérifiez les informations que Dokkal a enregistrées pour vous.")+
        `<div class="rideAccessCard">${[["Nom",api ? name||"Livreur Dokkal" : "Mamadou Diallo"],["Téléphone",numeroLisible(contact.includes("@")?profile?.telephone||"":contact)],["Zone",city||"À confirmer"]].filter(([,v])=>v).map(([k,v])=>`<div><span>${k}</span><strong>${esc(v)}</strong></div>`).join("")}</div>
        <p class="inviteNote">En cas d’erreur, écrivez à Dokkal avant de continuer.</p>
        ${button("confirmDriver","C’est bien moi")}${button("wrongDriver","Ce n’est pas mon profil","entryLink")}`);
    case "commitments":
      return panel("reviewDriver",title("Les règles Dokkal","Six règles simples pour livrer en confiance. Elles protègent les familles et vous protègent.")+
        pledgeList()+
        `<form data-action="acceptPledge"><input type="hidden" name="accord" value="${VERSION_REGLES}">${submit("J’accepte ces règles")}${api?"":"<small>Démo : rien n’est enregistré.</small>"}</form>`);
    case "ready":
      const aFaire=(missions||[]).filter(m=>!["delivered","cancelled"].includes(m.etat)).length;
      return `<div class="entrySuccess"><span class="successCoche" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg></span>${title(name?"Bienvenue, "+esc(name)+" !":"Bienvenue chez Dokkal !","Votre accès livreur est prêt. Voici votre métier en 3 étapes :")}
        <ol class="metierEtapes"><li>${icon("check")}<span>Acceptez une mission.</span></li><li>${icon("camera")}<span>Achetez les courses et photographiez le reçu.</span></li><li>${icon("moto")}<span>Livrez, prenez la photo, demandez le code. <strong>+15 000 GNF</strong></span></li></ol>
        ${button("startRoute",aFaire>1?`Voir mes ${aFaire} missions`:aFaire?"Voir ma mission":"Voir ma tournée")}</div><div class="entryError" aria-live="assertive"></div>`;
    case "inviteHelp":
      return panel("intro",title("Retrouver mon invitation","L’invitation arrive par SMS sur le numéro que vous avez donné à Dokkal.")+
        "<p>Vous ne l’avez pas reçue, le lien a expiré ou votre numéro a changé ? Écrivez-nous : Dokkal vérifie votre accès et vous renvoie l’invitation.</p>"+
        whatsappDokkal("Bonjour Dokkal, je suis livreur et je n’ai pas reçu mon invitation.")+
        "<div class='entryHint'>Dokkal ne vous demandera jamais votre code de connexion.</div>"+button("start","J’ai déjà un accès · Me connecter","wide guest"));
  }
}
