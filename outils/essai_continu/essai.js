// Essai « fonds continus » (30 déc. 2026) : Chrome sans écran, VRAIES API, taille téléphone. Résultats : essais-fonds-continus/<passage>/, jamais dans donnees.
//  G1 classement identique à main ; G2 fiche puis bouton Fonds / Zones loup = même poste, pour les 29 ; G3 sans fiche, la carte ne bouge pas ;
//  G4 carreaux complets et sans joint ; G5 fond au toucher hors des postes ; G6 images jour, nuit, satellite ; G7 vitesse, processeur ralenti 4 fois ; G8 hors réseau, retour.
const puppeteer = require("puppeteer"), fs = require("fs");
const BR = process.env.BR || "http://localhost:8080/", MAIN = "http://localhost:8081/", OUT = "/tmp/out", sleep = ms => new Promise(r => setTimeout(r, ms));
const res = { genere: new Date().toISOString(), cas: [] };
const ok = (c, nom, cond, d) => { c.controles.push({ nom, ok: !!cond, detail: d ?? null }); console.log(`${cond ? "OK  " : "RATÉ"} ${c.nom} — ${nom}${d != null ? " : " + JSON.stringify(d).slice(0, 260) : ""}`); };
async function ouvrir(b, nom) {
  const ctx = await b.createBrowserContext(), page = await ctx.newPage(), cas = { nom, controles: [], erreurs: [], ombrage: 0, rates: [] };
  await page.setViewport({ width: 412, height: 915, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  // Accès à la carte Leaflet depuis l'essai seulement (l'appli ne l'expose pas)
  await page.evaluateOnNewDocument(() => { let l; Object.defineProperty(window, "L", { configurable: true, get: () => l, set: v => { l = v; if (v && v.Map) v.Map.addInitHook(function () { window.__map = this; }); } }); });
  page.on("pageerror", e => cas.erreurs.push(e.message.slice(0, 300)));
  page.on("response", r => { if (/LITTO3D|L3D_MAR/.test(r.url())) cas.ombrage++; if (r.url().includes("/fonds/") && !r.ok()) cas.rates.push(r.url()); });
  res.cas.push(cas); return { ctx, page, cas };
}
const liste = p => p.waitForFunction(() => document.querySelectorAll("#list .spot").length >= 10, { timeout: 180000, polling: 300 }).then(() => true).catch(() => false);
const classement = p => p.$$eval("#list .spot", e => e.map(x => x.dataset.id + ":" + (x.innerText.match(/\d+|—/) || [""])[0]).join(","));
const fiche = async (p, id) => { await p.evaluate(i => { document.querySelector("#goDay").value = "0"; document.querySelector("#goSpot").value = String(i); document.querySelector("#goBtn").click(); }, id); await sleep(500); };
const fermer = p => p.evaluate(() => document.querySelector("#sheetClose").click());
const bouton = async (p, w) => { await p.evaluate(w => document.querySelector(`[data-eau="${w}"]`).click(), w); await sleep(1200); };
const etat = p => p.evaluate(() => { const c = __map.getCenter(); return { lat: c.lat, lon: c.lng, z: __map.getZoom(), poste: document.querySelector("#eauPoste").value, note: document.querySelector("#eauVide").hidden ? "" : document.querySelector("#eauVide").textContent, vue: [...document.querySelectorAll("[data-eau].on")].map(x => x.dataset.eau).join() }; });
const poser = async (p, lat, lon, z) => { await p.evaluate((a, o, z) => __map.setView([a, o], z, { animate: false }), lat, lon, z); await sleep(900); };
const m = (a, b) => Math.hypot((a.lat - b.lat) * 111320, (a.lon - b.lon) * 80700);
const pret = p => p.waitForFunction(() => !document.querySelector(".relief-bande .leaflet-tile:not(.leaflet-tile-loaded)"), { timeout: 20000 }).then(() => true).catch(() => false);
const haut = p => p.evaluate(() => { const b = document.querySelector("#banner"); scrollTo(0, scrollY + document.querySelector("#carteMer").getBoundingClientRect().top - document.querySelector(".top").offsetHeight - (b.hidden ? 0 : b.offsetHeight) - 6); });
const cap = async (p, n) => { await haut(p); await pret(p); await sleep(3500); await haut(p); await p.screenshot({ path: `${OUT}/${n}.png`, captureBeyondViewport: false }); };
(async () => {
  global.window = {}; for (const f of ["spots", "fonds", "zones"]) require(process.cwd() + `/js/${f}.js`);
  const S = window.SPOTS, F = window.FONDS, Z = window.ZONES, lieu = s => F[s.id].pt ? { lat: F[s.id].pt[0], lon: F[s.id].pt[1] } : { lat: s.lat, lon: s.lon };
  const b = await puppeteer.launch({ args: ["--no-sandbox"], headless: true }), A = [];
  for (let n = 1; n <= 3; n++) for (const [v, u] of (n % 2 ? [["branche", BR], ["main", MAIN]] : [["main", MAIN], ["branche", BR]])) {
    const { ctx, page, cas } = await ouvrir(b, `G1-${v}-${n}`); await page.goto(u, { waitUntil: "domcontentloaded" }); ok(cas, "liste affichée", await liste(page)); await sleep(25000); cas.classement = await classement(page); ok(cas, "0 erreur JS", !cas.erreurs.length, cas.erreurs); A.push(cas); await ctx.close();
  }
  const cmp = { nom: "G1-comparaison", controles: [] }; res.cas.push(cmp);
  for (let k = 0; k < A.length; k += 2) ok(cmp, `paire ${k / 2 + 1} : mêmes notes, même ordre`, A[k].classement === A[k + 1].classement, [A[k].classement, A[k + 1].classement]);
  const { page, cas } = await ouvrir(b, "G2-meme-poste"); await page.goto(BR, { waitUntil: "domcontentloaded" }); ok(cas, "liste affichée", await liste(page)); await sleep(20000);
  // G2 : carte de loin, puis fiche fermée, puis bouton. Départ : la carte est posée AILLEURS (Carnon), comme dans le défaut signalé.
  for (const w of ["relief", "loup"]) for (const s of S) {
    await bouton(page, "carte"); await poser(page, 43.5399, 3.9772, s.id % 2 ? 10 : 15); await fiche(page, s.id); await fermer(page); await bouton(page, w);
    const e = await etat(page), d = m(e, lieu(s)), sans = w === "relief" ? F[s.id].sans : Z[s.id].sans;
    ok(cas, `${w} après la fiche ${s.id}`, e.vue === w && e.poste === String(s.id) && d < 30 && (sans ? e.note.includes(sans) : !e.note), { m: Math.round(d), poste: e.poste, note: e.note });
  }
  // G3 : sans fiche ouverte depuis, la carte reste où elle est
  const r = { nom: "G3-sur-place", controles: [] }; res.cas.push(r);
  for (const [n, la, lo, z] of [["passe du Ponant", 43.5535, 4.0995, 15], ["étang du Ponant", 43.5640, 4.1100, 15], ["Ponant de plus loin", 43.5560, 4.1000, 13], ["entre deux postes, Petit Travers", 43.5560, 4.0500, 15], ["Petit Rhône", 43.4470, 4.4010, 14], ["port de Sète", 43.4050, 3.7200, 14], ["toute la côte", 43.50, 4.10, 10]]) for (const w of ["relief", "loup"]) {
    await bouton(page, "carte"); await poser(page, la, lo, z); const a = await etat(page); await bouton(page, w); const e = await etat(page); ok(r, `${n} (zoom ${z}) → ${w} : la carte ne bouge pas`, m(a, e) < 2 && a.z === e.z && e.vue === w, { m: Math.round(m(a, e)), z: e.z, poste: e.poste, note: e.note });
  }
  { // fiche 11 ouverte puis fermée, la carte montre le Ponant ; un vrai glissement du doigt doit suffire à oublier la fiche
    await bouton(page, "carte"); await poser(page, 43.5535, 4.0995, 15); await fiche(page, 11); await fermer(page); /* ouvrir une fiche place la carte sur le poste : on la remet au Ponant */ await poser(page, 43.5535, 4.0995, 15); await haut(page); await sleep(800); const suivi = [await etat(page)];
    const x = await page.$eval("#map", e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }), X = x.x + x.w / 2, Y = x.y + x.h * 0.7, c = await page.createCDPSession(), t = (type, X, Y) => c.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: X, y: Y }] });
    await page.screenshot({ path: `${OUT}/glisser_avant.png`, captureBeyondViewport: false });
    await t("touchStart", X, Y); for (let k = 1; k <= 8; k++) { await t("touchMove", X + 5 * k, Y - 4 * k); await sleep(40); } await t("touchEnd"); await sleep(1500); const a = await etat(page); suivi.push(a);
    await bouton(page, "relief"); const e = await etat(page); suivi.push(e); await page.screenshot({ path: `${OUT}/glisser_apres.png`, captureBeyondViewport: false });
    ok(r, "fiche 11, puis carte bougée au doigt au Ponant : reste au Ponant", m(suivi[0], a) > 20 && m(a, e) < 2 && e.poste === "8", { x, suivi: suivi.map(q => [q.lat.toFixed(4), q.lon.toFixed(4), q.z, q.poste]) }); }
  // G4 : tous les carreaux attendus sont peints, et rien ne saute d'un carreau à l'autre
  const g = { nom: "G4-continuite", controles: [] }; res.cas.push(g);
  for (const s of S) for (const z of [16, 14]) {
    await poser(page, lieu(s).lat, lieu(s).lon, z); const fin = await pret(page);
    const q = await page.evaluate(() => { // écart de couleur moyen entre points voisins, au joint des carreaux et juste à côté
      const T = {}; document.querySelectorAll(".relief-bande .leaflet-tile").forEach(t => { const c = t.querySelector("canvas"), p = L.DomUtil.getPosition(t); if (c) T[`${p.x},${p.y}`] = c.getContext("2d").getImageData(0, 0, 256, 256).data; });
      const ec = (a, i, b, j) => a[i + 3] && b[j + 3] ? Math.abs(a[i] - b[j]) + Math.abs(a[i + 1] - b[j + 1]) + Math.abs(a[i + 2] - b[j + 2]) : null; let J = 0, nj = 0, V = 0, nv = 0, u = 0;
      const add = (v, joint) => { if (v == null) { if (joint) u++; return; } if (joint) { J += v; nj++; } else { V += v; nv++; } };
      for (const k in T) { const [x, y] = k.split(",").map(Number), a = T[k], d = T[`${x + 256},${y}`], h = T[`${x},${y + 256}`]; for (let n = 0; n < 256; n++) { const i = 4 * (n * 256 + 255), l = 4 * (255 * 256 + n); if (d) { add(ec(a, i, d, 4 * n * 256), 1); add(ec(a, i - 4, a, i), 0); } if (h) { add(ec(a, l, h, 4 * n), 1); add(ec(a, l - 1024, a, l), 0); } } }
      return { carreaux: Object.keys(T).length, joint: +(J / (nj || 1)).toFixed(1), voisin: +(V / (nv || 1)).toFixed(1), n: nj };
    });
    ok(g, `poste ${s.id}, zoom ${z} : pas de joint`, fin && (q.n < 60 || q.joint <= q.voisin * 1.35 + 2), q);
  }
  ok(g, "plus d'image pâle du Shom, aucun carreau manquant", !cas.ombrage && !cas.rates.length, [cas.ombrage, cas.rates.slice(0, 3)]);
  const t = { nom: "G5-toucher", controles: [] }; res.cas.push(t);
  for (const [n, la, lo] of [["entre Carnon et Palavas", 43.5290, 3.9560], ["devant l'Espiguette", 43.4790, 4.1340], ["entre Marseillan et Sète", 43.3420, 3.5900]]) {
    await bouton(page, "relief"); await poser(page, la, lo, 15); await pret(page); await page.evaluate(() => { __map.closePopup(); __map.fire("click", { latlng: __map.getCenter() }); }); await sleep(800);
    const p = await page.$$eval(".leaflet-popup-content", e => e.map(x => x.innerText).join("|")); ok(t, `${n} : fond du Shom`, /Fond (≈ \d+,\d|de plus de 12) m/.test(p), p);
  }
  ok(cas, "0 erreur JS", !cas.erreurs.length, cas.erreurs);
  for (const th of ["jour", "nuit"]) {
    const o = await ouvrir(b, `G6-${th}`), p = o.page; await p.goto(BR, { waitUntil: "domcontentloaded" }); await p.evaluate(t => localStorage.setItem("cp_theme", JSON.stringify(t)), th); await p.reload({ waitUntil: "domcontentloaded" }); ok(o.cas, "liste affichée", await liste(p)); await sleep(8000);
    await bouton(p, "relief"); await cap(p, `${th}_cote`);
    for (const id of [1, 21, 22, 8, 19]) { await fiche(p, id); await fermer(p); await bouton(p, "relief"); await cap(p, `${th}_poste${id}`); }
    await poser(p, 43.447, 4.4018, 14); await cap(p, `${th}_petit_rhone_z14`); await poser(p, 43.5399, 3.9772, 13); await cap(p, `${th}_carnon_z13`);
    await p.evaluate(() => document.querySelector("#satBtn").click()); for (const [n, id, z] of [["1", 1, 15], ["21", 21, 16], ["22", 22, 15]]) { await poser(p, F[id].pt[0], F[id].pt[1], z); await cap(p, `${th}_satellite_${n}`); }
    await bouton(p, "loup"); await cap(p, `${th}_loup22`); ok(o.cas, "rien ne dépasse en largeur", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); ok(o.cas, "0 erreur JS", !o.cas.erreurs.length, o.cas.erreurs); await o.ctx.close();
  }
  const v = { nom: "G7-vitesse", controles: [] }; res.cas.push(v); await bouton(page, "relief"); await page.emulateCPUThrottling(4); const T = [];
  for (const id of [2, 9, 13, 24]) { const l = lieu(S.find(s => s.id === id)); const d = Date.now(); await page.evaluate((a, o) => __map.setView([a, o], 16, { animate: false }), l.lat, l.lon); await sleep(50); await pret(page); T.push(Date.now() - d); } await page.emulateCPUThrottling(1); ok(v, "carte repeinte en moins de 3 s", Math.max(...T) < 3000, T);
  const h = { nom: "G8-hors-reseau", controles: [], erreurs: cas.erreurs }; res.cas.push(h);
  await page.reload({ waitUntil: "domcontentloaded" }); await liste(page); ok(h, "vue Fonds gardée", (await etat(page)).vue === "relief");
  await fiche(page, 1); await fermer(page); await bouton(page, "relief"); await pret(page); await sleep(2500); const nb = () => page.$$eval(".carreau-fonds canvas", e => e.length), av = await nb();
  await page.setOfflineMode(true); await page.reload({ waitUntil: "domcontentloaded" }).catch(() => { }); ok(h, "hors réseau : liste affichée", await liste(page)); await fiche(page, 1); await fermer(page); await bouton(page, "relief"); await pret(page); const ap = await nb(); ok(h, "hors réseau : fonds déjà vus affichés", ap >= av && ap > 0, [av, ap]); await cap(page, "hors_reseau");
  await poser(page, 43.2800, 3.4430, 16); await sleep(2000); await page.setOfflineMode(false); const rv = await page.waitForFunction(() => document.querySelectorAll(".carreau-fonds canvas").length >= 4, { timeout: 60000 }).then(() => true).catch(() => false); ok(h, "retour du réseau : les fonds jamais vus arrivent seuls", rv, await nb());
  ok(h, "0 erreur JS", !h.erreurs.length, h.erreurs);
  await b.close(); const C = res.cas.flatMap(c => c.controles); res.bilan = `${C.filter(c => c.ok).length}/${C.length}`; fs.writeFileSync(`${OUT}/resultats.json`, JSON.stringify(res, null, 1)); console.log("BILAN", res.bilan);
})().catch(e => { console.error(e); fs.writeFileSync(`${OUT}/resultats.json`, JSON.stringify({ ...res, plantage: String(e) }, null, 1)); process.exit(1); });
