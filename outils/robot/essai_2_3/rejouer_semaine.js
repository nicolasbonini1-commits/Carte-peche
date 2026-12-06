// Essai hors ligne de l'étape 2 (6 déc. 2026) : rejoue les passages déjà faits (dossiers passage-* copiés de la branche robot)
// et construit etat.json passage après passage avec semaine.js, comme le ferait analyse.js. Aucun appel réseau.
// Comme analyse.js corrigé, on ajoute le titre des vidéos écartées « fiche déjà dans Notion » (pris dans a_analyser.json du passage).
// Contrôle de compatibilité : les clés lues par Home Assistant doivent rester identiques à l'etat.json réel de chaque passage.
// Usage : node rejouer_semaine.js <dossier qui contient les passage-*> <dossier de sortie>
const fs = require("fs"), path = require("path");
const { cumuler } = require("../semaine.js");
const [dir, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const lire = f => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null;
const CLES_HA = ["le", "a_valider", "a_prevalider", "nouvelles_fiches", "erreurs"];
let precedent = null, ecarts = 0;
for (const p of fs.readdirSync(dir).filter(d => d.startsWith("passage-")).sort()) {
  const reel = lire(path.join(dir, p, "etat.json")), sortie = lire(path.join(dir, p, "analyses.json")), tri = lire(path.join(dir, p, "a_analyser.json")) || {};
  if (!reel || !sortie) { console.log(p, ": etat.json ou analyses.json absent, passage sauté"); continue; }
  for (const e of sortie.ecartees || []) if (!e.titre) e.titre = ((tri.videos || []).find(v => v.id === e.id) || {}).titre || "";
  const e = { ...reel };
  e.erreurs = (sortie.erreurs || []).length; // même calcul que la fin d'analyse.js
  Object.assign(e, cumuler(precedent, sortie, { nouvelleSemaine: tri.mode === "passage de la semaine", le: e.le }));
  for (const k of CLES_HA) if (JSON.stringify(e[k]) !== JSON.stringify(reel[k]) || typeof e[k] !== typeof reel[k]) { ecarts++; console.log(`ÉCART ${p} ${k} : réel ${reel[k]} / rejoué ${e[k]}`); }
  console.log(`${p} | mode ${tri.mode || "?"} | fiches ${sortie.analysees.length}, écartées ${sortie.ecartees.length}, erreurs ${sortie.erreurs.length}` +
    ` → semaine depuis ${e.semaine.depuis} : ${e.semaine.passages} passages, ${e.semaine.nb_fiches} fiches, ${e.semaine.nb_ecartees} écartées, ${e.semaine.nb_erreurs} erreurs` +
    (e.semaine_precedente ? ` | semaine précédente : ${e.semaine_precedente.nb_fiches} fiches, ${e.semaine_precedente.nb_erreurs} erreurs` : ""));
  fs.writeFileSync(path.join(out, `etat_${p}.json`), JSON.stringify(e, null, 1));
  precedent = e;
}
fs.writeFileSync(path.join(out, "etat.json"), JSON.stringify(precedent, null, 1));
console.log(`\nClés lues par Home Assistant (${CLES_HA.join(", ")}) : ${ecarts} écart(s) avec les etat.json réels.`);
