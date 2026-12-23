// Mode « technique » — liste des vidéos candidates (aucun appel à Gemini).
// Sources : chaînes du robot (lecture seule de outils/robot/chaines.json et inventaire.js) + recherche YouTube (search.list, 100 unités par requête).
// Aucune page YouTube lue, aucune vidéo téléchargée. Écrit /tmp/sortie/candidates.json et CANDIDATES.md.
const fs = require("fs");
const { uploads, lireChaine, fichesVideo } = require("../robot/inventaire.js");
const R = JSON.parse(fs.readFileSync(`${__dirname}/regles.json`, "utf8"));
const norme = s => " " + (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim() + " ";
const trouve = (t, l) => l.filter(m => t.includes(" " + norme(m).trim() + (m.endsWith("*") ? "" : " ")));

function trier(v) {
  const tt = norme(v.titre), t = norme(v.titre + " " + v.desc);
  const m = { loup: trouve(t, R.loup), leurre: trouve(t, R.leurre), medit: trouve(norme(v.titre + " " + v.desc + " " + v.chaine), R.medit), tuto: trouve(tt, R.tuto) };
  let ecartee = null;
  const ex = trouve(tt, R.exclus_titre), exd = trouve(t, R.exclus_desc);
  if (ex.length) ecartee = "titre : " + ex.join(", ");
  else if (!m.loup.length) ecartee = "ni loup ni bar dans le texte";
  else if (!m.leurre.length) ecartee = "pas de leurre dans le texte";
  else if (exd.length && !trouve(tt, R.medit).length) ecartee = "description : " + exd.join(", ");
  else if (!m.medit.length && !v.chaine_robot && !trouve(tt, ["loup", "loups"]).length) ecartee = "Méditerranée non citée"; // « loup » dans le titre = nom méditerranéen du bar : gardée, mer à confirmer par l'analyse
  else if (v.duree_s != null && v.duree_s < R.duree_min_s) ecartee = `trop courte (${v.duree_s} s)`;
  else if (v.duree_s > R.duree_max_s) ecartee = `trop longue (${Math.round(v.duree_s / 60)} min)`;
  const genre = m.tuto.length ? "tuto" : "sortie";
  const note = (genre === "tuto" ? 10 : 0) + Math.min(m.leurre.length, 3) + Math.min(m.medit.length, 3) + (trouve(tt, R.loup).length ? 2 : 0) + (trouve(tt, R.leurre).length ? 2 : 0);
  return { ...v, genre, note: ecartee ? 0 : note, ecartee, mots: m };
}

async function main() {
  const cle = process.env.YOUTUBE_API_KEY, OUT = "/tmp/sortie", journal = []; fs.mkdirSync(OUT, { recursive: true });
  const parId = new Map();
  const chaines = JSON.parse(fs.readFileSync(`${__dirname}/../robot/chaines.json`, "utf8")).concat(R.chaines_plus || []);
  const listes = await uploads(chaines.map(c => c.id), cle, journal);
  for (const c of chaines) if (listes[c.id]) try {
    for (const v of (await lireChaine(listes[c.id], R.depuis, cle, journal)).videos) parId.set(v.id, { ...v, chaine: c.nom, chaine_robot: true, via: "chaîne" });
  } catch (e) { journal.push({ chaine: c.nom, erreur: e.message }); }
  let unites = 0;
  for (const q of R.requetes) {
    const p = new URLSearchParams({ part: "snippet", type: "video", maxResults: "50", relevanceLanguage: "fr", regionCode: "FR", publishedAfter: R.depuis + "T00:00:00Z", q });
    try {
      const r = await fetch("https://www.googleapis.com/youtube/v3/search?" + p, { signal: AbortSignal.timeout(30000), headers: { "X-Goog-Api-Key": cle } });
      const j = await r.json(); unites += 100;
      journal.push({ api: "search", q, code: r.status, nb: j.items?.length, message: r.ok ? undefined : (j.error?.message || "").slice(0, 160) });
      for (const i of j.items || []) if (i.id?.videoId && !parId.has(i.id.videoId)) parId.set(i.id.videoId, { id: i.id.videoId, titre: "", desc: "", via: "recherche" });
    } catch (e) { journal.push({ api: "search", q, erreur: e.message }); }
  }
  // Titre complet, description et durée : seulement pour les vidéos pas déjà écartées par le titre (1 unité par 50).
  const utiles = [...parId.values()].filter(v => v.via === "recherche" || !trier(v).ecartee).map(v => v.id);
  const f = await fichesVideo(utiles, cle, journal);
  for (const id of utiles) if (f[id]) parId.set(id, { ...parId.get(id), ...f[id] });
  const videos = [...parId.values()].map(trier).sort((a, b) => b.note - a.note || (b.date || "").localeCompare(a.date || ""));
  const gardees = videos.filter(v => !v.ecartee);
  fs.writeFileSync(`${OUT}/candidates.json`, JSON.stringify({ le: new Date().toISOString(), videos: videos.filter(v => !v.ecartee || v.via === "recherche").map(v => ({ ...v, desc: (v.desc || "").replace(/https?:\/\/\S+/g, "").slice(0, v.ecartee ? 0 : 600) })) }, null, 1));
  fs.writeFileSync(`${OUT}/journal.json`, JSON.stringify(journal, null, 1));
  fs.writeFileSync(`${OUT}/CANDIDATES.md`, [`# Mode technique — candidates`, "", `Lues : ${videos.length} ; gardées : ${gardees.length} (${gardees.filter(v => v.genre === "tuto").length} tutos). Recherche : ${unites} unités.`, "", "| note | genre | via | min | date | chaîne | titre |", "|---|---|---|---|---|---|---|",
    ...gardees.map(v => `| ${v.note} | ${v.genre} | ${v.via} | ${Math.round((v.duree_s || 0) / 60)} | ${v.date} | ${v.chaine} | [${v.titre.replace(/\|/g, "/")}](${v.lien}) |`)].join("\n") + "\n");
  console.log("lues", videos.length, "| gardées", gardees.length, "| unités de recherche", unites);
}
if (require.main === module) main();
module.exports = { trier, norme, trouve };
