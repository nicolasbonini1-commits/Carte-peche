// Repris de outils/essai_audit_suite/enregistre.js.
// Enregistre les VRAIES réponses de tous les services que l'appli interroge (mission T1, 24 déc. 2026),
// pour rejouer ensuite l'appli hors ligne avec exactement les mêmes données (banc.js).
//   node outils/essai_allegee/enregistre.js <dossier de sortie>
// Chaque réponse : <nom>.json (texte reçu, tel quel) ; index.json : adresse, heure, code, durée, taille, nombre d'essais.
const fs = require("fs"), path = require("path");
const racine = path.join(__dirname, "..", "..");
global.window = {};
require(path.join(racine, "js/spots.js"));
const DATA = require(path.join(racine, "js/data.js"));
const W = global.window, out = process.argv[2] || "reponses";
fs.mkdirSync(out, { recursive: true });
const UA = { "User-Agent": "Carte-peche-essai/1.0 (+https://github.com/nicolasbonini1-commits/Carte-peche)" };
const U = DATA.urls(W.WX_POINTS), D = Date.now();
const since = new Date(D - 16 * 86400000).toISOString().slice(0, 19); // comme fetchFlows (app.js)
const dest = s => s.parking || s;
const coords = [`${W.HOME.lon},${W.HOME.lat}`].concat(W.SPOTS.map(s => `${dest(s).lon},${dest(s).lat}`)).join(";");
const L = { meteo_modeles: U.forecastModels, meteo_defaut: U.forecast, mer: U.marine, vent_postes: DATA.ventUrl(W.SPOTS),
  routes: `https://router.project-osrm.org/table/v1/driving/${coords}?sources=0&annotations=duration`,
  houle: "https://raw.githubusercontent.com/nicolasbonini1-commits/Carte-peche/donnees/houle.json",
  photos: "https://raw.githubusercontent.com/nicolasbonini1-commits/Carte-peche/photos/photos.json" };
L.niveau_mer = `https://hubeau.eaufrance.fr/api/v2/hydrometrie/observations_tr?code_entite=Y354000101&grandeur_hydro=H&timestep=60&date_debut_obs=${new Date(D - 27 * 3600000).toISOString().slice(0, 19)}&size=100&fields=date_obs,resultat_obs`; // niveau de la mer à Port-Camargue
for (const [k, r] of Object.entries(W.RIVERS)) {
  L[`debit_${k}`] = `https://hubeau.eaufrance.fr/api/v2/hydrometrie/observations_tr?code_entite=${r.station}&grandeur_hydro=Q&timestep=60&date_debut_obs=${since}&size=500&fields=date_obs,resultat_obs`;
  L[`habituel_${k}`] = `https://hubeau.eaufrance.fr/api/v2/hydrometrie/obs_elab?code_entite=${r.station}&grandeur_hydro_elab=QmM&date_debut_obs_elab=1990-01-01&size=1000&fields=date_obs_elab,resultat_obs_elab`;
}
(async () => {
  const index = { debut: new Date(D).toISOString(), version_node: process.version, reponses: {} };
  for (const [n, u] of Object.entries(L)) {
    const essais = [];
    let bon = false;
    for (let k = 0; k < 4 && !bon; k++) {
      const t0 = Date.now(), e = { heure: new Date(t0).toISOString() };
      try {
        const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(60000) }), txt = await r.text();
        Object.assign(e, { code: r.status, ms: Date.now() - t0, octets: txt.length });
        JSON.parse(txt);
        if (r.ok) { fs.writeFileSync(path.join(out, n + ".json"), txt); bon = true; }
      } catch (x) { Object.assign(e, { ms: Date.now() - t0, erreur: String(x.name + " " + (x.cause && x.cause.code || x.message)) }); }
      essais.push(e);
      if (!bon) await new Promise(r => setTimeout(r, 5000));
    }
    index.reponses[n] = { url: u, ok: bon, essais };
    console.log((bon ? "OK    " : "ÉCHEC ") + n + " " + essais.map(e => `${e.code || e.erreur} ${e.ms} ms`).join(" | "));
  }
  index.fin = new Date().toISOString();
  fs.writeFileSync(path.join(out, "index.json"), JSON.stringify(index, null, 1));
  process.exit(Object.values(index.reponses).every(r => r.ok) ? 0 : 1);
})();
