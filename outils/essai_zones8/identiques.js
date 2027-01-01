// Essai zones du poste 8 : toutes les autres zones donnent-elles exactement le même résultat que la v43 ? node identiques.js <dossier v43>
// Recalcule les 71 zones avec les deux versions (js/loup.js, js/zones.js, fonds/p*.png), 3 lumières x 2 températures, et compare chaque chance au bit près.
const V = require("path").resolve(process.argv[2]), R = require("path").resolve(__dirname + "/../.."), { execFileSync } = require("child_process");
const charge = d => { global.window = {}; delete require.cache[require.resolve(d + "/js/zones.js")]; require(d + "/js/zones.js"); return { Z: global.window.ZONES, L: (global.window = undefined, require(d + "/js/loup.js")), d }; };
const A = charge(V), B = charge(R), MEM = {};
const lire = (d, f) => MEM[d + f] ||= (() => { const b = execFileSync("python3", ["-c", "import sys,numpy as np;from PIL import Image;i=Image.open(sys.argv[1]);a=np.asarray(i.convert('RGB'));sys.stdout.buffer.write(a.tobytes())", `${d}/fonds/${f}.png`], { maxBuffer: 1e8 }), n = Math.round(Math.sqrt(b.length / 3)), v = new Uint8Array(n * n), src = new Uint8Array(n * n), v15 = new Uint8Array(n * n); let deux = 0; for (let k = 0; k < n * n; k++) { v[k] = b[3 * k]; v15[k] = b[3 * k + 2]; if (b[3 * k + 1] !== v[k]) { src[k] = 1; deux++; } } return deux ? { N: n, v, src, v15 } : { N: n, v }; })();
const merc = la => Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360)), faux = [], ecrites = []; let nb = 0, calculs = 0;
if (Object.keys(A.Z).join() !== Object.keys(B.Z).join()) faux.push("liste des points");
for (const k of Object.keys(A.Z)) {
  if (JSON.stringify(A.Z[k]) !== JSON.stringify(B.Z[k])) ecrites.push(k); if (!A.Z[k].f) continue; nb++;
  const g = A.Z[k].g, p = A.Z[k].pt, a = lire(V, A.Z[k].f), b = lire(R, B.Z[k].f), N = a.N, rx = (p[1] - g[1]) / (g[3] - g[1]) * N, ry = (merc(g[2]) - merc(p[0])) / (merc(g[2]) - merc(g[0])) * N; let pareil = true;
  for (const lumiere of ["jour", "aube", "nuit"]) for (const froid of [true, false]) { const o = { pas: 1.5, rx, ry, lumiere, froid }, x = A.L.zone({ ...o, ...a }), y = B.L.zone({ ...o, ...b }); calculs++; if (!x !== !y || (x && (x.cases.length !== y.cases.length || x.P.some((q, i) => q !== y.P[i]) || x.niveau.some((q, i) => q !== y.niveau[i])))) pareil = false; }
  if (!pareil) faux.push(k);
}
console.log(`${nb} zones, ${calculs} calculs ; zones différentes de la v43 : ${faux.join(", ") || "aucune"} ; lignes différentes dans zones.js : ${ecrites.join(", ") || "aucune"}`);
const bon = faux.join() === "8" && ecrites.join() === "8"; console.log(bon ? "OK : seul le poste 8 change" : "RATÉ"); process.exit(bon ? 0 : 1);
