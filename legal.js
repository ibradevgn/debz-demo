// Pages légales de Dokkal, en français et en anglais : conditions de vente, remboursement, confidentialité, contact.
// Une seule source : l'application (Compte) et la page publique legal.html, demandée par Google Play et l'App Store.
// Brouillon validé par le fondateur le 26/12/2026 (../PAGES_LEGALES.md). À faire relire par un juriste avant l'ouverture large.
// Le remboursement suit les règles de remboursement.js et de REMBOURSEMENTS.md : les changer ensemble.

export const VERSION_LEGALE = "2026-12-26"; // version des conditions, envoyée au serveur avec l’accord du client
export const DATE_LEGALE = { fr: "26 décembre 2026", en: "December 26, 2026" };
const WHATSAPP = "+1 929 541 9405";
const AIDE = "aide@dokkalapp.com";
const CONTACT = "contact@dokkalapp.com";
const VENDEUR = "Ibrahima II Bah"; // nom légal, identique à Stripe et à la lettre CP 575 de l’IRS
const ADRESSE = "369 E 169th St #1021, Bronx, NY 10456";
const insecable = (x) => x.replaceAll(" ", "\u00a0");
const lienWhatsApp = `<a href="https://wa.me/19295419405" target="_blank" rel="noopener noreferrer">WhatsApp ${insecable(WHATSAPP)}</a>`;
const lienMail = (a = AIDE) => `<a href="mailto:${a}">${a}</a>`;
const whatsAppSupprimer = (texte, lien) => `<a href="https://wa.me/19295419405?text=${encodeURIComponent(texte)}" target="_blank" rel="noopener noreferrer">${lien}</a>`;
// Listes dans un article : puces simples, ou lignes avec un titre en gras et une explication.
const puces = (items) => `<ul class="legalPuces">${items.map((x) => `<li>${x}</li>`).join("")}</ul>`;
const numeros = (items) => `<ol class="legalPuces">${items.map((x) => `<li>${x}</li>`).join("")}</ol>`;
const lignes = (items) => `<ul class="legalLignes">${items.map(([a, b]) => `<li><strong>${a}</strong><span>${b}</span></li>`).join("")}</ul>`;

