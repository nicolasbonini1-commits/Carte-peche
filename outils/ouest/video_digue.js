// Contrôle ciblé (21 déc. 2026) : sur quelle digue du Cap d'Agde est tournée lRbgQ9K2cDM ? Questions neutres, sans donner la réponse attendue. Clé jamais écrite.
const fs = require("fs"), OUT = process.argv[2], K = process.env.GEMINI_API_KEY, G = "https://generativelanguage.googleapis.com/v1beta/models";
const P = `Vidéo de pêche au bord de l'eau, près d'une entrée de port. Réponds en français, avec les timecodes, uniquement sur ce qui se voit ou s'entend ; « pas visible » est une bonne réponse.
1. Chaque feu, tourelle ou balise vu : timecode, couleur exacte (rouge, vert, blanc, autre), posé sur la digue du pêcheur, sur une autre digue, ou isolé en pleine mer.
2. Le fort sur l'îlot : timecodes, à gauche ou à droite quand le pêcheur regarde vers le bout de sa digue ou vers le large ?
3. Le soleil levant : timecodes, de quel côté par rapport à la digue du pêcheur quand il regarde vers le bout ?
4. La digue où il marche : droite ou courbe, longue ou courte ? Une plage de sable la touche-t-elle, et de quel côté ?
5. Où pêche-t-il quand il prend chaque poisson : côté pleine mer, côté port ou chenal, ou au bout ? Espèce, timecode.
6. Toutes les phrases dites ou écrites sur le lieu, l'accès, le parking, l'autorisation de pêcher (moins de 12 mots chacune).`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => { const out = [];
  for (const [mod, tries] of [["gemini-3.6-flash", 3], ["gemini-flash-latest", 2], ["gemini-3.5-flash", 2], ["gemini-3.5-flash-lite", 2]]) { if (out.length >= 2) break;
    for (let e = 0; e < tries; e++) { try {
      const r = await fetch(`${G}/${mod}:generateContent?key=${K}`, { method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(280000), body: JSON.stringify({ contents: [{ parts: [{ file_data: { file_uri: "https://www.youtube.com/watch?v=lRbgQ9K2cDM" }, video_metadata: { fps: .5 } }, { text: P }] }], generationConfig: { temperature: .1, maxOutputTokens: 8192 } }) });
      const j = await r.json().catch(() => ({})); if (r.ok) { const t = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join(""); out.push({ mod, t }); console.log("=====", mod, "\n" + t); break; }
      console.log(mod, r.status, (j.error?.message || "").slice(0, 90)); if (r.status === 429) await sleep(45000); else if (r.status >= 500) await sleep(15000); else break; } catch (x) { console.log(mod, x.message.slice(0, 90)); } } }
  fs.writeFileSync(OUT + "/digue.json", JSON.stringify(out, null, 1)); })();
