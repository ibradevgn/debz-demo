import { esc, icon, normalize } from "./ui.js";
const avatar = '<span class="dokkalAvatar" aria-hidden="true"></span>';
const waLogo = '<svg class="waLogo" viewBox="0 0 32 32" aria-hidden="true"><path fill="#fff" d="M16 3.2A12.7 12.7 0 0 0 5.1 22.4L3.3 28.8l6.6-1.7A12.7 12.7 0 1 0 16 3.2Zm0 23.2a10.5 10.5 0 0 1-5.4-1.5l-.4-.2-3.9 1 1-3.8-.2-.4A10.5 10.5 0 1 1 16 26.4Zm5.8-7.9c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.6 8.6 0 0 1-4.3-3.7c-.3-.6.3-.5.9-1.7.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.6 3.6 0 0 0-1.1 2.7 6.3 6.3 0 0 0 1.3 3.3 14.4 14.4 0 0 0 5.5 4.9c2 .9 2.8 1 3.8.8a3.3 3.3 0 0 0 2.1-1.5 2.7 2.7 0 0 0 .2-1.5c-.1-.1-.3-.2-.6-.4Z"/></svg>';
const replyBubble = (text) =>
  `<div class="autoReply">${avatar}<p>${esc(text)}</p></div>`;
const chat =
  '<svg aria-hidden="true" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="M3 4q0-1 2-1h14q2 0 2 2v11q0 2-2 2h-9l-7 4zM8 9h8m-8 4h5"/></svg>';
