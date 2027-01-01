// Audit chiffré d'une version : SITE=<copie> REP=<reponses> OUT=<dossier> [STYLE=a] node audit.js
const { serveur, instrumenter, Reseau, TEL, chromium, dormir, fs, path } = require("./outil.js"), mesure = require("./mesure.js");
(async () => {
  const { SITE, REP, OUT, STYLE } = process.env, H = Date.parse(JSON.parse(fs.readFileSync(path.join(REP, "index.json"))).fin) + 60000, res = {}; fs.mkdirSync(OUT, { recursive: true });
  const srv = await serveur(SITE); srv.remplace["/js/app.js"] = instrumenter; const nav = await chromium.launch();
  for (const th of ["jour", "nuit"]) {
    const ctx = await nav.newContext({ ...TEL, deviceScaleFactor: 1, serviceWorkers: "block" }), net = new Reseau(REP, {}, { horloge: H }); await net.brancher(ctx); const p = await ctx.newPage(), err = []; p.on("pageerror", e => err.push(e.message)); await p.clock.setFixedTime(new Date(H));
    await p.addInitScript(t => { localStorage.setItem("cp_theme", JSON.stringify(t)); localStorage.setItem("cp_plan", JSON.stringify({ day: 1, depart: "06:30", hours: 5, species: "loup", origin: "home" })); }, th);
    await p.goto(srv.url + (STYLE ? "?style=" + STYLE : "")); await p.waitForSelector("#list .spot", { timeout: 70000, state: "attached" }); await dormir(2500);
    const note = async (n, sel) => { await dormir(400); res[`${n}_${th}`] = await p.evaluate(mesure, sel); await p.screenshot({ path: path.join(OUT, `${n}_${th}.png`) }); };
    await note("1_sortie"); await p.screenshot({ path: path.join(OUT, `1_sortie_page_${th}.png`), fullPage: true });
    res["blocs_" + th] = await p.evaluate(() => [...document.querySelectorAll("#sortie > *")].filter(e => e.offsetHeight).map(e => `${e.id || e.className || e.tagName} : ${Math.round(e.getBoundingClientRect().top + scrollY)} → ${Math.round(e.getBoundingClientRect().bottom + scrollY)}`));
    await p.evaluate(() => window.__T.openSpot(window.__T.state.results[0].spot.id)); await note("2_fiche", "#sheet"); res["fiche_h_" + th] = await p.evaluate(() => document.querySelector(".sheet-inner").scrollHeight);
    await p.click("#hereBtn"); await p.evaluate(() => document.querySelector("#releveBox").scrollIntoView()); await note("3_sur_place", "#sheet"); await p.click("#sheetClose");
    await p.selectOption("#goSpot", "13"); await p.click("#goBtn"); await p.evaluate(() => document.querySelector("#dayBox").scrollIntoView()); await note("4_je_sais_ou", "#sheet"); await p.click("#sheetClose");
    for (const v of ["relief", "loup", "carte"]) { await p.click(`[data-eau="${v}"]`); await p.evaluate(() => scrollTo(0, document.querySelector("#carteMer").getBoundingClientRect().top + scrollY - 60)); await note("5_carte_" + v, "#carteMer"); }
    await p.evaluate(() => document.querySelector('nav [data-view="carnet"]').click()); await note("6_carnet"); await p.evaluate(() => document.querySelector('nav [data-view="infos"]').click()); await note("7_infos");
    res["erreurs_" + th] = err; res["refus_" + th] = net.differentes; await ctx.close();
  }
  fs.writeFileSync(path.join(OUT, "mesures.json"), JSON.stringify(res, null, 1)); await nav.close(); await srv.fermer();
  for (const [k, v] of Object.entries(res)) console.log(k, v.hauteur ? JSON.stringify({ ...v, moins48: v.moins48.length, moins48Ex: v.moins48.slice(0, 5), faibles: v.faibles.slice(0, 12), nfaibles: v.faibles.length, petitsEx: v.petitsEx.slice(0, 3) }) : JSON.stringify(v));
})().catch(e => { console.error(e); process.exit(1); });
