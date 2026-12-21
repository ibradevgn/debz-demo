import {steps} from "./access.js";
export const obligations=[
  "Vérifier les articles et les quantités avant le départ.",
  "Garder les coordonnées des destinataires confidentielles.",
  "Demander le code de remise uniquement sur place, après vérification des courses.",
  "Signaler tout incident et obtenir l’accord de DEBZ avant un changement de prix."
];
export const pledgeList=()=>'<ul class="ridePledge">'+obligations.map(text=>'<li>'+icon("check")+text+'</li>').join("")+'</ul>';
export const invitationStates={
  pending:["Invitation en attente","Bonjour Mamadou, votre administrateur vous invite à rejoindre l’équipe de livraison de Mamou."],
  accepted:["Invitation acceptée","Votre adresse a été vérifiée. Reconnectez-vous pour terminer votre activation."],
  active:["Accès activé","Votre compte livreur est déjà actif. Connectez-vous pour retrouver vos missions."],
  expired:["Invitation expirée","Ce lien n’est plus valable. Demandez une nouvelle invitation à votre administrateur."],
  revoked:["Invitation révoquée","L’administrateur a annulé cette invitation. Contactez-le si vous pensez qu’il s’agit d’une erreur."],
  suspended:["Accès suspendu","Votre accès livreur est temporairement suspendu. Contactez votre administrateur DEBZ."],
  disabled:["Accès désactivé","Ce compte ne peut plus accéder aux tournées. Contactez votre administrateur DEBZ."]
};
export function needsActivation(status,completed){
  return status==="active"?false:status==="accepted" || status==="pending" || !completed;
}
import {button,esc,field,icon,submit} from "./ui.js";
import {maskedEmail} from "./entry.js";
import {driverIdentity} from "./rounds.js";

