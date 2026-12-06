// Essai hors ligne d'analyse.js (6 déc. 2026) : remplace fetch par de fausses réponses. AUCUNE requête ne sort :
// toute adresse non prévue lève une erreur. Usage : GEMINI_API_KEY=faux NOTION_TOKEN=faux node -r ./faux_reseau.js ../analyse.js
// Scénario : 3 vidéos ; la 1re a déjà une fiche Notion (écartée), la 2e reçoit une fiche, la 3e fait une erreur Gemini 503.
const appels = [];
const rep = (code, corps) => ({ ok: code < 300, status: code, json: async () => corps, text: async () => JSON.stringify(corps), arrayBuffer: async () => new ArrayBuffer(0) });
global.fetch = async (url, opt = {}) => {
  const u = String(url), corps = opt.body ? JSON.parse(opt.body) : null;
  appels.push(u.replace(/key=[^&]+/, "key=***"));
  if (u.startsWith("https://api.notion.com/v1/databases/")) {
    const filtre = JSON.stringify(corps && corps.filter || {});
    if (filtre.includes("VIDEO_DEJA")) return rep(200, { results: [{ id: "11111111-2222-3333-4444-555555555555", properties: { "Lieu le plus probable": { rich_text: [{ plain_text: "x" }] } } }] });
    return rep(200, { results: [] });
  }
  if (u === "https://api.notion.com/v1/pages") return rep(200, { id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee" });
  if (u.includes("generativelanguage.googleapis.com/v1beta/models?")) return rep(200, { models: [{ name: "models/gemini-3.6-flash", supportedGenerationMethods: ["generateContent"] }] });
  if (u.includes(":countTokens")) return rep(200, { totalTokens: 5000 });
  if (u.includes(":generateContent")) {
    const texte = JSON.stringify(corps);
    if (texte.includes("VIDEO_ERR")) return rep(503, { error: { message: "faux 503 (essai hors ligne)" } });
    if (!texte.includes("file_uri")) return rep(200, { candidates: [{ content: { parts: [{ text: "OK" }] } }] });
    const r = { filme_depuis: "bord", mer: "Méditerranée", resume: "essai", reperes: [{ timecode: "00:10", categorie: "ouvrage dans l'eau", description: "digue", rare: true }],
      lieux_possibles: [{ nom: "Digue d'essai", commune: "Nulle part", confiance: "Moyenne", base: "vu à l'image", pour: "-", contre: "-" }], dans_la_zone: "oui", texte_contre_image: "non" };
    return rep(200, { candidates: [{ content: { parts: [{ text: JSON.stringify(r) }] } }], usageMetadata: { totalTokenCount: 6000 } });
  }
  if (u.startsWith("https://i.ytimg.com/") || u.startsWith("https://www.youtube.com/oembed")) return rep(404, {});
  throw new Error("adresse non prévue dans l'essai hors ligne : " + u);
};
// Les pauses de 20 à 65 s après un 503 sont ramenées à 0 pour l'essai.
const st = global.setTimeout; global.setTimeout = (f, ms, ...a) => st(f, 0, ...a);
process.on("exit", () => console.log("FAUX RÉSEAU : " + appels.length + " appels interceptés, 0 sorti\n" + [...new Set(appels.map(a => a.split("?")[0]))].join("\n")));
