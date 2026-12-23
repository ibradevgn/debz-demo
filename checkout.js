export const localPhone = value => String(value ?? "")
  .replace(/[ ()\s.-]/g, "").replace(/^(?:\+224|00224|224(?=6\d{8}$))/, "");

export function recipientFields({ t, field, e, select, zones }, a) {
  return (
    field(
      "surnom",
      t("Comment l’appelez-vous ?", "What do you call them?"),
      'maxlength="60" pattern=".*\\S.*" placeholder="' + t("Maman, Tonton Ibrahima", "Mum, Uncle Ibrahima") + '" value="' + e(a.surnom) + '"',
    ) +
    field(
      "nom",
      t("Nom complet", "Full name"),
      'maxlength="100" value="' + e(a.nom) + '"',
    ) +
    `<label>${t("Téléphone en Guinée", "Phone in Guinea")}
      <span class="guineaPhone"><span><svg aria-hidden="true" width="21" height="14" viewBox="0 0 3 2">
        <path fill="#CE1126" d="M0 0h1v2H0z"/><path fill="#FCD116" d="M1 0h1v2H1z"/><path fill="#009460" d="M2 0h1v2H2z"/>
      </svg>+224</span>
        <input required name="tel" type="tel" autocomplete="tel-national" inputmode="numeric"
          placeholder="620 00 00 00" pattern="6[0-9]{8}" value="${e(localPhone(a.tel))}">
      </span></label>` +
    select(
      "langue",
      t("Langue de votre proche (messages vocaux)", "Your relative’s language (voice messages)"),
      [["pular", "Pular"], ["soussou", "Soussou"], ["malinke", "Malinké"], ["francais", "Français"]],
      a.langue || "pular",
    ) +
    select(
      "quartier",
      t("Quartier", "District"),
      zones.map((z) => [z.district, e(z.district) + " · " + z.price]),
      a.quartier,
    ) +
    field(
      "repere",
      t("Repère pour le livreur", "Landmark for the driver"),
      'maxlength="200" value="' + e(a.repere) + '"',
    )
  );
}
