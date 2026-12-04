// Essai des photos satellite dans la fiche (demande de Nico, 4 déc. 2026). Chrome sans écran, VRAIES API, taille téléphone.
//   P1. classement identique à main (2 paires, ordre alterné) : les photos ne touchent pas à la note ;
//   P2. les 20 fiches : bloc photos présent (photos ou « pas de photo »), 0 erreur JS ;
//   P3. premier poste qui a des photos (ID) : photos affichées (image chargée), dates et nuages au poste lisibles ; capture d'écran ;
//   P4. hors réseau après téléchargement d'avance : l'appli s'ouvre, la photo du poste 1 s'affiche ; retour du réseau.
// Lit la branche essais-photos (localStorage cp_photos_branche). Résultats dans essais-photos-resultats, jamais dans donnees.
const puppeteer = require("puppeteer");
const fs = require("fs");
const BR = process.env.BR || "http://localhost:8080/", MAIN = process.env.MAIN || "http://localhost:8081/", OUT = process.env.OUT || "/tmp/out";
const BRANCHE = process.env.BRANCHE_PHOTOS || "essais-photos";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const res = { genere: new Date().toISOString(), cas: [] };
const ok = (cas, nom, cond, d) => { cas.controles.push({ nom, ok: !!cond, detail: d ?? null }); console.log(`${cond ? "OK  " : "RATÉ"} ${cas.nom} — ${nom}${d != null ? " : " + JSON.stringify(d).slice(0, 300) : ""}`); };
async function ouvrir(browser, nom, ctxGarde) {
  const ctx = ctxGarde || await browser.createBrowserContext(); const page = await ctx.newPage();
  await page.setViewport({ width: 412, height: 915, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const cas = { nom, controles: [], erreurs: [] };
  page.on("pageerror", e => cas.erreurs.push(e.message.slice(0, 300)));
  await page.evaluateOnNewDocument(b => localStorage.setItem("cp_photos_branche", JSON.stringify(b)), BRANCHE);
  return { ctx, page, cas };
}
const liste = page => page.waitForFunction(() => document.querySelectorAll("#list .spot").length >= 10, { timeout: 180000, polling: 300 }).then(() => true).catch(() => false);
const classement = async page => (await page.$$eval("#list .spot", els => els.map(e => e.dataset.id))).join(",");
async function ouvrirFiche(page, id) {
  await page.evaluate(id => { document.querySelector("#goDay").value = "0"; document.querySelector("#goSpot").value = String(id); document.querySelector("#goBtn").click(); }, id);
  await sleep(1500);
}
const fermer = page => page.evaluate(() => { const b = document.querySelector("#sheetClose"); if (b) b.click(); });
async function photosFiche(page) {
  return page.evaluate(async () => {
    const box = document.querySelector("#photoBox"); if (!box) return { box: false };
    const d = box.querySelector("details"); if (d) d.open = true;
    await new Promise(r => setTimeout(r, 4000));
    const imgs = [...box.querySelectorAll("img")].map(i => ({ src: i.src.split("/").pop(), w: i.naturalWidth }));
    return { box: true, texte: box.innerText.slice(0, 400), imgs };
  });
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  // Même tri que l'appli : photos de 5 jours du calendrier au plus
  const age = d => Math.round((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86400000);
  const brut = JSON.parse(fs.readFileSync("/tmp/photos.json", "utf8")).postes;
  const attendu = Object.fromEntries(Object.entries(brut).map(([k, v]) => [k, v.filter(p => age(p.date) <= 5)]));
  const sansNuagePhoto = Object.values(brut).flat().filter(p => p.nuages_photo == null || p.nuages_photo >= 5 || p.nuages_poste >= 3);
  const c0 = { nom: "P0-liste", controles: [], erreurs: [] };
  ok(c0, "toutes les photos ont nuages_photo < 5 % et nuages_poste < 3 %", !sansNuagePhoto.length, sansNuagePhoto);
  ok(c0, "aucune photo de plus de 5 jours dans la liste", Object.values(brut).flat().every(p => age(p.date) <= 5), null);
  res.cas.push(c0);
  res.photos_par_poste = Object.fromEntries(Object.entries(attendu).map(([k, v]) => [k, v.length]));
  const browser = await puppeteer.launch({ args: ["--no-sandbox"], headless: true });
  // P1
  const A = [];
  for (let n = 1; n <= 2; n++) for (const [v, base] of (n % 2 ? [["branche", BR], ["main", MAIN]] : [["main", MAIN], ["branche", BR]])) {
    const { ctx, page, cas } = await ouvrir(browser, `P1-${v}-${n}`);
    await page.goto(base, { waitUntil: "domcontentloaded" }); ok(cas, "liste affichée", await liste(page)); await sleep(20000);
    cas.classement = await classement(page); ok(cas, "0 erreur JS", !cas.erreurs.length, cas.erreurs); A.push(cas); res.cas.push(cas); await ctx.close();
  }
  const cmp = { nom: "P1-comparaison", controles: [], erreurs: [] };
  for (let k = 0; k < A.length; k += 2) ok(cmp, `${A[k].nom} / ${A[k + 1].nom} : même classement`, A[k].classement === A[k + 1].classement, [A[k].classement, A[k + 1].classement]);
  res.cas.push(cmp);
  // P2 + P3 + P4 dans le même navigateur (pour le téléchargement d'avance et le hors réseau)
  const { ctx, page, cas } = await ouvrir(browser, "P2-fiches");
  await page.goto(BR, { waitUntil: "domcontentloaded" }); ok(cas, "liste affichée", await liste(page)); await sleep(30000);
  for (let id = 1; id <= 20; id++) {
    await ouvrirFiche(page, id); const p = await photosFiche(page); await fermer(page);
    const n = (attendu[String(id)] || []).length;
    const bon = p.box && (n ? p.imgs.length === n && p.imgs.every(i => i.w > 0) && /Photos satellite/.test(p.texte) : /Pas de photo satellite/.test(p.texte));
    ok(cas, `fiche ${id} : ${n} photo(s) attendue(s)`, bon, p);
  }
  ok(cas, "0 erreur JS", !cas.erreurs.length, cas.erreurs); res.cas.push(cas);
  const ID = +(Object.keys(attendu).find(k => attendu[k].length) || 1); res.poste_P3_P4 = ID;
  const c3 = { nom: "P3-poste" + ID, controles: [], erreurs: cas.erreurs };
  await ouvrirFiche(page, ID); const p1 = await photosFiche(page);
  ok(c3, "dates et nuages lisibles", /il y a|hier|aujourd'hui/.test(p1.texte) && /nuages : \d+ % au poste, \d+ % sur la photo/.test(p1.texte), p1.texte);
  await page.evaluate(() => document.querySelector("#photoBox").scrollIntoView());
  await page.screenshot({ path: `${OUT}/P3_fiche_poste${ID}.png` });
  await fermer(page); res.cas.push(c3);
  // P4
  const off = { nom: "P4-hors-reseau", controles: [], erreurs: cas.erreurs };
  await page.setOfflineMode(true); let t = Date.now();
  await page.reload({ waitUntil: "domcontentloaded" }).catch(e => off.erreurs.push("reload " + e.message));
  ok(off, "hors réseau : liste affichée", await page.waitForFunction(() => document.querySelectorAll("#list .spot").length >= 10, { timeout: 60000 }).then(() => true).catch(() => false), ((Date.now() - t) / 1000).toFixed(1) + " s");
  await ouvrirFiche(page, ID); const p4 = await photosFiche(page);
  ok(off, `hors réseau : photos du poste ${ID} affichées`, p4.imgs.length === (attendu[String(ID)] || []).length && p4.imgs.length > 0 && p4.imgs.every(i => i.w > 0), p4);
  await fermer(page);
  t = Date.now(); await page.setOfflineMode(false);
  ok(off, "retour du réseau : bandeau parti", await page.waitForFunction(() => { const b = document.querySelector("#banner"); return !b || b.hidden || !/réseau/i.test(b.innerText); }, { timeout: 120000 }).then(() => true).catch(() => false), ((Date.now() - t) / 1000).toFixed(1) + " s");
  ok(off, "0 erreur JS", !off.erreurs.length, off.erreurs); res.cas.push(off);
  await ctx.close(); await browser.close();
  const tous = res.cas.flatMap(c => c.controles); res.bilan = `${tous.filter(c => c.ok).length}/${tous.length}`;
  fs.writeFileSync(`${OUT}/resultats.json`, JSON.stringify(res, null, 1)); console.log("BILAN", res.bilan);
})().catch(e => { console.error(e); process.exit(1); });