const conditions = [
  {
    fr: ["Qui nous sommes", `Dokkal est le nom commercial d’${VENDEUR}, entrepreneur individuel aux États-Unis. Adresse : ${insecable(ADRESSE)}, États-Unis. Dokkal achète des produits alimentaires à Mamou, en Guinée, et les livre à la personne que vous choisissez. Pour nous joindre : ${lienMail()} ou ${lienWhatsApp}, de 8 h à 22 h, heure de Guinée.`],
    en: ["Who we are", `Dokkal is the trade name of ${VENDEUR}, a sole proprietor in the United States. Address: ${insecable(ADRESSE)}, USA. Dokkal buys groceries in Mamou, Guinea, and delivers them to the person you choose. Contact: ${lienMail()} or ${lienWhatsApp}, 8 am to 10 pm Guinea time.`],
  },
  {
    fr: ["Ce que vous achetez", "Des produits et leur livraison à la porte, à Mamou. Dokkal n’envoie pas d’argent et ne remet jamais d’espèces à votre proche."],
    en: ["What you buy", "Products and their delivery to the door, in Mamou. Dokkal does not send money and never hands cash to your recipient."],
  },
  {
    fr: ["Votre compte", "Il faut avoir 18 ans. Vous vous connectez avec un code reçu par e-mail : gardez-le pour vous. Donnez des informations exactes. Vous pouvez supprimer votre compte à tout moment dans Compte."],
    en: ["Your account", "You must be 18 or older. You sign in with a code sent by email: keep it to yourself. Give accurate details. You can delete your account at any time in Account."],
  },
  {
    fr: ["Votre proche", "Vous nous donnez le nom, le téléphone et l’adresse de votre proche. Faites-le avec son accord, et prévenez-le qu’il recevra une livraison Dokkal."],
    en: ["Your recipient", "You give us your recipient’s name, phone and address. Do so with their consent, and let them know a Dokkal delivery is coming."],
  },
  {
    fr: ["Prix et paiement", puces([
      "Le prix affiché est le prix final, livraison comprise, dans la devise de votre pays. La livraison est aujourd’hui offerte.",
      "Le prix est fixé quand vous validez la commande.",
      "Vous payez par carte bancaire. Le numéro est saisi chez notre prestataire de paiement, Stripe : Dokkal ne le voit jamais.",
      "Sur votre relevé bancaire, le paiement apparaît sous le nom DOKKAL MAMOU. Vous recevez un reçu par e-mail.",
      "Une commande non payée reste réservée 24 h, puis elle est annulée.",
      "Le paiement Orange Money, pour les clients en Guinée, viendra plus tard. Ces conditions seront alors mises à jour.",
    ])],
    en: ["Prices and payment", puces([
      "The price shown is final, delivery included, in your country’s currency. Delivery is currently free.",
      "The price is set when you confirm the order.",
      "You pay by card. The number is entered with our payment provider, Stripe: Dokkal never sees it.",
      "On your bank statement, the payment shows as DOKKAL MAMOU. You get a receipt by email.",
      "An unpaid order is held for 24 hours, then cancelled.",
      "Orange Money payment, for customers in Guinea, will come later. These terms will be updated then.",
    ])],
  },
  {
    fr: ["Livraison", "Vous choisissez le jour avant de payer. Le livreur remet les courses contre le code à 6 chiffres que vous donnez à votre proche. Il ne voit jamais ce code. Il photographie les courses, jamais votre proche. Votre proche ne paie rien."],
    en: ["Delivery", "You pick the day before paying. The driver hands over the groceries in exchange for the 6-digit code you give your recipient. The driver never sees this code, and photographs the groceries, never your recipient. Your recipient pays nothing."],
  },
  {
    fr: ["Produit manquant au marché", "Nous ne remplaçons jamais un produit sans votre accord. Vous choisissez un autre produit ou le remboursement de cet article. Sans réponse de votre part avant la fin des achats, l’article vous est remboursé."],
    en: ["Product out of stock", "We never replace a product without your consent. You choose another product or a refund for that item. If you have not replied by the end of shopping, the item is refunded."],
  },
  {
    fr: ["Annulation, retard et livraison impossible", puces([
      "Vous pouvez annuler gratuitement tant que le livreur n’a pas commencé les achats : ouvrez la commande et touchez « Demander l’annulation ».",
      "En cas de retard, vous choisissez d’attendre ou d’annuler. Si vous annulez, vous êtes remboursé en entier.",
      "Si votre proche ne peut pas être joint, Dokkal vous contacte pour fixer un autre jour. Si la livraison n’a finalement pas lieu, vous êtes remboursé en entier.",
    ])],
    en: ["Cancellation, delays and failed delivery", puces([
      "You can cancel free of charge until the driver starts shopping: open the order and tap “Request cancellation”.",
      "If delivery is late, you choose to wait or cancel. If you cancel, you get a full refund.",
      "If your recipient cannot be reached, Dokkal contacts you to set another day. If the delivery still does not happen, you get a full refund.",
    ])],
  },
  {
    fr: ["Article manquant ou abîmé", "Signalez-le dans les 48 h après la livraison : ouvrez la commande et touchez « Signaler ». Nous répondons sous 24 h, avec un remboursement ou une nouvelle livraison. Le détail est dans l’onglet Remboursement."],
    en: ["Missing or damaged item", "Report it within 48 hours of delivery: open the order and tap “Report”. We reply within 24 hours with a refund or a new delivery. Details are in the Refunds tab."],
  },
  {
    fr: ["Droit de rétractation", `Si vous vivez dans l’Union européenne, vous avez 14 jours après la livraison pour changer d’avis, sauf pour les produits frais qui s’abîment vite. Écrivez-nous à ${lienMail()} ou sur WhatsApp. Nous remboursons sous 14 jours. Les frais pour reprendre les produits restent à votre charge.`],
    en: ["Right of withdrawal", `If you live in the European Union, you have 14 days after delivery to change your mind, except for fresh products that spoil quickly. Write to ${lienMail()} or message us on WhatsApp. We refund within 14 days. The cost of collecting the products is yours.`],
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
    fr: ["Usage interdit", "Pas de fraude, pas de carte qui n’est pas la vôtre, pas de fausse commande. Sinon, Dokkal peut suspendre le compte et annuler les commandes en cours."],
    en: ["Misuse", "No fraud, no card that is not yours and no fake orders. Otherwise, Dokkal may suspend the account and cancel open orders."],
  },
  {
    fr: ["Notre responsabilité", "Dokkal répond de votre commande jusqu’à la remise. Nous ne sommes pas responsables d’un retard causé par une coordonnée inexacte ou par un événement que nous ne pouvons pas maîtriser (route coupée, troubles). Dans ce cas, vous choisissez un nouveau jour ou le remboursement."],
    en: ["Our responsibility", "Dokkal is responsible for your order until handover. We are not liable for delays caused by inaccurate details or by events beyond our control (closed roads, unrest). In that case, you choose a new day or a refund."],
  },
  {
    fr: ["Changements et litiges", puces([
      "Si ces conditions changent, nous vous prévenons dans l’application. La version acceptée lors de votre commande s’applique à cette commande.",
      "En cas de désaccord, écrivez-nous d’abord : nous cherchons une solution avec vous.",
      "Avant de contester un paiement auprès de votre banque, contactez-nous : un remboursement par Dokkal est plus rapide.",
      "Ces conditions suivent la loi de l’État de New York. Vous gardez la protection que vous donnent les lois de votre pays.",
    ])],
    en: ["Changes and disputes", puces([
      "If these terms change, we tell you in the app. The version you accepted when ordering applies to that order.",
      "If there is a disagreement, contact us first and we will look for a solution together.",
      "Before disputing a payment with your bank, contact us: a refund from Dokkal is faster.",
      "These terms are governed by the law of the State of New York. You keep the protection your own country’s laws give you.",
    ])],
  },
];

