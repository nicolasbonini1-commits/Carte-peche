// Banc rejoué : mêmes réponses enregistrées (vraies) pour main et la branche, dans Chrome sans écran, taille téléphone.
//   MAIN=<copie de main> REP=<dossier reponses> OUT=<sortie> node outils/essai_audit_suite/banc.js [egalite] [regles] [scenarios] [nonregression] [captures] [mutations]
// Code de sortie ≠ 0 si un contrôle rate. Résultats : OUT/RESULTATS.md et OUT/resultats.json.
const { chromium, fs, path } = require("./outil.js");
const MAIN = process.env.MAIN, REP = process.env.REP, OUT = process.env.OUT || "/tmp/banc";
const parties = process.argv.slice(2).length ? process.argv.slice(2) : ["egalite", "regles", "scenarios", "nonregression", "captures"]; // mutations : à part (long)
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const res = { genere: new Date().toISOString(), parties, controles: [], info: {} };
  const ok = (partie, nom, cond, d) => { const c = { partie, nom, ok: !!cond, detail: d ?? null }; res.controles.push(c); console.log(`${cond ? "OK  " : "RATÉ"} [${partie}] ${nom}${d != null ? " : " + (typeof d === "string" ? d : JSON.stringify(d)).slice(0, 700) : ""}`); return !!cond; };
  const nav = await chromium.launch();
  for (const p of parties) { try { await require(`./${p}.js`)({ nav, MAIN, REP, OUT, ok, info: res.info }); } catch (e) { ok(p, "partie terminée sans plantage du banc", false, e.stack.slice(0, 600)); } }
  await nav.close();
  const n = res.controles.filter(c => c.ok).length, tot = res.controles.length;
  const md = [`# Banc rejoué : ${n}/${tot}`, "", `Réponses enregistrées : ${JSON.parse(fs.readFileSync(path.join(REP, "index.json"))).fin} · passage du ${res.genere}`, "", "| | Partie | Contrôle | Détail |", "|---|---|---|---|",
    ...res.controles.map(c => `| ${c.ok ? "✅" : "❌"} | ${c.partie} | ${c.nom} | ${(typeof c.detail === "string" ? c.detail : JSON.stringify(c.detail) || "").replace(/\|/g, "/").replace(/\n/g, " ").slice(0, 300)} |`),
    ...(res.info.voulus ? ["", "## Différences d'affichage voulues, retirées avant la comparaison (tout le reste est comparé)", "", "| Où | Quoi | Pourquoi |", "|---|---|---|", ...res.info.voulus.map(l => `| ${l.join(" | ")} |`)] : []),
    ...(res.info.constats ? ["", "## Constats (non comptés)", "", ...Object.entries(res.info.constats).map(([k, v]) => `- ${k} : ${v ? "oui" : "non"}`)] : [])];
  res.duree_s = Math.round((Date.now() - Date.parse(res.genere)) / 1000);
  fs.writeFileSync(path.join(OUT, "RESULTATS.md"), md.join("\n") + "\n"); fs.writeFileSync(path.join(OUT, "resultats.json"), JSON.stringify(res, null, 1));
  console.log(`\n${n}/${tot} en ${Math.round(res.duree_s / 60 * 10) / 10} min`); process.exit(n === tot ? 0 : 1);
})();
