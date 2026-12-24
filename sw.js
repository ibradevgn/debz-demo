// Permet d'installer DEBZ comme application et accélère les images sur réseau mobile.
// Images, icônes et polices : gardées sur le téléphone après la première visite.
// Pages, scripts et styles : toujours demandés au serveur d'abord, la copie ne sert que hors connexion.
// L'API (/v1/) n'est jamais gardée.
const CACHE = "debz-v128";
const IMAGES = [
  "icon.svg", "192.png", "debz-blanc.svg", "debz-entete.svg", "courses.svg", "flux.svg", "ride.svg",
  "sac-chameau.webp", "sac-bulmex.webp", "sac-dollar.webp", "sac-subhada.webp", "sac-fougoun.webp",
  "sac-libidor.webp", "sac-ciao.webp", "sac-neutre.webp", "ciao-tournesol.webp", "sac-sucre.webp", "sucre-25.webp", "ciao-5.webp", "ciao-10.webp",
  "ciao-20.webp", "oignons-rouges.webp", "oignons-ciao.webp", "farine-luxe.webp", "farine-agb.webp", "sel-md-25.webp", "riz-rond-supreme-25.webp", "riz-du-pays.webp", "huile-rouge.webp",
];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  // Une image absente ne doit pas bloquer l'installation.
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(IMAGES.map((f) => c.add(f).catch(() => {})))));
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
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request).then((hit) => hit || Response.error())),
  );
});
