// Relevé OpenStreetMap du littoral de Frontignan à Valras (21 déc. 2026, demande de Nico : nouveaux postes à l'ouest).
// Lancé par la tâche GitHub « postes-ouest » (branche essai-postes-ouest). Écrit OUT/osm_*.json. N'écrit jamais dans « donnees ».
const fs = require("fs"); const OUT = process.argv[2] || "/tmp/sortie"; fs.mkdirSync(OUT, { recursive: true });
const UA = "Carte-peche/1.0 (usage perso ; github.com/nicolasbonini1-commits/Carte-peche)";
const S = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];
const sleep = ms => new Promise(r => setTimeout(r, ms));
// Secteurs (sud, ouest, nord, est) : petites requêtes (LECONS : une grosse requête rend 0 élément)
const B = { frontignan: [43.405, 3.735, 43.475, 3.835], sete: [43.375, 3.655, 43.425, 3.735], lido: [43.300, 3.520, 43.400, 3.670],
  capagde: [43.255, 3.455, 43.315, 3.560], agde: [43.255, 3.395, 43.320, 3.460], vias: [43.250, 3.330, 43.310, 3.400], valras: [43.215, 3.240, 43.280, 3.335] };
async function op(q) {
  const err = [];
  for (let p = 0; p < 3; p++) { if (p) await sleep(30000);
    for (const u of S) { try {
      const r = await fetch(u, { method: "POST", signal: AbortSignal.timeout(90000), headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(q) });
      if (!r.ok) { err.push(u + " " + r.status); continue; }
      const j = await r.json(); if (j.remark && !j.elements.length) { err.push(j.remark); continue; }
      return { serveur: u, err, base: j.osm3s && j.osm3s.timestamp_osm_base, elements: j.elements };
    } catch (e) { err.push(u + " " + e.message); } } }
  return { serveur: null, err, elements: [] };
}
const SEUL = (process.argv[3] || "").split(",").filter(Boolean); // secteurs demandés (vide = tous)
(async () => {
  for (const [nom, b] of Object.entries(B)) {
    if (SEUL.length && !SEUL.includes(nom)) continue;
    const bb = b.join(","); const out = { nom, bbox: b, date: new Date().toISOString() };
    const q = {
      ouvrages: `[out:json][timeout:80];(way["man_made"~"^(breakwater|groyne|pier)$"](${bb});way["seamark:type"~"shoreline_construction|breakwater"](${bb}););out body geom;`,
      feux: `[out:json][timeout:80];node["seamark:type"](${bb});out body;`,
      cote: `[out:json][timeout:80];way["natural"="coastline"](${bb});out body geom;`,
      eaux: `[out:json][timeout:80];way["waterway"~"^(river|canal|tidal_channel)$"](${bb});out body geom;`,
      noms: `[out:json][timeout:80];(nwr["leisure"="fishing"](${bb});nwr["fishing"](${bb});nwr["natural"~"^(beach|cape|bare_rock|cliff)$"]["name"](${bb});nwr["place"="locality"](${bb});nwr["emergency"~"lifeguard"](${bb});nwr["shop"="fishing"](${bb}););out center tags;`,
      parkings: `[out:json][timeout:80];nwr["amenity"="parking"](${bb});out center tags;`
    };
    for (const [k, v] of Object.entries(q)) { out[k] = await op(v); console.log(nom, k, out[k].serveur, out[k].elements.length, out[k].err.join(" ; ")); await sleep(1500); }
    fs.writeFileSync(`${OUT}/osm_${nom}.json`, JSON.stringify(out));
  }
})();
