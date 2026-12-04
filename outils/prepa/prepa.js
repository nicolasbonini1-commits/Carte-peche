// Préparation d'une sortie (4 déc. 2026, pour le sam. 5 déc. au poste 1) : ouvre l'appli EN LIGNE (main), fiche du poste choisi pour « Demain »,
// et enregistre tout le texte de la fiche + des captures. Ne modifie rien ; résultats dans essais-fiche1/prepa-*.
const puppeteer = require("puppeteer"); const fs = require("fs");
const URL = "https://nicolasbonini1-commits.github.io/Carte-peche/", OUT = process.env.OUT || "/tmp/out";
const POSTE = +(process.env.POSTE || 1), JOUR = process.env.JOUR || "1";
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await puppeteer.launch({ args: ["--no-sandbox"], headless: true }); const p = await b.newPage();
  await p.setViewport({ width: 412, height: 915, isMobile: true, hasTouch: true });
  const err = []; p.on("pageerror", e => err.push(e.message));
  await p.goto(URL, { waitUntil: "domcontentloaded" });
  await p.waitForFunction(() => document.querySelectorAll("#list .spot").length >= 10, { timeout: 240000 });
  await sleep(40000);
  const liste = await p.$$eval("#list .spot", els => els.slice(0, 20).map(e => e.innerText.replace(/\s+/g, " ").slice(0, 160)));
  await p.evaluate((j, id) => { document.querySelector("#goDay").value = j; document.querySelector("#goSpot").value = String(id); document.querySelector("#goBtn").click(); }, JOUR, POSTE);
  await sleep(4000);
  await p.evaluate(() => document.querySelectorAll("#sheet details, details").forEach(d => d.open = true)); await sleep(3000);
  const fiche = await p.evaluate(() => (document.querySelector("#sheet") || document.body).innerText);
  fs.writeFileSync(`${OUT}/fiche.txt`, fiche); fs.writeFileSync(`${OUT}/liste.json`, JSON.stringify({ genere: new Date().toISOString(), jour: JOUR, poste: POSTE, liste, erreurs: err }, null, 1));
  const h = await p.evaluate(() => { const s = document.querySelector("#sheet .sheet-body") || document.querySelector("#sheet"); return s ? s.scrollHeight : 3000; });
  for (let k = 0, y = 0; y < h && k < 8; k++, y += 800) { await p.evaluate(y => { const s = document.querySelector("#sheet .sheet-body") || document.querySelector("#sheet"); if (s) s.scrollTop = y; }, y); await sleep(400); await p.screenshot({ path: `${OUT}/fiche_${k}.png` }); }
  await b.close(); console.log(fiche.slice(0, 6000));
})().catch(e => { console.error(e); process.exit(1); });
