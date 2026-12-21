// Recherche YouTube des postes de l'ouest (demande de Nico, 21 déc. 2026) : API officielle seulement, aucune page YouTube lue, aucune vidéo téléchargée.
// La clé vient du secret du dépôt et n'est jamais écrite. Coût : 100 unités par recherche (10 000 par jour).
const fs = require("fs"), OUT = process.argv[2], K = process.env.YOUTUBE_API_KEY, A = "https://www.googleapis.com/youtube/v3/";
const Q = { 21: ["pêche corniche Sète loup du bord", "pêche Sète digue leurre bar rockfishing"], 22: ["pêche plage Sète surfcasting lido trois digues", "surfcasting Sète Castellas dorade"], 23: ["pêche Marseillan plage loup dorade jetée", "pêche grau Pisse Saumes Marseillan"],
  24: ["pêche digue Cap d'Agde dorade loup", "pêche du bord Cap d'Agde leurre loup"], 25: ["pêche Grande Conque Cap d'Agde rochers", "pêche La Roquille Cap d'Agde"], 26: ["pêche Tamarissière Agde", "pêche Grau d'Agde jetée loup dorade", "embouchure Hérault pêche loup leurre"],
  27: ["pêche Valras plage embouchure Orb loup", "pêche Sérignan plage surfcasting loup"], 28: ["pêche Pointe Courte Sète daurade", "pêche étang de Thau du bord loup leurre"] };
const g = async (p, o) => { const r = await fetch(A + p + "?" + new URLSearchParams({ ...o, key: K }), { signal: AbortSignal.timeout(30000) }); const j = await r.json(); if (!r.ok) throw new Error(r.status + " " + (j.error && j.error.errors && j.error.errors[0].reason)); return j; };
(async () => {
  if (!K) throw new Error("clé absente"); const V = {}, err = [];
  for (const [id, qs] of Object.entries(Q)) for (const q of qs) try { const j = await g("search", { part: "snippet", type: "video", q, maxResults: 25, relevanceLanguage: "fr", regionCode: "FR" });
    for (const i of j.items) { const v = V[i.id.videoId] = V[i.id.videoId] || { id: i.id.videoId, pour: [] }; if (!v.pour.includes(+id)) v.pour.push(+id); } } catch (e) { err.push(q + " : " + e.message); }
  const ids = Object.keys(V);
  for (let k = 0; k < ids.length; k += 50) { const j = await g("videos", { part: "snippet,statistics,contentDetails,recordingDetails", id: ids.slice(k, k + 50).join(",") });
    for (const i of j.items) Object.assign(V[i.id], { titre: i.snippet.title, chaine: i.snippet.channelTitle, date: i.snippet.publishedAt.slice(0, 10), desc: i.snippet.description.slice(0, 1500), tags: (i.snippet.tags || []).slice(0, 25), duree: i.contentDetails.duration, vues: +i.statistics.viewCount || 0, lieu: i.recordingDetails && i.recordingDetails.locationDescription || null }); }
  fs.writeFileSync(OUT + "/youtube.json", JSON.stringify(Object.values(V), null, 1)); console.log(ids.length, "vidéos,", err.length, "recherches en échec", err.join(" | "));
})().catch(e => { console.error("ÉCHEC", e.message); process.exit(1); });
