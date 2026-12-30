// Essai « trois vues » (30 déc. 2026) : reprend le banc « zones loup » et ajoute F7 (boutons Carte / Fonds / Zones loup, repères, nuit). Chrome sans écran, VRAIES API, taille téléphone.
//  F1 classement identique à main (3 paires, ordre alterné) ; F2 les 29 fiches ; F3 bouton « Voir le relief » pour chaque poste mesuré ;
//  F4 les 3 vues de l'eau, choix gardé, profondeur au toucher ; F5 hors réseau puis retour. Résultats : essais-zones-loup/<passage>/, jamais dans donnees.
const puppeteer = require("puppeteer"), fs = require("fs");
const BR = process.env.BR || "http://localhost:8080/", MAIN = "http://localhost:8081/", OUT = "/tmp/out";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const res = { genere: new Date().toISOString(), cas: [] };
const ok = (c, nom, cond, d) => { c.controles.push({ nom, ok: !!cond, detail: d ?? null }); console.log(`${cond ? "OK  " : "RATÉ"} ${c.nom} — ${nom}${d != null ? " : " + JSON.stringify(d).slice(0, 260) : ""}`); };
async function ouvrir(b, nom) {
  const ctx = await b.createBrowserContext(), page = await ctx.newPage(), cas = { nom, controles: [], erreurs: [], shom: { ok: 0, ko: 0 } };
  await page.setViewport({ width: 412, height: 915, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  page.on("pageerror", e => cas.erreurs.push(e.message.slice(0, 300)));
  page.on("response", r => { if (r.url().includes("services.data.shom.fr")) r.ok() && /image/.test(r.headers()["content-type"] || "") ? cas.shom.ok++ : cas.shom.ko++; });
  res.cas.push(cas); return { ctx, page, cas };
}
const liste = p => p.waitForFunction(() => document.querySelectorAll("#list .spot").length >= 10, { timeout: 180000, polling: 300 }).then(() => true).catch(() => false);
const classement = p => p.$$eval("#list .spot", e => e.map(x => x.dataset.id + ":" + (x.innerText.match(/\d+|—/) || [""])[0]).join(","));
const fiche = async (p, id, j = 0) => { await p.evaluate((i, j) => { document.querySelector("#goDay").value = String(j); document.querySelector("#goSpot").value = String(i); document.querySelector("#goBtn").click(); }, id, j); await sleep(700); };
const fermer = p => p.evaluate(() => document.querySelector("#sheetClose").click());
(async () => {
  global.window = {}; require(process.cwd() + "/js/spots.js"); require(process.cwd() + "/js/fonds.js");
  const S = global.window.SPOTS, F = global.window.FONDS;
  const b = await puppeteer.launch({ args: ["--no-sandbox"], headless: true });
  const A = [];
  for (let n = 1; n <= 3; n++) for (const [v, u] of (n % 2 ? [["branche", BR], ["main", MAIN]] : [["main", MAIN], ["branche", BR]])) {
    const { ctx, page, cas } = await ouvrir(b, `F1-${v}-${n}`); await page.goto(u, { waitUntil: "domcontentloaded" });
    ok(cas, "liste affichée", await liste(page)); await sleep(25000); cas.classement = await classement(page); ok(cas, "0 erreur JS", !cas.erreurs.length, cas.erreurs); A.push(cas); await ctx.close();
  }
  const cmp = { nom: "F1-comparaison", controles: [], erreurs: [] }; res.cas.push(cmp);
  for (let k = 0; k < A.length; k += 2) ok(cmp, `paire ${k / 2 + 1} : mêmes notes, même ordre`, A[k].classement === A[k + 1].classement, [A[k].classement, A[k + 1].classement]);
  const { ctx, page, cas } = await ouvrir(b, "F2-F3-fiches"); await page.goto(BR, { waitUntil: "domcontentloaded" }); ok(cas, "liste affichée", await liste(page)); await sleep(20000);
  res.poids = {};
  for (const s of S) {
    const f = F[s.id]; await fiche(page, s.id, 4);
    const t = await page.$eval("#sheetBody", e => e.innerText), btn = !!(await page.$("#reliefBtn"));
    res.poids[s.id] = (t.match(/(L\d Black Minnow 120, tête [^\n]+)(\n+Poids : [^\n]+)?/g) || []).slice(0, 2);
    ok(cas, `fiche ${s.id} : ${f.p ? "profondeurs" : "raison du manque"}`, /Fonds à portée de lancer/.test(t) && !/undefined|NaN|\[object/.test(t) && (f.p ? f.p.every(z => t.includes(z.toFixed(1).replace(".", ",") + " m")) && btn : /Pas de relevé utilisable/.test(t) && !btn));
    if (f.p) {
      await page.evaluate(() => document.querySelector("#reliefBtn").click());
      const vu = await page.waitForFunction(k => [...document.querySelectorAll("img.relief-poste")].length >= 1 && document.querySelector("#sheet").hidden, { timeout: 15000 }).then(() => true).catch(() => false);
      ok(cas, `relief ${s.id} affiché`, vu); if ([1, 8, 11].includes(s.id)) { await sleep(4000); await page.screenshot({ path: `${OUT}/relief_${s.id}.png` }); }
    } else await fermer(page);
  }
  ok(cas, "images du Shom reçues", cas.shom.ok > 20 && cas.shom.ko === 0, cas.shom); ok(cas, "0 erreur JS", !cas.erreurs.length, cas.erreurs);
  const v = { nom: "F4-vues", controles: [], erreurs: cas.erreurs }; res.cas.push(v);
  const etat = () => page.evaluate(() => { const vu = q => !document.querySelector(q).hidden; return { on: [...document.querySelectorAll("[data-eau].on")].map(x => x.dataset.eau), rel: document.querySelectorAll("img.relief-poste").length, loup: document.querySelectorAll("img.loup-poste").length, txt: document.querySelectorAll(".prof-txt").length, cercle: document.querySelectorAll("path.portee").length, noteFonds: vu("#reliefNote"), noteLoup: vu("#loupNote"), choix: vu("#eauPosteBox"), poste: document.querySelector("#eauPoste").value, large: vu("#profBtn") }; });
  const clic = async w => { await page.evaluate(w => document.querySelector(`[data-eau="${w}"]`).click(), w); await sleep(3500); return etat(); };
  let e = await clic("carte"); ok(v, "Carte : ni fonds ni zones", e.on.join() === "carte" && !e.rel && !e.loup && !e.txt && !e.noteFonds && !e.noteLoup && !e.choix && e.large, e);
  e = await clic("relief"); ok(v, "Fonds : relief, profondeurs écrites, cercle de 60 m", e.on.join() === "relief" && e.rel > 0 && !e.loup && e.txt >= 3 && e.cercle > 0 && e.noteFonds && !e.noteLoup && e.choix && e.poste && !e.large, e);
  e = await clic("loup"); ok(v, "Zones loup : zones, sans repères de fonds", e.on.join() === "loup" && e.rel > 0 && !e.txt && !e.cercle && !e.noteFonds && e.noteLoup && e.choix, e);
  await fiche(page, 8); await page.evaluate(() => document.querySelector("#reliefBtn").click()); await sleep(2500);
  const box = await (await page.$("#map")).boundingBox(); await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height * 0.7); await sleep(2500);
  const pop = await page.$$eval(".leaflet-popup-content", e => e.map(x => x.innerText).join("|")); ok(v, "toucher la mer : fond mesuré", /Fond ≈ \d,\d m/.test(pop), pop);
  // F7 : première ouverture, carte de loin, un seul appui sur chaque bouton ; puis choix d'un poste dans la liste ; puis la nuit
  for (const [th, ph] of [["jour", 1], ["nuit", 0]]) {
    const o = await ouvrir(b, `F7-${th}`), g = o.page, k = o.cas; await g.goto(BR, { waitUntil: "domcontentloaded" });
    await g.evaluate(t => localStorage.setItem("cp_theme", JSON.stringify(t)), th); await g.reload({ waitUntil: "domcontentloaded" }); ok(k, "liste affichée", await liste(g)); await sleep(15000);
    ok(k, `thème ${th}`, (await g.evaluate(() => document.documentElement.dataset.theme || document.body.dataset.theme)) === th);
    ok(k, "vue de départ : Carte", (await g.$$eval("[data-eau].on", x => x.map(y => y.dataset.eau).join())) === "carte");
    const haut = () => g.evaluate(() => { const b = document.querySelector("#banner"); scrollTo(0, scrollY + document.querySelector("#carteMer").getBoundingClientRect().top - document.querySelector(".top").offsetHeight - (b.hidden ? 0 : b.offsetHeight) - 6); });
    const vus = () => g.evaluate(() => [...document.querySelectorAll("[data-eau]")].filter(b => { const r = b.getBoundingClientRect(); return b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }).length);
    const cap = async n => { await haut(); await sleep(6000); await haut(); await sleep(400); await g.screenshot({ path: `${OUT}/vue_${n}_${th}.png`, captureBeyondViewport: false }); };
    for (const q of ["#reliefBtn", "#loupBtn"]) { await fiche(g, 1, 4); await g.evaluate(q => document.querySelector(q).click(), q); await sleep(2500); const n = await vus(); ok(k, `depuis la fiche (${q}) : les 3 boutons visibles`, n === 3, n); }
    await g.evaluate(() => document.querySelector('[data-eau="carte"]').click()); for (let i = 0; i < 7; i++) { await g.evaluate(() => document.querySelector(".leaflet-control-zoom-out").click()); await sleep(600); }
    await cap("1_carte");
    for (const [w, img, n] of [["relief", "img.relief-poste", "2_fonds"], ["loup", "img.loup-poste", "3_loup"]]) {
      for (let i = 0; i < 8; i++) { await g.evaluate(() => document.querySelector(".leaflet-control-zoom-out").click()); await sleep(700); } ok(k, "carte de loin : profondeurs chiffrées retirées", (await g.$$(".prof-txt")).length === 0);
      await g.evaluate(w => document.querySelector(`[data-eau="${w}"]`).click(), w);
      ok(k, `un appui sur « ${w} » depuis la carte de loin : visible`, await g.waitForSelector(img, { timeout: 15000 }).then(() => true).catch(() => false), await g.$eval("#eauPoste", x => x.selectedOptions[0] && x.selectedOptions[0].text)); await cap(n);
      const vals = await g.$$eval("#eauPoste option", x => x.map(y => y.value).filter(Boolean)), att = S.filter(s => { const f = F[s.id]; return f.g && (w !== "loup" || (f.tient >= 0.55 && !s.type.startsWith("plage"))); }).map(s => String(s.id));
      ok(k, `liste des postes « ${w} »`, vals.join() === att.join(), vals.length);
      for (const id of w === "relief" ? ["1", "8", "13", "10", "11"] : ["1", "8", "13", "11"]) { await g.select("#eauPoste", id); await sleep(5000); ok(k, `${w}, poste ${id} choisi`, (await g.$eval("#eauPoste", x => x.value)) === id && (await g.$$(img)).length > 0); if (ph) await g.screenshot({ path: `${OUT}/${n}_poste${id}.png`, captureBeyondViewport: false }); }
    }
    ok(k, "rien ne dépasse en largeur", await g.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    ok(k, "0 erreur JS", !k.erreurs.length, k.erreurs); await o.ctx.close();
  }
  const z = { nom: "F6-zones-loup", controles: [], erreurs: cas.erreurs }; res.cas.push(z);
  for (const s of S) {
    const f = F[s.id], att = !!(f.tient >= 0.55 && !s.type.startsWith("plage")); await fiche(page, s.id, 4);
    const a = !!(await page.$("#loupBtn")); let vu = null;
    if (a) { await page.evaluate(() => document.querySelector("#loupBtn").click()); vu = await page.waitForFunction(() => document.querySelectorAll("img.loup-poste").length > 0, { timeout: 15000 }).then(() => true).catch(() => false);
      if ([1, 8].includes(s.id)) { await page.evaluate(() => document.querySelector('[data-lum="aube"]').click()); await sleep(4000); await page.screenshot({ path: `${OUT}/loup_${s.id}.png` }); } } else await fermer(page);
    ok(z, `poste ${s.id} : ${att ? "zone affichée" : "pas de zone"}`, a === att && (!att || vu));
  }
  const im = async l => { await page.evaluate(l => document.querySelector(`[data-lum="${l}"]`).click(), l); await sleep(800); return page.$$eval("img.loup-poste", e => e.map(x => x.src.length + x.src.slice(-60)).join("|")); };
  await fiche(page, 8); await page.evaluate(() => document.querySelector("#loupBtn").click()); await sleep(2500);
  const [j, n] = [await im("jour"), await im("nuit")]; ok(z, "jour et nuit donnent des zones différentes", j && n && j !== n);
  await page.evaluate(() => document.querySelector('[data-eau="relief"]').click()); await sleep(800); ok(z, "retour au relief : zones retirées", (await page.$$("img.loup-poste")).length === 0);
  const h = { nom: "F5-hors-reseau", controles: [], erreurs: cas.erreurs }; res.cas.push(h);
  await page.reload({ waitUntil: "domcontentloaded" }); await liste(page); ok(h, "vue « Fonds » gardée après redémarrage", await page.$eval('[data-eau="relief"]', e => e.classList.contains("on")));
  await fiche(page, 8); await page.evaluate(() => document.querySelector("#reliefBtn").click()); await sleep(4000);
  await page.setOfflineMode(true); await page.reload({ waitUntil: "domcontentloaded" }).catch(() => { }); ok(h, "hors réseau : liste affichée", await liste(page));
  await fiche(page, 8); await page.evaluate(() => document.querySelector("#reliefBtn").click());
  ok(h, "hors réseau : relief déjà vu affiché", await page.waitForSelector("img.relief-poste", { timeout: 15000 }).then(() => true).catch(() => false)); await page.screenshot({ path: `${OUT}/hors_reseau.png` });
  await page.evaluate(() => document.querySelector('[data-eau="loup"]').click()); ok(h, "hors réseau : zones loup", await page.waitForSelector("img.loup-poste", { timeout: 15000 }).then(() => true).catch(() => false)); await page.evaluate(() => document.querySelector('[data-eau="relief"]').click());
  await page.setOfflineMode(false); ok(h, "retour du réseau : bandeau parti", await page.waitForFunction(() => { const b = document.querySelector("#banner"); return !b || b.hidden || !/réseau/i.test(b.innerText); }, { timeout: 120000 }).then(() => true).catch(() => false));
  ok(h, "0 erreur JS", !h.erreurs.length, h.erreurs);
  await b.close(); const T = res.cas.flatMap(c => c.controles); res.bilan = `${T.filter(c => c.ok).length}/${T.length}`;
  fs.writeFileSync(`${OUT}/resultats.json`, JSON.stringify(res, null, 1)); console.log("BILAN", res.bilan);
})().catch(e => { console.error(e); fs.writeFileSync(`${OUT}/resultats.json`, JSON.stringify({ ...res, plantage: String(e) }, null, 1)); process.exit(1); });
