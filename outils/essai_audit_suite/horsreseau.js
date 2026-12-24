// Vrai service worker : hors réseau après une ouverture normale, retour du réseau, montée de version (main → branche) puis hors réseau.
const { RACINE, serveur, Reseau, instrumenter, TEL, dormir, fs, path } = require("./outil.js");
const { pret } = require("./egalite.js");
const P = "hors réseau";
const swPret = page => page.evaluate(async () => { const r = await navigator.serviceWorker.ready; for (let k = 0; k < 100 && !(r.active && r.active.state === "activated" && navigator.serviceWorker.controller); k++) await new Promise(z => setTimeout(z, 100)); return { caches: await caches.keys(), controle: !!navigator.serviceWorker.controller }; });
module.exports = async function ({ nav, MAIN, REP, ok, info, H, cas, js0, REF, ECRAN, VUE }) {
  const nouveau = async racine => {
    const srv = await serveur(racine); srv.remplace["/js/app.js"] = instrumenter;
    const ctx = await nav.newContext({ ...TEL, serviceWorkers: "allow" }), net = new Reseau(REP, {}, { horloge: H }); await net.brancher(ctx);
    const page = await ctx.newPage(), erreurs = [], rates = []; page.on("pageerror", e => erreurs.push(e.message));
    page.on("requestfailed", q => rates.push(q.url().slice(0, 120)));
    await page.clock.setFixedTime(new Date(H));
    const couper = async oui => { net.toutCoupe = oui; await ctx.setOffline(oui); };
    return { srv, ctx, net, page, erreurs, rates, couper, fermer: async () => { await ctx.close(); await srv.fermer(); } };
  };
  const nom = async d => (/const CACHE = "([^"]+)"/.exec(fs.readFileSync(path.join(d, "sw.js"), "utf8")) || [])[1];
  await cas("hors réseau après une ouverture normale", async () => {
    const o = await nouveau(RACINE); await o.page.goto(o.srv.url); await pret(o.page); const sw = await swPret(o.page), cache = await nom(RACINE);
    ok(P, `service worker installé, cache ${cache}`, sw.caches.includes(cache) && cache !== await nom(MAIN), sw);
    await o.couper(true); o.erreurs.length = 0; const t = Date.now(); await o.page.goto(o.srv.url, { waitUntil: "domcontentloaded" });
    await o.page.waitForFunction(() => document.querySelectorAll("#list .spot").length >= 16, null, { timeout: 20000 }); const s = ((Date.now() - t) / 1000).toFixed(1); await dormir(1500);
    const v = await o.page.evaluate(VUE), e = await o.page.evaluate(ECRAN);
    ok(P, "sans réseau, 1 min après : la liste s'affiche avec le même classement", JSON.stringify(e.classes.map(x => [x.id, x.note])) === JSON.stringify(REF.classes.map(x => [x.id, x.note])), `${s} s ; bandeau : ${v.bandeau}`);
    ok(P, "sans réseau : l'appli le dit", /pas de réseau/i.test(v.bandeau || ""), { bandeau: v.bandeau, provisoire: v.prov });
    const vis = await o.page.evaluate(async () => { await document.fonts.ready; return { carte: !!document.querySelector("#map.leaflet-container"), zoom: getComputedStyle(document.querySelector(".leaflet-control-zoom")).borderRadius !== "" && getComputedStyle(document.querySelector("#map")).overflow === "hidden", police: [...document.fonts].filter(f => f.status === "loaded").length }; });
    ok(P, "sans réseau : carte Leaflet, sa feuille de style et les polices sont là", vis.carte && vis.zoom && vis.police > 0, vis);
    js0(o, "sans réseau");
    // 6 h plus tard, toujours sans réseau : prévisions trop vieilles pour être « récentes », elles s'affichent quand même.
    o.net.horloge = H + 6 * 3600000; await o.page.clock.setFixedTime(new Date(H + 6 * 3600000)); await o.page.goto(o.srv.url, { waitUntil: "domcontentloaded" }); await dormir(4000); const v6 = await o.page.evaluate(VUE);
    ok(P, "sans réseau, 6 h après : liste affichée, bandeau daté, une seule explication à l'écran", v6.n >= 16 && /reçues/.test(v6.bandeau || ""), { bandeau: v6.bandeau, provisoire: v6.prov });
    // Retour du réseau
    o.net.horloge = H; await o.page.clock.setFixedTime(new Date(H)); await o.couper(false); const t1 = Date.now(); await o.page.evaluate(() => window.dispatchEvent(new Event("online")));
    const parti = await o.page.waitForFunction(() => document.querySelector("#banner").hidden && document.querySelectorAll("#list .spot").length >= 16, null, { timeout: 45000 }).then(() => true).catch(() => false); const s1 = ((Date.now() - t1) / 1000).toFixed(1); await dormir(1500);
    const fin = await o.page.evaluate(ECRAN), vf = await o.page.evaluate(VUE);
    ok(P, "retour du réseau : bandeau parti et classement à jour, sans toucher", parti && JSON.stringify(fin.classes) === JSON.stringify(REF.classes), `${s1} s ; bandeau ${vf.bandeau} ; provisoire ${vf.prov}`);
    js0(o, "retour du réseau"); await o.fermer();
  });
  await cas("montée de version", async () => {
    const o = await nouveau(MAIN); await o.page.goto(o.srv.url); await pret(o.page); const avant = await swPret(o.page);
    // carnet, réglages et données de l'ancienne version gardés sur le téléphone
    await o.page.evaluate(() => { localStorage.setItem("cp_carnet", JSON.stringify([{ id: 5, spotId: 5, date: "2026-12-01", start: "07:00", dur: 2, species: "loup", nLoup: 1, nDorade: 0, maxSize: 42, lure: "x", notes: "", bites: 1, nets: null, trawlers: null, water: null, releveId: null, snapshot: null }])); });
    o.srv.racine = RACINE; await o.page.goto(o.srv.url, { waitUntil: "domcontentloaded" }); await pret(o.page); await dormir(500);
    const cache = await nom(RACINE); let k = null; for (let i = 0; i < 40; i++) { k = await o.page.evaluate(() => caches.keys()); if (k.includes(cache) && !k.includes(avant.caches.find(x => /v\d+$/.test(x)))) break; await dormir(250); }
    ok(P, "montée de version main → branche : nouveau cache, ancien effacé", k.includes(cache) && !k.includes(await nom(MAIN)), { avant: avant.caches, apres: k });
    ok(P, "montée de version : carnet gardé", await o.page.evaluate(() => window.__T.state.carnet.length === 1), null);
    await o.couper(true); await o.page.goto(o.srv.url, { waitUntil: "domcontentloaded" }); await dormir(3000); const v = await o.page.evaluate(VUE);
    ok(P, "montée de version puis sans réseau : l'appli s'ouvre avec la liste", v.n >= 16 && await o.page.evaluate(() => !!document.querySelector("#map.leaflet-container")), { n: v.n, bandeau: v.bandeau });
    js0(o, "montée de version"); await o.fermer();
  });
  await cas("retour en arrière", async () => { // si Nico revient à main après l'essai, les données gardées par la branche doivent rester lisibles
    const o = await nouveau(RACINE); await o.page.goto(o.srv.url); await pret(o.page); await swPret(o.page); o.srv.racine = MAIN;
    await o.page.goto(o.srv.url, { waitUntil: "domcontentloaded" }); await pret(o.page); const e = await o.page.evaluate(ECRAN);
    ok(P, "retour de la branche à main : main relit les données gardées, même classement", JSON.stringify(e.classes) === JSON.stringify(REF.classes) && !o.erreurs.length, o.erreurs.length ? o.erreurs : null); await o.fermer();
  });
};
