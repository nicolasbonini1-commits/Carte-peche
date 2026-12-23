// Contrôle du site en ligne après la mise sur main (poste 29, v32).
const puppeteer = require("puppeteer"), fs = require("fs");
const U = "https://nicolasbonini1-commits.github.io/Carte-peche/", OUT = "/tmp/out"; fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms)); let n = 0, t = 0;
const ok = (nom, c, d) => { t++; if (c) n++; console.log(c ? "OK  " : "RATÉ", nom, d != null ? JSON.stringify(d).slice(0, 300) : ""); };
(async () => {
  let v = ""; for (let i = 0; i < 30; i++) { v = await fetch(U + "sw.js?x=" + Date.now()).then(r => r.text()).catch(() => ""); if (v.includes("carte-peche-v32")) break; await sleep(20000); }
  ok("v32 servie", v.includes("carte-peche-v32"));
  const br = await puppeteer.launch({ args: ["--no-sandbox"], headless: true }), p = await br.newPage(), err = [];
  await p.setViewport({ width: 412, height: 915, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  p.on("pageerror", e => err.push(e.message.slice(0, 200)));
  const liste = ms => p.waitForFunction(() => document.querySelectorAll("#list .spot").length >= 29, { timeout: ms, polling: 300 }).then(() => true).catch(() => false);
  await p.goto(U, { waitUntil: "domcontentloaded" }); ok("29 postes affichés", await liste(200000)); await sleep(15000);
  const l = await p.$eval("#list", e => e.innerText); ok("29 hors classement", /hors classement[\s\S]*Embouchure du Grand Rhône/.test(l));
  await p.evaluate(() => { const $ = s => document.querySelector(s); $("#goSpot").value = "29"; $("#goBtn").click(); }); await sleep(2000);
  const f = await p.$eval("#sheetBody", e => e.innerText).catch(() => ""); ok("fiche 29 complète", /trouvé sur une vidéo/.test(f) && /validée par Nico|Accès/.test(f) && /Autour/.test(f));
  const href = await p.$$eval("#sheetBody a", a => a.map(x => x.href).filter(h => /maps\/dir/.test(h))).catch(() => []); ok("« Y aller » mène au parking", href.some(h => /43\.34935,4\.78403/.test(h)), href);
  await p.screenshot({ path: OUT + "/en_ligne_29.png" });
  await p.evaluate(() => navigator.serviceWorker.ready); await sleep(5000);
  await p.setOfflineMode(true); await p.reload({ waitUntil: "domcontentloaded" }).catch(() => { }); ok("sans réseau : 29 postes", await liste(60000)); await p.setOfflineMode(false);
  ok("0 erreur JS", !err.length, err); console.log(`BILAN ${n}/${t}`); await br.close(); process.exit(n === t ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
