// Essai « couleur de l'eau en douceur » (6 déc. 2026, accord de Nico pour l'essai seulement). Chrome sans écran, VRAIES API, taille téléphone.
// Repris de outils/essai_fiche1/essai.js (branche essai-fiche1). Comparaison AVANT / APRÈS dans la MÊME page (mêmes données) :
//   C1. loup et dorade, aujourd'hui et demain (départ 6 h, 4 h) : MODEL.WATER_SMOOTH false → true → false (le 2e « avant » doit
//       redonner le 1er), relance du calcul par l'événement « input » sur #pSpecies, lecture de #list .spot (data-id, note .pill ;
//       après .explore-titre = hors classement). MODEL.score est enveloppé pour noter, à la meilleure heure de chaque poste,
//       le FNU estimé (c.turb.fnu), la classe, houle/terre et le facteur « Couleur de l'eau ».
//   C2. grille FNU 1 ; 2 ; 4 ; 6,3 ; 10 ; 17,3 ; 30 ; 60 ; 100 appliquée aux vraies conditions de chaque poste (meilleure heure,
//       aujourd'hui) : note de l'heure avant / après.
//   F3. cache carte-peche-v27 présent (nom NON changé dans sw.js), aucun ancien ; en contrôle en ligne (EN_LIGNE) : v28.
// 2e passage (contrôle en ligne après la mise en ligne v28) : un poste infaisable (« — », ex. 17 en 4 h) n'a pas de meilleure heure : plus compté raté.
//   F4. hors réseau : la liste s'affiche ; retour du réseau : bandeau parti. 0 erreur JS partout. Captures de la liste et du hors-réseau.
// N'écrit que dans OUT (copié dans la branche essais-couleur-douce par la tâche) : pas de Notion, pas de notification, aucun secret.
const puppeteer = require("puppeteer");
const fs = require("fs");
const BR = process.env.BR || "http://localhost:8080/", OUT = process.env.OUT || "/tmp/out";
const CACHE = process.env.CACHE || (process.env.EN_LIGNE ? "carte-peche-v28" : "carte-peche-v27");
const GRILLE = [1, 2, 4, 6.3, 10, 17.3, 30, 60, 100];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const res = { genere: new Date().toISOString(), base: BR, cas: [], c1: [], c2: [], requetes: [] };
const ok = (cas, nom, cond, d) => { cas.controles.push({ nom, ok: !!cond, detail: d ?? null, t: new Date().toISOString() }); console.log(`${cond ? "OK  " : "RATÉ"} ${cas.nom} — ${nom}${d != null ? " : " + JSON.stringify(d).slice(0, 300) : ""}`); };
const liste = (page, ms = 180000) => page.waitForFunction(() => document.querySelectorAll("#list .spot").length >= 10, { timeout: ms, polling: 300 }).then(() => true).catch(() => false);

// Enveloppes posées dans la page (même objet que le M de app.js : les appels M.score / M.moon passent par elles).
const ENVELOPPER = () => {
  const M = window.MODEL;
  if (M.__enveloppe) return true;
  const moon0 = M.moon, score0 = M.score;
  M.moon = d => Object.assign(moon0(d), { _t: d.getTime() }); // c.moon._t = heure des conditions
  window.__rec = {};
  M.score = (spot, species, c, learn) => {
    const r = score0(spot, species, c, learn);
    if (c && c.moon && c.moon._t != null) {
      const f = r.factors.find(x => x.k === "Couleur de l'eau");
      window.__rec[`${spot.id}|${species}|${c.moon._t}`] = { c, score: r.score, facteur: f ? f.v : null,
        fnu: c.turb ? c.turb.fnu : null, cls: c.turb ? c.turb.cls : null, houle: c.turb ? c.turb.sea > c.turb.land : null };
    }
    return r;
  };
  M.__score0 = score0; M.__enveloppe = true;
  return true;
};

