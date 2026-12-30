// Essai « Courant » (30 déc. 2026, 2e version : Shom, fleuves, graus). Chrome sans écran, VRAIES API, taille téléphone. Résultats : branche essais-courant.
//  F1 classement identique à main ; C1 flèches de mer comparées à la lecture directe du service du Shom ; C2 Maintenant / Ma sortie ; C3 embouchures
//  (sens des chenaux, vitesses recalculées à part) ; C4 hors réseau puis retour ; C5 services muets ; C6 au-delà de la prévision.
const puppeteer = require("puppeteer"), fs = require("fs");
const BR = process.env.BR || "http://localhost:8080/", MAIN = "http://localhost:8081/", OUT = process.env.OUT || "/tmp/out", LOCAL = !!process.env.LOCAL;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const res = { genere: new Date().toISOString(), cas: [] };
const ok = (c, nom, cond, d) => { c.controles.push({ nom, ok: !!cond, detail: d ?? null }); console.log(`${cond ? "OK  " : "RATÉ"} ${c.nom} — ${nom}${d != null ? " : " + JSON.stringify(d).slice(0, 300) : ""}`); };
const CO = require(process.cwd() + "/js/courant.js");
async function ouvrir(b, nom, bloque) {
  const ctx = await b.createBrowserContext(), page = await ctx.newPage(), cas = { nom, controles: [], erreurs: [], req: [] };
  await page.setViewport({ width: 412, height: 915, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  page.on("pageerror", e => cas.erreurs.push(e.message.slice(0, 300)));
  page.on("response", r => { if (r.url().includes("HYCOM3D")) cas.req.push([new Date().toISOString().slice(11, 19), r.status(), "courant"]); });
  if (LOCAL) await require(process.env.LOCAL)(page, bloque);
  else if (bloque) { await page.setRequestInterception(true); page.on("request", r => /ncwms2/.test(r.url()) ? r.abort() : r.continue()); }
  res.cas.push(cas); return { ctx, page, cas };
}
const liste = p => p.waitForFunction(() => document.querySelectorAll("#list .spot").length >= 10, { timeout: 180000, polling: 300 }).then(() => true).catch(() => false);
const vu = p => p.evaluate(() => ({ c: window.COUR_VU, age: document.querySelector("#courAge").innerText, ch: document.querySelector("#courChenaux").innerText, on: [...document.querySelectorAll("[data-cour].on")].map(x => x.dataset.cour).join(), note: !document.querySelector("#courNote").hidden, cv: !document.querySelector("#courCv").hidden }));
const fleches = (p, ms = 60000) => p.waitForFunction(() => window.COUR_VU && window.COUR_VU.vues.length > 10, { timeout: ms, polling: 300 }).then(() => true).catch(() => false);
const classement = p => p.$$eval("#list .spot", e => e.map(x => x.dataset.id + ":" + (x.innerText.match(/\d+|—/) || [""])[0]).join(","));
const fiche = async (p, id, j = 0) => { await p.evaluate((i, j) => { document.querySelector("#goDay").value = String(j); document.querySelector("#goSpot").value = String(i); document.querySelector("#goBtn").click(); }, id, j); await sleep(900); };
const haut = g => g.evaluate(() => { const b = document.querySelector("#banner"); scrollTo(0, scrollY + document.querySelector("#carteMer").getBoundingClientRect().top - document.querySelector(".top").offsetHeight - (b.hidden ? 0 : b.offsetHeight) - 6); });
const cap = async (g, n) => { await haut(g); await sleep(LOCAL ? 500 : 6000); await haut(g); await sleep(300); await g.screenshot({ path: `${OUT}/${n}.png`, captureBeyondViewport: false }); };
const zoom = async (g, sens, n) => { for (let i = 0; i < n; i++) { await g.evaluate(s => document.querySelector(`.leaflet-control-zoom-${s}`).click(), sens); await sleep(700); } };
// Lecture directe d'une valeur au service du Shom (GetFeatureInfo), indépendante du décodage des images
async function direct(c, la, lo, h) {
  const d = 0.001, L = "HYDRODYN-SURF_HYCOM3D-SURF_R2000_MEDOCNORD/" + c, u = `https://services.data.shom.fr/ncwms2/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=${L}&QUERY_LAYERS=${L}&STYLES=&CRS=CRS:84&BBOX=${lo - d},${la - d},${lo + d},${la + d}&WIDTH=3&HEIGHT=3&I=1&J=1&INFO_FORMAT=text/xml&TIME=${new Date(h).toISOString()}`;
  const t = LOCAL ? String(require("child_process").execFileSync("curl", ["-sS", "-m", "40", u])) : await (await fetch(u)).text(); return +(t.match(/<value>([^<]*)/) || [])[1];
}
async function comparer(c, n = 15) { // flèches posées au centre d'une maille
  const ex = c.vues.filter(([a, b]) => Math.abs(a * 60 - Math.round(a * 60)) < 1e-6 && Math.abs(b * 60 - Math.round(b * 60)) < 1e-6), pris = []; let pv = 0, pd = 0;
  for (let k = 0; k < Math.min(n, ex.length); k++) { const [a, b, v, d] = ex[Math.floor(k * ex.length / Math.min(n, ex.length))], u = await direct("u", a, b, c.h), w = await direct("v", a, b, c.h), V = Math.hypot(u, w) * 3.6, D = (Math.atan2(u, w) * 180 / Math.PI + 360) % 360; if (!(V >= 0)) continue; pris.push(1); pv = Math.max(pv, Math.abs(V - v)); if (V > 0.3) pd = Math.max(pd, Math.abs((D - d + 540) % 360 - 180)); }
  return { n: pris.length, ecartKmh: +pv.toFixed(3), ecartDeg: +pd.toFixed(1) };
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await puppeteer.launch({ args: ["--no-sandbox"], headless: true, ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}) });
  if (!LOCAL) {
    const A = [];
    for (let n = 1; n <= 3; n++) for (const [v, u] of (n % 2 ? [["branche", BR], ["main", MAIN]] : [["main", MAIN], ["branche", BR]])) {
      const { ctx, page, cas } = await ouvrir(b, `F1-${v}-${n}`); await page.goto(u, { waitUntil: "domcontentloaded" });
      ok(cas, "liste affichée", await liste(page)); await sleep(25000); cas.classement = await classement(page); ok(cas, "0 erreur JS", !cas.erreurs.length, cas.erreurs); A.push(cas); await ctx.close();
    }
    const cmp = { nom: "F1-comparaison", controles: [], erreurs: [] }; res.cas.push(cmp);
    for (let k = 0; k < A.length; k += 2) ok(cmp, `paire ${k / 2 + 1} : mêmes notes, même ordre`, A[k].classement === A[k + 1].classement, [A[k].classement, A[k + 1].classement]);
  }
  for (const th of ["jour", "nuit"]) {
    const { ctx, page: g, cas: k } = await ouvrir(b, `C-${th}`); await g.goto(BR, { waitUntil: "domcontentloaded" });
    await g.evaluate(t => localStorage.setItem("cp_theme", JSON.stringify(t)), th); await g.reload({ waitUntil: "domcontentloaded" });
    ok(k, "liste affichée", await liste(g)); ok(k, "flèches de mer affichées", await fleches(g)); await sleep(LOCAL ? 8000 : 15000);
    let e = await vu(g), c = await comparer(e.c); ok(k, "heure = maintenant", Math.abs(e.c.h - Date.now()) <= 45 * 60000, e.age); ok(k, `${e.c.vues.length} flèches ; valeurs = lecture directe du Shom`, c.n >= 8 && c.ecartKmh <= 0.06 && c.ecartDeg <= 8, c); await cap(g, `1_carte_${th}`);
    await zoom(g, "out", 1); e = await vu(g); ok(k, "dézoomé : flèches là", e.c.vues.length > 20, e.c.vues.length); await cap(g, `2_dezoom_${th}`); await zoom(g, "in", 1);
    const jour = n => g.evaluate(n => { const s = document.querySelector("#pDay"); s.value = n; s.dispatchEvent(new Event("change", { bubbles: true })); s.dispatchEvent(new Event("input", { bubbles: true })); }, String(n));
    await jour(4); await sleep(1000); await g.evaluate(() => document.querySelector("#courSortie").click()); await sleep(6000); e = await vu(g); const so = await g.$eval("#courSortie", x => x.innerText);
    c = await comparer(e.c, 10); ok(k, "Ma sortie dans 4 jours : bonne heure, bonnes valeurs", e.on === "sortie" && e.age.includes(so.match(/\((.*)\)/)[1]) && c.n >= 6 && c.ecartKmh <= 0.06, [so, e.age, c]); await cap(g, `3_sortie_${th}`);
    await jour(5); await sleep(5000); e = await vu(g); ok(k, "dans 5 jours, hors prévision : le dit, pas de fausse flèche", (!e.c.vues.length && /pas encore prévu|pas reçu/.test(e.age)) || (e.c.vues.length && e.age.includes((await g.$eval("#courSortie", x => x.innerText)).match(/\((.*)\)/)[1])), e.age);
    await g.evaluate(() => document.querySelector('[data-cour="now"]').click());
    // Embouchures
    const fl = await g.evaluate(() => JSON.parse(localStorage.getItem("cp_flow") || "null")), caps = { 1: [150, 170], 12: [100, 145], 26: [178, 190], 27: [160, 195] };
    for (const id of [1, 12, 26, 27, 6, 8, 13, 23]) {
      await fiche(g, id, 0); const l = await g.$eval("#courLigne", x => x.innerText), CH = CO.CHENAUX[id];
      if (CH.type === "fleuve" && fl && fl.rivers[CH.q]) { const Q = fl.rivers[CH.q].pts.at(-1)[1] * (id === 1 ? 0.1 : 1), v = Q / (CH.l * CH.p[1]) * 3.6, x = v.toFixed(1).replace(".", ","); ok(k, `fiche ${id} : vitesse du fleuve = débit ÷ section`, l.includes(x) && l.includes(`${Math.round(Q)} m³/s`), [l, v]); }
      else ok(k, `fiche ${id} : chenal décrit`, l.includes(CH.nom) && !/undefined|NaN/.test(l), l);
      await g.evaluate(() => document.querySelector("#sheetClose").click()); await sleep(500); while (await g.evaluate(() => { const z = document.querySelector(".leaflet-proxy"); const m = z && z.style.transform.match(/scale\(([\d.]+)\)/); return m ? Math.log2(+m[1]) + 1 : 0; }) < 14) await zoom(g, "in", 1);
      await sleep(600); e = await vu(g); const o = e.c.orange.filter(q => +q[0] === id); ok(k, `carte ${id} : flèches du chenal${caps[id] ? " vers la mer" : ""}, et mer à côté`, o.length && (!caps[id] || o.every(q => q[1] === "sort" && q[2] >= caps[id][0] - 25 && q[2] <= caps[id][1] + 25)) && e.c.vues.length > 0, [o.slice(0, 3), e.c.vues.length, e.ch]);
      if (id === 1 || id === 6 || (th === "jour" && [12, 27].includes(id))) await cap(g, `4_embouchure${id}_${th}`); for (let q = 0; q < 1; q++) await zoom(g, "out", 4);
    }
    await fiche(g, 18); ok(k, "fiche 18 (étang) : pas de courant de mer", !/en mer/.test(await g.$eval("#courLigne", x => x.innerText))); await fiche(g, 1); await g.evaluate(() => document.querySelector("#reliefBtn").click()); await sleep(3500); await cap(g, `5_fonds_${th}`);
    await g.evaluate(() => document.querySelector('[data-eau="carte"]').click()); await g.evaluate(() => document.querySelector("#courBtn").click()); await sleep(400); e = await vu(g); ok(k, "bouton coupé : plus rien", !e.cv && !e.note, e);
    await g.reload({ waitUntil: "domcontentloaded" }); await liste(g); await sleep(3000); e = await vu(g); ok(k, "choix gardé après réouverture", !e.cv && !e.note); await g.evaluate(() => document.querySelector("#courBtn").click()); ok(k, "rallumé", await fleches(g, 8000));
    if (!LOCAL && th === "jour") {
      await sleep(12000); await g.setOfflineMode(true); await g.reload({ waitUntil: "domcontentloaded" }); ok(k, "hors réseau : flèches gardées", await fleches(g, 20000)); await cap(g, "6_hors_reseau"); await g.setOfflineMode(false); await sleep(9000);
      e = await vu(g); ok(k, "retour du réseau : flèches là", e.c.vues.length > 10, e.age);
    }
    const poids = await g.evaluate(() => (localStorage.getItem("cp_courant2") || "").length); ok(k, "0 erreur JS", !k.erreurs.length, k.erreurs); ok(k, "place prise dans le téléphone < 200 Ko", poids > 0 && poids < 200000, poids); await ctx.close();
  }
  const { page: g, cas: k } = await ouvrir(b, "C5-muet", true); await g.goto(BR, { waitUntil: "domcontentloaded" }); ok(k, "service du Shom muet : l'appli s'affiche", await liste(g)); await sleep(3000);
  const e = await vu(g); ok(k, "et le dit", !e.c.vues.length && /pas reçu/.test(e.age), e.age); ok(k, "0 erreur JS", !k.erreurs.length, k.erreurs);
  await b.close();
  const t = res.cas.flatMap(c => c.controles), n = t.filter(x => x.ok).length; res.bilan = `${n}/${t.length}`; fs.writeFileSync(`${OUT}/resultats.json`, JSON.stringify(res, null, 1)); console.log(res.bilan); process.exit(n === t.length ? 0 : 1);
})();
