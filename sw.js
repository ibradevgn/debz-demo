// Permet d'installer Dokkal comme application et accélère les images sur réseau mobile.
// Images, icônes et polices : gardées sur le téléphone après la première visite.
// Pages, scripts et styles (réseau 2G, 24/12/2026) : servis tout de suite depuis le téléphone, puis mis à jour
// en arrière-plan ; la nouvelle version s'affiche à l'ouverture suivante. Ils sont gardés dès l'installation.
// L'API (/v1/) n'est jamais gardée.
const CACHE = "dokkal-v156";
// Fichiers de l'application, gardés dès l'installation (liste vérifiée par model.test.js).
const COQUILLE = [
  "./", "index.html", "app.webmanifest", "fonts.css", "palette.css", "style.css", "delivery.css", "horizon.css", "boutique.css", "entry.css",
  "app.js", "natif.js", "client.js", "tour.js", "access.js", "catalog.js", "checkout.js", "countries.js", "customer.js", "entry.js", "famille.js",
  "fiches.js", "formats.js", "legal.js", "mamou.js", "model.js", "pays.js", "remboursement.js", "support.js", "ui.js", "driver.js", "driverAccount.js",
  "driverEntry.js", "driverHelp.js", "roundViews.js", "rounds.js", "weights.js",
];
const IMAGES = [
  "icon.svg", "192.png", "dokkal-blanc.svg", "dokkal-entete.svg", "courses.svg", "flux.svg", "ride.svg",
  "sac-chameau.webp", "sac-bulmex.webp", "sac-dollar.webp", "sac-subhada.webp", "sac-fougoun.webp",
  "sac-libidor.webp", "sac-ciao.webp", "sac-neutre.webp", "ciao-tournesol.webp", "sac-sucre.webp", "sucre-25.webp", "ciao-5.webp", "ciao-10.webp",
  "ciao-20.webp", "oignons-rouges.webp", "oignons-ciao.webp", "farine-luxe.webp", "farine-agb.webp", "sel-md-25.webp", "riz-rond-supreme-25.webp", "riz-du-pays.webp", "huile-rouge.webp",
];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  // Un fichier absent ne doit pas bloquer l'installation.
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all([...COQUILLE, ...IMAGES].map((f) => c.add(f).catch(() => {})))));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.includes("/v1/")) return;
  if (/\.(webp|jpe?g|png|svg|woff2?)$/.test(url.pathname)) {
    e.respondWith(
      caches.match(e.request).then((hit) =>
        hit || fetch(e.request).then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
          return res;
        }),
      ),
    );
    return;
  }
  // Page d'accueil (« / », « /?livreur », « /?api »…) : une seule copie, celle de « ./ ».
  const racine = url.pathname.endsWith("/") || url.pathname.endsWith("/index.html");
  const cle = racine ? new URL("./", self.registration.scope).href : e.request;
  e.respondWith(
    caches.open(CACHE).then(async (c) => {
      const copie = await c.match(cle, { ignoreSearch: true });
      const reseau = fetch(e.request).then((res) => {
        if (res.ok) c.put(cle, res.clone());
        return res;
      });
      if (copie) {
        e.waitUntil(reseau.catch(() => {}));
        return copie;
      }
      return reseau.catch(() => Response.error());
    }),
  );
});
