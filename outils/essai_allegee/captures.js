// Captures de chaque écran d'un style, jour et nuit, et avec la police à 200 %. SITE, REP, OUT ; STYLES ; ECHELLE
const { serveur, instrumenter, ouvrir, chromium, dormir, fs, path } = require("./outil.js");
const SCENES = { // nom : [thèmes, action dans la page]
  accueil: ["jour nuit", null],
  page: ["jour", null],
  liste: ["jour nuit", async (p, s) => { if (s === "b") await p.click('[data-va="liste"]'); else { if (s === "c") await p.click("#vcTout"); await p.click("#autresBtn"); await p.evaluate(s => s === "c" ? document.querySelector("#voletIn").scrollTop = document.querySelector("#autresBtn").offsetTop - 130 : scrollTo(0, document.querySelector("#autresBtn").getBoundingClientRect().top + scrollY - 75), s); } }],
  fiche: ["jour nuit", async p => { await p.click("#reco [data-open]"); }],
  sortie: ["jour", async (p, s) => { if (s === "b") await p.click("#planB"); else await p.click("#planBox > summary"); }],
  sortie2: ["jour", async (p, s) => { if (s === "b") { await p.click("#planB"); await p.click('[data-rep="1"]'); } else if (s === "c") await p.click("#vcCarte"); else await p.evaluate(() => { const e = document.querySelector("#when"); scrollTo(0, e.getBoundingClientRect().top + scrollY - 75); }); }],
  carte: ["jour nuit", async (p, s) => { if (s === "b") await p.click('[data-va="carte"]'); else if (s === "c") await p.click("#vcCarte"); else await p.evaluate(() => { const e = document.querySelector("#carteMer"); scrollTo(0, e.getBoundingClientRect().top + scrollY - 75); }); await p.selectOption("#eauPoste", "13").catch(() => { }); }],
  haut: ["jour", async (p, s) => { if (s === "b") await p.click('[data-va="meteo"]'); else if (s === "c") await p.click("#vcTout"); else await p.evaluate(() => { const e = document.querySelector("#alerts"); scrollTo(0, e.getBoundingClientRect().top + scrollY - 75); }); }]
};
module.exports = async function ({ nav, srv, REP, OUT, styles, echelle = 1, police, seules, suffixe = "" }) {
  const faits = []; fs.mkdirSync(OUT, { recursive: true });
  for (const style of styles) for (const [n, [themes, agir]] of Object.entries(SCENES)) { if (seules && !seules.includes(n)) continue; for (const theme of themes.split(" ")) {
    const o = await ouvrir(nav, srv, REP, { style, theme, echelle, police, attente: 1300 }); if (agir) await agir(o.page, style); await dormir(700);
    const f = `${style}_${n}_${theme}${suffixe}.png`; await o.page.screenshot({ path: path.join(OUT, f), fullPage: n === "page" }); faits.push({ f, err: o.err }); await o.ctx.close(); } }
  return faits;
};
if (require.main === module) (async () => { const srv = await serveur(process.env.SITE); srv.remplace["/js/app.js"] = instrumenter; const nav = await chromium.launch();
  const r = await module.exports({ nav, srv, REP: process.env.REP, OUT: process.env.OUT, styles: (process.env.STYLES || "a b c").split(" "), echelle: +(process.env.ECHELLE || 1), police: +process.env.POLICE || 0, seules: process.env.SEULES && process.env.SEULES.split(" "), suffixe: process.env.POLICE ? "_200" : "" }); console.log(r.length, "captures ; erreurs :", r.flatMap(x => x.err)); await nav.close(); await srv.fermer(); })().catch(e => { console.error(e); process.exit(1); });
