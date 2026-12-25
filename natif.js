// Réglages de l'application installée depuis l'App Store ou Google Play (Capacitor).
// Dans le navigateur, rien ne change : l'application parle au serveur qui la sert.
export const natif = !!globalThis.Capacitor?.isNativePlatform?.();

// Adresse du serveur Dokkal (https://…, sans « / » final) pour l'application installée.
// Vide tant que le serveur n'est pas en ligne : l'application installée reste alors en démo.
export const SERVEUR = "";
// Quand SERVEUR est rempli, ajouter la même adresse à « connect-src » dans index.html (règle de sécurité du contenu).

export const urlApi = (path, natifActif = natif, serveur = SERVEUR) => (natifActif ? serveur : "") + "/v1/" + path;
// Mode réel : « ?api » dans le navigateur, ou application installée dès que SERVEUR est rempli.
export const modeApi = (recherche = globalThis.location?.search || "", natifActif = natif, serveur = SERVEUR) =>
  new URLSearchParams(recherche).has("api") || (natifActif && !!serveur);