const remboursement = [
  {
    fr: ["Quand êtes-vous remboursé ?", lignes([
      ["Vous annulez avant le début des achats", "Toute la commande, sans rien demander."],
      ["La livraison n’a pas lieu, même au nouveau jour convenu", "Toute la commande, sans rien demander."],
      ["Vous annulez à cause d’un retard", "Toute la commande, sans rien demander."],
      ["Un produit manque au marché", "Cet article, sans rien demander, sauf si vous acceptez un autre produit."],
      ["Un article manque ou est abîmé à la remise", "Cet article, ou une nouvelle livraison. Signalez-le sous 48 h ; l’équipe examine."],
      ["Vous changez d’avis (Union européenne, sauf produits frais)", "Les articles concernés. Écrivez-nous sous 14 jours."],
    ])],
    en: ["When do you get a refund?", lignes([
      ["You cancel before shopping starts", "The whole order, without asking."],
      ["Delivery does not happen, even on the new agreed day", "The whole order, without asking."],
      ["You cancel because of a delay", "The whole order, without asking."],
      ["A product is out of stock at the market", "That item, without asking, unless you accept another product."],
      ["An item is missing or damaged at handover", "That item, or a new delivery. Report it within 48 hours; the team reviews it."],
      ["You change your mind (European Union, except fresh products)", "The items concerned. Write to us within 14 days."],
    ])],
  },
  {
    fr: ["Comment demander", numeros([
      "Ouvrez la commande et touchez « Signaler ».",
      "Cochez les articles et la quantité.",
      "Dites ce qui s’est passé : manquant, abîmé, pas le bon produit ou autre.",
      "Ajoutez une photo si vous pouvez. Votre proche peut vous l’envoyer par WhatsApp.",
      "Choisissez le remboursement ou une nouvelle livraison.",
    ]) + "<p>L’application calcule le montant pour vous. Vous n’avez rien à saisir.</p>"],
    en: ["How to ask", numeros([
      "Open the order and tap “Report”.",
      "Tick the items and the quantity.",
      "Say what happened: missing, damaged, wrong product or other.",
      "Add a photo if you can. Your recipient can send it to you on WhatsApp.",
      "Choose a refund or a new delivery.",
    ]) + "<p>The app works out the amount for you. You have nothing to type.</p>"],
  },
  {
    fr: ["Le montant", puces([
      "Vous êtes remboursé du prix que vous avez réellement payé pour l’article.",
      "Si votre commande avait une réduction, elle est répartie sur chaque article. Le lien « Comment c’est calculé ? » montre le détail.",
      "Le prix d’un pack est réparti entre ses produits : vous pouvez ne signaler qu’un produit du pack.",
      "Vous n’êtes jamais remboursé plus que ce que vous avez payé.",
    ])],
    en: ["The amount", puces([
      "You get back the price you actually paid for the item.",
      "If your order had a discount, it is spread over each item. The “How is this calculated?” link shows the detail.",
      "A pack’s price is spread over its products, so you can report just one product from a pack.",
      "You are never refunded more than you paid.",
    ])],
  },
  {
    fr: ["Délais", puces([
      "Nous répondons sous 24 h. L’heure limite est affichée dans la commande.",
      "Le remboursement revient sur la carte utilisée, dans la même devise, au centime près. Dokkal paie les frais.",
      "Une fois le remboursement envoyé, l’argent apparaît en général sous 5 à 10 jours ouvrés, selon votre banque.",
      "Vous recevez une notification et un e-mail à chaque étape.",
    ])],
    en: ["Timing", puces([
      "We reply within 24 hours. The deadline is shown in the order.",
      "The refund goes back to the card you used, in the same currency, to the cent. Dokkal pays the fees.",
      "Once the refund is sent, the money usually appears within 5 to 10 business days, depending on your bank.",
      "You get a notification and an email at each step.",
    ])],
  },
  {
    fr: ["Si votre demande est refusée", "Le motif est toujours écrit dans la commande. Vous pouvez contester une fois, dans les 7 jours, avec le bouton « Contester ». Une autre personne réexamine alors la demande."],
    en: ["If your request is declined", "The reason is always written in the order. You can dispute it once, within 7 days, with the “Dispute” button. Someone else then reviews the request."],
  },
  {
    fr: ["Ce que nous ne faisons pas", puces([
      "Pas de remboursement en espèces.",
      "Pas de crédit Dokkal à la place de votre argent.",
      "Pas de remplacement sans votre accord.",
    ])],
    en: ["What we do not do", puces([
      "No cash refunds.",
      "No Dokkal credit instead of your money.",
      "No replacement without your consent.",
    ])],
  },
  {
    fr: ["Vos preuves", "Les photos et les messages que vous envoyez ne sont vus que par vous et l’équipe Dokkal, jamais par le livreur. Ils sont effacés 90 jours après la fin du dossier."],
    en: ["Your evidence", "Photos and messages you send are seen only by you and the Dokkal team, never by the driver. They are deleted 90 days after the request is closed."],
  },
];

