// Carte de pêche loup & dorade — application
(function () {
  const M = window.MODEL;
  const $ = s => document.querySelector(s);
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  };
  const PAL = {
    jour: ["#d6e2ea", "#f3d27e", "#eea13f", "#d9602a", "#9c2a1c"],
    nuit: ["#3a4c66", "#1f7a8c", "#35b7a0", "#f2d24b", "#ff7b3a"]
  };
  // ---------- Version allégée (chantier 19, 1er janv. 2027) : trois façons de ranger le même écran, à choisir par l'adresse (?style=a, b ou c) ----------
  const NOM_STYLE = (new URLSearchParams(location.search).get("style") || "a").toLowerCase(), STYLE = (window.STYLES || {})[NOM_STYLE] || {};
  document.documentElement.dataset.style = ["a", "b", "c"].includes(NOM_STYLE) ? NOM_STYLE : "a";
  const pad = n => String(n).padStart(2, "0");
  const hm = d => `${pad(d.getHours())} h ${pad(d.getMinutes())}`;
  const dayName = d => d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
  // Écriture simple : « 8 h », « 8 h 12 », « 1 h 42 »
  const heure = d => `${d.getHours()}\u00a0h${d.getMinutes() ? "\u00a0" + pad(d.getMinutes()) : ""}`; // espace insécable : jamais « 8 » en fin de ligne et « h » dessous
  const duree = m => { m = Math.round(m); return m < 60 ? `${m}\u00a0min` : `${Math.floor(m / 60)}\u00a0h${m % 60 ? "\u00a0" + pad(m % 60) : ""}`; };
  // Codes de preuve retirés du premier plan. [P] devient « (à vérifier) » : le doute reste écrit. Le texte d'origine est dans le volet « détail ».
  const propre = t => String(t ?? "").replace(/\s*\[P\](\s*à vérifier)?/g, " (à vérifier)").replace(/\s*\[[SCMNVTG]\](?=[\s.,;:)]|$)/g, "").replace(/\s*\[[SCMNVTG], ([^\]]+)\]/g, " ($1)");
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ---------- État ----------
  const overrides = LS.get("cp_pos", {});
  const SPOTS = window.SPOTS.map(s => overrides[s.id] ? { ...s, lat: overrides[s.id][0], lon: overrides[s.id][1], moved: true } : s);
  // Points à explorer (champ explore de js/spots.js, 23 nov. 2026) : hors du classement des postes vérifiés sauf si
  // window.EXPLORE_DANS_CLASSEMENT = true. classe(s) = ce poste compte dans le classement.
  const EXPLORE_COULEUR = "#8e44ad";
  const classe = s => !s.explore || (window.EXPLORE_DANS_CLASSEMENT === true && !s.horsClassement); // horsClassement : points du Ponant (26 nov.)
  const state = {
    data: null, // {times:[Date], F:{W,C,E,R}, S:{W,C,E}, sun:{'YYYY-MM-DD':{rise,set}}, fetchedAt}
    drive: LS.get("cp_drive", null),
    plan: Object.assign({ day: 0, depart: "06:00", hours: 4, species: "loup", origin: "home" }, LS.get("cp_plan", {})),
    themeMode: LS.get("cp_theme", "auto"),
    origin: LS.get("cp_origin", window.HOME),
    carnet: LS.get("cp_carnet", []),
    results: [],
    selected: null
  };

  // ---------- Thème jour / nuit ----------
  function isNightNow() {
    const now = new Date();
    const key = now.toISOString().slice(0, 10);
    const sun = state.data && state.data.sun[localKey(now)];
    const min = now.getHours() * 60 + now.getMinutes();
    const rise = sun ? sun.rise : 450, set = sun ? sun.set : 1035;
    return min < rise - 20 || min > set + 20;
  }
  function theme() { return state.themeMode === "auto" ? (isNightNow() ? "nuit" : "jour") : state.themeMode; }
  function applyTheme() {
    const t = theme();
    document.documentElement.dataset.theme = t;
    document.querySelectorAll("[data-theme-mode]").forEach(b => { const on = b.dataset.themeMode === state.themeMode; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    $("#themeTxt").textContent = state.themeMode === "auto" ? `Auto : clair le jour, sombre la nuit. En ce moment : ${t}.` : `Toujours ${t === "jour" ? "clair" : "sombre"}.`;
    setBaseLayer();
  }
  document.querySelectorAll("[data-theme-mode]").forEach(b => b.addEventListener("click", () => {
    state.themeMode = b.dataset.themeMode; LS.set("cp_theme", state.themeMode); applyTheme(); render();
  }));

  // ---------- Carte ----------
  const map = L.map("map", { zoomControl: true, attributionControl: true }).setView([43.50, 4.10], 10);
  const layers = {
    jour: L.tileLayer("https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png", { maxZoom: 19, subdomains: "abc", attribution: "© OpenStreetMap France" }),
    // Nuit : le même fond OpenStreetMap France que le jour, assombri par un filtre (css/style.css, .tuiles-nuit).
    // Avant (jusqu'au 18 nov. 2026) : CARTO « dark_all », qui depuis fin août 2026 exige une clé et renvoie sinon
    // des images marquées « API KEY REQUIRED », sans routes ni villes.
    nuit: L.tileLayer("https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png", { maxZoom: 19, subdomains: "abc", attribution: "© OpenStreetMap France", className: "tuiles-nuit" }),
    sat: L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 19, attribution: "Imagerie © Esri" })
  };
  const bathy = L.tileLayer.wms("https://ows.emodnet-bathymetry.eu/wms", {
    layers: "emodnet:mean_multicolour", format: "image/png", transparent: true, opacity: 0.55,
    attribution: "Profondeurs © EMODnet Bathymetry (MNT 2024)"
  });
  // Densité des navires de pêche (EMODnet Human Activities, moyenne annuelle d'après l'AIS ; ajout du 18 nov. 2026).
  // Année fixée à 2024 : la plus récente au 18 nov. 2026 (GetCapabilities, essai GitHub) ; à avancer quand 2025 sortira.
  // Sert à repérer les zones habituelles des chalutiers, pas leur position du jour. Les bateaux sans AIS (petits métiers) n'y sont pas.
  const pechePro = L.tileLayer.wms("https://ows.emodnet-humanactivities.eu/wms", {
    layers: "vesseldensity_01avg", time: "2024-01-01T00:00:00.000Z", format: "image/png", transparent: true, opacity: 0.6,
    attribution: "Navires de pêche © EMODnet Human Activities"
  });
  // Relief des fonds : bande continue de Valras au Grand Rhône, coloriée dans le téléphone (js/relief.js, js/bande.js, fonds/b1/). Remplace le 30 déc. 2026
  // l'image pâle du Shom et les carrés en couleur de 600 m autour des postes, qui laissaient une coupure nette (demande de Nico).
  // Les grilles fonds/p*.png (1 point pour 1,5 m) ne servent plus qu'au calcul des zones loup.
  const etoiles = []; // positions des étoiles « creux à viser » : pas de chiffre dessous
  const CarreauxFonds = L.GridLayer.extend({
    createTile(c, fini) {
      const el = L.DomUtil.create("div", "carreau-fonds"), cv = document.createElement("canvas"), s = RELIEF.source(c.z, c.x, c.y), e = RELIEF.sourceEau(c.z, c.x, c.y); cv.width = cv.height = 256;
      if (!s && !e) { setTimeout(() => fini(null, el), 0); return el; }
      Promise.all([s && RELIEF.lire(s), e && RELIEF.lireEau(e)]).then(([v, w]) => {
        const o = v && RELIEF.extraire(v, s, c.x, c.y), P = L.point(c.x * 256, c.y * 256), cx = cv.getContext("2d", { willReadFrequently: !!w });
        if (o) RELIEF.peindre(cx, o, c.z, map.unproject(P, c.z).lat); if (w) RELIEF.rayer(cx, w, e, c.x, c.y, o); el.appendChild(cv);
        if (!o) return fini(null, el);
        if (c.z >= 15) RELIEF.chiffres(o, etoiles.map(e => { const q = map.project(e, c.z); return [q.x - P.x + 20, q.y - P.y]; })).forEach(([i, j, e]) => { const t = L.DomUtil.create("span", "prof-txt", el); t.textContent = `${e} m`; t.style.left = `${i - 18}px`; t.style.top = `${j - 9}px`; });
        fini(null, el);
      }).catch(e => { fondsRates = true; fini(e, el); });
      return el;
    }
  });
  let fondsRates = false; // un carreau n'est pas arrivé (réseau) : redemandé au retour du réseau ou au prochain déplacement
  const reliefBande = new CarreauxFonds({ minZoom: 10, maxZoom: 19, updateWhenZooming: false, attribution: "Relief © Shom, Litto3D® ; passe du Ponant : port de La Grande Motte, CASAGEC", className: "relief-bande" }), GRILLES = {};
  const reessayerFonds = () => { if (fondsRates && navigator.onLine !== false) { fondsRates = false; if (map.hasLayer(reliefBande)) reliefBande.redraw(); } };
  window.addEventListener("online", reessayerFonds); map.on("moveend", reessayerFonds);
  function lireGrille(img) { const n = img.naturalWidth, cv = document.createElement("canvas"); cv.width = cv.height = n; const cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(img, 0, 0); const d = cx.getImageData(0, 0, n, n).data, v = new Uint8Array(n * n); for (let k = 0; k < v.length; k++) v[k] = d[4 * k]; return { n, v }; }
  const enRelief = () => vueEau === "relief" || vueEau === "loup";
  function chargerRelief() {
    if (vueEau !== "loup" || map.getZoom() < 13) return;
    const vue = map.getBounds();
    Object.values(window.ZONES || {}).forEach(({ f: id, g, vol }) => { // id = nom de la grille ; plusieurs points peuvent partager celle du poste
      if (!g || GRILLES[id]) return;
      const f = { g }, b = L.latLngBounds([f.g[0], f.g[1]], [f.g[2], f.g[3]]); if (!vue.intersects(b)) return;
      GRILLES[id] = { b, vol }; const img = new Image();
      img.onload = () => { Object.assign(GRILLES[id], lireGrille(img)); dessinerLoup(); };
      img.onerror = () => { delete GRILLES[id]; }; // réessayé au prochain déplacement de la carte
      img.src = `fonds/${id}.png`;
    });
  }
  // Zones loup (30 déc. 2026) : js/loup.js, calculées dans le téléphone pour chaque point de js/zones.js (postes et points « autour »).
  // Pleine = retrouvée avec les reliefs de 2009 et 2011 (t ≥ 0,55 et 10 points de mieux que le hasard [P], hors plage) ; rayée = tout le reste.
  const loupPostes = L.layerGroup(), loupPoints = L.layerGroup(), LOUPS = {}, loupVus = {}; let loupLum = null, loupTour = 0;
  const poste = id => window.SPOTS.find(x => x.id === +id), pc = v => Math.round(v * 100);
  function etatZone(z) {
    if (z.sans) return { e: "sans", court: "pas de zone", txt: `Pas de zone loup ici : ${z.sans}.` };
    const plage = poste(z.s).type.startsWith("plage") || /^Plage/.test(z.nom), plat = z.m < 1.5 ? ` Fond presque plat : les endroits se valent (le meilleur vaut ${z.m.toFixed(1).replace(".", ",")} fois la moyenne).` : "";
    const cmp = z.t == null ? "" : `${pc(z.t)} % de la zone retrouvés avec les anciens relevés, contre ${pc(z.h)} % au hasard`;
    if (z.t == null) return { e: "fragile", court: "pas vérifiée", txt: `Zone pas vérifiée : aucun ancien relevé pour comparer${plage ? ", et le sable bouge" : ""}.${plat}` };
    if (!plage && z.t >= 0.55 && z.t - z.h >= 0.1) return { e: "stable", court: "stable", txt: `Zone stable : ${cmp}.${plat}` };
    return { e: "fragile", court: "peu fiable", txt: `Zone peu fiable, le fond bouge : ${cmp}.${plat}` };
  }
  const COUL_LOUP = [null, [255, 214, 64, 120], [255, 138, 30, 165], [222, 30, 38, 205]];
  function lumiereMaintenant() {
    const d = new Date(), sun = state.data && state.data.sun[localKey(d)], m = d.getHours() * 60 + d.getMinutes(), r = sun ? sun.rise : 495, c = sun ? sun.set : 1035;
    return Math.abs(m - r) <= 60 || Math.abs(m - c) <= 60 ? "aube" : m > r && m < c ? "jour" : "nuit";
  }
  function eauFroide(s) {
    const S = state.data && state.data.S[s.zone]; if (!S) return [11, 0, 1, 2, 3].includes(new Date().getMonth());
    const i = Math.max(0, state.data.times.findIndex(t => t > Date.now())), v = S.sst.slice(i).find(x => x != null); return v == null ? true : v < M.COLD_WATER;
  }
  // Image d'une zone. Là où deux points se touchent, chaque endroit revient au point le plus proche : les couleurs ne se superposent pas.
  function imageLoup(k, z, g, lum, froid) {
    const pr = map.options.crs, a = pr.project(g.b.getNorthWest()), c = pr.project(g.b.getSouthEast()), pos = p => { const q = pr.project(L.latLng(p[0], p[1])); return [(q.x - a.x) / (c.x - a.x) * g.n, (q.y - a.y) / (c.y - a.y) * g.n]; };
    const [rx, ry] = pos(z.pt), r = window.LOUP.zone({ v: g.v, N: g.n, pas: 1.5, rx, ry, lumiere: lum, froid }); if (!r) return null;
    const voisins = Object.entries(window.ZONES).filter(([i, y]) => i !== k && y.f).map(([, y]) => pos(y.pt)).filter(([x, y]) => Math.hypot(x - rx, y - ry) < 300);
    const raye = etatZone(z).e !== "stable", cv = document.createElement("canvas"); cv.width = cv.height = r.n; const cx = cv.getContext("2d"), o = cx.createImageData(r.n, r.n);
    r.cases.forEach(q => {
      const x = q % r.n, y = q / r.n | 0, d = Math.hypot(2 * x - rx, 2 * y - ry); if (voisins.some(v => Math.hypot(2 * x - v[0], 2 * y - v[1]) < d)) return;
      if (raye && (x + y) % 6 < 3) return; o.data.set(COUL_LOUP[r.niveau[q]] || [255, 255, 255, 46], 4 * q);
    });
    cx.putImageData(o, 0, 0); return cv.toDataURL("image/png");
  }
  function dessinerLoup() {
    if (vueEau !== "loup") return;
    const lum = loupLum || lumiereMaintenant(), tour = ++loupTour;
    document.querySelectorAll("[data-lum]").forEach(b => { const on = b.dataset.lum === lum; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    const file = Object.entries(window.ZONES).filter(([, z]) => z.f && GRILLES[z.f] && GRILLES[z.f].v);
    (function suite() { // une zone à la fois (≈ 20 ms sur ordinateur) : la carte reste fluide
      if (tour !== loupTour || vueEau !== "loup" || !file.length) return;
      const [k, z] = file.shift(), froid = eauFroide(poste(z.s)), cle = `${k}|${lum}|${froid}`, vu = loupVus[k];
      if (vu && vu.cle === cle) return suite();
      const neuf = !(cle in LOUPS); if (neuf) LOUPS[cle] = imageLoup(k, z, GRILLES[z.f], lum, froid);
      if (vu && vu.im) loupPostes.removeLayer(vu.im);
      loupVus[k] = { cle, im: LOUPS[cle] ? L.imageOverlay(LOUPS[cle], GRILLES[z.f].b, { className: `loup-poste loup-${etatZone(z).e}` }).addTo(loupPostes) : null };
      neuf ? setTimeout(suite, 0) : suite();
    })();
  }
  // Petits points gris de la vue « Loup » : les points « autour », avec le nom et la confiance de leur zone
  Object.entries(window.ZONES || {}).forEach(([k, z]) => { if (k.includes("_") || z.s === 1) L.circleMarker(z.pt, { radius: 6, color: "#333", weight: 1, fillColor: z.sans ? "#fff" : "#9aa0a6", fillOpacity: 0.95, bubblingMouseEvents: false, className: "loup-point" }).bindPopup(`<b>${esc(z.nom)}</b><br><small>${esc(etatZone(z).txt)}</small>`).addTo(loupPoints); });
  function zoneProche(ll) { let m = null, d = 220; Object.values(window.ZONES).forEach(z => { const e = z.f ? ll.distanceTo(z.pt) : 1e9; if (e < d) { d = e; m = z; } }); return m; }
  // Repères de la vue « Fonds » : cercle de 60 m (portée de lancer) autour du point mesuré, étoile sur le creux à viser. De près seulement (zoom 15 et plus).
  // Les profondeurs écrites sont dans les carreaux (js/relief.js), avec la même densité partout.
  const reliefReperes = L.layerGroup(), PORTEE = 60;
  const aViser = (s, f) => f.viser || (f.creux && !s.type.startsWith("plage") ? f.creux : null);
  window.SPOTS.forEach(s => {
    const f = (window.FONDS || {})[s.id]; if (!f || !f.pt) return; const z = aViser(s, f);
    L.circle(f.pt, { radius: PORTEE, color: "#d3222a", weight: 2, dashArray: "6 5", fill: false, interactive: false, className: "portee" }).addTo(reliefReperes);
    if (z) { etoiles.push([z.lat, z.lon]); L.marker([z.lat, z.lon], { interactive: false, keyboard: false, icon: L.divIcon({ className: "viser-txt", html: `<b>★</b> ${z.z.toFixed(1).replace(".", ",")} m`, iconSize: [58, 20], iconAnchor: [10, 10] }), zIndexOffset: 2000 }).addTo(reliefReperes); }
  });
  if (window.CONTOUR2024) L.polyline(window.CONTOUR2024, { color: "#fff", weight: 2, opacity: 0.9, dashArray: "4 5", interactive: false, className: "contour-2024" }).addTo(reliefReperes); // limite du levé 2024 de la passe du Ponant
  // Nom des chenaux, ports, fleuves et étangs, vue Fonds : à partir du zoom 14 (13 pour les étangs) ; jamais deux noms l'un sur l'autre
  const nomsEaux = L.layerGroup().addTo(map), fleuves = new Set(Object.values(window.COURANT.CHENAUX).filter(c => c.type === "fleuve").map(c => c.nom)); // déjà écrits en orange avec le courant
  function voirNoms() {
    nomsEaux.clearLayers(); const zo = map.getZoom(); if (vueEau !== "relief" || zo < 13) return; const vue = map.getBounds(), mis = [];
    RELIEF.noms.forEach(([n, p]) => { if (!p || !vue.contains(p) || (usCour && fleuves.has(n)) || (zo < 14 && !n.startsWith("Étang"))) return; const q = map.project(p, zo); if (mis.some(a => Math.abs(a.x - q.x) < 110 && Math.abs(a.y - q.y) < 24)) return; mis.push(q); L.marker(p, { interactive: false, keyboard: false, zIndexOffset: -600, icon: L.divIcon({ className: "nom-eau", html: `<span>${esc(n)}</span>`, iconSize: [0, 0] }) }).addTo(nomsEaux); });
  }
  map.on("moveend", voirNoms);
  function voirReperes() { const v = vueEau === "relief" && map.getZoom() >= 15; if (v !== map.hasLayer(reliefReperes)) v ? reliefReperes.addTo(map) : map.removeLayer(reliefReperes); }
  // Vue de la mer, un bouton pour chacune (demande de Nico, 30 déc. 2026) : « carte » (celle d'avant), « relief » (Fonds), « loup » (Zones loup).
  // Les profondeurs du large (EMODnet), avant une vue à part, sont une option de la carte. Anciens choix repris : cp_eau « simple » ou « prof », cp_bathy.
  let vueEau = LS.get("cp_eau", "carte"), profLarge = LS.get("cp_prof", vueEau === "simple" ? false : vueEau === "prof" ? true : LS.get("cp_bathy", false)); // version allégée : éteintes tant qu'on ne les demande pas (leurs rouges se confondent avec ceux des notes)
  if (!["carte", "relief", "loup"].includes(vueEau)) vueEau = "carte";
  const montrable = (id, v) => { const f = (window.FONDS || {})[id]; return !!(f && f.g && (v !== "loup" || window.ZONES[id].f)); };
  function choisirEau(v) {
    vueEau = v; LS.set("cp_eau", v); setBaseLayer(); chargerRelief(); dessinerLoup();
  }
  // Les boutons montrent l'endroit que Nico regarde, jamais un poste qu'il n'a pas demandé (30 déc. 2026 ; avant : le premier du classement) :
  // le poste dont il vient d'ouvrir la fiche, même sans relevé, sinon la carte telle qu'elle est, sans bouger.
  let posteVise = null, posteVu = null; // fiche ouverte depuis le dernier geste sur la carte ; poste sur lequel la carte a été placée
  map.on("dragstart zoomstart", () => { posteVise = null; });
  function allerVue(v) {
    if (v !== "carte" && posteVise != null) return voirRelief(poste(posteVise), v, false);
    map.closePopup(); choisirEau(v);
  }
  document.querySelectorAll("[data-eau]").forEach(b => b.addEventListener("click", () => allerVue(b.dataset.eau)));
  $("#eauPoste").addEventListener("change", e => { const s = window.SPOTS.find(x => x.id === +e.target.value); if (s) voirRelief(s, vueEau, false); });
  $("#profBtn").addEventListener("click", () => { profLarge = !profLarge; LS.set("cp_prof", profLarge); setBaseLayer(); });
  const placeFonds = s => { const f = (window.FONDS || {})[s.id]; return f && f.pt ? f.pt : [s.lat, s.lon]; };
  const manque = (s, v) => { const f = (window.FONDS || {})[s.id], z = (window.ZONES || {})[s.id]; return v === "loup" ? (z && z.sans) || (f && f.sans) || "" : (f && f.sans) || ""; };
  function listePostes() { // tous les postes, et celui que la carte montre
    const el = $("#eauPoste"), note = $("#eauVide"); note.hidden = true; if (vueEau === "carte") return;
    if (el.dataset.vue !== vueEau) { el.dataset.vue = vueEau; el.innerHTML = `<option value="">Choisir un poste…</option>` + window.SPOTS.map(s => `<option value="${s.id}">${s.id}. ${esc(s.name)}${montrable(s.id, vueEau) ? "" : vueEau === "relief" && FONDS[s.id] && FONDS[s.id].suffixe ? ` (${FONDS[s.id].suffixe})` : " (pas de relevé)"}</option>`).join(""); }
    const c = map.getCenter(), vue = map.getBounds(), pres = map.getZoom() >= 13, d = s => map.distance(c, placeFonds(s)), vus = pres ? window.SPOTS.filter(s => vue.contains(placeFonds(s))).sort((a, b) => d(a) - d(b)) : [];
    const s = vus.find(x => x.id === posteVu && d(x) < 300) || vus[0]; el.value = s ? String(s.id) : "";
    const m = s && d(s) < 700 ? manque(s, vueEau) : "", txt = m ? `${s.name} : ${m}.` : vueEau === "loup" && pres && !Object.values(window.ZONES).some(z => z.f && vue.contains(z.pt)) ? "Pas de zone loup ici : elles sont calculées seulement autour des postes." : vueEau === "relief" && !pres ? "Zoome sur la côte, ou choisis un poste." : "";
    note.textContent = txt; note.hidden = !txt;
  }
  map.on("moveend", listePostes); map.on("zoomend", voirReperes);
  // Sondes anciennes (js/sondes_data.js) : chiffres orange datés, vue Fonds, de près ; jamais deux chiffres l'un sur l'autre, les plus profondes d'abord
  const sondes = L.layerGroup().addTo(map); let sondesZ = null, sondesMis = []; // au même zoom, on ajoute sans rien retirer : sinon la bulle ouverte se referme quand la carte se décale pour la montrer
  function voirSondes() {
    const zs = vueEau === "relief" && map.getZoom() >= 15 ? map.getZoom() : null; if (zs !== sondesZ) { sondes.clearLayers(); sondesMis = []; sondesZ = zs; } if (zs == null) return; const b = map.getBounds().pad(0.1), mis = sondesMis;
    (window.SONDES || []).forEach(g => [...g.pts].sort((a, c) => c[2] - a[2]).forEach(([la, lo, z]) => {
      if (!b.contains([la, lo])) return; const p = map.project([la, lo], zs); if (mis.some(q => Math.abs(q.x - p.x) < 30 && Math.abs(q.y - p.y) < 17)) return; mis.push(p); const t = z.toFixed(1).replace(".", ",");
      L.marker([la, lo], { icon: L.divIcon({ className: "sonde", html: t, iconSize: [30, 17] }), keyboard: false, zIndexOffset: -500 }).bindPopup(`<b>${esc(g.nom)} : ${t} m</b><br><small>Sonde de ${g.an} (Shom), ± 30 cm à 1 m. Le fond a pu changer depuis.</small>`).addTo(sondes);
    }));
  }
  map.on("moveend", voirSondes);
  document.querySelectorAll("[data-lum]").forEach(b => b.addEventListener("click", () => { loupLum = b.dataset.lum; dessinerLoup(); }));
  map.on("moveend", chargerRelief);

  // ---------- Courant (30 déc. 2026, demandes de Nico) : js/courant.js ----------
  // Bleu : mer (modèle du Shom). Orange : fleuves (débit mesuré ÷ section) et graus (sens probable). Longueur = vitesse, échelle écrite sous la carte.
  // N'entre pas dans la note. Dessiné sur un seul canvas, redessiné à chaque arrêt de la carte.
  // v39 (30 déc. 2026, Nico : flèches sur la terre, et qui bougent au zoom) : emplacements fixes, le canvas suit la carte pendant le zoom, et une flèche n'est dessinée que si elle tient tout entière en mer.
  const CO = window.COURANT, H1 = 3600000, heureRonde = t => Math.round(+t / H1) * H1;
  let usCour = LS.get("cp_cour_on", true), courQuand = "now", masque = null, courPose = null, courEchelle = 26;
  try { localStorage.removeItem("cp_courant"); } catch (e) { }
  const COUR = LS.get("cp_courant2", {}), courLu = {}, courEnCours = {}; // COUR[heure] = { at, b } ; relu au bout de 6 h (le modèle est recalculé chaque jour)
  state.mer = LS.get("cp_mer", null);
  { const im = new Image(); im.onload = () => { const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const x = c.getContext("2d"); x.drawImage(im, 0, 0); masque = { w: im.width, h: im.height, d: x.getImageData(0, 0, im.width, im.height).data }; dessinerCourant(); }; im.src = CO.DIST.src; }
  // Distance à la terre (m) au point de grille i, j (1/8 de maille) ; 0 = terre, port, chenal, lit ou étang
  const auBord = (i, j) => masque && i >= 0 && j >= 0 && i < masque.w && j < masque.h ? masque.d[4 * (j * masque.w + i)] ** 2 / 4 : 0;
  // Un point touché est en mer si un point de grille voisin est plus loin de la terre que de lui
  const enMer = (lat, lon) => { const x = (lon * 60 - CO.G.x0) * CO.DIST.n, y = (CO.G.y1 - lat * 60) * CO.DIST.n, i = Math.floor(x), j = Math.floor(y), k = 1852 / CO.DIST.n; return [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].some(([a, b]) => auBord(a, b) > Math.hypot((x - a) * k * Math.cos(lat * Math.PI / 180), (y - b) * k)); };
  async function imageCour(c, h) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 25000);
    try {
      const r = await fetch(CO.url(c, h), { signal: ctl.signal }), b = await r.blob(); if (!r.ok || !/png/.test(b.type)) throw new Error("pas prévu"); // hors période : le Shom répond un texte d'erreur
      const im = await createImageBitmap(b, { colorSpaceConversion: "none" }), cv = document.createElement("canvas"); cv.width = CO.W; cv.height = CO.H; const x = cv.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0);
      return x.getImageData(0, 0, CO.W, CO.H).data;
    } finally { clearTimeout(t); }
  }
  const courRate = {}; // heure refusée ou muette : réessayée au bout de 10 min
  function chercherHeure(h, force) {
    if (courEnCours[h]) return courEnCours[h];
    if (!force && Date.now() - (courRate[h] || 0) < 600000) return Promise.resolve();
    if (COUR[h] && !force && Date.now() - COUR[h].at < 6 * H1) return Promise.resolve();
    return courEnCours[h] = Promise.all([imageCour("u", h), imageCour("v", h)]).then(([u, v]) => {
      COUR[h] = { at: Date.now(), b: CO.ranger(u, v) }; delete courLu[h];
      Object.keys(COUR).filter(k => +k < Date.now() - 3 * H1).forEach(k => { delete COUR[k]; delete courLu[k]; });
      LS.set("cp_courant2", COUR); dessinerCourant(); remplirCourant();
    }).catch(() => { courRate[h] = Date.now(); }).finally(() => { delete courEnCours[h]; if ($("#courNote")) dessinerCourant(); });
  }
  async function fetchMer(force) { // niveau de la mer mesuré à Port-Camargue (Hub'Eau), 26 dernières heures
    if (!force && state.mer && Date.now() - state.mer.at < 20 * 60000) return;
    try {
      const { j } = await fetchT(`https://hubeau.eaufrance.fr/api/v2/hydrometrie/observations_tr?code_entite=Y354000101&grandeur_hydro=H&timestep=60&date_debut_obs=${new Date(Date.now() - 27 * H1).toISOString().slice(0, 19)}&size=100&fields=date_obs,resultat_obs`, DELAI.debits);
      const pts = (j.data || []).map(o => [Date.parse(o.date_obs), o.resultat_obs]).filter(p => isFinite(p[0]) && p[1] != null).sort((x, y) => x[0] - y[0]);
      if (pts.length) { state.mer = { at: Date.now(), pts }; LS.set("cp_mer", state.mer); dessinerCourant(); remplirCourant(); }
    } catch (e) { /* niveau gardé ; trop vieux (3 h) : pas de sens affiché */ }
  }
  // Maintenant et la sortie d'abord, puis les 12 prochaines heures toutes les 3 h (pour l'avoir sans réseau sur la digue). Une heure à la fois.
  async function fetchCourant(force) {
    if (!usCour) return; fetchMer(force); const n = heureRonde(Date.now()), so = courSortie();
    for (const h of [...new Set([n, so && so > Date.now() - H1 ? heureRonde(so) : n, n + 3 * H1, n + 6 * H1, n + 9 * H1, n + 12 * H1])]) await chercherHeure(h, force);
  }
  const courSortie = () => { const r = premier(state.results); return r && r.best ? r.best.t : null; }; // meilleure heure du 1er poste proposé (ni interdit, ni au noir)
  const courHeure = () => courQuand === "sortie" && courSortie() || new Date();
  // Champ gardé le plus proche de l'heure voulue, à 90 min au plus
  function champ(t) { const h = Object.keys(COUR).map(Number).sort((x, y) => Math.abs(x - t) - Math.abs(y - t))[0]; return h && Math.abs(h - t) <= 1.5 * H1 ? { h, at: COUR[h].at, c: courLu[h] || (courLu[h] = CO.ouvrir(COUR[h].b)) } : null; }
  const kmh = v => v.toFixed(1).replace(".", ","), merTexte = x => x.v < 0.05 ? "presque nul" : `${kmh(x.v)} km/h vers ${CO.vers(x.d)}`;
  // Ce que fait un chenal : { sens: "sort" | "entre" | null, v: [min, max] km/h ou null, court, long }
  function chenal(id, t) {
    const c = CO.CHENAUX[id], fl = c.q && (state.flows || {})[c.q], der = fl && fl.pts.length ? fl.pts[fl.pts.length - 1] : null, Q = der && Date.now() - der[0] < 24 * H1 ? der[1] : null, loin = t - Date.now() > 3 * H1;
    if (c.type === "fleuve") {
      if (Q == null) return { sens: "sort", v: null, court: c.nom, long: `${c.nom} : débit pas reçu, vitesse non calculée.` };
      const { q, v } = CO.vitesse(c, Q), a = kmh(v[0]), b = kmh(v[1]), txt = a === b ? `≈ ${a}` : `${a} à ${b}`;
      return { sens: "sort", v, court: `${txt} km/h`, long: `${c.nom} : l'eau sort vers la mer, ${txt} km/h en moyenne (calcul avec ${Math.round(q)} m³/s${c.part ? ", part du Rhône" : ""}, débit de ${hm(new Date(der[0]))}).${v[1] < 0.5 ? " C'est faible : une mer qui monte peut le freiner ou l'inverser." : " En surface, il peut être plus rapide."}${loin ? " Débit d'aujourd'hui, pas celui du jour de ta sortie." : ""}` };
    }
    if (loin) return { sens: null, court: "?", long: `${c.nom} : sens du courant pas prévisible aussi loin. Regarde le jour même.` };
    if (Q != null && fl.ref && Q / fl.ref >= 4) return { sens: "sort", court: "sort", long: `${c.nom} : l'eau sort sans doute, le Vidourle est en crue. À vérifier sur place.` };
    const n = state.mer && CO.niveau(state.mer.pts); if (!n || Date.now() - n.t > 3 * H1) return { sens: null, court: "?", long: `${c.nom} : niveau de la mer pas reçu, sens inconnu.` };
    const s = z => `${z >= 0 ? "+" : "−"}${Math.abs(Math.round(z))} cm`, detail = `mer à ${s(n.e)} de sa moyenne sur 24 h, ${s(n.m)} en 3 h, mesuré à Port-Camargue à ${hm(new Date(n.t))}`;
    return n.sens ? { sens: n.sens, court: `${n.sens} ?`, long: `${c.nom} : l'eau ${n.sens} probablement (${detail}). À vérifier sur place : le vent peut l'inverser.` } : { sens: null, court: "?", long: `${c.nom} : sens indécis (${detail}).` };
  }
  map.createPane("courant"); map.getPane("courant").style.zIndex = 450; map.getPane("courant").style.pointerEvents = "none";
  const courCv = L.DomUtil.create("canvas", "leaflet-zoom-animated", map.getPane("courant")); courCv.id = "courCv";
  // Pendant un zoom, le canvas est déplacé et agrandi avec la carte (même calcul que L.Renderer) : chaque flèche reste sur son point
  function suivreZoom(centre, zoom) {
    if (!courPose) return; const k = map.getZoomScale(zoom, courPose.z);
    L.DomUtil.setTransform(courCv, courPose.demi.multiplyBy(-k).add(map.project(courPose.c, zoom)).subtract(map._getNewPixelOrigin(centre, zoom)), k);
  }
  map.on("zoom", () => suivreZoom(map.getCenter(), map.getZoom())); map.on("zoomanim", e => suivreZoom(e.center, e.zoom));
  function trait(x, X, Y, d, l, o) { // flèche fine centrée en X, Y ; d = cap, l = longueur en pixels ; o = { f: couleur, b: bord, w: épaisseur, creux, double }
    const r = d * Math.PI / 180, s = Math.sin(r), c = -Math.cos(r), t = Math.min(6, 2.5 + l * 0.14) * (o.w > 2 ? 1.35 : 1), pointe = (px, py, sg) => { x.moveTo(px - sg * s * t + c * t * 0.62, py - sg * c * t - s * t * 0.62); x.lineTo(px, py); x.lineTo(px - sg * s * t - c * t * 0.62, py - sg * c * t + s * t * 0.62); };
    const ax = X - s * l / 2, ay = Y - c * l / 2, bx = X + s * l / 2, by = Y + c * l / 2; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); pointe(bx, by, 1); if (o.double) pointe(ax, ay, -1);
    x.lineCap = x.lineJoin = "round"; x.strokeStyle = o.b; x.lineWidth = o.w + 2; x.stroke(); x.strokeStyle = o.f; x.lineWidth = o.w; x.stroke();
  }
  // Flèche courbée le long de l'axe d'un chenal P (pixels), centrée à l'abscisse s, longueur l : elle reste dans l'eau, même dans un coude
  function traitAxe(x, P, s, l, o) {
    const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + P[i].distanceTo(P[i - 1]));
    const en = q => { let i = 0; while (i < P.length - 2 && D[i + 1] < q) i++; const u = (q - D[i]) / (D[i + 1] - D[i]); return [P[i].x + (P[i + 1].x - P[i].x) * u, P[i].y + (P[i + 1].y - P[i].y) * u]; };
    const Q = []; for (let k = 0; k <= 12; k++) Q.push(en(s - l / 2 + l * k / 12)); if (o.entre) Q.reverse(); // axe : de la mer vers l'amont ; Q[0] = pointe quand l'eau sort
    const t = Math.min(6, 2.5 + l * 0.14) * 1.35, pointe = (a, b) => { const n = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, ux = (a[0] - b[0]) / n, uy = (a[1] - b[1]) / n; x.moveTo(a[0] - ux * t - uy * t * 0.62, a[1] - uy * t + ux * t * 0.62); x.lineTo(a[0], a[1]); x.lineTo(a[0] - ux * t + uy * t * 0.62, a[1] - uy * t - ux * t * 0.62); };
    x.beginPath(); Q.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); pointe(Q[0], Q[2]); if (o.double) pointe(Q[12], Q[10]);
    x.lineCap = x.lineJoin = "round"; x.strokeStyle = o.b; x.lineWidth = o.w + 2; x.stroke(); x.strokeStyle = o.f; x.lineWidth = o.w; x.stroke(); return Q;
  }
  function dessinerCourant() {
    if (map._animatingZoom || (map._zoom && map._zoom % 1)) return; // zoom en cours : redessiné à l'arrêt de la carte
    const t = courHeure(), so = courSortie(), jh = d => `${dayName(d)} ${d.getHours()} h`, x = courCv.getContext("2d");
    $("#courBtn").classList.toggle("on", usCour); $("#courBtn").setAttribute("aria-pressed", usCour); $("#courNote").hidden = !usCour; courCv.hidden = !usCour; state.cour = null;
    if (!usCour) { courCv.width = 1; return; }
    if (!so) courQuand = "now";
    document.querySelectorAll("[data-cour]").forEach(b => { const on = b.dataset.cour === courQuand; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    $("#courSortie").hidden = !so; if (so) $("#courSortie").textContent = `Ma sortie (${jh(so)})`;
    const ch = champ(+t), z = map.getZoom(), S = map.getSize(), M0 = 80, w = S.x + 2 * M0, h = S.y + 2 * M0, r = Math.min(2, window.devicePixelRatio || 1), nuit = theme() === "nuit";
    $("#courAge").textContent = ch ? `Mer : courant prévu pour ${jh(new Date(ch.h))}, reçu ${dayName(new Date(ch.at))} à ${hm(new Date(ch.at))}.` : courEnCours[heureRonde(t)] ? "Mer : courant en cours de réception…" : +t > Date.now() + 80 * H1 ? "Mer : pas encore prévu pour cette heure (le Shom va jusqu'à 4 jours)." : "Mer : courant pas reçu.";
    courCv.width = w * r; courCv.height = h * r; courCv.style.width = w + "px"; courCv.style.height = h + "px"; L.DomUtil.setPosition(courCv, map.containerPointToLayerPoint([-M0, -M0])); courPose = { c: map.getCenter(), z, demi: L.point(w / 2, h / 2) }; x.scale(r, r);
    const coin = map.getPixelOrigin().subtract(map._getMapPanePos()), pix = q => map.project(q).subtract(coin); // position exacte : latLngToContainerPoint arrondit au pixel (28 m au zoom 12, plus large que bien des chenaux)
    const bleu = { f: nuit ? "#d5ebff" : "#0b2f66", b: nuit ? "rgba(4,14,28,.85)" : "rgba(255,255,255,.85)", w: 1.5 }, or = { f: nuit ? "#ffb454" : "#b34700", b: bleu.b, w: 2.4 };
    // Pas entre deux flèches, en mailles du modèle : ≈ 24 pixels de loin, ≈ 48 aux zooms 13 à 15 (valeurs lissées entre les mailles). Plus près, on n'en ajoute pas :
    // au plus 8 par maille, soit une tous les 170 à 230 m, toujours aux mêmes endroits. Le modèle n'a qu'un point tous les 2 km.
    const pres = z >= 13, pas = Math.max(1 / CO.DIST.n, Math.pow(2, (pres ? 12 : 11) - z)), mpp = 156543.03 * Math.cos(43.4 * Math.PI / 180) / Math.pow(2, z); courEchelle = pres ? 40 : 26; const vues = [];
    if (ch) {
      const b = map.getBounds().pad(0.2), X0 = Math.max(CO.G.x0, Math.floor(b.getWest() * 60 / pas) * pas), Y0 = Math.max(CO.G.y0, Math.floor(b.getSouth() * 60 / pas) * pas);
      for (let gy = Y0; gy <= Math.min(CO.G.y1, b.getNorth() * 60); gy += pas) for (let gx = X0; gx <= Math.min(CO.G.x1, b.getEast() * 60); gx += pas) {
        const la = gy / 60, lo = gx / 60, bord = auBord(Math.round((gx - CO.G.x0) * CO.DIST.n), Math.round((CO.G.y1 - gy) * CO.DIST.n)); if (!bord) continue; const q = CO.lire(ch.c, la, lo); if (!q) continue;
        const l = Math.min(60, q.v * courEchelle), t = Math.min(6, 2.5 + l * 0.14), rayon = l < 3 ? 2 : Math.max(l / 2, Math.hypot(l / 2 - t, t * 0.62)) + 1.8;
        if (rayon * mpp + 25 > bord) continue; // toute la flèche en mer, à 25 m au moins du bord [P : le trait de côte bouge]
        const p = pix([la, lo]); vues.push([la, lo, q.v, q.d, l]);
        if (l < 3) { x.beginPath(); x.arc(p.x + M0, p.y + M0, 1.4, 0, 7); x.fillStyle = bleu.f; x.fill(); } else trait(x, p.x + M0, p.y + M0, q.d, l, bleu);
      }
    }
    const orange = [];
    if (z >= 12) Object.keys(CO.CHENAUX).forEach(id => {
      const c = CO.CHENAUX[id], e = chenal(id, +t), P = c.axe.map(q => pix(q).add([M0, M0])), total = P.reduce((s, p, i) => i ? s + p.distanceTo(P[i - 1]) : 0, 0);
      if (!P.some(p => p.x > 0 && p.y > 0 && p.x < w && p.y < h)) return;
      // Emplacements fixes : le milieu de l'axe, puis les quarts, puis les huitièmes, quand la place le permet
      const l = e.v ? Math.max(12, Math.min(60, (e.v[0] + e.v[1]) / 2 * courEchelle)) : 16; let n = 2; while (n < 8 && total / (2 * n) >= Math.max(60, l + 14)) n *= 2;
      if (l <= total) for (let k = 1; k < n; k++) { const s = total * k / n; if (s < l / 2 || s > total - l / 2) continue; const Q = traitAxe(x, P, s, l, { ...or, double: !e.sens, entre: e.sens === "entre" }); orange.push([id, e.sens, k / n, Math.round(l), Q.map(q => { const g = map.containerPointToLatLng([q[0] - M0, q[1] - M0]); return [g.lat, g.lng]; })]); }
      if (z >= 13) { const p = P[P.length - 1]; x.font = "700 12px system-ui, sans-serif"; x.textAlign = "center"; x.lineWidth = 3.5; x.strokeStyle = nuit ? "#06101c" : "#fff"; x.strokeText(e.court, p.x, p.y - 14); x.fillStyle = or.f; x.fillText(e.court, p.x, p.y - 14); }
    });
    state.cour = { h: ch && ch.h, z, mpp, vues, orange }; $("#courRegle").style.width = courEchelle + "px"; window.COUR_VU = state.cour; // COUR_VU : lu par le banc d'essai
    const ici = Object.keys(CO.CHENAUX).filter(id => map.getBounds().contains(CO.CHENAUX[id].axe[0])); $("#courChenaux").textContent = z >= 12 ? ici.map(id => chenal(id, +t).long).join(" ") : "Zoome sur une embouchure pour voir le courant du fleuve ou du chenal.";
  }
  const courIci = ll => { const c = usCour && champ(+courHeure()), q = c && enMer(ll.lat, ll.lng) ? CO.lire(c.c, ll.lat, ll.lng) : null; return q ? `<br><small>Courant ≈ ${merTexte(q)} (Shom, ${new Date(c.h).getHours()} h)</small>` : ""; };
  // Lignes « courant » de la fiche ouverte (rien en mer pour les étangs). Point lu : 1 km devant le poste, côté mer.
  function remplirCourant() {
    const el = $("#courLigne"); if (!el) return;
    const s = SPOTS.find(x => x.id === state.selected), r = state.results.find(x => x.spot.id === state.selected); el.textContent = ""; if (!s) return;
    const bout = CO.CHENAUX[s.id] ? chenal(s.id, Date.now()).long : ""; if (s.horsClassement && s.id !== 29) { el.textContent = bout; return; }
    const a = s.seaward * Math.PI / 180, la = s.lat + Math.cos(a) / 111.2, lo = s.lon + Math.sin(a) / 80.8, val = t => { const c = champ(+t); return c && CO.lire(c.c, la, lo); };
    const m = val(new Date()), b = r && r.best && r.best.t > Date.now() ? val(r.best.t) : null;
    el.textContent = `${m || b ? `Courant en mer, à 1 km : ${m ? `maintenant ${merTexte(m)}` : ""}${m && b ? " ; " : ""}${b ? `à ta meilleure heure ${merTexte(b)}` : ""}. ` : ""}${bout}`;
  }
  document.querySelectorAll("[data-cour]").forEach(b => b.addEventListener("click", () => { courQuand = b.dataset.cour; dessinerCourant(); fetchCourant(false); }));
  $("#courBtn").addEventListener("click", () => { usCour = !usCour; LS.set("cp_cour_on", usCour); dessinerCourant(); voirNoms(); fetchCourant(false); });
  map.on("moveend zoomend resize", () => { if (usCour) dessinerCourant(); });

  let base = null, useSat = false, usePechePro = LS.get("cp_peche_pro", false);
  function setBaseLayer() {
    const want = useSat ? layers.sat : layers[theme()];
    if (base !== want) { if (base) map.removeLayer(base); base = want.addTo(map); base.bringToBack(); }
    [[bathy, profLarge ? ["carte"] : []], [reliefBande, ["relief", "loup"]], [loupPostes, ["loup"]]].forEach(([c, v]) => {
      if (v.includes(vueEau) && !map.hasLayer(c)) c.addTo(map);
      if (!v.includes(vueEau) && map.hasLayer(c)) map.removeLayer(c);
    });
    document.querySelectorAll("[data-eau]").forEach(b => { const on = b.dataset.eau === vueEau; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    $("#reliefNote").hidden = vueEau !== "relief"; $("#loupNote").hidden = vueEau !== "loup"; $("#eauPosteBox").hidden = !enRelief();
    $("#profBtn").hidden = vueEau !== "carte"; $("#profBtn").classList.toggle("on", profLarge); $("#profBtn").setAttribute("aria-pressed", profLarge); $("#legend").hidden = vueEau !== "carte";
    voirReperes(); voirNoms(); listePostes(); voirSondes(); $("#map").classList.toggle("vue-loup", vueEau === "loup");
    voirHalos();
    if (usePechePro && !map.hasLayer(pechePro)) pechePro.addTo(map);
    if (!usePechePro && map.hasLayer(pechePro)) map.removeLayer(pechePro);
    $("#pecheProNote").hidden = !usePechePro;
  }
  $("#satBtn").addEventListener("click", e => { useSat = !useSat; e.target.classList.toggle("on", useSat); setBaseLayer(); });
  $("#peche-proBtn").addEventListener("click", e => { usePechePro = !usePechePro; LS.set("cp_peche_pro", usePechePro); e.target.classList.toggle("on", usePechePro); setBaseLayer(); });
  $("#peche-proBtn").classList.toggle("on", usePechePro);

  // Toucher la carte : fond, plan d'eau, distance du bord (31 déc. 2026, demande de Nico) et courant. Profondeur du large : service EMODnet, parfois indisponible.
  let ligneBord = null; const sansTrait = () => { if (ligneBord) { map.removeLayer(ligneBord); ligneBord = null; } };
  const metres = d => { const p = d < 100 ? 5 : 10; return d < 5 ? "moins de 5 m" : `≈ ${Math.round(d / p) * p} m`; };
  function texteBord(b) {
    if (!b || b.terre) return "";
    const i = b.ilot && (!b.rive || b.ilot.d < b.rive.d) ? `${metres(b.ilot.d)} d'un brise-lames ou îlot isolé` : "", r = b.rive ? `${metres(b.rive.d)} du bord` : `à plus de ${(b.loin / 1000).toFixed(1).replace(".", ",")} km du bord`;
    return `<br><b class="bord-txt">${i ? `${r}, ${i}` : r}</b>`;
  }
  // Une sonde ancienne à moins de 100 m du point touché, dans un chenal jamais mesuré depuis
  function sondeProche(ll) { let m = null, d = 100; (window.SONDES || []).forEach(g => g.pts.forEach(([la, lo, z]) => { const e = ll.distanceTo([la, lo]); if (e < d) { d = e; m = { z, an: g.an, d: e }; } })); return m; }
  const SANS_FOND = { "Étang du Ponant": "19 mesures en juin 2014 : 1,9 m en moyenne, 4 m au plus (Tour du Valat). Pas de carte des fonds dans l'appli." };
  map.on("popupclose", sansTrait);
  map.on("click", async e => {
    if (dragging) return;
    const { lat, lng } = e.latlng, ll = e.latlng, m = enRelief() ? RELIEF.fond(lat, lng) : null, z = m && vueEau === "loup" ? zoneProche(ll) : null; sansTrait();
    const pop = L.popup({ minWidth: 200 }).setLatLng(ll); let fond = m ? `Fond ${m.plus ? "de plus de 12" : `≈ ${m.z.toFixed(1).replace(".", ",")}`} m` : "Profondeur…", bord = '<br><b class="bord-txt">Distance du bord…</b>', bas = m ? `<br><small>${m.source}</small>${z ? `<br><small>${esc(z.nom)}. ${esc(etatZone(z).txt)}</small>` : ""}` : "";
    const ecrire = () => pop.setContent(fond + bord + bas + courIci(ll)); ecrire(); pop.openOn(map);
    const calcul = RELIEF.bord(lat, lng).catch(() => null), nom = RELIEF.eau(lat, lng).catch(() => null);
    calcul.then(b => {
      bord = b ? texteBord(b) : '<br><small>Distance du bord : pas de réseau</small>'; ecrire(); if (!map.hasLayer(pop)) return;
      const p = b && [b.rive, b.ilot].filter(Boolean).sort((x, y) => x.d - y.d)[0]; if (p) ligneBord = L.layerGroup([L.polyline([ll, [p.lat, p.lon]], { color: "#10202c", weight: 6, opacity: 0.75, interactive: false }), L.polyline([ll, [p.lat, p.lon]], { color: "#fff", weight: 3, interactive: false, className: "trait-bord" }), L.circleMarker([p.lat, p.lon], { radius: 5, color: "#10202c", weight: 2, fillColor: "#fff", fillOpacity: 1, interactive: false })]).addTo(map);
    });
    if (m) return;
    const q = await nom;
    if (q) { // chenal, port, fleuve ou étang : la maille d'EMODnet (115 m) n'y veut rien dire
      const s = sondeProche(ll); fond = `${q.nom ? `<b>${esc(q.nom)}</b><br>` : ""}Fond pas mesuré ici`;
      bas = `<br><small>${s ? `Sonde ancienne à ${metres(s.d).replace("≈ ", "")} : ${s.z.toFixed(1).replace(".", ",")} m (${s.an}).` : esc(SANS_FOND[q.nom] || "Le laser du Shom n'a pas vu le fond.")} Contour : IGN.</small>`; ecrire(); return;
    }
    const b = await calcul; if (b && b.terre) { fond = "À terre"; bord = ""; bas = "<br><small>Terre, plage, quai ou digue lors du relevé.</small>"; ecrire(); return; }
    try {
      const { j } = await fetchT(`https://rest.emodnet-bathymetry.eu/depth_sample?geom=POINT(${lng.toFixed(5)}%20${lat.toFixed(5)})`, DELAI.profondeur);
      const v = j.avg ?? j.depth ?? j.mean;
      fond = v != null ? `Profondeur moyenne ≈ ${Math.abs(v).toFixed(1).replace(".", ",")} m` : "Pas de donnée ici"; bas = v != null ? "<br><small>EMODnet, maille ~115 m</small>" : ""; ecrire();
    } catch (err) { fond = "Profondeur indisponible (service EMODnet)"; ecrire(); }
  });

  // Halos des postes (600 m) : retirés en vue « Relief » rapprochée, sinon ils teintent les couleurs de profondeur
  function voirHalos() { const pres = map.getZoom() >= 13, l = vueEau === "loup"; $("#loupZoom").hidden = pres; l && pres ? loupPoints.addTo(map) : loupPoints.remove(); const op = enRelief() ? 0 : 0.28; Object.values(markers).forEach(m => m.halo.setStyle({ fillOpacity: op }));
    $("#map").classList.toggle("loin", map.getZoom() < 11); // vue large : les postes non proposés deviennent de petits points, les 3 choix restent lisibles
    $("#map").classList.toggle("de-pres", enRelief() && map.getZoom() >= 15); } // de près, pastilles réduites : elles cachaient le creux et le rouge
  map.on("zoomend", voirHalos);

  const markers = {};
  let dragging = false;
  function drawMarkers() {
    const pal = PAL[theme()], top = choixDe(state.results).top;
    state.results.forEach(r => {
      const s = r.spot, no = top.indexOf(r) + 1;
      const c = s.explore ? EXPLORE_COULEUR : r.feasible ? pal[M.classOf(r.score)] : "#8a8f96";
      if (!markers[s.id]) {
        const halo = L.circle([s.lat, s.lon], { radius: 600, stroke: false, fillOpacity: 0.28 }).addTo(map);
        const dot = L.marker([s.lat, s.lon], { icon: dotIcon(c, ""), draggable: false }).addTo(map);
        dot.on("click", () => openSpot(s.id));
        dot.on("dragend", ev => {
          const p = ev.target.getLatLng();
          overrides[s.id] = [+p.lat.toFixed(5), +p.lng.toFixed(5)]; LS.set("cp_pos", overrides);
          s.lat = p.lat; s.lon = p.lng; halo.setLatLng(p); dot.dragging.disable(); dragging = false;
          toast("Position enregistrée sur ce téléphone");
          state.drive = null; computeDrive().then(render);
        });
        markers[s.id] = { halo, dot };
      }
      markers[s.id].halo.setStyle({ fillColor: c });
      const fx = feuxDe(r)[0], cls = fx ? ` f-${fx.feu}` : "";
      markers[s.id].dot.setIcon(no ? dotIcon(c === EXPLORE_COULEUR ? pal[M.classOf(r.score)] : c, no, "choisi" + cls) : s.explore ? dotIcon(c, s.lettre || "?", "explore" + cls) : dotIcon(c, r.feasible ? r.score : "–", ("simple" + cls).trim()));
      markers[s.id].dot.setZIndexOffset(no ? 1000 - no : 0); const im = markers[s.id].dot.getElement(); if (im) im.setAttribute("aria-label", `${s.name}${no ? `, choix ${no}` : ""}, note ${r.feasible ? r.score : "non calculée"}`);
    });
  }
  function dotIcon(c, label, extra) {
    const sz = /^choisi/.test(extra || "") ? 36 : 26;
    return L.divIcon({
      className: extra ? `dot ${extra}` : "dot", iconSize: [sz, sz], iconAnchor: [sz / 2, sz / 2],
      html: `<span style="background:${c};color:${encre(c)};width:${sz}px;height:${sz}px">${label}</span>`
    });
  }

  // ---------- Réseau : délai maximum par requête (22 nov. 2026) ----------
  // Sans délai, une API qui ne répond pas (ni oui ni non) bloquait tout : essais Chrome du 21 nov., liste des postes jamais
  // affichée (4 h 45, Hub'Eau muet) et bandeau « Pas de réseau » resté 34 à 44 s au retour du réseau (une requête Open-Meteo
  // pendue jusqu'au délai du navigateur). Délais [P] : assez longs pour un réseau faible sur la digue, assez courts pour réessayer.
  // Météo et mer : délais très longs (90 et 60 s). Essais du 21-22 nov. : Open-Meteo a parfois mis 44 s à répondre ; avec 25 puis
  // 40 s, l'appli abandonnait une réponse qui allait arriver. Ces délais ne servent qu'à ne pas rester bloqué pour toujours
  // (requête pendue après une coupure) : l'appli n'attend plus la météo pour s'afficher (dernières prévisions gardées, voir start()).
  const DELAI = { meteo: 90000, mer: 60000, meteoSecours: 30000, vent: 60000, debits: 15000, debitsRef: 20000, houle: 10000, routes: 12000, profondeur: 10000, photos: 15000 };
  async function fetchT(url, ms, opts = {}) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
    try { const r = await fetch(url, { ...opts, signal: ctl.signal }); return { r, j: await r.json() }; } // le délai couvre aussi la lecture
    finally { clearTimeout(t); }
  }
  // Pas de réponse (réseau absent, trop faible, ou délai dépassé) ≠ réponse d'erreur du service.
  const pasDeReponse = e => navigator.onLine === false || e instanceof TypeError || (e && (e.name === "AbortError" || e.name === "TimeoutError"));
  const attendre = ms => new Promise(r => setTimeout(r, ms));
  // Débits, houle et routes : l'appli les attend au plus 8 s avant de s'afficher [P] ; s'ils arrivent après, elle se redessine.
  const ATTENTE_SECONDAIRE = 8000;

  // ---------- Données : météo, mer ----------
  function localKey(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
  const toMin = s => { const t = s.split("T")[1]; return +t.slice(0, 2) * 60 + +t.slice(3, 5); };

  // Météo : deux modèles demandés en une fois à Open-Meteo.
  //  - meteofrance_seamless : AROME (maille ~1,5-2,5 km, 2 jours) puis ARPEGE Europe (~11 km, jusqu'à 4 jours) [S, doc Open-Meteo] ;
  //  - ecmwf_ifs025 : modèle européen ECMWF, pris quand Météo-France s'arrête (jours 4 à 7) et pour juger la fiabilité.
  // Mer : Open-Meteo Marine « best match », qui donne ici les mêmes valeurs que le modèle de vagues MFWAM de Météo-France
  // (vérifié le 18 nov. 2026 en comparant les deux réponses).
  // Jours passés (14 pour la météo depuis le 20 nov. 2026, 7 pour la mer) : pour la pluie des jours d'avant (état des fleuves et de l'eau).
  // lastOk : le dernier essai de téléchargement a-t-il marché ? (sert aux nouveaux essais automatiques et au message du bouton)
  let lastOk = true;
  async function fetchData(force) {
    const cached = LS.get("cp_data2", null);
    if (!force && cached && Date.now() - cached.at < 45 * 60 * 1000) {
      // Prévisions récentes (moins de 45 min) : pas de téléchargement. Correction du 20 nov. 2026 (défaut vu sur l'A55) :
      // si le téléphone se sait hors ligne, on le dit quand même, et lastOk = false pour que le retour du réseau relance la mise à jour.
      if (navigator.onLine === false) {
        lastOk = false;
        banner(`Pas de réseau. J'affiche les prévisions reçues le ${dayName(new Date(cached.at))} à ${hm(new Date(cached.at))}. Nouvel essai automatique dès qu'il revient.`);
      }
      return parseData(cached);
    }
    const U = window.DATA.urls(window.WX_POINTS), base = U.forecast, sUrl = U.marine;
    const getJson = async (url, ms) => { const { j } = await fetchT(url, ms); if (!Array.isArray(j)) throw new Error(j.reason || "réponse inattendue"); return j; };
    try {
      const sP = getJson(sUrl, DELAI.mer);
      sP.catch(() => { }); // si la météo échoue avant, l'échec de la mer n'est pas une « erreur non rattrapée »
      let f, multi = true;
      try { f = await getJson(U.forecastModels, DELAI.meteo); }
      catch (e) {
        if (navigator.onLine === false || e instanceof TypeError) throw e; // pas de réseau du tout : inutile d'essayer le secours
        // Réponse d'erreur, ou trop lente : secours = modèle par défaut d'Open-Meteo (réponse plus petite), délai plus court si c'était la lenteur
        multi = false; f = await getJson(base, pasDeReponse(e) ? DELAI.meteoSecours : DELAI.meteo);
      }
      const raw = { at: Date.now(), f, s: await sP, multi };
      LS.set("cp_data2", raw);
      lastOk = true; banner("");
      return parseData(raw);
    } catch (e) {
      const when = cached ? ` J'affiche les prévisions reçues le ${dayName(new Date(cached.at))} à ${hm(new Date(cached.at))}.` : "";
      lastOk = false;
      // « Failed to fetch » (Chrome) / « NetworkError » (Firefox) / « Load failed » (Safari) = aucune réponse : réseau absent ou trop faible.
      // C'est aussi le cas d'un Wi-Fi connecté sans internet (le téléphone se croit alors en ligne).
      const noNet = pasDeReponse(e); // délai dépassé compris (22 nov. 2026)
      banner((noNet ? "Pas de réseau (ou réseau trop faible). Nouvel essai automatique dès qu'il revient." : `Météo indisponible (${e.message}).`) + when);
      return cached ? parseData(cached) : null;
    }
  }

  const parseData = raw => window.DATA.parse(raw);

  // ---------- Vent au poste (chantier 1, étape 2, 22 nov. 2026) ----------
  // Requête à part (16 postes, vent seulement, voir js/data.js) lancée en même temps que la météo des zones, jamais attendue :
  // l'appli s'affiche avec le vent des zones, puis se redessine quand le vent des postes arrive. Sans réponse : vent de la zone.
  // Gardée sur le téléphone (« cp_vent ») avec la position de chaque poste : un poste déplacé à la main reprend le vent de sa
  // zone jusqu'au téléchargement suivant (le vent gardé n'est plus celui de sa nouvelle position).
  // Vent gardé jusqu'à 6 h plus ancien que la météo des zones [P] : au-delà, la prévision de la zone, plus récente, est prise.
  const VENT_MAX_RETARD = 6 * 3600000;
  const ventSig = () => SPOTS.map(s => `${s.lat.toFixed(4)},${s.lon.toFixed(4)}`).join(";");
  state.ventRaw = LS.get("cp_vent", null);
  async function fetchVent(force) {
    const cached = state.ventRaw;
    if (!force && cached && cached.sig === ventSig() && Date.now() - cached.at < 45 * 60 * 1000) return cached;
    try {
      const { j } = await fetchT(window.DATA.ventUrl(SPOTS), DELAI.vent);
      if (!Array.isArray(j) || j.length !== SPOTS.length) throw new Error("réponse inattendue");
      const raw = { at: Date.now(), ids: SPOTS.map(s => s.id), sig: ventSig(), pos: SPOTS.map(s => [+s.lat.toFixed(4), +s.lon.toFixed(4)]), r: j };
      LS.set("cp_vent", raw);
      state.ventRaw = raw;
      return raw;
    } catch (e) { return cached; } // pas grave : vent des zones
  }
  // Lancée sans être attendue ; redessine seulement si une nouvelle réponse est arrivée.
  function lancerVent(force) {
    const avant = state.ventRaw && state.ventRaw.at;
    return fetchVent(force).then(v => { if (v && v.at !== avant && state.data) render(); }).catch(() => { });
  }
  const ventCache = { key: null, map: {} };
  function ventPoste(spot) {
    const D = state.data, V = state.ventRaw;
    if (!D || !V || D.fetchedAt.getTime() - V.at > VENT_MAX_RETARD) return null;
    const key = `${D.fetchedAt.getTime()}|${V.at}`;
    if (ventCache.key !== key) { ventCache.map = window.DATA.parseVent(V, D.keys); ventCache.key = key; }
    const n = V.ids.indexOf(spot.id);
    if (n < 0 || !V.pos || !V.pos[n] || Math.abs(V.pos[n][0] - spot.lat) > 1e-4 || Math.abs(V.pos[n][1] - spot.lon) > 1e-4) return null; // poste déplacé depuis
    return ventCache.map[spot.id] || null;
  }

  // ---------- Débits des fleuves (Hub'Eau, données Vigicrues) ----------
  // Une station par fleuve (window.RIVERS). Débit horaire des 7 derniers jours. Gardé 30 min sur le téléphone.
  async function fetchFlows(force) {
    const cached = LS.get("cp_flow", null);
    if (!force && cached && Date.now() - cached.at < 30 * 60 * 1000) return withRefs(cached.rivers);
    const since = new Date(Date.now() - 16 * 86400000).toISOString().slice(0, 19); // 16 j : mémoire des crues (couleur de l'eau)
    const refs = await fetchFlowRefs();
    const rivers = {};
    await Promise.all(Object.entries(window.RIVERS).map(async ([key, rv]) => {
      try {
        const url = `https://hubeau.eaufrance.fr/api/v2/hydrometrie/observations_tr?code_entite=${rv.station}&grandeur_hydro=Q&timestep=60&date_debut_obs=${since}&size=500&fields=date_obs,resultat_obs`;
        const { j } = await fetchT(url, DELAI.debits);
        const pts = (j.data || []).map(o => [Date.parse(o.date_obs), o.resultat_obs == null ? null : o.resultat_obs / rv.div]).filter(p => isFinite(p[0]) && p[1] != null).sort((a, b) => a[0] - b[0]);
        if (pts.length >= 6) rivers[key] = { name: rv.name, pts, ref: refs[key] || null };
      } catch (e) { /* station muette : on se rabat sur la pluie */ }
    }));
    // Sans réseau (aucune station n'a répondu) : on garde les derniers débits reçus au lieu de les effacer.
    if (!Object.keys(rivers).length && cached) return withRefs(cached.rivers);
    LS.set("cp_flow", { at: Date.now(), rivers });
    return rivers;
  }
  // ---------- Houle mesurée (bouées Candhis d'Espiguette et de Sète) ----------
  // Rangée toutes les 3 h environ par la tâche GitHub « alertes » dans la branche « donnees » (la clé Candhis ne peut pas être
  // dans l'appli, qui est publique). Gardée sur le téléphone : sans réseau, on affiche la dernière reçue avec son heure.
  const HOULE_URL = "https://raw.githubusercontent.com/nicolasbonini1-commits/Carte-peche/donnees/houle.json";
  async function fetchHoule(force) {
    const cached = LS.get("cp_houle", null);
    if (!force && cached && Date.now() - cached.at < 20 * 60 * 1000) return cached.d;
    try {
      const { r, j: d } = await fetchT(HOULE_URL, DELAI.houle, { cache: "no-store" });
      if (!r.ok) throw new Error("HTTP " + r.status);
      if (!d || !Array.isArray(d.bouees)) throw new Error("réponse inattendue");
      LS.set("cp_houle", { at: Date.now(), d });
      return d;
    } catch (e) { return cached ? cached.d : null; }
  }
  // ---------- Photos satellite des postes (demande de Nico, 4 déc. 2026) ----------
  // Rangées chaque jour par la tâche GitHub « photos » dans la branche « photos » : au plus 2 photos Sentinel-2 par poste,
  // gardées seulement sans nuage (au poste et sur l'image) et de 5 jours au plus (choix de Nico, 4 déc. 11 h 10 : au-delà,
  // la photo ne dit plus l'état de la mer). L'appli refait le tri des 5 jours, au cas où la liste gardée serait ancienne. Liste gardée sur le téléphone ; les images sont gardées par le
  // service worker (sw.js) et téléchargées d'avance quand le réseau répond, pour être vues sans réseau sur la digue.
  // Pour un essai : localStorage « cp_photos_branche » = "essais-photos".
  const PHOTOS_BASE = `https://raw.githubusercontent.com/nicolasbonini1-commits/Carte-peche/${LS.get("cp_photos_branche", "photos")}/`;
  const PHOTOS_JOURS = 5;
  async function fetchPhotos(force) {
    const cached = LS.get("cp_photos", null);
    if (cached) state.photos = cached.d;
    if (!force && cached && Date.now() - cached.at < 6 * 3600 * 1000) return;
    try {
      const { r, j: d } = await fetchT(PHOTOS_BASE + "photos.json", DELAI.photos, { cache: "no-store" });
      if (!r.ok) throw new Error("HTTP " + r.status);
      if (!d || !d.postes) throw new Error("réponse inattendue");
      LS.set("cp_photos", { at: Date.now(), d });
      state.photos = d;
      remplirPhotos();
      // Téléchargement d'avance (une image à la fois ; celles déjà gardées ne coûtent rien)
      for (const l of [d.large || [], ...Object.values(d.postes)]) for (const p of l) { try { await fetch(PHOTOS_BASE + p.fichier); } catch (e) { return; } }
    } catch (e) { /* sans réseau : la liste gardée reste affichée */ }
  }
  // Pourquoi il manque une photo, et quand le satellite repasse (accord de Nico, 30 déc. 2026). Passages et prévision (même
  // orbite tous les 10 jours) calculés par la tâche « photos » ; absents d'une ancienne liste gardée → message simple.
  function passagesPhotos(s, age) {
    const P = state.photos || {}, id = String(s.id), jourDe = j => new Date(j + "T12:00:00");
    const tous = (P.passages && P.passages[id]) || [], vus = tous.filter(p => age({ date: jourDe(p.jour) }) <= PHOTOS_JOURS);
    const dates = l => l.map(p => dayName(jourDe(p.jour))).join(", ");
    const nuages = vus.filter(p => p.etat === "nuages"), hors = vus.filter(p => p.etat === "hors");
    const motif = [nuages.length ? `nuages (${dates(nuages)})` : "", hors.length ? `satellite passé à côté (${dates(hors)})` : ""].filter(Boolean).join(" ; ");
    const connus = new Set(tous.map(p => p.jour)), fait = tous.length ? tous[tous.length - 1].jour : "";
    const j = ((P.prochains && P.prochains[id]) || []).find(d => !connus.has(d) && d > fait && age({ date: jourDe(d) }) <= 1);
    const n = j ? age({ date: jourDe(j) }) : null;
    const prochain = !j ? "" : n > 0 ? ` Passage prévu ${dayName(jourDe(j))} : image pas encore reçue.`
      : ` Prochain passage prévu : ${n === 0 ? "aujourd'hui" : dayName(jourDe(j))} vers midi, photo le soir ou le lendemain si le ciel est dégagé.`;
    return { motif, prochain };
  }
  function renderPhotos(s) {
    const age = p => Math.round((new Date().setHours(0, 0, 0, 0) - new Date(p.date).setHours(0, 0, 0, 0)) / 86400000); // jours du calendrier
    const l0 = state.photos && state.photos.postes ? state.photos.postes[String(s.id)] || [] : null;
    if (l0 === null) return `<details class="volet photos"><summary>📷 Photos satellite</summary><p class="sub">📷 Photos satellite : liste pas encore reçue.</p></details>`;
    const l = l0.filter(p => age(p) <= PHOTOS_JOURS);
    const suite = passagesPhotos(s, age);
    const sans = x => `<details class="volet photos nette"><summary>📷 Photos satellite (pas de photo nette)</summary>${x}</details>`;
    if (!l.length) return suite.motif ? sans(`<p class="sub">📷 Pas de photo satellite nette de ce poste ces ${PHOTOS_JOURS} derniers jours : ${suite.motif}.${suite.prochain}</p>`)
      : sans(`<p class="sub">📷 Pas de photo satellite sans nuage de ce poste ces ${PHOTOS_JOURS} derniers jours.${suite.prochain}</p>`);
    const quand = p => { const t = new Date(p.date), j = age(p);
      return `${dayName(t)} à ${hm(t)} · ${j <= 0 ? "aujourd'hui" : j === 1 ? "hier" : `il y a ${j} j`}`; };
    return `<details class="volet photos nette"><summary>📷 Photos satellite (${l.map(p => dayName(new Date(p.date))).join(", ")})</summary>
      ${l.map((p, k) => `<figure><a href="${esc(PHOTOS_BASE + p.fichier)}" target="_blank" rel="noopener"><img src="${esc(PHOTOS_BASE + p.fichier)}" alt="Photo satellite du poste" loading="lazy"
        onerror="this.closest('figure').querySelector('figcaption').insertAdjacentHTML('beforeend',' · <b>image pas encore gardée sur ce téléphone</b>');this.remove()"></a>
        <figcaption class="sub">${k ? "<b>Avant, pour comparer</b> · " : ""}${quand(p)} · nuages : ${p.nuages_poste} % au poste${p.nuages_photo != null ? `, ${p.nuages_photo} % sur la photo` : ""}${p.coupee ? ` · image coupée (${p.coupee} % manquent) : bord de la bande vue par le satellite` : ""}</figcaption></figure>`).join("")}
      <p class="sub">Point rouge = le poste, jaunes = points autour ; image de 3 km de large. Couleur de l'eau à l'œil : une indication, pas une mesure (l'eau a pu changer depuis). Photo gardée seulement sans nuage, ${PHOTOS_JOURS} jours au plus.${suite.prochain} Contient des données Copernicus Sentinel modifiées (ESA), via Earth Search.</p></details>`;
  }
  // Vue large de la côte (VIIRS, 375 m, chaque jour), en complément de Sentinel-2 (Nico, 30 déc. 2026) : l'image la plus récente
  // et une image antérieure, de 5 jours au plus, où ce poste est visible, pour comparer si la récente est voilée ou incomplète.
  function renderLarge(s) {
    const P = state.photos; if (!P || !P.large || !P.large_bornes) return "";
    const jourDe = p => new Date(p.date + "T12:00:00"), age = p => Math.round((new Date().setHours(0, 0, 0, 0) - jourDe(p).setHours(0, 0, 0, 0)) / 86400000);
    const l = P.large.filter(p => age(p) <= PHOTOS_JOURS).sort((a, b) => b.date.localeCompare(a.date));
    if (!l.length) return `<details class="volet photos"><summary>🌍 Panaches au large (pas d'image)</summary><p class="sub">🌍 Panaches au large : pas d'image assez dégagée ces ${PHOTOS_JOURS} derniers jours.</p></details>`;
    const vu = p => p.visibles.includes(s.id), avant = l.slice(1).find(vu) || l[1];
    const [o, su, e, n] = P.large_bornes, x = (s.lon - o) / (e - o) * 100, y = (n - s.lat) / (n - su) * 100;
    const quand = p => `${dayName(jourDe(p))} (${age(p) <= 0 ? "aujourd'hui" : age(p) === 1 ? "hier" : `il y a ${age(p)} j`})`;
    const vue = (p, titre) => `<figure><a class="vue" href="${esc(PHOTOS_BASE + p.fichier)}" target="_blank" rel="noopener"><img src="${esc(PHOTOS_BASE + p.fichier)}" alt="Vue satellite large de la côte" loading="lazy"
        onerror="this.closest('figure').querySelector('figcaption').insertAdjacentHTML('beforeend',' · <b>image pas encore gardée sur ce téléphone</b>');this.parentNode.remove()"><i style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%"></i></a>
        <figcaption class="sub"><b>${titre}</b> · ${quand(p)} · ${vu(p) ? "côte visible à ce poste" : "nuages ou voile à ce poste"}</figcaption></figure>`;
    return `<details class="volet photos"><summary>🌍 Panaches au large (${dayName(jourDe(l[0]))}${avant ? `, ${dayName(jourDe(avant))}` : ""})</summary>
      ${vue(l[0], "La plus récente")}${avant ? vue(avant, "Avant, pour comparer") : `<p class="sub">Pas d'image antérieure assez dégagée ces ${PHOTOS_JOURS} derniers jours.</p>`}
      <p class="sub">Rond rouge = le poste ; de Valras au Grand Rhône, 140 km. Pour voir les panaches et l'eau chargée au large : trop large (375 m par point) pour voir une digue ou un chenal. Prise en début d'après-midi. VIIRS, satellites NOAA-20 et 21, via NASA GIBS.</p></details>`;
  }
  function remplirPhotos() {
    const box = document.querySelector("#photoBox");
    if (box && state.selected != null) { const s = SPOTS.find(x => x.id === state.selected); if (!s) return;
      const nette = d => d.classList.contains("nette"), avant = box.dataset.poste === String(s.id) ? [...box.querySelectorAll("details.photos")].map(d => [nette(d), d.open]) : []; // nouvelle liste reçue, fiche déjà lue : garder ce que tu as ouvert ou fermé
      box.dataset.poste = s.id; box.innerHTML = renderPhotos(s) + renderLarge(s); box.querySelectorAll("details.photos").forEach(d => { const a = avant.find(a => a[0] === nette(d)); if (a) d.open = a[1]; }); }
  }
  // Note houle sur 5 d'un poste à l'heure i, pour le loup et la dorade (facteur « Mer » de la note).
  function seaNow(spot, i) {
    const c = conditions(spot, i);
    if (c.hsLocal == null) return null;
    const fl = sp => M.score(spot, sp, c).factors.find(f => f.k === "Mer");
    const a = fl("loup"), d = fl("dorade");
    const f1 = v => v.toFixed(1).replace(".", ",");
    const src = c.waveSrc === "mesure" ? `mesurée à la bouée ${c.waveBuoy}` : c.waveSrc === "prévision corrigée" ? `prévue, corrigée par la bouée ${c.waveBuoy}` : "prévue";
    return { loup: a.note, dorade: d.note, hs: c.hsLocal, src: c.waveSrc, falling: c.falling, long: M.seaClass(c.hsLocal, c.period, spot.type).long,
      txt: `houle ~${f1(c.hsLocal)} m au poste (${src}) → loup ${a.note}/5, dorade ${d.note}/5` };
  }
  function renderHoule() {
    const H = state.houle;
    if (!H || !H.bouees.length) return `<h3>Houle mesurée maintenant</h3><p class="sub">Pas encore de mesure reçue des bouées.</p>`;
    const f1 = v => v == null ? "—" : v.toFixed(1).replace(".", ",");
    const rows = H.bouees.map(b => {
      const ms = (b.mesures || []).filter(m => m.h != null);
      if (!ms.length) return `<li><b>${esc(b.nom)}</b> : pas de mesure sur les 48 dernières heures.</li>`;
      const m = ms[ms.length - 1], t = new Date(m.t), age = Math.round((Date.now() - t) / 60000);
      // Prévision Open-Meteo Marine (MFWAM) au même endroit, à l'heure la plus proche de la mesure
      const pv = (b.prevu || []).reduce((a, x) => !a || Math.abs(Date.parse(x.t) - t) < Math.abs(Date.parse(a.t) - t) ? x : a, null);
      const pvOk = pv && Math.abs(Date.parse(pv.t) - t) <= 90 * 60000;
      // Tendance : mesure d'il y a environ 6 h (entre 5 et 7 h) ; seuil ±0,2 m [P]
      const old = ms.filter(x => { const d = (t - Date.parse(x.t)) / 3600000; return d >= 5 && d <= 7; })[0];
      const dh = old ? m.h - old.h : null;
      const tend = dh == null ? "" : ` · sur 6 h : ${dh >= 0.2 ? "en hausse" : dh <= -0.2 ? "en baisse" : "stable"} (${dh >= 0 ? "+" : "−"}${f1(Math.abs(dh))} m)`;
      const ageTxt = age < 90 ? `il y a ${age} min` : `il y a ${Math.round(age / 60)} h`;
      return `<li><b>${esc(b.nom)}</b> <small>(bouée au large, ${b.fond} m de fond)</small> : <b>${f1(m.h)} m</b> mesurés ${dayName(t)} à ${hm(t)} (${ageTxt}${age > 180 ? ", mesure ancienne" : ""})
        · vagues max ${f1(m.hmax)} m${m.dir != null ? " · de " + M.compass(m.dir) : ""}${m.per != null ? " · " + Math.round(m.per) + " s" : ""}${m.sst != null ? " · eau " + f1(m.sst) + " °C" : ""}
        <br><small>Prévu à cette heure au même endroit : ${pvOk ? f1(pv.h) + " m" : "—"}${tend}</small></li>`;
    }).join("");
    const g = new Date(H.genere);
    // Effet sur la pêche, poste par poste, avec la houle de maintenant (même facteur « Mer » que la note du poste)
    const iNow = state.data ? state.data.times.findIndex(t => t.getTime() > Date.now() - 1800000) : -1;
    const effet = iNow < 0 ? "" : H.bouees.map(b => {
      const list = SPOTS.filter(s => M.buoyFor(s) === b.camp && classe(s)).map(s => ({ s, n: seaNow(s, iNow) })).filter(x => x.n);
      if (!list.length) return "";
      const lo = Math.min(...list.map(x => Math.min(x.n.loup, x.n.dorade))), hi = Math.max(...list.map(x => Math.max(x.n.loup, x.n.dorade)));
      const src = list[0].n.src === "mesure" ? "mesurée" : list[0].n.src === "prévision corrigée" ? "prévue, corrigée par la bouée" : "prévue (pas de mesure récente)";
      return `<details class="houle-effet"><summary><b>Effet sur la pêche, postes de la bouée ${esc(b.nom)}</b> : de ${lo} à ${hi}/5 (houle ${src})</summary>
        <div class="defile" data-defile tabindex="0" role="group" aria-label="Effet de la houle par poste"><table><thead><tr><th>Poste</th><th>Houle au poste</th><th>Loup</th><th>Dorade</th></tr></thead><tbody>${list.map(x =>
          `<tr><td>${x.s.id}. ${esc(x.s.name)}</td><td>${f1(x.n.hs)} m${x.n.long ? " · houle longue" : ""}${x.n.falling ? " · retombe" : ""}</td><td><b>${x.n.loup}/5</b></td><td><b>${x.n.dorade}/5</b></td></tr>`).join("")}</tbody></table></div></details>`;
    }).join("");
    return `<h3>Houle mesurée maintenant</h3><ul class="rivers">${rows}</ul>${effet}
      <p class="sub">Note sur 5 = effet de la seule houle sur la pêche à ce poste (5 idéale, 3 moyenne, 1 très défavorable, 0 à éviter), selon le type de poste
      et la direction de la houle ; c'est le facteur « Mer » de la note du poste, pas une note en plus. Grille de départ [P], à caler avec ton carnet.</p>
      <p class="sub">Mesure : bouées CANDHIS – Cerema (Licence Ouverte), une mesure toutes les 30 min, relevées par la tâche « alertes » (dernier relevé ${dayName(g)} à ${hm(g)}).
      Hauteur H1/3, comparable à la houle prévue. Heure des mesures lue en heure UTC, à vérifier.</p>`;
  }

  // Débit habituel de chaque mois : médiane des débits moyens mensuels mesurés depuis 1990 (Hub'Eau, obs_elab QmM).
  // Gardé 30 jours sur le téléphone (ça ne change presque pas).
  // Correctif du 25 nov. 2026 (audit, bogue 1) : avant, la liste était gardée 30 jours dès qu'UN fleuve avait répondu ;
  // un fleuve muet au mauvais moment restait sans débit habituel pendant 30 jours (crue non comptée, « Pêchable ? » indisponible).
  // Maintenant : un fleuve manquant est redemandé à chaque mise à jour des débits (toutes les 30 min au plus), les autres
  // sont gardés ; une liste de plus de 30 jours est redemandée en entier, en gardant l'ancienne valeur d'un fleuve qui ne répond pas.
  async function fetchFlowRefs() {
    const keys = Object.keys(window.RIVERS);
    const cached = LS.get("cp_qref", null);
    const old = (cached && cached.refs) || {};
    const fresh = !!cached && Date.now() - cached.at < 30 * 86400000;
    const missing = keys.filter(k => !old[k]);
    if (fresh && !missing.length) return old;
    const ask = fresh ? missing : keys;
    const refs = Object.assign({}, old);
    let got = 0;
    await Promise.all(ask.map(async key => {
      const rv = window.RIVERS[key];
      try {
        const url = `https://hubeau.eaufrance.fr/api/v2/hydrometrie/obs_elab?code_entite=${rv.station}&grandeur_hydro_elab=QmM&date_debut_obs_elab=1990-01-01&size=1000&fields=date_obs_elab,resultat_obs_elab`;
        const { j } = await fetchT(url, DELAI.debitsRef);
        const byM = {};
        (j.data || []).forEach(o => { if (o.resultat_obs_elab == null) return; const m = +o.date_obs_elab.slice(5, 7); (byM[m] = byM[m] || []).push(o.resultat_obs_elab / rv.div); });
        const med = v => { const s = v.slice().sort((a, b) => a - b), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
        const r = {}; Object.entries(byM).forEach(([m, v]) => { if (v.length >= 5) r[m] = { q: med(v), years: v.length }; });
        if (Object.keys(r).length) { refs[key] = r; got++; }
      } catch (e) { }
    }));
    // Date de la liste : inchangée si on n'a fait que compléter une liste récente ; remise à maintenant si une liste
    // ancienne a été rafraîchie (au moins un fleuve a répondu).
    if (got) LS.set("cp_qref", { at: fresh ? cached.at : Date.now(), refs });
    return refs;
  }
  // Débits habituels déjà rangés dans le téléphone (sans réseau) : pour les rattacher aux débits gardés en mémoire.
  const storedRefs = () => { const c = LS.get("cp_qref", null); return (c && c.refs) || {}; };
  // Débits gardés : on leur rattache les débits habituels du moment (avant le 25 nov., ceux du jour de la sauvegarde restaient figés).
  function withRefs(rivers) { const R = storedRefs(); Object.keys(rivers || {}).forEach(k => { rivers[k].ref = R[k] || null; }); return rivers || {}; }
  // Fleuves dont on a le débit du jour mais pas le débit habituel (affiché dans la ligne du bas, les fleuves et « Pêchable ? »).
  const refMissing = () => Object.keys(state.flows || {}).filter(k => !state.flows[k].ref);
  // État du fleuve à l'heure t : débit à ce moment (ou le dernier mesuré si t est dans les 36 h à venir).
  function flowAt(key, t) {
    const r = state.flows && state.flows[key]; if (!r) return null;
    const pts = r.pts, last = pts[pts.length - 1], ms = t.getTime();
    let k = -1;
    if (ms >= last[0]) { if (ms - last[0] > 36 * 3600000) return null; k = pts.length - 1; }
    else { if (ms < pts[0][0]) return null; k = pts.findIndex(p => p[0] >= ms); }
    const q = pts[k][1];
    const ago = pts.findIndex(p => p[0] >= pts[k][0] - 6 * 3600000);
    const q6 = pts[Math.max(0, ago)][1];
    const ref = r.ref && r.ref[t.getMonth() + 1];
    return { name: r.name, q, ref: ref ? ref.q : null, refYears: ref ? ref.years : 0, month: t.getMonth() + 1,
      ratio: ref && ref.q > 0 ? q / ref.q : null, trend: q6 > 0 ? (q - q6) / q6 : 0, at: new Date(pts[k][0]) };
  }

  // Mémoire du débit pour la couleur de l'eau (model.js, section 2 bis) : débit moyen de chaque jour (heure de Paris),
  // rapporté au débit habituel du mois, puis max sur 15 jours de rapport × e^(−jours/τ), en partant de la veille.
  // Les jours sans mesure (à venir) sont sautés : l'effet d'une crue continue de baisser dans la prévision.
  const memCache = {};
  function riverMem(key, t) {
    const r = state.flows && state.flows[key], R = M.TURB.rivers[key];
    if (!r || !r.ref || !R) return null;
    const ck = `${key}|${r.pts.length}|${r.pts[r.pts.length - 1][0]}|${localKey(t)}`;
    if (ck in memCache) return memCache[ck];
    const days = {};
    for (const [ms, q] of r.pts) { const k = localKey(new Date(ms)); (days[k] = days[k] || []).push(q); }
    let mem = 1;
    for (let lag = 0; lag < 15; lag++) {
      const d = new Date(t); d.setDate(d.getDate() - 1 - lag);
      const qs = days[localKey(d)], ref = r.ref[d.getMonth() + 1];
      if (!qs || qs.length < 6 || !ref || !(ref.q > 0)) continue;
      const ratio = qs.reduce((a, b) => a + b, 0) / qs.length / ref.q;
      mem = Math.max(mem, ratio * Math.exp(-lag / R.tau));
    }
    return (memCache[ck] = mem);
  }

  // « Pêchable ? » (model.js, section 2 ter) pour un poste et une heure : débit du Vidourle le jour visé, la veille et l'avant-veille.
  // Jour à venir : en plus, si la pluie prévue sur le bassin annonce une crue (même règle que la note), on le signale.
  function pechableAt(spot, t) {
    if (!M.PECHABLE.spots[spot.id]) return null;
    const r = state.flows && state.flows[M.PECHABLE.river];
    const days = r ? M.riverDays(r.pts, r.ref, t, new Date()) : null;
    const p = M.pechable(spot, days);
    // Débit du jour reçu mais débit habituel manquant : ce n'est pas un manque de réseau (correctif du 25 nov. 2026).
    if (p && p.v == null && r && !r.ref) p.why = "débit habituel du Vidourle pas encore reçu : nouvel essai à la prochaine mise à jour des débits.";
    if (p && days) p.days = days.map(x => x ? +x.ratio.toFixed(2) : null); // Vidourle ÷ normale : jour visé, veille, avant-veille
    if (p && localKey(t) > localKey(new Date()) && state.data) {
      const i = state.data.times.findIndex(x => Math.abs(x - t) < 1800001);
      if (i >= 0) { const lv = M.riverLevel(conditions(spot, i)); if (lv.src === "pluie" && lv.level >= 2) p.rain = true; }
    }
    return p;
  }
  function pechableHtml(spot, t) {
    const p = pechableAt(spot, t); if (!p) return "";
    const when = localKey(t) === localKey(new Date()) ? "aujourd'hui" : dayName(t);
    const tag = p.v ? `<span class="pe pe-${p.v}">${p.v}</span>` : `<span class="pe">?</span>`;
    return `<p class="pe-line"><b>Pêchable ?</b> ${tag} <small>(${esc(M.PECHABLE.spots[spot.id])}, ${when})</small></p>
      <p class="sub">${esc(p.why)}${p.partial && p.v ? " Débit de ce jour pas encore mesuré : à revérifier le jour même." : ""}${p.rain ? " Fortes pluies prévues sur le bassin : le Vidourle peut monter d'ici là." : ""}</p>`;
  }
  const waterHelp = () => `<details class="volet"><summary>Que veut dire chaque couleur d'eau ?</summary><ul>${M.WATER_TXT.map(([k, v]) => `<li><b>${k}</b> : ${v}</li>`).join("")}</ul></details>`;

  // ---------- Relevé « Je suis sur place » (ajout du 20 nov. 2026) ----------
  // 3 réponses en gros boutons. Gardé sur le téléphone (marche sans réseau), avec les estimations de l'appli au même moment,
  // pour comparer plus tard (par Claude, depuis les tickets GitHub ; pas de tableau dans l'appli, à la demande de Nico).
  const REL = {
    eau: { label: "Eau", opts: ["claire", "piquée", "teintée", "marron"] },
    mer: { label: "Mer", opts: ["calme", "agitée", "forte"] },
    pechable: { label: "Pêchable", opts: ["oui", "non"] }
  };
  state.releves = LS.get("cp_releves", []);
  const saveReleves = () => LS.set("cp_releves", state.releves);
  // Bouée la plus proche : Espiguette pour les postes à l'est de 3,95° E (1 à 11), Sète pour les autres (même règle que la note houle d'essai).
  function lastWave(spot) {
    const H = state.houle; if (!H || !H.bouees) return null;
    const b = H.bouees.find(x => x.camp === (spot.lon >= 3.95 ? "03001" : "03404")); if (!b) return null;
    const ms = (b.mesures || []).filter(m => m.h != null); if (!ms.length) return null;
    const m = ms[ms.length - 1];
    return { bouee: b.nom, h: m.h, per: m.per ?? null, dir: m.dir ?? null, age_min: Math.round((Date.now() - Date.parse(m.t)) / 60000) };
  }
  // Estimations de l'appli pour ce poste à cette heure (données gardées sur le téléphone : marche sans réseau).
  function estimates(spot, t) {
    const out = { meteo_du: state.data ? state.data.fetchedAt.toISOString() : null };
    const p = pechableAt(spot, t);
    if (p) { out.pechable = p.v; out.vidourle_3j = p.days || null; } // explication non recopiée : recalculable depuis les 3 rapports
    const ratio = k => { const f = flowAt(k, t); return f && f.ratio != null ? +f.ratio.toFixed(2) : null; };
    out.debits = { rhone: ratio("rhone"), vidourle: ratio("vidourle"), lez: ratio("lez") };
    out.houle_mesuree = lastWave(spot);
    const i = state.data ? state.data.times.findIndex(x => Math.abs(x - t) < 1800001) : -1;
    if (i < 0) return out;
    const c = conditions(spot, i);
    Object.assign(out, {
      eau: c.turb ? c.turb.cls : null, fnu: c.turb ? +c.turb.fnu.toFixed(1) : null,
      mer: M.seaState(c.hsLocal), houle_poste: c.hsLocal != null ? +c.hsLocal.toFixed(2) : null, houle_large: c.hsOff ?? null,
      periode: c.period ?? null, retombe: c.falling, vent: Math.round(c.wind), rafales: Math.round(c.gust), vent_dir: Math.round(c.windDir), vent_source: c.windSrc,
      note_loup: M.score(spot, "loup", c).score, note_dorade: M.score(spot, "dorade", c).score, scenario: M.scenario(c)
    });
    return out;
  }
  function renderReleveBox(spot) {
    const box = $("#releveBox"), pick = state.relPick;
    box.innerHTML = `<p class="sub">Touche ce que tu vois. Une rangée laissée vide = pas regardé.</p>` +
      Object.entries(REL).map(([k, R]) => `<div class="rel-row"><b>${R.label}</b><div class="choices c${R.opts.length}">` +
        R.opts.map(o => `<button type="button" class="choice${pick[k] === o ? " on" : ""}" data-rel="${k}" data-val="${o}">${o}</button>`).join("") + `</div></div>`).join("") +
      `<div class="row"><button type="button" class="btn primary" id="relSave">Enregistrer</button><button type="button" class="btn" id="relCancel">Fermer</button></div>`;
    box.querySelectorAll("[data-rel]").forEach(b => b.onclick = () => {
      pick[b.dataset.rel] = pick[b.dataset.rel] === b.dataset.val ? null : b.dataset.val; // re-toucher = effacer
      renderReleveBox(spot);
    });
    $("#relCancel").onclick = () => { box.hidden = true; };
    $("#relSave").onclick = () => {
      if (!pick.eau && !pick.mer && !pick.pechable) return toast("Touche au moins une réponse");
      const now = new Date();
      const rel = { v: 1, id: now.getTime(), t: now.toISOString(), poste: spot.id, nom: spot.name,
        vu: { eau: pick.eau || null, mer: pick.mer || null, pechable: pick.pechable || null }, appli: estimates(spot, now), envoye: null };
      state.releves.unshift(rel); saveReleves();
      box.innerHTML = `<p><b>Relevé enregistré à ${hm(now)}</b> sur ce téléphone.</p>
        <div class="row"><button type="button" class="btn primary" id="relLog">Noter ma sortie ici</button><button type="button" class="link" id="relUndo">Annuler ce relevé</button></div>`;
      $("#relLog").onclick = () => { closeSheet(); prefillCarnet(rel); };
      $("#relUndo").onclick = () => { state.releves = state.releves.filter(x => x.id !== rel.id); saveReleves(); box.hidden = true; renderReleves(); toast("Relevé annulé"); };
      renderReleves();
    };
  }
  // Pré-remplit « Noter une sortie » avec le relevé : poste, date, heure, couleur de l'eau, et une ligne de notes.
  const WATER_CARNET = { claire: "claire", "piquée": "piquée", "teintée": "teintée", marron: "très chargée" };
  function prefillCarnet(rel) {
    showView("carnet");
    const t = new Date(rel.t);
    $("#fSpot").value = rel.poste; $("#fDate").value = localKey(t); $("#fStart").value = `${pad(t.getHours())}:${pad(t.getMinutes())}`;
    if (rel.vu.eau) $("#fPlus").open = true; // pour que la couleur de l'eau pré-remplie se voie
    if (rel.vu.eau) $("#fWater").value = WATER_CARNET[rel.vu.eau];
    const line = `Sur place à ${hm(t)} : ${[rel.vu.mer ? "mer " + rel.vu.mer : "", rel.vu.pechable ? "pêchable : " + rel.vu.pechable : ""].filter(Boolean).join(", ")}.`;
    if (!$("#fNotes").value.trim() && (rel.vu.mer || rel.vu.pechable)) $("#fNotes").value = line;
    state.relLink = rel.id;
    $("#prefillNote").textContent = `Pré-rempli avec ton relevé de ${hm(t)}. Complète durée, prises et leurre.`;
    $("#prefillNote").hidden = false;
  }
  // Relevé de moins de 12 h sur ce poste (pour « Noter une sortie ici »).
  const recentReleve = id => state.releves.find(r => r.poste === id && Date.now() - r.id < 12 * 3600000);

  // ---------- « Envoyer mes relevés » : ticket GitHub pré-rempli (aucune clé dans la page) ----------
  // L'appli ouvre la page « nouveau ticket » du dépôt avec le titre et le texte déjà écrits ; Nico touche « Submit new issue »
  // (il est connecté à GitHub dans Chrome). Le dépôt est public : le ticket aussi (poste, heure, ce qui a été vu ; ni position ni prises).
  const ISSUE_URL = "https://github.com/nicolasbonini1-commits/Carte-peche/issues/new";
  // Au-delà, GitHub refuse l'adresse. Essai du 20 nov. 2026 (tâche essai-releves, sans compte, donc avec le passage par la page
  // de connexion) : 2500 à 4000 caractères acceptés (2 fois chacun), 5000, 6000 et 8000 refusés (erreur 500).
  // Plus long = plusieurs tickets : environ 2 relevés par ticket.
  const MAX_URL = 4000;
  // Sortie du carnet liée au relevé (touches et prises, accord de Nico le 20 nov. à 12 h 33) : pour confronter la règle à la pêche.
  function pecheOf(r) {
    const e = state.carnet.find(x => x.releveId === r.id); if (!e) return null;
    return { duree_h: e.dur, loups: e.nLoup, dorades: e.nDorade, touches: e.bites, taille_max: e.maxSize || null };
  }
  function releveLine(r) {
    const t = new Date(r.t), a = r.appli || {}, f = v => v == null ? "?" : String(v).replace(".", ",");
    const pe = pecheOf(r);
    const vu = ["eau " + (r.vu.eau || "?"), "mer " + (r.vu.mer || "?"), "pêchable " + (r.vu.pechable || "?")].join(", ");
    const ap = [a.eau ? `eau ${a.eau} (${f(a.fnu)} FNU)` : "", a.pechable !== undefined ? `pêchable ${a.pechable || "?"}` : "",
      a.mer ? `mer ${a.mer} (${f(a.houle_poste)} m au poste)` : "", a.houle_mesuree ? `bouée ${a.houle_mesuree.bouee} ${f(a.houle_mesuree.h)} m` : "",
      a.vent != null ? `vent ${a.vent} km/h ${M.compass(a.vent_dir)}` : ""].filter(Boolean).join(", ");
    const pc = pe ? ` — pêche : ${pe.loups} loup(s), ${pe.dorades} dorade(s), ${pe.touches == null ? "touches pas comptées" : pe.touches + " touche(s)"} en ${f(pe.duree_h)} h` : " — pêche : pas encore notée";
    return `- ${dayName(t)} ${hm(t)} · ${r.nom} (${r.poste}) — vu : ${vu} — appli : ${ap || "pas de données"}${pc}`;
  }
  function issueFor(list) {
    const d = new Date(list[0].t); // list : du plus ancien au plus récent
    const title = `Relevés sur place : ${dayName(d)}${list.length > 1 ? ` (${list.length})` : ""}`;
    const body = `Relevés « Je suis sur place » envoyés depuis l'appli (${list.length}).\n\n${list.map(releveLine).join("\n")}\n\n` +
      "<details><summary>Données (pour Claude)</summary>\n\n```json\n" + JSON.stringify(list.map(({ envoye, nom, ...r }) => ({ ...r, peche: pecheOf(r) }))) + "\n```\n</details>\n";
    return `${ISSUE_URL}?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
  }
  function renderReleves() {
    const box = $("#relevesBox"); if (!box) return;
    const todo = state.releves.filter(r => !r.envoye);
    box.innerHTML = `<h3 class="nomt">Mes relevés sur place</h3>
      <p class="sub">${state.releves.length} relevé(s) sur ce téléphone${todo.length ? `, <b>${todo.length} à envoyer</b>` : ", tous envoyés"}.
      Ils partent dans un ticket du dépôt GitHub (public) : poste, heure, ce que tu as vu, les estimations de l'appli et, si tu as noté la sortie, touches et prises ; jamais ta position.</p>
      <div class="row"><button type="button" class="btn${todo.length ? " primary" : ""}" id="sendBtn"${todo.length ? "" : " disabled"}>Envoyer mes relevés</button></div>
      <div id="sendConfirm" hidden></div>`;
    $("#sendBtn").onclick = sendReleves;
  }
  function sendReleves() {
    const todo = state.releves.filter(r => !r.envoye).reverse(); // du plus ancien au plus récent
    if (!todo.length) return;
    if (navigator.onLine === false) return toast("Pas de réseau : tes relevés restent sur le téléphone. Réessaie quand il revient.");
    const batch = [];
    for (const r of todo) { if (batch.length && issueFor(batch.concat(r)).length > MAX_URL) break; batch.push(r); }
    const url = issueFor(batch);
    window.open(url, "_blank", "noopener");
    const rest = todo.length - batch.length;
    const c = $("#sendConfirm"); c.hidden = false;
    c.innerHTML = `<p>GitHub s'ouvre avec ${batch.length} relevé(s) déjà écrits : touche <b>« Submit new issue »</b>, puis reviens ici.${rest ? ` Il en restera ${rest} pour un 2e ticket.` : ""}</p>
      <div class="row"><button type="button" class="btn primary" id="sentYes">C'est envoyé</button><button type="button" class="btn" id="sentNo">Pas encore</button></div>`;
    $("#sentYes").onclick = () => { const at = new Date().toISOString(), ids = new Set(batch.map(r => r.id)); state.releves.forEach(r => { if (ids.has(r.id)) r.envoye = at; }); saveReleves(); renderReleves(); toast("Relevés marqués comme envoyés"); };
    $("#sentNo").onclick = () => { c.hidden = true; };
  }

  // ---------- Temps de route (OSRM) ----------
  async function computeDrive() {
    const o = state.origin;
    const sig = `${o.lat.toFixed(3)},${o.lon.toFixed(3)}|` + SPOTS.map(s => `${s.lat.toFixed(3)},${s.lon.toFixed(3)}`).join(";");
    // Temps OSRM déjà calculés pour ces positions : gardés. Une estimation (OSRM injoignable) est recalculée à la prochaine ouverture
    // (22 nov. 2026 : avant, elle restait gardée tant que les postes et le départ ne changeaient pas).
    if (state.drive && state.drive.sig === sig && state.drive.src === "OSRM") return;
    // Poste avec parking (point à explorer) : route jusqu'au parking, puis marche_min minutes de piste et de marche (au lieu de + 10 min).
    const dest = s => s.parking || s, apres = s => s.marche_min ?? 10;
    const coords = [`${o.lon},${o.lat}`].concat(SPOTS.map(s => `${dest(s).lon},${dest(s).lat}`)).join(";");
    let mins = {}, src = "OSRM";
    try {
      const { j } = await fetchT(`https://router.project-osrm.org/table/v1/driving/${coords}?sources=0&annotations=duration`, DELAI.routes);
      SPOTS.forEach((s, k) => { mins[s.id] = Math.round(j.durations[0][k + 1] / 60) + apres(s); }); // +10 min : se garer et marcher
    } catch (e) {
      src = "estimation";
      SPOTS.forEach(s => { const km = haversine(o.lat, o.lon, dest(s).lat, dest(s).lon) * 1.35; mins[s.id] = Math.round(km / 65 * 60) + apres(s); });
    }
    state.drive = { sig, mins, src };
    LS.set("cp_drive", state.drive);
  }
  function haversine(a, b, c, d) {
    const R = 6371, r = x => x * Math.PI / 180;
    const x = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  }

  // Zone météo du poste ; W en secours si les prévisions gardées sur le téléphone datent d'avant les zones S et A (21 déc. 2026).
  const zoneOf = spot => state.data.F[spot.zone] && state.data.S[spot.zone] ? spot.zone : "W";

  // Séries de pluie calculées une seule fois par zone et par bassin (sommes 72 h / 7 j, indice de pluie antérieure).
  const rainCache = {};
  function rainSeries(spot) {
    const D = state.data, key = `${D.fetchedAt.getTime()}|${zoneOf(spot)}|${spot.river}`;
    if (rainCache[key]) return rainCache[key];
    const coast = D.F[zoneOf(spot)].rain;
    const basin = { vidourle: D.F.RV, lez: D.F.RL, herault: D.F.RH, orb: D.F.RO }[spot.river] || null;
    const mx = basin ? coast.map((v, k) => Math.max(v || 0, basin.rain[k] || 0)) : coast;
    const n = mx.length, s72 = new Array(n), s168 = new Array(n), api = new Array(n), apiCoast = new Array(n);
    const kh = Math.pow(M.API_K, 1 / 24);
    // Bassin (état du fleuve quand le débit manque, seuils 20 / 50 / 100 mm [P]) : calcul inchangé, il repart de zéro
    // 7 jours avant aujourd'hui comme avant le 20 nov. 2026 ; seule la côte (couleur de l'eau) profite des 14 jours.
    const off = Math.max(0, n - 14 * 24); // 7 j passés + 7 j de prévision ; 0 si les prévisions gardées datent d'avant (7 j passés)
    let a = 0, ac = 0;
    for (let i = 0; i < n; i++) {
      if (i === off) a = 0;
      a = a * kh + (mx[i] || 0); ac = ac * kh + (coast[i] || 0);   // indice de pluie, décroissance continue
      api[i] = a; apiCoast[i] = ac;
      s72[i] = M.rainSum(mx, i, 72); s168[i] = M.rainSum(mx, i, 168);
    }
    return (rainCache[key] = { s72, s168, api, apiCoast });
  }

  // ---------- Houle au large heure par heure : mesure de la bouée la plus proche, sinon prévision (corrigée si possible) ----------
  // Calculée une fois par bouée et par zone de prévision, à chaque nouvelle prévision ou nouveau relevé des bouées.
  const waveCache = {};
  function offshoreSeries(spot) {
    const D = state.data, H = state.houle, camp = M.buoyFor(spot);
    const key = `${D.fetchedAt.getTime()}|${H ? H.genere : "-"}|${camp}|${zoneOf(spot)}`;
    if (waveCache[key]) return waveCache[key];
    const S = D.S[zoneOf(spot)], b = H && H.bouees ? H.bouees.find(x => x.camp === camp) : null;
    return (waveCache[key] = D.times.map((t, k) => M.offshoreWave(b, t.getTime(), { hs: S.hs[k], dir: S.dir[k], per: S.per[k] })));
  }

  // ---------- Conditions à un poste et à une heure ----------
  function conditions(spot, i) {
    const D = state.data, z = zoneOf(spot);
    const F = D.F[z], S = D.S[z];
    const W = offshoreSeries(spot);
    const hsAt = k => k >= 0 && W[k].hs != null ? M.localWave(spot, W[k].hs, W[k].dir) : null;
    const hsLocal = hsAt(i), w = W[i];
    let maxPast = 0;
    for (let k = Math.max(0, i - 36); k < i; k++) { const v = hsAt(k); if (v != null && v > maxPast) maxPast = v; }
    const falling = hsLocal != null && maxPast >= 1.0 && hsLocal <= 0.65 * maxPast && hsLocal < 1.2;
    // Couleur de l'eau : houle max des 48 h au poste, vent moyen des 24 h, mémoire des 3 fleuves.
    let hsmax48 = hsLocal ?? 0, ws = 0, nw = 0;
    for (let k = Math.max(0, i - 48); k < i; k++) { const v = hsAt(k); if (v != null && v > hsmax48) hsmax48 = v; }
    for (let k = Math.max(0, i - 24); k <= i; k++) if (F.wind[k] != null) { ws += F.wind[k]; nw++; }
    // Pluie : sur la côte (zone du poste) et, pour les postes de fleuve, sur le bassin versant.
    const R = rainSeries(spot);
    const rain72 = R.s72[i], rain7 = R.s168[i], apiCoast = R.apiCoast[i], apiBasin = R.api[i];
    const mem = {}; for (const r of Object.keys(M.TURB.rivers)) mem[r] = riverMem(r, D.times[i]);
    // + pluie des jours d'avant sur la côte (indice de pluie antérieure, ajout du 20 nov. 2026, accord de Nico à 12 h 33)
    // Fleuves qui comptent pour ce poste mais dont le débit habituel manque : leur crue n'est pas comptée, on le dit (25 nov. 2026).
    const noRef = Object.keys(M.TURB.rivers).filter(r => M.TURB.rivers[r].k[spot.id] && state.flows && state.flows[r] && !state.flows[r].ref);
    const turb = M.turbidity(spot, { hs: hsLocal, hsmax48, ws24: nw ? ws / nw : 0, mem, api: apiCoast, noRef });
    const prev = hsAt(i - 6);
    const rising = hsLocal != null && prev != null && hsLocal > prev + 0.2;
    const flow = spot.river ? flowAt(spot.river, D.times[i]) : null;
    let sst = S.sst[i];
    if (sst == null) for (const zz of ["C", "W", "E"]) if (D.S[zz].sst[i] != null) { sst = D.S[zz].sst[i]; break; }
    const t = D.times[i];
    const sun = D.sun[localKey(t)] || { rise: 450, set: 1035 };
    const light = M.lightPeriod(t.getHours() * 60 + t.getMinutes(), sun.rise, sun.set);
    const moon = M.moon(t);
    const cloud = F.cloud[i] ?? 0;
    // Vent : celui du poste s'il est là pour cette heure, sinon celui de la zone (22 nov. 2026). La couleur de l'eau garde
    // le vent moyen de la zone sur 24 h (ws24 ci-dessus) : son calage (R² 0,654) a été fait avec le vent des zones.
    const VP = ventPoste(spot), auPoste = !!(VP && VP.wind[i] != null);
    const wind = auPoste ? VP.wind[i] : F.wind[i] ?? 0, windDir = auPoste ? VP.dir[i] : F.dir[i] ?? 0;
    const gust = auPoste ? (VP.gust[i] ?? F.gust[i] ?? 0) : F.gust[i] ?? 0;
    return {
      spot, month: t.getMonth() + 1, light, cloud, moon,
      darkNight: moon.illum < 0.35 || cloud >= 70,
      wind, windDir, gust, windSrc: auPoste ? "poste" : "zone",
      onshore: M.onshore(spot, wind, windDir),
      crue: Object.fromEntries(Object.keys(M.TURB.rivers).map(r => [r, crueRecente(r, t)])), gustMax: Math.max(gust, (D.alt && D.alt[z] && D.alt[z].gust && D.alt[z].gust[i]) || 0), temp: F.temp ? F.temp[i] ?? null : null, hsLocal, hsOff: w.hs, waveDir: w.dir, period: w.per, waveSrc: w.src, waveBuoy: w.buoy, waveRatio: w.ratio, waveAt: w.at, falling, rising, rain72, rain7, apiCoast, apiBasin, flow, sst, turb,
      future: D.times[i].getTime() > Date.now() + 3 * 3600000
    };
  }

  // Crue récente pour le feu orange : plus fort débit moyen journalier des 4 derniers jours connus, rapporté au débit habituel du mois.
  const crueCache = {};
  function crueRecente(key, t) {
    const r = state.flows && state.flows[key]; if (!r || !r.ref) return null;
    const ck = `${key}|${r.pts.length}|${r.pts[r.pts.length - 1][0]}|${localKey(t)}`; if (ck in crueCache) return crueCache[ck];
    const days = {}; for (const [ms, q] of r.pts) { const k = localKey(new Date(ms)); (days[k] = days[k] || []).push(q); }
    let max = 0;
    for (let lag = 0; lag <= 4; lag++) { const d = new Date(t); d.setDate(d.getDate() - lag); const qs = days[localKey(d)], ref = r.ref[d.getMonth() + 1];
      if (qs && qs.length >= 6 && ref && ref.q > 0) max = Math.max(max, qs.reduce((a, b) => a + b, 0) / qs.length / ref.q); }
    return (crueCache[ck] = max);
  }

  // Facteur « Carnet » (nouvelle formule du 25 nov. 2026, voir M.learnCarnet) : calculé une fois par carnet et par espèce.
  // Note du modèle à chaque sortie : celle gardée dans la sortie (snapshot), sinon la moyenne des sorties qui en ont une,
  // sinon 0,5 (aucune note connue : une valeur commune à toutes les sorties ne change rien au calcul « observé / attendu »).
  const learnCache = {};
  function learnFor(spot, species, p) {
    const sorties = state.carnet.filter(e => e.species === species || e.species === "les deux");
    if (!sorties.some(e => e.spotId === spot.id)) return { n: 0, k: 0, factor: 1 };
    // Les relevés comptent dans la clé : « pêchable : non » sur place écarte la sortie liée (réglage du 25 nov., voir M.learnCarnet).
    const key = `${species}|${state.carnet.map(e => e.id).join(",")}|${state.releves.map(r => r.id + (r.vu && r.vu.pechable || "")).join(",")}`;
    if (!learnCache[key]) {
      const note = e => { const s = e.snapshot; const v = s && (species === "loup" ? s.scoreLoup : s.scoreDorade); return v != null ? M.clamp(v / 100, 0.05, 1) : null; };
      const connues = sorties.map(note).filter(v => v != null);
      const moy = connues.length ? connues.reduce((a, b) => a + b, 0) / connues.length : null;
      // Sortie écartée : relevé lié « pêchable : non », ou moins d'1 h de pêche (durée absente ou 0 = inconnue → comptée).
      const ecart = e => { const r = e.releveId && state.releves.find(x => x.id === e.releveId);
        return r && r.vu && r.vu.pechable === "non" ? "eau" : (e.dur > 0 && e.dur < M.CARNET_DUR_MIN ? "duree" : null); };
      learnCache[key] = M.learnCarnet(sorties.map(e => ({ spotId: e.spotId, ok: (species === "loup" ? e.nLoup : e.nDorade) > 0,
        p: note(e) ?? moy ?? 0.5, ecart: ecart(e) })));
    }
    const L = learnCache[key], x = L.per[spot.id];
    return { n: x.n, k: x.k, factor: x.factor, attendu: x.attendu, nTot: L.n, kTot: L.k, compte: x.compte, min: L.min,
      ecart: x.ecart, ecartEau: x.ecartEau, ecartDuree: x.ecartDuree };
  }

  function scoreAt(spot, i, species) {
    const c = conditions(spot, i);
    const base = M.score(spot, species, c, null);
    const learn = learnFor(spot, species, base.score / 100);
    return learn.n || learn.ecart ? M.score(spot, species, c, learn) : base;
  }
  function bestSpecies(spot, i) {
    const sp = state.plan.species;
    if (sp !== "les deux") return { ...scoreAt(spot, i, sp), species: sp };
    const a = scoreAt(spot, i, "loup"), b = scoreAt(spot, i, "dorade");
    return a.score >= b.score ? { ...a, species: "loup" } : { ...b, species: "dorade" };
  }

  // ---------- Plan de sortie ----------
  function departDate() {
    const d = new Date(); d.setDate(d.getDate() + +state.plan.day);
    const [h, m] = state.plan.depart.split(":").map(Number);
    d.setHours(h, m, 0, 0); return d;
  }
  // ---------- Feux (essai du 30 déc. 2026) : voir M.feux ----------
  const nomsFleuves = Object.fromEntries(Object.entries(window.RIVERS || {}).map(([k, v]) => [k, v.name.split(" ")[0]]));
  const feuxHeures = (spot, idx) => M.feux(spot, idx.map(i => ({ ...conditions(spot, i), t: state.data.times[i] })), nomsFleuves);
  const feuxDe = r => r.feux || (r.feux = r.hours.length ? feuxHeures(r.spot, r.hours.map(h => h.i)) : []);
  const auNoir = r => feuxDe(r).some(f => f.feu === "noir");
  // ---------- Ce qui est proposé (règle de Nico, 1er janv. 2027, 1 h 28) ----------
  // Le classement ne change pas. Sont proposés : les postes faisables, classés, ni interdits (feu rouge, champ « interdit ») ni au noir.
  // S'il en reste moins de 3, on en montre moins. Les écartés restent dans la liste avec leur note, leur rang et leur feu.
  const estInterdit = r => !!r.spot.interdit;
  const retenus = results => results.filter(r => r.feasible && classe(r.spot) && !estInterdit(r) && !auNoir(r));
  const premier = results => results.find(r => r.feasible && classe(r.spot) && !estInterdit(r) && !auNoir(r));
  function choixDe(results) {
    const faisables = results.filter(r => r.feasible && classe(r.spot)), ok = retenus(results);
    return { faisables, top: ok.slice(0, 3), reste: ok.slice(3), interdits: faisables.filter(estInterdit), noirs: faisables.filter(r => !estInterdit(r) && auNoir(r)) };
  }
  const EX_AEQUO = 3; // points : en dessous, l'écart ne départage pas deux postes (décision de Nico)
  const FEU_SIGNE = { noir: "✕", rouge: "⛔", orange: "≈" };
  const feuxCourts = r => feuxDe(r).map(f => `<span class="feu ${f.feu}">${FEU_SIGNE[f.feu]} ${f.titre}</span>`).join("");
  const feuxLongs = L => L.map(f => `<p class="feu-ligne ${f.feu}"><b>${FEU_SIGNE[f.feu]} ${f.titre}\u00a0:</b> ${esc(f.txt)}.</p>`).join("");
  function ressentiTxt(spot, i) {
    const c = conditions(spot, i), v = M.ressenti(c.temp, c.wind);
    return v == null ? "" : `ressenti ${Math.round(v)} °C`;
  }

  function computePlan() {
    state.results = planFor(departDate());
  }
  function planFor(dep) {
    const D = state.data;
    const total = state.plan.hours * 60;
    const res = SPOTS.map(spot => {
      const drive = state.drive && state.drive.mins[spot.id] != null ? state.drive.mins[spot.id] : 60;
      const start = new Date(dep.getTime() + drive * 60000);
      const end = new Date(dep.getTime() + (total - drive) * 60000);
      const fishMin = (end - start) / 60000;
      const idx = [];
      D.times.forEach((t, i) => { const mid = t.getTime() + 30 * 60000; if (mid >= start.getTime() && t.getTime() < end.getTime()) idx.push(i); });
      if (!idx.length) { const k = D.times.findIndex(t => t >= start); if (k >= 0) idx.push(k); }
      const hours = idx.map(i => ({ i, t: D.times[i], ...bestSpecies(spot, i) }));
      const scores = hours.map(h => h.score);
      const max = scores.length ? Math.max(...scores) : 0;
      const mean = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
      const best = hours.reduce((a, b) => (b.score > (a ? a.score : -1) ? b : a), null);
      return { spot, drive, start, end, fishMin, feasible: fishMin >= 45 && hours.length > 0, hours, best, score: Math.round(0.6 * max + 0.4 * mean) };
    });
    res.sort((a, b) => (b.feasible - a.feasible) || (b.score - a.score));
    // Points à explorer hors classement : mis à la fin, sans rang (le rang et l'ordre des postes classés ne changent pas).
    const out = res.filter(r => classe(r.spot)).concat(res.filter(r => !classe(r.spot)));
    let k = 0; out.forEach(r => r.rank = classe(r.spot) ? ++k : null);
    return out;
  }

  // Quand partir ? Compare les sessions aube et soir des 3 prochains jours avec ton temps disponible.
  function renderWhen() {
    const D = state.data, now = new Date();
    const drives = state.drive ? SPOTS.filter(classe).map(s => state.drive.mins[s.id]).filter(v => v != null).sort((a, b) => a - b) : [60];
    if (!drives.length) drives.push(60);
    const typical = drives[Math.floor(drives.length / 2)];
    const cands = [];
    for (let d = 0; d < 3; d++) {
      const day = new Date(); day.setDate(day.getDate() + d);
      const sun = D.sun[localKey(day)]; if (!sun) continue;
      const mk = (min, label) => { const x = new Date(day); x.setHours(0, Math.round(min), 0, 0); return { dep: x, label, d }; };
      cands.push(mk(sun.rise - 60 - typical, "aube"));
      cands.push(mk(sun.set - state.plan.hours * 60 + typical + 90, "soir"));
    }
    const rows = cands.filter(c => c.dep > now && c.dep < D.times[D.times.length - 1])
      .map(c => ({ ...c, top: premier(planFor(c.dep)) })).filter(c => c.top)
      .sort((a, b) => b.top.score - a.top.score).slice(0, 4);
    if (!rows.length) { $("#when").innerHTML = ""; return; }
    const long = d => d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric" }), moment = c => `${long(c.dep)}, ${c.label === "aube" ? "à l'aube" : "le soir"}`;
    const ligne = (c, k) => `<div class="when-row">${pill(c.top.score, true)}<span class="spot-main"><b>${moment(c)}</b>
      <span>Départ ${heure(c.dep)} · ${esc(c.top.spot.name)}, meilleure heure ${heure(c.top.best.t)}</span></span>
      <button type="button" class="btn" data-when="${k}" aria-label="Choisir ${moment(c)}">Choisir</button></div>`;
    const pareil = rows.length > 1 && rows[0].top.score - rows[1].top.score <= EX_AEQUO;
    $("#when").innerHTML = `<h2>Quand partir ?</h2><p class="sub">Le meilleur départ des 3 prochains jours, avec ${duree(state.plan.hours * 60)} en tout.${pareil ? " D'autres se valent." : ""}</p>${ligne(rows[0], 0)}`
      + (rows.length > 1 ? `<details class="volet" id="whenPlus"${ouvert("#whenPlus")}><summary>Autres départs (${rows.length - 1})</summary>${rows.slice(1).map((c, k) => ligne(c, k + 1)).join("")}</details>` : "");
    document.querySelectorAll("[data-when]").forEach(b => b.onclick = () => {
      const c = rows[+b.dataset.when];
      state.plan.day = String(c.d); state.plan.depart = `${pad(c.dep.getHours())}:${pad(c.dep.getMinutes())}`;
      $("#pDay").value = state.plan.day; $("#pDepart").value = state.plan.depart; LS.set("cp_plan", state.plan); render(); cadrerChoix();
      toast(`Sortie réglée : ${moment(c)}, départ ${heure(c.dep)}`);
      STYLE.accueil ? STYLE.accueil(API) : window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
  const ouvert = sel => { const d = $(sel); return d && d.open ? " open" : ""; }; // un volet ouvert le reste quand l'écran se redessine

  // ---------- Rendu ----------
  function render() {
    applyThemeOnly(); renderPlan();
    if (!state.data) return;
    computePlan();
    drawMarkers();
    renderAlerts();
    renderReco();
    renderWhen();
    renderList();
    renderConditions();
    dessinerCourant(); fetchCourant(false); // l'heure de la sortie a pu changer
    $("#legend").innerHTML = `<span>Note : faible</span>` + PAL[theme()].map((c, k) => `<i style="background:${c}" title="${M.CLASS_LABELS[k]}"></i>`).join("") + `<span>forte</span>`;
    const D = state.data;
    const mfUntil = D.multi && D.mfEnd > 0 ? ` · Météo-France jusqu'au ${dayName(D.times[D.mfEnd])} ${D.times[D.mfEnd].getHours()} h, puis ECMWF` : D.multi ? "" : " · modèle par défaut d'Open-Meteo (Météo-France indisponible)";
    const fraicheur = `Météo du ${dayName(D.fetchedAt)} à ${hm(D.fetchedAt)}${mfUntil} · débits : ${Object.keys(state.flows || {}).length}/${Object.keys(window.RIVERS).length} fleuves${refMissing().length ? ` (débit habituel manquant : ${refMissing().map(k => window.RIVERS[k].name.split(" ")[0]).join(", ")})` : ""} · routes : ${state.drive ? state.drive.src : "—"} depuis ${esc(state.origin.name)}`;
    $("#fresh").innerHTML = `Météo reçue ${localKey(D.fetchedAt) === localKey(new Date()) ? "aujourd'hui" : `le ${dayName(D.fetchedAt)}`} à ${heure(D.fetchedAt)}.`; $("#detailFrais").textContent = fraicheur;
    if (STYLE.rendre) STYLE.rendre(API);
    if (!cadre) { cadre = true; cadrerChoix(); }
  }

  // ---------- Alertes des 3 prochains jours ----------
  function renderAlerts() {
    const list = M.alerts(state.data, new Date());
    const now = new Date();
    // État actuel des fleuves (débit mesuré)
    const rivers = Object.entries(window.RIVERS).map(([k, rv]) => {
      const f = flowAt(k, now);
      if (!f) return `<li><b>${esc(rv.name)}</b> : débit indisponible (la pluie sert d'estimation)</li>`;
      if (f.ref == null) return `<li><b>${esc(rv.name)}</b> : ${String(Math.round(f.q))} m³/s, débit habituel pas encore reçu (nouvel essai à la prochaine mise à jour) : la pluie sert d'estimation</li>`;
      const lv = M.riverLevel({ spot: { river: k }, flow: f });
      return `<li><b>${esc(rv.name)}</b> : ${lv.why.split(" : ")[1] || lv.why} · ${["normal", "eau qui se charge", "en crue", "forte crue"][lv.level]}${lv.falling ? ", décrue" : ""}</li>`;
    }).join("");
    const icon = { mer: "🌊", chance: "🎣", vent: "💨", pluie: "🌧️", fiabilite: "❔" };
    const cls = ["a-ok", "a-info", "a-warn", "a-danger"];
    const une = a => `<div class="alert ${cls[a.level]}"><b>${icon[a.kind] || ""} ${esc(a.title)}</b><br><span>${esc(a.text)}</span></div>`;
    // Danger (niveaux 2 et 3) : toujours affiché en entier. Le reste (prévision incertaine, vent qui forcit, créneau à viser) : dans un volet.
    const fort = list.filter(a => a.level >= 2), doux = list.filter(a => a.level < 2);
    $("#alerts").innerHTML = `<h2>Les 3 prochains jours</h2>` +
      (fort.length ? fort.map(une).join("") : `<p class="sub">${list.length ? "Pas de danger annoncé : ni coup de mer, ni vent fort, ni fortes pluies." : "Rien de marquant : ni coup de mer, ni vent fort, ni fortes pluies prévus."}</p>`) +
      (doux.length ? `<details class="volet" id="alPlus"${ouvert("#alPlus")}><summary>À savoir aussi (${doux.length})</summary>${doux.map(une).join("")}</details>` : "") +
      `<details class="volet" id="alFleuves"${ouvert("#alFleuves")}><summary>Fleuves maintenant</summary><ul class="rivers">${rivers}</ul>
       <p class="sub"><a href="https://www.vigicrues.gouv.fr/" target="_blank" rel="noopener">Vigicrues</a> · <a href="https://www.meteolanguedoc.com/" target="_blank" rel="noopener">Météo Languedoc</a> (prévisionnistes, à lire en complément)</p></details>`;
    // Rappel court au-dessus de la réponse : quoi, quand, quel danger. Le texte complet est juste plus bas, sans volet.
    const court = { mer: "digues et roches exposées dangereuses", pluie: "crue possible" };
    const ou = a => { const m = a.kind === "mer" && a.text.match(/jusqu'à ([\d,]+ m) \(([^)]+)\)/); return m ? ` (${m[1]}, ${m[2]})` : ""; }; // hauteur et zone : le danger n'est pas le même partout
    const PLAGE = /(du \S+ \d+ à .+? au \S+ \d+ à (?:\d+ h|midi|minuit)|\S+ \d+, de .+? à (?:\d+ h|midi|minuit))/; // du… au… : pris dans le texte de l'alerte
    const quand = a => { const pl = a.text.match(PLAGE); if (pl) return pl[1]; const t = state.data.times[a.i]; return `${localKey(t) === localKey(now) ? "aujourd'hui" : t.toLocaleDateString("fr-FR", { weekday: "long" })}${a.kind === "pluie" ? "" : ` dès ${heure(t)}`}`; };
    $("#prudence").innerHTML = fort.length ? `<button type="button" class="prudence" id="prudBtn">${fort.map(a => `<span><b>⚠ ${esc(a.title)}</b>${ou(a)}, ${quand(a)}\u00a0: ${court[a.kind] || (/dangereuses/.test(a.text) ? "rafales dangereuses sur les digues" : "la mer monte, l'eau se charge")}.</span>`).join("")}</button>` : "";
    if (fort.length) $("#prudBtn").onclick = () => STYLE.alerte ? STYLE.alerte(API) : versBloc("#alerts");
  }
  // Amène un bloc juste sous le bandeau fixe
  function versBloc(sel) { const b = $("#banner"), h = $(".top").offsetHeight + (b.hidden ? 0 : b.offsetHeight); window.scrollTo(0, window.scrollY + $(sel).getBoundingClientRect().top - h - 8); }
  function applyThemeOnly() { document.documentElement.dataset.theme = theme(); }

  const lumi = h => { const v = [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16) / 255).map(x => x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const encre = h => (1.05 / (lumi(h) + 0.05) > (lumi(h) + 0.05) / (lumi("#14161a") + 0.05) ? "#ffffff" : "#14161a"); // noir ou blanc : le plus lisible des deux
  function pill(score, feasible) {
    const pal = PAL[theme()];
    const c = feasible ? pal[M.classOf(score)] : "#8a8f96";
    return `<span class="pill" style="background:${c};color:${encre(c)}">${feasible ? score : "—"}</span>`;
  }

  // Le premier leurre à essayer, en quelques mots : 1re étape de la suite de leurres de la fiche (M.lureSequence), sans les codes
  function leurreCourt(spot, b) {
    if (b.species !== "loup") return { nom: "calée 40-60 g : crabe, couteau ou moule", ou: "près des enrochements" };
    const e = M.lureSequence(conditions(spot, b.i)).steps[0];
    return { nom: e.lure.split(" ou ")[0].replace(/^[A-Z]\d(\/[A-Z]\d)? /, "").replace(/ \([^)]*\)/g, "").replace(/, tête \S+ (\d+ g)/, " ($1)"), ou: e.zone.startsWith("Près du fond") ? "près du fond" : e.zone.split(/ \(| : |:/)[0].replace(/^./, x => x.toLowerCase()) };
  }
  const reglesALire = s => !s.interdit && /interdi/i.test(`${s.attention || ""} ${s.reglement || ""}`);
  function valent(top, reste) { // dit quand les postes se valent, sans faire croire à un vrai écart
    if (top.length < 2) return "";
    const k = top.filter(r => top[0].score - r.score <= EX_AEQUO).length, n = k === top.length ? reste.filter(r => top[0].score - r.score <= EX_AEQUO).length : 0;
    return k === 1 ? "" : `${k === top.length ? `Ces ${k} postes se valent` : `Les ${k} premiers se valent`}${n ? ` (et ${n} autre${n > 1 ? "s" : ""} dans la liste)` : ""} : choisis le plus pratique.`;
  }
  const jourTxt = d => ["aujourd'hui", "demain", "après-demain"][d] || (() => { const x = new Date(); x.setDate(x.getDate() + +d); return x.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric" }); })();
  function carteChoix(r, k) {
    if (STYLE.carte) return STYLE.carte(API, r, k);
    const b = r.best, l = leurreCourt(r.spot, b);
    return `<article class="choix" data-poste="${r.spot.id}">
      <div class="choix-tete"><span class="num" aria-hidden="true">${k + 1}</span><h3>${esc(r.spot.name)}</h3><span class="note-bloc">${pill(r.score, true)}<small>sur 100</small></span></div>
      <p class="choix-ou">${esc(r.spot.commune)} · <b>${duree(r.drive)}</b> de route</p>
      <dl class="choix-dl"><div><dt>Meilleure heure</dt><dd><b>${heure(b.t)}</b></dd></div><div class="d-leurre"><dt>${b.species === "loup" ? "Leurre" : "Dorade"}</dt><dd><b>${esc(l.nom)}</b>, ${esc(l.ou)}</dd></div></dl>
      ${feuxCourts(r) || reglesALire(r.spot) ? `<p class="feux">${feuxCourts(r)}${reglesALire(r.spot) ? `<span class="feu regle">Règles à lire</span>` : ""}</p>` : ""}
      ${b.safety ? `<p class="warn">⚠ Prudence : mer ou rafales dangereuses sur les enrochements à ce moment.</p>` : ""}
      <div class="row choix-go">${goButtons(r.spot, true)}<button type="button" class="btn" data-open="${r.spot.id}" aria-label="Voir la fiche : ${esc(r.spot.name)}">Voir la fiche</button></div></article>`;
  }
  function renderReco() {
    // Le top 3 : voir choixDe. Le classement lui-même ne change pas.
    const { faisables, top, reste, interdits, noirs } = choixDe(state.results), el = $("#reco");
    const past = departDate() < Date.now() - 30 * 60000, s = n => n > 1 ? "s" : "";
    const ecartes = [interdits.length ? `${interdits.length} poste${s(interdits.length)} interdit${s(interdits.length)} écarté${s(interdits.length)}` : "", noirs.length ? `${noirs.length} écarté${s(noirs.length)}, mer ou vent trop fort${s(noirs.length)}` : ""].filter(Boolean).join(" ; ");
    const passe = past ? `<p class="warn-soft">Ton heure de départ (${state.plan.depart}) est déjà passée aujourd'hui : touche « Je pars maintenant » ou choisis un autre jour.</p>` : "";
    const vide = (t, x) => `<div class="card vide"><h2>${t}</h2>${x}</div>`;
    if (!faisables.length) el.innerHTML = passe + vide("Trop loin pour ce temps", "<p>Aucun poste faisable avec ce temps disponible : la route prend trop de temps. Allonge la durée.</p>");
    else if (!top.length && !interdits.length) el.innerHTML = passe + vide("Reste à la maison", `<p>Tous les postes sont au noir pour cette sortie.</p>${feuxLongs(feuxDe(faisables[0]).filter(f => f.feu === "noir"))}`);
    else if (!top.length) el.innerHTML = passe + vide("Aucun poste à proposer", `<p>Les postes faisables sont interdits${noirs.length ? " ou au noir" : ""} : ${ecartes}. Change le jour ou la durée, ou regarde la liste.</p>`);
    else el.innerHTML = `${passe}<div class="reco-tete"><h2>Où aller ${jourTxt(state.plan.day)} ?</h2>${valent(top, reste) ? `<p class="valent">${valent(top, reste)}</p>` : ""}</div>
      <div class="choix-liste">${top.map(carteChoix).join("")}</div>
      ${ecartes ? `<p class="ecartes">${ecartes.replace(/^./, x => x.toUpperCase())}. Ils restent dans la liste.</p>` : ""}`;
    el.querySelectorAll("[data-open]").forEach(b => b.onclick = () => openSpot(+b.dataset.open));
  }
  // À l'ouverture et quand la sortie change, la carte montre les postes proposés (avant : toujours la même vue, parfois sans aucun d'eux)
  let cadre = false, aCadrer = false; // aCadrer : la carte était cachée (style B), elle sera cadrée quand on l'ouvrira
  function cadrerChoix() { const t = choixDe(state.results).top; if (!t.length || dragging || vueEau !== "carte") return; map.invalidateSize({ animate: false }); aCadrer = !map.getSize().y; if (aCadrer) return; map.fitBounds(L.latLngBounds(t.map(r => [r.spot.lat, r.spot.lon])).pad(0.02), { maxZoom: 12, animate: false, ...(STYLE.marge ? STYLE.marge(API) : { padding: [30, 30] }) }); }
  // La sortie en une ligne, au-dessus de tout
  function renderPlan() {
    const p = state.plan, d = departDate();
    $("#planTxt").textContent = `${jourTxt(p.day).replace(/^./, x => x.toUpperCase())}, départ ${heure(d)} · ${duree(p.hours * 60)} · ${p.species === "les deux" ? "loup et dorade" : p.species}`;
    const gps = state.origin.name !== window.HOME.name;
    [["#homeBtn", !gps], ["#gpsBtn", gps]].forEach(([q, on]) => { $(q).classList.toggle("on", on); $(q).setAttribute("aria-pressed", on); });
  }

  function goButtons(s, court) {
    // Poste loin de la route (champ parking de js/spots.js) : le GPS mène au parking, pas au poste.
    const g = s.parking || s;
    return `<a class="btn primary" href="https://www.google.com/maps/dir/?api=1&destination=${g.lat},${g.lon}&travelmode=driving" target="_blank" rel="noopener" aria-label="Y aller avec Maps : ${esc(s.name)}">${court ? "Y aller" : "Y aller (Maps)"}${s.parking ? " · parking" : ""}</a>${court ? "" : `
      <a class="btn" href="https://waze.com/ul?ll=${g.lat},${g.lon}&navigate=yes" target="_blank" rel="noopener">Waze</a>`}`;
  }

  function renderList() {
    const item = r => `
      <button type="button" class="spot" data-id="${r.spot.id}">
        ${pill(r.score, r.feasible)}
        <span class="spot-main"><b>${esc(r.spot.name)}</b>
        <span class="spot-l">${r.rank && r.feasible ? `${r.rank}${r.rank === 1 ? "er" : "e"} · ` : ""}${esc(r.spot.commune)} · ${duree(r.drive)} de\u00a0route</span>
        <span class="spot-l">${r.feasible ? `${duree(r.fishMin)} de pêche · meilleure heure\u00a0${heure(r.best.t)}` : "pas assez de temps sur place"}</span>
        ${feuxCourts(r) ? `<span class="feux">${feuxCourts(r)}</span>` : ""}</span>
      </button>`;
    const top = choixDe(state.results).top, tous = state.results.filter(r => classe(r.spot)), hors = state.results.filter(r => !classe(r.spot));
    const suite = tous.filter(r => r.feasible && !top.includes(r)), loin = tous.filter(r => !r.feasible), n = suite.length + loin.length + hors.length;
    const groupe = (t, x, L) => L.length ? `<h3 class="groupe">${t} (${L.length})</h3>${x ? `<p class="sub">${x}</p>` : ""}` + L.map(item).join("") : "";
    $("#list").innerHTML = groupe("Autres postes possibles", "Le rang compte tous les postes, même interdits.", suite) + groupe("Trop loin pour cette durée", "", loin)
      + groupe(hors.length > 1 ? "Points à explorer" : "Point à explorer", "Hors classement, note indicative.", hors);
    state.nAutres = n; boutonAutres();
    document.querySelectorAll("#list .spot").forEach(b => b.onclick = () => openSpot(+b.dataset.id));
  }
  function boutonAutres() { const b = $("#autresBtn"), on = !$("#autres").hidden; b.hidden = !state.nAutres; b.setAttribute("aria-expanded", on); b.textContent = on ? "Cacher les autres postes" : `Voir les autres postes (${state.nAutres})`; }
  $("#autresBtn").onclick = () => { $("#autres").hidden = !$("#autres").hidden; boutonAutres(); };

  // Les 48 prochaines heures pour un poste : la hauteur ET la couleur disent la note ; les heures sont écrites, les meilleurs moments aussi
  function strip(spot) {
    const D = state.data, now = Date.now(), pal = PAL[theme()], h = [];
    D.times.forEach((t, i) => { if (t.getTime() >= now - 3600000 && t.getTime() <= now + 48 * 3600000) h.push({ t, s: bestSpecies(spot, i).score }); });
    if (!h.length) return "";
    const J = {}; h.forEach(x => { const k = localKey(x.t); if (!J[k] || x.s > J[k].s) J[k] = x; });
    const cells = h.map(x => `<i style="background:${pal[M.classOf(x.s)]};height:${Math.max(8, x.s)}%" title="${dayName(x.t)} ${x.t.getHours()} h : ${x.s}"></i>`).join("");
    const reperes = h.map((x, k) => x.t.getHours() % 12 === 0 && k < h.length * 0.8 ? `<span style="left:${(k / h.length * 100).toFixed(1)}%">${x.t.getHours() ? "midi" : "minuit"}</span>` : "").join("");
    return `<div class="bande"><span class="strip" role="img" aria-label="Note heure par heure sur 48 h">${cells}</span><div class="reperes" aria-hidden="true">${reperes}</div></div>
      <p>Meilleur moment : ${Object.values(J).map(x => `<b>${x.t.toLocaleDateString("fr-FR", { weekday: "long" })} ${x.t.getHours()} h</b> (${x.s})`).join(", ")}.</p>`;
  }

  function renderConditions() {
    const D = state.data, r = premier(state.results) || state.results[0]; // le 1er poste proposé, plus un poste interdit
    const i = r && r.best ? r.best.i : D.times.findIndex(t => t >= new Date());
    const t = D.times[i];
    const rows = ["W", "C", "E", "S", "A"].filter(z => D.F[z] && D.S[z]).map(z => {
      const F = D.F[z], S = D.S[z];
      return `<tr><th>${window.WX_POINTS[z].name}</th>
        <td>${M.compass(F.dir[i])} ${Math.round(F.wind[i])} km/h<br><small>rafales ${Math.round(F.gust[i])}</small></td>
        <td>${S.hs[i] != null ? S.hs[i].toFixed(1) + " m" : "—"}<br><small>${S.dir[i] != null ? "de " + M.compass(S.dir[i]) : ""}${S.per[i] ? " · " + Math.round(S.per[i]) + " s" : ""}</small></td>
        <td>${S.sst[i] != null ? S.sst[i].toFixed(1) + " °C" : "—"}</td></tr>`;
    }).join("");
    const moon = M.moon(t);
    const sun = D.sun[localKey(t)];
    const zr = r ? zoneOf(r.spot) : "C", zF = D.F[zr], zS = D.S[zr]; // la zone du poste proposé, en une ligne
    $("#condTxt").textContent = `Vent ${Math.round(zF.wind[i])} km/h${zS.hs[i] != null ? `, houle ${zS.hs[i].toFixed(1).replace(".", ",")} m au large` : ""}${zS.sst[i] != null ? `, eau ${Math.round(zS.sst[i])} °C` : ""}`;
    $("#cond").innerHTML = `<p class="sub">Au moment conseillé : ${dayName(t)} ${t.getHours()} h · ${M.windName(D.F.C.dir[i])}</p>
      <div class="defile" data-defile tabindex="0" role="group" aria-label="Conditions par zone"><table><thead><tr><th>Zone</th><th>Vent</th><th>Houle (large)</th><th>Eau</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="sub">Soleil ${sun ? `${pad(Math.floor(sun.rise / 60))} h ${pad(sun.rise % 60)} – ${pad(Math.floor(sun.set / 60))} h ${pad(sun.set % 60)}` : ""} · Lune : ${moon.name}, ${Math.round(moon.illum * 100)} % éclairée</p>` + renderHoule() + `<h3>Fraîcheur des données</h3><p class="sub" id="detailFrais"></p>`;
  }

  // ---------- Fiche poste ----------
  // D'abord la réponse (heure, leurre, route) et ce qui touche à la sécurité ; tout le reste dans des volets, un seul toucher chacun.
  // opts.jours : la fiche s'ouvre sur « jour par jour » (« Je sais où je vais »).
  const volet = (id, titre, html) => `<details class="volet" id="${id}"><summary>${titre}</summary><div class="volet-in">${html}</div></details>`;
  function openSpot(id, opts = {}) {
    const r = state.results.find(x => x.spot.id === id); if (!r) return;
    const s = r.spot, b = r.best;
    state.selected = id; posteVise = id;
    const facts = b ? b.factors.map(f => `<tr><th>${f.k}</th><td>${Math.round(f.v * 100)} %${f.note != null ? `<br><b>${f.note}/5</b>` : ""}</td><td>${esc(f.why)}</td></tr>`).join("") : "";
    const sc = b ? M.SCENARIOS[b.scenario] : null;
    const seaF = b ? b.factors.find(f => f.k === "Mer") : null;
    // Note houle de maintenant (mesurée à la bouée), en plus de celle de la meilleure heure
    const iNow = state.data.times.findIndex(t => t.getTime() > Date.now() - 1800000);
    const now = iNow >= 0 ? seaNow(s, iNow) : null;
    const mine = state.carnet.filter(e => e.spotId === id), jourVu = opts.jours ? state.dayView ?? 0 : (state.dayView = +state.plan.day); // le jour de ta sortie, sauf « Je sais où je vais »
    const le = b && b.species === "dorade" ? "la" : "le", l = b ? leurreCourt(s, b) : null, brut = [s.structure, s.attention, s.acces, s.reglement].filter(Boolean).join(" ");
    $("#sheetBody").innerHTML = `
      <h2 id="ficheTitre">${esc(s.name)}</h2>
      <p class="sub">${esc(s.commune)} · ${duree(r.drive)} de route · ${M.HABITAT[s.type].label}${s.moved ? " · position corrigée" : ""}</p>
      ${feuxLongs(feuxDe(r))}
      ${b && b.safety ? `<p class="warn">⚠ Prudence : mer ou rafales dangereuses sur les enrochements.</p>` : ""}
      ${s.explore ? `<p class="explore-banner">${exploreCourt(s)}</p>` : ""}
      ${b ? `<dl class="reponse">
        <div><dt>Note</dt><dd>${pill(r.score, r.feasible)} ${r.feasible ? `sur 100 : <b>${M.CLASS_LABELS[M.classOf(r.score)].toLowerCase()}</b>${r.rank ? `, ${r.rank}${r.rank === 1 ? "er" : "e"} du classement` : ""}` : "pas assez de temps sur place avec cette durée"}</dd></div>
        <div><dt>Meilleure heure</dt><dd><b>${heure(b.t)}</b>${b.t.toDateString() === new Date().toDateString() ? "" : `, ${b.t.toLocaleDateString("fr-FR", { weekday: "long" })}`}</dd></div>
        ${r.feasible ? `<div><dt>Sur place</dt><dd>de ${heure(r.start)} à ${heure(r.end)}${ressentiTxt(s, b.i) ? `, ${ressentiTxt(s, b.i)}` : ""}</dd></div>` : ""}
        <div><dt>${b.species === "loup" ? "Leurre" : "Dorade"}</dt><dd><b>${esc(l.nom)}</b>, ${esc(l.ou)}</dd></div></dl>` : ""}
      <div class="row">${goButtons(s)}</div>
      <button type="button" class="btn here" id="hereBtn">📍 Je suis sur place</button>
      <div id="releveBox" class="releve" hidden></div>
      <div class="a-savoir"><h3>À savoir avant d'y aller</h3>
        <p>${esc(propre(s.attention))}</p>
        ${s.reglement ? `<p><b>Règles :</b> ${esc(propre(s.reglement))}</p>` : ""}
        ${pechableHtml(s, b ? b.t : new Date())}</div>
      <div class="volets">
      ${volet("vJours", "Heures et leurres, jour par jour", `<div class="row daypick">${[0,1,2,3,4,5].map(d => { const x = new Date(); x.setDate(x.getDate() + d); return `<button type="button" class="btn${d === jourVu ? " on" : ""}" data-day="${d}">${d === 0 ? "Auj." : d === 1 ? "Demain" : x.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" })}</button>`; }).join("")}</div>
        <div id="dayBox"></div>`)}
      ${volet("v48", "Les 48 prochaines heures", strip(s))}
      ${b ? volet("vNote", "Pourquoi cette note", `<p><b>Situation :</b> ${sc.name}.</p>${b.species === "loup" ? `<p><b>Leurre :</b> ${sc.lure}${M.coldNote(conditions(s, b.i))}</p>` : `<p><b>Dorade :</b> calée 40-60 g près des enrochements ou en sortie de grau ; appâts durs (crabe, couteau, moule) [P].</p>`}
        <p><b>Meilleure heure de ta fenêtre :</b> ${hm(b.t)} · ${b.score}/100 pour ${le} ${b.species}</p>
        <div class="defile" data-defile tabindex="0" role="group" aria-label="Facteurs de la note"><table class="facts"><tbody>${facts}</tbody></table></div>
        <p class="sub">La note est le produit de ces facteurs. 100 % = idéal, 50 % = divise la note par deux.</p>`) : ""}
      ${volet("vMer", "Mer et courant", `${seaF && seaF.note != null ? `<p><b>Mer pour la pêche à ${hm(b.t)} :</b> ${seaF.note}/5 (${M.SEA_NOTE_TXT[seaF.note]} pour ${le} ${b.species})</p>` : ""}
        ${now ? `<p>Mer maintenant : ${now.txt}</p>` : ""}<p id="courLigne"></p>`)}
      ${volet("vFonds", "Fonds et zone loup", fondsHtml(s))}
      <div id="photoBox"></div>
      ${waterHelp()}
      ${volet("vPoste", "Le poste : accès, webcam, sources", `${s.explore ? exploreBanner(s) : ""}<p>${esc(propre(s.structure))}</p>
        ${s.acces ? `<p><b>Accès :</b> ${esc(propre(s.acces))}</p>` : ""}
        ${s.autour && s.autour.length ? `<p><b>Autour (pêche de zone, points gris) :</b> ${s.autour.map(a => `${esc(a.name)} <span class="sub">(${esc(a.note)})</span>`).join(" · ")}</p>` : ""}
        <p>${s.webcams && s.webcams.length ? `Webcam (de jour, vue à vérifier) : ${s.webcams.map(w => `<a class="lien" href="${esc(w.url)}" target="_blank" rel="noopener">${esc(w.label)}</a>`).join(" · ")}` : "Pas de webcam trouvée près de ce poste."}</p>
        <p class="sub">Position : ${s.moved ? "corrigée par toi sur ce téléphone" : esc(s.pos || "")}</p>
        ${/\[[A-Z]/.test(brut) ? `<div class="brut"><h3>Détail avec les codes de preuve</h3><p>${esc(s.structure)}</p><p>${esc(s.attention)}</p>${s.acces ? `<p>Accès : ${esc(s.acces)}</p>` : ""}${s.reglement ? `<p>Règles : ${esc(s.reglement)}</p>` : ""}<p>Le sens des codes est dans l'onglet Infos.</p></div>` : ""}`)}
      </div>
      <p>Ton carnet ici : ${mine.length} sortie(s).</p>
      <div class="row"><button type="button" class="btn" id="logHere">Noter une sortie ici</button><button type="button" class="btn" id="moveBtn">Corriger la position</button></div>`;
    ouvrirFeuille();
    remplirPhotos(); remplirCourant();
    showAutour(s);
    renderDay(s, jourVu);
    if (opts.jours) { $("#vJours").open = true; $(".sheet-inner").scrollTop = $("#vJours").offsetTop - 70; }
    document.querySelectorAll("[data-day]").forEach(btn => btn.onclick = () => {
      state.dayView = +btn.dataset.day;
      document.querySelectorAll("[data-day]").forEach(x => x.classList.toggle("on", x === btn));
      renderDay(s, state.dayView);
    });
    if ($("#reliefBtn")) $("#reliefBtn").onclick = () => voirRelief(s);
    document.querySelectorAll("[data-zone]").forEach(b => b.onclick = () => voirZone(b.dataset.zone));
    $("#hereBtn").onclick = () => { state.relPick = {}; $("#releveBox").hidden = false; renderReleveBox(s); };
    // Relevé de moins de 12 h sur ce poste : la fiche de sortie est pré-remplie avec.
    $("#logHere").onclick = () => { closeSheet(); const rel = recentReleve(id); if (rel) prefillCarnet(rel); else { showView("carnet"); $("#fSpot").value = id; } };
    $("#moveBtn").onclick = () => {
      closeSheet(); showView("sortie");
      const m = markers[id].dot; m.dragging.enable(); dragging = true;
      map.setView([s.lat, s.lon], 15); montrerCarte(); // avant : la carte restait plus bas, hors de l'écran
      toast("Fais glisser le point à sa vraie place");
    };
    map.panTo([s.lat, s.lon]);
  }
  // La feuille de la fiche : le bouton retour du téléphone la ferme au lieu de quitter l'appli (1er janv. 2027).
  // Fermée par un bouton : l'entrée ajoutée à l'historique est retirée (« sautes » compte les retours que l'appli a demandés elle-même).
  let pousse = false, sautes = 0, avantFiche = null; const attente = []; // attente : ce qui écrit dans l'historique attend la fin d'un retour en cours, sinon l'appli pourrait se fermer
  const quandPret = f => sautes ? attente.push(f) : f();
  function ouvrirFeuille() {
    avantFiche = avantFiche || document.activeElement; $("#sheet").hidden = false; $(".sheet-inner").scrollTop = 0; document.body.classList.add("fiche-ouverte"); $(".sheet-inner").focus({ preventScroll: true });
    if (!pousse && !sautes) { history.pushState({ fiche: 1 }, ""); pousse = true; }
  }
  window.addEventListener("popstate", () => {
    if (sautes) { sautes--; if (!$("#sheet").hidden && !pousse) { history.pushState({ fiche: 1 }, ""); pousse = true; } if (!sautes) attente.splice(0).forEach(f => f()); return; }
    if (pousse) { pousse = false; if (!$("#sheet").hidden) { closeSheet(); return; } }
    if (STYLE.retour) STYLE.retour(API);
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#sheet").hidden) closeSheet(); });
  const exploreCourt = s => s.horsClassement ? "<b>Point à explorer :</b> la note n'a pas de sens ici (dans l'étang ou pas encore calée). Hors classement." : s.origine === "publie" ? "<b>Poste connu, pas encore pêché par Nico\u00a0:</b> position à confirmer sur place." : "<b>Point à explorer :</b> jamais pêché par Nico, note indicative.";
  // Bandeau des points à explorer (23 nov. 2026)
  function exploreBanner(s) {
    const turb = M.TURB.base[s.id] == null;
    // 26 nov. 2026 : points du Ponant (origine « prospection ») : pas une vidéo, dans le secteur, mais dans l'étang.
    if (s.origine === "prospection") return `<div class="explore-banner"><b>Point à explorer ${esc(s.lettre || "")} :</b> repéré sur OpenStreetMap et photo aérienne, jamais pêché, position à recaler sur place. Dans l'étang : la note vient du modèle de la mer (houle, couleur de l'eau côté mer), elle n'a pas de sens ici. Hors du classement et des alertes.</div>`;
    // 21 déc. 2026 : postes de l'ouest (origine « publie ») : connus, cités par des guides ou la presse, jamais pêchés par Nico.
    if (s.origine === "publie") return `<div class="explore-banner"><b>Poste connu, pas encore pêché par Nico :</b> cité par des guides ou la presse, position prise sur OpenStreetMap, à confirmer sur place.`
      + (s.horsClassement ? " Dans l'étang : la note vient du modèle de la mer, elle n'a pas de sens ici. Hors du classement." : " Couleur de l'eau calée sur les photos satellite à 300 m du bord ; houle corrigée par la bouée de Sète.")
      + `${s.marche_min ? ` Temps de route compté jusqu'au parking + ${s.marche_min} min de marche.` : ""}</div>`;
    return `<div class="explore-banner"><b>Point à explorer :</b> trouvé sur une vidéo, jamais pêché par Nico ; hors secteur, note indicative (bouée et météo de zone éloignées).`
      + (turb ? " Couleur de l'eau : pas encore calée ici, l'appli utilise l'ancienne règle (houle, Rhône, pluie)."
        : " Couleur de l'eau : calée sur les photos satellite à 300 m du bord, à vérifier sur place.")
      + `${classe(s) ? "" : " Hors du classement des postes."}${s.marche_min ? ` Temps de route compté jusqu'au parking + ${Math.floor(s.marche_min / 60)} h ${pad(s.marche_min % 60)} de piste et de marche.` : ""}</div>`;
  }
  // Créneaux d'une journée pour un poste, avec l'ordre des leurres
  function renderDay(spot, dayOff) {
    const D = state.data, day = new Date(); day.setDate(day.getDate() + dayOff);
    const key = localKey(day), now = Date.now();
    const drive = state.drive && state.drive.mins[spot.id] != null ? state.drive.mins[spot.id] : 60;
    const hrs = [];
    D.times.forEach((t, i) => {
      if (localKey(t) !== key || t.getHours() < 4 || t.getHours() > 22 || t.getTime() < now - 3600000) return;
      hrs.push({ i, t, ...bestSpecies(spot, i) });
    });
    if (!hrs.length) { $("#dayBox").innerHTML = `<p class="sub">Pas de prévision pour ce jour.</p>`; return; }
    const max = Math.max(...hrs.map(h => h.score));
    const thr = Math.max(max - 8, 35);
    const wins = []; let cur = null;
    hrs.forEach((h, k) => {
      const contiguous = cur && k > 0 && h.t - hrs[k - 1].t <= 3600000;
      if (h.score >= thr) { if (!contiguous) { cur = { hours: [] }; wins.push(cur); } cur.hours.push(h); } else cur = null;
    });
    wins.forEach(w => { w.peak = w.hours.reduce((a, b) => b.score > a.score ? b : a); });
    wins.sort((a, b) => b.peak.score - a.peak.score);
    const far = dayOff >= 3 ? `<p class="warn-soft">Prévision à ${dayOff} jours : fiabilité moyenne, à revérifier la veille.</p>` : "";
    $("#dayBox").innerHTML = far + wins.slice(0, 3).map((w, k) => {
      const a = w.hours[0].t, b = new Date(w.hours[w.hours.length - 1].t.getTime() + 3600000), p = w.peak;
      const c = conditions(spot, p.i), sc = M.SCENARIOS[p.scenario];
      const dep = new Date(a.getTime() - drive * 60000);
      let body;
      if (p.species === "loup") {
        const seq = M.lureSequence(c);
        body = `<p class="sub">Eau ${seq.water} · coloris ${seq.color.fam} (${seq.color.why})</p><ol class="seq">` +
          seq.steps.map(st => `<li><b>${propre(st.zone)} :</b> ${st.lure}${st.why ? `<br><small>Poids : ${st.why} (à vérifier)</small>` : ""}<br><small>Coloris : ${st.color} · ${propre(st.anim)}</small></li>`).join("") +
          `</ol><p class="sub">Environ 15-20 min par leurre. Commence par les premiers mètres devant toi, puis lance plus loin.</p>`;
      } else {
        body = `<p class="sub">Dorade : calée 40-60 g, près des enrochements ou dans la veine de courant du grau ; appâts durs (crabe, couteau, moule) (à vérifier).</p>`;
      }
      return `<div class="win"><div class="win-top">${pill(p.score, true)}<b>${k + 1}. De ${heure(a)} à ${heure(b)}</b></div>
        <p class="sub">${c.light} · ${sc.name} · ${M.windName(c.windDir)} ${Math.round(c.wind)} km/h · mer ${M.seaState(c.hsLocal)}${c.falling ? " qui retombe" : ""} ${ressentiTxt(spot, p.i) ? ` · ${ressentiTxt(spot, p.i)}` : ""} · départ de ${esc(state.origin.name)} vers ${heure(dep)}</p>
        ${feuxLongs(feuxHeures(spot, w.hours.map(h => h.i)).filter(f => f.feu === "noir"))}
        ${p.safety ? `<p class="warn">Prudence : mer ou rafales dangereuses sur les enrochements.</p>` : ""}${body}</div>`;
    }).join("");
  }
  // Fonds à portée de lancer (js/fonds.js) : profondeurs, relief à viser, stabilité, et bouton vers la vue « Relief »
  const vir = (v, n = 1) => v.toFixed(n).replace(".", ",");
  function fondsHtml(s) {
    const f = (window.FONDS || {})[s.id]; if (!f) return "";
    const pl = (window.FONDS_PLUS || {})[s.id], plus = pl ? `<p class="sub fonds-plus">${esc(pl.txt)}</p>${pl.liens ? `<div class="row fonds-liens">${pl.liens.map(([t, u]) => `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join("")}</div>` : ""}` : "";
    if (f.sans) return `<h3>Fonds à portée de lancer</h3><p class="sub">Pas de détail à portée de lancer : ${esc(f.sans)}. Pas de zone loup non plus.</p>${plus}`;
    const plage = s.type.startsWith("plage"), D = [10, 20, 30, 45, 60];
    const ans = f.ans && f.ans.length === 2 ? "les relevés de 2009, 2011 et celui-ci" : f.ans ? `le relevé de ${f.ans[0]} et celui-ci` : "";
    const stable = f.ecart == null ? "" : f.ecart <= 0.5 ? `Fond stable : moins de 50 cm d'écart entre ${ans}.`
      : `Le fond bouge : jusqu'à ${vir(f.ecart)} m d'écart entre ${ans}. Compte la descente de ton leurre.`;
    const cap = d => ["nord", "nord-est", "est", "sud-est", "sud", "sud-ouest", "ouest", "nord-ouest"][Math.round(d / 45) % 8];
    const vise = f.viser ? `<b>À viser :</b> ${esc(f.viser.t)}, ${vir(f.viser.z)} m (${esc(f.viser.avant)}).`
      : f.creux && !plage ? `<b>À viser :</b> creux de ${vir(f.creux.z)} m à ≈ ${f.creux.m} m, vers le ${cap(f.creux.cap)}${Object.keys(f.creux.avant).length ? ` (${Object.entries(f.creux.avant).map(([a, z]) => `${vir(z)} m en ${a}`).join(", ")})` : ""}.`
      : "Pas de creux marqué à portée : pente régulière.";
    return `<h3>Fonds à portée de lancer</h3>${f.ref ? `<p class="sub">Mesuré depuis : ${esc(f.ref)}.</p>` : ""}
      <div class="fonds">${f.p.map((z, k) => `<span><b>${vir(z)} m</b>à ${D[k]} m</span>`).join("")}</div>
      ${f.stop ? `<p class="sub">Au-delà, un ouvrage ou le bord d'en face coupe le lancer.</p>` : ""}
      <p>${vise}</p><p class="sub">${plage ? "Plage : les barres de sable bougent à chaque coup de mer, ces chiffres donnent seulement l'allure. " : ""}${stable}</p>
      ${f.autour ? `<p class="sub">Autour, à 30 m du bord : ${f.autour.map(([n, z]) => `${esc(n)} ${z == null ? "?" : vir(z) + " m"}`).join(" · ")}</p>` : ""}
      ${plus}
      <p class="sub">Relevé laser du Shom, ${f.vol}, ± 30 à 50 cm [M]. Un creux n'est pas une preuve de loup.</p>
      <div class="row"><button type="button" class="btn" id="reliefBtn">Voir les fonds sur la carte</button></div>
      ${zonesHtml(s)}`;
  }
  function zonesHtml(s) {
    const zs = Object.entries(window.ZONES || {}).filter(([, z]) => z.s === s.id), z = window.ZONES[s.id];
    return `<h3>Zone loup : où lancer d'abord <small>(essai)</small></h3><p class="sub">${esc(etatZone(z).txt)}</p>
      <div class="zones">${zs.map(([k, y]) => y.sans ? `<span class="sub">${esc(y.nom)} : pas de zone, ${esc(y.sans)}.</span>` : `<button type="button" class="btn" data-zone="${k}"${k === String(s.id) ? ' id="loupBtn"' : ""}><i class="z-${etatZone(y).e}"></i>${k === String(s.id) ? "Ce poste" : esc(y.nom)} <small>${etatZone(y).court}</small></button>`).join("")}</div>`;
  }
  function voirZone(k) { closeSheet(); map.closePopup(); posteVu = window.ZONES[k].s; map.setView(window.ZONES[k].pt, 17, { animate: false }); choisirEau("loup"); montrerCarte(); }
  // Haut de la carte juste sous le bandeau fixe : calculé, car la marge CSS (scroll-margin) n'est pas suivie par tous les Chrome (essai du 30 déc.)
  function montrerCarte() { if (STYLE.montrerCarte) return STYLE.montrerCarte(API); const b = $("#banner"), h = $(".top").offsetHeight + (b.hidden ? 0 : b.offsetHeight); window.scrollTo(0, window.scrollY + $("#carteMer").getBoundingClientRect().top - h - 6); }
  function voirRelief(s, vue = "relief", defiler = true) {
    closeSheet(); map.closePopup(); posteVise = null; posteVu = s.id;
    map.setView(placeFonds(s), vue === "loup" && montrable(s.id, vue) ? 17 : 16, { animate: false }); choisirEau(vue);
    if (defiler) montrerCarte();
  }
  // Pêche de zone : petits points gris des postes voisins, visibles seulement quand la fiche du poste est ouverte.
  let autourLayer = null;
  function showAutour(s) {
    if (autourLayer) { autourLayer.remove(); autourLayer = null; }
    if (!s.autour || !s.autour.length) return;
    autourLayer = L.layerGroup(s.autour.map(a => L.circleMarker([a.lat, a.lon], { radius: 6, color: "#555", weight: 1, fillColor: "#9aa0a6", fillOpacity: 0.9 })
      .bindTooltip(`${esc(a.name)}<br><small>${esc(a.note)}</small>`))).addTo(map);
  }
  function closeSheet() {
    $("#sheet").hidden = true; document.body.classList.remove("fiche-ouverte"); if (avantFiche && avantFiche.isConnected) avantFiche.focus({ preventScroll: true }); avantFiche = null;
    if (pousse) { pousse = false; sautes++; history.back(); }
    if (autourLayer) { autourLayer.remove(); autourLayer = null; } }
  $("#sheetClose").onclick = closeSheet;
  $("#sheet").addEventListener("click", e => { if (e.target.id === "sheet") closeSheet(); });

  // ---------- Formulaire « Ma sortie » ----------
  function bindPlan() {
    const p = state.plan;
    $("#pHours").innerHTML = Array.from({ length: 17 }, (_, k) => 2 + k / 2).map(h => `<option value="${h}">${duree(h * 60)}</option>`).join("");
    $("#pDay").value = p.day; $("#pDepart").value = p.depart; $("#pHours").value = p.hours; $("#pSpecies").value = p.species;
    ["#pDay", "#pDepart", "#pHours", "#pSpecies"].forEach(sel => $(sel).addEventListener("input", () => {
      p.day = $("#pDay").value; p.depart = $("#pDepart").value; p.hours = +$("#pHours").value; p.species = $("#pSpecies").value;
        LS.set("cp_plan", p); render(); cadrerChoix();
    }));
    $("#nowBtn").onclick = () => { const d = new Date(); $("#pDay").value = 0; $("#pDepart").value = `${pad(d.getHours())}:${pad(d.getMinutes())}`; $("#pDepart").dispatchEvent(new Event("input")); };
    $("#gpsBtn").onclick = () => {
      if (!navigator.geolocation) return toast("Localisation indisponible");
      navigator.geolocation.getCurrentPosition(pos => {
        state.origin = { name: "ma position", lat: pos.coords.latitude, lon: pos.coords.longitude };
        LS.set("cp_origin", state.origin); state.drive = null; computeDrive().then(render);
      }, () => toast("Localisation refusée"), { timeout: 10000 });
    };
    $("#homeBtn").onclick = () => { state.origin = window.HOME; LS.set("cp_origin", state.origin); state.drive = null; computeDrive().then(render); };
    $("#goSpot").innerHTML = SPOTS.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join("");
    $("#goDay").innerHTML = [0,1,2,3,4,5].map(d => { const x = new Date(); x.setDate(x.getDate() + d); return `<option value="${d}">${d === 0 ? "Aujourd'hui" : d === 1 ? "Demain" : x.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric" })}</option>`; }).join("");
    $("#goBtn").onclick = () => { state.dayView = +$("#goDay").value; openSpot(+$("#goSpot").value, { jours: true }); };
    $("#planOk").onclick = () => { $("#planBox").open = false; window.scrollTo({ top: 0, behavior: "smooth" }); };
    $("#refreshBtn").onclick = () => refresh(true);
  }

  // ---------- Carnet ----------
  function bindCarnet() {
    $("#fSpot").innerHTML = SPOTS.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join("");
    const d = new Date(); $("#fDate").value = localKey(d); $("#fStart").value = `${pad(d.getHours())}:00`;
    $("#carnetForm").addEventListener("submit", e => {
      e.preventDefault();
      const entry = {
        id: Date.now(), spotId: +$("#fSpot").value, date: $("#fDate").value, start: $("#fStart").value,
        dur: +$("#fDur").value, species: $("#fSpecies").value,
        nLoup: +$("#fLoup").value || 0, nDorade: +$("#fDorade").value || 0, maxSize: +$("#fSize").value || null,
        lure: $("#fLure").value.trim(), notes: $("#fNotes").value.trim(),
        // Ajout du 18 nov. 2026 : pour vérifier si filets et chalutiers font baisser les touches.
        // Vide = pas regardé / pas compté (différent de « aucun »), pour ne pas fausser les comparaisons.
        bites: $("#fBites").value === "" ? null : +$("#fBites").value,
        nets: $("#fNets").value || null, trawlers: $("#fTrawl").value || null,
        // Ajout du 20 nov. 2026 : couleur de l'eau vue sur place, pour caler les seuils de l'estimation (vide = pas regardé).
        water: $("#fWater").value || null,
        // Ajout du 20 nov. 2026 : relevé « Je suis sur place » qui a pré-rempli cette sortie (son numéro).
        releveId: state.relLink || null
      };
      // Relevé déjà envoyé sans la pêche : il repartira au prochain envoi, avec les touches et prises (même heure = même relevé).
      const relLinked = state.relLink && state.releves.find(r => r.id === state.relLink);
      if (relLinked && relLinked.envoye) { relLinked.envoye = null; relLinked.complement = true; saveReleves(); }
      state.relLink = null; $("#prefillNote").hidden = true;
      entry.snapshot = snapshot(entry);
      state.carnet.unshift(entry); LS.set("cp_carnet", state.carnet);
      e.target.reset(); bindCarnetDefaults(); renderCarnet(); renderReleves(); render(); toast("Sortie enregistrée");
    });
    $("#exportBtn").onclick = async () => {
      const txt = JSON.stringify(state.carnet);
      try { await navigator.clipboard.writeText(txt); toast("Carnet copié : colle-le à Claude ou dans Notion"); }
      catch (e) { $("#importBox").value = txt; toast("Copie impossible : le texte est dans la zone ci-dessous"); }
    };
    $("#importBtn").onclick = () => {
      try {
        const arr = JSON.parse($("#importBox").value);
        const ids = new Set(state.carnet.map(e => e.id));
        arr.forEach(e => { if (!ids.has(e.id)) state.carnet.push(e); });
        state.carnet.sort((a, b) => b.id - a.id); LS.set("cp_carnet", state.carnet); renderCarnet(); render(); toast("Carnet importé");
      } catch (e) { toast("Texte illisible"); }
    };
    renderCarnet(); renderReleves();
  }
  function bindCarnetDefaults() { const d = new Date(); $("#fDate").value = localKey(d); $("#fStart").value = `${pad(d.getHours())}:00`; }
  function snapshot(e) {
    if (!state.data) return null;
    const t = new Date(`${e.date}T${e.start}`);
    const i = state.data.times.findIndex(x => Math.abs(x - t) < 1800001);
    if (i < 0) return null;
    const spot = SPOTS.find(s => s.id === e.spotId);
    const c = conditions(spot, i);
    return { wind: Math.round(c.wind), windDir: Math.round(c.windDir), gust: Math.round(c.gust), windSrc: c.windSrc, hsLocal: c.hsLocal != null ? +c.hsLocal.toFixed(2) : null,
      sea: M.seaState(c.hsLocal), falling: c.falling, light: c.light, moon: Math.round(c.moon.illum * 100), sst: c.sst, rain72: Math.round(c.rain72),
      rain7: Math.round(c.rain7), api: Math.round(c.apiBasin), flowRatio: c.flow && c.flow.ratio != null ? +c.flow.ratio.toFixed(2) : null, river: M.riverLevel(c).level,
      model: state.data.src ? state.data.src[i] : null,
      // Houle au large utilisée (mesure de bouée ou prévision), période, et note houle sur 5 : pour caler la grille avec les prises.
      waveSrc: c.waveSrc, waveBuoy: c.waveBuoy || null, hsOff: c.hsOff != null ? +c.hsOff.toFixed(2) : null, period: c.period != null ? +(+c.period).toFixed(1) : null,
      seaNoteLoup: M.score(spot, "loup", c).factors.find(f => f.k === "Mer").note, seaNoteDorade: M.score(spot, "dorade", c).factors.find(f => f.k === "Mer").note,
      scoreLoup: M.score(spot, "loup", c).score, scoreDorade: M.score(spot, "dorade", c).score, scenario: M.scenario(c),
      turb: c.turb ? +c.turb.fnu.toFixed(1) : null, waterPred: c.turb ? c.turb.cls : null };
  }
  function renderCarnet() {
    const list = state.carnet;
    if (!list.length) { $("#carnetList").innerHTML = `<p class="sub">Aucune sortie notée. Chaque sortie, même bredouille, affine les notes du poste.</p>`; return; }
    $("#carnetList").innerHTML = list.map(e => {
      const s = SPOTS.find(x => x.id === e.spotId) || { name: "?" };
      const res = e.nLoup || e.nDorade ? `${e.nLoup ? e.nLoup + " loup(s) " : ""}${e.nDorade ? e.nDorade + " dorade(s)" : ""}${e.maxSize ? " · max " + e.maxSize + " cm" : ""}` : "bredouille";
      const sn = e.snapshot;
      return `<div class="entry"><b>${esc(e.date)} ${esc(e.start)} · ${esc(s.name)}</b>
        <small>${res}${e.bites != null ? ` · ${e.bites} touche(s)` : ""} · ${esc(e.lure || "")}</small>
        ${e.water ? `<small>Eau vue : ${esc(e.water)}${e.snapshot && e.snapshot.waterPred ? ` (estimée : ${esc(e.snapshot.waterPred)}, ${String(e.snapshot.turb).replace(".", ",")} FNU)` : ""}</small>` : ""}
        ${e.nets || e.trawlers ? `<small>Filets : ${{ aucun: "aucun", loin: "au large", pres: "près du bord" }[e.nets] || "pas regardé"} · chalutiers : ${e.trawlers == null ? "pas regardé" : e.trawlers === "0" ? "aucun" : esc(e.trawlers)}</small>` : ""}
        ${sn ? `<small>Vent ${sn.wind} km/h ${M.compass(sn.windDir)}, mer ${sn.sea}${sn.falling ? " qui retombe" : ""}, ${sn.light} · note prévue : loup ${sn.scoreLoup}, dorade ${sn.scoreDorade}</small>` : ""}
        ${e.notes ? `<small>${esc(e.notes)}</small>` : ""}
        <button class="link" data-del="${e.id}">Supprimer</button></div>`;
    }).join("");
    document.querySelectorAll("[data-del]").forEach(b => b.onclick = () => {
      state.carnet = state.carnet.filter(e => e.id !== +b.dataset.del); LS.set("cp_carnet", state.carnet); renderCarnet(); render();
    });
  }

  // ---------- Navigation, messages ----------
  function showView(v) {
    document.querySelectorAll(".view").forEach(el => el.hidden = el.id !== v); document.body.dataset.vue = v;
    document.querySelectorAll("nav button").forEach(b => { const on = b.dataset.view === v; b.classList.toggle("on", on); on ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"); });
    if (STYLE.vue) STYLE.vue(API, v);
    if (v === "sortie") setTimeout(() => map.invalidateSize(), 50);
    window.scrollTo(0, 0);
  }
  document.querySelectorAll("nav button").forEach(b => b.onclick = () => showView(b.dataset.view));
  let toastT;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 3000); }
  // Bandeau collé sous l'en-tête (ajout du 20 nov. 2026) : visible même quand la page est descendue (vu dans l'essai : caché au-dessus).
  function banner(msg) { const b = $("#banner"); b.textContent = msg; b.hidden = !msg; if (msg) b.style.top = $("header.top").offsetHeight + "px"; }

  // ---------- Mise à jour (bouton et essais automatiques) ----------
  // Après un échec, l'appli réessaie seule : quand le téléphone signale le retour du réseau (événement « online »),
  // quand on revient sur l'appli, et au bout de 10 s, 30 s puis 60 s. Elle s'arrête au premier essai réussi.
  let busy = false, retryT = null, retryN = 0;
  const RETRY_S = [10, 30, 60];
  async function refresh(manual) {
    if (busy) { if (manual) toast("Mise à jour déjà en cours…"); return; }
    busy = true; clearTimeout(retryT);
    if (manual) toast("Mise à jour en cours…"); // réponse tout de suite au toucher (22 nov. 2026), la météo peut mettre du temps
    try {
      // Météo d'abord ; débits et houle attendus au plus 8 s, sinon ils mettront l'affichage à jour en arrivant (22 nov. 2026).
      lancerVent(true); // vent au poste : jamais attendu, redessine en arrivant
      fetchPhotos(true); // photos satellite : jamais attendues (4 déc. 2026)
      fetchCourant(true); // courant au large : jamais attendu (30 déc. 2026)
      const autres = Promise.all([fetchFlows(true).catch(() => state.flows || {}), fetchHoule(true).catch(() => state.houle)]);
      const [d, vite] = await Promise.all([fetchData(true), Promise.race([autres, attendre(ATTENTE_SECONDAIRE).then(() => null)])]);
      if (d) state.data = d;
      if (vite) { state.flows = vite[0]; if (vite[1]) state.houle = vite[1]; }
      else autres.then(([fl, hl]) => { state.flows = fl; if (hl) state.houle = hl; if (state.data) render(); });
      if (state.data) { applyTheme(); render(); }
      if (manual) toast(lastOk ? "Météo et débits mis à jour" : "Toujours pas de réseau : prévisions précédentes gardées");
      else if (lastOk) toast("Réseau revenu : météo mise à jour");
    } finally { busy = false; }
    if (lastOk) retryN = 0;
    else if (retryN < RETRY_S.length) retryT = setTimeout(() => refresh(false), RETRY_S[retryN++] * 1000);
  }
  const retryNow = () => { if (!lastOk) { retryN = 0; setTimeout(() => refresh(false), 3000); } }; // 3 s : laisser le réseau s'établir
  window.addEventListener("online", retryNow);
  // Réseau perdu pendant que l'appli est ouverte (ajout du 20 nov. 2026) : on le dit tout de suite, sans attendre un essai raté.
  window.addEventListener("offline", () => {
    lastOk = false;
    const at = state.data && state.data.fetchedAt;
    banner("Pas de réseau." + (at ? ` J'affiche les prévisions reçues le ${dayName(at)} à ${hm(at)}.` : "") + " Nouvel essai automatique dès qu'il revient.");
  });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { retryNow(); fetchCourant(false); dessinerCourant(); } });

  // ---------- Démarrage ----------
  // Ce que js/styles.js a le droit d'utiliser (les styles B et C rangent l'écran autrement, sans toucher au calcul)
  const API = { quandPret, $, L, map, cadrerChoix, cadrerSiBesoin: () => { if (aCadrer) cadrerChoix(); }, garderVue: () => { aCadrer = false; }, goButtons, reglesALire, state, choixDe, leurreCourt, heure, duree, jourTxt, pill, encre, valent, esc, M, feuxCourts, openSpot, closeSheet, showView, versBloc, feuxDe };
  async function start() {
    if (STYLE.installer) STYLE.installer(API);
    applyTheme();
    bindPlan(); bindCarnet(); renderPlan(); document.body.dataset.vue = "sortie";
    $("#reco").innerHTML = "<p class='card'>Chargement de la météo et de la mer…</p>";
    // Dernières prévisions gardées (plus de 45 min, moins de 4 jours) : affichées tout de suite, puis remplacées par les nouvelles
    // (22 nov. 2026 : sur la digue avec un réseau faible, l'appli restait sur « Chargement… » jusqu'à la réponse ou au délai).
    const garde = LS.get("cp_data2", null);
    if (garde && Date.now() - garde.at >= 45 * 60 * 1000 && Date.now() - garde.at < 4 * 86400000) {
      try {
        state.data = parseData(garde);
        const fl = LS.get("cp_flow", null), ho = LS.get("cp_houle", null);
        state.flows = fl ? withRefs(fl.rivers) : {}; state.houle = ho ? ho.d : null;
        applyTheme(); render();
        banner(`Prévisions du ${dayName(new Date(garde.at))} à ${hm(new Date(garde.at))} : mise à jour en cours…`);
      } catch (e) { state.data = null; }
    }
    // Météo d'abord ; débits, houle et routes attendus au plus 8 s (22 nov. 2026 : un service muet bloquait l'affichage).
    // En retard : on affiche avec les dernières valeurs gardées dans le téléphone, puis on redessine quand ils arrivent.
    lancerVent(false); // vent au poste : jamais attendu (22 nov. 2026)
    fetchPhotos(false); // photos satellite : jamais attendues (4 déc. 2026)
    dessinerCourant(); fetchCourant(false); // courant au large : jamais attendu (30 déc. 2026)
    const autres = Promise.all([fetchFlows(false).catch(() => ({})), fetchHoule(false).catch(() => null), computeDrive().catch(() => { })]);
    const [data, vite] = await Promise.all([fetchData(false), Promise.race([autres, attendre(ATTENTE_SECONDAIRE).then(() => null)])]);
    if (data) state.data = data; // si la mise à jour échoue, on garde les prévisions déjà affichées
    const data2 = state.data;
    if (vite) { state.flows = vite[0]; state.houle = vite[1]; }
    else {
      const fl = LS.get("cp_flow", null), ho = LS.get("cp_houle", null);
      state.flows = fl ? withRefs(fl.rivers) : {}; state.houle = ho ? ho.d : null;
      autres.then(([f, h]) => { state.flows = f; if (h) state.houle = h; if (state.data) render(); });
    }
    setInterval(() => { applyTheme(); fetchCourant(false); dessinerCourant(); }, 5 * 60 * 1000); // la flèche suit l'heure
    if (!lastOk) retryT = setTimeout(() => refresh(false), RETRY_S[retryN++] * 1000);
    if (!data2) { $("#reco").innerHTML = "<p class='card'>Pas de données météo. L'appli réessaie seule quand le réseau revient (ou touche « Mettre à jour »).</p>"; return; }
    applyTheme(); render();
  }
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => { });
  start();
})();
