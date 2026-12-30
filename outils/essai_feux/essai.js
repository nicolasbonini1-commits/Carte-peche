// Essai « feux » (30 déc. 2026) : Chrome sans écran, vraies API, taille téléphone. Résultats : branche essais-feux.
//  F1 même ordre et mêmes notes que main, à réponses égales ; F2 images du jour ; F3 « veille du 22 déc. » rejouée (météo relue après coup, pas celle affichée ce soir-là).
const puppeteer = require("puppeteer"), fs = require("fs");
const BR = process.env.BR || "http://localhost:8080/", MAIN = "http://localhost:8081/", OUT = "/tmp/out", sleep = ms => new Promise(r => setTimeout(r, ms));
const res = { controles: [] }, ok = (n, c, d) => { res.controles.push({ n, ok: !!c, d }); console.log(c ? "OK  " : "RATE", n, d == null ? "" : JSON.stringify(d).slice(0, 700)); };
const cle = u => u.replace(",temperature_2m", ""), garde = new Map();
async function ouvrir(b, { date, api } = {}) {
  const ctx = await b.createBrowserContext(), p = await ctx.newPage(); p.err = [];
  await p.setViewport({ width: 412, height: 915, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  p.on("pageerror", e => p.err.push(e.message.slice(0, 200)));
  if (date) await p.evaluateOnNewDocument(d => { const R = Date, dec = new R(d).getTime() - R.now(); class F extends R { constructor(...a) { a.length ? super(...a) : super(R.now() + dec); } static now() { return R.now() + dec; } } window.Date = F; }, date);
  await p.setBypassServiceWorker(true); await p.setRequestInterception(true);
  p.on("request", async q => {
    let u = q.url(); if (!/open-meteo|hubeau/.test(u)) return q.continue();
    if (date) u = u.replace("past_days=7", "past_days=11");
    const k = cle(u);
    try {
      if (!garde.has(k)) { const f = async () => { const r = await fetch(u, { signal: AbortSignal.timeout(80000) }); return { status: r.status, body: await r.text() }; }; garde.set(k, (async () => { let e2; for (let n = 0; n < 4; n++) { try { const r = await f(); if (r.status < 500 && r.status !== 429) return r; e2 = r.status; } catch (e) { e2 = String(e) + " " + String(e.cause && e.cause.code); } await sleep(5000 * (n + 1)); } return { status: 599, body: String(e2) }; })()); }
      const r = await garde.get(k); if (r.status !== 200 && r.status !== 206) console.log("API", r.status, u.slice(0, 90), r.body.slice(0, 90));
      await q.respond({ status: r.status === 599 ? 503 : r.status, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: r.body });
    } catch (e) { try { await q.abort(); } catch (_) {} }
  });
  return p;
}
const liste = p => p.waitForFunction(() => document.querySelectorAll("#list .spot").length >= 10, { timeout: 180000 }).then(() => true).catch(() => false);
const lire = p => p.$$eval("#list .spot", e => e.map(x => ({ id: +x.dataset.id, note: (x.innerText.match(/\d+|—/) || [""])[0], feux: [...x.querySelectorAll(".feu")].map(f => f.innerText) })));
const regler = (p, o) => p.evaluate(o => { for (const [k, v] of Object.entries(o)) { const e = document.querySelector("#" + k); e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); } }, o);
const cap = async (p, sel, n) => { await p.evaluate(s => { const e = document.querySelector(s); scrollTo(0, scrollY + e.getBoundingClientRect().top - 90); }, sel); await sleep(2500); await p.screenshot({ path: `${OUT}/${n}.png` }); };
const fiche = async (p, id, n) => { await p.evaluate(i => { const e = document.querySelector(`#list .spot[data-id="${i}"]`); e.click(); }, id); await sleep(2500); const t = await p.$$eval("#sheetBody .feu-ligne", e => e.map(x => x.innerText)); const j = await p.$$eval("#dayBox .win", e => e.map(x => x.innerText.slice(0, 260))); if (n) await p.screenshot({ path: `${OUT}/${n}.png` }); await p.evaluate(() => document.querySelector("#sheetClose").click()); await sleep(500); return { feux: t, jour: j }; };
(async () => {
  const b = await puppeteer.launch({ args: ["--no-sandbox"], headless: true });
  const a = await ouvrir(b); await a.goto(BR); ok("liste branche", await liste(a)); await sleep(30000); const la = await lire(a);
  const m = await ouvrir(b); await m.goto(MAIN); ok("liste main", await liste(m)); await sleep(25000); const lm = await lire(m);
  const f = l => l.map(x => x.id + ":" + x.note).join(","); ok("F1 même ordre, mêmes notes que main", f(la) === f(lm), [f(la), f(lm)]);
  ok("0 erreur JS", !a.err.length && !m.err.length, [a.err, m.err]);
  ok("rouge = postes 6, 11, 16, 23, 27", la.filter(x => x.feux.some(t => t.includes("Interdit"))).map(x => x.id).sort((x, y) => x - y).join() === "6,11,16,23,27");
  res.aujourdhui = la; res.reco = await a.$eval("#reco", e => e.innerText); console.log(res.reco);
  await regler(a, { pDay: "1", pDepart: "06:30" }); await sleep(2500); res.demain = { reco: await a.$eval("#reco", e => e.innerText), liste: await lire(a) }; console.log("DEMAIN", JSON.stringify(res.demain).slice(0, 3500));
  await cap(a, "#reco", "demain-choix"); await cap(a, "#list", "demain-liste"); await cap(a, "#map", "demain-carte"); res.fiche26 = await fiche(a, 26, "demain-fiche26");
  await a.close(); await m.close();
  const r = await ouvrir(b, { date: "2026-12-21T20:00:00+01:00" }); await r.goto(BR); ok("liste du 21 déc.", await liste(r)); await sleep(30000);
  await regler(r, { pDay: "1", pDepart: "05:30", pHours: "8" }); await sleep(3000);
  res.veille22 = { reco: await r.$eval("#reco", e => e.innerText), liste: await lire(r) }; console.log("22 DEC", JSON.stringify(res.veille22).slice(0, 5000));
  ok("0 erreur JS (rejeu)", !r.err.length, r.err);
  await cap(r, "#reco", "rejeu22-choix"); await cap(r, "#map", "rejeu22-carte"); res.f26 = await fiche(r, 26, "rejeu22-fiche26"); res.f23 = await fiche(r, 23, "rejeu22-fiche23"); console.log(JSON.stringify([res.f26, res.f23]));
  // Chiffres bruts du 22 déc. pour la zone d'Agde (A = 7e point météo, 5e point mer) et débits reçus
  for (const [k, v] of garde) { const r = await v; let j; try { j = JSON.parse(r.body); } catch (e) { continue; }
    if (/hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m,cloud/.test(k) && Array.isArray(j)) { const h = j[6].hourly; console.log("METEO", k.slice(8, 30), j[6].latitude, j[6].longitude, Object.keys(h).join()); h.time.forEach((t, i) => { if (/2026-12-2[12]T(06|08|09|10|11|12|14|17|18|20)/.test(t)) console.log(t, Object.keys(h).filter(x => x !== "time").map(x => x.replace("_meteofrance_seamless", "_mf").replace("_ecmwf_ifs025", "_ec") + "=" + h[x][i]).join(" ")); }); }
    if (/marine/.test(k) && Array.isArray(j)) { const h = j[4].hourly; h.time.forEach((t, i) => { if (/2026-12-2[012]T(00|06|09|12|15|18|21)/.test(t)) console.log("MER", t, h.wave_height[i], h.wave_direction[i], h.wave_period[i], h.sea_surface_temperature[i]); }); }
    if (/hubeau/.test(k)) console.log("HUBEAU", r.status, k.slice(28, 230), "n=" + (j.data || []).length); }
  await b.close(); fs.writeFileSync(OUT + "/resultat.json", JSON.stringify(res, null, 1)); process.exit(res.controles.every(c => c.ok) ? 0 : 1);
})().catch(e => { console.log("PLANTAGE", e.stack); fs.writeFileSync(OUT + "/resultat.json", JSON.stringify(res, null, 1)); process.exit(1); });
