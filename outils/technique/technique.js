// Mode « technique » — Gemini regarde une vidéo depuis son lien public (jamais téléchargée) et en sort une fiche technique.
// Lancé seulement par un commit sur demande.json dans la branche essai-technique. N'écrit RIEN dans Notion ni dans la branche « robot ».
// Le titre et la description ne sont PAS donnés à Gemini : il ne rapporte que ce qu'il voit et entend ; la description sert ensuite à contrôler le leurre.
// Deux passages indépendants : le second ne voit pas la réponse du premier. Garde-fous : rien le samedi, 12 analyses par jour au plus, pause autour du robot de 21 h 40.
const fs = require("fs");
const OUT = "/tmp/sortie"; fs.mkdirSync(OUT, { recursive: true });
const GK = process.env.GEMINI_API_KEY;
const R = JSON.parse(fs.readFileSync(`${__dirname}/regles.json`, "utf8"));
const { fichesVideo } = require("../robot/inventaire.js");
const journal = [], pause = ms => new Promise(r => setTimeout(r, ms));
const paris = () => { const p = Object.fromEntries(new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", weekday: "short", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date()).map(x => [x.type, x.value])); return { jour: `${p.year}-${p.month}-${p.day}`, samedi: /^sam/i.test(p.weekday), min: +p.hour * 60 + +p.minute }; };

const S = { type: "STRING" }, E = l => ({ type: "STRING", enum: l });
const PREUVE = ["dit à l'oral", "vu à l'image", "écrit à l'écran"];
const CHAMPS = ["mois ou saison", "ciel", "vent", "mer", "couleur de l'eau", "température de l'eau", "moment de la journée", "type de poste", "lieu (commune ou secteur)"];
const SCHEMA = { type: "OBJECT", properties: {
  filme_depuis: E(["bord", "bateau", "kayak ou paddle", "mélange", "incertain"]),
  mer: E(["Méditerranée (dit ou montré)", "Atlantique ou Manche (dit ou montré)", "non dit"]),
  peche: E(["leurre", "appât", "mouche", "mélange", "incertain"]),
  parole: E(["pêcheur qui explique", "quelques commentaires", "musique ou bruit seulement"]),
  type_video: E(["tuto", "sortie commentée", "sortie peu commentée", "présentation de produit", "autre"]),
  interet_commercial: S,
  conditions: { type: "ARRAY", items: { type: "OBJECT", properties: { champ: E(CHAMPS), valeur: S, minute: S, preuve: E(PREUVE) }, required: ["champ", "valeur", "minute", "preuve"] } },
  conseils: { type: "ARRAY", items: { type: "OBJECT", properties: {
    minute: S, sujet: E(["choix du leurre", "coloris", "taille ou poids", "animation", "vitesse", "profondeur", "moment", "poste ou placement", "mer ou vent", "couleur de l'eau", "saison ou température", "matériel ou montage"]),
    dans_quelles_conditions: S, leurre_famille: E(["surface", "stickbait", "popper", "poisson nageur", "jerkbait", "souple", "jig", "teaser", "autre", "non dit"]),
    leurre_modele: S, taille: S, poids: S, coloris: S, animation: S, profondeur: S,
    conseil: S, pourquoi: S, citation: S, preuve: E(PREUVE) },
    required: ["minute", "sujet", "dans_quelles_conditions", "leurre_famille", "leurre_modele", "taille", "poids", "coloris", "animation", "profondeur", "conseil", "pourquoi", "citation", "preuve"] } },
  resultats: { type: "ARRAY", items: { type: "OBJECT", properties: { minute: S, quoi: S, leurre: S, preuve: E(PREUVE) }, required: ["minute", "quoi", "leurre", "preuve"] } },
  bredouille: E(["oui", "non", "non dit"]), resume: S
}, required: ["filme_depuis", "mer", "peche", "parole", "type_video", "interet_commercial", "conditions", "conseils", "resultats", "bredouille", "resume"] };

const CONSIGNE = `Tu écoutes et regardes une vidéo de pêche pour un débutant qui pêche le loup (bar) AU LEURRE, DU BORD, en Méditerranée. Il veut comprendre QUEL leurre et QUELLE animation selon les conditions, et surtout POURQUOI selon le pêcheur de la vidéo.

Règles strictes :
- Rapporte seulement ce qui est DIT, ÉCRIT À L'ÉCRAN ou VU dans cette vidéo. N'ajoute jamais tes connaissances de la pêche, même si elles sont justes.
- Info absente : écris exactement « non dit ». C'est une réponse normale et fréquente. Ne déduis rien (ni la saison d'après les vêtements, ni le modèle d'un leurre d'après sa forme, ni la température d'après le mois).
- Mois ou saison : seulement si c'est dit à l'oral ou écrit à l'écran.
- « conditions » : ce qui est constaté pendant cette vidéo. N'y mets que les champs réellement dits ou visibles, avec la minute.
- « conseils » : un élément par conseil technique distinct, dans l'ordre de la vidéo, 15 au plus, en gardant d'abord ceux qui ont une raison.
- « pourquoi » : la raison donnée PAR LE PÊCHEUR. S'il donne un conseil sans raison, écris « non dit ». N'invente pas de raison à sa place.
- « citation » : ses mots exacts à cette minute, 20 mots au plus, sans les corriger. Si tu n'es pas sûr des mots : « inaudible ». Si c'est seulement vu à l'image : « non dit ».
- « minute » : mm:ss du moment où c'est dit ou montré.
- « interet_commercial » : marque, magasin, guide ou leurre que le vidéaste vend, reçoit ou met en avant ; sinon « aucun vu ».
- « resultats » : chaque prise, touche ou décroché, avec le leurre s'il est dit ou visible. Une sortie sans poisson est un résultat utile : dis-le.
- Ne nomme aucune personne. Lieu : commune ou secteur seulement. Aucune coordonnée.
- Français simple. Durées, tailles et poids tels que dits.`;

// Contrôle ciblé (champ « question » de demande.json) : trancher un doute sans refaire toute la fiche. Compte comme une analyse.
const REPONSE = { type: "OBJECT", properties: { reponses: { type: "ARRAY", items: { type: "OBJECT", properties: { numero: S, reponse: S, minutes: S, citation: S }, required: ["numero", "reponse", "minutes", "citation"] } } }, required: ["reponses"] };
const QUESTION = q => `Regarde et écoute cette vidéo de pêche, puis réponds à chaque question numérotée. Rapporte seulement ce qui est dit, écrit ou vu ; sinon « non dit ». Donne les minutes (mm:ss) et les mots exacts du pêcheur (20 mots au plus) quand il parle. Ne nomme aucune personne.\n${q}`;

// Sites cités dans la description (boutique, marque…) : Gemini a répondu « aucun » pour nQsZs2Duv08 alors que la description renvoie à une boutique.
// Seulement les domaines : le dépôt est public, pas de lien vers un profil personnel.
const sites = d => [...new Set([...(d || "").matchAll(/https?:\/\/(?:www\.)?([a-z0-9.-]+)/gi)].map(m => m[1].toLowerCase()))].filter(x => !/facebook|instagram|tiktok|youtu/.test(x));

// https plutôt que fetch : fetch coupe à 300 s sans réponse (« fetch failed » le 23 déc.), trop court pour une vidéo longue.
const https = require("https");
const g = (chemin, corps, delai) => new Promise((ok, ko) => {
  const b = JSON.stringify(corps), q = https.request(`https://generativelanguage.googleapis.com/v1beta/${chemin}`, { method: "POST", headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(b), "x-goog-api-key": GK } }, r => {
    let t = ""; r.setEncoding("utf8"); r.on("data", d => t += d); r.on("error", ko);
    r.on("end", () => { let j = {}; try { j = JSON.parse(t); } catch (e) {} ok({ code: r.statusCode, ok: r.statusCode === 200, j }); });
  });
  q.setTimeout(delai || 60000, () => q.destroy(new Error("délai dépassé"))); q.on("error", ko); q.end(b);
});
const MODELES = JSON.parse(fs.readFileSync(`${__dirname}/demande.json`, "utf8")).modeles || ["gemini-3.6-flash"]; // pas de modèle de secours : le 23 déc., 3.5-flash-lite a rendu 2 conseils là où 3.6-flash en rend 6 à 8 (jz6sSloNrUk). Un échec se refait un autre jour.
async function analyser(v, passage) {
  // Le son porte l'explication : images espacées pour tenir dans le quota (≤ 15 min : 1 image / 2 s ; au-delà : 1 / 5 s).
  const fps = (v.duree_s || 0) <= 900 ? 0.5 : 0.2;
  const corps = { contents: [{ parts: [{ file_data: { file_uri: v.lien }, video_metadata: { fps } }, { text: v.question ? QUESTION(v.question) : CONSIGNE }] }], generationConfig: { temperature: 0.2, maxOutputTokens: 32000, responseMimeType: "application/json", responseSchema: v.question ? REPONSE : SCHEMA } };
  let derniere = "";
  for (const m of MODELES) for (let essai = 1; essai <= 3; essai++) {
    const p = paris(); if (p.min >= 21 * 60 + 34 && p.min < 21 * 60 + 50) { console.log("pause : robot du soir"); await pause((21 * 60 + 50 - p.min) * 60000); }
    try {
      const x = await g(`models/${m}:generateContent`, corps, 600000), u = x.j.usageMetadata || {};
      journal.push({ le: new Date().toISOString(), video: v.id, passage, modele: m, essai, fps, code: x.code, fin: x.j.candidates?.[0]?.finishReason, jetons: u.totalTokenCount, entree: u.promptTokenCount, sortie: u.candidatesTokenCount, reflexion: u.thoughtsTokenCount, detail: u.promptTokensDetails, message: x.ok ? undefined : (x.j.error?.message || "").slice(0, 200) });
      if (x.ok) return { modele: m, fps, jetons: u.totalTokenCount, r: JSON.parse((x.j.candidates?.[0]?.content?.parts || []).filter(q => !q.thought).map(q => q.text || "").join("")) };
      derniere = `${m} ${x.code} ${(x.j.error?.message || "").slice(0, 160)}`;
      if (x.code === 429) await pause(65000); else if (x.code >= 500) await pause(25000); else break;
    } catch (e) { derniere = `${m} ${e.message}`; journal.push({ video: v.id, passage, modele: m, essai, erreur: e.message }); }
  }
  throw new Error(derniere);
}

// Mode « file » : avance dans file.json, 2 passages par vidéo, jusqu'au plafond du jour. État : suivi.json et fiches/<id>.json (branche essais-technique).
// Après le passage A, une vidéo hors sujet (bateau ou kayak, appâts, mouche, Atlantique) est écartée : pas de passage B, la suivante prend sa place.
function horsSujet(r) {
  if (/bateau|kayak/.test(r.filme_depuis)) return "filmée depuis : " + r.filme_depuis;
  if (/appât|mouche|mélange/.test(r.peche)) return "pêche : " + r.peche;
  if (/Atlantique/.test(r.mer)) return "Atlantique ou Manche";
  return null;
}
async function file(p, compteur, fin) {
  const F = JSON.parse(fs.readFileSync(`${__dirname}/file.json`, "utf8")), lire = f => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null;
  const suivi = lire("/tmp/suivi.json") || {}, o = { le: new Date().toISOString(), analyses: [], erreurs: [] };
  fs.mkdirSync(`${OUT}/fiches`, { recursive: true });
  const reste = () => R.max_analyses_par_jour - (compteur[p.jour] || 0), aFaire = F.videos.filter(v => !/faite|écartée/.test(suivi[v.id]?.etat || ""));
  const garder = () => { fs.writeFileSync(`${OUT}/suivi.json`, JSON.stringify(suivi, null, 1)); fin(o); };
  const infos = aFaire.length ? await fichesVideo(aFaire.slice(0, 50).map(v => v.id), process.env.YOUTUBE_API_KEY, journal) : {};
  let rates = 0;
  for (const d of aFaire) {
    if (reste() <= 0 || rates >= 2 || Object.values(suivi).filter(x => x.etat === "faite").length >= F.cible) break; // 2 vidéos ratées de suite = Gemini saturé ou quota épuisé : on reprend un autre jour
    const v = { ...infos[d.id], ...d };
    if (!v.lien) { suivi[d.id] = { etat: "écartée", raison: "introuvable", le: p.jour }; continue; }
    const fiche = lire(`/tmp/fiches/${v.id}.json`) || { id: v.id, genre: v.genre, chaine: v.chaine, titre: v.titre, publiee: v.date, duree_s: v.duree_s, lien: v.lien, sites_description: sites(v.desc), passages: {} };
    for (const n of ["A", "B"]) {
      if (fiche.passages[n] || reste() <= 0) continue;
      try { fiche.passages[n] = await analyser(v, n); compteur[p.jour] = (compteur[p.jour] || 0) + 1; rates = 0; console.log(v.id, n, fiche.passages[n].jetons, "conseils", fiche.passages[n].r.conseils.length); }
      catch (e) { rates++; o.erreurs.push(`${v.id} ${n} : ${e.message}`); console.log("échec", v.id, n, e.message); break; }
      const hs = horsSujet(fiche.passages[n].r); if (hs && n === "A") { suivi[v.id] = { etat: "écartée", raison: hs, le: p.jour }; break; }
      o.analyses.push({ id: v.id, passage: n, jetons: fiche.passages[n].jetons });
    }
    if (suivi[v.id]?.etat !== "écartée") suivi[v.id] = { etat: fiche.passages.B ? "faite" : fiche.passages.A ? "passage B à faire" : "à refaire", le: p.jour };
    if (Object.keys(fiche.passages).length) fs.writeFileSync(`${OUT}/fiches/${v.id}.json`, JSON.stringify(fiche, null, 1));
    garder();
  }
  garder(); console.log("jour", p.jour, "| analyses", compteur[p.jour] || 0, "| faites", Object.values(suivi).filter(x => x.etat === "faite").length, "| écartées", Object.values(suivi).filter(x => x.etat === "écartée").length, "| erreurs", o.erreurs.length);
}

(async () => {
  const D = JSON.parse(fs.readFileSync(`${__dirname}/demande.json`, "utf8"));
  const p = paris(), compteur = fs.existsSync("/tmp/compteur.json") ? JSON.parse(fs.readFileSync("/tmp/compteur.json", "utf8")) : {};
  const fin = (o) => { fs.writeFileSync(`${OUT}/compteur.json`, JSON.stringify(compteur, null, 1)); fs.writeFileSync(`${OUT}/journal.json`, JSON.stringify(journal, null, 1)); fs.writeFileSync(`${OUT}/analyses.json`, JSON.stringify(o, null, 1)); };
  if (p.samedi) { console.log("samedi : aucune vidéo (réservé au robot des lieux)"); return fin({ refus: "samedi" }); }
  if (D.mode === "file") return await file(p, compteur, fin);
  const infos = await fichesVideo(D.videos.map(v => v.id), process.env.YOUTUBE_API_KEY, journal);
  const o = { le: new Date().toISOString(), analyses: [], erreurs: [] };
  for (const passage of D.passages) for (const d of D.videos) {
    const v = { ...infos[d.id], ...d }; if (!v.lien) { o.erreurs.push(`${d.id} : introuvable`); continue; }
    if ((compteur[p.jour] || 0) >= R.max_analyses_par_jour) { o.erreurs.push(`${d.id} passage ${passage} : plafond de ${R.max_analyses_par_jour} analyses du jour atteint`); continue; }
    compteur[p.jour] = (compteur[p.jour] || 0) + 1;
    try { const a = await analyser(v, passage); o.analyses.push({ id: v.id, passage, genre: v.genre, chaine: v.chaine, titre: v.titre, publiee: v.date, duree_s: v.duree_s, lien: v.lien, sites_description: sites(v.desc), ...a }); console.log(v.id, passage, a.modele, a.jetons, a.r.conseils ? "conseils " + a.r.conseils.length : "réponses " + a.r.reponses.length); }
    catch (e) { o.erreurs.push(`${v.id} passage ${passage} : ${e.message}`); console.log("échec", v.id, passage, e.message); }
    fin(o);
  }
  fin(o); console.log("analyses", o.analyses.length, "| erreurs", o.erreurs.length);
})();
