// Lancé par zones2024.py. Pour chaque point : le levé du 21 mars 2024 touche-t-il la zone à portée de lancer ? Si non, rien n'est changé (fichier, zones.js).
// Si oui : fonds/p<point>v2024.png, et dans js/zones.js la ligne du point (f, vol, rel, t, h, m). Même règle que verifier_zones.js : t = part de la moitié la plus
// probable d'aujourd'hui retrouvée avec l'ancien relief, le plus mauvais des relevés comparés (ici 2015 et 2011, qui couvrent au moins 85 % de la zone).
// ATTENTION : 2015 n'est pas une comparaison indépendante hors de la bande de 2024 (même donnée) ; c'est 2011 qui fait foi, et c'est lui le plus mauvais.
const fs = require("fs"), L = require("../../js/loup.js"), G = "/tmp/w/g24/", R = __dirname + "/../../", F = R + "js/zones.js", rd = f => new Uint8Array(fs.readFileSync(G + f));
let js = fs.readFileSync(F, "utf8"); const pc = x => `${Math.round(100 * x)} %`;
const sauf = (o, s) => { const q = { ...o }; delete q[s]; return q; };
const commun = (a, b, S) => { let n = 0, c = 0; a.cases.forEach(k => { if (a.niveau[k] >= 2 && (!S || S[k])) { n++; if (b.niveau[k] >= 2) c++; } }); return n ? c / n : null; };
for (const i of ["8", "8_1", "8_2", "18"]) {
  const m = JSON.parse(fs.readFileSync(`${G}${i}.json`)), N = m.N, n = N / 2, v15 = rd(`${i}_2015.bin`), v24 = rd(`${i}_2024.bin`), src = rd(`${i}_src.bin`), v11 = rd(`${i}_2011.bin`);
  const go = (v, s, lumiere = "aube", froid = true) => L.zone({ v, N, pas: m.pas, rx: m.rx, ry: m.ry, lumiere, froid, src: s, v15: s && v15 }), a15 = go(v15), a = go(v24, src), S = new Uint8Array(n * n);
  for (let k = 0; k < n * n; k++) { const y = 2 * (k / n | 0), x = 2 * (k % n); S[k] = src[y * N + x] + src[y * N + x + 1] + src[(y + 1) * N + x] + src[(y + 1) * N + x + 1] >= 2 ? 1 : 0; }
  const nb = a.cases.filter(k => S[k]).length, ecart = Math.max(...a.cases.map((k, q) => Math.abs(a.P[q] - a15.P[q]))) * a.cases.length;
  if (!nb && ecart < 1e-9) { console.log(`${i} : aucune case à portée de lancer mesurée en 2024 (${a.cases.length} cases de 9 m²) ; zone identique à celle de 2015, rien n'est changé.`); continue; }
  const lim = new Uint8Array(n * n), eau = new Set(a.cases); a.cases.forEach(k => { for (let j = -2; j <= 2; j++) for (let e = -2; e <= 2; e++) { const q = k + j * n + e; if (eau.has(q) && S[q] !== S[k]) lim[k] = 1; } });
  const compte = (r, M) => { let c = 0, t = 0; r.cases.forEach(k => { if (M[k]) { t++; if (r.niveau[k] >= 2) c++; } }); return `${c}/${t}`; };
  const cote = new Uint8Array(n * n); a.cases.forEach(k => { if (lim[k] && !S[k]) cote[k] = 1; }); const rougeCote = r => r.cases.filter(k => cote[k] && r.niveau[k] === 3).length;
  const naif = go(v24), T = {}, vus = v => a.cases.filter(k => v[(k / n | 0) * 2 * N + (k % n) * 2] > 0).length / a.cases.length;
  for (const [an, v] of [["2015", v15], ["2011", v11]]) if (vus(v) >= 0.85) { const b = an === "2015" ? a15 : go(v); T[an] = +commun(a, b).toFixed(2); console.log(`${i} : retrouvé avec ${an} : ${pc(T[an])} ; dans la seule bande de 2024 : ${pc(commun(a, b, S))} (au hasard ${pc(b.cases.filter(k => S[k] && b.niveau[k] >= 2).length / nb)})`); }
  console.log(`${i} : ${nb}/${a.cases.length} cases prises en 2024. Limite (6 m de part et d'autre), rouge + orange : 2015 ${compte(a15, lim)}, 2024 sans correction ${compte(naif, lim)}, 2024 corrigé ${compte(a, lim)} ; rouge côté 2015 de la limite : ${rougeCote(a15)}, ${rougeCote(naif)}, ${rougeCote(a)}`);
  for (const [l, fr] of [["jour", true], ["aube", true], ["nuit", true], ["jour", false], ["aube", false], ["nuit", false]]) {
    const x = go(v15, null, l, fr), y = go(v24, src, l, fr), nv = (r, q) => r.cases.filter(k => r.niveau[k] >= q).length, rouge = (p, q) => { const A = p.cases.filter(k => p.niveau[k] === 3); return pc(A.filter(k => q.niveau[k] === 3).length / A.length); };
    console.log(`    ${l.padEnd(4)} ${fr ? "froid" : "chaud"} : surface rouge ${nv(x, 3) * 9} → ${nv(y, 3) * 9} m², rouge + orange ${nv(x, 2) * 9} → ${nv(y, 2) * 9} m² ; rouge + orange de 2024 déjà en 2015 ${pc(commun(y, x))}, rouge ${rouge(y, x)} ; de 2015 encore en 2024 ${pc(commun(x, y))}, rouge ${rouge(x, y)}`);
  }
  fs.copyFileSync(`${G}${i}.png`, `${R}fonds/p${i}v2024.png`);
  js = js.replace(new RegExp(`^  "${i}": (\\{.*\\})(,?)$`, "m"), (t, o, v) => {
    const z = { ...JSON.parse(o), f: `p${i}v2024`, vol: "21 mars 2024 et sept. 2015", rel: "Fond du 21 mars 2024 le long de la jetée ouest et autour de son bout, de sept. 2015 ailleurs ; comparé à sept. 2015 et à 2011." };
    const r = JSON.stringify({ ...sauf(sauf(sauf(z, "t"), "h"), "m"), t: Math.min(...Object.values(T)), h: +a.part[50].toFixed(2), m: +a.max.toFixed(1) }).replace(/":/g, '": ').replace(/,(?=")/g, ", ").replace(/(\d),(?=\d)/g, "$1, ");
    return `  "${i}": ${r}${v}`;
  });
}
if (!js.includes("// rel =")) js = js.replace("window.ZONES = {", "// rel = date du fond et années comparées, quand elles diffèrent des autres points (outils/fonds/zones2024.py, à relancer en dernier).\nwindow.ZONES = {");
fs.writeFileSync(F, js);
