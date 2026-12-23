import {steps} from "./access.js";
import {esc,button as btn,field,submit,consent,icon} from "./ui.js";
export const entryPages = ["unknown","intro","login","code","register","ready","accessHelp","provider"];
export const demoEmail = "aminata@example.invalid";
export const cleanCode = value => value.replace(/\D/g,"").slice(0,6);
export function maskedEmail(email) {
  const [user,host]=email.split("@");
  return user.slice(0,2)+"•••@"+host;
}
export function entryView({page,api,t,contact,lang,iso,mode,provider,name,destination,terms}) {
  const back = action => btn(action,t("‹ Retour","‹ Back"),"entryLink");
  const brand = '<img class="entryLogo" src="debz-blanc.svg" alt="DEBZ">';
  const test = api ? t("Pilote local","Local pilot") : t("Démo","Demo");
  const title = (heading,desc)=>`<h1>${heading}</h1><p>${desc}</p>`;
  const progress=mode==="returning" ? "" : steps([t("Compte","Account"),t("Vérification","Verification"),t("Profil","Profile")],["login","code","register"].indexOf(page));
  const panel = (target,content)=>`<div class="entryBar">${back(target)}<small>${test}</small></div>${progress}${content}<div class="entryError" role="status"></div>`;
  if (page==="intro") return `<div class="entryBar">${brand}${btn("entryLang",icon("globe")+" "+(lang==="fr"?"FR":"EN"),"entryLang")}</div>
    <div class="welcomeArt" aria-hidden="true"><img src="courses.svg" alt=""></div>
    <h1>${t("Même loin,","Even from afar,")}<br>${t("prenez soin","take care of")}<br><em>${t("des vôtres.","your loved ones.")}</em></h1>
    <p>${t("Depuis l’étranger, faites livrer vos courses à vos proches à Mamou, en Guinée.","Send groceries from abroad to your loved ones in Mamou, Guinea.")}</p>
    <div class="entryChoices">${btn("begin",t("Commencer","Get started")+icon("arrow"))}
    ${btn("guest",t("Continuer en invité","Continue as guest"),"wide guest")}
    ${btn("returning",t("Déjà membre ? <strong>Se connecter</strong>","Already a member? <strong>Sign in</strong>"),"entryLink")}</div>`;
  if (page==="login") return panel("entryBack",
    title(mode==="returning"?t("Bon retour !","Welcome back!"):t("Bienvenue chez DEBZ","Welcome to DEBZ"),
    destination==="address"?t("Votre panier est conservé. Identifiez-vous pour choisir le destinataire.","Your cart is saved. Sign in to select the recipient."):t("Une seule adresse e-mail pour créer votre compte ou vous reconnecter.","Use your email to sign up or sign back in."))+
    (!api?`<div class="providers">${["Apple","Google"].map(v=>btn("provider:"+v,t("Continuer avec ","Continue with ")+v+"<small>"+t("Simulation","Preview")+"</small>","guest")).join("")}</div><div class="entryOr">${t("ou par e-mail","or use email")}</div>`:"")+
    `<form data-action="send">${field("contact",t("Adresse e-mail","Email address"),`type="email" autocomplete="email" autocapitalize="none" maxlength="190" placeholder="nom@example.invalid" value="${esc(contact)}"`)}
    <small>${api?t("Utilisez une adresse de test du pilote.","Use a pilot test email."):t("Aucun e-mail envoyé. Utilisez une adresse fictive.","No email is sent. Use a fictional address.")}</small>
    ${submit(api?t("Recevoir le code","Get code"):t("Continuer","Continue"))}</form>
    ${btn("accessHelp",t("Besoin d’aide pour vous connecter ?","Need help signing in?"),"entryLink")}`);
  if (page==="unknown") return panel("entryCancel",title(t("Aucun compte trouvé","No account found"),
    t("Aucun compte DEBZ n’est associé à ","No DEBZ account is linked to ")+esc(maskedEmail(contact))+".")+
    btn("newProfile",t("Créer mon compte","Create my account"))+btn("entryCancel",t("Utiliser une autre adresse","Use another email"),"entryLink"));
  if (page==="accessHelp") return panel("entryLogin",title(t("Retrouver mon compte","Recover my account"),
    t("Entrez l’adresse utilisée à l’inscription. Un nouveau code vous permet de vous reconnecter sans mot de passe.","Enter the address you used to sign up. A fresh code lets you sign back in without a password."))+
    `<p>${api?t("Sans accès à cette adresse, contactez DEBZ depuis le centre d’aide.","If you cannot access this email, contact DEBZ via Help."):t("Pour essayer un compte existant, utilisez ","To try an existing account, use ")+demoEmail+"."}</p>`+
    btn("entryLogin",t("Revenir à la connexion","Return to sign in")));
  if (page==="provider") return panel("entryLogin",title(provider,t("Démonstration uniquement. Aucun compte externe n’est connecté et aucun mot de passe n’est demandé.","Preview only. No external account is connected and no password is requested."))+btn("providerDemo",t("Simuler avec un profil fictif","Try a fictional profile")));
  if (page==="code") return panel("entryLogin",title(t("Vérifiez votre e-mail","Check your email"),esc(maskedEmail(contact)))+
    `<div class="entryHint">${api?t("Code de test disponible dans le terminal du pilote.","Find your test code in the pilot terminal."):t("Code de démonstration · <strong>123456</strong>","Demo code · <strong>123456</strong>")}</div>
    <form data-action="verify"><label>${t("Code à 6 chiffres","6-digit code")}
    <span class="entryOtp"><input name="code" type="text" inputmode="numeric" autocomplete="one-time-code" required pattern="[0-9]{6}" dir="ltr">
    <span aria-hidden="true">${"<i></i>".repeat(6)}</span></span></label><span class="codeClock"></span><button class="wide verifyManual" hidden>${t("Valider","Verify")}</button></form>
    ${btn("resend",t("Renvoyer le code","Resend code"),"entryLink")}${btn("entryLogin",t("Modifier mon e-mail","Edit email"),"entryLink")}`);
  if (page==="register") return panel("entryCancel",title(t("Faisons connaissance","Tell us about yourself"),t("Ces informations concernent votre compte. Vous choisirez le destinataire plus tard.","These are your details. Choose a recipient later."))+
    `<form data-action="create">${field("prenom",t("Prénom","First name"),'autocomplete="given-name" maxlength="45" pattern=".*\\S.*"'+(provider?' value="Aminata"':""))}
    ${field("nom",t("Nom","Last name"),'autocomplete="family-name" maxlength="45" pattern=".*\\S.*"'+(provider?' value="Diallo"':""))}
    <div><label>${t("Pays de résidence (facultatif)","Country of residence (optional)")}<input id="findCountry" placeholder="${t("Rechercher un pays","Search countries")}" autocomplete="off" aria-controls="regions" maxlength="70"></label><input type="hidden" name="country"><div id="regions" class="countryResults" hidden></div></div>
    <label>${t("Devise préférée","Preferred currency")}<select name="iso"><option value="USD">USD</option>${api?"":'<option value="EUR" '+(iso==="EUR"?"selected":"")+'>EUR</option><option value="GNF" '+(iso==="GNF"?"selected":"")+'>GNF</option>'}</select></label>
    <details><summary>${t("Conditions et confidentialité","Terms and privacy")}</summary><p>${terms()}</p></details>
    ${consent(t("J’accepte les conditions du test.","I accept the test terms."))}${submit(t("Créer mon compte","Create account"))}</form>`);
  return `<div class="entrySuccess">${icon("check")}${title(t("Bienvenue, ","Welcome, ")+esc(name.split(" ")[0])+" !",t("Votre compte est prêt.","Your account is ready."))}
    ${btn("entryFinish",destination==="shop"?t("Découvrir les produits","Explore products"):t("Continuer","Continue"))}</div>`;
}
