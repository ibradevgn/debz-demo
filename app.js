const params = new URLSearchParams(location.search);
const driver = params.has("livreur");
// Sur réseau mobile faible, une image peut échouer : on la redemande deux fois avant d'abandonner.
addEventListener("error", (e) => {
  const img = e.target;
  if (!(img instanceof HTMLImageElement)) return;
  const tries = Number(img.dataset.retry || 0);
  if (tries >= 2) { img.style.visibility = "hidden"; return; }
  img.dataset.retry = tries + 1;
  setTimeout(() => { if (img.isConnected) img.src = img.src.split("#")[0] + "#r" + (tries + 1); }, 1200 * (tries + 1));
}, true);
const splash = document.createElement("div");
if (!driver || !params.has("invitation")) {
  splash.className = "entrySplash";
  splash.innerHTML = '<img src="debz-blanc.svg" alt="DEBZ">';
  document.body.append(splash);
}
try { await import(driver ? "./tour.js" : "./client.js"); }
finally { splash.remove(); }