const confidentialite = [
  {
    fr: ["Qui est responsable", `${VENDEUR}, sous le nom commercial Dokkal, ${insecable(ADRESSE)}, États-Unis. Pour toute question sur vos données : ${lienMail()} ou ${lienWhatsApp}.`],
    en: ["Who is responsible", `${VENDEUR}, trading as Dokkal, ${insecable(ADRESSE)}, USA. For any question about your data: ${lienMail()} or ${lienWhatsApp}.`],
  },
  {
    fr: ["Ce que nous recueillons sur vous", "Votre nom, votre e-mail, votre pays, votre numéro WhatsApp si vous l’ajoutez, vos commandes, l’état de vos paiements et vos messages à l’assistance. Jamais votre numéro de carte."],
    en: ["What we collect about you", "Your name, email, country, WhatsApp number if you add it, your orders, payment status and messages to support. Never your card number."],
  },
  {
    fr: ["Sur votre proche", "Son nom, son téléphone, son quartier et un repère. Si vous les ajoutez : un lien de localisation, un second contact et un message. À la remise : la photo des courses, l’heure et, s’il l’accepte, son message vocal. Votre proche peut nous demander de voir ou d’effacer ses données, par WhatsApp."],
    en: ["About your recipient", "Their name, phone, neighbourhood and a landmark. If you add them: a location link, a second contact and a message. At handover: the photo of the groceries, the time and, if they agree, their voice message. Your recipient can ask us on WhatsApp to see or erase their data."],
  },
  {
    fr: ["Pourquoi, et sur quelle base", lignes([
      ["Le contrat avec vous", "Acheter et livrer vos courses, encaisser et rembourser, vous tenir informé."],
      ["Une obligation légale", "Tenir nos comptes et garder les reçus."],
      ["Notre intérêt légitime", "Empêcher la fraude, répondre à vos questions, améliorer le service."],
      ["L’accord de votre proche", "Enregistrer son message vocal. Il peut retirer son accord."],
    ]) + "<p>Sans votre nom, votre e-mail et l’adresse de livraison, nous ne pouvons pas livrer. Aucune décision n’est prise sur vous par une machine seule.</p>"],
    en: ["Why, and on what basis", lignes([
      ["Our contract with you", "Buying and delivering your groceries, taking and refunding payments, keeping you informed."],
      ["A legal obligation", "Keeping our accounts and receipts."],
      ["Our legitimate interest", "Preventing fraud, answering your questions, improving the service."],
      ["Your recipient’s consent", "Recording their voice message. They can withdraw it."],
    ]) + "<p>Without your name, email and the delivery address, we cannot deliver. No decision about you is made by a machine alone.</p>"],
  },
  {
    fr: ["Qui les voit", "<p>Vous et l’équipe Dokkal. Le livreur voit seulement ce qu’il faut pour livrer, pendant la mission ; ensuite, les coordonnées sont masquées. Les reçus et les photos sont privés. Nos prestataires traitent vos données seulement pour nous :</p>" + lignes([
      ["Stripe", "Paiement par carte et remboursements · États-Unis et Union européenne"],
      ["Supabase", "Base de données · Francfort, Allemagne"],
      ["Render", "Serveur de l’application · Francfort, Allemagne"],
      ["Resend", "Envoi des e-mails (codes de connexion, reçus) · Irlande"],
      ["WhatsApp (Meta)", "Seulement si vous nous écrivez sur WhatsApp"],
    ]) + "<p>Nous ne vendons jamais vos données. L’application n’a pas de traceur publicitaire.</p>"],
    en: ["Who sees it", "<p>You and the Dokkal team. The driver only sees what is needed to deliver, during the mission; after that the details are hidden. Receipts and photos are private. Our providers process your data only on our behalf:</p>" + lignes([
      ["Stripe", "Card payments and refunds · United States and European Union"],
      ["Supabase", "Database · Frankfurt, Germany"],
      ["Render", "App server · Frankfurt, Germany"],
      ["Resend", "Sending emails (sign-in codes, receipts) · Ireland"],
      ["WhatsApp (Meta)", "Only if you message us on WhatsApp"],
    ]) + "<p>We never sell your data. The app has no advertising trackers.</p>"],
  },
  {
    fr: ["Hors de votre pays", "Vos données sont gardées dans l’Union européenne (Allemagne et Irlande). Elles sont aussi traitées aux États-Unis, où Dokkal est établi, et en Guinée, pour la livraison. Pour les transferts depuis l’Union européenne, nous utilisons les garanties prévues par le RGPD, comme les clauses types de la Commission européenne."],
    en: ["Outside your country", "Your data is stored in the European Union (Germany and Ireland). It is also processed in the United States, where Dokkal is based, and in Guinea, for delivery. For transfers from the European Union, we use the safeguards provided by the GDPR, such as the European Commission’s standard contractual clauses."],
  },
  {
    fr: ["Combien de temps", puces([
      "Votre compte reste tant que vous l’utilisez.",
      "Les commandes et les reçus sont gardés le temps exigé par la loi pour la comptabilité.",
      "Les photos de remise et les messages vocaux sont effacés après 90 jours.",
      "Les preuves d’une demande de remboursement sont effacées 90 jours après la fin du dossier.",
      "Les codes de connexion expirent après quelques minutes.",
    ])],
    en: ["How long", puces([
      "Your account stays while you use it.",
      "Orders and receipts are kept as long as accounting law requires.",
      "Handover photos and voice messages are deleted after 90 days.",
      "Evidence for a refund request is deleted 90 days after the request is closed.",
      "Sign-in codes expire after a few minutes.",
    ])],
  },
  {
    fr: ["Vos droits", `Vous pouvez consulter, corriger, télécharger ou supprimer vos données : Compte, puis Confidentialité et conditions, puis Gérer mes données. Vous pouvez aussi vous opposer à un usage, demander de le limiter ou retirer votre accord : écrivez à ${lienMail()}. Nous répondons sous 30 jours. Vous pouvez aussi saisir l’autorité de protection des données de votre pays, par exemple la CNIL en France.`],
    en: ["Your rights", `You can view, correct, download or delete your data: Account, then Privacy and terms, then Manage my data. You can also object to a use, ask us to restrict it or withdraw your consent: write to ${lienMail()}. We reply within 30 days. You can also contact your country’s data protection authority.`],
  },
  {
    fr: ["Supprimer votre compte", `Dans l’application : Compte, puis Supprimer mon compte. Sans l’application : ${whatsAppSupprimer("Bonjour Dokkal, je souhaite supprimer mon compte.", "écrivez-nous sur WhatsApp")} ou à ${lienMail()}, depuis le numéro ou l’e-mail de votre compte. Nous effaçons votre profil, vos proches et vos favoris sous 30 jours. Les commandes et les reçus restent le temps exigé par la loi, sans votre nom.`],
    en: ["Delete your account", `In the app: Account, then Delete my account. Without the app: ${whatsAppSupprimer("Hello Dokkal, I would like to delete my account.", "message us on WhatsApp")} or write to ${lienMail()}, from your account’s phone number or email. We erase your profile, recipients and favourites within 30 days. Orders and receipts are kept as long as the law requires, without your name.`],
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
    fr: ["Mineurs", "Dokkal est réservé aux personnes de 18 ans et plus."],
    en: ["Minors", "Dokkal is for people aged 18 and over."],
  },
  {
    fr: ["Sur les livreurs", "Le nom, le numéro, la zone, les missions, les reçus d’achat, les gains et le numéro Orange Money qui sert à les payer."],
    en: ["About drivers", "Name, phone number, zone, missions, purchase receipts, earnings and the Orange Money number used to pay them."],
  },
];

