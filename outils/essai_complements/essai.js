// Essai « compléments de fonds : Thau, Grau-du-Roi, Petit Rhône, Ponant » (30 déc. 2026) : Chrome sans écran, taille téléphone, VRAIES API. Résultats : essais-fonds-manquants/<passage>/, jamais dans donnees.
//  F5 classement identique à main ; C1 toucher la carte ; C2 sondes datées ; C3 liste et messages ; C4 fiches et liens ; C5 images ; C6 hors réseau. Laser inchangé : carreaux.py.
const L0 = process.env.LOCAL, puppeteer = L0 ? null : require("puppeteer"), fs = require("fs");
const BR = process.env.BR || "http://localhost:8080/", MAIN = "http://localhost:8081/", OUT = process.env.OUT || "/tmp/out", sleep = ms => new Promise(r => setTimeout(r, ms));
const res = { genere: new Date().toISOString(), cas: [] };
const ok = (c, nom, cond, d) => { c.controles.push({ nom, ok: !!cond, detail: d ?? null }); console.log(`${cond ? "OK  " : "RATÉ"} ${c.nom} — ${nom}${d != null ? " : " + JSON.stringify(d).slice(0, 260) : ""}`); };
async function ouvrir(b, nom) {
  const ctx = await b.createBrowserContext(), page = await ctx.newPage(), cas = { nom, controles: [], erreurs: [] };
  await page.setViewport({ width: 412, height: 915, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument(() => { let l; Object.defineProperty(window, "L", { configurable: true, get: () => l, set: v => { l = v; if (v && v.Map) v.Map.addInitHook(function () { window.__map = this; }); } }); });
  page.on("pageerror", e => cas.erreurs.push(e.message.slice(0, 300))); if (L0) await require(L0)(page);
  res.cas.push(cas); return { ctx, page, cas };
}
const liste = p => p.waitForFunction(() => document.querySelectorAll("#list .spot").length >= 10, { timeout: L0 ? 5000 : 180000, polling: 300 }).then(() => true).catch(() => false);
const classement = p => p.$$eval("#list .spot", e => e.map(x => x.dataset.id + ":" + (x.innerText.match(/\d+|—/) || [""])[0]).join(","));
const bouton = async (p, w) => { await p.evaluate(w => document.querySelector(`[data-eau="${w}"]`).click(), w); await sleep(900); };
const poser = async (p, lat, lon, z, t = 900) => { await p.evaluate((a, o, z) => __map.setView([a, o], z, { animate: false }), lat, lon, z); await sleep(t); };
const haut = p => p.evaluate(() => { const b = document.querySelector("#banner"); scrollTo(0, scrollY + document.querySelector("#carteMer").getBoundingClientRect().top - document.querySelector(".top").offsetHeight - (b.hidden ? 0 : b.offsetHeight) - 6); });
const cap = async (p, n) => { await haut(p); await sleep(4500); await haut(p); await p.screenshot({ path: `${OUT}/${n}.png`, captureBeyondViewport: false }); };
const courant = p => p.waitForFunction(() => window.COUR_VU && COUR_VU.h, { timeout: 90000 }).then(() => true).catch(() => false);
(async () => {
  global.window = {}; require(process.cwd() + "/js/spots.js"); const S = window.SPOTS;
  const b = L0 ? await require(L0).navigateur() : await puppeteer.launch({ args: ["--no-sandbox"], headless: true }), A = [];
  if (!L0) {
    for (let n = 1; n <= 3; n++) for (const [v, u] of (n % 2 ? [["branche", BR], ["main", MAIN]] : [["main", MAIN], ["branche", BR]])) {
      const { ctx, page, cas } = await ouvrir(b, `F5-${v}-${n}`); await page.goto(u, { waitUntil: "domcontentloaded" }); ok(cas, "liste affichée", await liste(page)); await sleep(25000); cas.classement = await classement(page); ok(cas, "0 erreur JS", !cas.erreurs.length, cas.erreurs); A.push(cas); await ctx.close();
    }
    const cmp = { nom: "F5-comparaison", controles: [] }; res.cas.push(cmp);
    for (let k = 0; k < A.length; k += 2) ok(cmp, `paire ${k / 2 + 1} : mêmes notes, même ordre`, A[k].classement === A[k + 1].classement, [A[k].classement, A[k + 1].classement]);
  }
  const { page, cas } = await ouvrir(b, "C-fonds"); await page.goto(BR, { waitUntil: "domcontentloaded" }); ok(cas, "liste affichée", await liste(page)); await sleep(12000);
  const pret = p => p.waitForFunction(() => document.querySelector(".relief-bande") && !document.querySelector(".relief-bande .leaflet-tile:not(.leaflet-tile-loaded)"), { timeout: 20000 }).then(() => true).catch(() => false);
  const c1 = { nom: "C1-toucher", controles: [] }; res.cas.push(c1); await bouton(page, "relief");
  for (const [n, la, lo, z, re] of [["milieu de l'étang de Thau", 43.405, 3.625, 14, /Fond ≈ [5-9],\d m[\s\S]*1981-1983/], ["devant le Grau, levé 2010", 43.53047, 4.10365, 15, /2010/], ["devant le Grau, laser", 43.5325, 4.1290, 16, /laser[\s\S]*sept\. 2015/], ["Petit Travers, laser", 43.5545, 4.0500, 16, /laser/]]) {
    await poser(page, la, lo, z); await pret(page); await page.evaluate(() => { __map.closePopup(); __map.fire("click", { latlng: __map.getCenter() }); }); await sleep(900); const q = await page.$$eval(".leaflet-popup-content", e => e.map(x => x.innerText).join("|")); ok(c1, n, re.test(q), q); await page.evaluate(() => __map.closePopup()); }
  const c2 = { nom: "C2-sondes", controles: [] }; res.cas.push(c2); const nb = () => page.$$eval(".sonde", e => e.length);
  await poser(page, 43.5362, 4.1345, 16); ok(c2, "chenal du Grau : sondes visibles", await nb() >= 6, await nb()); await page.evaluate(() => document.querySelector(".sonde").click()); await sleep(500); const ps0 = await page.$$eval(".sonde", e => e.length); await sleep(1200); const ps = await page.$$eval(".leaflet-popup-content", e => e.map(x => x.innerText).join("|")); ok(c2, "toucher une sonde : date et source", /Sonde de (1958|1981-1983) \(Shom\)/.test(ps), ps); await page.evaluate(() => __map.closePopup());
  await poser(page, 43.4518, 4.3972, 16); ok(c2, "Petit Rhône : sondes visibles", await nb() >= 4, await nb()); await poser(page, 43.4518, 4.3972, 13); ok(c2, "de loin : pas de sondes", await nb() === 0, await nb()); await poser(page, 43.4518, 4.3972, 16); await bouton(page, "loup"); ok(c2, "Zones loup : pas de sondes", await nb() === 0, await nb()); await bouton(page, "relief");
  const c3 = { nom: "C3-liste", controles: [] }; res.cas.push(c3); const L3 = await page.$$eval("#eauPoste option", e => e.map(x => x.textContent)); ok(c3, "28 : relevé de 1981-1983", L3.some(t => /^28\..*\(relevé de 1981-1983\)/.test(t))); ok(c3, "19 et 20 : carte à ouvrir", L3.filter(t => /^(19|20)\..*\(carte à ouvrir\)/.test(t)).length === 2, L3.filter(t => /\(/.test(t)).slice(-6));
  const c4 = { nom: "C4-fiches", controles: [] }; res.cas.push(c4);
  for (const s of S) { await page.evaluate(i => { document.querySelector("#goDay").value = "0"; document.querySelector("#goSpot").value = String(i); document.querySelector("#goBtn").click(); }, s.id); await sleep(400);
    const e = await page.evaluate(() => ({ plus: (document.querySelector(".fonds-plus") || {}).textContent || "", liens: [...document.querySelectorAll(".fonds-liens a")].map(a => a.href), faux: /n'a pas été mesuré/.test(document.querySelector("#sheet, .sheet, dialog")?.textContent || "") })); const att = { 1: 0, 6: 0, 8: 1, 18: 3, 19: 3, 20: 3, 28: 0 }; ok(c4, `fiche ${s.id}`, (s.id in att) === !!e.plus && e.liens.length === (att[s.id] || 0) && !e.faux, [e.plus.slice(0, 60), e.liens.length]); if (s.id === 19) { await page.evaluate(() => document.querySelector(".fonds-plus").scrollIntoView({ block: "center" })); await sleep(400); await page.screenshot({ path: `${OUT}/fiche19.png`, captureBeyondViewport: false }); } await page.evaluate(() => document.querySelector("#sheetClose").click()); }
  ok(cas, "0 erreur JS", !cas.erreurs.length, cas.erreurs);
  for (const th of ["jour", "nuit"]) { const o = await ouvrir(b, `C5-${th}`), p = o.page; await p.goto(BR, { waitUntil: "domcontentloaded" }); await p.evaluate(t => localStorage.setItem("cp_theme", JSON.stringify(t)), th); await p.reload({ waitUntil: "domcontentloaded" }); await liste(p); await sleep(8000); await bouton(p, "relief");
    for (const [n, la, lo, z] of [["grau_z16", 43.5362, 4.1345, 16], ["grau_z15", 43.5375, 4.1365, 15], ["grau_z14", 43.5310, 4.1180, 14], ["petit_rhone_z16", 43.4522, 4.3965, 16], ["thau_z12", 43.4000, 3.6100, 12], ["thau_z14", 43.4180, 3.6750, 14], ["pointe_courte_z15", 43.4142, 3.6904, 15], ["ponant_z14", 43.5610, 4.1200, 14]]) { await poser(p, la, lo, z); await pret(p); await cap(p, `${th}_${n}`); }
    ok(o.cas, "rien ne dépasse en largeur", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); ok(o.cas, "0 erreur JS", !o.cas.erreurs.length, o.cas.erreurs); await o.ctx.close(); }
  { const h = { nom: "C6-hors-reseau", controles: [] }; res.cas.push(h); await page.reload({ waitUntil: "domcontentloaded" }); await liste(page); await bouton(page, "relief"); await poser(page, 43.405, 3.625, 14, 3000); await pret(page); const cv = () => page.$$eval(".carreau-fonds canvas", e => e.length), n1 = await cv(); await sleep(1500); await page.setOfflineMode(true); await page.reload({ waitUntil: "domcontentloaded" }).catch(() => { }); ok(h, "liste affichée", await liste(page)); await bouton(page, "relief"); await poser(page, 43.405, 3.625, 14, 3000); await pret(page); const n2 = await cv(); ok(h, "fonds de Thau gardés", n1 > 0 && n2 >= n1, [n1, n2]); await poser(page, 43.5362, 4.1345, 16); ok(h, "sondes gardées", await nb() >= 6, await nb()); await page.setOfflineMode(false); await sleep(5000); ok(h, "0 erreur JS", !cas.erreurs.length, cas.erreurs); }
  await b.close(); const C = res.cas.flatMap(c => c.controles); res.bilan = `${C.filter(c => c.ok).length}/${C.length}`; fs.writeFileSync(`${OUT}/resultats.json`, JSON.stringify(res, null, 1)); console.log("BILAN", res.bilan);
})().catch(e => { console.error(e); fs.writeFileSync(`${OUT}/resultats.json`, JSON.stringify({ ...res, plantage: String(e) }, null, 1)); process.exit(1); });
