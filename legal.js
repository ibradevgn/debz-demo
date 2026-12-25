// Conditions de vente et politique de confidentialité de Dokkal, en français et en anglais.
// Une seule source : l'application (Compte) et la page publique legal.html, demandée par Google Play et l'App Store.
// À faire relire par un juriste avant l'ouverture. Les points marqués « à confirmer » dans DECISIONS.md restent provisoires.

export const VERSION_LEGALE = "2026-12-24"; // version des conditions, envoyée au serveur avec l’accord du client
export const DATE_LEGALE = { fr: "24 décembre 2026", en: "December 24, 2026" };
const WHATSAPP = "+1 929 541 9405";
const lienWhatsApp = `<a href="https://wa.me/19295419405" target="_blank" rel="noopener noreferrer">WhatsApp ${WHATSAPP.replaceAll(" ", "\u00a0")}</a>`;

const conditions = [
  {
    fr: ["Qui nous sommes", `Dokkal achète des produits alimentaires à Mamou, en Guinée, et les livre à la personne que vous choisissez. Contact : ${lienWhatsApp}, de 8 h à 22 h, heure de Guinée. Le nom de la société et son adresse seront indiqués ici dès son immatriculation.`],
    en: ["Who we are", `Dokkal buys groceries in Mamou, Guinea, and delivers them to the person you choose. Contact: ${lienWhatsApp}, 8 am to 10 pm Guinea time. The company name and address will appear here once it is registered.`],
  },
  {
    fr: ["Ce que vous achetez", "Des produits et leur livraison à la porte. Dokkal n’envoie pas d’argent et ne remet jamais d’espèces à votre proche."],
    en: ["What you buy", "Products and their delivery to the door. Dokkal does not send money and never hands cash to your recipient."],
  },
  {
    fr: ["Votre compte", "Il faut avoir 18 ans. Donnez des informations exactes et gardez votre code de connexion pour vous. Vous pouvez supprimer votre compte à tout moment dans Compte."],
    en: ["Your account", "You must be 18 or older. Give accurate details and keep your sign-in code to yourself. You can delete your account at any time in Account."],
  },
  {
    fr: ["Prix et paiement", "Le prix affiché est le prix final, livraison comprise, dans la devise de votre pays. Il est fixé quand vous validez. Depuis l’étranger, vous payez par carte : le numéro est saisi chez notre prestataire de paiement, Dokkal ne le voit jamais. En Guinée, vous payez par Orange Money, tout de suite ou à la livraison. Une commande non payée reste réservée 24 h, puis elle est annulée."],
    en: ["Prices and payment", "The price shown is final, delivery included, in your country’s currency. It is set when you confirm. From abroad you pay by card: the number is entered with our payment provider and Dokkal never sees it. In Guinea you pay with Orange Money, now or on delivery. An unpaid order is held for 24 hours, then cancelled."],
  },
  {
    fr: ["Livraison", "Vous choisissez le jour avant de payer. Le livreur remet les courses contre le code à 6 chiffres que vous donnez à votre proche. Il photographie les courses, jamais votre proche. Votre proche ne paie rien, sauf si vous avez choisi le paiement à la livraison."],
    en: ["Delivery", "You pick the day before paying. The driver hands over the groceries in exchange for the 6-digit code you give your recipient. The driver photographs the groceries, never your recipient. Your recipient pays nothing unless you chose pay on delivery."],
  },
  {
    fr: ["Produit manquant chez le fournisseur", "Nous ne remplaçons jamais un produit sans votre accord. Vous choisissez un autre produit ou le remboursement de cet article."],
    en: ["Product out of stock", "We never replace a product without your consent. You choose another product or a refund for that item."],
  },
  {
    fr: ["Annulation", "Vous pouvez annuler gratuitement tant que le livreur n’a pas commencé les achats : ouvrez la commande et touchez « Demander l’annulation ». En cas de retard, vous choisissez d’attendre ou d’annuler, et vous êtes remboursé en entier."],
    en: ["Cancellation", "You can cancel free of charge until the driver starts shopping: open the order and tap “Request cancellation”. If delivery is late, you choose to wait or cancel, with a full refund."],
  },
  {
    fr: ["Livraison impossible", "Si votre proche ne peut pas être joint ou absent, Dokkal vous contacte pour fixer un autre jour. Si la livraison n’a finalement pas lieu, vous êtes remboursé en entier."],
    en: ["Failed delivery", "If your recipient cannot be reached or is away, Dokkal contacts you to set another day. If the delivery still does not happen, you get a full refund."],
  },
  {
    fr: ["Article manquant ou abîmé", "Signalez-le dans les 48 h après la livraison : ouvrez la commande et touchez « Signaler ». Nous répondons sous 24 h avec un remboursement ou une nouvelle livraison. Le remboursement revient sur le moyen de paiement utilisé."],
    en: ["Missing or damaged item", "Report it within 48 hours of delivery: open the order and tap “Report”. We reply within 24 hours with a refund or a new delivery. Refunds go back to the payment method you used."],
  },
  {
    fr: ["Droit de rétractation", "Si vous vivez dans l’Union européenne, vous avez 14 jours après la livraison pour changer d’avis, sauf pour les produits frais qui s’abîment vite. Écrivez-nous sur WhatsApp. Nous remboursons sous 14 jours ; les frais pour reprendre les produits restent à votre charge."],
    en: ["Right of withdrawal", "If you live in the European Union, you have 14 days after delivery to change your mind, except for fresh products that spoil quickly. Message us on WhatsApp. We refund within 14 days; the cost of collecting the products is yours."],
  },
  {
    fr: ["Inviter un ami", "Votre ami reçoit une réduction sur sa première commande. Vous recevez le même montant quand elle est livrée. Le montant est indiqué dans Inviter un ami. Un crédit ne s’échange pas contre de l’argent."],
    en: ["Invite a friend", "Your friend gets money off their first order. You get the same amount once it is delivered. The amount is shown in Invite a friend. Credit cannot be exchanged for cash."],
  },
  {
    fr: ["Message de remerciement", "À la remise, votre proche peut enregistrer un message vocal pour vous. Il n’est enregistré qu’avec son accord."],
    en: ["Thank-you message", "At handover, your recipient can record a voice message for you. It is only recorded with their consent."],
  },
  {
    fr: ["Usage interdit", "Pas de fraude, de carte qui n’est pas la vôtre ni de fausse commande. Dokkal peut alors suspendre le compte et annuler les commandes en cours."],
    en: ["Misuse", "No fraud, no card that is not yours and no fake orders. Dokkal may then suspend the account and cancel open orders."],
  },
  {
    fr: ["Notre responsabilité", "Dokkal répond de votre commande jusqu’à la remise. Nous ne sommes pas responsables d’un retard causé par une coordonnée inexacte ou par un événement que nous ne pouvons pas maîtriser (route coupée, troubles). Dans ce cas, vous choisissez un nouveau jour ou le remboursement."],
    en: ["Our responsibility", "Dokkal is responsible for your order until handover. We are not liable for delays caused by inaccurate details or by events beyond our control (closed roads, unrest). In that case, you choose a new day or a refund."],
  },
  {
    fr: ["Changements et litiges", "Si ces conditions changent, nous vous prévenons dans l’application. La version acceptée lors de votre commande s’applique à cette commande. En cas de désaccord, écrivez-nous d’abord : nous cherchons une solution avec vous. Vous gardez la protection des lois de votre pays."],
    en: ["Changes and disputes", "If these terms change, we tell you in the app. The version you accepted when ordering applies to that order. If there is a disagreement, contact us first and we will look for a solution together. You keep the protection of your country’s laws."],
  },
];