const contact = [
  {
    fr: ["Une question, un souci avec une commande ?", lignes([
      ["WhatsApp, le plus rapide", `${lienWhatsApp}, de 8 h à 22 h, heure de Guinée.`],
      ["E-mail", `${lienMail()}. Réponse sous 24 h.`],
    ])],
    en: ["A question, a problem with an order?", lignes([
      ["WhatsApp, the fastest", `${lienWhatsApp}, 8 am to 10 pm Guinea time.`],
      ["Email", `${lienMail()}. Reply within 24 hours.`],
    ])],
  },
  {
    fr: ["Un problème avec une commande livrée ?", "Ouvrez la commande et touchez « Signaler ». C’est plus rapide qu’un message, et le montant est calculé pour vous."],
    en: ["A problem with a delivered order?", "Open the order and tap “Report”. It is faster than a message, and the amount is worked out for you."],
  },
  {
    fr: ["Vos données personnelles", `Écrivez à ${lienMail()}, avec « Données » dans l’objet.`],
    en: ["Your personal data", `Write to ${lienMail()}, with “Data” in the subject line.`],
  },
  {
    fr: ["Presse et partenaires", `Écrivez à ${lienMail(CONTACT)}.`],
    en: ["Press and partners", `Write to ${lienMail(CONTACT)}.`],
  },
  {
    fr: ["Attention aux arnaques", "Dokkal ne vous demande jamais votre code de connexion, ni le code de remise, ni votre numéro de carte, par message ou au téléphone."],
    en: ["Beware of scams", "Dokkal never asks for your sign-in code, the handover code or your card number, by message or on the phone."],
  },
  {
    fr: ["Adresse", `Dokkal, entreprise d’${VENDEUR}<br>${insecable(ADRESSE)}, États-Unis`],
    en: ["Address", `Dokkal, a business of ${VENDEUR}<br>${insecable(ADRESSE)}, USA`],
  },
];

