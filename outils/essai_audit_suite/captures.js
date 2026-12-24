// Captures téléphone (412 × 915, ×2) avant (main) et après (branche), mêmes réponses. Fond de carte vide : les tuiles ne sont pas rejouées.
const { RACINE, serveur, instrumenter, Reseau, TEL, dormir, path } = require("./outil.js");
const { pret, CARNET, RELEVES } = require("./egalite.js"), fs = require("fs");
module.exports = async function ({ nav, MAIN, REP, OUT, ok }) {
  const H = Date.parse(JSON.parse(fs.readFileSync(path.join(REP, "index.json"))).fin) + 9 * 3600000, faits = [];
  const EX = { quoi: "EXEMPLE FABRIQUÉ, pas une vraie règle : pêche interdite sur la plage", source: "https://exemple.test/arrete", verifie: "2026-12-24", du: "12-01", au: "01-31", de: "09:00", a: "19:00" };
  for (const [v, d] of [["avant", MAIN], ["apres", RACINE]]) {
    const srv = await serveur(d); srv.remplace["/js/app.js"] = instrumenter;
    const ouvrir = async (regles = {}, regle = false) => { srv.remplace["/js/spots.js"] = regle ? t => t + `\n;window.SPOTS.find(s => s.id === 10).interdit = [${JSON.stringify(EX)}];` : t => t;
      const ctx = await nav.newContext({ ...TEL, deviceScaleFactor: 2, serviceWorkers: "block" }), net = new Reseau(REP, regles, { horloge: H }); await net.brancher(ctx); const page = await ctx.newPage(); await page.clock.setFixedTime(new Date(H));
      await page.addInitScript(([c, r]) => { localStorage.setItem("cp_plan", JSON.stringify({ day: 1, depart: "06:00", hours: 5, species: "loup", origin: "home" })); localStorage.setItem("cp_carnet", JSON.stringify(c)); localStorage.setItem("cp_releves", JSON.stringify(r)); }, [CARNET.slice(0, 3), RELEVES]);
      await page.goto(srv.url); await page.waitForSelector("#list .spot", { timeout: 70000 }); return { ctx, page }; };
    const photo = async (p, n, o) => { await dormir(400); const f = `${n}_${v}.png`; await p.screenshot({ path: path.join(OUT, f), ...o }); faits.push(f); };
    let o = await ouvrir({}, v === "apres"); await pret(o.page); await dormir(800);
    await photo(o.page, "1_accueil"); await photo(o.page, "1b_page_entiere", { fullPage: true });
    await o.page.evaluate(() => { const l = document.querySelector("#list"); window.scrollTo(0, l.getBoundingClientRect().top + scrollY - 110); }); await photo(o.page, "2_liste");
    await o.page.evaluate(() => { const l = document.querySelector('#list [data-id="18"]'); window.scrollTo(0, l.getBoundingClientRect().top + scrollY - 200); }); await photo(o.page, "3_liste_hors_classement");
    await o.page.evaluate(() => window.__T.openSpot(18)); await photo(o.page, "4_fiche_hors_classement"); await o.page.click("#sheetClose");
    if (v === "apres") { await o.page.evaluate(() => window.__T.openSpot(10)); await photo(o.page, "5_fiche_regle_exemple"); await o.page.click("#sheetClose"); }
    await o.page.click('nav [data-view="carnet"]'); await o.page.evaluate(() => document.querySelector("#exportBtn").scrollIntoView({ block: "center" })); await photo(o.page, "6_carnet"); await o.ctx.close();
    o = await ouvrir({ debit: 12000, mer: v === "apres" ? "muet" : "ok" }); await dormir(1500); await photo(o.page, "7_debits_et_mer_en_attente"); await o.ctx.close(); await srv.fermer();
  }
  ok("captures", `${faits.length} captures`, faits.length === 15, faits);
};
