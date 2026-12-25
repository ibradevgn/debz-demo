import {steps} from "./access.js";
import {esc,button as btn,field,submit,consent,icon} from "./ui.js";
import {drapeau} from "./pays.js";

// Ville de départ affichée sur le trajet, selon le pays du client.
const VILLES={US:"New York",CA:"Montréal",FR:"Paris",BE:"Bruxelles",ES:"Madrid",IT:"Rome",DE:"Berlin",GN:"Conakry"};
// Champ de points discret, comme une carte du monde stylisée.
// Trois groupes de points qui scintillent à tour de rôle.
const POINTS=[0,1,2].map(g=>`<g class="etoiles e${g}">`+Array.from({length:150},(_,i)=>{if(i%3!==g)return "";const x=12+(i%25)*12.2,y=14+Math.floor(i/25)*25+((i*37)%9);return (i*53)%7<3?"":`<circle cx="${x.toFixed(1)}" cy="${y}" r="1.3"/>`}).join("")+"</g>").join("");
const ARC="M62 58Q160-12 256 122";
// « Qui est derrière Dokkal ? » (25/12/2026). À remplir par le fondateur : son nom tel qu'il veut le montrer
// et le nom d'une photo placée dans public/ (par exemple "fondateur.webp"). Vides : le logo et « New York · Mamou ».
export const FONDATEUR = { nom: "", photo: "" };
export const entryPages = ["unknown","intro","login","code","register","ready","accessHelp","provider","phone"];
export const demoEmail = "aminata@example.invalid";
export const cleanCode = value => value.replace(/\D/g,"").slice(0,6);
export function maskedEmail(email) {
  if (!String(email).includes("@")) { const d=String(email); return d.slice(0,4)+" ••• •• "+d.slice(-2); }
  const [user,host]=email.split("@");
  return user.slice(0,2)+"•••@"+host;
}
// Logos officiels, autorisés pour les boutons de connexion.
const APPLE='<svg class="logoFournisseur" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.5 2-3.7 2.1-3.8-1.2-1.7-3-1.9-3.6-2-1.5-.2-3 .9-3.8.9-.8 0-2-.9-3.3-.9-1.7 0-3.3 1-4.2 2.5-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8s2 .8 3.3.8c1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9-.1 0-2.8-1-2.8-4.1zM14 5.2c.7-.8 1.2-2 1-3.2-1 .1-2.2.7-2.9 1.5-.6.7-1.2 1.9-1 3 1.1.1 2.2-.6 2.9-1.3z"/></svg>';
const GOOGLE='<svg class="logoFournisseur" viewBox="0 0 24 24" aria-hidden="true"><path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.6 3.8-5.4 3.8-3.3 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"/><path fill="#34A853" d="M3.5 7.5l3.2 2.3C7.5 7.7 9.6 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.4 12 2.4 8.3 2.4 5.1 4.5 3.5 7.5z" opacity="0"/><path fill="#FBBC05" d="M2.4 12c0 1.6.4 3.1 1.1 4.5l3.3-2.6C6.6 13.3 6.5 12.7 6.5 12s.1-1.3.3-1.9L3.5 7.5C2.8 8.9 2.4 10.4 2.4 12z"/><path fill="#4285F4" d="M21.2 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.4-1.1 2.5-2.3 3.2l3.2 2.5c1.9-1.8 2.9-4.4 2.9-8z"/><path fill="#34A853" d="M12 21.6c2.6 0 4.8-.9 6.3-2.4l-3.2-2.5c-.8.6-1.9 1-3.1 1-2.4 0-4.4-1.6-5.2-3.8l-3.3 2.6c1.6 3.1 4.8 5.1 8.5 5.1z"/></svg>';
export function entryView({page,api,t,contact,lang,iso,mode,provider,name,destination,terms,pays}) {
  const back = action => btn(action,t("‹ Retour","‹ Back"),"entryLink");
  const brand = '<img class="entryLogo" src="dokkal-blanc.svg" alt="Dokkal">';
  const test = api ? t("Pilote local","Local pilot") : t("Démo","Demo");
  const title = (heading,desc)=>`<h1>${heading}</h1><p>${desc}</p>`;
  const progress=mode==="returning" ? "" : provider
    ? steps([t("Compte","Account"),t("Profil","Profile")],["login","register"].indexOf(page === "provider" ? "login" : page))
    : steps([t("Compte","Account"),t("Vérification","Verification"),t("Profil","Profile")],["login","code","register"].indexOf(page === "phone" ? "login" : page));
  const panel = (target,content)=>`<div class="entryBar">${back(target)}<small>${test}</small></div>${progress}${content}<div class="entryError" role="status"></div>`;
  if (page==="intro") return `<div class="entryBar">${brand}${btn("entryLang",icon("globe")+" "+(lang==="fr"?"FR":"EN"),"entryLang")}</div>
    <div class="trajetAccueil"><div class="carteTrajet">
      <svg viewBox="0 0 320 170" aria-hidden="true">
        <defs>
          <linearGradient id="arcLueur" x1="0" x2="1"><stop stop-color="#c8a3ff"/><stop offset=".6" stop-color="#e9d8ff"/><stop offset="1" stop-color="#98f5d4"/></linearGradient>
          <filter id="halo" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3" result="flou"/><feMerge><feMergeNode in="flou"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          <radialGradient id="traine"><stop stop-color="#98f5d4" stop-opacity=".9"/><stop offset="1" stop-color="#98f5d4" stop-opacity="0"/></radialGradient>
        </defs>
        <g fill="#c8a3ff">${POINTS}</g>
        <path class="arcTrace" d="${ARC}" pathLength="100" fill="none" stroke="url(#arcLueur)" stroke-width="3" stroke-linecap="round" filter="url(#halo)"/>
        <path class="arcFlux" d="${ARC}" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="1.5 10" opacity=".75"/>
        <circle class="pouls" cx="62" cy="58" r="6" fill="#c8a3ff"/><circle cx="62" cy="58" r="4.5" fill="#fff"/>
        <circle class="onde o1" cx="256" cy="122" r="8" fill="none" stroke="#98f5d4" stroke-width="2"/>
        <circle class="onde o2" cx="256" cy="122" r="8" fill="none" stroke="#98f5d4" stroke-width="1.5"/>
        <circle class="arriveeCoeur" cx="256" cy="122" r="5.5" fill="#98f5d4" filter="url(#halo)"/>
        ${[.12,.22,.32].map((d,i)=>`<circle r="${[7,5,3.5][i]}" fill="url(#traine)" opacity="${[.8,.5,.3][i]}"><animateMotion dur="3s" begin="${d}s" repeatCount="indefinite" path="${ARC}" keyPoints="0;1;1" keyTimes="0;.8;1" calcMode="spline" keySplines=".45 0 .25 1;0 0 1 1"/></circle>`).join("")}
        <g class="motoTrajet"><circle r="11.5" fill="#58226E" stroke="#e9d8ff" stroke-width="1.5" filter="url(#halo)"/><path transform="translate(-7.2 -7.6) scale(.6)" d="M2 17a3 3 0 1 1 6 0 3 3 0 1 1-6 0 M16 17a3 3 0 1 1 6 0 3 3 0 1 1-6 0 M8 17h8l-3-7H9 M13 10l2-4h3 M15 6l4 11" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
          <animateMotion dur="3s" repeatCount="indefinite" path="${ARC}" keyPoints="0;1;1" keyTimes="0;.8;1" calcMode="spline" keySplines=".45 0 .25 1;0 0 1 1"/></g></svg>
      <span class="ville depart">${drapeau(pays && pays!=="GN" ? pays : "ZZ")}${esc(VILLES[pays] && pays!=="GN" ? VILLES[pays] : t("Votre pays","Your country"))}</span>
      <span class="ville arrivee">${drapeau("GN")}Mamou</span></div>
      <div class="notifLivraison" role="img" aria-label="${t("Exemple : Maman a reçu ses courses à Mamou","Example: Mum received her groceries in Mamou")}">
        <img src="sac-subhada.webp" alt="">
        <div><strong>${icon("check")}${t("Maman a reçu ses courses","Mum got her groceries")}</strong><small>Mamou · ${t("à l’instant","just now")}</small></div>
        ${btn("ecouterMerci",icon("play")+t("Merci","Thanks"),"ecouterMerci")}
      </div>
    </div>
    <h1>${t("Même loin,","Even from afar,")}<br>${t("prenez soin","take care of")}<br><em>${t("des vôtres.","your loved ones.")}</em></h1>
    <p>${t("Riz, huile, sucre… livrés à la porte de vos proches à Mamou.","Rice, oil, sugar… delivered to your loved ones’ door in Mamou.")}</p>
    <section class="quiDerriere" aria-labelledby="quiDerriereTitre">
      <h2 id="quiDerriereTitre">${t("Qui est derrière Dokkal&nbsp;?","Who is behind Dokkal?")}</h2>
      <div class="quiPersonne"><img src="${esc(FONDATEUR.photo || "icon.svg")}" alt=""><div><strong>${esc(FONDATEUR.nom || "Dokkal")}</strong><small>${FONDATEUR.nom ? t("Fondateur · New York","Founder · New York") : "New York · Mamou"}</small></div></div>
      <p>${t("Une équipe à Mamou achète au marché et livre chez vos proches.","A team in Mamou shops at the market and delivers to your loved ones.")}</p>
      <ul><li class="rembourse">${t("Remboursé si non livré","Refunded if not delivered")}</li><li>${t("Réponse 8 h – 22 h","Replies 8 am – 10 pm")}</li></ul>
    </section>
    <ul class="garanties">
      <li>${icon("check")}${t("Livré à la porte","Door delivery")}</li>
      <li>${icon("check")}${t("Photo à la livraison","Delivery photo")}</li>
      <li>${icon("check")}${api?t("Paiement par carte en $ ou €","Card payment in $ or €"):t("Paiement en $, € ou Orange Money","Pay in $, € or Orange Money")}</li>
    </ul>
    <div class="entryChoices">${btn("guest",t("Découvrir les produits","Explore products")+icon("arrow"))}
    ${btn("returning",t("Déjà client ? <strong>Se connecter</strong>","Already a customer? <strong>Sign in</strong>"),"entryLink")}</div>`;
  if (page==="login") return panel("entryBack",
    title(mode==="returning"?t("Bon retour !","Welcome back!"):t("Bienvenue chez Dokkal","Welcome to Dokkal"),
    destination==="address"?t("Votre panier et votre destinataire sont gardés. Identifiez-vous pour confirmer votre commande.","Your cart and recipient are saved. Sign in to confirm your order."):t("Créez votre compte ou reconnectez-vous en un instant, sans mot de passe.","Sign up or sign back in instantly, no password."))+
    (!api?`<div class="providers">${btn("provider:Apple",APPLE+t("Continuer avec Apple","Continue with Apple")+"<small>"+t("Simulation","Preview")+"</small>","guest fournisseur apple")}${btn("provider:Google",GOOGLE+t("Continuer avec Google","Continue with Google")+"<small>"+t("Simulation","Preview")+"</small>","guest fournisseur google")}${btn("phone",icon("phone")+t("Continuer avec mon numéro","Continue with my phone number"),"guest fournisseur telephone")}</div><div class="entryOr">${t("ou par e-mail","or use email")}</div>`:"")+
    `<form data-action="send">${field("contact",t("Adresse e-mail","Email address"),`type="email" autocomplete="email" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="190" placeholder="nom@example.invalid" value="${esc(contact)}"`)}
    <small>${api?t("Utilisez une adresse de test du pilote.","Use a pilot test email."):t("Aucun e-mail envoyé. Utilisez une adresse fictive.","No email is sent. Use a fictional address.")}</small>
    ${submit(api?t("Recevoir le code","Get code"):t("Continuer","Continue"))}</form>
    ${btn("accessHelp",t("Besoin d’aide pour vous connecter ?","Need help signing in?"),"entryLink")}`);
  if (page==="unknown") return panel("entryCancel",title(t("Aucun compte trouvé","No account found"),
    t("Aucun compte Dokkal n’est associé à ","No Dokkal account is linked to ")+esc(maskedEmail(contact))+".")+
    btn("newProfile",t("Créer mon compte","Create my account"))+btn("entryCancel",t("Utiliser une autre adresse","Use another email"),"entryLink"));
  if (page==="accessHelp") return panel("entryLogin",title(t("Retrouver mon compte","Recover my account"),
    t("Entrez l’adresse utilisée à l’inscription. Un nouveau code vous permet de vous reconnecter sans mot de passe.","Enter the address you used to sign up. A fresh code lets you sign back in without a password."))+
    `<form data-action="send">${field("contact",t("Adresse e-mail","Email address"),`type="email" autocomplete="email" autocapitalize="none" maxlength="190" placeholder="nom@example.invalid" value="${esc(contact)}"`)}
    ${api?"":`<small>${t("Pour essayer un compte existant : ","To try an existing account: ")}${demoEmail}</small>`}
    ${submit(t("Recevoir un nouveau code","Get a new code"))}</form>
    <a class="aideWa entryWa" href="https://wa.me/19295419405?text=${encodeURIComponent(t("Bonjour Dokkal, je n’arrive pas à me connecter.","Hello Dokkal, I cannot sign in."))}" target="_blank" rel="noopener noreferrer">${icon("phone")}${t("Écrire à Dokkal sur WhatsApp","Message Dokkal on WhatsApp")}</a>`+
    btn("entryLogin",t("Revenir à la connexion","Return to sign in"),"entryLink"));
  if (page==="phone") return panel("entryLogin",title(t("Votre numéro","Your phone number"),t("Nous vous envoyons un code par SMS ou WhatsApp. Aucun mot de passe.","We send you a code by SMS or WhatsApp. No password."))+
    `<form data-action="send"><label>${t("Numéro de téléphone","Phone number")}<input required name="telephone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" pattern="\\+?[0-9 ]{8,18}" placeholder="+1 929 000 0000 · +224 620 00 00 00"></label>
    <small>${t("Démo : aucun message envoyé. Le code est 123456.","Demo: no message is sent. The code is 123456.")}</small>
    ${submit(t("Recevoir le code","Get the code"))}</form>`);
  if (page==="provider") return panel("entryLogin",title(provider,t("Démonstration uniquement. Aucun compte externe n’est connecté et aucun mot de passe n’est demandé.","Preview only. No external account is connected and no password is requested."))+btn("providerDemo",t("Simuler avec un profil fictif","Try a fictional profile")));
  if (page==="code") return panel("entryLogin",title(String(contact).includes("@")?t("Vérifiez votre e-mail","Check your email"):t("Vérifiez vos messages","Check your messages"),esc(maskedEmail(contact)))+
    `<div class="entryHint">${api?t("Code de test disponible dans le terminal du pilote.","Find your test code in the pilot terminal."):t("Code de démonstration · <strong>123456</strong>","Demo code · <strong>123456</strong>")}</div>
    <form data-action="verify"><label>${t("Code à 6 chiffres","6-digit code")}
    <span class="entryOtp"><input name="code" type="text" inputmode="numeric" autocomplete="one-time-code" required pattern="[0-9]{6}" dir="ltr">
    <span aria-hidden="true">${"<i></i>".repeat(6)}</span></span></label><span class="codeClock"></span><button class="wide verifyManual" hidden>${t("Valider","Verify")}</button></form>
    ${btn("resend",t("Renvoyer le code","Resend code"),"entryLink")}${btn("entryLogin",String(contact).includes("@")?t("Modifier mon e-mail","Edit email"):t("Modifier mon numéro","Edit number"),"entryLink")}`);
  if (page==="register") return panel("entryCancel",title(t("Faisons connaissance","Tell us about yourself"),destination==="address"?t("Dernière étape avant de confirmer votre commande.","Last step before confirming your order."):t("Ces informations concernent votre compte.","These are your account details."))+
    `<form data-action="create">${field("prenom",t("Prénom","First name"),'autocomplete="given-name" autocapitalize="words" autocorrect="off" spellcheck="false" maxlength="45" pattern=".*\\S.*"'+(provider?' value="Aminata"':""))}
    ${field("nom",t("Nom","Last name"),'autocomplete="family-name" autocapitalize="words" autocorrect="off" spellcheck="false" maxlength="45" pattern=".*\\S.*"'+(provider?' value="Diallo"':""))}
    <div><label>${t("Pays où vous vivez","Country you live in")}<input id="findCountry" autocorrect="off" spellcheck="false" placeholder="${t("Rechercher un pays","Search countries")}" autocomplete="off" aria-controls="regions" maxlength="70"></label><input type="hidden" name="country"><div id="regions" class="countryResults" hidden></div></div>
    <input type="hidden" name="iso" value="${esc(iso)}"><small class="aideChamp">${t("Les prix et le paiement suivent ce pays.","Prices and payment follow this country.")}</small>
    <details class="resumeLegal"><summary>${t("Conditions et confidentialité","Terms and privacy")}</summary><p>${terms()}</p></details>
    ${consent(api?t("J’accepte les conditions de vente et la politique de confidentialité.","I accept the terms of sale and the privacy policy."):t("J’accepte les conditions du test.","I accept the test terms."))}${submit(t("Créer mon compte","Create account"))}</form>`);
  return `<div class="entrySuccess">${icon("check")}${title(t("Bienvenue, ","Welcome, ")+esc(name.split(" ")[0])+" !",t("Votre compte est prêt.","Your account is ready."))}
    ${btn("entryFinish",destination==="shop"?t("Découvrir les produits","Explore products"):t("Continuer","Continue"))}</div>`;
}
