// Fiches produits : à quoi sert le produit, et précautions de santé.
// Conseils généraux, vérifiés sur les emballages et les recommandations nutritionnelles courantes.
// Chaque texte : [français, anglais].

const etuve = {
  usage: [
    "Riz étuvé : grains fermes qui ne collent pas. Idéal pour le riz sauce, le riz gras et les grands repas de famille.",
    "Parboiled rice: firm grains that do not stick. Ideal for rice with sauce, jollof-style rice and big family meals.",
  ],
  sante: [
    "Riz blanc : en cas de diabète, petites portions et avec des légumes. L'étuvé fait monter le sucre un peu moins vite que le riz ordinaire.",
    "White rice: with diabetes, keep portions small and add vegetables. Parboiled rice raises blood sugar a little more slowly than regular rice.",
  ],
};
const brisures = {
  usage: [
    "Riz blanc économique, avec plus de grains cassés : parfait pour la bouillie, le riz gras et les repas de tous les jours.",
    "Affordable white rice with more broken grains: perfect for porridge, jollof-style rice and everyday meals.",
  ],
  sante: [
    "Les grains cassés cuisent vite et font monter le sucre dans le sang plus rapidement : à limiter en cas de diabète.",
    "Broken grains cook fast and raise blood sugar more quickly: limit it with diabetes.",
  ],
};
const parfume = {
  usage: [
    "Riz parfumé à grain long, léger et tendre : pour les fêtes, les invités et les plats raffinés.",
    "Long-grain fragrant rice, light and tender: for celebrations, guests and special dishes.",
  ],
  sante: [
    "Riz blanc tendre qui fait monter le sucre assez vite : petites portions en cas de diabète.",
    "Soft white rice that raises blood sugar fairly quickly: small portions with diabetes.",
  ],
};
const rond = {
  usage: [
    "Grain rond qui devient moelleux à la cuisson : idéal pour la bouillie, le riz au lait et les repas des enfants.",
    "Round grain that turns soft when cooked: ideal for porridge, rice pudding and children's meals.",
  ],
  sante: [
    "Riz très tendre qui fait monter le sucre vite : à éviter ou limiter en cas de diabète.",
    "Very soft rice that raises blood sugar fast: avoid or limit it with diabetes.",
  ],
};
const huile = {
  usage: [
    "Huile raffinée en Guinée, enrichie en vitamine A : pour la friture, les sauces et la cuisine de tous les jours.",
    "Oil refined in Guinea, enriched with vitamin A: for frying, sauces and everyday cooking.",
  ],
  sante: [
    "Avec modération en cas d'hypertension, de cholestérol, de surpoids ou de problème au cœur. Évitez de réutiliser plusieurs fois l'huile de friture.",
    "Use sparingly with high blood pressure, high cholesterol, excess weight or heart problems. Avoid reusing frying oil many times.",
  ],
};
const tournesol = {
  usage: [
    "Huile claire et légère, riche en vitamine E : pour la cuisson douce, la friture et les salades.",
    "Light, clear oil rich in vitamin E: for gentle cooking, frying and salads.",
  ],
  sante: [
    "Plus légère que l'huile végétale ordinaire, mais elle reste grasse : avec modération en cas de cholestérol ou de surpoids.",
    "Lighter than regular vegetable oil, but still a fat: use sparingly with high cholesterol or excess weight.",
  ],
};
const oignons = {
  usage: [
    "Base de presque toutes les sauces guinéennes. Se gardent plusieurs semaines dans un endroit sec et aéré.",
    "The base of almost every Guinean sauce. Keeps for several weeks in a dry, airy place.",
  ],
  sante: [
    "Bons pour tout le monde. Crus, ils peuvent donner des brûlures d'estomac en cas d'ulcère ou de reflux.",
    "Good for everyone. Raw, they can cause heartburn with an ulcer or reflux.",
  ],
};
const sucre = {
  usage: [
    "Sucre blanc pour le thé, la bouillie et la pâtisserie.",
    "White sugar for tea, porridge and baking.",
  ],
  sante: [
    "À éviter ou limiter fortement en cas de diabète. Avec modération pour les enfants (caries) et en cas de surpoids.",
    "Avoid or strictly limit with diabetes. Use sparingly for children (tooth decay) and with excess weight.",
  ],
};

