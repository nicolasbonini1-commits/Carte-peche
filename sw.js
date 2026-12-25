// Service worker : garde l'appli disponible sans réseau ou avec un réseau faible sur la digue.
// - L'appli elle-même (pages, scripts, Leaflet) : réseau d'abord pour recevoir les mises à jour (au plus 5 s), mémoire en secours.
//   Leaflet et les polices sont copiés dans le dépôt (vendor/) depuis le 24 déc. 2026 : même traitement que le reste de l'appli.
// - Les morceaux de carte (tuiles) : ceux déjà regardés sont gardés et resservis sans réseau
//   (au plus 3000 tuiles, les plus anciennes sont effacées). On ne télécharge jamais de zone en avance :
//   les règles d'OpenStreetMap l'interdisent.
// - La météo, la mer, la houle mesurée et les débits ne passent pas par ici : l'appli garde la dernière réponse dans le téléphone.
const CACHE = "carte-peche-v33";
const TILES = "carte-peche-tuiles";
const MAX_TILES = 3000;
// Photos satellite des postes (4 déc. 2026) : chaque image a un nom daté qui ne change jamais, donc gardée et resservie
// sans redemander (même sans réseau) ; au plus 120 images, les plus anciennes sont effacées. La liste (photos.json) n'est pas ici.
const PHOTOS = "carte-peche-photos";
const MAX_PHOTOS = 120;
const PHOTO_RE = /^\/nicolasbonini1-commits\/Carte-peche\/(essais-)?photos\/p\d+_[\d-]+_\d{4}\.jpg$/;
const SHELL = ["./", "index.html", "css/style.css", "js/spots.js", "js/regles.js", "js/model.js", "js/data.js", "js/app.js", "icon.svg", "manifest.webmanifest",
  "vendor/leaflet/leaflet.css", "vendor/leaflet/leaflet.js"];
// Polices : gardées aussi, mais une police qui ne se télécharge pas ne doit pas empêcher l'installation (l'appli marche sans).
const POLICES = ["ibm-plex-sans", "space-grotesk"].flatMap(p => [400, 600, 700].map(w => `vendor/polices/${p}-latin-${w}-normal.woff2`));
const TILE_HOSTS = ["tile.openstreetmap.fr", "server.arcgisonline.com"];
// addAll est tout ou rien : si un fichier de SHELL manque, l'ancien service worker reste en place.
// cache: "reload" (24 déc. 2026) : GitHub Pages laisse le navigateur garder un fichier 10 min ; sans ça, le nouveau cache pouvait
// recevoir l'ancienne page (qui demande Leaflet à unpkg) et l'appli n'aurait plus eu de carte sans réseau.
const frais = u => new Request(u, { cache: "reload" });
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE)
  .then(c => c.addAll(SHELL.map(frais)).then(() => Promise.race([
    Promise.all(POLICES.map(u => c.add(frais(u)).catch(() => { }))),
    new Promise(r => setTimeout(r, 15000)) // police trop lente : on n'attend pas plus [P]
  ])))
  .then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys()
  // Seulement nos anciennes mémoires : les autres applis partagent la même adresse github.io (25 déc. 2026 ; avant, chaque mise à jour
  // d'« Où pêcher » effaçait celles de l'appli repas et de Bourse Lab, qui ne s'ouvraient plus sans réseau).
  .then(ks => Promise.all(ks.filter(k => k.startsWith("carte-peche-") && k !== CACHE && k !== TILES && k !== PHOTOS).map(k => caches.delete(k))))
  // Entrées qui ne servent plus : tuiles CARTO (fond de nuit abandonné le 18 nov. 2026, « API KEY REQUIRED ») et polices Google (24 déc. 2026).
  .then(() => caches.open(TILES)).then(c => c.keys().then(ks => Promise.all(ks
    .filter(k => /(^|\.)(cartocdn\.com|googleapis\.com|gstatic\.com|unpkg\.com)$/.test(new URL(k.url).hostname)).map(k => c.delete(k)))))
  .then(() => self.clients.claim())));

async function trimTiles() {
  const c = await caches.open(TILES), keys = await c.keys();
  for (let k = 0; k < keys.length - MAX_TILES; k++) await c.delete(keys[k]);
}
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.hostname === "raw.githubusercontent.com" && PHOTO_RE.test(url.pathname)) {
    e.respondWith(caches.open(PHOTOS).then(async c => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      try {
        const r = await fetch(e.request);
        if (r.ok) { await c.put(e.request, r.clone()); const ks = await c.keys(); for (let k = 0; k < ks.length - MAX_PHOTOS; k++) await c.delete(ks[k]); }
        return r;
      } catch (err) { return new Response("", { status: 504 }); }
    }));
    return;
  }
  if (TILE_HOSTS.some(h => url.hostname.endsWith(h))) {
    // Tuile déjà gardée : servie tout de suite, et rafraîchie en arrière-plan si le réseau répond.
    e.respondWith(caches.open(TILES).then(async c => {
      const hit = await c.match(e.request);
      const net = fetch(e.request).then(r => { if (r.ok || r.type === "opaque") { c.put(e.request, r.clone()); trimTiles(); } return r; }).catch(() => null);
      if (hit) { e.waitUntil(net); return hit; }
      return (await net) || new Response("", { status: 504 });
    }));
    return;
  }
  if (url.origin !== location.origin) return; // météo, mer, débits, routes : toujours en direct
  // Réseau d'abord, mais au plus 5 s [P] quand une copie est gardée (22 nov. 2026) : sur la digue avec un réseau faible,
  // l'appli s'ouvrait seulement quand le navigateur abandonnait (parfois plus de 30 s). La réponse du réseau, si elle arrive,
  // remplace la copie pour la fois suivante.
  const net = fetch(e.request).then(r => { if (r.ok || r.type === "opaque") { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; });
  e.waitUntil(net.catch(() => { })); // appelé tout de suite (pas après un await), comme le veut le navigateur
  // Fichier absent ou serveur en erreur (24 déc. 2026) : la copie gardée vaut mieux qu'une page d'erreur.
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => !hit ? net
    : Promise.race([net.then(r => r.ok || r.type === "opaque" ? r : hit, () => hit), new Promise(r => setTimeout(() => r(hit), 5000))])));
});
