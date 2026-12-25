// Calcul des remboursements (REMBOURSEMENTS.md, section 4). Tout est en centimes, sans nombre à virgule.
// En démo, l'application calcule elle-même ; en mode réel, le serveur refait le même calcul et fait foi.

// Répartit une remise globale sur les lignes, au prorata de leur prix (méthode du plus fort reste).
// À reste égal, le centime va à la ligne la plus chère, puis à la première dans l'ordre de la commande.
export function repartirRemise(lignes, remise) {
  const total = lignes.reduce((t, l) => t + l.montant, 0);
  if (!remise || !total) return lignes.map(() => 0);
  const brut = lignes.map((l, i) => ({ i, montant: l.montant, exact: (remise * l.montant) / total }));
  const parts = brut.map((b) => Math.floor(b.exact));
  let reste = remise - parts.reduce((t, p) => t + p, 0);
  const ordre = [...brut].sort((a, b) => (b.exact - Math.floor(b.exact)) - (a.exact - Math.floor(a.exact)) || b.montant - a.montant || a.i - b.i);
  for (const b of ordre) { if (reste <= 0) break; parts[b.i]++; reste--; }
  return parts;
}

// Pack : son prix est réparti entre ses produits au prorata de leur prix à l'unité (règle des normes ASC 606 et IFRS 15,
// « prix de vente spécifique relatif »). La remise du pack se répartit donc aussi : la somme vaut toujours le prix du pack.
export const repartirPack = (prixPack, composants) => repartirRemise(composants.map((c) => ({ montant: c.prix })), prixPack);

// lignes : toutes les lignes de la commande [{ id, quantite, prix_cents }]
// choix : { id: quantité concernée } ; livraison : incluse seulement pour les règles R1, R2 et R5.
export function estimer({ lignes, remise_cents = 0, choix = {}, livraison_cents = 0, avecLivraison = false }) {
  const parts = repartirRemise(lignes.map((l) => ({ montant: l.prix_cents * l.quantite })), remise_cents);
  const detail = [];
  lignes.forEach((l, i) => {
    const q = Math.min(Math.max(0, Math.floor(Number(choix[l.id]) || 0)), l.quantite);
    if (!q) return;
    // Quantité partielle : demi-centime arrondi en faveur du client (part de remise vers le bas).
    const exact = (parts[i] * q) / l.quantite;
    const part = exact % 1 === 0.5 ? Math.floor(exact) : Math.round(exact);
    detail.push({ id: l.id, quantite: q, prix_cents: l.prix_cents * q, part_remise_cents: part, montant_cents: l.prix_cents * q - part });
  });
  const total = detail.reduce((t, d) => t + d.montant_cents, 0) + (avecLivraison ? livraison_cents : 0);
  return { detail, total_cents: total };
}

// Plafond (règle I4) : jamais plus que payé − remboursé − en cours.
export const remboursable = (paye, rembourse = 0, enCours = 0) => Math.max(0, paye - rembourse - enCours);

// Étapes et passages autorisés (REMBOURSEMENTS.md, section 2).
export const PASSAGES = {
  demande: ["examen", "accepte", "precision"],
  precision: ["examen"],
  examen: ["accepte", "remplace", "refuse", "precision"],
  accepte: ["envoye"],
  refuse: ["conteste"],
  conteste: ["examen", "accepte", "refuse"],
  envoye: ["rembourse", "echec"],
  rembourse: [], remplace: [], echec: [], litige: [],
};
export const peutPasser = (de, vers) => vers === "litige" ? de !== "rembourse" : (PASSAGES[de] || []).includes(vers);