export function whatsapp(t, number, compact = false) {
  const text = number
    ? t(
        "Bonjour Dokkal, j’ai besoin d’aide concernant ma commande ",
        "Hello Dokkal, I need help with my order ",
      ) +
      number +
      "."
    : "";
  const url =
    "https://wa.me/19295419405" +
    (text ? "?text=" + encodeURIComponent(text) : "");
  if (compact) return `<a class="accountRow" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${icon("phone")}<span>WhatsApp</span><small></small><span aria-hidden="true">↗</span></a>`;
  return (
    `<a class="wa" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${icon("phone")}${t("Parler à un conseiller sur WhatsApp", "Chat with our team on WhatsApp")} ↗</a>` +
    (number
      ? `<small class="waNote">${t("Seul le numéro de commande sera prérempli. Vous choisissez d’envoyer le message.", "Only your order number is included. You choose whether to send the message.")}</small>`
      : "")
  );
}
export function supportLinks(t, number) {
  return `<div class="supportLinks"><button type="button" class="wide soft" data-action="assistant">${chat} ${t("Poser une question", "Ask a question")}</button>${whatsapp(t, number)}</div>`;
}
export function topics(t, zones) {
  return [
    [
      /rembours|refund|annul|cancel|abim|missing|manquant|damag|reclamation|probleme|problem/,
      t("Réclamation ou remboursement", "Report a problem or request a refund"),
      t(
        "Ouvrez la commande puis son suivi. Vous pouvez signaler un problème, consulter les réponses et vérifier les remboursements. Aucun remboursement réel pendant les essais.",
        "Open order details to report a problem, read replies and check refunds. No real refunds are issued in this test.",
      ),
      "orders",
    ],
    [
      /code|preuve|proof|remise|handover|confirm|verif/,
      t("Vérifier la remise", "Verify delivery"),
      t(
        "Quand la commande est en route, ouvrez son suivi pour afficher le code. Transmettez-le à votre proche à l’arrivée du livreur. Ne le communiquez pas au support.",
        "When the order is out for delivery, open tracking to see the code. Share it with your recipient when the driver arrives. Never send it to support.",
      ),
      "orders",
    ],
    [
      /pay|pai|debit|carte|card/,
      t("Paiement", "Payment"),
      t(
        "Le paiement est simulé. Votre proche ne paie rien à la livraison. Ne partagez jamais vos coordonnées bancaires dans le chat.",
        "Payment is simulated. Your recipient pays nothing on delivery. Never share card details in chat.",
      ),
      "cart",
    ],
    [
      /passer|acheter|courses|how (do i|to) (place|order|buy)|place an order/,
      t("Passer une commande", "Place an order"),
      t(
        "Ajoutez les articles au panier, choisissez votre proche et vérifiez le devis et la date. Confirmez la réservation puis le paiement fictif.",
        "Add items to your cart, choose your recipient and review the quote and date. Confirm your reservation and simulated payment.",
      ),
      "products",
    ],
    [
      /suiv|commande|order|track|statut|status|colis|retard|late/,
      t("Suivre ma commande", "Track my order"),
      t(
        "Dans Commandes, ouvrez « Détails et suivi ». Actualisez la liste pour voir le dernier statut disponible.",
        "In Orders, open “Track order”. Refresh the list to see the latest available status.",
      ),
      "orders",
    ],
    [
      /quartier|zone|mamou|adresse|area|neighbo|district|livr|deliver|address/,
      t("Quartiers desservis", "Delivery areas"),
      (zones.length
        ? t("Quartiers ouverts à Mamou : ", "Open districts in Mamou: ") +
          zones.map((z) => z.district).join(", ") +
          ". "
        : t(
            "Aucun quartier ouvert actuellement. ",
            "No open districts right now. ",
          )) +
        t(
          "Pour un autre quartier, demandez une vérification sur WhatsApp.",
          "For another district, ask our team on WhatsApp.",
        ),
      null,
    ],
  ];
}
export function matchQuestion(text, items, zones) {
  const q = normalize(text);
  if (zones.some((z) => normalize(z.district) === q)) return items.length - 1;
  return items.findIndex(([re]) => re.test(q));
}
export function createSupport({ t, getZones, navigate }) {
  const bubble = document.createElement("button"),
    dialog = document.createElement("dialog");
  bubble.className = "chatBubble";
  bubble.hidden = true;
  bubble.innerHTML = waLogo;
  bubble.classList.add("waBubble");
  dialog.className = "chatSheet";
  dialog.setAttribute("aria-labelledby", "supportTitle");
  document.body.append(bubble, dialog);
  const main = document.querySelector("main");
  let number,
    drag,
    moved = false,
    side = "right",
    detached = false,
    vertical = 1;
  function position() {
    if (bubble.hidden) return;
    if (!detached) {
      const height = main.querySelector("nav").getBoundingClientRect().height;
      document.body.style.setProperty("--nav-height", height + "px");
      return;
    }
    const rect = main.getBoundingClientRect();
    const low =
      document.querySelector(".quick,nav")?.getBoundingClientRect().top ??
      innerHeight;
    const ceiling = Math.min(88, Math.max(0, low - 64));
    const bottom = Math.max(ceiling, Math.min(innerHeight, low) - 62);
    const x = side === "left" ? rect.left + 8 : rect.right - bubble.offsetWidth - 8;
    const y = ceiling + (bottom - ceiling) * vertical;
    bubble.style.left = x + "px";
    let top = y;
    if (!drag) {
      const avoid = Array.from(
        main.querySelectorAll(
          "button:not(.product),a,input,select,.product strong",
        ),
      )
        .map((el) => el.getBoundingClientRect())
        .filter(
          (r) =>
            r.width &&
            r.right > x - 4 &&
            r.left < x + bubble.offsetWidth + 4 &&
            r.bottom > ceiling &&
            r.top < bottom + 48,
        );
      const slots = [y, ...avoid.flatMap((r) => [r.top - 54, r.bottom + 6])];
      const choice = slots
        .filter(
          (v) =>
            v >= ceiling &&
            v <= bottom &&
            avoid.every((r) => v + 52 <= r.top || v >= r.bottom + 4),
        )
        .sort((a, b) => Math.abs(a - y) - Math.abs(b - y))[0];
      top = choice ?? y;
    }
    bubble.style.top = top + "px";
  }
  const navObserver = new ResizeObserver(position);
  let hinted = false;
  function update(page, order) {
    if (page === "shop" && !hinted && !main.querySelector(".quick")) {
      hinted = true;
      try {
        if (!localStorage.getItem("dokkal.helpSeen")) {
          bubble.dataset.hint = t("Besoin d’aide ?", "Need help?");
          localStorage.setItem("dokkal.helpSeen", "1");
          setTimeout(() => delete bubble.dataset.hint, 4500);
        }
      } catch { /* Stockage désactivé */ }
    } else if (page !== "shop" || main.querySelector(".quick")) {
      delete bubble.dataset.hint;
    }
    number = order;
    // Sur la page d'une commande, WhatsApp est déjà dans la carte d'aide : pas de bulle qui cache les boutons.
    // Plus de bulle flottante : l’aide est un bouton « Aide » (Accueil, Produits, Commandes) ou une carte (page d’une commande).
    bubble.hidden = true;
    bubble.setAttribute(
      "aria-label",
      t("Contacter Dokkal sur WhatsApp", "Contact Dokkal on WhatsApp"),
    );
    bubble.setAttribute("aria-haspopup", "dialog");
    main.classList.toggle("chatDock", !bubble.hidden && !detached);
    navObserver.disconnect();
    if (!bubble.hidden && !detached) navObserver.observe(main.querySelector("nav"));
    position();
  }
  window.addEventListener("resize", position);
  let scrollTimer;
  window.addEventListener(
    "scroll",
    () => {
      clearTimeout(scrollTimer);
      bubble.classList.add("reduit");
      scrollTimer = setTimeout(() => { position(); bubble.classList.remove("reduit"); }, 600);
    },
    { passive: true },
  );
  bubble.onpointerdown = (ev) => {
    delete bubble.dataset.hint;
    if (!ev.isPrimary || ev.button !== 0) return;
    ev.preventDefault();
    moved = false;
    drag = { x: ev.clientX, y: ev.clientY };
    bubble.setPointerCapture(ev.pointerId);
  };
  bubble.onpointermove = (ev) => {
    if (!drag || !ev.isPrimary) return;
    if (!moved && Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) < 6)
      return;
    moved = true;
    detached = true;
    navObserver.disconnect();
    main.classList.remove("chatDock");
    const rect = main.getBoundingClientRect();
    side = ev.clientX < rect.left + rect.width / 2 ? "left" : "right";
    const low = document
      .querySelector(".quick,nav")
      .getBoundingClientRect().top;
    vertical = Math.max(
      0,
      Math.min(1, (ev.clientY - 112) / Math.max(1, low - 150)),
    );
    position();
  };
  bubble.onlostpointercapture = () => {
    drag = null;
    if (moved) position();
  };
  bubble.onclick = (ev) => {
    if (!moved || !ev.detail) contact();
  };
  // Menu WhatsApp : appel gratuit ou message, depuis n'importe quel pays.
  function contact() {
    const base = "https://wa.me/19295419405";
    const text = number
      ? t("Bonjour Dokkal, j’ai besoin d’aide concernant ma commande ", "Hello Dokkal, I need help with my order ") + number + "."
      : t("Bonjour Dokkal, j’ai une question.", "Hello Dokkal, I have a question.");
    // Heures d'ouverture provisoires, heure de Mamou (GMT, sans changement d'heure).
    const heure = new Date().getUTCHours(), ouvert = heure >= 8 && heure < 22;
    const fleche = '<span class="waFleche" aria-hidden="true">›</span>';
    // Les horaires de Mamou (GMT) traduits dans l'heure du téléphone du client.
    const h = (utc) => { const d = new Date(); d.setUTCHours(utc, 0, 0, 0); const x = d.getHours(), m = d.getMinutes(); return t(`${x}\u00a0h${m ? "\u00a0" + String(m).padStart(2, "0") : ""}`, d.toLocaleTimeString("en-US", { hour: "numeric", minute: m ? "2-digit" : undefined })); };
    const chezVous = new Date().getTimezoneOffset() !== 0 ? `<small>${t(`Soit ${h(8)} – ${h(22)} chez vous`, `That’s ${h(8)} – ${h(22)} your time`)}</small>` : "";
    const faq = [
      [t("Combien coûte la livraison ?", "How much is delivery?"), t("Rien : la livraison à la porte est offerte à Mamou.", "Nothing: door delivery is free in Mamou.")],
      [t("Quand ma commande arrive-t-elle ?", "When will my order arrive?"), t("Vous choisissez le jour avant de payer. Chaque étape s’affiche dans Commandes, avec une photo à la livraison.", "You pick the day before paying. Each step shows in Orders, with a photo at delivery.")],
      [t("Comment payer ?", "How do I pay?"), t("Par carte en dollars ou en euros depuis l’étranger, ou par Orange Money en francs guinéens depuis la Guinée.", "By card in dollars or euros from abroad, or with Orange Money in Guinean francs from Guinea.")],
    ];
    dialog.classList.add("contact");
    dialog.innerHTML = `<span class="poignee" aria-hidden="true"></span><header><img alt="" src="icon.svg"><div><h2 id="supportTitle" tabindex="-1" autofocus>${t("Parler à Dokkal", "Talk to Dokkal")}</h2><small class="statut ${ouvert ? "ouvert" : ""}">${ouvert ? t("En ligne maintenant", "Online now") : t("Hors ligne · répond dès 8 h, heure de Mamou", "Offline · replies from 8 am, Mamou time")}</small></div><button class="fermer" aria-label="${t("Fermer", "Close")}" data-close>${icon("close")}</button></header>
 <div class="waChoix">
  <p class="waEquipe">${t("Une vraie personne vous répond, depuis Mamou.", "A real person answers you, from Mamou.")}</p>
  <a class="waAction" href="${esc(base)}" target="_blank" rel="noopener noreferrer">${icon("phone")}<span><b>${t("Appeler", "Call")}</b><small>${t("Gratuit, depuis n’importe quel pays. WhatsApp s’ouvre : touchez ensuite l’icône téléphone en haut.", "Free, from any country. WhatsApp opens: then tap the phone icon at the top.")}</small></span>${fleche}</a>
  <a class="waAction" href="${esc(base + "?text=" + encodeURIComponent(text))}" target="_blank" rel="noopener noreferrer">${chat}<span><b>${t("Écrire", "Message")}</b><small>${t("Votre message est déjà préparé, il suffit de l’envoyer.", "Your message is ready, just send it.")}</small></span>${fleche}</a>
  <ul class="waInfos">
   <li>${icon("clock")}<span><strong>${t("Répond en moins de 15 min", "Replies within 15 min")}</strong><small>${t("Tous les jours · 8\u00a0h – 22\u00a0h à Mamou", "Every day · 8 am – 10 pm in Mamou")}</small>${chezVous}</span></li>
   <li>${icon("globe")}<span>${t("Pular · Malinké · Soussou · Français", "Pular · Malinke · Susu · French")}</span></li>
  </ul>
  <div class="waFaq"><h3>${t("Questions fréquentes", "Common questions")}</h3>${faq.map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join("")}
  <button class="link" data-faq>${t("Toutes les questions", "All questions")} ›</button></div>
 </div>`;
    dialog.onclick = (ev) => {
      const el = ev.target.closest("button,a");
      if (!el) return;
      if (el.hasAttribute("data-close")) dialog.close();
      else if (el.hasAttribute("data-faq")) { dialog.close(); setTimeout(open, 60); }
      else if (el.tagName === "A") dialog.close();
    };
    dialog.showModal();
  }
  dialog.onclose = () => {
    dialog.replaceChildren();
  };
  function open() {
    dialog.classList.remove("contact");
    const zones = getZones(),
      list = topics(t, zones);
    const prompt = t("Posez une question", "Ask a question");
    dialog.innerHTML = `<header><img alt="" src="icon.svg"><div><h2 id="supportTitle">Assistant Dokkal</h2><small>${t("Réponses automatiques", "Automated answers")}</small></div><button aria-label="${t("Fermer", "Close")}" data-close>×</button></header>
 <div class="chatBody">${replyBubble(t("Bonjour ! Comment pouvons-nous vous aider ?", "Hello! How can we help?"))}
 <div class="chatTopics">${list.map(([, title], i) => `<button data-topic="${i}">${title}</button>`).join("")}</div>
 <button class="link" data-go="help">${t("Centre d’aide", "Help centre")} ›</button><div aria-live="polite" class="chatAnswer"></div></div>
 <footer><form><input required name="question" maxlength="180" autocomplete="off" autocapitalize="sentences" enterkeyhint="send" aria-label="${prompt}" placeholder="${prompt}"><button aria-label="${t("Envoyer", "Send")}">${icon("arrow")}</button></form>${whatsapp(t, number)}</footer>`;
    const answer = dialog.querySelector(".chatAnswer");
    function reply(i, question) {
      const [, title, body, target] = list[i] || [
        null,
        "",
        t(
          "Je ne reconnais pas cette question. Essayez un thème ou contactez Dokkal sur WhatsApp.",
          "I could not match that question. Choose a topic or contact Dokkal on WhatsApp.",
        ),
      ];
      const action = {
        orders: t("Mes commandes", "My orders"),
        cart: t("Mon panier", "My cart"),
        products: t("Voir les produits", "View products"),
      };
      answer.innerHTML = `<p>${esc(question || title)}</p>${replyBubble(body)}${target ? `<button class="link" data-go="${target}">${action[target]} →</button>` : ""}`;
      const panel = dialog.querySelector(".chatBody");
      panel.scrollTop = panel.scrollHeight;
    }
    dialog.onclick = (ev) => {
      const el = ev.target.closest("button");
      if (!el) return;
      if (el.hasAttribute("data-close")) dialog.close();
      if (el.dataset.topic !== undefined) reply(Number(el.dataset.topic));
      if (el.dataset.go) {
        dialog.close();
        navigate(el.dataset.go);
      }
    };
    dialog.querySelector("form").onsubmit = (ev) => {
      ev.preventDefault();
      const input = ev.target.elements.question,
        q = input.value.trim();
      if (!q) return;
      reply(matchQuestion(q, list, zones), q);
      input.value = "";
      input.blur();
    };
    dialog.showModal();
  }
  return { update, open, position, contact };
}