// Ordre des onglets : celui du parcours d'achat, puis les données, puis le contact.
// onglet : nom court pour la grille d'onglets (2 × 2, qui tient à 320 px).
export const DOCUMENTS = {
  conditions: { titre: { fr: "Conditions de vente", en: "Terms of sale" }, onglet: { fr: "Conditions", en: "Terms" }, articles: conditions },
  remboursement: {
    titre: { fr: "Remboursement", en: "Refunds" }, onglet: { fr: "Remboursement", en: "Refunds" },
    bref: {
      fr: ["Annulation avant les achats : remboursement complet.", "Livraison impossible ou retard que vous refusez : remboursement complet.", "Article manquant ou abîmé : signalez-le sous 48 h.", "Réponse sous 24 h. Dokkal paie les frais de remboursement."],
      en: ["Cancel before shopping starts: full refund.", "Failed delivery, or a delay you do not accept: full refund.", "Missing or damaged item: report it within 48 hours.", "Reply within 24 hours. Dokkal pays the refund fees."],
    },
    articles: remboursement,
  },
  confidentialite: {
    titre: { fr: "Confidentialité", en: "Privacy policy" }, onglet: { fr: "Confidentialité", en: "Privacy" },
    // L'essentiel en quatre lignes, montré avant le détail.
    bref: {
      fr: ["Nous ne vendons jamais vos données.", "Aucun traceur publicitaire dans l’application.", "Dokkal ne voit jamais votre numéro de carte.", "Vous pouvez tout télécharger ou supprimer, à tout moment."],
      en: ["We never sell your data.", "No advertising trackers in the app.", "Dokkal never sees your card number.", "You can download or delete everything, at any time."],
    },
    articles: confidentialite,
  },
  contact: { titre: { fr: "Contact", en: "Contact" }, onglet: { fr: "Contact", en: "Contact" }, articles: contact },
};

