// Parrainage : écran de la démo.
// Les règles réelles (crédits, anti-abus) seront tenues par le serveur.
// Voir CONTRAT_FRONT_BACK.md, section « Parrainage ».

// Prime pour chacun, en centimes : 5 $ ou 5 €. En Guinée, 40 000 GNF (provisoire, à valider).
export const PRIMES = { USD: 500, EUR: 500, GNF: 4000000 };
export const prime = (iso) => PRIMES[iso] ?? PRIMES.USD;

const WA = "https://wa.me/?text=";

// Code personnel lisible : 4 lettres du prénom + 3 signes. Stable une fois créé.
export function codeParrain(s) {
  if (s.parrain?.code) return s.parrain.code;
  const base = (s.profile || "DEBZ")
    .normalize("NFD").replace(/[^A-Za-z]/g, "").toUpperCase().slice(0, 4).padEnd(4, "X");
  const signes = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const fin = Array.from(crypto.getRandomValues(new Uint8Array(3)), (n) => signes[n % signes.length]).join("");
  s.parrain = { code: `${base}-${fin}`, invites: 0, gagne: 0 };
  return s.parrain.code;
}

export function parrainage({ t, e, money, heading, b }, s) {
  const code = codeParrain(s);
  const montant = money(prime(s.iso));
  const message = t(
    `Je fais livrer les courses de ma famille à Mamou avec DEBZ. Avec mon code ${code}, ta première commande a ${montant} de réduction.`,
    `I send groceries to my family in Mamou with DEBZ. Use my code ${code} to get ${montant} off your first order.`,
  );
  const { invites = 0, gagne = 0 } = s.parrain;
  const etapes = [
    t("Partagez votre code", "Share your code"),
    t("Votre proche commande", "Your relative orders"),
    t(`Vous recevez ${montant} chacun`, `You both get ${montant}`),
  ];
  return `${heading(t("Inviter un proche", "Invite a relative"))}
  <section class="famille parrain">
    <p class="intro">${t(`Offrez ${montant} sur sa première commande. Vous recevez ${montant} quand elle est livrée.`, `Give ${montant} off their first order. You get ${montant} once it is delivered.`)}</p>
    <ol class="etapes">${etapes.map((x, i) => `<li><span>${i + 1}</span>${x}</li>`).join("")}</ol>
    <a class="waPartage" href="${e(WA + encodeURIComponent(message))}" target="_blank" rel="noopener noreferrer">${t("Inviter sur WhatsApp", "Invite on WhatsApp")}</a>
    <div class="codeLigne"><div><small>${t("Votre code", "Your code")}</small><strong>${e(code)}</strong></div>${b("copyCode", t("Copier", "Copy"), "copier")}</div>
    <p class="bilan">${invites ? `${invites} ${t("proche(s) invité(s)", "relative(s) invited")} · <b>${money(gagne)}</b> ${t("gagnés", "earned")}` : t("Aucun proche invité pour l’instant.", "No relatives invited yet.")}</p>
    <details class="regles"><summary>${t("Conditions", "Terms")}</summary><ul>
      <li>${t("Le crédit arrive après la première commande livrée de votre proche.", "Credit arrives once your relative’s first order is delivered.")}</li>
      <li>${t("Une seule réduction par nouveau client.", "One discount per new customer.")}</li>
      <li>${t("Le crédit est déduit de vos prochaines commandes, il n’est pas remboursable en argent.", "Credit is taken off your next orders and cannot be cashed out.")}</li>
    </ul></details>
  </section>`;
}
