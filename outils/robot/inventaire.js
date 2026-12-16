// Robot vidéos pêche — lecture des chaînes par l'API YouTube Data v3 (officielle, gratuite : 10 000 unités par jour).
// Étape 1 de l'audit du 16 déc. 2026. Coût : channels.list, playlistItems.list et videos.list = 1 unité par appel (50 éléments au plus).
// La clé passe dans un en-tête, jamais dans l'adresse : les journaux sont publiés dans le dépôt public.
const API = "https://www.googleapis.com/youtube/v3/";
const PAGES_MAX = 60; // garde-fou : 3 000 vidéos par chaîne

async function api(chemin, params, cle, journal) {
  const u = API + chemin + "?" + new URLSearchParams(params);
  let derniere = "";
  for (let essai = 1; essai <= 3; essai++) {
    let definitif = false;
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(30000), headers: { "X-Goog-Api-Key": cle } });
      const j = await r.json().catch(() => ({}));
      journal.push({ api: chemin, essai, code: r.status, nb: j.items?.length, message: r.ok ? undefined : (j.error?.message || "").slice(0, 160) });
      if (r.ok) return j;
      derniere = `${chemin} ${r.status} ${(j.error?.message || "").slice(0, 120)}`;
      definitif = r.status < 500 && r.status !== 429; // 400/403/404 : clé, quota ou liste introuvable, inutile d'insister
    } catch (e) { derniere = `${chemin} ${e.message}`; journal.push({ api: chemin, essai, erreur: e.message }); }
    if (definitif) break;
    if (essai < 3) await new Promise(r => setTimeout(r, 2000 * essai));
  }
  throw new Error(derniere);
}
const paquets = l => Array.from({ length: Math.ceil(l.length / 50) }, (_, i) => l.slice(i * 50, i * 50 + 50));

// Identifiant de la liste « toutes les vidéos mises en ligne » de chaque chaîne.
async function uploads(ids, cle, journal) {
  const o = {};
  for (const p of paquets(ids)) for (const c of (await api("channels", { part: "contentDetails", id: p.join(","), maxResults: 50 }, cle, journal)).items || [])
    o[c.id] = c.contentDetails?.relatedPlaylists?.uploads;
  return o;
}

// Vidéos d'une chaîne depuis une date. La liste va de la plus récente à la plus ancienne, mais l'ordre n'est pas garanti par la doc :
// on s'arrête seulement quand une page ENTIÈRE est plus ancienne que la date.
async function lireChaine(liste, depuis, cle, journal) {
  const videos = new Map(); let jeton = "", pages = 0;
  do {
    const j = await api("playlistItems", { part: "snippet,contentDetails", playlistId: liste, maxResults: 50, ...(jeton ? { pageToken: jeton } : {}) }, cle, journal);
    pages++;
    let recentes = 0, datees = 0;
    for (const i of j.items || []) {
      const id = i.contentDetails?.videoId, date = (i.contentDetails?.videoPublishedAt || "").slice(0, 10);
      if (!id || !date) continue; // vidéo privée ou supprimée
      datees++;
      if (date < depuis) continue;
      recentes++;
      videos.set(id, { id, lien: `https://www.youtube.com/watch?v=${id}`, titre: i.snippet?.title || "", date, desc: i.snippet?.description || "" });
    }
    jeton = j.nextPageToken || "";
    if (datees && !recentes) jeton = "";
  } while (jeton && pages < PAGES_MAX);
  return { videos: [...videos.values()], pages, incomplet: !!jeton };
}

// « PT1H2M3S » → secondes
const secondes = d => { const m = (d || "").match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/); return m ? (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0) : null; };
async function durees(ids, cle, journal) {
  const o = {};
  for (const p of paquets(ids)) for (const v of (await api("videos", { part: "contentDetails", id: p.join(","), maxResults: 50 }, cle, journal)).items || []) o[v.id] = secondes(v.contentDetails?.duration);
  return o;
}
async function fichesVideo(ids, cle, journal) {
  const o = {};
  for (const p of paquets(ids)) for (const v of (await api("videos", { part: "snippet,contentDetails", id: p.join(","), maxResults: 50 }, cle, journal)).items || [])
    o[v.id] = { id: v.id, lien: `https://www.youtube.com/watch?v=${v.id}`, titre: v.snippet.title, desc: v.snippet.description || "", date: (v.snippet.publishedAt || "").slice(0, 10),
      chaine: v.snippet.channelTitle, chaine_id: v.snippet.channelId, duree_s: secondes(v.contentDetails?.duration) };
  return o;
}
module.exports = { uploads, lireChaine, durees, fichesVideo, secondes };
