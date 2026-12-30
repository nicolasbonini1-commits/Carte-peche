// Contrôle des zones loup (js/loup.js) : la zone tient-elle quand on remplace le relief 2014-2015 par celui de 2009 ou de 2011 ?
// Entrées : /tmp/w/g/<id>.bin, <id>_2011.bin, <id>_2009.bin, <id>.json (fabriqués par exporter_reliefs.py). Écrit FONDS[id].tient dans js/fonds.js.
// tient = part de la « moitié la plus probable » d'aujourd'hui retrouvée avec l'ancien relief (le plus mauvais des relevés comparables).
// Au hasard on retrouverait 32 à 47 %. Sous 55 % [P], ou sur une plage, l'appli n'affiche pas de zone.
const fs = require("fs"), L = require("../../js/loup.js"), G = "/tmp/w/g/", rd = f => new Uint8Array(fs.readFileSync(f));
let js = fs.readFileSync(__dirname + "/../../js/fonds.js", "utf8"); const res = {};
for (const f of fs.readdirSync(G).filter(f => /^\d+\.json$/.test(f)).sort((a, b) => parseInt(a) - parseInt(b))) {
  const i = parseInt(f), m = JSON.parse(fs.readFileSync(G + f)), go = v => L.zone({ v, N: 400, pas: m.pas, rx: m.rx, ry: m.ry, lumiere: "aube", froid: true });
  const v0 = rd(`${G}${i}.bin`), a = go(v0); if (!a) { res[i] = null; continue; }
  const T = {};
  for (const an of ["2009", "2011"]) {
    const v = rd(`${G}${i}_${an}.bin`); let vus = 0; // part de la zone à portée mesurée aussi cette année-là
    for (const k of a.cases) if (v[(k / a.n | 0) * 2 * 400 + (k % a.n) * 2] > 0) vus++;
    if (vus / a.cases.length < 0.85) continue;
    const b = go(v); if (!b) continue; let c = 0, n = 0; for (const k of a.cases) if (a.niveau[k] >= 2) { n++; if (b.niveau[k] >= 2) c++; } T[an] = +(c / n).toFixed(2);
  }
  const min = Object.values(T).length ? Math.min(...Object.values(T)) : null; res[i] = min;
  console.log(i, m.name.slice(0, 30), m.type, JSON.stringify(T), "hasard", a.part[50].toFixed(2), min == null ? "pas de comparaison" : min >= 0.55 && !m.type.startsWith("plage") ? "GARDÉ" : "écarté");
}
js = js.replace(/, "tient": (null|[\d.]+)/g, "").replace(/^  (\d+): \{(.*)\}(,?)$/gm, (t, i, c, v) => i in res ? `  ${i}: {${c}, "tient": ${res[i]}}${v}` : t);
fs.writeFileSync(__dirname + "/../../js/fonds.js", js);
