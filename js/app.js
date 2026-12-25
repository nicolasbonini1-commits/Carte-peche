// Carte de pêche loup & dorade — application
(function () {
  // Juste après une mise à jour, avec un réseau lent, le téléphone peut ouvrir l'ANCIENNE page gardée avec ce NOUVEAU code
  // (contrôle du 24 déc. 2026 : écran vide). On attend que la nouvelle page soit là, on recharge UNE fois (témoin sessionStorage) ;
  // sinon un message clair, jamais d'écran vide ni de rechargement en boucle.
  const incomplet = () => !window.REGLES || !window.MODEL || !window.DATA || !window.SPOTS || !window.L
    || ["#provisoire", "#reco", "#exportFileBtn", "#exportInfo", "#importFile"].some(q => !document.querySelector(q));
  const TEMOIN = "cp_recharge";
  if (incomplet()) { reparer(); return; }
  try { sessionStorage.removeItem(TEMOIN); } catch (e) { }
  async function reparer() {
    const dire = (txt, bouton) => {
      let el = document.querySelector("#majAppli");
      if (!el) { el = document.createElement("div"); el.id = "majAppli"; el.className = "card"; (document.querySelector("main") || document.body).prepend(el); }
      el.innerHTML = `<p><b>${txt}</b></p>${bouton ? `<button type="button" class="btn primary">Recharger</button>` : ""}`;
      if (bouton) el.querySelector("button").onclick = () => location.reload();
    };
    const fin = () => dire("Mise à jour de l'appli incomplète : ferme-la et rouvre-la avec du réseau.", true);
    let deja = true;
    try { deja = !!sessionStorage.getItem(TEMOIN); if (!deja) sessionStorage.setItem(TEMOIN, "1"); } catch (e) { }
    if (deja || navigator.onLine === false) { try { if (!deja) sessionStorage.removeItem(TEMOIN); } catch (e) { } return fin(); }
    dire("Mise à jour de l'appli en cours, elle va se rouvrir toute seule…");
    let parti = false; const relancer = () => { if (!parti) { parti = true; location.reload(); } };
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("controllerchange", relancer); // nouvelle version prête
      navigator.serviceWorker.register("sw.js").catch(() => { });
    }
    const dormir = ms => new Promise(r => setTimeout(r, ms)), fini = Date.now() + 30000; // au plus 30 s
    const essai = async () => { while (!parti && Date.now() < fini) {
      try { const r = await fetch(location.href, { cache: "reload" }); if (r.ok && (await r.text()).includes('id="provisoire"')) return relancer(); } catch (e) { }
      await dormir(3000);
    } };
    await Promise.race([essai(), dormir(30000)]);
    if (!parti) fin();
  }
  const M = window.MODEL, R = window.REGLES;
  const $ = s => document.querySelector(s);
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } } // faux = pas gardé (mémoire pleine)
  };
  // Carnet et relevés d'abord (24 déc. 2026) : si la mémoire est pleine, on efface les prévisions gardées (elles se retéléchargent),
  // une par une, jusqu'à ce que ça passe. pasGarde = ce qui n'a pas pu être écrit : reste en mémoire, donc enregistrable en fichier.
  const pasGarde = new Set();
  // Appli ouverte à deux endroits (appli installée + onglet Chrome, 24 déc. 2026) : la liste du téléphone est relue juste avant chaque
  // changement. Avant, une fenêtre réécrivait tout avec SA copie, et effaçait sans le dire les sorties notées dans l'autre.
  // attente[k] = ce que cette fenêtre a changé et pas encore pu écrire (mémoire pleine) : numéros ajoutés (plus),
  // supprimés (moins) ou modifiés (modif) : une ligne seulement modifiée ici mais supprimée dans l'autre fenêtre ne revient pas.
  const neuve = () => ({ plus: new Set(), moins: new Set(), modif: new Set() }), attente = { cp_carnet: neuve(), cp_releves: neuve() };
  function relire(k, l) {
    let t = null; try { t = JSON.parse(localStorage.getItem(k)); } catch (e) { }
    if (!Array.isArray(t)) return l;
    const { plus, moins, modif } = attente[k], sain = t.filter(x => x && typeof x === "object");
    if (t.length && !sain.length) return l; // liste abîmée : on garde la copie de cette fenêtre
    if (!plus.size && !moins.size && !modif.size) return sain;
    const la = new Set(sain.map(x => x.id)), ici = l.filter(x => plus.has(x.id) || (modif.has(x.id) && la.has(x.id))), pris = new Set(ici.map(x => x.id));
    return sain.filter(x => !pris.has(x.id) && !moins.has(x.id)).concat(ici).sort((a, b) => b.id - a.id);
  }
  // plus / moins / modif : numéros des lignes ajoutées, supprimées ou modifiées par ce changement.
  function garder(k, v, { plus = [], moins = [], modif = [] } = {}) {
    const A = attente[k], vide = c => { Object.values(attente[c]).forEach(s => s.clear()); pasGarde.delete(c); };
    plus.forEach(id => { A.plus.add(id); A.moins.delete(id); }); moins.forEach(id => { A.moins.add(id); A.plus.delete(id); A.modif.delete(id); }); modif.forEach(id => { if (!A.plus.has(id)) A.modif.add(id); });
    let ok = LS.set(k, v);
    for (const c of ["cp_meteo", "cp_vent", "cp_photos", "cp_data2", "cp_flow"]) { if (ok) break; try { localStorage.removeItem(c); } catch (e) { } ok = LS.set(k, v); }
    if (ok) vide(k); else pasGarde.add(k);
    // La place est revenue : on range aussi l'autre liste restée en mémoire.
    if (ok) [["cp_carnet", state.carnet], ["cp_releves", state.releves]].forEach(([c, l]) => { if (!pasGarde.has(c)) return; const n = relire(c, l); if (LS.set(c, n)) { state[c === "cp_carnet" ? "carnet" : "releves"] = n; vide(c); } });
    return ok;
  }
  const PLEIN = "Pas gardé : mémoire du téléphone pleine. Enregistre tout de suite le carnet dans un fichier (onglet Carnet).";
  const liste = k => { const l = LS.get(k, []); return Array.isArray(l) ? l.filter(x => x && typeof x === "object") : []; };
  // Encre lisible sur une couleur de fond : noire ou blanche, celle qui contraste le plus (24 déc. 2026 : 2,4 au lieu de 4,5 sur le rouge foncé).
  const encre = c => { const l = [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2] > 0.187 ? "#14161a" : "#ffffff"; };
  const PAL = {
    jour: ["#d6e2ea", "#f3d27e", "#eea13f", "#d9602a", "#9c2a1c"],
    nuit: ["#3a4c66", "#1f7a8c", "#35b7a0", "#f2d24b", "#ff7b3a"]
  };
  const pad = n => String(n).padStart(2, "0");
  const hm = d => `${pad(d.getHours())} h ${pad(d.getMinutes())}`;
  const dayName = d => d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ---------- État ----------
  const overrides = LS.get("cp_pos", {});
  const SPOTS = window.SPOTS.map(s => overrides[s.id] ? { ...s, lat: overrides[s.id][0], lon: overrides[s.id][1], moved: true } : s);
  // Points à explorer (champ explore de js/spots.js, 23 nov. 2026) : hors du classement des postes vérifiés sauf si
  // window.EXPLORE_DANS_CLASSEMENT = true. classe(s) = ce poste compte dans le classement.
  const EXPLORE_COULEUR = "#8e44ad";
  const classe = s => !s.explore || (window.EXPLORE_DANS_CLASSEMENT === true && !s.horsClassement); // horsClassement : points du Ponant (26 nov.)
  // Interdictions par période (champ « interdit », js/regles.js) : une règle refusée (sans source, mal écrite…) est signalée ici.
  R.controler(SPOTS).forEach(x => console.warn(`Règle d'interdiction ignorée, poste ${x.poste} (${x.nom})${x.k != null ? `, n° ${x.k + 1}` : ""} : ${x.pb}`));
  const interditA = (spot, t) => spot.interdit ? R.interditA(spot, t) : null;
  const state = {
    data: null, // {times:[Date], F:{W,C,E,R}, S:{W,C,E}, sun:{'YYYY-MM-DD':{rise,set}}, fetchedAt}
    drive: LS.get("cp_drive", null),
    plan: Object.assign({ day: 0, depart: "06:00", hours: 4, species: "loup", origin: "home" }, LS.get("cp_plan", {})),
    themeMode: LS.get("cp_theme", "auto"),
    origin: LS.get("cp_origin", window.HOME),
    carnet: liste("cp_carnet"),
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
    $("#themeBtn").textContent = state.themeMode === "auto" ? `Auto (${t})` : t === "jour" ? "Jour" : "Nuit";
    setBaseLayer();
  }
  $("#themeBtn").addEventListener("click", () => {
    state.themeMode = state.themeMode === "auto" ? "jour" : state.themeMode === "jour" ? "nuit" : "auto";
    LS.set("cp_theme", state.themeMode); applyTheme(); render();
  });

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
  let base = null, useSat = false, useBathy = LS.get("cp_bathy", true), usePechePro = LS.get("cp_peche_pro", false);
  function setBaseLayer() {
    const want = useSat ? layers.sat : layers[theme()];
    if (base !== want) { if (base) map.removeLayer(base); base = want.addTo(map); base.bringToBack(); }
    if (useBathy && !map.hasLayer(bathy)) bathy.addTo(map);
    if (!useBathy && map.hasLayer(bathy)) map.removeLayer(bathy);
    if (usePechePro && !map.hasLayer(pechePro)) pechePro.addTo(map);
    if (!usePechePro && map.hasLayer(pechePro)) map.removeLayer(pechePro);
    $("#pecheProNote").hidden = !usePechePro;
  }
  $("#satBtn").addEventListener("click", e => { useSat = !useSat; e.target.classList.toggle("on", useSat); setBaseLayer(); });
  $("#bathyBtn").addEventListener("click", e => { useBathy = !useBathy; LS.set("cp_bathy", useBathy); e.target.classList.toggle("on", useBathy); setBaseLayer(); });
  $("#bathyBtn").classList.toggle("on", useBathy);
  $("#peche-proBtn").addEventListener("click", e => { usePechePro = !usePechePro; LS.set("cp_peche_pro", usePechePro); e.target.classList.toggle("on", usePechePro); setBaseLayer(); });
  $("#peche-proBtn").classList.toggle("on", usePechePro);

  // Profondeur au toucher (service EMODnet ; peut être indisponible)
  map.on("click", async e => {
    if (dragging) return;
    const { lat, lng } = e.latlng;
    const pop = L.popup().setLatLng(e.latlng).setContent("Profondeur…").openOn(map);
    try {
      const { j } = await fetchT(`https://rest.emodnet-bathymetry.eu/depth_sample?geom=POINT(${lng.toFixed(5)}%20${lat.toFixed(5)})`, DELAI.profondeur);
      const v = j.avg ?? j.depth ?? j.mean;
      pop.setContent(v != null ? `Profondeur moyenne ≈ ${Math.abs(v).toFixed(1)} m<br><small>EMODnet, maille ~115 m</small>` : "Pas de donnée ici");
    } catch (err) { pop.setContent("Profondeur indisponible (service EMODnet)"); }
  });

  const markers = {};
  let dragging = false;
  function drawMarkers() {
    const pal = PAL[theme()];
    state.results.forEach(r => {
      const s = r.spot;
      const c = r.interdit ? "#8a8f96" : s.explore ? EXPLORE_COULEUR : r.feasible ? pal[M.classOf(r.score)] : "#8a8f96";
      if (!markers[s.id]) {
        const halo = L.circle([s.lat, s.lon], { radius: 600, stroke: false, fillOpacity: 0.28 }).addTo(map);
        const dot = L.marker([s.lat, s.lon], { icon: dotIcon(c, ""), draggable: false }).addTo(map);
        dot.on("click", () => openSpot(s.id));
        dot.on("dragend", ev => {
          const p = ev.target.getLatLng();
          overrides[s.id] = [+p.lat.toFixed(5), +p.lng.toFixed(5)]; LS.set("cp_pos", overrides);
          s.lat = p.lat; s.lon = p.lng; halo.setLatLng(p); dot.dragging.disable(); dragging = false;
          toast("Position enregistrée sur ce téléphone");
          majRoutes();
        });
        markers[s.id] = { halo, dot };
      }
      markers[s.id].halo.setStyle({ fillColor: c });
      markers[s.id].dot.setIcon(r.interdit ? dotIcon(c, "✕", "nope") : s.explore ? dotIcon(c, s.lettre || numero(r) || "?", "explore") : dotIcon(c, numero(r)));
    });
  }
  // Numéro sur la carte : 1, 2, 3 ; « 1= » pour tous les ex aequo de la 1re place (comme dans la liste).
  const numero = r => !r.feasible ? "" : r.paquet && r.paquet.length > 1 && r.paquet[0].rank === 1 ? "1=" : r.rank <= 3 ? r.rank : "";
  function dotIcon(c, label, extra) {
    const big = label !== "";
    const sz = extra ? 22 : big ? 28 : 18;
    return L.divIcon({
      className: extra ? `dot ${extra}` : "dot", iconSize: [sz, sz], iconAnchor: [sz / 2, sz / 2],
      html: `<span style="background:${c};${extra === "explore" ? "" : `color:${encre(c)};`}width:${sz}px;height:${sz}px">${label}</span>`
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
  // Dès que la météo est là, l'appli attend au plus 1,5 s la mer, les débits, la houle des bouées et les routes [P], pour ne pas
  // redessiner la liste 4 fois de suite quand tout répond vite ; ensuite elle s'affiche avec ce qu'elle a, le bandeau
  // « Classement provisoire » dit ce qui manque, et elle se redessine à chaque arrivée (24 déc. 2026 ; avant : 8 s, et la mer
  // était attendue jusqu'au bout, ≈ 105 s quand marine-api ne répondait pas).
  const ATTENTE_AVANT_AFFICHAGE = 1500;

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
  const NEUF = 45 * 60 * 1000, MER_GARDEE_MAX = 4 * 86400000;
  // 24 déc. 2026 (audit, point ouvert « mer d'Open-Meteo ») : la météo n'attend plus la mer. Deux clés dans le téléphone :
  //  - cp_data2 : météo + mer complètes, comme avant (jamais à moitié rempli : l'ancienne version de l'appli sait toujours le lire) ;
  //  - cp_meteo : météo seule { at, f, multi }, rangée quand la mer tarde ou échoue, effacée dès que la mer arrive.
  const oublier = k => { try { localStorage.removeItem(k); } catch (e) { } };
  // Météo sans mer neuve : on prend la mer de la dernière prévision complète (moins de 4 jours), sinon une mer vide
  // (la bouée prend alors la main, voir offshoreSeries). D.mer dit laquelle ; absent = mer du jour, rien de provisoire.
  // Mer utile = au moins une houle prévue à partir de maintenant. Une réponse reçue mais vide compte comme un échec (24 déc. 2026).
  const merUtile = s => Array.isArray(s) && s.every(z => z && z.hourly && Array.isArray(z.hourly.time)) && s.some(z => { const h = z && z.hourly, t0 = Date.now() - 3600000;
    return !!(h && Array.isArray(h.time) && Array.isArray(h.wave_height)) && h.time.some((t, k) => h.wave_height[k] != null && Date.parse(t) >= t0); });
  const lisible = c => !!(c && isFinite(c.at) && Array.isArray(c.f) && c.f.length > 1 && c.f.every(z => z && z.hourly && Array.isArray(z.hourly.time) && z.hourly.time.length) && c.f[1].daily);
  function donneesProvisoires(m) {
    const c = LS.get("cp_data2", null), garde = !!(c && Date.now() - c.at < MER_GARDEE_MAX && merUtile(c.s));
    const s = garde ? c.s : window.DATA.ZS.map(() => ({ hourly: { time: [] } }));
    const D = parseData({ at: m.at, f: m.f, multi: m.multi, s });
    D.mer = garde ? { mode: "gardee", at: c.at } : { mode: "vide", at: null };
    return D;
  }
  // Dernières prévisions gardées : les plus récentes des deux clés. null si rien.
  function donneesGardees() {
    const c0 = LS.get("cp_data2", null), c = lisible(c0) ? c0 : null, m = LS.get("cp_meteo", null);
    try { if (lisible(m) && (!c || m.at > c.at)) return { at: m.at, data: donneesProvisoires(m) }; } catch (e) { oublier("cp_meteo"); }
    try { return c ? { at: c.at, data: merUtile(c.s) ? parseData(c) : donneesProvisoires(c) } : null; } catch (e) { return null; }
  }
  const quand = at => `le ${dayName(new Date(at))} à ${hm(new Date(at))}`;
  const getJson = async (url, ms) => { const { j } = await fetchT(url, ms); if (!Array.isArray(j)) throw new Error(j.reason || "réponse inattendue"); return j; };
  // Réponse reçue mais abîmée ou coupée (zone absente, sans heures…) = réponse ratée : secours, prévisions gardées et nouvel essai
  // (24 déc. 2026 : elle arrêtait tout, écran sur « Chargement… » sans message).
  // Utile = dans chaque zone, du vent (vitesse et direction) et de la pluie prévus dans les 3 h qui viennent, et encore au-delà de 24 h.
  const meteoUtile = f => lisible({ at: 0, f }) && f.length === window.DATA.ZL.length && f.every(z => { const t = z.hourly.time.map(x => Date.parse(x)), now = Date.now();
    return ["wind_speed_10m", "wind_direction_10m", "precipitation"].every(v => { const l = window.DATA.mergeModels(z.hourly, v).val; return [[now - 3600000, now + 3 * 3600000], [now + 86400000, Infinity]].every(([a, b]) => t.some((x, k) => x >= a && x <= b && l[k] != null)); }); });
  const getMeteo = async (url, ms) => { const f = await getJson(url, ms); if (!meteoUtile(f)) throw new Error("réponse incomplète"); return f; };
  const SANS_METEO = "<p>Pas de données météo. L'appli réessaie seule quand le réseau revient (ou touche « Mettre à jour »).</p>";
  // n = numéro du passage (voir charger) ; manuel = bouton « Mettre à jour » (redemande tout).
  async function chargerMeteoMer(force, manuel, n) {
    const actuel = () => n === passe; // un passage plus récent est parti : on ne touche plus ni au bandeau ni à lastOk
    const neuve = c => lisible(c) && Date.now() - c.at < NEUF, cached = LS.get("cp_data2", null), seule = LS.get("cp_meteo", null);
    // Météo neuve sans mer : cp_meteo, ou cp_data2 rangé avec une mer vide.
    const seuleNeuve = neuve(seule) ? seule : neuve(cached) && !merUtile(cached.s) ? cached : null;
    if (!force && !seuleNeuve && neuve(cached)) {
      // Prévisions récentes (moins de 45 min) : pas de téléchargement. Correction du 20 nov. 2026 (défaut vu sur l'A55) :
      // si le téléphone se sait hors ligne, on le dit quand même, et lastOk = false pour que le retour du réseau relance la mise à jour.
      if (actuel()) {
        lastOk = navigator.onLine !== false;
        if (!lastOk) banner(`Pas de réseau. J'affiche les prévisions reçues ${quand(cached.at)}. Nouvel essai automatique dès qu'il revient.`);
      }
      const data = parseData(cached);
      meteoLa(); // Hub'Eau ou les routes peuvent tarder : la liste s'affiche dans 1,5 s au plus (défaut du 24 déc. : ≈ 35 s)
      return ranger("meteo", n, () => { state.data = data; etat.mer = "ok"; });
    }
    const U = window.DATA.urls(window.WX_POINTS), base = U.forecast;
    const sP = getJson(U.marine, DELAI.mer).then(s => s.length === window.DATA.ZS.length && merUtile(s) ? { s } : { e: new Error("mer vide ou incomplète") }, e => ({ e })); // l'échec de la mer n'arrête rien
    // Météo reçue il y a moins de 45 min et mer manquante : on ne redemande que la mer (sauf bouton « Mettre à jour »).
    let m = manuel ? null : seuleNeuve;
    const deja = !!m;
    if (!m) {
      try {
        let f, multi = true;
        try { f = await getMeteo(U.forecastModels, DELAI.meteo); }
        catch (e) {
          if (navigator.onLine === false || e instanceof TypeError) throw e; // pas de réseau du tout : inutile d'essayer le secours
          // Réponse d'erreur, ou trop lente : secours = modèle par défaut d'Open-Meteo (réponse plus petite), délai plus court si c'était la lenteur
          multi = false; f = await getMeteo(base, pasDeReponse(e) ? DELAI.meteoSecours : DELAI.meteo);
        }
        m = { at: Date.now(), f, multi };
      } catch (e) {
        if (!actuel()) return;
        const g = donneesGardees();
        const when = g ? ` J'affiche les prévisions reçues ${quand(g.at)}.` : "";
        lastOk = false;
        // « Failed to fetch » (Chrome) / « NetworkError » (Firefox) / « Load failed » (Safari) = aucune réponse : réseau absent ou trop faible.
        // C'est aussi le cas d'un Wi-Fi connecté sans internet (le téléphone se croit alors en ligne).
        const noNet = pasDeReponse(e); // délai dépassé compris (22 nov. 2026)
        banner((noNet ? "Pas de réseau (ou réseau trop faible). Nouvel essai automatique dès qu'il revient." : `Météo indisponible (${e.message}).`) + when);
        if (g) meteoLa(); else if (!state.data) $("#reco").innerHTML = SANS_METEO;
        return ranger("meteo", n, () => { if (g) state.data = g.data; etat.mer = "echec"; });
      }
    }
    // Bandeau du haut changé seulement quand la nouvelle météo s'affiche (avant : 1,5 s sans rien dire sur les anciennes prévisions).
    const bandeau = () => { if (actuel()) banner(deja && navigator.onLine === false ? `Pas de réseau. J'affiche la météo reçue ${quand(m.at)}. Nouvel essai automatique dès qu'il revient.` : ""); };
    meteoLa();
    let r = await Promise.race([sP, attendre(ATTENTE_AVANT_AFFICHAGE).then(() => null)]);
    if (!r || !r.s) {
      // La mer tarde (r null) ou a échoué : on affiche sans elle.
      if (!deja) LS.set("cp_meteo", { at: m.at, f: m.f, multi: m.multi });
      const D = donneesProvisoires(m), tarde = !r;
      if (!tarde && actuel()) lastOk = false;
      bandeau();
      ranger("meteo", n, () => { state.data = D; etat.mer = tarde ? "attente" : "echec"; });
      if (tarde) r = await sP;
    }
    if (r.s) {
      const raw = { at: m.at, f: m.f, s: r.s, multi: m.multi };
      // Une vieille réponse arrivée après une plus récente ne la remplace pas dans le téléphone non plus.
      const deja2 = LS.get("cp_data2", null);
      if (!(deja2 && deja2.at > raw.at && merUtile(deja2.s)) && LS.set("cp_data2", raw)) oublier("cp_meteo");
      // La mer vient d'arriver : le réseau marche, on enlève « Pas de réseau » (coupure brève pendant la requête), sauf si le
      // téléphone se dit encore hors ligne.
      if (actuel()) { lastOk = navigator.onLine !== false; if (lastOk) banner(""); }
      const data = parseData(raw);
      return ranger("meteo", n, () => { state.data = data; etat.mer = "ok"; });
    }
    if (actuel()) lastOk = false;
    ranger("meteo", n, () => { etat.mer = "echec"; });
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
  let ventDemande = 0, ventRecu = 0; // une réponse ancienne n'écrase pas une plus récente
  async function fetchVent(force) {
    const cached = state.ventRaw, nv = ++ventDemande;
    if (!force && cached && cached.sig === ventSig() && Date.now() - cached.at < 45 * 60 * 1000) return cached;
    try {
      const { j } = await fetchT(window.DATA.ventUrl(SPOTS), DELAI.vent);
      if (!Array.isArray(j) || j.length !== SPOTS.length) throw new Error("réponse inattendue");
      const raw = { at: Date.now(), ids: SPOTS.map(s => s.id), sig: ventSig(), pos: SPOTS.map(s => [+s.lat.toFixed(4), +s.lon.toFixed(4)]), r: j };
      if (nv < ventRecu) return state.ventRaw;
      ventRecu = nv;
      LS.set("cp_vent", raw);
      state.ventRaw = raw;
      return raw;
    } catch (e) { return cached; } // pas grave : vent des zones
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
  // 24 déc. 2026 (contrôle) : chaque fleuve a sa propre heure de réception (at). Un fleuve qui ne répond pas garde sa dernière valeur et
  // est redemandé au chargement suivant (avant : liste incomplète resservie 30 min, ex. page rechargée pendant le téléchargement,
  // et mauvais 1er pendant 30 min). cp_flow garde le format d'avant { at, rivers } ; at = 0 si un fleuve manque : l'ancienne version
  // de l'appli redemande alors tout.
  const DEBIT_NEUF = 30 * 60 * 1000;
  function debitsGardes() {
    const c = LS.get("cp_flow", null), out = {};
    Object.keys(window.RIVERS).forEach(k => {
      const r = c && c.rivers && c.rivers[k];
      if (r && Array.isArray(r.pts) && r.pts.length >= 6 && r.pts.every(p => Array.isArray(p) && isFinite(p[0]) && isFinite(p[1])))
        out[k] = { name: window.RIVERS[k].name, pts: r.pts, ref: null, at: isFinite(r.at) ? r.at : +c.at || 0 };
    });
    return withRefs(out);
  }
  const debitsVieux = l => Object.keys(window.RIVERS).filter(k => !l[k] || !(Date.now() - l[k].at < DEBIT_NEUF)); // à redemander
  const sansHabituel = () => { const R = storedRefs(); return Object.keys(window.RIVERS).some(k => !R[k]); };
  async function fetchFlows(force) {
    const g = debitsGardes(), ask = force ? Object.keys(window.RIVERS) : debitsVieux(g);
    if (!ask.length && !sansHabituel()) return g;
    const since = new Date(Date.now() - 16 * 86400000).toISOString().slice(0, 19); // 16 j : mémoire des crues (couleur de l'eau)
    await fetchFlowRefs();
    const recus = {};
    await Promise.all(ask.map(async key => {
      const rv = window.RIVERS[key];
      try {
        const url = `https://hubeau.eaufrance.fr/api/v2/hydrometrie/observations_tr?code_entite=${rv.station}&grandeur_hydro=Q&timestep=60&date_debut_obs=${since}&size=500&fields=date_obs,resultat_obs`;
        const { j } = await fetchT(url, DELAI.debits);
        const pts = (j.data || []).map(o => [Date.parse(o.date_obs), o.resultat_obs == null ? null : o.resultat_obs / rv.div]).filter(p => isFinite(p[0]) && p[1] != null).sort((a, b) => a[0] - b[0]);
        if (pts.length >= 6) recus[key] = { name: rv.name, pts, ref: null, at: Date.now() };
      } catch (e) { /* station muette : dernière valeur gardée, sinon la pluie */ }
    }));
    // Relu maintenant : un autre passage a pu ranger un fleuve entre-temps ; on garde toujours le plus récent.
    const rivers = {}, avant = debitsGardes();
    Object.keys(window.RIVERS).forEach(k => { const l = [avant[k], (state.flows || {})[k], recus[k]].filter(Boolean).sort((a, b) => b.at - a.at); if (l.length) rivers[k] = l[0]; });
    withRefs(rivers);
    const l = Object.keys(window.RIVERS);
    if (Object.keys(recus).length) LS.set("cp_flow", { at: l.every(k => rivers[k]) ? Math.min(...l.map(k => rivers[k].at)) : 0, rivers });
    return rivers;
  }
  // ---------- Houle mesurée (bouées Candhis d'Espiguette et de Sète) ----------
  // Rangée toutes les 3 h environ par la tâche GitHub « alertes » dans la branche « donnees » (la clé Candhis ne peut pas être
  // dans l'appli, qui est publique). Gardée sur le téléphone : sans réseau, on affiche la dernière reçue avec son heure.
  const HOULE_URL = "https://raw.githubusercontent.com/nicolasbonini1-commits/Carte-peche/donnees/houle.json";
  let houleRatee = false; // dernier relevé des bouées pas reçu : dit en bas de page
  // Fichier des bouées : seules les entrées lisibles sont gardées (24 déc. 2026 : une seule entrée vide faisait disparaître la liste).
  const objets = l => Array.isArray(l) ? l.filter(x => x && typeof x === "object") : [];
  const nombres = l => objets(l).map(m => { const o = { ...m }; ["h", "hmax", "per", "dir", "sst"].forEach(k => { if (k in o && typeof o[k] !== "number") o[k] = null; }); return o; });
  const houleSaine = d => d && Array.isArray(d.bouees) ? { ...d, bouees: objets(d.bouees).map(b => ({ ...b, mesures: nombres(b.mesures), prevu: nombres(b.prevu) })) } : null;
  async function fetchHoule(force) {
    const cached = LS.get("cp_houle", null);
    if (!force && cached && Date.now() - cached.at < 20 * 60 * 1000) return houleSaine(cached.d);
    try {
      const { r, j: d } = await fetchT(HOULE_URL, DELAI.houle, { cache: "no-store" });
      if (!r.ok) throw new Error("HTTP " + r.status);
      if (!d || !Array.isArray(d.bouees)) throw new Error("réponse inattendue");
      LS.set("cp_houle", { at: Date.now(), d });
      houleRatee = false;
      return houleSaine(d);
    } catch (e) { houleRatee = true; return cached ? houleSaine(cached.d) : null; }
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
      for (const l of Object.values(d.postes)) for (const p of l) { try { await fetch(PHOTOS_BASE + p.fichier); } catch (e) { return; } }
    } catch (e) { /* sans réseau : la liste gardée reste affichée */ }
  }
  function renderPhotos(s) {
    const age = p => Math.round((new Date().setHours(0, 0, 0, 0) - new Date(p.date).setHours(0, 0, 0, 0)) / 86400000); // jours du calendrier
    const l0 = state.photos && state.photos.postes ? state.photos.postes[String(s.id)] || [] : null;
    if (l0 === null) return `<p class="sub">📷 Photos satellite : liste pas encore reçue.</p>`;
    const l = l0.filter(p => age(p) <= PHOTOS_JOURS);
    if (!l.length) return `<p class="sub">📷 Pas de photo satellite sans nuage de ce poste ces ${PHOTOS_JOURS} derniers jours.</p>`;
    const quand = p => { const t = new Date(p.date), j = age(p);
      return `${dayName(t)} à ${hm(t)} · ${j <= 0 ? "aujourd'hui" : j === 1 ? "hier" : `il y a ${j} j`}`; };
    return `<details class="photos"><summary>📷 Photos satellite (${l.map(p => dayName(new Date(p.date))).join(", ")})</summary>
      ${l.map(p => `<figure><a href="${esc(PHOTOS_BASE + p.fichier)}" target="_blank" rel="noopener"><img src="${esc(PHOTOS_BASE + p.fichier)}" alt="Photo satellite du poste" loading="lazy"
        onerror="this.closest('figure').querySelector('figcaption').insertAdjacentHTML('beforeend',' · <b>image pas encore gardée sur ce téléphone</b>');this.remove()"></a>
        <figcaption class="sub">${quand(p)} · nuages : ${p.nuages_poste} % au poste${p.nuages_photo != null ? `, ${p.nuages_photo} % sur la photo` : ""}</figcaption></figure>`).join("")}
      <p class="sub">Point rouge = le poste, jaunes = points autour ; image de 3 km de large. Couleur de l'eau à l'œil : une indication, pas une mesure (l'eau a pu changer depuis). Photo gardée seulement sans nuage, ${PHOTOS_JOURS} jours au plus. Contient des données Copernicus Sentinel modifiées (ESA), via Earth Search.</p></details>`;
  }
  function remplirPhotos() {
    const box = document.querySelector("#photoBox");
    if (box && state.selected != null) { const s = SPOTS.find(x => x.id === state.selected); if (s) box.innerHTML = renderPhotos(s); }
  }
  // Note houle sur 5 d'un poste à l'heure i, pour le loup et la dorade (facteur « Mer » de la note).
  function seaNow(spot, i) {
    const c = conditions(spot, i);
    if (c.hsLocal == null) return null;
    const fl = sp => M.score(spot, sp, c).factors.find(f => f.k === "Mer");
    const a = fl("loup"), d = fl("dorade");
    const f1 = v => v.toFixed(1).replace(".", ",");
    const src = (c.waveSrc === "mesure" ? `mesurée à la bouée ${c.waveBuoy}` : c.waveSrc === "bouée gardée" ? `dernière mesure de la bouée ${c.waveBuoy}, prévision pas encore reçue`
      : c.waveSrc === "prévision corrigée" ? `prévue, corrigée par la bouée ${c.waveBuoy}` : "prévue")
      + (merMode() === "gardee" && c.waveSrc !== "mesure" ? `, prévision reçue ${quand(state.data.mer.at)}` : "");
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
      const src = list[0].n.src === "mesure" ? "mesurée" : list[0].n.src === "prévision corrigée" ? "prévue, corrigée par la bouée" : list[0].n.src === "bouée gardée" ? "dernière mesure de la bouée, prévision pas encore reçue" : "prévue (pas de mesure récente)";
      return `<details class="houle-effet"><summary><b>Effet sur la pêche, postes de la bouée ${esc(b.nom)}</b> : de ${lo} à ${hi}/5 (houle ${src})</summary>
        <table><thead><tr><th>Poste</th><th>Houle au poste</th><th>Loup</th><th>Dorade</th></tr></thead><tbody>${list.map(x =>
          `<tr><td>${x.s.id}. ${esc(x.s.name)}</td><td>${f1(x.n.hs)} m${x.n.long ? " · houle longue" : ""}${x.n.falling ? " · retombe" : ""}</td><td><b>${x.n.loup}/5</b></td><td><b>${x.n.dorade}/5</b></td></tr>`).join("")}</tbody></table></details>`;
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
    refsMem = refs;
    if (got) LS.set("cp_qref", { at: fresh ? cached.at : Date.now(), refs });
    return refs;
  }
  // Débits habituels déjà rangés dans le téléphone (sans réseau) : pour les rattacher aux débits gardés en mémoire.
  let refsMem = {}; // copie en mémoire, si le téléphone n'a plus de place
  const storedRefs = () => { const c = LS.get("cp_qref", null); return { ...refsMem, ...((c && c.refs) || {}) }; };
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
  const waterHelp = () => `<details class="help"><summary>Que veut dire chaque couleur d'eau ?</summary><ul>${M.WATER_TXT.map(([k, v]) => `<li><b>${k}</b> : ${v}</li>`).join("")}</ul></details>`;

  // ---------- Relevé « Je suis sur place » (ajout du 20 nov. 2026) ----------
  // 3 réponses en gros boutons. Gardé sur le téléphone (marche sans réseau), avec les estimations de l'appli au même moment,
  // pour comparer plus tard (par Claude, depuis les tickets GitHub ; pas de tableau dans l'appli, à la demande de Nico).
  const REL = {
    eau: { label: "Eau", opts: ["claire", "piquée", "teintée", "marron"] },
    mer: { label: "Mer", opts: ["calme", "agitée", "forte"] },
    pechable: { label: "Pêchable", opts: ["oui", "non"] }
  };
  state.releves = liste("cp_releves");
  const saveReleves = ch => garder("cp_releves", state.releves, ch);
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
    if (c.merProv) out.mer_provisoire = c.merProv; // prévision de mer pas encore reçue (24 déc. 2026)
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
      state.releves = relire("cp_releves", state.releves); state.releves.unshift(rel); const ok = saveReleves({ plus: [rel.id] });
      if (!ok) toast(PLEIN, 10000);
      box.innerHTML = `<p>${ok ? `<b>Relevé enregistré à ${hm(now)}</b> sur ce téléphone.` : `<b class="warn">${PLEIN}</b>`}</p>
        <div class="row"><button type="button" class="btn primary" id="relLog">Noter ma sortie ici</button><button type="button" class="link" id="relUndo">Annuler ce relevé</button></div>`;
      $("#relLog").onclick = () => { closeSheet(); prefillCarnet(rel); };
      $("#relUndo").onclick = () => { state.releves = relire("cp_releves", state.releves).filter(x => x.id !== rel.id); saveReleves({ moins: [rel.id] }); box.hidden = true; renderReleves(); toast("Relevé annulé"); };
      renderReleves();
    };
  }
  // Pré-remplit « Noter une sortie » avec le relevé : poste, date, heure, couleur de l'eau, et une ligne de notes.
  const WATER_CARNET = { claire: "claire", "piquée": "piquée", "teintée": "teintée", marron: "très chargée" };
  function prefillCarnet(rel) {
    showView("carnet");
    const t = new Date(rel.t);
    $("#fSpot").value = rel.poste; $("#fDate").value = localKey(t); $("#fStart").value = `${pad(t.getHours())}:${pad(t.getMinutes())}`;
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
  // Point hors classement : ses notes n'ont pas de sens, elles restent dans le téléphone et ne partent pas dans le ticket (24 déc. 2026).
  function sansNotes(r) {
    const s = SPOTS.find(x => x.id === r.poste); if (!s || !sansNote(s) || !r.appli) return r.appli;
    const { note_loup, note_dorade, ...a } = r.appli; return a;
  }
  function issueFor(list) {
    const d = new Date(list[0].t); // list : du plus ancien au plus récent
    const title = `Relevés sur place : ${dayName(d)}${list.length > 1 ? ` (${list.length})` : ""}`;
    const body = `Relevés « Je suis sur place » envoyés depuis l'appli (${list.length}).\n\n${list.map(releveLine).join("\n")}\n\n` +
      "<details><summary>Données (pour Claude)</summary>\n\n```json\n" + JSON.stringify(list.map(({ envoye, nom, ...r }) => ({ ...r, appli: sansNotes(r), peche: pecheOf(r) }))) + "\n```\n</details>\n";
    return `${ISSUE_URL}?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
  }
  function renderReleves() {
    const box = $("#relevesBox"); if (!box) return;
    const todo = state.releves.filter(r => !r.envoye);
    renderExport();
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
    const url = issueFor(batch), envoyee = new Map(batch.map(r => [r.id, JSON.stringify(pecheOf(r))])); // pêche écrite dans le ticket
    window.open(url, "_blank", "noopener");
    const rest = todo.length - batch.length;
    const c = $("#sendConfirm"); c.hidden = false;
    c.innerHTML = `<p>GitHub s'ouvre avec ${batch.length} relevé(s) déjà écrits : touche <b>« Submit new issue »</b>, puis reviens ici.${rest ? ` Il en restera ${rest} pour un 2e ticket.` : ""}</p>
      <div class="row"><button type="button" class="btn primary" id="sentYes">C'est envoyé</button><button type="button" class="btn" id="sentNo">Pas encore</button></div>`;
    $("#sentYes").onclick = () => { const at = new Date().toISOString(), touches = []; state.releves = relire("cp_releves", state.releves); state.carnet = relire("cp_carnet", state.carnet);
      // Sortie notée (dans l'autre fenêtre) après l'ouverture du ticket : la pêche n'y est pas, le relevé repartira avec elle.
      state.releves.forEach(r => { if (!envoyee.has(r.id)) return; touches.push(r.id); if (JSON.stringify(pecheOf(r)) === envoyee.get(r.id)) r.envoye = at; else { r.envoye = null; r.complement = true; } });
      saveReleves({ modif: touches }); renderReleves(); toast("Relevés marqués comme envoyés"); };
    $("#sentNo").onclick = renderReleves; // liste à jour, confirmation fermée
  }

  // ---------- Temps de route (OSRM) ----------
  async function computeDrive() {
    const o = state.origin; // si le départ change pendant la requête, la réponse de l'ancien départ est jetée (24 déc. 2026)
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
    if (state.origin !== o) return;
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
  // 24 déc. 2026 : tant que la prévision de mer n'est pas reçue (state.data.mer), trois cas, du plus sûr au moins sûr :
  //  « gardee »   : la prévision de mer précédente (moins de 4 jours), corrigée par les bouées comme d'habitude ;
  //  « bouee »    : pas de prévision gardée → dernière mesure de la bouée (24 h au plus [P]), supposée constante pour la suite ;
  //  « inconnue » : ni l'une ni l'autre → le facteur « Mer » vaut 1 (modèle inchangé), la note est trop haute, et on le dit.
  const BOUEE_GARDEE_MAX = 24 * 3600000;
  function boueeGardee(camp) {
    const H = state.houle, l = H && Array.isArray(H.bouees) ? H.bouees : [];
    const der = b => { const ms = (b && b.mesures || []).filter(m => m.h != null), m = ms[ms.length - 1]; return m && Date.now() - Date.parse(m.t) <= BOUEE_GARDEE_MAX ? { b, m, t: Date.parse(m.t) } : null; };
    // Bouée du poste d'abord ; si elle est muette, l'autre (≈ 30 km à côté) plutôt que rien.
    return der(l.find(b => b.camp === camp)) || l.filter(b => b.camp !== camp).map(der).find(Boolean) || null;
  }
  // "ok" = mer du jour reçue ; sinon ce qui la remplace en ce moment.
  function merMode() {
    const X = state.data && state.data.mer; if (!X) return "ok";
    return X.mode === "gardee" ? "gardee" : boueeGardee("03001") ? "bouee" : "inconnue";
  }
  const waveCache = {};
  function offshoreSeries(spot) {
    const D = state.data, H = state.houle, camp = M.buoyFor(spot), vide = !!D.mer && D.mer.mode === "vide";
    const g = vide ? boueeGardee(camp) : null;
    const key = `${D.fetchedAt.getTime()}|${H ? H.genere : "-"}|${camp}|${zoneOf(spot)}|${!D.mer ? "" : D.mer.mode + D.mer.at + (g ? g.b.camp + g.m.t : "")}`;
    if (waveCache[key]) return waveCache[key];
    if (vide) return (waveCache[key] = D.times.map(t => {
      const rien = { hs: null, dir: null, per: null, src: "inconnue" };
      if (!g) return rien;
      // prevu vidé : la correction « mesuré ÷ prévu » n'a pas de sens sans prévision.
      const w = M.offshoreWave({ ...g.b, prevu: [] }, t.getTime(), { hs: null, dir: null, per: null });
      if (w.hs != null) return w;
      return t.getTime() > g.t ? { hs: g.m.h, dir: g.m.dir ?? null, per: g.m.per ?? null, src: "bouée gardée", at: g.t, buoy: g.b.nom } : rien;
    }));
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
    if (sst == null && D.mer && D.mer.mode === "vide") { const g = boueeGardee(M.buoyFor(spot)); if (g && g.m.sst != null) sst = g.m.sst; } // eau à la bouée en attendant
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
      hsLocal, hsOff: w.hs, waveDir: w.dir, period: w.per, waveSrc: w.src, waveBuoy: w.buoy, waveRatio: w.ratio, waveAt: w.at, falling, rising, rain72, rain7, apiCoast, apiBasin, flow, sst, turb,
      merProv: !D.mer ? null : hsLocal == null ? "mer inconnue" : D.mer.mode === "gardee" ? "ancienne prévision de mer" : "houle de la bouée",
      future: D.times[i].getTime() > Date.now() + 3 * 3600000
    };
  }

  // Facteur « Carnet » (nouvelle formule du 25 nov. 2026, voir M.learnCarnet) : calculé une fois par carnet et par espèce.
  // Note du modèle à chaque sortie : celle gardée dans la sortie (snapshot), sinon la moyenne des sorties qui en ont une,
  // sinon 0,5 (aucune note connue : une valeur commune à toutes les sorties ne change rien au calcul « observé / attendu »).
  const learnCache = {};
  function learnFor(spot, species, p) {
    const sorties = state.carnet.filter(e => e.species === species || e.species === "les deux");
    if (!sorties.some(e => e.spotId === spot.id)) return { n: 0, k: 0, factor: 1 };
    // Les relevés comptent dans la clé : « pêchable : non » sur place écarte la sortie liée (réglage du 25 nov., voir M.learnCarnet).
    // Sortie notée sans prévision de mer (bouée seule ou houle inconnue) : sa note est fausse, on ne s'y fie pas (24 déc. 2026) ;
    // elle est recalculée dès que la mer arrive (rattraperNotes).
    const fausse = e => !!(e.snapshot && e.snapshot.merProvisoire && e.snapshot.merProvisoire !== "ancienne prévision de mer");
    const key = `${species}|${state.carnet.map(e => e.id + (fausse(e) ? "p" : "")).join(",")}|${state.releves.map(r => r.id + (r.vu && r.vu.pechable || "")).join(",")}`;
    if (!learnCache[key]) {
      const note = e => { const s = e.snapshot; const v = s && !fausse(e) ? (species === "loup" ? s.scoreLoup : s.scoreDorade) : null; return v != null ? M.clamp(v / 100, 0.05, 1) : null; };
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
    return direMer(learn.n || learn.ecart ? M.score(spot, species, c, learn) : base, c);
  }
  // Mer provisoire : la phrase du facteur « Mer » le dit (la valeur du facteur, elle, vient du modèle sans changement).
  function direMer(r, c) {
    if (!c.merProv || c.waveSrc === "mesure") return r;
    const f = r.factors.find(x => x.k === "Mer");
    f.why += c.hsLocal == null ? " : houle pas encore reçue, comptée 100 %, la note est donc trop haute"
      : c.waveSrc === "bouée gardée" ? `, houle de la bouée ${c.waveBuoy} (mesurée à ${hm(new Date(c.waveAt))}) supposée constante : prévision pas encore reçue`
      : ` · prévision de mer reçue ${quand(state.data.mer.at)}, la nouvelle n'est pas encore là`;
    return r;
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
  function computePlan() {
    state.results = planFor(departDate());
    paquets(state.results);
  }
  // Ex aequo (24 déc. 2026, audit action 5) : un écart de 3 points ou moins ne veut rien dire (grille [P], règle du 20 nov.).
  // Paquets faits en descendant : le 1er poste ouvre un paquet, ceux à 3 points ou moins de lui y entrent, le suivant ouvre
  // le paquet d'après. Affichage seulement : l'ordre, le rang et les notes ne changent pas.
  const EX_AEQUO = 3;
  function paquets(res) {
    const out = [];
    res.filter(r => r.feasible && classe(r.spot)).forEach(r => {
      const p = out[out.length - 1];
      if (p && p[0].score - r.score <= EX_AEQUO) p.push(r); else out.push([r]);
    });
    out.forEach(p => p.forEach(r => { r.paquet = p; }));
    return out;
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
      // Heures interdites (champ « interdit », 24 déc. 2026) : retirées de la fenêtre. Toutes interdites = poste non proposé.
      // Minutes comptées sur la vraie fenêtre [arrivée, départ], pas sur les heures de la météo (arrivée après la demie, 24 déc. 2026).
      let regle = null, retirees = 0, permises = idx.length;
      if (spot.interdit) {
        const x = R.fenetre(spot, start, end); regle = x.regle; retirees = x.minutes;
        const permis = idx.filter(i => { const g = interditA(spot, D.times[i]); if (g) regle = regle || g; return !g; });
        permises = permis.length; idx.splice(0, idx.length, ...permis);
      }
      const hours = idx.map(i => ({ i, t: D.times[i], ...bestSpecies(spot, i) }));
      const scores = hours.map(h => h.score);
      const max = scores.length ? Math.max(...scores) : 0;
      const mean = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
      const best = hours.reduce((a, b) => (b.score > (a ? a.score : -1) ? b : a), null);
      const reste = fishMin - retirees, feasible = reste >= 45 && hours.length > 0;
      // regle : une partie au moins de la fenêtre est interdite. interdit : c'est elle qui empêche d'y aller (« tout » = plus une heure permise).
      return { spot, drive, start, end, fishMin: reste, feasible, hours, best, score: Math.round(0.6 * max + 0.4 * mean),
        ...(regle ? { regle, interdit: !feasible && fishMin >= 45 ? (permises ? "partie" : "tout") : false } : {}) };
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
      .map(c => ({ ...c, top: planFor(c.dep)[0] })).filter(c => c.top && c.top.feasible && classe(c.top.spot))
      .sort((a, b) => b.top.score - a.top.score).slice(0, 4);
    if (!rows.length) { $("#when").innerHTML = ""; return; }
    $("#when").innerHTML = `<h3>Quand partir ? (${state.plan.hours} h dispo)</h3>` + rows.map((c, k) => `
      <div class="when-row">${pill(c.top.score, true)}<span class="spot-main"><b>${dayName(c.dep)} · ${c.label} · départ ${hm(c.dep)}</b>
      <small>${esc(c.top.spot.name)} · meilleure heure ${hm(c.top.best.t)}</small></span>
      <button class="btn small" data-when="${k}">Choisir</button></div>`).join("");
    document.querySelectorAll("[data-when]").forEach(b => b.onclick = () => {
      const c = rows[+b.dataset.when];
      state.plan.day = String(c.d); state.plan.depart = `${pad(c.dep.getHours())}:${pad(c.dep.getMinutes())}`;
      $("#pDay").value = state.plan.day; $("#pDepart").value = state.plan.depart; LS.set("cp_plan", state.plan); render();
      window.scrollTo({ top: 0, behavior: "smooth" }); // « Meilleur choix » est en haut depuis le 24 déc. 2026
    });
  }

  // ---------- Rendu ----------
  function render() {
    applyThemeOnly();
    if (!state.data) return;
    const remettre = repere();
    computePlan();
    drawMarkers();
    renderProvisoire();
    renderAlerts();
    renderReco();
    renderWhen();
    renderList();
    renderConditions();
    $("#legend").innerHTML = PAL[theme()].map((c, k) => `<i style="background:${c}" title="${M.CLASS_LABELS[k]}"></i>`).join("") + `<small class="sub">&nbsp;faible → forte</small>`;
    const D = state.data, dt = etatDebits();
    const mfUntil = D.multi && D.mfEnd > 0 ? ` · Météo-France jusqu'au ${dayName(D.times[D.mfEnd])} ${D.times[D.mfEnd].getHours()} h, puis ECMWF` : D.multi ? "" : " · modèle par défaut d'Open-Meteo (Météo-France indisponible)";
    $("#fresh").textContent = `Météo du ${dayName(D.fetchedAt)} à ${hm(D.fetchedAt)}${mfUntil} · débits : ${dt.utile.length}/${Object.keys(window.RIVERS).length} fleuves${dt.vieux.length ? ` (trop ancien : ${dt.vieux.map(nomFleuve).join(", ")})` : ""}${dt.sansRef.length ? ` (débit habituel manquant : ${dt.sansRef.map(nomFleuve).join(", ")})` : ""} · routes : ${state.drive ? state.drive.src : "—"} depuis ${esc(state.origin.name)}${ventPoste(SPOTS[0]) ? "" : " · vent des zones (vent au poste pas reçu)"}${houleRatee ? ` · bouées pas reçues${state.houle ? ` (relevé gardé ${quand(state.houle.genere)})` : ""}` : ""}`;
    remettre();
  }
  // Un redessin change la hauteur des blocs du haut : sans repère, la liste (ou le réglage qu'on touche) sauterait sous le doigt.
  // Repère = le réglage en cours d'utilisation s'il est à l'écran, sinon le bloc situé en haut de l'écran (24 déc. 2026).
  function repere() {
    const sec = $("#sortie"); if (sec.hidden || window.scrollY < 5 && !sec.contains(document.activeElement)) return () => { };
    const haut = $("header.top").getBoundingClientRect().bottom, vu = el => { const r = el.getBoundingClientRect(); return r.bottom > haut && r.top < innerHeight; };
    const a = document.activeElement, el = a && a.id && sec.contains(a) && vu(a) ? a : [...sec.children].find(x => !x.hidden && x.getBoundingClientRect().bottom > haut);
    if (!el) return () => { };
    const y = el.getBoundingClientRect().top;
    return () => { const d = el.getBoundingClientRect().top - y; if (Math.abs(d) > 1) window.scrollBy(0, d); };
  }

  // ---------- Classement provisoire (24 déc. 2026, audit actions 2 et « afficher sans la mer ») ----------
  // etat : où en est chaque service. "attente" = requête en cours, "ok", "echec" = pas reçu.
  // Constat de l'audit : sans les débits, le Petit Rhône était 1er (95) ; avec, 2e (81). Tant qu'une donnée qui compte manque,
  // on le dit au-dessus du « Meilleur choix ». Ne tiennent PAS le bandeau allumé pour toujours, car l'appli a un secours normal :
  // vent au poste (vent de la zone), routes (estimation), bouées (prévision seule) : dits en bas de page, dans #fresh.
  const etat = { mer: "", debits: "", houle: "", vent: "", routes: "" };
  const meteoVieille = () => !!state.data && Date.now() - state.data.fetchedAt > NEUF; // plus de 45 min
  let miseAJour = false; // vrai tant qu'on montre les prévisions gardées, en attendant la nouvelle météo (bandeau du haut)
  const nomFleuve = k => window.RIVERS[k].name.split(" ")[0];
  // Fleuves : absents (rien), vieux (dernière mesure de plus de 36 h : flowAt ne s'en sert plus), sansRef (débit habituel manquant),
  // gardes (pas mis à jour depuis plus de 3 h [P], valeur encore utilisable).
  function etatDebits() {
    const F = state.flows || {}, now = new Date(), l = Object.keys(window.RIVERS), utile = l.filter(k => F[k] && flowAt(k, now));
    return { absents: l.filter(k => !F[k]), vieux: l.filter(k => F[k] && !flowAt(k, now)), utile, sansRef: utile.filter(k => !F[k].ref), gardes: utile.filter(k => Date.now() - F[k].at > 3 * 3600000) };
  }
  function manques() {
    const D = state.data, out = []; if (!D) return out;
    // Bandeau du haut déjà affiché (pas de réseau, ou mise à jour en cours) : on ne répète pas « en route ».
    const muet = navigator.onLine === false || miseAJour || !$("#banner").hidden;
    const d = etatDebits(), noms = l => l.map(nomFleuve).join(", ");
    const attente = etat.debits === "attente" && !muet;
    if (attente) out.push({ k: "debits", attente, txt: "débits des fleuves" + (d.absents.length + d.vieux.length ? " (en attendant, la pluie sert d'estimation, moins sûre : une crue peut tout changer)" : " (en attendant, les derniers reçus)") });
    else {
      const l = [];
      if (d.absents.length) l.push(`débit pas reçu : ${noms(d.absents)} (estimé d'après la pluie, moins sûr : une crue peut être mal vue)`);
      if (d.vieux.length) l.push(`débit trop ancien, plus de 36 h : ${noms(d.vieux)} (estimé d'après la pluie, moins sûr : une crue peut être mal vue)`);
      if (d.sansRef.length) l.push(`débit habituel pas reçu : ${noms(d.sansRef)} (impossible de dire si le fleuve est haut)`);
      if (d.gardes.length && !muet) l.push(`débit pas mis à jour : ${noms(d.gardes)} (valeur reçue ${quand(Math.min(...d.gardes.map(k => state.flows[k].at)))})`);
      if (l.length) out.push({ k: "debits", debits: true, attente: false, txt: l.join(" ; ") });
    }
    const mode = merMode();
    if (mode !== "ok") {
      const g = mode === "bouee" ? boueeGardee("03001") : null, b = etat.mer === "attente" ? "prévision de mer en route" : "prévision de mer pas reçue";
      const r = state.results[0], loin = mode !== "inconnue" && r && r.best && conditions(r.spot, r.best.i).hsLocal == null;
      out.push({ k: "mer", mer: true, attente: etat.mer === "attente", txt: mode === "inconnue" || loin
        ? `${b}, houle inconnue : la mer n'est pas comptée, la note est trop haute et le danger de la mer n'est pas évalué`
        : mode === "gardee" ? `${b} : en attendant, celle reçue ${quand(D.mer.at)}`
        : `${b} : en attendant, houle mesurée aux bouées (${g.b.nom} ${g.m.h.toFixed(1).replace(".", ",")} m ${quand(g.t)}), supposée constante` });
    }
    // Mer reçue, mais sans houle à l'heure conseillée (série coupée ou trou) : le classement reste celui du modèle, et on le dit.
    else {
      const l = state.results.filter(r => r.feasible && classe(r.spot) && r.best), sans = l.filter(r => conditions(r.spot, r.best.i).hsLocal == null);
      if (sans.length) out.push({ k: "mer", mer: true, attente: false, txt: `houle inconnue à cette heure ${sans.length === l.length ? "" : `pour ${sans.length} poste(s) (${sans.slice(0, 3).map(r => r.spot.name).join(", ")}${sans.length > 3 ? "…" : ""}) `}: la mer n'y est pas comptée, la note est trop haute et le danger de la mer n'est pas évalué` });
    }
    if (!muet) {
      if (etat.houle === "attente") out.push({ k: "houle", attente: true, txt: "houle des bouées" });
      if (etat.vent === "attente") out.push({ k: "vent", attente: true, txt: "vent au poste" });
      if (etat.routes === "attente") out.push({ k: "routes", attente: true, txt: "temps de route" });
    }
    return out;
  }
  function renderProvisoire() {
    const el = $("#provisoire"), l = manques();
    el.hidden = !l.length; el.dataset.manque = l.map(x => x.k).join(",");
    // Prévisions de plus de 45 min montrées après une mise à jour ratée (pas de réseau) : le classement reste à confirmer.
    state.provisoire = !!l.length || miseAJour || meteoVieille();
    if (!l.length) { el.innerHTML = ""; return; }
    const route = l.filter(x => x.attente && !x.mer), reste = l.filter(x => !x.attente || x.mer), rate = l.some(x => !x.attente);
    const horsLigne = navigator.onLine === false; // un nouvel essai est-il vraiment prévu ?
    const essai = !horsLigne && l.some(x => !x.attente && (x.mer && merMode() !== "ok" ? retryT : x.debits && debitT) != null);
    // Plus rien en route ni prévu (ex. station en panne depuis des heures) : on ne promet plus que ça va changer.
    el.innerHTML = `<b>Classement provisoire :</b> ${horsLigne || essai || l.some(x => x.attente) ? "il peut encore changer" : "il manque une donnée"}.<ul>`
      + (route.length ? `<li>En route : ${esc(route.map(x => x.txt).join(", "))}.</li>` : "")
      + reste.map(x => `<li>${esc(x.txt[0].toUpperCase() + x.txt.slice(1))}.</li>`).join("") + "</ul>"
      + (rate ? `<small>${horsLigne || essai ? "Nouvel essai automatique, ou touche" : "Touche"} « Mettre à jour » pour réessayer.</small>` : "");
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
    const mode = merMode(); // mer pas encore reçue : les coups de mer ne sont pas calculés, ou le sont sur l'ancienne prévision
    const sansMer = mode === "bouee" || mode === "inconnue";
    // Mer reçue mais trouée dans les 72 h : le calcul des coups de mer (M.alerts) lit 0 m dans les trous.
    const D = state.data, i0 = D.times.findIndex(t => t >= now), trou = sansMer ? -1 : D.times.findIndex((t, i) => i >= i0 && i <= i0 + 72 && ["W", "C", "E"].some(z => D.S[z] && D.S[z].hs[i] == null));
    $("#alerts").innerHTML = `<h3 class="nomt">Les 3 prochains jours</h3>` +
      (sansMer ? `<div class="alert a-info" id="alertesSansMer"><b>Coups de mer pas encore calculés</b><br><small>La prévision de mer n'est pas reçue : méfie-toi, il peut y en avoir un.</small></div>`
        : trou >= 0 ? `<div class="alert a-info" id="alertesSansMer"><b>Coups de mer : prévision incomplète</b><br><small>La houle manque à partir du ${dayName(D.times[trou])} à ${hm(D.times[trou])} : un coup de mer peut ne pas être annoncé.</small></div>` : "") +
      (list.length ? list.map(a => `<div class="alert ${cls[a.level]}"><b>${icon[a.kind] || ""} ${esc(a.title)}</b><br><small>${esc(a.text)}</small></div>`).join("")
        : `<p class="sub">Rien de marquant : ${sansMer || trou >= 0 ? "ni vent fort" : "ni coup de mer, ni vent fort"}, ni fortes pluies prévus.</p>`) +
      (mode === "gardee" ? `<p class="sub">Coups de mer calculés avec la prévision de mer reçue ${quand(state.data.mer.at)}.</p>` : "") +
      `<details><summary>Fleuves maintenant</summary><ul class="rivers">${rivers}</ul>
       <p class="sub"><a href="https://www.vigicrues.gouv.fr/" target="_blank" rel="noopener">Vigicrues</a> · <a href="https://www.meteolanguedoc.com/" target="_blank" rel="noopener">Météo Languedoc</a> (prévisionnistes, à lire en complément)</p></details>`;
  }
  function applyThemeOnly() { document.documentElement.dataset.theme = theme(); }

  function pill(score, feasible) {
    const pal = PAL[theme()];
    const c = feasible ? pal[M.classOf(score)] : "#8a8f96";
    return `<span class="pill" style="background:${c};color:${encre(c)}">${feasible ? score : "—"}</span>`;
  }

  // Points hors classement (étang, embouchure pas calée) : le modèle n'est pas fait pour eux, donc aucune note affichée, ni pastille,
  // ni bande de couleurs (24 déc. 2026, audit action 4). Le calcul reste fait en interne, rien d'autre ne change.
  const sansNote = s => !!s.horsClassement;
  const HORS = `<span class="hors">hors classement</span>`;
  const NOPE = `<span class="interdit">interdit</span>`;
  // Étiquette d'un poste : interdit > hors classement > pastille de note.
  const etiquette = r => r.interdit ? NOPE : sansNote(r.spot) ? HORS : pill(r.score, r.feasible);

  // Règles déjà écrites dans la fiche du poste (js/spots.js) : champ « reglement », et « attention » quand il parle d'interdiction
  // ou de règlement (c'est là que se trouve celle de Carnon). Texte recopié tel quel.
  const reglesTexte = s => [/interdi|règlement|restriction/i.test(s.attention || "") ? s.attention : "", s.reglement || ""].filter(Boolean).join(" ");
  // Morceaux du texte qui disent l'interdiction, jamais coupés au milieu : de la virgule (ou du point) d'avant jusqu'à la fin de la
  // phrase, sans regarder dans les parenthèses. « Texte » s'il n'y en a pas (24 déc. 2026 : l'extrait s'arrêtait juste avant la règle).
  function extraitRegle(t) {
    const mots = /interdi|restriction|pas de pêche|pas de \d/gi, bouts = [];
    let m; while ((m = mots.exec(t))) {
      let a = 0, b = t.length, p = 0;
      for (let i = 0; i < t.length; i++) {
        const fin = !p && /\s/.test(t[i + 1] || " ");
        if (t[i] === "(") p++; else if (t[i] === ")") p = Math.max(0, p - 1);
        else if (i < m.index) { if (fin && (",;.".includes(t[i]) || (t[i] === ":" && i - a > 60))) a = i + 1; }
        else if (fin && ";.".includes(t[i])) { b = i; break; }
      }
      const d = bouts[bouts.length - 1];
      if (d && a <= d[1]) d[1] = Math.max(d[1], b); else bouts.push([a, b]);
    }
    return bouts.length ? bouts.map(([a, b]) => t.slice(a, b).trim()).join(" … ") : t;
  }
  // « Meilleur choix » est la 1re chose lue : s'il y a des règles, on le voit tout de suite (24 déc. 2026). Le classement ne change pas.
  function regleReco(s) {
    const t = reglesTexte(s); if (!t) return "";
    const titre = "⚠ Règles à lire avant d'y aller", x = extraitRegle(t);
    if (t.length - x.length < 40) return `<div class="reco-regle"><b>${titre} :</b> ${esc(t)}</div>`;
    const ouvert = document.querySelector(`#reco .reco-regle[open][data-regle="${s.id}"]`); // un redessin ne la referme pas
    return `<details class="reco-regle" data-regle="${s.id}"${ouvert ? " open" : ""}><summary><b>${titre}</b><span> : … ${esc(x)}… <u>lire tout</u></span></summary><p>${esc(t)}</p></details>`;
  }
  // Rappel court à côté du nom (ex aequo et liste) : la règle elle-même est dans la fiche.
  const aRegles = s => classe(s) && !!reglesTexte(s);

  // Prévisions gardées qui s'arrêtent avant le départ (appli sans réseau depuis des jours).
  const tropVieilles = () => { const T = state.data.times; return !T.length || T[T.length - 1] < departDate(); };
  function renderReco() {
    const r = state.results[0];
    if (tropVieilles()) { $("#reco").innerHTML = `<p>Prévisions trop anciennes (reçues ${quand(state.data.fetchedAt)}) : elles ne vont pas jusqu'à ton heure de départ. Il faut du réseau pour choisir.</p>`; return; }
    if (!r || !r.feasible || !classe(r.spot)) {
      const nope = state.results.filter(x => x.interdit && classe(x.spot)).length;
      $("#reco").innerHTML = nope ? `<p>Pêche interdite à ces heures sur ${nope > 1 ? `les ${nope} postes` : "le seul poste"} que tu as le temps de rejoindre : change d'heure ou de jour. Pour les autres postes, la route prend trop de temps.</p>`
        : `<p>Aucun poste faisable avec ce temps disponible : la route prend trop de temps. Allonge la durée.</p>`; return;
    }
    const b = r.best, sc = M.SCENARIOS[b.scenario];
    const past = departDate() < Date.now() - 30 * 60000;
    // Ex aequo avec le meilleur choix, puis les 2 postes qui suivent ce paquet.
    const egaux = r.paquet.slice(1), n = r.paquet.length;
    const second = state.results.slice(n, n + 2).filter(x => x.feasible && classe(x.spot)).map(x => `${esc(x.spot.name)} (${x.score})`).join(" · ");
    $("#reco").innerHTML = `
      ${past ? `<p class="warn-soft">Ton heure de départ (${state.plan.depart}) est déjà passée aujourd'hui : touche « Je pars maintenant » ou choisis un autre jour.</p>` : ""}
      <div class="reco-top"><span class="tag">Meilleur choix${state.provisoire ? " (provisoire)" : ""}</span>${pill(r.score, true)}</div>
      <h2>${esc(r.spot.name)}</h2>
      <p class="sub">${esc(r.spot.commune)} · ${r.drive} min de route · en pêche de ${hm(r.start)} à ${hm(r.end)}</p>
      ${regleReco(r.spot)}
      <p><b>Meilleure heure :</b> ${hm(b.t)} (${b.score}/100, ${b.species}) · <b>${sc.name}</b></p>
      ${b.species === "loup" ? `<p><b>Leurre :</b> ${sc.lure}${M.coldNote(conditions(r.spot, b.i))}</p>` : `<p><b>Dorade :</b> calée 40-60 g près des enrochements ou en sortie de grau ; appâts durs (crabe, couteau, moule) [P].</p>`}
      ${b.safety ? `<p class="warn">Prudence : mer ou rafales dangereuses sur les enrochements à ce moment.</p>` : ""}${merDanger(r.spot, b.i)}
      ${r.regle ? `<p class="warn-soft">Heures interdites retirées de ta fenêtre : ${esc(R.resume(r.regle))}.</p>` : ""}
      ${egaux.length ? `<p class="reco-egaux"><b>Ex aequo</b> (${EX_AEQUO} points d'écart ou moins, la note ne les départage pas) : ${egaux.slice(0, 3).map(x =>
        `<button type="button" class="link" data-open="${x.spot.id}">${esc(x.spot.name)}</button> (${x.score}, ${x.drive} min de route${aRegles(x.spot) ? ", ⚠ règles à lire" : ""})`).join(" · ")}${egaux.length > 3 ? ` · et ${egaux.length - 3} autre(s), voir la liste` : ""}</p>` : ""}
      <p class="sub">Ensuite : ${second || "—"}</p>
      <div class="row">${goButtons(r.spot)}<button class="btn" data-open="${r.spot.id}">Détails</button></div>`;
    $("#reco").querySelectorAll("[data-open]").forEach(b => { b.onclick = () => openSpot(+b.dataset.open); });
  }

  // Houle inconnue : le modèle ne peut pas prévenir d'une mer dangereuse, il faut le dire (24 déc. 2026).
  const merDanger = (s, i) => conditions(s, i).hsLocal == null ? `<p class="warn" data-mer-inconnue>Houle inconnue : le danger de la mer n'est pas évalué. Regarde la mer avant de t'engager.</p>` : "";

  function goButtons(s) {
    // Poste loin de la route (champ parking de js/spots.js) : le GPS mène au parking, pas au poste.
    const g = s.parking || s;
    return `<a class="btn primary" href="https://www.google.com/maps/dir/?api=1&destination=${g.lat},${g.lon}&travelmode=driving" target="_blank" rel="noopener">Y aller (Maps)${s.parking ? " · parking" : ""}</a>
      <a class="btn" href="https://waze.com/ul?ll=${g.lat},${g.lon}&navigate=yes" target="_blank" rel="noopener">Waze</a>`;
  }

  function renderList() {
    const item = r => `
      <button class="spot${r.interdit ? " nope" : ""}" data-id="${r.spot.id}">
        ${etiquette(r)}
        <span class="spot-main"><b>${esc(r.spot.name)}</b>
        <small>${esc(r.spot.commune)} · ${r.drive} min · ${r.feasible ? `${Math.round(r.fishMin / 60 * 10) / 10} h de pêche${sansNote(r.spot) ? "" : ` · meilleure heure ${hm(r.best.t)}`}` : r.interdit ? (r.interdit === "tout" ? "pêche interdite à ces heures" : "pêche interdite une partie du temps, il en reste trop peu") : "pas assez de temps sur place"}</small>
        ${r.regle ? `<small class="regle">${esc(R.resume(r.regle))}${r.interdit ? "" : " : heures retirées"}</small>` : ""}
        ${aRegles(r.spot) ? `<small class="regles-a-lire">⚠ règles à lire dans la fiche</small>` : ""}
        ${sansNote(r.spot) ? "" : strip(r.spot)}</span>
      </button>`;
    const hors = state.results.filter(r => !classe(r.spot));
    // Paquets d'ex aequo : un cadre et une phrase autour des postes que la note ne départage pas.
    const classes = state.results.filter(r => classe(r.spot));
    let html = "";
    for (let k = 0; k < classes.length;) {
      const p = classes[k].paquet, n = p ? p.length : 1;
      html += n > 1 ? `<div class="exaequo"><p class="exaequo-titre">Ex aequo : ${n} postes ${p[0].score === p[n - 1].score ? `à ${p[0].score}` : `de ${p[0].score} à ${p[n - 1].score}`} (la note ne les départage pas)</p>${p.map(item).join("")}</div>` : item(classes[k]);
      k += n;
    }
    $("#list").innerHTML = html + (hors.length ? `
      <h3 class="explore-titre">${hors.length > 1 ? "Points à explorer" : "Point à explorer"} (hors classement${hors.every(r => sansNote(r.spot)) ? ", sans note" : ", note indicative"})</h3>` + hors.map(item).join("") : "");
    document.querySelectorAll("#list .spot").forEach(b => b.onclick = () => openSpot(+b.dataset.id));
  }

  // Bandeau des 48 prochaines heures pour un poste
  function strip(spot) {
    const D = state.data, now = Date.now(), pal = PAL[theme()];
    let cells = "";
    D.times.forEach((t, i) => {
      if (t.getTime() < now - 3600000 || t.getTime() > now + 48 * 3600000) return;
      const g = interditA(spot, t);
      if (g) { cells += `<i class="nope" title="${dayName(t)} ${t.getHours()} h : interdit"></i>`; return; }
      const s = bestSpecies(spot, i).score;
      cells += `<i style="background:${pal[M.classOf(s)]}" title="${dayName(t)} ${t.getHours()} h : ${s}"></i>`;
    });
    return `<span class="strip" aria-label="Note heure par heure sur 48 h">${cells}</span>`;
  }

  function renderConditions() {
    const D = state.data, r = state.results[0];
    const i = r && r.best ? r.best.i : D.times.findIndex(t => t >= new Date());
    const t = D.times[i];
    if (!t) { $("#cond").innerHTML = `<p class="sub">Prévisions trop anciennes : rien à afficher pour maintenant.</p>`; return; }
    const rows = ["W", "C", "E", "S", "A"].filter(z => D.F[z] && D.S[z]).map(z => {
      const F = D.F[z], S = D.S[z];
      return `<tr><th>${window.WX_POINTS[z].name}</th>
        <td>${M.compass(F.dir[i])} ${Math.round(F.wind[i])} km/h<br><small>rafales ${Math.round(F.gust[i])}</small></td>
        <td>${S.hs[i] != null ? S.hs[i].toFixed(1) + " m" : "—"}<br><small>${S.dir[i] != null ? "de " + M.compass(S.dir[i]) : ""}${S.per[i] ? " · " + Math.round(S.per[i]) + " s" : ""}</small></td>
        <td>${S.sst[i] != null ? S.sst[i].toFixed(1) + " °C" : "—"}</td></tr>`;
    }).join("");
    const moon = M.moon(t);
    const sun = D.sun[localKey(t)];
    const merTxt = !D.mer ? "" : D.mer.mode === "gardee" ? `<p class="sub">Houle et eau : prévision de mer reçue ${quand(D.mer.at)}, la nouvelle n'est pas encore là.</p>`
      : `<p class="sub">Houle prévue et température de l'eau pas encore reçues : voir la mesure des bouées ci-dessous.</p>`;
    $("#cond").innerHTML = `<p class="sub">Au moment conseillé : ${dayName(t)} ${t.getHours()} h · ${M.windName(D.F.C.dir[i])}</p>
      <table><thead><tr><th>Zone</th><th>Vent</th><th>Houle (large)</th><th>Eau</th></tr></thead><tbody>${rows}</tbody></table>${merTxt}
      <p class="sub">Soleil ${sun ? `${pad(Math.floor(sun.rise / 60))} h ${pad(sun.rise % 60)} – ${pad(Math.floor(sun.set / 60))} h ${pad(sun.set % 60)}` : ""} · Lune : ${moon.name}, ${Math.round(moon.illum * 100)} % éclairée</p>` + renderHoule();
  }

  // ---------- Fiche poste ----------
  // surPlace = vrai : fiche déjà ouverte, récrite avec de nouvelles données (la carte ne bouge pas).
  function openSpot(id, surPlace) {
    const r = state.results.find(x => x.spot.id === id); if (!r) return;
    const s = r.spot, b = r.best;
    state.selected = id;
    const nn = sansNote(s);
    // Sans note : on garde ce que l'appli sait (vent, lumière, eau…), sans les pourcentages ni les « x/5 ».
    const facts = nn ? (b ? b.factors.filter(f => f.k !== "Poste" && f.k !== "Saison" && f.k !== "Carnet").map(f => `<tr><th>${f.k}</th><td>${esc(f.why.replace(/ → \d\/5.*$/, "").replace(/ · facteur adouci.*$/, "").replace(/, comptée 100 %, la note est donc trop haute/, ""))}</td></tr>`).join("") : "")
      : b ? b.factors.map(f => `<tr><th>${f.k}</th><td>${Math.round(f.v * 100)} %${f.note != null ? `<br><b>${f.note}/5</b>` : ""}</td><td>${esc(f.why)}</td></tr>`).join("") : "";
    const sc = b ? M.SCENARIOS[b.scenario] : null;
    const seaF = b ? b.factors.find(f => f.k === "Mer") : null;
    // Note houle de maintenant (mesurée à la bouée), en plus de celle de la meilleure heure
    const iNow = state.data.times.findIndex(t => t.getTime() > Date.now() - 1800000);
    const now = iNow >= 0 ? seaNow(s, iNow) : null;
    const mine = state.carnet.filter(e => e.spotId === id);
    $("#sheetBody").innerHTML = `
      <h2>${esc(s.name)} ${etiquette(r)}</h2>
      <p class="sub">${esc(s.commune)} · ${r.drive} min de route · ${M.HABITAT[s.type].label}${s.moved ? " · position corrigée" : ""}</p>
      ${s.explore ? exploreBanner(s) : ""}${interditHtml(s, r)}
      <button type="button" class="btn here" id="hereBtn">📍 Je suis sur place</button>
      <div id="releveBox" class="releve" hidden></div>
      ${pechableHtml(s, b ? b.t : new Date())}${waterHelp()}
      <div id="photoBox"></div>
      ${b ? `<p><b>${nn ? "Heure regardée ci-dessous :" : "Meilleure heure de ta fenêtre :"}</b> ${hm(b.t)}${nn ? "" : ` · ${b.score}/100`} pour ${b.species === "dorade" ? "la" : "le"} ${b.species}</p>
      <p><b>Situation :</b> ${sc.name}.</p>${b.species === "loup" ? `<p><b>Leurre :</b> ${sc.lure}${M.coldNote(conditions(s, b.i))}</p>` : ""}
      ${!nn && seaF && seaF.note != null ? `<p><b>Mer pour la pêche à ${hm(b.t)} :</b> ${seaF.note}/5 (${M.SEA_NOTE_TXT[seaF.note]} pour ${b.species === "dorade" ? "la" : "le"} ${b.species})</p>` : ""}
      ${now && !nn ? `<p class="sub">Mer maintenant : ${now.txt}</p>` : ""}
      ${b.safety ? `<p class="warn">Prudence : mer ou rafales dangereuses sur les enrochements.</p>` : ""}${merDanger(s, b.i)}
      <h3>${nn ? `Les conditions à ${hm(b.t)}` : "Pourquoi cette note"}</h3>
      <table class="facts${nn ? " sansnote" : ""}"><tbody>${facts}</tbody></table>
      <p class="sub">${nn ? "Pas de note ici : le modèle est fait pour les postes de mer calés. Vent, houle et eau sont ceux de la côte la plus proche." : "La note est le produit de ces facteurs. 100 % = idéal, 50 % = divise la note par deux."}</p>` : ""}
      <h3>Ta journée ici</h3>
      <div class="row daypick">${[0,1,2,3,4,5].map(d => { const x = new Date(); x.setDate(x.getDate() + d); return `<button class="btn small${d === (state.dayView ?? 0) ? " on" : ""}" data-day="${d}">${d === 0 ? "Auj." : d === 1 ? "Demain" : x.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" })}</button>`; }).join("")}</div>
      <div id="dayBox"></div>
      ${nn ? "" : `<h3>48 prochaines heures</h3>${strip(s)}`}
      <h3>Le poste</h3><p>${esc(s.structure)}</p><p class="warn-soft">${esc(s.attention)}</p>
      ${s.acces ? `<p><b>Accès :</b> ${esc(s.acces)}</p>` : ""}${s.reglement ? `<p><b>Règles :</b> ${esc(s.reglement)}</p>` : ""}
      ${R.valides(s).length ? "" : reglesTexte(s) ? `<p class="sub">L'appli ne tient pas compte toute seule des interdictions de ce poste (dates, heures) : lis les règles écrites dans cette fiche, et vérifie les arrêtés de la commune et du port.</p>`
        : `<p class="sub">Interdictions par période : aucune enregistrée pour ce poste. Ça ne vaut pas autorisation : vérifie les arrêtés de la commune et du port.</p>`}
      <p class="sub">Position : ${s.moved ? "corrigée par toi sur ce téléphone" : esc(s.pos || "")}</p>
      ${s.autour && s.autour.length ? `<p><b>Autour (pêche de zone, points gris) :</b> ${s.autour.map(a => `${esc(a.name)} <span class="sub">(${esc(a.note)})</span>`).join(" · ")}</p>` : ""}
      <p class="sub">${s.webcams && s.webcams.length ? `Webcam (de jour, vue à vérifier) : ${s.webcams.map(w => `<a href="${esc(w.url)}" target="_blank" rel="noopener">${esc(w.label)}</a>`).join(" · ")}` : "Pas de webcam trouvée près de ce poste."}</p>
      <p class="sub">Ton carnet ici : ${mine.length} sortie(s).</p>
      <div class="row">${goButtons(s)}</div>
      <div class="row"><button class="btn" id="logHere">Noter une sortie ici</button><button class="btn" id="moveBtn">Corriger la position</button></div>`;
    $("#sheet").hidden = false;
    remplirPhotos();
    showAutour(s);
    renderDay(s, state.dayView ?? 0);
    document.querySelectorAll("[data-day]").forEach(btn => btn.onclick = () => {
      state.dayView = +btn.dataset.day;
      document.querySelectorAll("[data-day]").forEach(x => x.classList.toggle("on", x === btn));
      renderDay(s, state.dayView);
    });
    $("#hereBtn").onclick = () => { state.relPick = {}; $("#releveBox").hidden = false; renderReleveBox(s); };
    // Relevé de moins de 12 h sur ce poste : la fiche de sortie est pré-remplie avec.
    $("#logHere").onclick = () => { closeSheet(); const rel = recentReleve(id); if (rel) prefillCarnet(rel); else { showView("carnet"); $("#fSpot").value = id; } };
    $("#moveBtn").onclick = () => {
      closeSheet(); showView("sortie");
      const m = markers[id].dot; m.dragging.enable(); dragging = true;
      map.setView([s.lat, s.lon], 15);
      toast("Fais glisser le point à sa vraie place");
    };
    if (!surPlace) map.panTo([s.lat, s.lon]);
  }
  // Encart des interdictions enregistrées pour ce poste (toutes, même hors période : on prépare une sortie à l'avance).
  function interditHtml(s, r) {
    const l = R.valides(s); if (!l.length) return "";
    return `<div class="interdit-encart"><b>${r.interdit === "tout" ? "Pêche interdite pendant ta fenêtre" : r.interdit ? "Pêche interdite une partie de ta fenêtre : il reste trop peu de temps" : r.regle ? "Une partie de ta fenêtre est interdite" : "Interdictions à connaître"}</b><ul>${l.map(g => {
      const u = R.lien(g);
      return `<li>${esc(R.resume(g))}.<br><small>Source : ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a>` : esc(g.source)} · texte lu le ${esc(R.jour(g.verifie))}</small></li>`;
    }).join("")}</ul><small>D'autres règles peuvent exister : vérifie les arrêtés de la commune et du port.</small></div>`;
  }
  // Données arrivées pendant qu'une fiche est ouverte (24 déc. 2026) : on la récrit sur place, sans la fermer ni bouger le défilement.
  // Relevé « Je suis sur place » en cours de saisie : on n'y touche pas, une ligne prévient.
  function majFiche() {
    const id = state.selected; if ($("#sheet").hidden || id == null) return;
    if (!$("#releveBox").hidden) {
      if (!$("#ficheMaj")) $("#releveBox").insertAdjacentHTML("beforebegin", `<p class="sub" id="ficheMaj">Nouvelles données reçues : ferme puis rouvre la fiche pour les voir.</p>`);
      return;
    }
    const inner = $("#sheet .sheet-inner"), y = inner.scrollTop, ouverts = [...inner.querySelectorAll("details")].map(d => d.open);
    openSpot(id, true);
    inner.querySelectorAll("details").forEach((d, k) => { d.open = !!ouverts[k]; });
    inner.scrollTop = y;
  }
  // Bandeau des points à explorer (23 nov. 2026)
  function exploreBanner(s) {
    const turb = M.TURB.base[s.id] == null;
    // 26 nov. 2026 : points du Ponant (origine « prospection ») : pas une vidéo, dans le secteur, mais dans l'étang.
    if (s.origine === "prospection") return `<div class="explore-banner"><b>Point à explorer ${esc(s.lettre || "")} :</b> repéré sur OpenStreetMap et photo aérienne, jamais pêché, position à recaler sur place. Dans l'étang : pas de note, car le modèle est fait pour la mer (houle, couleur de l'eau côté mer). Hors du classement et des alertes.</div>`;
    // 21 déc. 2026 : postes de l'ouest (origine « publie ») : connus, cités par des guides ou la presse, jamais pêchés par Nico.
    if (s.origine === "publie") return `<div class="explore-banner"><b>Poste connu, pas encore pêché par Nico :</b> cité par des guides ou la presse, position prise sur OpenStreetMap, à confirmer sur place.`
      + (s.horsClassement ? " Dans l'étang : pas de note, car le modèle est fait pour la mer. Hors du classement." : " Couleur de l'eau calée sur les photos satellite à 300 m du bord ; houle corrigée par la bouée de Sète.")
      + `${s.marche_min ? ` Temps de route compté jusqu'au parking + ${s.marche_min} min de marche.` : ""}</div>`;
    return `<div class="explore-banner"><b>Point à explorer :</b> trouvé sur une vidéo, jamais pêché par Nico ; hors secteur, ${sansNote(s) ? "sans note" : "note indicative"} (bouée et météo de zone éloignées).`
      + (turb ? " Couleur de l'eau : pas encore calée ici, l'appli utilise l'ancienne règle (houle, Rhône, pluie)."
        : " Couleur de l'eau : calée sur les photos satellite à 300 m du bord, à vérifier sur place.")
      + `${classe(s) ? "" : " Hors du classement des postes."}${s.marche_min ? ` Temps de route compté jusqu'au parking + ${Math.floor(s.marche_min / 60)} h ${pad(s.marche_min % 60)} de piste et de marche.` : ""}</div>`;
  }
  // Créneaux d'une journée pour un poste, avec l'ordre des leurres
  function renderDay(spot, dayOff) {
    const D = state.data, day = new Date(); day.setDate(day.getDate() + dayOff);
    const key = localKey(day), now = Date.now();
    const drive = state.drive && state.drive.mins[spot.id] != null ? state.drive.mins[spot.id] : 60;
    const hrs = []; let nope = null;
    D.times.forEach((t, i) => {
      if (localKey(t) !== key || t.getHours() < 4 || t.getHours() > 22 || t.getTime() < now - 3600000) return;
      const g = interditA(spot, t); if (g) { nope = nope || g; return; }
      hrs.push({ i, t, ...bestSpecies(spot, i) });
    });
    if (!hrs.length && nope) { $("#dayBox").innerHTML = `<p class="warn">Pêche interdite ce jour-là : ${esc(R.resume(nope))}.</p>`; return; }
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
    const far = (nope ? `<p class="warn-soft">Heures interdites retirées : ${esc(R.resume(nope))}.</p>` : "") + (dayOff >= 3 ? `<p class="warn-soft">Prévision à ${dayOff} jours : fiabilité moyenne, à revérifier la veille.</p>` : "");
    $("#dayBox").innerHTML = far + wins.slice(0, 3).map((w, k) => {
      const a = w.hours[0].t, b = new Date(w.hours[w.hours.length - 1].t.getTime() + 3600000), p = w.peak;
      const c = conditions(spot, p.i), sc = M.SCENARIOS[p.scenario];
      const dep = new Date(a.getTime() - drive * 60000);
      let body;
      if (p.species === "loup") {
        const seq = M.lureSequence(c);
        body = `<p class="sub">Eau ${seq.water} · coloris ${seq.color.fam} (${seq.color.why})</p><ol class="seq">` +
          seq.steps.map(st => `<li><b>${st.zone} :</b> ${st.lure}<br><small>Coloris : ${st.color} · ${st.anim}</small></li>`).join("") +
          `</ol><p class="sub">Environ 15-20 min par leurre. Commence par les premiers mètres devant toi, puis lance plus loin.</p>`;
      } else {
        body = `<p class="sub">Dorade : calée 40-60 g, près des enrochements ou dans la veine de courant du grau ; appâts durs (crabe, couteau, moule) [P].</p>`;
      }
      return `<div class="win"><div class="win-top">${sansNote(spot) ? HORS : pill(p.score, true)}<b>${k + 1}. ${hm(a)} – ${hm(b)}</b></div>
        <p class="sub">${c.light} · ${sc.name} · ${M.windName(c.windDir)} ${Math.round(c.wind)} km/h · mer ${M.seaState(c.hsLocal)}${c.falling ? " qui retombe" : ""} · départ de ${esc(state.origin.name)} vers ${hm(dep)}</p>
        ${p.safety ? `<p class="warn">Prudence : mer ou rafales dangereuses sur les enrochements.</p>` : ""}${merDanger(spot, p.i)}${body}</div>`;
    }).join("");
  }
  // Pêche de zone : petits points gris des postes voisins, visibles seulement quand la fiche du poste est ouverte.
  let autourLayer = null;
  function showAutour(s) {
    if (autourLayer) { autourLayer.remove(); autourLayer = null; }
    if (!s.autour || !s.autour.length) return;
    autourLayer = L.layerGroup(s.autour.map(a => L.circleMarker([a.lat, a.lon], { radius: 6, color: "#555", weight: 1, fillColor: "#9aa0a6", fillOpacity: 0.9 })
      .bindTooltip(`${esc(a.name)}<br><small>${esc(a.note)}</small>`))).addTo(map);
  }
  function closeSheet() { $("#sheet").hidden = true; if (autourLayer) { autourLayer.remove(); autourLayer = null; } }
  $("#sheetClose").onclick = closeSheet;

  // ---------- Formulaire « Ma sortie » ----------
  function bindPlan() {
    const p = state.plan;
    $("#pDay").value = p.day; $("#pDepart").value = p.depart; $("#pHours").value = p.hours; $("#pSpecies").value = p.species;
    $("#pHoursOut").textContent = `${p.hours} h`;
    ["#pDay", "#pDepart", "#pHours", "#pSpecies"].forEach(sel => $(sel).addEventListener("input", () => {
      p.day = $("#pDay").value; p.depart = $("#pDepart").value; p.hours = +$("#pHours").value; p.species = $("#pSpecies").value;
      $("#pHoursOut").textContent = `${p.hours} h`;
      LS.set("cp_plan", p); render();
    }));
    $("#nowBtn").onclick = () => { const d = new Date(); $("#pDay").value = 0; $("#pDepart").value = `${pad(d.getHours())}:${pad(d.getMinutes())}`; $("#pDepart").dispatchEvent(new Event("input")); };
    $("#gpsBtn").onclick = () => {
      if (!navigator.geolocation) return toast("Localisation indisponible");
      navigator.geolocation.getCurrentPosition(pos => {
        state.origin = { name: "ma position", lat: pos.coords.latitude, lon: pos.coords.longitude };
        LS.set("cp_origin", state.origin); majRoutes();
      }, () => toast("Localisation refusée"), { timeout: 10000 });
    };
    $("#homeBtn").onclick = () => { state.origin = window.HOME; LS.set("cp_origin", state.origin); majRoutes(); };
    $("#goSpot").innerHTML = SPOTS.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join("");
    majJours();
    $("#goBtn").onclick = () => { state.dayView = +$("#goDay").value; openSpot(+$("#goSpot").value); };
    $("#refreshBtn").onclick = () => refresh(true);
  }

  // Jours proposés (dates du jour) : refaits quand l'appli est restée ouverte jusqu'au lendemain.
  function majJours() {
    const el = $("#goDay"), v = el.value;
    el.innerHTML = [0,1,2,3,4,5].map(d => { const x = new Date(); x.setDate(x.getDate() + d); return `<option value="${d}">${d === 0 ? "Aujourd'hui" : d === 1 ? "Demain" : x.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric" })}</option>`; }).join("");
    if (v) el.value = v;
  }

  // ---------- Carnet ----------
  function bindCarnet() {
    $("#fSpot").innerHTML = SPOTS.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join("");
    bindCarnetDefaults();
    $("#carnetForm").addEventListener("input", () => { carnetCommence = true; });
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
      state.releves = relire("cp_releves", state.releves);
      const relLinked = state.relLink && state.releves.find(r => r.id === state.relLink);
      if (relLinked && relLinked.envoye) { relLinked.envoye = null; relLinked.complement = true; saveReleves({ modif: [relLinked.id] }); }
      state.relLink = null; $("#prefillNote").hidden = true;
      entry.snapshot = snapshot(entry);
      state.carnet = relire("cp_carnet", state.carnet); state.carnet.unshift(entry); const ok = garder("cp_carnet", state.carnet, { plus: [entry.id] });
      e.target.reset(); bindCarnetDefaults(); renderCarnet(); renderReleves(); render(); ok ? toast("Sortie enregistrée") : toast(PLEIN, 10000);
    });
    $("#exportBtn").onclick = async () => {
      const txt = JSON.stringify(state.carnet);
      try { await navigator.clipboard.writeText(txt); toast("Carnet copié : colle-le à Claude ou dans Notion"); }
      catch (e) { $("#importBox").value = txt; toast("Copie impossible : le texte est dans la zone ci-dessous"); }
    };
    $("#exportFileBtn").onclick = enregistrerFichier;
    $("#importBtn").onclick = () => importer($("#importBox").value);
    $("#importFile").onchange = async e => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      if (f.size > 5e6) { toast("Fichier trop gros : ce n'est pas un carnet"); e.target.value = ""; return; }
      let txt = ""; try { txt = await f.text(); } catch (err) { }
      e.target.value = ""; importer(txt); // vidé : on peut reprendre le même fichier
    };
    renderCarnet(); renderReleves();
  }
  // ---------- Sauvegarde du carnet dans un fichier (24 déc. 2026, audit action 7) ----------
  // Le carnet n'existe que dans ce téléphone : effacer les données de Chrome l'efface. Un bouton l'enregistre dans
  // « Téléchargements » : { format, version, exporte, carnet, releves } (les relevés servent au facteur « Carnet »).
  // cp_export = { at, carnet: [numéros], releves: [numéros] } : ce qui est déjà dans le dernier fichier.
  const FORMAT = "carte-peche-carnet";
  let dernierFichier = null;
  function enregistrerFichier() {
    if (!state.carnet.length && !state.releves.length) return toast("Carnet vide : rien à enregistrer");
    const now = new Date();
    const blob = new Blob([JSON.stringify({ format: FORMAT, version: 1, exporte: now.toISOString(), carnet: state.carnet, releves: state.releves }, null, 1)], { type: "application/json" });
    const a = document.createElement("a"), url = URL.createObjectURL(blob);
    a.href = url; a.download = `carnet-peche-${localKey(now)}.json`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
    dernierFichier = { at: now.getTime(), carnet: state.carnet.map(e => e.id), releves: state.releves.map(r => r.id) };
    LS.set("cp_export", dernierFichier); // mémoire pleine : gardé au moins jusqu'à la fermeture
    renderExport(); toast("Carnet enregistré dans les téléchargements");
  }
  function renderExport() {
    const xt = LS.get("cp_export", null), x0 = dernierFichier && !(xt && xt.at > dernierFichier.at) ? dernierFichier : xt, x = x0 && isFinite(x0.at) ? x0 : null, l = v => new Set(Array.isArray(v) ? v : []);
    const a = l(x && x.carnet), b = l(x && x.releves);
    const n = state.carnet.filter(e => !a.has(e.id)).length, r = state.releves.filter(e => !b.has(e.id)).length;
    const reste = [n ? `${n} sortie(s)` : "", r ? `${r} relevé(s)` : ""].filter(Boolean).join(" et ");
    $("#exportInfo").innerHTML = (pasGarde.size ? `<b class="warn">Mémoire du téléphone pleine : les derniers ajouts seront perdus à la fermeture. Enregistre le carnet dans un fichier maintenant.</b><br>` : "") + `Dernier fichier : ${x ? esc(quand(x.at)) : "jamais"}. ${reste ? `<b>${reste} pas encore dans un fichier.</b>` : state.carnet.length || state.releves.length ? "Tout y est." : "Carnet vide."}`;
  }
  // Import : fichier ou texte collé, nouveau format ou ancien (tableau de « Copier le carnet »). Rien n'est effacé ni remplacé :
  // on ajoute seulement ce qui manque. Chaque valeur est contrôlée (un fichier abîmé ou piégé ne doit rien casser ni afficher de code).
  const nb = (v, min = 0, max = 1e6) => { const x = typeof v === "string" && v.trim() === "" ? NaN : Number(v); return v != null && typeof v !== "boolean" && isFinite(x) && x >= min && x <= max ? x : null; };
  const txt = (v, max = 2000) => typeof v === "string" ? v.slice(0, max) : typeof v === "number" ? String(v) : "";
  const parmi = (v, l) => l.includes(v) ? v : null;
  const entier = (v, max) => { const x = nb(v, 1, max); return x != null && Number.isInteger(x) ? x : null; }, numId = v => entier(v, 9e15);
  // Vraie date (pas de 31 février) et vraie heure.
  const vraiJour = v => { const m = /^(20\d{2})-(\d{2})-(\d{2})$/.exec(v); if (!m) return false; const d = new Date(+m[1], m[2] - 1, +m[3]); return d.getMonth() === m[2] - 1 && d.getDate() === +m[3]; };
  const vraieHeure = v => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
  // Objet simple (nombres, textes courts, oui/non, listes) : le reste est jeté.
  function propre(v, prof = 4) {
    if (v === null || typeof v === "boolean") return v;
    if (typeof v === "number") return isFinite(v) ? v : null;
    if (typeof v === "string") return v.slice(0, 2000);
    if (typeof v !== "object" || !prof) return null;
    if (Array.isArray(v)) return v.slice(0, 200).map(x => propre(x, prof - 1));
    const o = {}; Object.keys(v).slice(0, 100).forEach(k => { if (/^[A-Za-z_]\w*$/.test(k) && k !== "__proto__") o[k] = propre(v[k], prof - 1); }); return o;
  }
  // Conditions gardées avec la sortie : textes attendus ici, tout le reste doit être un nombre, vrai/faux ou vide.
  const SNAP_TXT = ["windSrc", "sea", "light", "model", "waveSrc", "waveBuoy", "scenario", "waterPred", "merProvisoire"];
  function snapPropre(v) {
    if (!v || typeof v !== "object" || Array.isArray(v)) return null;
    const o = {}, p = propre(v, 1);
    Object.keys(p).forEach(k => { o[k] = SNAP_TXT.includes(k) ? (typeof p[k] === "string" ? p[k].slice(0, 60) : null) : typeof p[k] === "boolean" ? p[k] : nb(p[k], -1e6); });
    return o;
  }
  function sortiePropre(e) {
    if (!e || typeof e !== "object") return null;
    const id = numId(e.id), spotId = entier(e.spotId, 1e4), species = parmi(e.species, ["loup", "dorade", "les deux"]);
    if (!id || !spotId || !species || !vraiJour(e.date) || !vraieHeure(e.start)) return null;
    return { ...propre(e, 1), id, spotId, date: e.date, start: e.start, dur: nb(e.dur, 0, 1000) ?? 0, species,
      nLoup: nb(e.nLoup) ?? 0, nDorade: nb(e.nDorade) ?? 0, maxSize: nb(e.maxSize) || null, lure: txt(e.lure), notes: txt(e.notes, 20000),
      bites: nb(e.bites), nets: parmi(e.nets, ["aucun", "loin", "pres"]), trawlers: parmi(e.trawlers, ["0", "1", "2+"]),
      water: txt(e.water, 40) || null, releveId: numId(e.releveId), snapshot: snapPropre(e.snapshot) };
  }
  function relevePropre(r) {
    if (!r || typeof r !== "object") return null;
    const id = numId(r.id), poste = entier(r.poste, 1e4), vu = r.vu && typeof r.vu === "object" ? r.vu : {};
    if (!id || !poste || typeof r.t !== "string" || !isFinite(Date.parse(r.t))) return null;
    return { ...propre(r), id, poste, t: r.t, nom: txt(r.nom, 200), appli: r.appli && typeof r.appli === "object" && !Array.isArray(r.appli) ? propre(r.appli) : null,
      vu: { eau: parmi(vu.eau, REL.eau.opts), mer: parmi(vu.mer, REL.mer.opts), pechable: parmi(vu.pechable, REL.pechable.opts) },
      envoye: typeof r.envoye === "string" ? r.envoye.slice(0, 40) : null };
  }
  function importer(texteJson) {
    let j; try { j = JSON.parse(texteJson); } catch (e) { return toast("Texte illisible : rien n'a été changé"); }
    const nouveau = j && typeof j === "object" && !Array.isArray(j) && j.format === FORMAT;
    const sorties = Array.isArray(j) ? j : nouveau && Array.isArray(j.carnet) ? j.carnet : null, rels = nouveau && Array.isArray(j.releves) ? j.releves : [];
    if (!sorties) return toast("Ce n'est pas un carnet de pêche : rien n'a été changé");
    let refus = 0, doublons = 0;
    const ajouter = (l, cible, verif) => {
      const ids = new Set(cible.map(e => e.id)), plus = [];
      l.forEach(x => { let e = null; try { e = verif(x); } catch (err) { } if (!e) refus++; else if (ids.has(e.id)) doublons++; else { ids.add(e.id); plus.push(e); } });
      return plus;
    };
    state.carnet = relire("cp_carnet", state.carnet); state.releves = relire("cp_releves", state.releves);
    const s2 = ajouter(sorties, state.carnet, sortiePropre), r2 = ajouter(rels, state.releves, relevePropre);
    if (s2.length) { state.carnet = state.carnet.concat(s2).sort((a, b) => b.id - a.id); garder("cp_carnet", state.carnet, { plus: s2.map(e => e.id) }); }
    if (r2.length) { state.releves = state.releves.concat(r2).sort((a, b) => b.id - a.id); saveReleves({ plus: r2.map(e => e.id) }); }
    renderCarnet(); renderReleves(); render();
    $("#importBox").value = "";
    if (pasGarde.size) return toast(PLEIN, 10000);
    toast(`Import : ${s2.length} sortie(s)${r2.length ? ` et ${r2.length} relevé(s)` : ""} ajoutée(s)${doublons ? `, ${doublons} déjà là` : ""}${refus ? `, ${refus} illisible(s) ignorée(s)` : ""}`);
  }
  // Date et heure remises à maintenant quand on ouvre l'onglet, tant que rien n'est écrit dans la fiche (25 déc. 2026 : appli laissée
  // ouverte la nuit, la sortie du matin était notée à la veille au soir, avec les conditions de la veille).
  let carnetCommence = false;
  function bindCarnetDefaults() { carnetCommence = false; const d = new Date(); $("#fDate").value = localKey(d); $("#fStart").value = `${pad(d.getHours())}:00`; }
  function snapshot(e) {
    if (!state.data) return null;
    const t = new Date(`${e.date}T${e.start}`);
    const i = state.data.times.findIndex(x => Math.abs(x - t) < 1800001);
    if (i < 0) return null;
    const spot = SPOTS.find(s => s.id === e.spotId);
    const c = conditions(spot, i);
    return { ...(c.merProv ? { merProvisoire: c.merProv } : {}), // prévision de mer pas encore reçue : note à ne pas prendre pour argent comptant
      wind: Math.round(c.wind), windDir: Math.round(c.windDir), gust: Math.round(c.gust), windSrc: c.windSrc, hsLocal: c.hsLocal != null ? +c.hsLocal.toFixed(2) : null,
      sea: M.seaState(c.hsLocal), falling: c.falling, light: c.light, moon: Math.round(c.moon.illum * 100), sst: c.sst, rain72: Math.round(c.rain72),
      rain7: Math.round(c.rain7), api: Math.round(c.apiBasin), flowRatio: c.flow && c.flow.ratio != null ? +c.flow.ratio.toFixed(2) : null, river: M.riverLevel(c).level,
      model: state.data.src ? state.data.src[i] : null,
      // Houle au large utilisée (mesure de bouée ou prévision), période, et note houle sur 5 : pour caler la grille avec les prises.
      waveSrc: c.waveSrc, waveBuoy: c.waveBuoy || null, hsOff: c.hsOff != null ? +c.hsOff.toFixed(2) : null, period: c.period != null ? +(+c.period).toFixed(1) : null,
      seaNoteLoup: M.score(spot, "loup", c).factors.find(f => f.k === "Mer").note, seaNoteDorade: M.score(spot, "dorade", c).factors.find(f => f.k === "Mer").note,
      scoreLoup: M.score(spot, "loup", c).score, scoreDorade: M.score(spot, "dorade", c).score, scenario: M.scenario(c),
      turb: c.turb ? +c.turb.fnu.toFixed(1) : null, waterPred: c.turb ? c.turb.cls : null };
  }
  // Sorties notées pendant que la mer manquait : conditions et note recalculées une fois tout arrivé, comme si elles venaient d'être notées.
  function rattraperNotes() {
    if (!state.data || state.data.mer || [etat.mer, etat.debits, etat.houle, etat.vent].includes("attente")) return;
    if (!state.carnet.some(e => e.snapshot && e.snapshot.merProvisoire)) return;
    const refaites = []; state.carnet = relire("cp_carnet", state.carnet);
    state.carnet.forEach(e => {
      if (!e.snapshot || !e.snapshot.merProvisoire || !SPOTS.some(x => x.id === e.spotId)) return;
      const neuf = snapshot(e);
      if (neuf && !neuf.merProvisoire && neuf.hsLocal != null) { e.snapshot = neuf; refaites.push(e.id); }
    });
    if (refaites.length) { Object.keys(learnCache).forEach(k => delete learnCache[k]); garder("cp_carnet", state.carnet, { modif: refaites }); renderCarnet(); }
  }
  function renderCarnet() {
    renderExport();
    const list = state.carnet;
    if (!list.length) { $("#carnetList").innerHTML = `<p class="sub">Aucune sortie notée. Chaque sortie, même bredouille, affine les notes du poste.</p>`; return; }
    $("#carnetList").innerHTML = list.map(e => {
      const s = SPOTS.find(x => x.id === e.spotId) || { name: "?" };
      const res = e.nLoup || e.nDorade ? esc(`${e.nLoup ? e.nLoup + " loup(s) " : ""}${e.nDorade ? e.nDorade + " dorade(s)" : ""}${e.maxSize ? " · max " + e.maxSize + " cm" : ""}`) : "bredouille";
      const sn = e.snapshot;
      return `<div class="entry"><b>${esc(e.date)} ${esc(e.start)} · ${esc(s.name)}</b>
        <small>${res}${e.bites != null ? ` · ${esc(e.bites)} touche(s)` : ""} · ${esc(e.lure || "")}</small>
        ${e.water ? `<small>Eau vue : ${esc(e.water)}${e.snapshot && e.snapshot.waterPred ? ` (estimée : ${esc(e.snapshot.waterPred)}, ${esc(String(e.snapshot.turb).replace(".", ","))} FNU)` : ""}</small>` : ""}
        ${e.nets || e.trawlers ? `<small>Filets : ${{ aucun: "aucun", loin: "au large", pres: "près du bord" }[e.nets] || "pas regardé"} · chalutiers : ${e.trawlers == null ? "pas regardé" : e.trawlers === "0" ? "aucun" : esc(e.trawlers)}</small>` : ""}
        ${sn ? `<small>Vent ${esc(sn.wind)} km/h ${M.compass(+sn.windDir || 0)}, mer ${esc(sn.sea)}${sn.falling ? " qui retombe" : ""}, ${esc(sn.light)}${sansNote(s) ? " · hors classement, sans note" : ` · note prévue : loup ${esc(sn.scoreLoup)}, dorade ${esc(sn.scoreDorade)}${sn.merProvisoire ? ` (${esc(sn.merProvisoire)} : note provisoire)` : ""}`}</small>` : ""}
        ${e.notes ? `<small>${esc(e.notes)}</small>` : ""}
        <button class="link" data-del="${esc(e.id)}">Supprimer</button></div>`;
    }).join("");
    document.querySelectorAll("[data-del]").forEach(b => b.onclick = () => {
      state.carnet = relire("cp_carnet", state.carnet).filter(e => e.id !== +b.dataset.del); garder("cp_carnet", state.carnet, { moins: [+b.dataset.del] }); renderCarnet(); render();
    });
  }

  // ---------- Navigation, messages ----------
  function showView(v) {
    document.querySelectorAll(".view").forEach(el => el.hidden = el.id !== v);
    document.querySelectorAll("nav button").forEach(b => b.classList.toggle("on", b.dataset.view === v));
    if (v === "sortie") setTimeout(() => map.invalidateSize(), 50);
    if (v === "carnet" && !carnetCommence && !state.relLink) bindCarnetDefaults();
    window.scrollTo(0, 0);
  }
  document.querySelectorAll("nav button").forEach(b => b.onclick = () => showView(b.dataset.view));
  let toastT;
  function toast(msg, ms = 3000) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, ms); }
  // Bandeau collé sous l'en-tête (ajout du 20 nov. 2026) : visible même quand la page est descendue (vu dans l'essai : caché au-dessus).
  function banner(msg) { const b = $("#banner"); b.textContent = msg; b.hidden = !msg; if (msg) b.style.top = $("header.top").offsetHeight + "px"; }

  // ---------- Mise à jour (bouton et essais automatiques) ----------
  // Après un échec, l'appli réessaie seule : quand le téléphone signale le retour du réseau (événement « online »),
  // quand on revient sur l'appli, et au bout de 10 s, 30 s puis 60 s. Elle s'arrête au premier essai réussi.
  let busy = false, retryT = null, retryN = 0;
  const RETRY_S = [10, 30, 60];
  function programmer() {
    if (lastOk) { retryN = 0; return; }
    if (retryN < RETRY_S.length) retryT = setTimeout(() => { retryT = null; refresh(false); }, RETRY_S[retryN++] * 1000);
    if (state.data) renderProvisoire(); // « nouvel essai automatique » seulement s'il y en a un
  }

  // Chargement (24 déc. 2026) : chaque service range son résultat en arrivant (ranger) puis demande un redessin ; les redessins
  // demandés à moins de 80 ms d'écart sont regroupés. Rien n'attend plus rien d'autre que la météo.
  // passe = numéro du passage ; rang = dernier passage rangé par service : une vieille réponse n'écrase jamais une plus récente.
  let passe = 0, pret = false, renduT = null;
  const rang = {};
  function ranger(service, n, fn) {
    if (n < (rang[service] || 0)) return;
    rang[service] = n; fn();
    if (service === "meteo" && n === passe) miseAJour = false;
    if (state.data && ![etat.mer, etat.debits, etat.houle, etat.routes].includes("attente")) pret = true; // tout est là : on n'attend plus
    demanderRendu();
  }
  // La météo est là : affichage dans 1,5 s au plus, même si le reste n'a pas répondu.
  const meteoLa = () => { if (!pret) setTimeout(() => { pret = true; demanderRendu(); }, ATTENTE_AVANT_AFFICHAGE); };
  function demanderRendu() {
    if (!pret || !state.data || renduT) return;
    renduT = setTimeout(() => { renduT = null; rattraperNotes(); applyTheme(); render(); majFiche(); }, 80);
  }
  // Filet : erreur imprévue en lisant la météo. On le dit, on oublie les prévisions gardées si elles sont illisibles, et on réessaie.
  function meteoPerdue(e, n) {
    console.error(e); if (n !== passe) return;
    for (const k of ["cp_data2", "cp_meteo"]) try { const c = LS.get(k, null); if (c) k === "cp_data2" ? parseData(c) : donneesProvisoires(c); } catch (x) { oublier(k); }
    lastOk = false; banner("Météo reçue mais illisible. Nouvel essai automatique.");
    if (!state.data) $("#reco").innerHTML = SANS_METEO;
    ranger("meteo", n, () => { etat.mer = "echec"; });
  }
  function charger(force, manuel, doux) { // doux = contrôle des 5 min (tic) : les débits en panne gardent leur pause de 10 min
    const n = ++passe, debitsEnRoute = etat.debits === "attente";
    clearTimeout(retryT); retryT = null; clearTimeout(debitT); debitT = null;
    etat.debits = etat.houle = etat.vent = "attente"; etat.mer = "attente";
    fetchPhotos(manuel); // photos satellite : jamais attendues (4 déc. 2026)
    // Vent au poste : jamais attendu (22 nov. 2026)
    fetchVent(manuel).catch(() => { }).then(() => ranger("vent", n, () => { etat.vent = "ok"; }));
    const debits = doux && !debitsEnRoute && Date.now() - debitRate < 600000 ? Promise.resolve(ranger("debits", n, () => { etat.debits = "ok"; })) : chargerDebits(manuel, n);
    fetchHoule(manuel).catch(() => null).then(h => ranger("houle", n, () => { if (h) state.houle = h; etat.houle = "ok"; }));
    // Routes : calculées une fois par départ ; redemandées si le service n'avait pas répondu (estimation).
    if (!state.drive || state.drive.src !== "OSRM" || !force) lancerRoutes(() => ranger("routes", n, () => { }));
    return Promise.all([chargerMeteoMer(force, manuel, n).catch(e => meteoPerdue(e, n)), Promise.race([debits, attendre(8000)])]);
  }
  // Débits : ceux qui manquent sont redemandés seuls (sans relancer la météo) au bout de 10 s, 30 s puis 60 s, puis au retour sur
  // l'appli ou du réseau (24 déc. 2026 ; avant, il fallait toucher « Mettre à jour »).
  let debitT = null, debitN = 0, debitRate = 0; // debitRate = heure du dernier essai raté
  function chargerDebits(force, n) {
    return fetchFlows(force).catch(() => debitsGardes()).then(fl => ranger("debits", n, () => {
      state.flows = fl; etat.debits = "ok";
      clearTimeout(debitT); debitT = null;
      if (!debitsVieux(fl).length && !refMissing().length) { debitN = 0; return; }
      debitRate = Date.now();
      if (debitN < RETRY_S.length && navigator.onLine !== false) debitT = setTimeout(relancerDebits, RETRY_S[debitN++] * 1000);
    }));
  }
  function relancerDebits() { debitT = null; if (etat.debits === "attente") return; etat.debits = "attente"; if (state.data) renderProvisoire(); chargerDebits(false, passe); }
  // Départ ou position changés : nouveaux temps de route (les anciens restent en attendant : le bandeau le dit).
  // routesN : seul le dernier calcul lancé éteint « temps de route en route » (24 déc. 2026 : l'ancienne réponse l'éteignait).
  let routesN = 0;
  function lancerRoutes(apres) {
    const n = ++routesN; etat.routes = "attente";
    computeDrive().catch(() => { }).then(() => { if (n === routesN) { etat.routes = "ok"; apres(); } });
  }
  function majRoutes() { lancerRoutes(() => { render(); majFiche(); }); render(); }
  async function refresh(manual, doux) {
    if (busy) { if (manual) toast("Mise à jour déjà en cours…"); return; }
    busy = true;
    if (manual) toast("Mise à jour en cours…"); // réponse tout de suite au toucher (22 nov. 2026), la météo peut mettre du temps
    try {
      await charger(true, manual, doux);
      const sansMer = !lastOk && state.data && state.data.mer && $("#banner").hidden;
      if (manual) toast(lastOk ? (etat.debits === "attente" ? "Météo à jour, débits en route" : "Météo et débits mis à jour") : sansMer ? "Météo à jour, mais la mer n'a pas répondu" : "Toujours pas de réseau : prévisions précédentes gardées");
      else if (lastOk) toast("Prévisions mises à jour");
    } finally { busy = false; }
    programmer();
  }
  // Appli restée ouverte (24 déc. 2026) : avant, elle montrait sans le dire la météo de la veille. Au retour dessus, et toutes les
  // 5 min tant qu'elle est à l'écran, une météo de plus de 45 min est redemandée ; en attendant, le bandeau du haut donne sa date.
  function rafraichirSiVieille() {
    if (busy || !lastOk || !meteoVieille() || navigator.onLine === false) return false;
    miseAJour = true;
    [rainCache, waveCache].forEach(c => Object.keys(c).forEach(k => delete c[k])); // calculs des anciennes prévisions : inutiles
    banner(`Prévisions reçues ${quand(state.data.fetchedAt)} : mise à jour en cours…`);
    majJours(); render(); refresh(false);
    return true;
  }
  // Toutes les 5 min, écran allumé : un essai si le dernier a raté et qu'aucun n'est prévu (24 déc. 2026 : après 3 essais ratés, plus
  // rien jusqu'à ce qu'on revienne sur l'appli, alors que le bandeau promettait un nouvel essai) ; débits manquants : toutes les 10 min.
  const TIC = 5 * 60 * 1000;
  function tic() {
    if (busy || navigator.onLine === false) return;
    if (!lastOk) { if (retryT == null) refresh(false, true); return; }
    if (rafraichirSiVieille()) return;
    if (etat.debits === "ok" && debitT == null && Date.now() - debitRate > 600000 && (debitsVieux(state.flows || {}).some(k => !(state.flows || {})[k] || !flowAt(k, new Date())) || refMissing().length)) relancerDebits();
  }
  // Après 3 essais ratés, les débits ne sont redemandés au retour sur l'appli qu'au bout de 10 min (1 min au retour du réseau) :
  // sinon chaque coup d'œil relance 10 requêtes vers un service en panne.
  const retryNow = pause => { // 3 s : laisser le réseau s'établir
    if (Date.now() - debitRate > pause) debitN = 0;
    if (!lastOk) { retryN = 0; setTimeout(() => refresh(false), 3000); }
    else if (rafraichirSiVieille()) return;
    else if (etat.debits === "ok" && debitN < RETRY_S.length && (debitsVieux(state.flows || {}).length || refMissing().length)) { clearTimeout(debitT); debitT = setTimeout(relancerDebits, 3000); }
  };
  window.addEventListener("online", () => retryNow(60000));
  // Réseau perdu pendant que l'appli est ouverte (ajout du 20 nov. 2026) : on le dit tout de suite, sans attendre un essai raté.
  window.addEventListener("offline", () => {
    lastOk = false;
    const at = state.data && state.data.fetchedAt;
    clearTimeout(debitT); debitT = null;
    banner("Pas de réseau." + (at ? ` J'affiche les prévisions reçues le ${dayName(at)} à ${hm(at)}.` : "") + " Nouvel essai automatique dès qu'il revient.");
    if (state.data) { renderProvisoire(); renderReco(); }
  });
  // Carnet ou relevés changés dans une autre fenêtre de l'appli : cette fenêtre les montre aussi, et s'en sert pour les notes.
  window.addEventListener("storage", e => {
    if (!["cp_carnet", "cp_releves", "cp_export"].includes(e.key)) return;
    state.carnet = relire("cp_carnet", state.carnet); state.releves = relire("cp_releves", state.releves);
    renderCarnet(); const c = $("#sendConfirm");
    if (!c || c.hidden) renderReleves(); // « C'est envoyé » affiché : on ne l'enlève pas (sinon les relevés repartiraient une 2e fois)
    if (state.data && pret) demanderRendu();
  });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") retryNow(600000); });

  // ---------- Démarrage ----------
  async function start() {
    applyTheme();
    bindPlan(); bindCarnet();
    $("#reco").innerHTML = "<p>Chargement de la météo…</p>";
    setInterval(() => { applyTheme(); if (document.visibilityState === "visible") tic(); }, TIC);
    // En attendant les réponses : derniers débits et dernière houle gardés dans le téléphone.
    const ho = LS.get("cp_houle", null);
    state.flows = debitsGardes(); state.houle = ho ? houleSaine(ho.d) : null;
    // Dernières prévisions gardées (plus de 45 min, moins de 4 jours) : affichées tout de suite, puis remplacées par les nouvelles
    // (22 nov. 2026 : sur la digue avec un réseau faible, l'appli restait sur « Chargement… » jusqu'à la réponse ou au délai).
    try {
      const garde = donneesGardees();
      if (garde && Date.now() - garde.at >= NEUF && Date.now() - garde.at < 4 * 86400000) {
        state.data = garde.data; pret = miseAJour = true;
        banner(`Prévisions du ${dayName(new Date(garde.at))} à ${hm(new Date(garde.at))} : mise à jour en cours…`);
        applyTheme(); render();
      }
    } catch (e) { state.data = null; pret = miseAJour = false; }
    await charger(false, false);
    programmer();
  }
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => { });
  start();
})();