export const fiches = {
  "pack-ramadan": {
    usage: [
      "Pour tout le mois de Ramadan : le riz des repas du soir, le sucre de la bouillie, du thé et des jus, l'huile des beignets et des sauces. Une seule livraison au lieu de trois.",
      "For the whole month of Ramadan: rice for evening meals, sugar for porridge, tea and juices, oil for fritters and sauces. One delivery instead of three.",
    ],
    sante: [
      "En cas de diabète, d'hypertension ou de grossesse, demander l'avis d'un soignant avant de jeûner. Limiter le sucre à la rupture du jeûne.",
      "With diabetes, high blood pressure or pregnancy, ask a health worker before fasting. Limit sugar when breaking the fast.",
    ],
  },
  "pack-famille": {
    usage: [
      "Le riz et l'huile d'un mois pour une famille : de quoi cuisiner les repas de tous les jours.",
      "A month of rice and oil for a family: everything for everyday meals.",
    ],
    sante: [
      "Riz et huile avec modération en cas de diabète, d'hypertension ou de cholestérol.",
      "Rice and oil in moderation with diabetes, high blood pressure or high cholesterol.",
    ],
  },
  "pack-grande-famille": {
    usage: [
      "Riz, huile et sucre pour une grande famille : l'essentiel de la cuisine pour plusieurs semaines.",
      "Rice, oil and sugar for a large family: the kitchen essentials for several weeks.",
    ],
    sante: [
      "Le sucre et le riz sont à limiter en cas de diabète, l'huile en cas d'hypertension ou de cholestérol.",
      "Limit sugar and rice with diabetes, and oil with high blood pressure or high cholesterol.",
    ],
  },
  "pack-essentiel": {
    usage: [
      "Oignons et huile : la base de toutes les sauces, pour compléter le riz déjà à la maison.",
      "Onions and oil: the base of every sauce, to go with rice already at home.",
    ],
    sante: huile.sante,
  },
  "riz-chameau-25": brisures,
  "riz-chameau-50": brisures,
  "riz-ciao-25": etuve,
  "riz-ciao-50": etuve,
  "riz-abarka-50": etuve,
  "riz-bulmex-50": etuve,
  "riz-dollar-50": etuve,
  "riz-subhada-50": etuve,
  "riz-fougoun-50": etuve,
  "riz-fougoun-25": etuve,
  "riz-libidor-25": parfume,
  "riz-rond-25": rond,
  "riz-rond-50": rond,
  "huile-5": huile,
  "huile-10": huile,
  "huile-20": huile,
  "huile-tournesol-5": tournesol,
  "oignons-10": oignons,
  "oignons-25": oignons,
  "sucre-25": sucre,
  "sucre-50": sucre,
  "sel-25": {
    usage: ["Sel de cuisine pour tous les plats et les conserves.", "Cooking salt for every dish and for preserving."],
    sante: [
      "À limiter en cas d'hypertension, de maladie des reins ou du cœur. Le sel iodé protège la thyroïde : vérifiez la mention sur le sac.",
      "Limit it with high blood pressure, kidney or heart disease. Iodised salt protects the thyroid: check the label on the bag.",
    ],
  },
  "farine-luxe-50": {
    usage: ["Farine de blé pour le pain, les beignets et la pâtisserie.", "Wheat flour for bread, fritters and baking."],
    sante: [
      "Contient du gluten : à éviter en cas de maladie cœliaque. Avec modération en cas de diabète.",
      "Contains gluten: avoid it with coeliac disease. Use in moderation with diabetes.",
    ],
  },
};

export const avertissement = [
  "Conseils généraux. En cas de maladie, demandez l'avis d'un médecin.",
  "General advice. If you are ill, ask a doctor.",
];
