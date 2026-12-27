// Robot vidéos pêche — tri des vidéos (v3, 23 nov. 2026 au soir).
// Deux façons de le lancer :
//   - passage de la semaine : lit toutes les vidéos des chaînes de chaines.json depuis R.depuis (API YouTube Data, voir inventaire.js) ;
//     si l'API ou la clé manque pour une chaîne : son flux RSS public (15 dernières vidéos), comme avant le 16 déc. 2026 ;
//   - inventaire : MODE=inventaire = même lecture et même tri, mais rien n'est retenu pour de bon (vues.json inchangé, pas de Gemini, pas de Notion) ;
//   - à la demande : variable VIDEO = un lien YouTube (ou plusieurs, séparés par des espaces) choisi par Nico.
// Règles (regles.json) : Méditerranée, de Valras à Fos, cœur Frontignan → Saintes-Maries / Port-Saint-Louis, pêche du bord seulement.
// Écrit dans /tmp/sortie : CANDIDATES.md (lecture sur téléphone), a_analyser.json (vidéos retenues), candidates.json (tout), journal.json.
// Interdits : aucune page YouTube lue, aucune vidéo téléchargée, aucun nom de commentateur.
const fs = require("fs");
const D = __dirname;
const { uploads, lireChaine, durees, fichesVideo } = require("./inventaire.js");
const R = JSON.parse(fs.readFileSync(`${D}/regles.json`, "utf8"));