const confidentialite = [
  {
    fr: ["Qui est responsable", `Dokkal. Pour toute question sur vos données : ${lienWhatsApp}.`],
    en: ["Who is responsible", `Dokkal. For any question about your data: ${lienWhatsApp}.`],
  },
  {
    fr: ["Ce que nous recueillons sur vous", "Votre nom, votre e-mail ou votre numéro, votre pays, votre numéro WhatsApp si vous l’ajoutez, vos commandes, l’état de vos paiements et vos messages à l’assistance. Jamais votre numéro de carte."],
    en: ["What we collect about you", "Your name, email or phone number, country, WhatsApp number if you add it, your orders, payment status and messages to support. Never your card number."],
  },
  {
    fr: ["Sur votre proche", "Son nom, son téléphone, son quartier, un repère et, si vous les ajoutez, un lien de localisation, un second contact et un message. À la remise : la photo des courses, l’heure et, s’il l’accepte, son message vocal."],
    en: ["About your recipient", "Their name, phone, neighbourhood, a landmark and, if you add them, a location link, a second contact and a message. At handover: the photo of the groceries, the time and, if they agree, their voice message."],
  },
  {
    fr: ["Pourquoi", "Pour acheter et livrer vos courses, encaisser et rembourser, vous tenir informé, répondre à vos questions, empêcher la fraude et tenir nos comptes."],
    en: ["Why", "To buy and deliver your groceries, take and refund payments, keep you informed, answer your questions, prevent fraud and keep our accounts."],
  },
  {
    fr: ["Qui les voit", "Vous et l’équipe Dokkal. Le livreur voit seulement ce qu’il faut pour livrer, pendant la mission ; ensuite les coordonnées sont masquées. Les reçus et les photos sont privés. Nos prestataires (paiement, hébergement, SMS) n’utilisent vos données que pour nous. Nous ne vendons jamais vos données. L’application n’a pas de traceur publicitaire."],
    en: ["Who sees it", "You and the Dokkal team. The driver only sees what is needed to deliver, during the mission; after that the details are hidden. Receipts and photos are private. Our providers (payment, hosting, text messages) use your data only on our behalf. We never sell your data. The app has no advertising trackers."],
  },
  {
    fr: ["Vos droits", "Vous pouvez consulter, corriger, télécharger ou supprimer vos données : Compte, puis Confidentialité et conditions, puis Gérer mes données. Pour le reste, écrivez-nous. Vous pouvez aussi saisir l’autorité de protection des données de votre pays, par exemple la CNIL en France."],
    en: ["Your rights", "You can view, correct, download or delete your data: Account, then Privacy and terms, then Manage my data. For anything else, message us. You can also contact your country’s data protection authority."],
  },
  {
    fr: ["Supprimer votre compte", `Dans l’application : Compte, puis Supprimer mon compte. Sans l’application : <a href="https://wa.me/19295419405?text=${encodeURIComponent("Bonjour Dokkal, je souhaite supprimer mon compte.")}" target="_blank" rel="noopener noreferrer">écrivez-nous sur WhatsApp</a> depuis le numéro ou avec l’e-mail de votre compte. Nous effaçons votre profil, vos proches et vos favoris sous 30 jours. Les commandes et les factures restent le temps exigé par la loi, sans votre nom.`],
    en: ["Delete your account", `In the app: Account, then Delete my account. Without the app: <a href="https://wa.me/19295419405?text=${encodeURIComponent("Hello Dokkal, I would like to delete my account.")}" target="_blank" rel="noopener noreferrer">message us on WhatsApp</a> from your account’s phone number or with its email. We erase your profile, recipients and favourites within 30 days. Orders and invoices are kept as long as the law requires, without your name.`],
  },
  {
    fr: ["Combien de temps", "Votre compte reste tant que vous l’utilisez. Les commandes et les reçus sont gardés le temps exigé par la loi pour la comptabilité. Les photos de remise et les messages vocaux sont effacés après 90 jours. Les codes de connexion expirent après quelques minutes."],
    en: ["How long", "Your account stays while you use it. Orders and receipts are kept as long as accounting law requires. Handover photos and voice messages are deleted after 90 days. Sign-in codes expire after a few minutes."],
  },
  {
    fr: ["Sécurité", "Les échanges sont chiffrés. Le code de remise est vérifié par notre serveur, avec un nombre d’essais limité, et le livreur ne le voit jamais."],
    en: ["Security", "Connections are encrypted. The handover code is checked by our server with a limited number of attempts, and the driver never sees it."],
  },
  {
    fr: ["Sur votre téléphone", "L’application garde votre langue, votre panier et vos préférences sur votre téléphone pour aller plus vite. Ce ne sont pas des cookies publicitaires."],
    en: ["On your phone", "The app keeps your language, cart and preferences on your phone to work faster. These are not advertising cookies."],
  },
  {
    fr: ["Hors de votre pays", "Vos données peuvent être traitées hors de votre pays, par exemple en Guinée, aux États-Unis ou dans l’Union européenne, avec des garanties adaptées."],
    en: ["Outside your country", "Your data may be processed outside your country, for example in Guinea, the United States or the European Union, with appropriate safeguards."],
  },
  {
    fr: ["Mineurs", "Dokkal est réservé aux personnes de 18 ans et plus."],
    en: ["Minors", "Dokkal is for people aged 18 and over."],
  },
  {
    fr: ["Sur les livreurs", "Le nom, le numéro, la zone, les missions, les reçus d’achat, les gains et le numéro Orange Money qui sert à les payer."],
    en: ["About drivers", "Name, phone number, zone, missions, purchase receipts, earnings and the Orange Money number used to pay them."],
  },
];

