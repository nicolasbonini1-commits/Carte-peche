// VRAIES API (tâche GitHub) : 3 tours en alternant main et la branche ; heure de chaque requête et de chaque réponse.
//   MAIN=<copie de main> OUT=<sortie> node outils/essai_audit_suite/vrai.js        (SIMULE=1 REP=… : mise au point sans internet)
// Chaque tour : main en direct (réponses gardées au passage), branche en direct, puis branche rejouée avec les réponses que main vient
// de recevoir et la même horloge → le classement et toutes les notes doivent être identiques. Puis sans réseau et retour du réseau.
const { chromium, RACINE, serveur, Reseau, service, instrumenter, TEL, dormir, fs, path } = require("./outil.js");
const eg = require("./egalite.js"), { VUE } = require("./scenarios.js");
const MAIN = process.env.MAIN, OUT = process.env.OUT || "/tmp/vrai", SIM = process.env.SIMULE;
const TOURS = +process.env.TOURS || 3;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const res = { genere: new Date().toISOString(), simule: !!SIM, controles: [], ouvertures: [], requetes: [] };
  const ok = (partie, nom, cond, d) => { res.controles.push({ partie, nom, ok: !!cond, detail: d ?? null }); console.log(`${cond ? "OK  " : "RATÉ"} [${partie}] ${nom}${d != null ? " : " + (typeof d === "string" ? d : JSON.stringify(d)).slice(0, 700) : ""}`); };
  const nav = await chromium.launch(), SM = await serveur(MAIN), SB = await serveur(RACINE); SM.remplace["/js/app.js"] = SB.remplace["/js/app.js"] = instrumenter;
  const noter = (page, cle) => { const t0 = new Map(), f = (q, x) => { const u = q.url(); if (/localhost/.test(u) || /tile|arcgis|emodnet/.test(u)) return; const s = t0.get(q) || Date.now(); res.requetes.push({ ouverture: cle, service: service(u), debut: new Date(s).toISOString(), ms: Date.now() - s, ...x }); };
    page.on("request", q => t0.set(q, Date.now())); page.on("requestfinished", async q => { let c = null; try { c = (await q.response()).status(); } catch (e) { } f(q, { code: c }); }); page.on("requestfailed", q => f(q, { echec: q.failure() ? q.failure().errorText : "?" })); };
  // En direct ; garde (dossier) : range chaque réponse reçue, pour la rejouer.
  async function direct(srv, cle, { garde = null, sw = false, fige = null } = {}) {
    const ctx = await nav.newContext({ ...TEL, serviceWorkers: sw ? "allow" : "block" }), net = SIM ? new Reseau(process.env.REP) : null; if (net) await net.brancher(ctx);
    const page = await ctx.newPage(), erreurs = []; page.on("pageerror", e => erreurs.push(e.message)); noter(page, cle); if (fige) await page.clock.setFixedTime(new Date(fige));
    const ecrits = []; if (garde) { fs.mkdirSync(garde, { recursive: true }); page.on("response", r => { const s = service(r.url()); if (/^(mer|meteo|vent|debit|habituel|routes|houle|photos)/.test(s) && r.ok() && !/localhost/.test(r.url())) ecrits.push(r.text().then(b => fs.writeFileSync(path.join(garde, s + ".json"), b)).catch(() => { })); }); }
    const t = Date.now(); await page.goto(srv.url, { waitUntil: "domcontentloaded" });
    const o = { cle, heure: new Date(t).toISOString() }, vu = {};
    const but = 120000; while (Date.now() - t < but && !vu.complet) {
      const v = await page.evaluate(VUE).catch(() => null), s = +((Date.now() - t) / 1000).toFixed(1);
      if (v && v.n >= 16 && !vu.liste) { vu.liste = s; o.premier = `${v.reco} ${v.note}`; o.provisoire = v.prov; }
      if (v && v.n >= 16) { const p = await eg.pret(page, 150).then(() => true).catch(() => false); if (p && !v.prov) { vu.complet = s; const w = await page.evaluate(VUE); o.final = `${w.reco} ${w.note}`; } }
      await dormir(100);
    }
    await dormir(800); await Promise.all(ecrits); Object.assign(o, { liste_s: vu.liste ?? null, complet_s: vu.complet ?? null, erreurs }); res.ouvertures.push(o); console.log(JSON.stringify(o).slice(0, 500));
    return { ctx, page, erreurs, o, net: net || { journal: [] } }; // en direct : pas de journal rejoué, rien en vol à attendre (complet déjà vérifié)
  }
  for (let k = 1; k <= TOURS; k++) {
    try {
      const dos = path.join("/tmp", `vrai-reponses-${process.pid}-${k}`), H = Date.now(); let m, b;
      if (k % 2) { m = await direct(SM, `tour ${k} main`, { garde: dos, fige: H }); b = await direct(SB, `tour ${k} branche`); } else { b = await direct(SB, `tour ${k} branche`); m = await direct(SM, `tour ${k} main`, { garde: dos, fige: H }); }
      ok("vraies API", `tour ${k} : la branche affiche la liste, puis tout arrive et le bandeau provisoire part`, b.o.liste_s != null && b.o.complet_s != null, `liste ${b.o.liste_s} s (main ${m.o.liste_s} s), complet ${b.o.complet_s} s (main ${m.o.complet_s} s)`);
      ok("vraies API", `tour ${k} : 0 erreur JS (main et branche)`, !m.erreurs.length && !b.erreurs.length, [...m.erreurs, ...b.erreurs].slice(0, 3));
      if (m.o.complet_s == null) { ok("vraies API", `tour ${k} : réponses de main complètes pour comparer`, false, fs.existsSync(dos) ? fs.readdirSync(dos) : null); }
      else {
        const rej = await eg.ouvrir(nav, SB, dos, H), A = await eg.mesurer(m), B = await eg.mesurer({ ...rej }), r = await eg.comparer(A, B, m, rej);
        ok("vraies API", `tour ${k} : à réponses et horloge égales, branche = main (${Object.keys(A.plans).length} plans, ${A.notes.cas} notes, écran)`, r.egal, r.egal ? `0 différence ; 1er : ${A.ecran.reco.nom} ${A.ecran.reco.note}` : r);
        await rej.ctx.close();
      }
      if (k === 1) for (const [x, n] of [[m, "main"], [b, "branche"]]) { await dormir(2500); await x.page.screenshot({ path: path.join(OUT, `vrai_accueil_${n}.png`) }); await x.page.screenshot({ path: path.join(OUT, `vrai_page_${n}.png`), fullPage: true }); }
      await m.ctx.close(); await b.ctx.close();
    } catch (e) { ok("vraies API", `tour ${k} sans plantage du banc`, false, e.stack.slice(0, 500)); }
    if (k < TOURS && !SIM) await dormir(20000);
  }
  try {
    const o = await direct(SB, "service worker", { sw: true }); await o.page.evaluate(() => navigator.serviceWorker.ready); await dormir(3000);
    const couper = async x => { o.net.toutCoupe = x; await o.ctx.setOffline(x); };
    await couper(true); let t = Date.now(); await o.page.goto(SB.url, { waitUntil: "domcontentloaded" }); await o.page.waitForFunction(() => document.querySelectorAll("#list .spot").length >= 16, null, { timeout: 20000 });
    let v = await o.page.evaluate(VUE); ok("vraies API", "sans réseau : liste et bandeau", /pas de réseau/i.test(v.bandeau || ""), `${((Date.now() - t) / 1000).toFixed(1)} s ; ${v.bandeau}`); await o.page.screenshot({ path: path.join(OUT, "vrai_sans_reseau.png") });
    await couper(false); t = Date.now(); const parti = await o.page.waitForFunction(() => document.querySelector("#banner").hidden, null, { timeout: 90000 }).then(() => true).catch(() => false);
    ok("vraies API", "retour du réseau : bandeau parti tout seul", parti, `${((Date.now() - t) / 1000).toFixed(1)} s`); ok("vraies API", "sans réseau et retour : 0 erreur JS", !o.erreurs.length, o.erreurs); await o.ctx.close();
  } catch (e) { ok("vraies API", "sans réseau et retour, sans plantage du banc", false, e.stack.slice(0, 500)); }
  await nav.close(); await SM.fermer(); await SB.fermer();
  const n = res.controles.filter(c => c.ok).length, tot = res.controles.length;
  const lignes = res.requetes.map(r => `| ${r.ouverture} | ${r.service} | ${r.debut.slice(11, 23)} | ${r.ms} | ${r.code ?? r.echec} |`);
  fs.writeFileSync(path.join(OUT, "RESULTATS.md"), [`# ${SIM ? "SIMULATION (réponses rejouées)" : "Vraies API"} : ${n}/${tot}`, "", ...res.controles.map(c => `- ${c.ok ? "✅" : "❌"} ${c.nom} — ${(typeof c.detail === "string" ? c.detail : JSON.stringify(c.detail) || "").slice(0, 400)}`), "",
    "| Ouverture | Heure (UTC) | Liste (s) | Complet (s) | 1er affiché | 1er final |", "|---|---|---|---|---|---|", ...res.ouvertures.map(o => `| ${o.cle} | ${o.heure.slice(11, 19)} | ${o.liste_s} | ${o.complet_s} | ${o.premier} | ${o.final} |`), "",
    "| Ouverture | Service | Début (UTC) | Durée (ms) | Réponse |", "|---|---|---|---|---|", ...lignes].join("\n") + "\n");
  fs.writeFileSync(path.join(OUT, "resultats.json"), JSON.stringify(res, null, 1));
  console.log(`\n${n}/${tot}`); process.exit(n === tot ? 0 : 1);
})();
