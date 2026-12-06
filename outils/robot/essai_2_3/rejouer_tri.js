// Essai hors ligne de l'étape 3 (6 déc. 2026) : rejoue le tri d'un passage déjà fait, avec l'ancienne et la nouvelle règle.
// Aucun appel réseau : lit seulement des fichiers déjà enregistrés dans la branche robot.
// Usage : node rejouer_tri.js <dossier ancien robot.js+regles.json> <dossier nouveau> <candidates.json> <vues.json d'avant le passage>
const fs = require("fs"), path = require("path");
const [ancienDir, nouveauDir, candFich, vuesFich] = process.argv.slice(2);
const cand = JSON.parse(fs.readFileSync(candFich, "utf8"));
const vues = JSON.parse(fs.readFileSync(vuesFich, "utf8"));
const brut = cand.videos.map(({ id, lien, titre, desc, date, chaine }) => ({ id, lien, titre, desc, date, chaine }));

function passer(dir, nom) {
  const M = require(path.resolve(dir, "robot.js"));
  const R = JSON.parse(fs.readFileSync(path.resolve(dir, "regles.json"), "utf8"));
  const videos = brut.map(v => M.trier({ ...v }));
  let retenues;
  if (M.choisir) { M.classer(videos); retenues = M.choisir(videos, vues); }
  else { // ancien robot.js : mêmes lignes que sa fonction main (copiées telles quelles)
    const rang = { "cœur": 0, "élargi": 1, "lieu non écrit": 2 };
    videos.sort((a, b) => (!!a.ecartee - !!b.ecartee) || rang[a.secteur] - rang[b.secteur] || b.score - a.score || b.date.localeCompare(a.date));
    const parChaine = {};
    retenues = videos.filter(v => !v.ecartee && v.score >= R.seuil && !vues[v.id] && (parChaine[v.chaine] = (parChaine[v.chaine] || 0) + 1) <= R.max_par_chaine).slice(0, R.max_par_passage);
  }
  const gardees = videos.filter(v => !v.ecartee && v.score >= R.seuil);
  console.log(`\n=== ${nom} : ${videos.length} vidéos lues, ${videos.filter(v => v.ecartee).length} écartées, ${gardees.length} au-dessus du seuil ${R.seuil}, ${retenues.length} retenues`);
  for (const v of retenues) console.log(`RETENUE  ${v.id} | score ${v.score} | ${v.secteur} | ${v.chaine} | ${v.titre.slice(0, 80)} | ouvrage : ${v.ouvrage ?? "(pas calculé)"}${v.doutes.length ? " | doutes : " + v.doutes.join(" ; ") : ""}`);
  return { videos, retenues };
}
const a = passer(ancienDir, "ANCIENNE règle (main)"), n = passer(nouveauDir, "NOUVELLE règle (essai-etapes-2-3)");
console.log("\n=== Scores qui changent (vidéos non écartées, cœur et élargi), ancienne → nouvelle :");
const sa = new Map(a.videos.map(v => [v.id, v]));
const lignes = n.videos.filter(v => !v.ecartee && v.secteur !== "lieu non écrit" && sa.get(v.id).score !== v.score)
  .map(v => `${String(sa.get(v.id).score).padStart(2)} → ${String(v.score).padStart(2)} | ${v.secteur} | ${vues[v.id] ? "déjà vue " : "         "}| ${v.chaine} | ${v.titre.slice(0, 70)} | ouvrage : ${v.ouvrage || "—"}`);
lignes.forEach(l => console.log(l));
console.log(`(${lignes.length} vidéos)`);
console.log("\n=== 10 premières nouvelles candidates (pas déjà vues), NOUVELLE règle :");
n.videos.filter(v => !v.ecartee && !vues[v.id]).slice(0, 10).forEach(v => console.log(`${String(v.score).padStart(2)} | ${v.secteur} | ${v.chaine} | ${v.titre.slice(0, 70)} | ouvrage : ${v.ouvrage || "—"}`));