// Texte comparable : minuscules, sans accents, ponctuation et # → espaces (mot entier ; #camargue compte comme camargue).
const norme = s => " " + (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim() + " ";
const trouve = (t, liste) => liste.filter(m => {
  const prefixe = m.endsWith("*");
  const n = norme(prefixe ? m.slice(0, -1) : m).trim();
  return t.includes(" " + n + (prefixe ? "" : " "));
});

function trier(v) {
  const tt = norme(v.titre), td = norme(v.desc), t = norme(v.titre + " " + v.desc);
  const m = {};
  for (const k of ["coeur", "elargi", "espece", "ouvrage", "poste", "plage_etang", "mer", "hors_zone", "bateau_kayak", "autres_exclusions"]) m[k] = trouve(t, R[k] || []);
  // 16 déc. 2026 : « Grau du Roi », « Grau d'Agde » (communes) et « pointe 25/100 » (fil) ne sont pas des ouvrages : 24 des 63 vidéos « avec ouvrage »
  // du 1er inventaire ne l'étaient que par ces mots, dont une fête votive. On retire ces expressions (R.ouvrage_sauf) ; « digue du Grau du Roi » garde sa digue.
  const tOuvrage = (R.ouvrage_sauf || []).reduce((x, n) => x.replace(new RegExp(` ${n}(?= )`, "g"), " |"), t);
  m.ouvrage = trouve(tOuvrage, R.ouvrage);
  const cap = n => Math.min(n, R.plafond_par_famille);
  let score = 0;
  for (const k of Object.keys(R.poids)) score += cap(m[k].length) * R.poids[k];
  // 13 déc. 2026 : plage ou étang sans aucun ouvrage (digue, jetée, épi, chenal…) → malus (leçon du 3 déc. : presque toujours « Faible / zone »).
  if (m.plage_etang.length && !m.ouvrage.length) score -= R.malus_plage_etang_sans_ouvrage || 0;
  // Un mot interdit dans le TITRE écarte la vidéo. Dans la description seule (souvent un texte répété sous toutes les vidéos
  // d'une chaîne : sponsor, matériel, prochaines sorties), il ne crée qu'un doute, vérifié ensuite sur l'image.
  const auTitre = k => trouve(tt, R[k]);
  const duBord = trouve(tt, ["du bord", "bord de mer", "depuis le bord", "entre les bateaux"]).length > 0;
  const doutes = [];
  let ecartee = null;
  if (/#shorts?\b/i.test(v.titre + " " + v.desc)) ecartee = "format court (#shorts)";
  else if (auTitre("bateau_kayak").length && !duBord) ecartee = "bateau ou kayak : " + auTitre("bateau_kayak").join(", ");
  else if (auTitre("autres_exclusions").length) ecartee = "exclu : " + auTitre("autres_exclusions").join(", ");
  else if (auTitre("hors_zone").length && !trouve(tt, R.coeur).length && !trouve(tt, R.elargi).length) ecartee = "hors zone : " + auTitre("hors_zone").join(", ");
  else if (!m.coeur.length && !m.elargi.length && !m.espece.length) ecartee = "ni lieu ni espèce dans le texte";
  if (!ecartee) {
    if (m.bateau_kayak.length && !duBord) doutes.push("bateau/kayak cité dans la description : " + m.bateau_kayak.join(", "));
    // Nom de la chaîne (27 déc. 2026, accord de Nico) : « Carna Sup-Fishing » filme souvent en paddle sans le dire dans le titre
    // (26 déc. : « Lagon salin (Thau) » retenue puis écartée par Gemini, « filmé depuis kayak ou paddle »). Doute (−2), pas exclusion.
    const chaineBateau = trouve(norme(v.chaine), R.bateau_kayak);
    if (chaineBateau.length && !duBord) doutes.push("chaîne de bateau/kayak/paddle : " + chaineBateau.join(", "));
    if (m.autres_exclusions.length) doutes.push("cité dans la description : " + m.autres_exclusions.join(", "));
    if (m.hors_zone.length) doutes.push("lieu hors zone cité dans la description : " + m.hors_zone.join(", "));
    score -= 2 * doutes.length;
  }
  const secteur = m.coeur.length ? "cœur" : m.elargi.length ? "élargi" : "lieu non écrit";
  // Passage du texte où chaque ouvrage est cité : permet de repérer un faux ouvrage sans ouvrir la vidéo.
  const ou = m.ouvrage.map(o => { const n = norme(o).trim(), i = tOuvrage.indexOf(" " + n); return tOuvrage.slice(Math.max(0, i - 40), i + n.length + 40).trim(); });
  return { ...v, score: ecartee ? 0 : score, secteur, ecartee, doutes, mots: m, ...(ou.length ? { ouvrage_vu: ou } : {}) };
}

const idDe = s => (s.match(/(?:v=|youtu\.be\/|shorts\/|live\/)([\w-]{11})/) || s.match(/^([\w-]{11})$/) || [])[1];

async function main() {
  const OUT = "/tmp/sortie"; fs.mkdirSync(OUT, { recursive: true });
  const chaines = JSON.parse(fs.readFileSync(`${D}/chaines.json`, "utf8"));
  const UA = "Carte-peche-robot/0.3 (usage perso ; github.com/nicolasbonini1-commits/Carte-peche)";
  const journal = [];
  const dec = s => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
  async function get(url) {
    for (let essai = 1; essai <= 3; essai++) {
      try {
        const r = await fetch(url, { signal: AbortSignal.timeout(30000), headers: { "User-Agent": UA } });
        const t = await r.text();
        journal.push({ url: url.replace(/key=[^&]+/, "key=***"), essai, code: r.status, octets: t.length });
        if (r.ok) return t;
        if (r.status === 404) return null;
      } catch (e) { journal.push({ url: url.replace(/key=[^&]+/, "key=***"), essai, erreur: e.message }); }
      await new Promise(r => setTimeout(r, 3000 * essai));
    }
    return null;
  }
  // Vidéos déjà proposées les semaines précédentes (fichier gardé dans la branche de sortie) : jamais reproposées.
  const vues = fs.existsSync("/tmp/vues.json") ? JSON.parse(fs.readFileSync("/tmp/vues.json", "utf8")) : {};
  const demandees = (process.env.VIDEO || "").split(/\s+/).map(idDe).filter(Boolean);
  // Vidéos dont l'analyse Gemini a échoué un soir précédent (écrit par analyse.js) : retentées à chaque passage (3 déc. 2026).
  const retenter = (fs.existsSync("/tmp/a_retenter.json") ? JSON.parse(fs.readFileSync("/tmp/a_retenter.json", "utf8")) : []).map(v => ({ ...v, retente: true }));
  if (!demandees.length && process.env.MODE === "file") { // file d'attente Notion + vidéos à retenter (traitées par analyse.js) : pas de tri RSS
    fs.writeFileSync(`${OUT}/a_analyser.json`, JSON.stringify({ mode: "file", le: new Date().toISOString(), videos: retenter }, null, 1));
    fs.writeFileSync(`${OUT}/vues.json`, JSON.stringify(vues, null, 1));
    fs.writeFileSync(`${OUT}/CANDIDATES.md`, "# Robot pêche — file d'attente Notion + vidéos à retenter (pas de tri de la semaine)\n\n" +
      (retenter.length ? retenter.map(v => `- ${v.chaine} — [${v.titre}](${v.lien}) : essai n° ${(v.essais || 0) + 1}, en échec depuis le ${v.premier_echec}`).join("\n") : "Aucune vidéo à retenter.") + "\n");
    return console.log("mode file : tri sauté | à retenter", retenter.length);
  }
  const inventaire = !demandees.length && process.env.MODE === "inventaire";
  const mode = demandees.length ? "à la demande" : inventaire ? "inventaire (essai, rien n'est analysé)" : "passage de la semaine";
  const cle = process.env.YOUTUBE_API_KEY, bilan = [], temoins = [];
  let videos = [];

  if (demandees.length) {
    // À la demande : titre et chaîne par l'oEmbed officiel ; description par l'API YouTube Data si la clé existe.
    for (const id of demandees) {
      const lien = `https://www.youtube.com/watch?v=${id}`;
      let v = { id, lien, titre: "", desc: "", date: "", chaine: "", demandee: true };
      const o = await get(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(lien)}`);
      if (o) { const j = JSON.parse(o); v.titre = j.title || ""; v.chaine = j.author_name || ""; }
      if (process.env.YOUTUBE_API_KEY) {
        const a = await get(`https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${id}&key=${process.env.YOUTUBE_API_KEY}`);
        const s = a && JSON.parse(a).items?.[0]?.snippet;
        if (s) Object.assign(v, { titre: s.title, desc: s.description || "", date: (s.publishedAt || "").slice(0, 10), chaine: s.channelTitle });
      }
      videos.push(trier(v));
    }
  } else {
    // Inventaire par l'API (étape 1 de l'audit du 16 déc. 2026) : le RSS ne montre que les 15 dernières vidéos d'une chaîne.
    let listes = {};
    if (cle) try { listes = await uploads(chaines.map(c => c.id), cle, journal); } catch (e) { journal.push({ api: "channels", erreur: e.message }); }
    for (const c of chaines) {
      if (listes[c.id]) try {
        const l = await lireChaine(listes[c.id], R.depuis, cle, journal);
        for (const v of l.videos) videos.push(trier({ ...v, chaine: c.nom }));
        bilan.push({ chaine: c.nom, source: "API", lues: l.videos.length, pages: l.pages, incomplet: l.incomplet || undefined });
        continue;
      } catch (e) { journal.push({ api: "playlistItems", chaine: c.nom, erreur: e.message }); }
      bilan.push({ chaine: c.nom, source: "RSS (15 dernières)" });
      const x = await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${c.id}`);
      if (!x) { journal.push({ chaine: c.nom, erreur: "flux illisible" }); continue; }
      for (const e of x.split("<entry>").slice(1)) {
        const g = re => (e.match(re) || [])[1] || "";
        const id = g(/<yt:videoId>(.*?)<\/yt:videoId>/);
        videos.push(trier({ id, lien: `https://www.youtube.com/watch?v=${id}`, titre: dec(g(/<title>(.*?)<\/title>/)),
          date: g(/<published>(.*?)<\/published>/).slice(0, 10), desc: dec(g(/<media:description>([\s\S]*?)<\/media:description>/)), chaine: c.nom }));
      }
      await new Promise(r => setTimeout(r, 1500));
    }
    // Durées (1 unité par 50 vidéos), seulement pour les vidéos qui peuvent être retenues : utile pour le quota Gemini et l'étape 2.
    if (cle) try {
      const dur = await durees(videos.filter(v => !v.ecartee && v.score >= R.seuil).map(v => v.id), cle, journal);
      for (const v of videos) if (dur[v.id] != null) {
        v.duree_s = dur[v.id];
        if (v.duree_s < (R.duree_min_s || 0)) { v.ecartee = `trop courte (${v.duree_s} s)`; v.score = 0; }
      }
    } catch (e) { journal.push({ api: "videos", erreur: e.message }); }
    // Mesure sur les vidéos au lieu connu (temoins.json) : lues par l'inventaire ou non, et leur note au tri.
    if (inventaire && cle) try {
      const T = JSON.parse(fs.readFileSync(`${D}/temoins.json`, "utf8"));
      const f = await fichesVideo(T.map(t => t.id), cle, journal);
      for (const t of T) {
        const v = f[t.id] && trier(f[t.id]);
        temoins.push({ ...t, trouvee: videos.some(x => x.id === t.id), ...(v ? { chaine: v.chaine, chaine_id: v.chaine_id, titre: v.titre, date: v.date, duree_s: v.duree_s, score: v.score, secteur: v.secteur, ecartee: v.ecartee, ouvrage: v.mots.ouvrage } : { erreur: "vidéo introuvable" }) });
      }
    } catch (e) { journal.push({ temoins: true, erreur: e.message }); }
  }

  // Ordre (13 déc. 2026, accord de Nico, option B) : cœur avec ouvrage > élargi avec ouvrage > cœur sans ouvrage > élargi sans ouvrage > lieu non écrit.
  // Avant : le cœur passait toujours en premier, donc une plage de Camargue battait les canaux de Sète (4 fiches sur 4 en « Faible » les 5 et 12 déc.).
  const rang = v => v.secteur === "lieu non écrit" ? 4 : (v.secteur === "cœur" ? 0 : 1) + (v.mots && v.mots.ouvrage.length ? 0 : 2);
  videos.sort((a, b) => (!!a.ecartee - !!b.ecartee) || rang(a) - rang(b) || b.score - a.score || b.date.localeCompare(a.date));
  // Retenues : à la demande, toujours (c'est Nico qui choisit, on signale seulement un doute) ; sinon les meilleures nouvelles au-dessus du seuil.
  // Les vidéos au lieu déjà connu (temoins.json) ont leur fiche dans Notion : retenues, elles prendraient une place pour rien.
  const connues = new Set(JSON.parse(fs.readFileSync(`${D}/temoins.json`, "utf8")).map(t => t.id));
  const retenues = demandees.length ? videos
    : (() => { const parChaine = {}; // au plus max_par_chaine vidéos d'une même chaîne par passage, pour varier les sources
        return videos.filter(v => !v.ecartee && v.score >= R.seuil && !vues[v.id] && !connues.has(v.id) && (parChaine[v.chaine] = (parChaine[v.chaine] || 0) + 1) <= R.max_par_chaine)
          .slice(0, R.max_par_passage); })();
  // Les vidéos à retenter passent en plus des nouvelles (elles sont déjà dans vues.json, donc jamais choisies deux fois).
  if (!demandees.length && !inventaire) for (const v of retenter) if (!retenues.some(x => x.id === v.id)) retenues.push(v);
  if (!inventaire && process.env.MODE !== "blanc") for (const v of retenues) vues[v.id] = new Date().toISOString().slice(0, 10);

  const quand = new Date().toLocaleString("fr-FR", { timeZone: "Europe/Paris" });
  fs.writeFileSync(`${OUT}/a_analyser.json`, JSON.stringify({ mode, le: new Date().toISOString(), videos: retenues.map(({ mots, ...v }) => v) }, null, 1));
  // Une ligne par vidéo, descriptions coupées : avec l'inventaire, la liste entière passe de 200 à plusieurs milliers de vidéos.
  const court = v => JSON.stringify(v.ecartee ? { id: v.id, titre: v.titre, date: v.date, chaine: v.chaine, ecartee: v.ecartee } : { ...v, desc: demandees.length ? v.desc : (v.desc || "").slice(0, 200) });
  fs.writeFileSync(`${OUT}/candidates.json`, `{"mode":${JSON.stringify(mode)},"le":"${new Date().toISOString()}","bilan":${JSON.stringify(bilan)},"temoins":${JSON.stringify(temoins)},"videos":[\n${videos.map(court).join(",\n")}\n]}\n`);
  fs.writeFileSync(`${OUT}/vues.json`, JSON.stringify(vues, null, 1));
  fs.writeFileSync(`${OUT}/journal.json`, JSON.stringify(journal, null, 1));
  const ligne = v => `| ${v.score} | ${v.secteur} | ${v.date} | ${v.chaine} | [${(v.titre || "(sans titre)").replace(/\|/g, "/")}](${v.lien}) | ${v.mots ? [...v.mots.coeur, ...v.mots.elargi].join(", ") : "(à retenter)"} | ${(v.doutes || []).join(" ; ")} |`;
  const L = [`# Robot pêche — ${mode} — ${quand}`, "",
    `Vidéos lues : ${videos.length}. Retenues pour l'analyse : ${retenues.length}${demandees.length ? "" : ` (au plus ${R.max_par_passage}, score ≥ ${R.seuil}, jamais proposées avant)`}.`, "",
    "## Retenues", "", "| score | secteur | date | chaîne | titre | lieux lus | doutes |", "| --- | --- | --- | --- | --- | --- | --- |", ...retenues.map(ligne), "",
    "## Gardées mais pas retenues cette fois", "", "| score | secteur | date | chaîne | titre | lieux lus | doutes |", "| --- | --- | --- | --- | --- | --- | --- |",
    ...videos.filter(v => !v.ecartee && !retenues.includes(v)).slice(0, 25).map(ligne), ""];
  if (bilan.length) L.push("## Chaînes lues", "", "| chaîne | source | vidéos lues | gardées (score ≥ " + R.seuil + ") | dont ouvrage cité |", "| --- | --- | --- | --- | --- |",
    ...bilan.map(b => { const l = videos.filter(v => v.chaine === b.chaine), g = l.filter(v => !v.ecartee && v.score >= R.seuil);
      return `| ${b.chaine}${b.incomplet ? " (incomplet)" : ""} | ${b.source} | ${l.length} | ${g.length} | ${g.filter(v => v.mots.ouvrage.length).length} |`; }), "");
  if (temoins.length) L.push("## Vidéos au lieu connu (mesure)", "", ...temoins.map(t => `- ${t.lieu} — ${t.chaine || "?"} : ${t.trouvee ? "lue" : "PAS lue"} par l'inventaire ; au tri : ${t.erreur || t.ecartee || `score ${t.score}, ${t.secteur}, ouvrage cité : ${t.ouvrage.join(", ") || "aucun"}`}`), "");
  const ecartees = videos.filter(v => v.ecartee);
  L.push("## Écartées (raison)", "", ...ecartees.slice(0, 60).map(v => `- ${v.chaine} — ${(v.titre || "(sans titre)").slice(0, 70)} → ${v.ecartee}`));
  if (ecartees.length > 60) L.push(`- … et ${ecartees.length - 60} autres (liste complète : candidates.json)`);
  if (demandees.length) L.splice(4, 0, "À la demande : la vidéo est analysée même si le texte signale un doute (voir « secteur » et « Écartées »).", "");
  fs.writeFileSync(`${OUT}/CANDIDATES.md`, L.join("\n") + "\n");
  console.log(mode, "| lues", videos.length, "| retenues", retenues.length, "| écartées", videos.filter(v => v.ecartee).length);
}

if (require.main === module) main();
module.exports = { trier, norme, trouve, idDe };
