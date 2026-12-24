// Carnet : export en fichier, effacement du téléphone, import du fichier ; anciens formats ; import piégé.
const { dormir, fs, path } = require("./outil.js");
const { pret, CARNET, RELEVES } = require("./egalite.js");
const P = "carnet";
module.exports = async function ({ ok, page, cas, js0, SB, OUT, info }) {
  const ouvert = async (carnet) => { const o = await page(SB); await pret(o.page); /* tout reçu avant de recharger : le rechargement en plein téléchargement est essayé à part (nonregression.js, R1) */ if (carnet) { await o.page.evaluate(([c, r]) => { localStorage.setItem("cp_carnet", JSON.stringify(c)); localStorage.setItem("cp_releves", JSON.stringify(r)); }, [CARNET, RELEVES]); await o.page.reload(); } await pret(o.page); await dormir(400); await o.page.click('nav [data-view="carnet"]'); return o; };
  const garde = o => o.page.evaluate(() => ({ c: JSON.parse(localStorage.getItem("cp_carnet") || "[]"), r: JSON.parse(localStorage.getItem("cp_releves") || "[]") }));
  const facteurs = o => o.page.evaluate(() => { const T = window.__T; return T.SPOTS.map(s => [T.learnFor(s, "loup").factor, T.learnFor(s, "dorade").factor]); });
  const toast = o => o.page.evaluate(() => document.querySelector("#toast").innerText);
  const importer = async (o, contenu, nom = "carnet.json") => { await o.page.setInputFiles("#importFile", { name: nom, mimeType: "application/json", buffer: Buffer.from(contenu) }); await dormir(700); };
  let fichier = null, F1 = null;
  await cas("export", async () => {
    const o = await ouvert(true); F1 = await facteurs(o); if (!await o.page.$("#exportFileBtn")) { ok(P, "bouton d'export présent", false); return o.ctx.close(); }
    await o.page.context().setOffline(true); // au bord de l'eau, sans réseau
    const [d] = await Promise.all([o.page.waitForEvent("download", { timeout: 8000 }), o.page.click("#exportFileBtn")]); fichier = fs.readFileSync(await d.path(), "utf8"); info.export = { nom: d.suggestedFilename(), octets: fichier.length };
    const j = JSON.parse(fichier), c = Array.isArray(j) ? j : j.carnet; ok(P, "un bouton → un fichier JSON lisible, avec toutes les sorties et les relevés, même sans réseau", /\.json$/.test(d.suggestedFilename()) && /^[\w.\- ]+$/.test(d.suggestedFilename()) && JSON.stringify(c) === JSON.stringify(CARNET) && JSON.stringify(j.releves) === JSON.stringify(RELEVES), { nom: d.suggestedFilename(), cles: Object.keys(j) });
    const large = await o.page.evaluate(() => { const b = document.querySelector("#exportFileBtn").getBoundingClientRect(); return { h: b.height, l: b.width }; }); ok(P, "bouton assez grand pour le pouce (≥ 44 px)", large.h >= 44, large);
    js0(o, "export"); await o.ctx.close();
  });
  await cas("import", async () => {
    if (!fichier) return ok(P, "import du fichier exporté", false, "pas de fichier exporté");
    const o = await ouvert(false); ok(P, "téléphone vidé avant l'import", (await garde(o)).c.length === 0, null);
    await importer(o, fichier); const g = await garde(o); const tri = l => [...l].sort((a, b) => a.id - b.id);
    ok(P, "import du fichier : mêmes sorties, mêmes relevés", JSON.stringify(tri(g.c)) === JSON.stringify(tri(CARNET)) && JSON.stringify(tri(g.r)) === JSON.stringify(tri(RELEVES)), { sorties: g.c.length, releves: g.r.length, message: await toast(o) });
    ok(P, "import : mêmes facteurs « Carnet » qu'avant l'effacement (29 postes × 2)", JSON.stringify(await facteurs(o)) === JSON.stringify(F1), null);
    await importer(o, fichier); ok(P, "même fichier importé 2 fois : pas de doublon", (await garde(o)).c.length === CARNET.length, null);
    await o.page.reload(); await pret(o.page); ok(P, "après rechargement : toujours là", (await garde(o)).c.length === CARNET.length && JSON.stringify(await facteurs(o)) === JSON.stringify(F1), null); js0(o, "import"); await o.ctx.close();
  });
  await cas("ancien format et textes illisibles", async () => {
    const o = await ouvert(false);
    for (const [nom, t] of [["texte", "bonjour"], ["nombre", "3"], ["null", "null"], ["objet vide", "{}"], ["tableau de n'importe quoi", '[1,null,"x",{},[]]'], ["vide", ""], ["autre JSON", '{"carnet":"x","releves":7}']]) { await importer(o, t); const g = await garde(o); ok(P, `fichier illisible (${nom}) : refusé, carnet intact`, g.c.length === 0 && g.r.length === 0, await toast(o)); }
    await o.page.fill("#importBox", JSON.stringify(CARNET)); await o.page.click("#importBtn"); await dormir(400); ok(P, "ancien format (texte collé, « Copier le carnet ») : toujours accepté", (await garde(o)).c.length === CARNET.length, await toast(o)); js0(o, "fichiers illisibles"); await o.ctx.close();
  });
  await cas("import piégé", async () => {
    const o = await ouvert(false), X = '<img src=x onerror="window.__pirate=1"><script>window.__pirate=2</script>';
    const e = { id: 424242, spotId: 5, date: X, start: X, dur: X, species: X, nLoup: X, nDorade: X, maxSize: X, lure: X, notes: X, bites: X, nets: X, trawlers: X, water: X, releveId: X, snapshot: { wind: X, windDir: X, sea: X, falling: X, light: X, scoreLoup: X, scoreDorade: X, waterPred: X, turb: X } };
    const bon = { ...CARNET[0], id: 434343, bites: X, maxSize: X, snapshot: { ...CARNET[0].snapshot, wind: X, sea: X, light: X, scoreLoup: X } }, id2 = { ...CARNET[0], id: `1" onclick="window.__pirate=3` };
    const rel = { v: 1, id: 5151, t: "2026-12-20T07:00:00.000Z", poste: 5, nom: X, vu: { eau: X, mer: X, pechable: X }, appli: {}, envoye: null };
    await importer(o, JSON.stringify({ format: JSON.parse(fichier || "{}").format, v: 1, carnet: [e, bon, id2], releves: [rel] })); await dormir(500);
    await o.page.evaluate(() => { document.querySelectorAll("#carnetList button, #carnetList .entry").forEach(b => { if (!b.matches("[data-del]")) b.click(); }); window.__T.showView("sortie"); window.__T.openSpot(5); }); await dormir(500);
    const r = await o.page.evaluate(() => ({ pirate: window.__pirate || null, img: document.querySelectorAll("img[src='x']").length, script: [...document.querySelectorAll("#carnetList script")].length, n: document.querySelectorAll("#carnetList .entry").length, attr: document.querySelectorAll("#carnetList [onclick]").length, liste: document.querySelectorAll("#list .spot").length }));
    ok(P, "import piégé (HTML dans tous les champs) : rien d'exécuté ni d'injecté, l'appli marche encore", !r.pirate && !r.img && !r.script && !r.attr && r.liste === 29, r); js0(o, "import piégé");
    await o.page.reload(); await pret(o.page).catch(() => { }); await dormir(400); ok(P, "import piégé : l'appli redémarre normalement", await o.page.evaluate(() => document.querySelectorAll("#list .spot").length === 29 && !window.__pirate), null); await o.ctx.close();
  });
  await cas("carnet vide", async () => { const o = await ouvert(false); const b = await o.page.$("#exportFileBtn"); if (b) { const d = o.page.waitForEvent("download", { timeout: 2500 }).then(() => "fichier").catch(() => "pas de fichier"); if (await b.isEnabled()) await b.click(); ok(P, "carnet vide : pas de plantage à l'export", !o.erreurs.length, `${await d} ; ${await toast(o)}`); } await o.ctx.close(); });
};
