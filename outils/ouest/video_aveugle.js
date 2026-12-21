// Confirmation des postes de l'ouest par vidéo (21 déc. 2026) : Gemini regarde des vidéos publiques depuis leur lien (jamais téléchargées),
// SANS titre ni description (méthode à l'aveugle choisie par Nico), et dit quel poste il reconnaît. Pas de Notion. Clés jamais écrites.
const fs = require("fs"), OUT = process.argv[2], GK = process.env.GEMINI_API_KEY, G = "https://generativelanguage.googleapis.com/v1beta/models";
const VID = [["DXx_Ko7e8R4", 0], ["YveO0bYMuJE", 0], ["5eJK7StQHJE", 0], ["lI5vGYkq-lE", 0], ["G2KmAzJzffU", 0], ["c-Bk9ilEquo", 0], ["OeBiwHF-BhA", 0], ["lRbgQ9K2cDM", 1], ["cYf4MFBaWUA", 1], ["8HY_jjNKZ7E", 1], ["gK2pxQiceoA", 1]];
const sleep = ms => new Promise(r => setTimeout(r, ms)), S = t => ({ type: t });
const SCHEMA = { type: "OBJECT", properties: { filme_depuis: { type: "STRING", enum: ["bord", "bateau", "sous l'eau", "kayak ou paddle", "mélange", "incertain"] }, resume: S("STRING"),
  reperes_vus: { type: "ARRAY", items: { type: "OBJECT", properties: { timecode: S("STRING"), description: S("STRING") } } }, lieux_dits_ou_ecrits: { type: "ARRAY", items: { type: "OBJECT", properties: { timecode: S("STRING"), texte: S("STRING") } } },
  poste: { type: "STRING", enum: ["corniche de Sète", "les Trois Digues (lido de Sète)", "port de Marseillan-Plage", "digue du port du Cap d'Agde", "Grande Conque (Cap d'Agde)", "jetées de l'Hérault (Tamarissière, Grau d'Agde)", "embouchure de l'Orb (Valras)", "Pointe Courte ou canaux de Sète", "autre lieu", "incertain"] },
  confiance: { type: "STRING", enum: ["Élevée", "Moyenne", "Faible"] }, base: { type: "STRING", enum: ["vu à l'image", "dit ou écrit dans la vidéo", "les deux", "rien"] }, pourquoi: S("STRING"), contre: S("STRING"),
  prises: S("STRING"), technique: S("STRING"), saison: S("STRING") }, required: ["filme_depuis", "resume", "reperes_vus", "poste", "confiance", "base", "pourquoi", "contre", "prises"] };
const P = `Regarde cette vidéo tournée sur la côte de l'Hérault ou ailleurs. On ne te donne pas son titre. But : savoir si un pêcheur y pêche à un poste précis.
Règles : français simple ; ne décris que ce qui se voit ou s'entend, avec le timecode ; « incertain » est une bonne réponse ; ne nomme aucune personne ; aucune coordonnée.
Aide pour reconnaître : jetées de l'Hérault = deux longues jetées droites parallèles avec un petit phare ou feu au bout, fleuve entre les deux ; Orb = deux digues d'enrochement courbes, port de Valras sur une rive, plage sauvage sur l'autre ; Trois Digues = trois épis courts sur une longue plage droite, Mont Saint-Clair (colline de Sète) à l'horizon ; Cap d'Agde = roches noires volcaniques, fort de Brescou sur un îlot au large ; corniche de Sète = roches claires au pied d'immeubles et d'une route.
Confiance « Élevée » seulement si un ouvrage ou un repère unique est VU, ou si le lieu précis est dit ou écrit dans la vidéo.`;
(async () => {
  const m = ((await (await fetch(`${G}?pageSize=200&key=${GK}`)).json()).models || []).filter(x => (x.supportedGenerationMethods || []).includes("generateContent")).map(x => x.name.replace("models/", "")).filter(n => /flash/.test(n) && !/image|tts|audio|live|embed|thinking|exp/.test(n));
  const pref = ["gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-3.5-flash"], L = [...pref.filter(x => m.includes(x)), ...m.filter(x => !pref.includes(x))].slice(0, 4); console.log("modèles", L.join(", "));
  const out = [];
  for (const [id, long] of VID) { let fait = null, err = "";
    for (const mod of L) { for (let e = 0; e < 2 && !fait; e++) { try {
      const r = await fetch(`${G}/${mod}:generateContent?key=${GK}`, { method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(300000), body: JSON.stringify({ contents: [{ parts: [{ file_data: { file_uri: "https://www.youtube.com/watch?v=" + id }, ...(long ? { video_metadata: { fps: .2 } } : {}) }, { text: P }] }], generationConfig: { temperature: .1, maxOutputTokens: 8192, responseMimeType: "application/json", responseSchema: SCHEMA, ...(long ? { mediaResolution: "MEDIA_RESOLUTION_LOW" } : {}) } }) });
      const j = await r.json().catch(() => ({})); if (r.ok) { fait = { id, modele: mod, r: JSON.parse((j.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("")) }; break; }
      err = mod + " " + r.status + " " + (j.error?.message || "").slice(0, 100); if (r.status === 429) await sleep(60000); else if (r.status >= 500) await sleep(15000); else break; } catch (x) { err = mod + " " + x.message.slice(0, 100); } } if (fait) break; }
    out.push(fait || { id, err }); console.log(JSON.stringify(out.at(-1))); fs.writeFileSync(OUT + "/videos.json", JSON.stringify(out, null, 1)); await sleep(5000); }
})().catch(e => { console.error("ÉCHEC", e.message); process.exit(1); });
