// Essai « postes de l'ouest » (21 déc. 2026). Chrome sans écran, VRAIES API, taille téléphone. Deux versions sur la même origine :
//   /main/ = version en ligne (branche main), /new/ = cette branche. N'écrit que dans OUT (branche essais-postes-ouest).
// 1. /main/ : notes heure par heure (aujourd'hui, demain) des postes 1 à 20. 2. /new/ ouverte avec les prévisions gardées par /main/
//    (sans les zones S et A) : pas d'erreur, postes 21-28 affichés. 3. Mise à jour forcée : zones et débits nouveaux reçus ;
//    postes 1 à 20 identiques à /main/ ; notes de demain des postes 15, 16, 21-28. 4. Fiches 21 à 28. 5. Sans réseau, retour du réseau.
const puppeteer = require("puppeteer"), fs = require("fs");
const B = "http://localhost:8080", OUT = process.env.OUT || "/tmp/out"; fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const res = { genere: new Date().toISOString(), controles: [], erreurs: [] };
const ok = (nom, c, d) => { res.controles.push({ nom, ok: !!c, d: d ?? null }); console.log(c ? "OK  " : "RATÉ", nom, d != null ? JSON.stringify(d).slice(0, 400) : ""); };
const liste = (p, n, ms = 200000) => p.waitForFunction(n => document.querySelectorAll("#list .spot").length >= n, { timeout: ms, polling: 300 }, n).then(() => true).catch(() => false);
const ENV = () => { const M = window.MODEL; if (M.__env) return; const m0 = M.moon, s0 = M.score; M.moon = d => Object.assign(m0(d), { _t: d.getTime() }); window.__rec = {};
  M.score = (sp, e, c, l) => { const r = s0(sp, e, c, l); if (c && c.moon && c.moon._t) window.__rec[`${sp.id}|${e}|${c.moon._t}`] = { s: r.score, f: r.factors.map(x => [x.k, +x.v.toFixed(3)]), sc: r.scenario, safety: r.safety,
    hs: c.hsLocal, off: c.hsOff, src: c.waveSrc, ratio: c.waveRatio, per: c.period, dir: c.waveDir, wind: c.wind, wdir: c.windDir, gust: c.gust, wsrc: c.windSrc, cloud: c.cloud, light: c.light, fnu: c.turb && c.turb.fnu, cls: c.turb && c.turb.cls, land: c.turb && c.turb.land, sea: c.turb && c.turb.sea, sst: c.sst, falling: c.falling, rising: c.rising, flow: c.flow && { q: c.flow.q, ratio: c.flow.ratio, trend: c.flow.trend }, api: c.apiCoast }; return r; }; M.__env = 1; };
const LIRE = async p => { // relance le calcul loup puis dorade, aujourd'hui et demain, sur 14 h
  await p.evaluate(ENV); const out = {};
  for (const e of ["loup", "dorade"]) for (const day of ["0", "1"]) for (const dep of ["00:00", "06:00", "12:00"]) Object.assign(out, await p.evaluate(({ e, day, dep }) => { const $ = s => document.querySelector(s); window.__rec = {}; $("#pDay").value = day; $("#pDepart").value = dep; $("#pHours").value = $("#pHours").options ? [...$("#pHours").options].map(o => +o.value).sort((a, b) => b - a)[0] : "14"; $("#pSpecies").value = e; $("#pSpecies").dispatchEvent(new Event("input")); return window.__rec; }, { e, day, dep }));
  return out; };
