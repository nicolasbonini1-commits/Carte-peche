// Captures rapides : SITE, REP, OUT ; STYLES="a b c" ; POLICE=200 ; node rapide.js
const { serveur, instrumenter, ouvrir, chromium, dormir, fs, path } = require("./outil.js"), mesure = require("./mesure.js");
(async () => { const { SITE, REP, OUT } = process.env; fs.mkdirSync(OUT, { recursive: true }); const srv = await serveur(SITE); srv.remplace["/js/app.js"] = instrumenter; const nav = await chromium.launch();
  for (const style of (process.env.STYLES || "a").split(" ")) for (const theme of (process.env.THEMES || "jour").split(" ")) {
    const o = await ouvrir(nav, srv, REP, { style, theme, police: process.env.POLICE, taille: process.env.LARG ? { width: +process.env.LARG, height: +(process.env.HAUT || 915) } : undefined }), p = o.page, f = n => path.join(OUT, `${style}_${n}_${theme}.png`);
    const m = await p.evaluate(mesure); console.log(style, theme, JSON.stringify({ h: m.hauteur, ecrans: m.ecrans, mots: m.mots, ecran: m.motsEcran, min: m.min, faibles: m.faibles.slice(0, 8), moins48: m.moins48.slice(0, 8), coupe: m.coupe, cote: m.defileCote }));
    await p.screenshot({ path: f("accueil") }); if (!process.env.COURT) await p.screenshot({ path: f("page"), fullPage: true });
    await p.evaluate(() => window.__T.openSpot(26)); await dormir(300); await p.screenshot({ path: f("fiche") }); const q = await p.evaluate(mesure, "#sheet"); console.log("  fiche", JSON.stringify({ mots: q.mots, h: await p.evaluate(() => document.querySelector(".sheet-inner").scrollHeight), faibles: q.faibles.slice(0, 6), moins48: q.moins48.slice(0, 6), coupe: q.coupe, liens: q.liensPetits }));
    await p.evaluate(() => { const s = document.querySelector(".sheet-inner"); s.style.maxHeight = "none"; s.style.height = "auto"; document.querySelector("#sheet").style.position = "absolute"; }); await dormir(100); if (!process.env.COURT) await p.screenshot({ path: f("fiche_page"), fullPage: true });
    console.log("  erreurs", o.err, o.net.differentes); await o.ctx.close(); }
  await nav.close(); await srv.fermer(); })().catch(e => { console.error(e); process.exit(1); });
