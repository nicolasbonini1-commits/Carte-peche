// Contrôle des zones loup (js/loup.js) : la zone tient-elle quand on remplace le relief 2014-2015 par celui de 2009 ou de 2011 ?
// Entrées : /tmp/w/g/<clé>.bin, <clé>_2011.bin, <clé>_2009.bin, <clé>.json (fabriqués par exporter_reliefs.py). Écrit ZONES[clé].t dans js/zones.js.
// t = part de la « moitié la plus probable » d'aujourd'hui retrouvée avec l'ancien relief (le plus mauvais des relevés comparables ; null = aucun).
// h = ce qu'on retrouverait au hasard. À partir de 55 % [P], au moins 10 points au-dessus du hasard et hors plage : zone « stable » ; sinon « peu fiable » ; sans ancien relevé : « pas vérifiée ».
const fs = require("fs"), L = require("../../js/loup.js"), G = "/tmp/w/g/", rd = f => new Uint8Array(fs.readFileSync(f)), F = __dirname + "/../../js/zones.js";
let js = fs.readFileSync(F, "utf8"); const res = {};
for (const f of fs.readdirSync(G).filter(f => f.endsWith(".json")).sort((a, b) => parseFloat(a.replace("_", ".")) - parseFloat(b.replace("_", ".")))) {
  const i = f.slice(0, -5), m = JSON.parse(fs.readFileSync(G + f)), N = m.N, go = v => L.zone({ v, N, pas: m.pas, rx: m.rx, ry: m.ry, lumiere: "aube", froid: true });
  const a = go(rd(`${G}${i}.bin`)); if (!a) { res[i] = "RIEN"; console.log(i, m.name, "PAS DE ZONE"); continue; }
  const T = {};
  for (const an of ["2009", "2011"]) {
    if (!fs.existsSync(`${G}${i}_${an}.bin`)) continue;
    const v = rd(`${G}${i}_${an}.bin`); let vus = 0; // part de la zone à portée mesurée aussi cette année-là
    for (const k of a.cases) if (v[(k / a.n | 0) * 2 * N + (k % a.n) * 2] > 0) vus++;
    if (vus / a.cases.length < 0.85) continue;
    const b = go(v); if (!b) continue; let c = 0, n = 0; for (const k of a.cases) if (a.niveau[k] >= 2) { n++; if (b.niveau[k] >= 2) c++; } T[an] = +(c / n).toFixed(2);
  }
  res[i] = { t: Object.values(T).length ? Math.min(...Object.values(T)) : null, h: +a.part[50].toFixed(2), m: +a.max.toFixed(1) };
  console.log(i.padEnd(5), m.name.slice(0, 34).padEnd(35), m.type.padEnd(13), "cases", String(a.cases.length).padEnd(5), JSON.stringify(T), "hasard", res[i].h, "max×", a.max.toFixed(1));
}
js = js.replace(/, "t": (null|[\d.]+), "h": [\d.]+, "m": [\d.]+/g, "").replace(/^  "([\d_]+)": \{(.*)\}(,?)$/gm, (t, i, c, v) => res[i] === "RIEN" ? `  "${i}": {${c.replace(/, "f": .*$/, "")}, "sans": "trop peu d'eau mesurée à portée de lancer"}${v}` : res[i] ? `  "${i}": {${c}, "t": ${res[i].t}, "h": ${res[i].h}, "m": ${res[i].m}}${v}` : t);
fs.writeFileSync(F, js);
