// Contrôles des postes proposés : profondeur EMODnet, route depuis Poulx (OSRM), parkings et marche (FOSSGIS), vues aériennes Esri.
const fs = require("fs"); const OUT = process.argv[2]; const UA = { "User-Agent": "Carte-peche/1.0 (usage perso)" };
const sleep = ms => new Promise(r => setTimeout(r, ms)), rad = d => d * Math.PI / 180;
const P = JSON.parse(fs.readFileSync(__dirname + "/postes_eau.json")).concat([
  { id: 28, nom: "Pointe Courte (étang de Thau)", lat: 43.41423, lon: 3.69039, seaward: 0 },
  { id: 90, nom: "Tamarissière, épi 361337882", lat: 43.28242, lon: 3.44189, seaward: 206 },
  { id: 91, nom: "Grau d'Agde, feu vert rive gauche", lat: 43.27976, lon: 3.44388, seaward: 206 },
  { id: 92, nom: "Cap de la Corniche", lat: 43.39146, lon: 3.67765, seaward: 185 },
  { id: 93, nom: "La Roquille, épi 281473730", lat: 43.28547, lon: 3.52556, seaward: 122 },
  { id: 94, nom: "Plage de la Grande Maïre", lat: 43.26803, lon: 3.34102, seaward: 149 },
  { id: 95, nom: "Plage du Castellas", lat: 43.33696, lon: 3.5783, seaward: 136 }]);
const dep = (p, b, m) => ({ lat: p.lat + m * Math.cos(rad(b)) / 111320, lon: p.lon + m * Math.sin(rad(b)) / (111320 * Math.cos(rad(p.lat))) });
async function g(u, o = {}) { for (let k = 0; k < 3; k++) { try { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(30000), ...o }); if (r.ok) return o.bin ? Buffer.from(await r.arrayBuffer()) : await r.json(); } catch (e) { } await sleep(1500 * (k + 1)); } return null; }
async function prof(p) { const j = await g(`https://rest.emodnet-bathymetry.eu/depth_sample?geom=POINT(${p.lon.toFixed(5)}%20${p.lat.toFixed(5)})`); await sleep(120); return j ? (j.avg ?? j.depth ?? null) : "échec"; }
(async () => {
  const out = [];
  const parks = []; for (const n of ["sete", "lido", "capagde", "agde", "vias", "valras"]) { const f = `${process.argv[3]}/osm_${n}.json`; if (fs.existsSync(f)) for (const e of JSON.parse(fs.readFileSync(f)).parkings.elements) { const c = e.center || e; if (!/private|no|customers/.test(e.tags.access || "")) parks.push({ id: `${e.type}/${e.id}`, lat: c.lat, lon: c.lon, nom: e.tags.name || null, fee: e.tags.fee || null, acces: e.tags.access || null }); } }
  const d = (a, b) => 6371000 * Math.hypot(rad(b.lon - a.lon) * Math.cos(rad(a.lat)), rad(b.lat - a.lat));
  const r = await g(`https://router.project-osrm.org/table/v1/driving/4.418,43.909;${P.map(p => p.lon + "," + p.lat).join(";")}?sources=0&annotations=duration,distance`);
  for (let i = 0; i < P.length; i++) { const p = P[i], o = { ...p, prof: {} };
    for (const m of [0, 50, 100, 200, 300, 500]) o.prof[m] = await prof(dep(p, p.seaward, m));
    o.route_min = r ? Math.round(r.durations[0][i + 1] / 60) : null; o.route_km = r ? Math.round(r.distances[0][i + 1] / 1000) : null;
    o.parkings = [];
    for (const k of parks.map(k => ({ ...k, vol: Math.round(d(p, k)) })).sort((a, b) => a.vol - b.vol).slice(0, 4)) {
      const t = await g(`https://routing.openstreetmap.de/routed-foot/route/v1/driving/${k.lon},${k.lat};${p.lon},${p.lat}?overview=false`); await sleep(1100);
      o.parkings.push({ ...k, pied: t && t.routes ? Math.round(t.routes[0].distance) : null, accroche: t && t.waypoints ? t.waypoints.map(w => Math.round(w.distance)) : null }); }
    // vue aérienne ≈ 900 m de côté, centrée sur le point
    const h = 450 / 111320, w = 450 / (111320 * Math.cos(rad(p.lat)));
    const b = await g(`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=${p.lon - w},${p.lat - h},${p.lon + w},${p.lat + h}&bboxSR=4326&imageSR=3857&size=900,900&format=jpg&f=image`, { bin: true });
    if (b) fs.writeFileSync(`${OUT}/vue_${p.id}.jpg`, b);
    const id = await g(`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/identify?geometry=${p.lon},${p.lat}&geometryType=esriGeometryPoint&sr=4326&layers=all&tolerance=2&mapExtent=${p.lon - w},${p.lat - h},${p.lon + w},${p.lat + h}&imageDisplay=900,900,96&returnGeometry=false&f=json`);
    o.photo_date = id && id.results && id.results[0] ? id.results.map(x => x.attributes && (x.attributes["DATE (YYYYMMDD)"] || x.attributes.SRC_DATE || x.attributes.SRC_DATE2)).filter(Boolean)[0] : null;
    out.push(o); console.log(p.id, p.nom, JSON.stringify(o.prof), "route", o.route_min, "min", o.route_km, "km ; parkings", o.parkings.map(k => `${k.id} ${k.nom || ""} vol ${k.vol} pied ${k.pied} ${k.fee || ""}`).join(" | "), "photo", o.photo_date);
  }
  fs.writeFileSync(`${OUT}/points.json`, JSON.stringify(out, null, 1));
})();
