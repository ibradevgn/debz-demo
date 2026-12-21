// Permet d'installer DEBZ comme application. Ne garde rien en cache : chaque page vient toujours du serveur.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