// Un calcul : règle le formulaire, bascule WATER_SMOOTH, relance par « input » sur #pSpecies, lit la liste.
const CALCUL = ({ species, day, lisse }) => {
  const M = window.MODEL, $ = s => document.querySelector(s);
  M.WATER_SMOOTH = lisse; window.__rec = {};
  $("#pDay").value = String(day); $("#pDepart").value = "06:00"; $("#pHours").value = "4"; $("#pSpecies").value = species;
  $("#pSpecies").dispatchEvent(new Event("input"));
  const dep = new Date(); dep.setDate(dep.getDate() + day); dep.setHours(6, 0, 0, 0);
  const out = []; let hors = false, rang = 0;
  for (const el of $("#list").children) {
    if (el.matches(".explore-titre")) { hors = true; continue; }
    if (!el.matches(".spot")) continue;
    const id = +el.dataset.id, note = el.querySelector(".pill").innerText.trim();
    const m = /meilleure heure (\d\d) h (\d\d)/.exec(el.innerText);
    let best = null;
    if (m) {
      const t = new Date(dep); t.setHours(+m[1], +m[2], 0, 0);
      const r = window.__rec[`${id}|${species}|${t.getTime()}`];
      if (r) best = { heure: `${m[1]} h ${m[2]}`, fnu: r.fnu, cls: r.cls, houle: r.houle, facteur: r.facteur, noteHeure: r.score };
    }
    out.push({ id, note, rang: hors ? null : ++rang, hors, best });
  }
  return out;
};