(async () => {
  const br = await puppeteer.launch({ args: ["--no-sandbox"], headless: true }), p = await br.newPage();
  await p.setViewport({ width: 412, height: 915, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  let ou = "main"; p.on("pageerror", e => res.erreurs.push(ou + " : " + e.message.slice(0, 300)));
  await p.goto(B + "/main/", { waitUntil: "domcontentloaded" }); ok("main : liste affichée", await liste(p, 20)); await sleep(30000);
  const A = await LIRE(p); ok("main : notes lues", Object.keys(A).length > 500, Object.keys(A).length);
  ou = "new (anciennes prévisions)"; await p.goto(B + "/new/", { waitUntil: "domcontentloaded" }); ok("nouvelle version avec les prévisions gardées par l'ancienne : 28 postes", await liste(p, 28)); await sleep(3000);
  ok("0 erreur avec les anciennes prévisions", !res.erreurs.length, res.erreurs);
  ou = "new"; await p.evaluate(() => { localStorage.removeItem("cp_data2"); localStorage.removeItem("cp_flow"); localStorage.removeItem("cp_vent"); });
  await p.reload({ waitUntil: "domcontentloaded" }); ok("nouvelle version, tout retéléchargé : 28 postes", await liste(p, 28)); await sleep(45000);
  const N = await LIRE(p); fs.writeFileSync(OUT + "/notes_new.json", JSON.stringify(N)); fs.writeFileSync(OUT + "/notes_main.json", JSON.stringify(A));
  const com = Object.keys(A).filter(k => N[k] && +k.split("|")[0] <= 20), dif = com.filter(k => A[k].s !== N[k].s);
  ok("postes 1 à 20 : notes identiques à main", com.length > 500 && !dif.length, { comparees: com.length, differentes: dif.length, ex: dif.slice(0, 5).map(k => [k, A[k].s, N[k].s]) });
  res.demain = {};
  const d0 = new Date(); d0.setDate(d0.getDate() + 1);
  for (const id of [15, 16, 21, 22, 23, 24, 25, 26, 27, 28]) for (const h of [6, 7, 8, 9, 10, 15, 16, 17, 18, 19]) { const t = new Date(d0); t.setHours(h, 0, 0, 0); (res.demain[id] = res.demain[id] || {})[h] = { loup: N[`${id}|loup|${t.getTime()}`] || null, dorade: (N[`${id}|dorade|${t.getTime()}`] || {}).s ?? null }; }
  ok("notes de demain lues pour les 10 postes, 7 h à 19 h", Object.values(res.demain).every(x => [7, 8, 9, 10, 16, 17, 18].every(h => x[h].loup)), null);
  res.fresh = await p.$eval("#fresh", e => e.innerText); res.cond = await p.$eval("#cond", e => e.innerText);
  ok("5 fleuves reçus", /5\/5/.test(res.fresh), res.fresh);
  await p.evaluate(() => { const $ = s => document.querySelector(s); $("#pDay").value = "1"; $("#pDepart").value = "06:00"; $("#pSpecies").value = "loup"; $("#pSpecies").dispatchEvent(new Event("input")); }); await sleep(800);
  await p.screenshot({ path: OUT + "/liste.png", fullPage: true }); res.liste = await p.$eval("#list", e => e.innerText);
  res.fiches = {};
  for (const id of [21, 22, 23, 24, 25, 26, 27, 28]) { await p.evaluate(id => { const $ = s => document.querySelector(s); $("#goDay").value = "1"; $("#goSpot").value = String(id); $("#goBtn").click(); }, id); await sleep(1500);
    res.fiches[id] = await p.$eval("#sheetBody", e => e.innerText).catch(() => ""); if ([26, 27, 28].includes(id)) await p.screenshot({ path: `${OUT}/fiche_${id}.png` }); await p.evaluate(() => document.querySelector("#sheetClose").click()); await sleep(300); }
  ok("8 fiches ouvertes avec leur bandeau", Object.values(res.fiches).every(t => /Poste connu, pas encore pêché/.test(t)));
  ok("« Autour » affiché (fiche 26)", /Autour \(pêche de zone/.test(res.fiches[26]));
  await p.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready); await sleep(5000); const cl = await p.evaluate(() => caches.keys()); ok("cache v29 présent", cl.includes("carte-peche-v29"), cl);
  await p.setOfflineMode(true); await p.reload({ waitUntil: "domcontentloaded" }).catch(() => { }); ok("sans réseau : 28 postes affichés", await liste(p, 28, 60000)); await p.setOfflineMode(false);
  ok("retour du réseau : bandeau parti", await p.waitForFunction(() => { const b = document.querySelector("#banner"); return !b || b.hidden || !/réseau/i.test(b.innerText); }, { timeout: 120000 }).then(() => true).catch(() => false));
  ok("0 erreur JS", !res.erreurs.length, res.erreurs);
  // Communes (geo.api.gouv.fr)
  res.communes = {}; for (const [id, la, lo] of [[21, 43.39147, 3.67303], [22, 43.36650, 3.61800], [23, 43.31797, 3.56004], [24, 43.27138, 3.50901], [25, 43.27495, 3.51573], [26, 43.28043, 3.44276], [27, 43.24563, 3.29945], ["27 pied", 43.24648, 3.29891], ["27 plage", 43.2490, 3.3010], [28, 43.41423, 3.69039]]) { const r = await fetch(`https://geo.api.gouv.fr/communes?lat=${la}&lon=${lo}&fields=nom,code`).then(r => r.json()).catch(e => e.message); res.communes[id] = Array.isArray(r) ? r.map(x => x.nom).join() : r; }
  console.log(JSON.stringify(res.communes)); res.bilan = `${res.controles.filter(c => c.ok).length}/${res.controles.length}`; console.log("BILAN", res.bilan); fs.writeFileSync(OUT + "/resultats.json", JSON.stringify(res, null, 1)); await br.close();
})().catch(e => { console.error(e); res.crash = String(e.stack || e); fs.writeFileSync(OUT + "/resultats.json", JSON.stringify(res, null, 1)); process.exit(1); });
