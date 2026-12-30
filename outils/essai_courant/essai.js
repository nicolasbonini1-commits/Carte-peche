// Essai « Courant » (30 déc. 2026). Chrome sans écran, VRAIES API, taille téléphone. Résultats : branche essais-courant, un dossier par passage.
//  F1 classement identique à main (3 paires, ordre alterné) ; C1 flèches : nombre, sens et vitesse comparés à une lecture à part de l'API ;
//  C2 Maintenant / Ma sortie, bouton coupé et gardé ; C3 pastille de près, ligne de la fiche ; C4 hors réseau puis retour ; C5 service du courant muet.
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
  page.on("response", r => { if (r.url().includes("ocean_current") || r.url().includes("meteofrance_currents")) cas.req.push([new Date().toISOString().slice(11, 19), r.status(), r.url().includes("meta") ? "meta" : "courant"]); });
  if (LOCAL) await require(process.env.LOCAL)(page, bloque);
  else if (bloque) { await page.setRequestInterception(true); page.on("request", r => /ocean_current|meteofrance_currents/.test(r.url()) ? r.abort() : r.continue()); }
  res.cas.push(cas); return { ctx, page, cas };
}
const liste = p => p.waitForFunction(() => document.querySelectorAll("#list .spot").length >= 10, { timeout: 180000, polling: 300 }).then(() => true).catch(() => false);
const fleches = (p, n = 1, ms = 90000) => p.waitForFunction(n => document.querySelectorAll(".cour-pt").length >= n, { timeout: ms, polling: 300 }, n).then(() => true).catch(() => false);
const classement = p => p.$$eval("#list .spot", e => e.map(x => x.dataset.id + ":" + (x.innerText.match(/\d+|—/) || [""])[0]).join(","));
const fiche = async (p, id, j = 0) => { await p.evaluate((i, j) => { document.querySelector("#goDay").value = String(j); document.querySelector("#goSpot").value = String(i); document.querySelector("#goBtn").click(); }, id, j); await sleep(900); };
const haut = g => g.evaluate(() => { const b = document.querySelector("#banner"); scrollTo(0, scrollY + document.querySelector("#carteMer").getBoundingClientRect().top - document.querySelector(".top").offsetHeight - (b.hidden ? 0 : b.offsetHeight) - 6); });
const cap = async (g, n) => { await haut(g); await sleep(LOCAL ? 500 : 6000); await haut(g); await sleep(300); await g.screenshot({ path: `${OUT}/${n}.png`, captureBeyondViewport: false }); };
const zoom = async (g, sens, n) => { for (let i = 0; i < n; i++) { await g.evaluate(s => document.querySelector(`.leaflet-control-zoom-${s}`).click(), sens); await sleep(700); } };
const lire = g => g.evaluate(() => ({ n: document.querySelectorAll(".cour-pt").length, ang: [...document.querySelectorAll(".cour-pt")].map(e => { const s = e.querySelector("svg"); return s ? [+s.style.transform.match(/-?[\d.]+/)[0], +s.classList[1].slice(-1)] : [null, -1]; }), age: document.querySelector("#courAge").innerText, on: [...document.querySelectorAll("[data-cour].on")].map(x => x.dataset.cour).join(), note: !document.querySelector("#courNote").hidden, badge: (b => b && !b.hidden ? b.innerText : "")(document.querySelector(".cour-badge")) }));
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
  // Lecture à part de l'API : ce que chaque flèche doit montrer
  const ref = process.env.REF ? JSON.parse(fs.readFileSync(process.env.REF)) : await (await fetch(CO.url())).json();
  for (const th of ["jour", "nuit"]) {
    const { ctx, page: g, cas: k } = await ouvrir(b, `C-${th}`); await g.goto(BR, { waitUntil: "domcontentloaded" });
    await g.evaluate(t => localStorage.setItem("cp_theme", JSON.stringify(t)), th); await g.reload({ waitUntil: "domcontentloaded" });
    ok(k, "liste affichée", await liste(g)); ok(k, "flèches affichées", await fleches(g)); await sleep(LOCAL ? 1500 : 12000);
    let e = await lire(g); ok(k, "une flèche par maille", e.n === CO.PTS.length, [e.n, CO.PTS.length]);
    const verif = (e, t) => { let pire = null; const i = CO.rang({ t: ref[0].hourly.time }, t); e.ang.forEach(([a, c], p) => { const v = ref[p].hourly.ocean_current_velocity[i], d = ref[p].hourly.ocean_current_direction[i], q = CO.classe(v); if (q !== c || (q >= 0 && Math.abs(a - d) > 1)) pire = [p, a, c, v, d]; }); return pire; };
    ok(k, "sens et force = API (maintenant)", !verif(e, new Date()), verif(e, new Date())); ok(k, "heure, jour du calcul et heure de réception écrits", /Courant prévu pour .* h, calcul du .*, reçu .* à \d\d h \d\d/.test(e.age), e.age);
    ok(k, "pas de pastille de loin", !e.badge, e.badge);
    ok(k, "les pastilles des postes passent devant", await g.evaluate(() => Math.min(...[...document.querySelectorAll(".dot")].map(x => +x.style.zIndex)) > Math.max(...[...document.querySelectorAll(".cour-pt")].map(x => +x.style.zIndex))));
    ok(k, "bouton Courant assez haut pour le pouce", (await g.$eval("#courBtn", x => x.offsetHeight)) >= 36); await cap(g, `1_carte_${th}`);
    await zoom(g, "out", 1); await cap(g, `2_dezoom_${th}`); await zoom(g, "in", 1);
    await g.evaluate(() => { const s = document.querySelector("#pDay"); s.value = "4"; s.dispatchEvent(new Event("change", { bubbles: true })); s.dispatchEvent(new Event("input", { bubbles: true })); }); await sleep(1200);
    await g.evaluate(() => document.querySelector("#courSortie").click()); await sleep(500); e = await lire(g); const so = await g.$eval("#courSortie", x => x.innerText);
    ok(k, "Ma sortie (dans 4 jours) : autre heure", e.on === "sortie" && e.n === CO.PTS.length && so.length > 12 && e.age.includes(so.match(/\((.*)\)/)[1]), [so, e.age]);
    const j4 = new Date(); j4.setDate(j4.getDate() + 4); j4.setHours(+so.match(/(\d+) h/)[1], 0, 0, 0); ok(k, "sens et force = API (ma sortie)", !verif(e, j4), verif(e, j4)); await cap(g, `3_sortie_${th}`);
    await g.evaluate(() => document.querySelector('[data-cour="now"]').click());
    await fiche(g, 1, 4); let l = await g.$eval("#courLigne", x => x.innerText); ok(k, "fiche 1 : ligne du courant", /Courant au large, à \d+ km : maintenant .* ; à ta meilleure heure .*\. Au bord/.test(l), l);
    for (const i of [18, 28]) { await fiche(g, i); l = await g.$eval("#courLigne", x => x.innerText); ok(k, `fiche ${i} (étang) : pas de ligne`, l === "", l); }
    await fiche(g, 1); await g.evaluate(() => document.querySelector("#sheetClose").click()); await sleep(600); await zoom(g, "in", 4); await sleep(800);
    e = await lire(g); ok(k, "de près : pastille avec distance", /km\/h[\s\S]*courant au large[\s\S]*à \d+ km d'ici|Presque nul/.test(e.badge), e.badge); await cap(g, `4_pres_${th}`);
    await g.evaluate(() => document.querySelector("#reliefBtn")?.click()); await g.evaluate(() => document.querySelector('[data-eau="relief"]').click()); await sleep(2500); await cap(g, `5_fonds_${th}`);
    await g.evaluate(() => document.querySelector('[data-eau="carte"]').click()); await g.evaluate(() => document.querySelector("#courBtn").click()); await sleep(400); e = await lire(g); ok(k, "bouton coupé : plus rien", !e.n && !e.badge && !e.note, e);
    await g.reload({ waitUntil: "domcontentloaded" }); await liste(g); await sleep(3000); e = await lire(g); ok(k, "choix gardé après réouverture", !e.n && !e.note, e.n);
    await g.evaluate(() => document.querySelector("#courBtn").click()); ok(k, "rallumé", await fleches(g, 1, 8000));
    if (!LOCAL && th === "jour") {
      await g.setOfflineMode(true); await g.reload({ waitUntil: "domcontentloaded" }); ok(k, "hors réseau : flèches gardées", await fleches(g, CO.PTS.length, 20000)); await cap(g, "6_hors_reseau"); await g.setOfflineMode(false); await sleep(9000);
      e = await lire(g); ok(k, "retour du réseau : flèches là", e.n === CO.PTS.length, e.age);
    }
    ok(k, "0 erreur JS", !k.erreurs.length, k.erreurs); ok(k, "place prise dans le téléphone < 200 Ko", (await g.evaluate(() => localStorage.getItem("cp_courant").length)) < 200000, await g.evaluate(() => localStorage.getItem("cp_courant").length)); await ctx.close();
  }
  const { page: g, cas: k } = await ouvrir(b, "C5-muet", true); await g.goto(BR, { waitUntil: "domcontentloaded" }); ok(k, "service du courant muet : l'appli s'affiche", await liste(g)); await sleep(2000);
  const e = await lire(g); ok(k, "et le dit", !e.n && /pas encore reçu/.test(e.age), e.age); ok(k, "0 erreur JS", !k.erreurs.length, k.erreurs);
  await b.close();
  const t = res.cas.flatMap(c => c.controles), n = t.filter(x => x.ok).length; res.bilan = `${n}/${t.length}`; fs.writeFileSync(`${OUT}/resultats.json`, JSON.stringify(res, null, 1)); console.log(res.bilan); process.exit(n === t.length ? 0 : 1);
})();
