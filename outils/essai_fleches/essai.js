// Essai « flèches en mer, couleurs de la carte » (30 déc. 2026) : Chrome sans écran, taille téléphone, VRAIES API. Résultats : essais-fleches-couleurs/<passage>/, jamais dans donnees.
//  F1 flèches relevées sur les 29 postes à 8 zooms (branche, et main v38 comme témoin), contrôlées ensuite par terre.py ; F2 mêmes emplacements d'un zoom à l'autre ;
//  F3 zoom à deux doigts et bouton + : la flèche reste sur son point ; F4 couleurs du fond de carte ; F5 classement identique à main ; F6 images ; F7 hors réseau.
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
  // F1 : relevé des flèches dessinées
  const releve = {}; let P1;
  for (const [v, u] of [["main", MAIN], ["branche", BR]]) {
    const o = await ouvrir(b, `F1-${v}`), p = o.page; await p.goto(u, { waitUntil: "domcontentloaded" }); await liste(p); await sleep(L0 ? 1500 : 15000); ok(o.cas, "courant du Shom reçu", await courant(p)); releve[v] = [];
    for (const s of S) for (const z of [10, 11, 12, 13, 14, 15, 16, 17]) { await poser(p, s.lat, s.lon, z, 60); releve[v].push(await p.evaluate((id, z) => ({ id, z, h: COUR_VU.h, vues: COUR_VU.vues, orange: COUR_VU.orange }), s.id, z)); }
    const nb = z => releve[v].filter(r => r.z === z).reduce((s, r) => s + r.vues.length, 0); ok(o.cas, "flèches relevées", nb(13) > 100, Object.fromEntries([10, 11, 12, 13, 14, 15, 16, 17].map(z => [z, nb(z)]))); ok(o.cas, "0 erreur JS", !o.cas.erreurs.length, o.cas.erreurs);
    if (v === "branche") P1 = o; else await o.ctx.close();
  }
  fs.writeFileSync(`${OUT}/fleches.json`, JSON.stringify(releve));
  // F2 : chaque flèche vue à un zoom se retrouve au même endroit, même vitesse et même sens, au zoom suivant (dans la partie commune de l'écran)
  const { page, cas } = P1, f2 = { nom: "F2-emplacements", controles: [] }; res.cas.push(f2);
  for (const z of [12, 13, 14, 15, 16]) {
    let n = 0, perdues = 0, autres = 0; const cle = q => `${q[0].toFixed(5)},${q[1].toFixed(5)}`;
    for (const s of S) { const a = releve.branche.find(r => r.id === s.id && r.z === z), c = releve.branche.find(r => r.id === s.id && r.z === z + 1); if (a.h !== c.h) continue; const mpp = 113655 / 2 ** (z + 1), M = new Map(c.vues.map(q => [cle(q), q]));
      for (const q of a.vues) { if (Math.abs(q[0] - s.lat) * 111320 > 150 * mpp || Math.abs(q[1] - s.lon) * 80800 > 150 * mpp) continue; n++; const r = M.get(cle(q)); if (!r) perdues++; else if (r[2] !== q[2] || r[3] !== q[3]) autres++; }
      if (z >= 15) for (const q of c.vues) if (!a.vues.some(r => cle(r) === cle(q))) { const g = [q[0] * 480, q[1] * 480]; if (g.some(v => Math.abs(v - Math.round(v)) > 1e-6)) autres++; } }
    ok(f2, `zoom ${z} → ${z + 1} : mêmes points, même flèche`, n && !perdues && !autres, { n, perdues, autres });
  }
  // F3 : zoom à deux doigts, puis bouton +
  const f3 = { nom: "F3-pendant-le-zoom", controles: [] }; res.cas.push(f3);
  await poser(page, 43.4380, 4.3950, 13, 1500); await haut(page); await sleep(500);
  const prep = () => page.evaluate(() => { const c = document.querySelector("#courCv").getBoundingClientRect(), v = COUR_VU.vues, k = v[Math.floor(v.length / 2)], p = __map.project([k[0], k[1]]).subtract(__map.getPixelOrigin().subtract(__map._getMapPanePos())); window.__t = { k, x: p.x + 80, y: p.y + 80, w: c.width }; return { k, w: c.width, z: __map.getZoom() }; });
  const ecart = () => page.evaluate(() => { const c = document.querySelector("#courCv").getBoundingClientRect(), m = document.querySelector("#map").getBoundingClientRect(), t = window.__t, e = c.width / t.w, p = __map.project([t.k[0], t.k[1]]).subtract(__map.getPixelOrigin().subtract(__map._getMapPanePos())); return { px: +Math.hypot(c.x + t.x * e - m.x - p.x, c.y + t.y * e - m.y - p.y).toFixed(1), echelle: +e.toFixed(2), z: +__map.getZoom().toFixed(2), visible: getComputedStyle(document.querySelector("#courCv")).visibility }; });
  const av = await prep(), r = await page.$eval("#map", e => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }), c = await page.createCDPSession(), t = (type, d) => c.send("Input.dispatchTouchEvent", { type, touchPoints: d ? [{ x: r.x - d, y: r.y - d / 2, id: 0 }, { x: r.x + d, y: r.y + d / 2, id: 1 }] : [] });
  const suivi = []; await t("touchStart", 40); for (let k = 1; k <= 10; k++) { await t("touchMove", 40 + 7 * k); await sleep(60); suivi.push(await ecart()); if (k === 8) await page.screenshot({ path: `${OUT}/pendant_zoom.png`, captureBeyondViewport: false }); } await t("touchEnd");
  ok(f3, "à deux doigts : l'écart entre la flèche et son point reste sous 2 pixels", suivi.some(s => s.echelle > 1.3) && suivi.every(s => s.px < 2 && s.visible === "visible"), { avant: av, suivi: suivi.map(s => [s.z, s.echelle, s.px]) });
  await sleep(1500); const ap = await page.evaluate(k => { const q = COUR_VU.vues.find(q => Math.abs(q[0] - k[0]) < 1e-7 && Math.abs(q[1] - k[1]) < 1e-7), c = document.querySelector("#courCv"); return { retrouvee: !!q, z: __map.getZoom(), transform: c.style.transform }; }, av.k); ok(f3, "après le geste : même flèche, au même point", ap.retrouvee && !/scale\((?!1\))/.test(ap.transform), ap);
  await poser(page, 43.4380, 4.3950, 13, 1200); await prep(); await page.evaluate(() => __map.once("zoomanim", () => { const c = document.querySelector("#courCv"); requestAnimationFrame(() => { window.__fin = c.style.transform; }); })); await page.evaluate(() => document.querySelector(".leaflet-control-zoom-in").click()); await sleep(1500);
  const f = await page.evaluate(() => window.__fin); ok(f3, "bouton + : le canvas est agrandi avec la carte", /scale\(2\)/.test(f || ""), f);
  // Zones loup, gros plan : rien ne bouge non plus quand on déplace la carte
  await bouton(page, "loup"); await poser(page, 43.4495, 4.3978, 15, 1200); const a1 = await page.evaluate(() => COUR_VU.vues.map(q => `${q[0].toFixed(5)},${q[1].toFixed(5)}`)); await page.evaluate(() => __map.panBy([37, 23], { animate: false })); await sleep(700); const a2 = await page.evaluate(() => COUR_VU.vues.map(q => `${q[0].toFixed(5)},${q[1].toFixed(5)}`)); ok(f3, "carte déplacée : mêmes emplacements", a1.length && a1.filter(q => a2.includes(q)).length >= a1.length * 0.7, [a1.length, a2.length, a1.filter(q => a2.includes(q)).length]);
  // F4 : couleurs
  const f4 = { nom: "F4-couleurs", controles: [] }; res.cas.push(f4);
  for (const w of ["carte", "relief", "loup"]) { await bouton(page, w); const e = await page.evaluate(() => [...document.querySelectorAll(".leaflet-tile-pane > .leaflet-layer")].map(e => [e.className.replace("leaflet-layer", "").trim(), getComputedStyle(e).filter])); ok(f4, `vue ${w} : aucun fond de carte grisé`, e.length && e.every(x => !/grayscale/.test(x[1])), e); }
  await page.evaluate(() => document.querySelector("#peche-proBtn").click()); await bouton(page, "relief"); const pp = await page.evaluate(() => [...document.querySelectorAll(".leaflet-tile-pane > .leaflet-layer")].map(e => getComputedStyle(e).filter)); ok(f4, "« Bateaux de pêche » en couleur", pp.every(x => !/grayscale/.test(x)), pp); await cap(page, "bateaux_fonds"); await page.evaluate(() => document.querySelector("#peche-proBtn").click());
  const txt = [["au large", 43.40, 4.20], ["terre, Saintes-Maries", 43.4560, 4.4200], ["lit du Petit Rhône", 43.4530, 4.3962], ["port du Grau-du-Roi", 43.5367, 4.1360]], f6 = { nom: "F6-toucher", controles: [] }; res.cas.push(f6); await bouton(page, "carte");
  for (const [n, la, lo] of txt) { await poser(page, la, lo, 15); await page.evaluate(() => { __map.closePopup(); __map.fire("click", { latlng: __map.getCenter() }); }); await sleep(L0 ? 1500 : 6000); const q = await page.$$eval(".leaflet-popup-content", e => e.map(x => x.innerText).join("|")); ok(f6, `toucher ${n} : ${n === "au large" ? "courant donné" : "pas de courant"}`, /Courant/.test(q) === (n === "au large"), q); await page.evaluate(() => __map.closePopup()); }
  // F8 : fiche, photo nette ouverte d'office quand elle existe, vue large fermée mais accessible
  if (!L0) {
    const f8 = { nom: "F8-photos", controles: [] }; res.cas.push(f8); const J = await (await fetch("https://raw.githubusercontent.com/nicolasbonini1-commits/Carte-peche/photos/photos.json")).json(); let avecPhoto = 0;
    const limite = new Date().setHours(0, 0, 0, 0) - 5 * 86400000 - 3600000;
    for (const s of S) {
      await page.evaluate(i => { document.querySelector("#goDay").value = "0"; document.querySelector("#goSpot").value = String(i); document.querySelector("#goBtn").click(); }, s.id); await sleep(500);
      const attendu = (J.postes[String(s.id)] || []).some(p => new Date(p.date).setHours(0, 0, 0, 0) >= limite), e = await page.evaluate(() => { const n = document.querySelector("details.photos.nette"), l = [...document.querySelectorAll("details.photos")].find(d => /Panaches au large/.test(d.textContent)); return { nette: n ? n.open : null, large: l ? l.open : null, haut: n ? n.offsetHeight : 0 }; }); avecPhoto += attendu;
      ok(f8, `poste ${s.id} : ${attendu ? "photo nette ouverte" : "pas de photo nette"}, vue large fermée`, e.nette === (attendu ? true : null) && e.large === false, e);
      if (s.id === 1) { const im = await page.evaluate(async () => { const n = document.querySelector("details.photos.nette img"); if (!n) return null; n.scrollIntoView({ block: "center" }); for (let k = 0; k < 50 && !(n.complete && n.naturalWidth); k++) await new Promise(r => setTimeout(r, 200)); return n.naturalWidth; }); ok(f8, "poste 1 : l'image nette s'affiche", !attendu || im > 0, im); await page.screenshot({ path: `${OUT}/fiche1_photo.png`, captureBeyondViewport: false });
        ok(f8, "vue large : s'ouvre au toucher", await page.evaluate(() => { const l = [...document.querySelectorAll("details.photos")].find(d => /Panaches au large/.test(d.textContent)); l.querySelector("summary").click(); const o = l.open; l.querySelector("summary").click(); return o; })); }
      await page.evaluate(() => document.querySelector("#sheetClose").click());
    } ok(f8, "postes avec une photo nette", avecPhoto > 0, avecPhoto);
  }
  ok(cas, "0 erreur JS", !cas.erreurs.length, cas.erreurs);
  for (const th of ["jour", "nuit"]) {
    const o = await ouvrir(b, `F6-${th}`), p = o.page; await p.goto(BR, { waitUntil: "domcontentloaded" }); await p.evaluate(t => localStorage.setItem("cp_theme", JSON.stringify(t)), th); await p.reload({ waitUntil: "domcontentloaded" }); await liste(p); await sleep(L0 ? 1500 : 12000); ok(o.cas, "courant reçu", await courant(p));
    for (const [n, w, la, lo, z] of [["petit_rhone_loup_z14", "loup", 43.4490, 4.3985, 14], ["petit_rhone_loup_z15", "loup", 43.4490, 4.3985, 15], ["petit_rhone_loup_z16", "loup", 43.4490, 4.3985, 16], ["petit_rhone_fonds_z13", "relief", 43.4490, 4.3985, 13], ["grau_fonds_z14", "relief", 43.5330, 4.1290, 14], ["palavas_fonds_z15", "relief", 43.5250, 3.9330, 15], ["sete_fonds_z13", "relief", 43.3950, 3.7000, 13], ["cote_carte_z10", "carte", 43.45, 4.10, 10], ["espiguette_carte_z12", "carte", 43.49, 4.12, 12]]) { await bouton(p, w); await poser(p, la, lo, z); await cap(p, `${th}_${n}`); }
    ok(o.cas, "rien ne dépasse en largeur", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); ok(o.cas, "0 erreur JS", !o.cas.erreurs.length, o.cas.erreurs); await o.ctx.close();
  }
  if (!L0) { const h = { nom: "F7-hors-reseau", controles: [] }; res.cas.push(h); await poser(page, 43.4380, 4.3950, 14, 3000); const n1 = await page.evaluate(() => COUR_VU.vues.length); await page.reload({ waitUntil: "domcontentloaded" }); await liste(page); await sleep(4000); await page.setOfflineMode(true); await page.reload({ waitUntil: "domcontentloaded" }).catch(() => { }); ok(h, "hors réseau : liste affichée", await liste(page)); await sleep(3000); await poser(page, 43.4380, 4.3950, 14, 2000); const n2 = await page.evaluate(() => window.COUR_VU ? COUR_VU.vues.length : 0); ok(h, "hors réseau : mêmes flèches", n1 && n1 === n2, [n1, n2]); await page.setOfflineMode(false); await sleep(8000); ok(h, "retour du réseau : 0 erreur JS", !cas.erreurs.length, cas.erreurs); }
  await b.close(); const C = res.cas.flatMap(c => c.controles); res.bilan = `${C.filter(c => c.ok).length}/${C.length}`; fs.writeFileSync(`${OUT}/resultats.json`, JSON.stringify(res, null, 1)); console.log("BILAN", res.bilan);
})().catch(e => { console.error(e); fs.writeFileSync(`${OUT}/resultats.json`, JSON.stringify({ ...res, plantage: String(e) }, null, 1)); process.exit(1); });
