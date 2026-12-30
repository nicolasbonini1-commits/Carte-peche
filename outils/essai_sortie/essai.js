// Plan de la première sortie loup de Nico (demandé le 30 déc. 2026) : ouvre la vraie appli dans Chrome sans écran (vraies API),
// relève les fiches des postes 1 (Petit Rhône) et 8 (Abîmes) et le classement pour chaque jour libre et plusieurs départs.
// Résultats dans essais-sortie/<passage>/, jamais dans donnees.
const puppeteer = require("puppeteer"), fs = require("fs");
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const out = { genere: new Date().toISOString(), runs: [], fiches: [], erreurs: [] };
  const browser = await puppeteer.launch({ args: ["--no-sandbox"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 412, height: 915, deviceScaleFactor: 1 });
  page.on("pageerror", e => out.erreurs.push(e.message));
  await page.goto("http://localhost:8080/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.querySelectorAll("#list .spot").length >= 10, { timeout: 180000 });
  await sleep(30000);
  const txt = s => page.$eval(s, e => e.innerText).catch(() => "");
  out.fresh = await txt("#fresh"); out.alerts = await txt("#alerts"); out.cond = await txt("#cond");
  for (const day of [0, 3, 4, 5]) {
    for (const id of [1, 8]) {
      await page.evaluate((d, i) => { document.querySelector("#goDay").value = String(d); document.querySelector("#goSpot").value = String(i); document.querySelector("#goBtn").click(); }, day, id);
      await sleep(1500); out.fiches.push({ day, id, texte: await txt("#sheetBody") });
      await page.evaluate(() => document.querySelector("#sheetClose").click());
    }
    for (const depart of ["05:00", "13:30", "15:00", "16:30"]) {
      await page.evaluate((d, h) => { const s = (q, v, e) => { const x = document.querySelector(q); x.value = v; x.dispatchEvent(new Event("input", { bubbles: true })); x.dispatchEvent(new Event("change", { bubbles: true })); };
        s("#pSpecies", "loup"); s("#pHours", "6"); s("#pDepart", h); s("#pDay", String(d)); }, day, depart);
      await sleep(1200); out.runs.push({ day, depart, when: await txt("#when"), reco: (await txt("#reco")).slice(0, 900), list: (await txt("#list")).slice(0, 4000) });
    }
  }
  await browser.close(); fs.writeFileSync("/tmp/out/sortie.json", JSON.stringify(out, null, 1)); console.log("erreurs", out.erreurs);
})().catch(e => { console.error(e); process.exit(1); });