export const demoDriver = "livreur@example.invalid";
export const accessPages = ["commitments","invitation","intro","login","code","permission","reviewDriver","ready","inviteHelp"];
export function driverEntry({page,api,contact,profile,missions,first,expired,inviteState="pending"}) {
  const badge = api ? "Pilote local" : "Démo";
  const progress=first?steps(["Accès","Code","Profil","Engagements"],["login","code","reviewDriver","commitments"].indexOf(page)):"";
  const panel = (back,body)=>`<div class="entryBar">${back ? button(back,"‹ Retour","entryLink") : '<img class="entryLogo" src="debz-entete.svg" alt="DEBZ">'}<small>${badge}</small></div>${progress}${body}<div class="entryError" aria-live="assertive"></div>`;
  const title = (text,detail)=>`<h1>${text}</h1><p>${detail}</p>`;
  const help = button("inviteHelp","Besoin d’aide ?","entryLink");
  const {name,city}=driverIdentity(missions,api,profile);
  switch(page) {
    case "invitation":
      if(api) return "";
      const state=expired?"expired":Object.hasOwn(invitationStates,inviteState)?inviteState:"expired";
      const open=["pending","accepted","active"].includes(state);
      return panel("",`<div class="rideInvite">${icon("document")} Aperçu de l’e-mail</div>`+
        title(...invitationStates[state])+
        (open?`<div class="entryHint">Invitation personnelle pour <strong>${demoDriver}</strong></div>
        <p>Ouvrez DEBZ Livreur, puis vérifiez votre adresse e-mail. Ne transmettez jamais votre code de connexion.</p>
        <a class="inviteOpen" href="/?livreur&amp;activation">Ouvrir DEBZ Livreur ${icon("arrow")}</a>
        <p class="inviteNote">Si vous n’attendiez pas cette invitation, ignorez ce message.</p>`:
        '<p class="inviteNote">Votre administrateur peut vérifier votre dossier et vous indiquer la prochaine étape.</p>'));
    case "intro":
      return `<div class="entryBar"><img class="entryLogo" src="debz-blanc.svg" alt="DEBZ"><small>${badge}</small></div>
      <div class="welcomeArt"><img src="ride.svg" alt=""></div>
      <h1>Bienvenue dans<br>l’équipe <em>DEBZ.</em></h1>
      <p>Retrouvez vos missions et accompagnez chaque commande jusqu’à sa remise.</p>
      <div class="entryChoices">${button("firstLogin","Activer mon accès"+icon("arrow"))}
      ${button("returnLogin","Déjà activé ? Se connecter","wide guest")}${button("inviteHelp","Je n’ai pas reçu mon invitation","entryLink")}</div>`;
    case "login":
      return panel("intro",title(first?"Activer mon accès":"Bon retour !","Utilisez l’adresse e-mail associée à votre compte livreur par l’administrateur DEBZ.")+
        `<form data-action="send">${field("contact","E-mail professionnel",`type="email" autocomplete="email" autocapitalize="none" maxlength="190" value="${esc(contact)}" placeholder="${demoDriver}"`)}
        <small>${api?"Compte du pilote local. Le code apparaît dans le terminal du serveur.":"Démonstration avec "+demoDriver+". Aucun e-mail envoyé."}</small>
        ${submit(api?"Demander mon code":"Continuer")}</form>`+help);
    case "code":
      return panel("login",title("Vérifiez votre accès",esc(maskedEmail(contact)))+
        `<div class="entryHint">${api?"Consultez le terminal du pilote.":"Code de démonstration · <strong>482916</strong>"}</div>
        <form data-action="verify"><label>Code de connexion à 6 chiffres<span class="entryOtp"><input name="code" type="text" inputmode="numeric" autocomplete="one-time-code" required pattern="[0-9]{6}"><span aria-hidden="true">${"<i></i>".repeat(6)}</span></span></label>
        <small>Ce code est personnel. Le code de remise du destinataire sert uniquement à la livraison.</small><span class="codeClock"></span><button class="wide verifyManual" hidden>Vérifier mon accès</button></form>
        ${button("resend","Renvoyer le code","entryLink")}${button("login","Modifier mon e-mail","entryLink")}`);
    case "permission":
      return panel("",title("Accès à la tournée","La vérification de votre tournée a été interrompue. Vérifiez votre connexion et réessayez.")+button("checkRoute","Réessayer")+button("logout","Se déconnecter","entryLink"));
    case "reviewDriver":
      return panel("",title("Vérifiez vos informations","Ces informations sont associées à votre accès livreur.")+
        `<div class="rideAccessCard">${[["Profil",api ? name||"Livreur DEBZ" : "Mamadou Diallo"],["Identifiant",api?profile?.identifiant:"DBZ-LV-0001"],["Téléphone",api?profile?.telephone:"+224 ••• •• •• ••"],["E-mail",contact],["Rôle","Livreur"],["Zone",city||"À confirmer"]].filter(([,v])=>v).map(([k,v])=>`<div><span>${k}</span><strong>${esc(v)}</strong></div>`).join("")}</div>
        <p class="inviteNote">En cas d’erreur, contactez votre administrateur avant de continuer.</p>
        ${button("confirmDriver","Confirmer mes informations")}${button("wrongDriver","Ce n’est pas mon profil","entryLink")}`);
    case "commitments":
      return panel("reviewDriver",title("Vos engagements","Avant votre première tournée, prenez connaissance des règles de livraison DEBZ.")+
        pledgeList()+
        `<form data-action="acceptPledge"><label class="check"><input type="checkbox" name="accord" required> J’ai lu et compris les règles de livraison DEBZ.</label>
        ${submit("Continuer")}<small>Validation de test dans cet onglet uniquement.</small></form>`);
    case "ready":
      return `<div class="entrySuccess">${icon("check")}${title(name?"Bienvenue, "+esc(name)+" !":"Bienvenue chez DEBZ !","Votre accès livreur est prêt. Consultez vos missions avant d’accepter la première livraison.")}${button("startRoute","Voir ma tournée")}</div><div class="entryError" aria-live="assertive"></div>`;
    case "inviteHelp":
      return panel("intro",title("Retrouver mon invitation","Vérifiez vos courriers indésirables et l’adresse communiquée à votre administrateur.")+
        "<p>Si le lien est expiré ou si vos informations sont incorrectes, demandez à votre administrateur de vérifier votre accès et de renvoyer l’invitation.</p><div class='entryHint'>DEBZ ne vous demandera jamais de partager votre code de connexion.</div>"+button("returnLogin","J’ai déjà un accès"));
  }
}
