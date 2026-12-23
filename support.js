import { esc, icon, normalize } from "./ui.js";
const avatar = '<span class="debzAvatar" aria-hidden="true"></span>';
const waLogo = '<svg class="waLogo" viewBox="0 0 32 32" aria-hidden="true"><path fill="#fff" d="M16 3.2A12.7 12.7 0 0 0 5.1 22.4L3.3 28.8l6.6-1.7A12.7 12.7 0 1 0 16 3.2Zm0 23.2a10.5 10.5 0 0 1-5.4-1.5l-.4-.2-3.9 1 1-3.8-.2-.4A10.5 10.5 0 1 1 16 26.4Zm5.8-7.9c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.6 8.6 0 0 1-4.3-3.7c-.3-.6.3-.5.9-1.7.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.6 3.6 0 0 0-1.1 2.7 6.3 6.3 0 0 0 1.3 3.3 14.4 14.4 0 0 0 5.5 4.9c2 .9 2.8 1 3.8.8a3.3 3.3 0 0 0 2.1-1.5 2.7 2.7 0 0 0 .2-1.5c-.1-.1-.3-.2-.6-.4Z"/></svg>';
const replyBubble = (text) =>
  `<div class="autoReply">${avatar}<p>${esc(text)}</p></div>`;
const chat =
  '<svg aria-hidden="true" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="M3 4q0-1 2-1h14q2 0 2 2v11q0 2-2 2h-9l-7 4zM8 9h8m-8 4h5"/></svg>';
export function whatsapp(t, number, compact = false) {
  const text = number
    ? t(
        "Bonjour DEBZ, j’ai besoin d’aide concernant ma commande ",
        "Hello DEBZ, I need help with my order ",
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
        if (!localStorage.getItem("debz.helpSeen")) {
          bubble.dataset.hint = t("Besoin d’aide ?", "Need help?");
          localStorage.setItem("debz.helpSeen", "1");
          setTimeout(() => delete bubble.dataset.hint, 4500);
        }
      } catch { /* Stockage désactivé */ }
    } else if (page !== "shop" || main.querySelector(".quick")) {
      delete bubble.dataset.hint;
    }
    number = order;
    // Sur la page d'une commande, WhatsApp est déjà dans la carte d'aide : pas de bulle qui cache les boutons.
    bubble.hidden = !["shop", "products", "orders"].includes(page);
    bubble.setAttribute(
      "aria-label",
      t("Contacter DEBZ sur WhatsApp", "Contact DEBZ on WhatsApp"),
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
      ? t("Bonjour DEBZ, j’ai besoin d’aide concernant ma commande ", "Hello DEBZ, I need help with my order ") + number + "."
      : t("Bonjour DEBZ, j’ai une question.", "Hello DEBZ, I have a question.");
    dialog.innerHTML = `<header><img alt="" src="icon.svg"><div><h2 id="supportTitle">${t("Parler à DEBZ", "Talk to DEBZ")}</h2><small>${t("Une vraie personne vous répond sur WhatsApp", "A real person answers on WhatsApp")}</small></div><button aria-label="${t("Fermer", "Close")}" data-close>×</button></header>
 <div class="waChoix">
  <a class="waAction" href="${esc(base)}" target="_blank" rel="noopener noreferrer">${icon("phone")}<span><b>${t("Appeler", "Call")}</b><small>${t("Appel WhatsApp gratuit, depuis n’importe quel pays. Touchez 📞 dans la conversation.", "Free WhatsApp call from any country. Tap 📞 in the chat.")}</small></span></a>
  <a class="waAction" href="${esc(base + "?text=" + encodeURIComponent(text))}" target="_blank" rel="noopener noreferrer">${chat}<span><b>${t("Écrire", "Message")}</b><small>${t("Message WhatsApp, votre question est déjà préparée.", "WhatsApp message, your question is already written.")}</small></span></a>
  <button class="link" data-faq>${t("Questions fréquentes", "Common questions")} ›</button>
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
    const zones = getZones(),
      list = topics(t, zones);
    const prompt = t("Posez une question", "Ask a question");
    dialog.innerHTML = `<header><img alt="" src="icon.svg"><div><h2 id="supportTitle">Assistant DEBZ</h2><small>${t("Réponses automatiques", "Automated answers")}</small></div><button aria-label="${t("Fermer", "Close")}" data-close>×</button></header>
 <div class="chatBody">${replyBubble(t("Bonjour ! Comment pouvons-nous vous aider ?", "Hello! How can we help?"))}
 <div class="chatTopics">${list.map(([, title], i) => `<button data-topic="${i}">${title}</button>`).join("")}</div>
 <button class="link" data-go="help">${t("Centre d’aide", "Help centre")} ›</button><div aria-live="polite" class="chatAnswer"></div></div>
 <footer><form><input required name="question" maxlength="180" autocomplete="off" aria-label="${prompt}" placeholder="${prompt}"><button aria-label="${t("Envoyer", "Send")}">${icon("arrow")}</button></form>${whatsapp(t, number)}</footer>`;
    const answer = dialog.querySelector(".chatAnswer");
    function reply(i, question) {
      const [, title, body, target] = list[i] || [
        null,
        "",
        t(
          "Je ne reconnais pas cette question. Essayez un thème ou contactez DEBZ sur WhatsApp.",
          "I could not match that question. Choose a topic or contact DEBZ on WhatsApp.",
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
  return { update, open, position };
}
