const params = new URLSearchParams(location.search);
const driver = params.has("livreur");
const splash = document.createElement("div");
if (!driver || !params.has("invitation")) {
  splash.className = "entrySplash";
  splash.innerHTML = '<img src="debz-blanc.svg" alt="DEBZ">';
  document.body.append(splash);
}
try { await import(driver ? "./tour.js" : "./client.js"); }
finally { splash.remove(); }
