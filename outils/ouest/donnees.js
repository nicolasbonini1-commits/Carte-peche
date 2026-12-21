// Météo, mer et débits réels pour les postes de l'ouest (mêmes requêtes que l'appli, + points Agde et Valras, + Hérault et Orb).
const fs = require("fs"); const OUT = process.argv[2] || "/tmp/sortie"; fs.mkdirSync(OUT, { recursive: true });
const UA = { "User-Agent": "Carte-peche/1.0 (usage perso)" }; const sleep = ms => new Promise(r => setTimeout(r, ms));
async function g(u, n = 4) { let e; for (let k = 0; k < n; k++) { try { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(90000) }); const j = await r.json(); if (r.ok || r.status === 206) return j; e = JSON.stringify(j).slice(0, 300); } catch (x) { e = x.message; } await sleep(4000 * (k + 1)); } console.log("ÉCHEC", u.slice(0, 160), e); return { erreur: e }; }
const terre = { W: [43.50, 3.88], sete: [43.395, 3.69], agde: [43.285, 3.45], valras: [43.247, 3.295], bvHerault: [43.80, 3.60], bvOrb: [43.62, 3.10] };
const mer = { W: [43.44, 3.90], sete: [43.36, 3.72], lido: [43.32, 3.62], capagde: [43.25, 3.53], agde: [43.25, 3.45], valras: [43.22, 3.36] };
const H = "wind_speed_10m,wind_direction_10m,wind_gusts_10m,cloud_cover,precipitation";
(async () => {
  const out = { date: new Date().toISOString(), terre, mer };
  const L = o => `latitude=${Object.values(o).map(p => p[0])}&longitude=${Object.values(o).map(p => p[1])}`;
  const base = `https://api.open-meteo.com/v1/forecast?${L(terre)}&hourly=${H}&timezone=Europe%2FParis&wind_speed_unit=kmh`;
  out.meteo = await g(base + "&daily=sunrise,sunset&past_days=14&forecast_days=7&models=meteofrance_seamless,ecmwf_ifs025");
  out.autres = await g(base + "&past_days=1&forecast_days=3&models=meteofrance_arome_france_hd,icon_seamless,gfs_seamless,ukmo_seamless,ecmwf_aifs025_single");
  out.marine = await g(`https://marine-api.open-meteo.com/v1/marine?${L(mer)}&hourly=wave_height,wave_direction,wave_period,wind_wave_height,swell_wave_height,swell_wave_direction,swell_wave_period,sea_surface_temperature,sea_level_height_msl&past_days=7&forecast_days=4&timezone=Europe%2FParis`);
  out.debits = {}; const since = new Date(Date.now() - 16 * 864e5).toISOString().slice(0, 19);
  // stations : on demande toutes les stations du site puis on garde celles qui donnent un débit
  out.stations = {};
  for (const [k, q] of Object.entries({ herault: "libelle_cours_eau=H%C3%A9rault&code_departement=34", orb: "libelle_cours_eau=Orb&code_departement=34" }))
    out.stations[k] = await g(`https://hubeau.eaufrance.fr/api/v2/hydrometrie/referentiel/stations?${q}&size=100&format=json&fields=code_station,libelle_station,code_site,libelle_commune,latitude_station,longitude_station,en_service,date_ouverture_station`);
  const cand = { herault_agde: "Y237002001", orb_beziers: "Y258002002", orb_thezan: "Y257002001", lez: "Y321002001" };
  for (const [k, s] of Object.entries(cand)) {
    out.debits[k] = { station: s, Q: await g(`https://hubeau.eaufrance.fr/api/v2/hydrometrie/observations_tr?code_entite=${s}&grandeur_hydro=Q&timestep=60&date_debut_obs=${since}&size=500&fields=date_obs,resultat_obs`),
      H: await g(`https://hubeau.eaufrance.fr/api/v2/hydrometrie/observations_tr?code_entite=${s}&grandeur_hydro=H&timestep=60&date_debut_obs=${since}&size=500&fields=date_obs,resultat_obs`),
      QmM: await g(`https://hubeau.eaufrance.fr/api/v2/hydrometrie/obs_elab?code_entite=${s}&grandeur_hydro_elab=QmM&date_debut_obs_elab=1990-01-01&size=2000&fields=date_obs_elab,resultat_obs_elab`) };
    const d = out.debits[k]; console.log(k, "Q", (d.Q.data || []).length, "H", (d.H.data || []).length, "QmM", (d.QmM.data || []).length);
  }
  for (const k of ["meteo", "autres", "marine"]) console.log(k, Array.isArray(out[k]) ? out[k].length + " points" : JSON.stringify(out[k]).slice(0, 200));
  for (const k in out.stations) console.log(k, (out.stations[k].data || []).length, "stations");
  fs.writeFileSync(`${OUT}/donnees.json`, JSON.stringify(out));
})();
