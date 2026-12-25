export const localPhone = value => String(value ?? "")
  .replace(/[ ()\s.-]/g, "").replace(/^(?:\+224|00224|224(?=6\d{8}$))/, "");

// Pastilles à toucher : plus rapide et plus chaleureux qu'un champ à écrire.
const LIENS = [["Maman", "Mum"], ["Papa", "Dad"], ["Tonton", "Uncle"], ["Tata", "Aunt"], ["Frère", "Brother"], ["Sœur", "Sister"]];
const LANGUES = [["pular", "Pular"], ["soussou", "Soussou"], ["malinke", "Malinké"], ["francais", "Français"]];
const pastilles = (name, values, current) => values.map(([v, txt]) =>
  `<label class="pastilleChoix"><input type="radio" name="${name}" value="${v}" ${current === v ? "checked" : ""}><span>${txt}</span></label>`).join("");

export function recipientFields({ t, field, e, select, zones }, a) {
  const memePrix = zones.length > 0 && zones.every((z) => z.price === zones[0].price);
  return (
    `<fieldset class="choixLien"><legend>${t("Pour qui ?", "Who is it for?")}</legend>
      <div class="pastilles">${pastilles("lien", LIENS.map(([fr, en]) => [fr, t(fr, en)]), LIENS.some(([fr]) => fr === a.surnom) ? a.surnom : "")}</div>
      <label>${t("Ou écrivez comment vous l’appelez", "Or type what you call them")}<input name="surnom" maxlength="60" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" placeholder="${t("Tonton Ibrahima, Grand-mère…", "Uncle Ibrahima, Grandma…")}" value="${e(LIENS.some(([fr]) => fr === a.surnom) ? "" : a.surnom)}"></label>
    </fieldset>` +
    field(
      "nom",
      t("Nom complet", "Full name"),
      'maxlength="100" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" value="' + e(a.nom) + '"',
    ) +
    `<label>${t("Téléphone en Guinée", "Phone in Guinea")}
      <span class="guineaPhone"><span><svg aria-hidden="true" width="21" height="14" viewBox="0 0 3 2">
        <path fill="#CE1126" d="M0 0h1v2H0z"/><path fill="#FCD116" d="M1 0h1v2H1z"/><path fill="#009460" d="M2 0h1v2H2z"/>
      </svg>+224</span>
        <input required name="tel" type="tel" autocomplete="off" inputmode="numeric" maxlength="12"
          placeholder="620 00 00 00" pattern="6[0-9]{8}" value="${e(localPhone(a.tel))}">
      </span></label>` +
    `<fieldset class="choixLangue"><legend>${t("Sa langue", "Their language")}</legend>
      <div class="pastilles">${pastilles("langue", LANGUES, a.langue || "pular")}</div>
      <small>${t("Nous lui parlerons dans cette langue.", "We will speak to them in this language.")}</small>
    </fieldset>` +
    select(
      "quartier",
      t("Quartier à Mamou", "District in Mamou"),
      zones.map((z) => [z.district, memePrix ? e(z.district) : e(z.district) + " · " + z.price]),
      a.quartier,
    ) +
    (memePrix ? `<small class="quartierNote">${t("Même prix de livraison dans tous les quartiers : ", "Same delivery price in every district: ")}${zones[0].price.toLowerCase()}.</small>` : "") +
    field(
      "repere",
      t("Repère pour le livreur", "Landmark for the driver"),
      'maxlength="200" autocomplete="off" autocapitalize="sentences" placeholder="' + t("Près de la mosquée, portail bleu", "Near the mosque, blue gate") + '" value="' + e(a.repere) + '"',
    )
  );
}