// C2 : grille FNU sur les vraies conditions (meilleure heure) de chaque poste.
const GRILLE_PAGE = ({ species, day, grille, ids }) => {
  const M = window.MODEL, T = M.TURB;
  window.__rec = {}; M.WATER_SMOOTH = true;
  const $ = s => document.querySelector(s);
  $("#pDay").value = String(day); $("#pDepart").value = "06:00"; $("#pHours").value = "4"; $("#pSpecies").value = species;
  $("#pSpecies").dispatchEvent(new Event("input"));
  const dep = new Date(); dep.setDate(dep.getDate() + day); dep.setHours(6, 0, 0, 0);
  const out = [];
  for (const el of document.querySelectorAll("#list .spot")) {
    const id = +el.dataset.id; if (ids && !ids.includes(id)) continue;
    const m = /meilleure heure (\d\d) h (\d\d)/.exec(el.innerText); if (!m) continue;
    const t = new Date(dep); t.setHours(+m[1], +m[2], 0, 0);
    const r = window.__rec[`${id}|${species}|${t.getTime()}`]; if (!r || !r.c.turb) continue;
    const ligne = { id, heure: `${m[1]} h ${m[2]}`, fnuReel: r.fnu, houle: r.houle, notes: [] };
    for (const f of grille) {
      const idx = f < T.classes[0] ? 0 : f < T.classes[1] ? 1 : f < T.classes[2] ? 2 : 3;
      const c2 = Object.assign({}, r.c, { turb: Object.assign({}, r.c.turb, { fnu: f, idx, cls: T.names[idx] }) });
      M.WATER_SMOOTH = false; const a = M.__score0(r.c.spot, species, c2, null).score;
      M.WATER_SMOOTH = true; const b = M.__score0(r.c.spot, species, c2, null).score;
      ligne.notes.push({ fnu: f, avant: a, apres: b });
    }
    out.push(ligne);
  }
  M.WATER_SMOOTH = true;
  return out;
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await puppeteer.launch({ args: ["--no-sandbox"], headless: true });
  const ctx = await browser.createBrowserContext(); const page = await ctx.newPage();
  await page.setViewport({ width: 412, height: 915, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const erreurs = [];
  page.on("pageerror", e => erreurs.push(e.message.slice(0, 300)));
  // Heures de chaque requête et de chaque réponse (leçon du 22 nov.) : services externes seulement.
  const t0 = new Map();
  const hote = u => { try { const x = new URL(u); return x.hostname === "localhost" ? null : x.hostname + x.pathname.slice(0, 40); } catch { return null; } };
  page.on("request", q => { if (hote(q.url())) t0.set(q, Date.now()); });
  page.on("requestfinished", q => { const h = hote(q.url()); if (h) res.requetes.push({ h, debut: new Date(t0.get(q) || Date.now()).toISOString(), ms: Date.now() - (t0.get(q) || Date.now()), code: q.response() ? q.response().status() : null }); });
  page.on("requestfailed", q => { const h = hote(q.url()); if (h) res.requetes.push({ h, debut: new Date(t0.get(q) || Date.now()).toISOString(), ms: Date.now() - (t0.get(q) || Date.now()), echec: q.failure() ? q.failure().errorText : "?" }); });

  // Ouverture
  const c0 = { nom: "ouverture", controles: [], erreurs };
  let t = Date.now();
  await page.goto(BR, { waitUntil: "domcontentloaded" });
  ok(c0, "liste affichée", await liste(page), ((Date.now() - t) / 1000).toFixed(1) + " s");
  await sleep(25000); // débits, houle, routes
  ok(c0, "nouveau code chargé (MODEL.waterFactor, WATER_SMOOTH)", await page.evaluate(() => typeof window.MODEL.waterFactor === "function" && "WATER_SMOOTH" in window.MODEL), null);
  ok(c0, "enveloppe de MODEL.score posée", await page.evaluate(ENVELOPPER), null);
  res.cas.push(c0);

  // C1
  const c1 = { nom: "C1-avant-apres", controles: [], erreurs };
  for (const species of ["loup", "dorade"]) for (const day of [0, 1]) {
    const av1 = await page.evaluate(CALCUL, { species, day, lisse: false });
    const ap = await page.evaluate(CALCUL, { species, day, lisse: true });
    const av2 = await page.evaluate(CALCUL, { species, day, lisse: false });
    const jour = day ? "demain" : "aujourd'hui";
    ok(c1, `${species} ${jour} : liste lue (≥ 10 postes, meilleure heure retrouvée)`, av1.length >= 10 && ap.every(x => x.best || x.note === "—"), { n: ap.length, sansHeure: ap.filter(x => !x.best && x.note !== "—").map(x => x.id), infaisables: ap.filter(x => x.note === "—").map(x => x.id) });
    ok(c1, `${species} ${jour} : 2e « avant » identique au 1er`, JSON.stringify(av1) === JSON.stringify(av2), null);
    const parId = Object.fromEntries(av1.map(x => [x.id, x]));
    const lignes = ap.map(x => { const a = parId[x.id]; return { id: x.id, hors: x.hors, noteAvant: a && a.note, noteApres: x.note, rangAvant: a && a.rang, rangApres: x.rang,
      heure: x.best && x.best.heure, fnu: x.best && x.best.fnu, cls: x.best && x.best.cls, houle: x.best && x.best.houle,
      facteurAvant: a && a.best && a.best.facteur, facteurApres: x.best && x.best.facteur }; });
    res.c1.push({ species, jour, lignes });
    if (species === "loup" && day === 0) { await page.evaluate(() => { window.MODEL.WATER_SMOOTH = true; document.querySelector("#pSpecies").dispatchEvent(new Event("input")); document.querySelector("#list").scrollIntoView(); }); await sleep(500); await page.screenshot({ path: `${OUT}/C1_liste_loup_aujourdhui_apres.png`, fullPage: true }); }
    if (species === "dorade" && day === 0) { await page.evaluate(() => { window.MODEL.WATER_SMOOTH = true; document.querySelector("#pSpecies").dispatchEvent(new Event("input")); document.querySelector("#list").scrollIntoView(); }); await sleep(500); await page.screenshot({ path: `${OUT}/C1_liste_dorade_aujourdhui_apres.png`, fullPage: true }); }
  }
  // Texte de la fiche : « facteur adouci » présent quand WATER_SMOOTH = true
  await page.evaluate(() => { window.MODEL.WATER_SMOOTH = true; const $ = s => document.querySelector(s); $("#pDay").value = "0"; $("#pSpecies").value = "loup"; $("#pSpecies").dispatchEvent(new Event("input"));
    $("#goDay").value = "0"; $("#goSpot").value = "2"; $("#goBtn").click(); });
  await sleep(1500);
  const txt = await page.evaluate(() => document.body.innerText);
  ok(c1, "fiche du poste 2 : « facteur adouci entre les classes [P…] » affiché", /facteur adouci entre les classes \[P(, essai)?\]/.test(txt), null);
  await page.evaluate(() => { const b = document.querySelector("#sheetClose"); if (b) b.click(); });
  ok(c1, "0 erreur JS", !erreurs.length, erreurs);
  res.cas.push(c1);

  // C2
  const c2 = { nom: "C2-grille", controles: [], erreurs };
  for (const species of ["loup", "dorade"]) {
    const g = await page.evaluate(GRILLE_PAGE, { species, day: 0, grille: GRILLE, ids: null });
    res.c2.push({ species, jour: "aujourd'hui", postes: g });
    const inchanges = g.every(l => l.notes.filter(n => [1, 2, 6.3, 17.3, 60, 100].includes(n.fnu)).every(n => n.avant === n.apres));
    ok(c2, `${species} : ${g.length} postes, notes inchangées à 1, 2, 6,3, 17,3, 60 et 100 FNU`, g.length >= 10 && inchanges, null);
  }
  ok(c2, "0 erreur JS", !erreurs.length, erreurs); res.cas.push(c2);

  // F3
  const c3 = { nom: "F3-cache", controles: [], erreurs };
  await page.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready); await sleep(5000);
  const cles = await page.evaluate(() => caches.keys());
  ok(c3, `cache ${CACHE} présent, aucun ancien carte-peche-vNN`, cles.includes(CACHE) && !cles.some(k => /^carte-peche-v\d+$/.test(k) && k !== CACHE), cles);
  res.cas.push(c3);

  // F4
  const off = { nom: "F4-hors-reseau", controles: [], erreurs };
  await page.setOfflineMode(true); t = Date.now();
  await page.reload({ waitUntil: "domcontentloaded" }).catch(e => off.erreurs.push("reload " + e.message));
  ok(off, "hors réseau : liste affichée", await liste(page, 60000), ((Date.now() - t) / 1000).toFixed(1) + " s");
  await sleep(1500); await page.screenshot({ path: `${OUT}/F4_hors_reseau.png` });
  t = Date.now(); await page.setOfflineMode(false);
  ok(off, "retour du réseau : bandeau parti", await page.waitForFunction(() => { const b = document.querySelector("#banner"); return !b || b.hidden || !/réseau/i.test(b.innerText); }, { timeout: 120000 }).then(() => true).catch(() => false), ((Date.now() - t) / 1000).toFixed(1) + " s");
  ok(off, "0 erreur JS", !off.erreurs.length, off.erreurs); res.cas.push(off);
  await ctx.close(); await browser.close();

  const tous = res.cas.flatMap(c => c.controles); res.bilan = `${tous.filter(c => c.ok).length}/${tous.length}`;
  fs.writeFileSync(`${OUT}/resultats.json`, JSON.stringify(res, null, 1));
  // Résumé lisible
  const f2 = v => v == null ? "—" : (Math.round(v * 100) / 100).toFixed(2).replace(".", ",");
  const fn = v => v == null ? "—" : v >= 10 ? String(Math.round(v)) : v.toFixed(1).replace(".", ",");
  let md = `# Essai couleur de l'eau en douceur — ${res.genere}\n\nBilan des contrôles : ${res.bilan}\n\n`;
  for (const b of res.c1) {
    md += `## ${b.species}, ${b.jour} (départ 6 h, 4 h)\n\n| poste | note avant → après | rang avant → après | meilleure heure | FNU | classe | houle > terre | facteur avant → après |\n|---|---|---|---|---|---|---|---|\n`;
    for (const l of b.lignes) md += `| ${l.id}${l.hors ? " (hors cl.)" : ""} | ${l.noteAvant} → ${l.noteApres}${l.noteAvant !== l.noteApres ? " **≠**" : ""} | ${l.rangAvant ?? "—"} → ${l.rangApres ?? "—"}${l.rangAvant !== l.rangApres ? " **≠**" : ""} | ${l.heure ?? "—"} | ${fn(l.fnu)} | ${l.cls ?? "—"} | ${l.houle == null ? "—" : l.houle ? "oui" : "non"} | ${f2(l.facteurAvant)} → ${f2(l.facteurApres)} |\n`;
    md += "\n";
  }
  for (const b of res.c2) {
    md += `## Grille FNU, ${b.species}, ${b.jour} (note de la meilleure heure, avant → après)\n\n| poste (FNU réel) | ${GRILLE.map(g => String(g).replace(".", ",")).join(" | ")} |\n|---|${GRILLE.map(() => "---").join("|")}|\n`;
    for (const l of b.postes) md += `| ${l.id} (${fn(l.fnuReel)}${l.houle ? ", houle" : ""}) | ${l.notes.map(n => n.avant === n.apres ? String(n.avant) : `${n.avant}→${n.apres}`).join(" | ")} |\n`;
    md += "\n";
  }
  const ech = res.requetes.filter(r => r.echec || (r.code && r.code >= 400));
  md += `## Requêtes\n\n${res.requetes.length} requêtes externes, ${ech.length} en échec : ${JSON.stringify(ech.slice(0, 10))}\n`;
  fs.writeFileSync(`${OUT}/RESULTATS.md`, md);
  console.log("BILAN", res.bilan);
})().catch(e => { console.error(e); process.exit(1); });
