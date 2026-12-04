// Essai du parcours du Tiki dans la fiche du poste 1 (accord de Nico, 4 déc. 2026 15 h 01). Chrome sans écran, VRAIES API, taille téléphone.
//   F1. classement identique à main (2 paires, ordre alterné) : le texte ne touche pas à la note ;
//   F2. les 20 fiches s'ouvrent sans erreur ; la fiche 1 contient le parcours, la fiche 2 non ; capture d'écran ;
//   F3. le service worker a créé le cache v27 et effacé l'ancien ;
//   F4. hors réseau : l'appli s'ouvre, la fiche 1 montre le parcours ; retour du réseau : bandeau parti.
// 2e passage : le 1er (15 h 02, 18/20) lisait les 1500 premiers caractères de la fiche, avant « Le poste » : défaut du script, pas de l'appli (capture OK).
// Résultats dans essais-fiche1 (un dossier par passage), jamais dans donnees. EN_LIGNE : BR = site GitHub Pages.
const puppeteer = require("puppeteer");
const fs = require("fs");
const BR = process.env.BR || "http://localhost:8080/", MAIN = process.env.MAIN || "http://localhost:8081/", OUT = process.env.OUT || "/tmp/out";
const CACHE = process.env.CACHE || "carte-peche-v27";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const res = { genere: new Date().toISOString(), base: BR, cas: [] };
const ok = (cas, nom, cond, d) => { cas.controles.push({ nom, ok: !!cond, detail: d ?? null, t: new Date().toISOString() }); console.log(`${cond ? "OK  " : "RATÉ"} ${cas.nom} — ${nom}${d != null ? " : " + JSON.stringify(d).slice(0, 300) : ""}`); };
async function ouvrir(browser, nom) {
  const ctx = await browser.createBrowserContext(); const page = await ctx.newPage();
  await page.setViewport({ width: 412, height: 915, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const cas = { nom, controles: [], erreurs: [] };
  page.on("pageerror", e => cas.erreurs.push(e.message.slice(0, 300)));
  return { ctx, page, cas };
}
const liste = (page, ms = 180000) => page.waitForFunction(() => document.querySelectorAll("#list .spot").length >= 10, { timeout: ms, polling: 300 }).then(() => true).catch(() => false);
const classement = async page => (await page.$$eval("#list .spot", els => els.map(e => e.dataset.id))).join(",");
async function ouvrirFiche(page, id) {
  await page.evaluate(id => { document.querySelector("#goDay").value = "0"; document.querySelector("#goSpot").value = String(id); document.querySelector("#goBtn").click(); }, id);
  await sleep(1500);
}
const fermer = page => page.evaluate(() => { const b = document.querySelector("#sheetClose"); if (b) b.click(); });
const textePoste = page => page.evaluate(() => { const h = [...document.querySelectorAll("h3")].find(x => /Le poste/.test(x.innerText)); if (!h) return null; let t = "", e = h.nextElementSibling; for (let k = 0; e && k < 2; k++, e = e.nextElementSibling) t += e.innerText + "\n"; return t; });
const PARCOURS = /Parcours conseillé par un pêcheur du secteur \[T, à vérifier\].*Espace Edmond Aupy.*environ 560 m/s;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await puppeteer.launch({ args: ["--no-sandbox"], headless: true });
  // F1 (sauté en contrôle en ligne : main = branche)
  if (!process.env.EN_LIGNE) {
    const A = [];
    for (let n = 1; n <= 2; n++) for (const [v, base] of (n % 2 ? [["branche", BR], ["main", MAIN]] : [["main", MAIN], ["branche", BR]])) {
      const { ctx, page, cas } = await ouvrir(browser, `F1-${v}-${n}`); const t = Date.now();
      await page.goto(base, { waitUntil: "domcontentloaded" }); ok(cas, "liste affichée", await liste(page), ((Date.now() - t) / 1000).toFixed(1) + " s"); await sleep(20000);
      cas.classement = await classement(page); ok(cas, "0 erreur JS", !cas.erreurs.length, cas.erreurs); A.push(cas); res.cas.push(cas); await ctx.close();
    }
    const cmp = { nom: "F1-comparaison", controles: [], erreurs: [] };
    for (let k = 0; k < A.length; k += 2) ok(cmp, `${A[k].nom} / ${A[k + 1].nom} : même classement`, A[k].classement === A[k + 1].classement, [A[k].classement, A[k + 1].classement]);
    res.cas.push(cmp);
  }
  // F2
  const { ctx, page, cas } = await ouvrir(browser, "F2-fiches"); let t = Date.now();
  await page.goto(BR, { waitUntil: "domcontentloaded" }); ok(cas, "liste affichée", await liste(page), ((Date.now() - t) / 1000).toFixed(1) + " s"); await sleep(25000);
  const ouvertes = [];
  for (let id = 1; id <= 20; id++) { await ouvrirFiche(page, id); const tx = await textePoste(page); if (tx) ouvertes.push(id); if (id === 1) res.texte_fiche1 = tx; if (id === 2) res.texte_fiche2 = tx; await fermer(page); }
  ok(cas, "les 20 fiches s'ouvrent (paragraphe « Le poste »)", ouvertes.length === 20, ouvertes);
  ok(cas, "fiche 1 : parcours affiché", PARCOURS.test(res.texte_fiche1 || ""), res.texte_fiche1);
  ok(cas, "fiche 2 : pas de parcours", res.texte_fiche2 && !/Parcours conseillé/.test(res.texte_fiche2), null);
  await ouvrirFiche(page, 1);
  await page.evaluate(() => { const h = [...document.querySelectorAll("h3")].find(x => /Le poste/.test(x.innerText)); if (h) h.scrollIntoView(); });
  await sleep(800); await page.screenshot({ path: `${OUT}/F2_fiche_poste1.png` }); await fermer(page);
  ok(cas, "0 erreur JS", !cas.erreurs.length, cas.erreurs); res.cas.push(cas);
  // F3
  const c3 = { nom: "F3-cache", controles: [], erreurs: cas.erreurs };
  await page.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready); await sleep(5000);
  const cles = await page.evaluate(() => caches.keys());
  ok(c3, `cache ${CACHE} présent, aucun ancien carte-peche-vNN`, cles.includes(CACHE) && !cles.some(k => /^carte-peche-v\d+$/.test(k) && k !== CACHE), cles);
  res.cas.push(c3);
  // F4
  const off = { nom: "F4-hors-reseau", controles: [], erreurs: cas.erreurs };
  await page.setOfflineMode(true); t = Date.now();
  await page.reload({ waitUntil: "domcontentloaded" }).catch(e => off.erreurs.push("reload " + e.message));
  ok(off, "hors réseau : liste affichée", await liste(page, 60000), ((Date.now() - t) / 1000).toFixed(1) + " s");
  await ouvrirFiche(page, 1); const tx = await textePoste(page);
  ok(off, "hors réseau : parcours dans la fiche 1", PARCOURS.test(tx || ""), null);
  await page.screenshot({ path: `${OUT}/F4_hors_reseau_fiche1.png` }); await fermer(page);
  t = Date.now(); await page.setOfflineMode(false);
  ok(off, "retour du réseau : bandeau parti", await page.waitForFunction(() => { const b = document.querySelector("#banner"); return !b || b.hidden || !/réseau/i.test(b.innerText); }, { timeout: 120000 }).then(() => true).catch(() => false), ((Date.now() - t) / 1000).toFixed(1) + " s");
  ok(off, "0 erreur JS", !off.erreurs.length, off.erreurs); res.cas.push(off);
  await ctx.close(); await browser.close();
  const tous = res.cas.flatMap(c => c.controles); res.bilan = `${tous.filter(c => c.ok).length}/${tous.length}`;
  fs.writeFileSync(`${OUT}/resultats.json`, JSON.stringify(res, null, 1)); console.log("BILAN", res.bilan);
})().catch(e => { console.error(e); process.exit(1); });