export const DOCUMENTS = {
  conditions: { titre: { fr: "Conditions de vente", en: "Terms of sale" }, articles: conditions },
  confidentialite: {
    titre: { fr: "Confidentialité", en: "Privacy policy" },
    // L'essentiel en quatre lignes, montré avant le détail.
    bref: {
      fr: ["Nous ne vendons jamais vos données.", "Aucun traceur publicitaire dans l’application.", "Dokkal ne voit jamais votre numéro de carte.", "Vous pouvez tout télécharger ou supprimer, à tout moment."],
      en: ["We never sell your data.", "No advertising trackers in the app.", "Dokkal never sees your card number.", "You can download or delete everything, at any time."],
    },
    articles: confidentialite,
  },
};

// Adresse publique d'un document, pour les liens et les fiches des magasins d'applications.
export const lienLegal = (doc, lang = "fr") => `legal.html?doc=${doc}&lang=${lang === "en" ? "en" : "fr"}`;

// Texte d'un document en HTML : titres de section et paragraphes. Les textes sont fixes, sans donnée saisie.
// apresBref : action ajoutée sous l'encadré « En bref » (dans l'application, « Gérer mes données »).
export function texteLegal(doc, lang = "fr", apresBref = "") {
  const l = lang === "en" ? "en" : "fr";
  const d = DOCUMENTS[doc];
  if (!d) return "";
  const coche = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  const bref = d.bref ? `<div class="legalBref"><p class="legalBrefTitre">${l === "en" ? "In short" : "En bref"}</p><ul>${d.bref[l].map((x) => `<li>${coche}<span>${x}</span></li>`).join("")}</ul>${apresBref}</div>` : "";
  return `<div class="texteLegal"><p class="legalDate">${l === "en" ? "Updated " : "Mis à jour le "}${DATE_LEGALE[l]}</p>${bref}` +
    d.articles.map((a) => `<section><h2>${a[l][0]}</h2><p>${a[l][1]}</p></section>`).join("") + "</div>";
}