// Adresse publique d'un document, pour les liens et les fiches des magasins d'applications.
export const lienLegal = (doc, lang = "fr") => `legal.html?doc=${doc}&lang=${lang === "en" ? "en" : "fr"}`;

// Texte d'un document en HTML : titres de section et paragraphes. Les textes sont fixes, sans donnée saisie.
// Un article qui commence par une liste ou un paragraphe garde sa forme ; sinon il devient un paragraphe.
// apresBref : action ajoutée sous l'encadré « En bref » (dans l'application, « Gérer mes données »).
const corps = (x) => /^<(ul|ol|p)\b/.test(x) ? x : `<p>${x}</p>`;
export function texteLegal(doc, lang = "fr", apresBref = "") {
  const l = lang === "en" ? "en" : "fr";
  const d = DOCUMENTS[doc];
  if (!d) return "";
  const coche = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  const bref = d.bref ? `<div class="legalBref"><p class="legalBrefTitre">${l === "en" ? "In short" : "En bref"}</p><ul>${d.bref[l].map((x) => `<li>${coche}<span>${x}</span></li>`).join("")}</ul>${apresBref}</div>` : "";
  return `<div class="texteLegal"><p class="legalDate">${l === "en" ? "Updated " : "Mis à jour le "}${DATE_LEGALE[l]}</p>${bref}` +
    d.articles.map((a) => `<section><h2>${a[l][0]}</h2>${corps(a[l][1])}</section>`).join("") + "</div>";
}
