// Non-régression : un scénario par défaut trouvé par les contrôles du 24 déc. 2026. Chacun échoue sur la version 17202f5 (sauf mention).
// Chaque scénario renvoie [[nom, vrai/faux, détail], …] et peut être lancé seul (mutations.js s'en sert).
const { RACINE, serveur, Reseau, instrumenter, TEL, dormir, fs, path } = require("./outil.js");
const eg = require("./egalite.js");
const P = "non-régression", HEURE = 3600000;
const VUE = () => { const $ = s => document.querySelector(s), vis = e => !!e && !e.hidden && e.getClientRects().length > 0, pr = $("#provisoire"), t = e => e ? e.innerText.replace(/\s+/g, " ").trim() : null;
  return { n: document.querySelectorAll("#list .spot").length, prov: vis(pr) ? t(pr) : null, manque: vis(pr) ? pr.dataset.manque || "" : "", bandeau: vis($("#banner")) ? t($("#banner")) : null, reco: t($("#reco")), nom: t($("#reco h2")), bas: t($("#fresh")), maj: vis($("#majAppli")) ? t($("#majAppli")) : null }; };
const classes = page => page.evaluate(eg.ECRAN).then(e => JSON.stringify(e.classes));
const attendre = async (f, ms, pas = 200) => { const t = Date.now(); for (;;) { const v = await f().catch(() => null); if (v) return (Date.now() - t) / 1000 || 0.001; if (Date.now() - t > ms) return null; await dormir(pas); } };
const vue = o => o.page.evaluate(VUE);
const s = x => x == null ? "jamais" : x.toFixed(1) + " s";

// x = { nav, MAIN, REP, H, srv (serveur de la branche, app.js instrumenté), nouveauSrv(racine), REF (liste finale de main) }
const page = (x, opt = {}) => eg.ouvrir(x.nav, x.srv, x.REP, x.H, opt);
const avec = async (x, opt, f) => { const o = await page(x, opt); try { const l = await f(o); const d = o.net.differentes; l.push(["0 erreur JS, demandes conformes", !o.erreurs.length && !d.length, o.erreurs.length || d.length ? [...o.erreurs, ...d] : null]); return l; } finally { await o.ctx.close(); } };
const avecSW = async (x, srv, f) => {
  const ctx = await x.nav.newContext({ ...TEL, serviceWorkers: "allow" }), net = new Reseau(x.REP, {}, { horloge: x.H }); await net.brancher(ctx);
  const p = await ctx.newPage(), erreurs = [], o = { ctx, net, page: p, erreurs, navs: 0 }; p.on("pageerror", e => erreurs.push(e.message)); p.on("framenavigated", fr => { if (fr === p.mainFrame()) o.navs++; });
  await p.clock.setFixedTime(new Date(x.H)); try { return await f(o); } finally { await ctx.close(); await srv.fermer(); }
};
const swPret = p => attendre(() => p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return !!(r && r.active && r.active.state === "activated" && !r.installing && navigator.serviceWorker.controller); }), 15000);

const NR = {
  A1: { nom: "météo gardée < 45 min + débits muets", f: x => avec(x, { memoire: { cp_data2: eg.fabrique(x.REP, x.H).previsions(1 / 3) }, regles: { debit: "muet", habituel: "muet" } }, async o => {
    const t = await attendre(async () => (await vue(o)).n >= 16, 20000, 60); return [["liste en moins de 3 s", t != null && t < 3, s(t)]]; }) },

  A2: { nom: "ancienne page gardée + nouveau code (v32 → branche)", f: async x => {
    const out = [];
    for (const [nom, regler, but] of [["index lent (8 s)", S => { S.retard["/index.html"] = 8000; }, "liste"], ["index jamais reçu", S => { S.retard["/index.html"] = 600000; }, "message"], ["ancien index resservi par le serveur (cache)", S => { const vieux = fs.readFileSync(path.join(x.MAIN, "index.html"), "utf8"); S.remplace["/index.html"] = () => vieux; }, "message"],
      // La nouvelle page existe, mais l'ouverture reçoit toujours l'ancienne (nouveau service worker impossible à installer) : le piège à boucle.
      ["nouvelle page jamais servie à l'ouverture", S => { S.retard["/index.html"] = q => q.headers["sec-fetch-mode"] === "navigate" ? 9000 : 0; S.code["/js/regles.js"] = 404; }, "message"]]) {
      const S = await x.nouveauSrv(x.MAIN);
      out.push(...await avecSW(x, S, async o => {
        await o.page.goto(S.url); await o.page.waitForSelector("#list .spot"); await swPret(o.page);
        S.racine = RACINE; regler(S); o.navs = 0; o.erreurs.length = 0;
        await o.page.goto(S.url, { waitUntil: "commit", timeout: 30000 }); const t0 = Date.now(); let vide = 0, pire = 0, msg = null, liste = null, avant = Date.now();
        while (Date.now() - t0 < 50000) { const v = await vue(o).catch(() => null), n = Date.now();
          if (v && !v.n && !v.maj && !(v.reco || "").length) { vide += n - avant; pire = Math.max(pire, vide); } else if (v) vide = 0; avant = n;
          if (v && v.maj) msg = v.maj; if (v && v.n >= 16) { liste = (n - t0) / 1000; if (but === "liste" || n - t0 > 12000) break; } if (but === "message" && msg && /rouvre|recharge/i.test(msg) && n - t0 > 40000) break; await dormir(200); }
        const r = [[`${nom} : jamais d'écran vide plus de 2,5 s`, pire < 2500, `au pire ${pire} ms ; message : ${msg}`], [`${nom} : pas de rechargement en boucle`, o.navs <= 3, `${o.navs} ouverture(s) de page`],
          [`${nom} : ${but === "liste" ? "la liste finit par s'afficher" : "liste ou message clair avec quoi faire"}`, but === "liste" ? liste != null : liste != null || /rouvre|recharge/i.test(msg || ""), `liste ${s(liste)} ; ${msg}`]];
        if (but === "liste") r.push([`${nom} : 0 erreur JS`, !o.erreurs.length, o.erreurs]);
        return r; }));
    }
    return out; } },

  A3: { nom: "coupure brève pendant que la mer tarde", f: async x => {
    const out = []; // la mer arrive à 6 s : après le retour du réseau (1er cas), ou PENDANT la coupure (2e cas, celui du défaut)
    for (const [nom, retour] of [["réseau revenu avant la mer", 2700], ["mer reçue pendant la coupure", 7500]]) out.push(...(await avec(x, { regles: { mer: 6000 } }, async o => {
      const t0 = Date.now(), reseau = oui => o.page.evaluate(oui => { Object.defineProperty(navigator, "onLine", { get: () => oui, configurable: true }); window.dispatchEvent(new Event(oui ? "online" : "offline")); }, oui);
      await dormir(2200); await reseau(false); await dormir(400); const v1 = await vue(o); await dormir(Math.max(0, retour - (Date.now() - t0))); await reseau(true);
      // Le retour du réseau relance une mise à jour 3 s après (voulu) : on juge quand plus rien n'est en vol depuis 2 s.
      for (let k = 0, calme = 0; k < 120 && calme < 10; k++) { calme = o.net.journal.some(e => !["tuile", "photo_image"].includes(e.s) && e.fin == null) || Date.now() - t0 < retour + 3800 ? 0 : calme + 1; await dormir(200); }
      const v = await vue(o); return [["la coupure est dite", /pas de réseau/i.test(v1.bandeau || ""), v1.bandeau], ["« Pas de réseau » effacé une fois tout reçu", !v.bandeau && !v.prov, `bandeau ${v.bandeau} ; provisoire ${v.prov}`], ["classement final de main", await classes(o.page) === x.REF, null]]; })).map(([n, b, d]) => [`${nom} : ${n}`, b, d]));
    return out; } },

  B1: { nom: "mer reçue mais vide (valeurs null)", f: async x => {
    const F = eg.fabrique(x.REP, x.H), vide = depuis => F.json(l => { l.forEach(z => { z.hourly.wave_height = z.hourly.wave_height.map((v, k) => Date.parse(z.hourly.time[k]) >= depuis ? null : v); }); });
    const a = await avec(x, { modif: { mer: vide(0) } }, async o => { await o.page.waitForSelector("#list .spot"); await dormir(3500); const v = await vue(o); return [["mer toute vide : bandeau provisoire qui parle de la mer", /mer/.test(v.manque), v.prov], ["… et la houle des bouées compte en attendant", /bouées/.test(v.prov || "") && await o.page.evaluate(() => { const T = window.__T; return T.planFor(T.departDate()).filter(r => r.feasible).every(r => r.best.factors.find(z => z.k === "Mer").note != null); }), null]]; });
    const b = await avec(x, { modif: { mer: vide(x.H + 30 * HEURE) } }, async o => { await o.page.waitForSelector("#list .spot"); await dormir(3000); await o.page.selectOption("#pDay", "3"); await dormir(500); const v = await vue(o); return [["mer coupée au-delà de 30 h, sortie dans 3 jours : bandeau", /mer/.test(v.manque) && /houle/i.test(v.prov), v.prov]]; });
    return [...a, ...b]; } },

  B2: { nom: "points hors classement : aucune note dans le carnet ni dans le ticket", f: x => avec(x, {}, async o => {
    await eg.pret(o.page); await dormir(500); const r = [];
    await o.page.evaluate(() => { window.__urls = []; window.open = u => { window.__urls.push(u); return null; }; });
    for (const id of [5, 18, 19, 20, 28, 29]) {
      await o.page.evaluate(async id => { const $ = q => document.querySelector(q); window.__T.showView("carnet"); $("#fSpot").value = String(id); $("#carnetForm").requestSubmit(); }, id); await dormir(150);
      const carnet = await o.page.evaluate(() => document.querySelector("#carnetList .entry").innerText.replace(/\s+/g, " "));
      await o.page.evaluate(() => window.__T.showView("sortie")); await o.page.evaluate(id => window.__T.openSpot(id), id);
      const url = await o.page.evaluate(() => { const $ = q => document.querySelector(q); $("#hereBtn").click(); $('[data-rel="eau"][data-val="claire"]').click(); $("#relSave").click(); $("#sheetClose").click(); window.__T.showView("carnet"); $("#sendBtn").click(); const y = document.querySelector("#sentYes"); if (y) y.click(); return window.__urls[window.__urls.length - 1]; });
      const corps = new URL(url).searchParams.get("body") || "", noteCarnet = /note prévue|loup \d+|\/100/.test(carnet), noteTicket = /note_loup|note_dorade|"note/.test(corps);
      if (id === 5) r.push(["témoin, poste 5 : les notes sont bien dans le carnet et dans le ticket", noteCarnet && noteTicket, carnet.slice(0, 160)]);
      else r.push([`poste ${id} : pas de note dans le carnet`, !noteCarnet, noteCarnet ? carnet : null], [`poste ${id} : pas de note dans l'adresse du ticket`, corps.includes(`"poste":${id}`) && !noteTicket, noteTicket ? corps.slice(-600) : null]);
    }
    return r; }) },

  B3: { nom: "débits trop vieux", f: async x => {
    const F = eg.fabrique(x.REP, x.H);
    const a = await avec(x, { modif: { debit_rhone: F.decaler(40) } }, async o => { await o.page.waitForSelector("#list .spot"); await dormir(3500); const v = await vue(o); return [["station du Rhône figée depuis 40 h : dite dans le bandeau", /debit/.test(v.manque) && /Rhône/.test(v.prov), v.prov], ["… et pas comptée « 5/5 » en bas de page", !/5\/5 fleuves/.test(v.bas), v.bas]]; });
    const b = await avec(x, { memoire: { cp_flow: F.debits(72) }, regles: { debit: "coupe" } }, async o => { await o.page.waitForSelector("#list .spot"); await dormir(3500); const v = await vue(o); return [["débits gardés depuis 72 h, plus de réponse : dits dans le bandeau", /debit/.test(v.manque) && /Rhône/.test(v.prov), v.prov]]; });
    return [...a, ...b]; } },

  B4: { nom: "débits en panne puis rétablis", f: x => avec(x, { regles: { debit: "echec" } }, async o => {
    await o.page.waitForSelector("#list .spot"); await dormir(3000); const v0 = await vue(o); o.net.regles.debit = "ok"; const t = await attendre(async () => !(await vue(o)).prov, 45000); await dormir(500);
    return [["panne dite", /debit/.test(v0.manque), v0.prov], ["débits revenus seuls, sans toucher", t != null, s(t)], ["classement final de main", await classes(o.page) === x.REF, null]]; }) },

  B5: { nom: "mémoire du téléphone pleine", f: async x => {
    const noter = o => o.page.evaluate(() => { window.__T.showView("carnet"); document.querySelector("#carnetForm").requestSubmit(); return document.querySelector("#toast").innerText; });
    const a = await avec(x, {}, async o => { await eg.pret(o.page); await o.page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException("plein", "QuotaExceededError"); }; }); const m = await noter(o), i = await o.page.evaluate(() => document.querySelector("#exportInfo").innerText);
      const [d] = await Promise.all([o.page.waitForEvent("download", { timeout: 8000 }).catch(() => null), o.page.click("#exportFileBtn")]), j = d ? JSON.parse(fs.readFileSync(await d.path(), "utf8")) : null;
      return [["écriture impossible : l'appli le dit, pas de fausse confirmation", /pas gardé|pleine/i.test(m) && !/^Sortie enregistrée/.test(m), `${m} ; ${i}`], ["la sortie non gardée part quand même dans le fichier", !!j && j.carnet.length === 1, null]]; });
    const b = await avec(x, {}, async o => { await eg.pret(o.page); await dormir(500);
      const plein = await o.page.evaluate(() => { let n = 1 << 20, l = "", k = 0; while (n >= 1) { try { localStorage.setItem("bourrage" + k, "x".repeat(n)); k++; } catch (e) { n = Math.floor(n / 2); } } try { localStorage.setItem("essai", "xxxxxxxxxx"); return false; } catch (e) { return true; } });
      const m = await noter(o); await dormir(300); await o.page.reload(); await o.page.waitForFunction(() => window.__T); const n = await o.page.evaluate(() => JSON.parse(localStorage.getItem("cp_carnet") || "[]").length);
      return [["mémoire vraiment remplie : la sortie est gardée quand même (prévisions effacées à sa place), et retrouvée après rechargement", plein && n === 1, `${m} ; ${n} sortie(s)`]]; });
    return [...a, ...b]; } },

  B6: { nom: "houle.json absent", f: x => avec(x, { regles: { houle: "echec" } }, async o => { await o.page.waitForSelector("#list .spot"); await dormir(3000); const v = await vue(o); return [["dit dans la ligne du bas", /bouée/i.test(v.bas), v.bas]]; }) },

  B7: { nom: "départ changé pendant le calcul des routes", f: async x => {
    const ROUTES = JSON.parse(fs.readFileSync(path.join(x.REP, "routes.json"), "utf8")), moitie = t => { const j = JSON.parse(t); j.durations[0] = j.durations[0].map(v => v / 2); return JSON.stringify(j); };
    const poulx = u => u.includes(`/driving/${global.window.HOME.lon},${global.window.HOME.lat};`);
    const jouer = (lent) => avec(x, { libre: ["routes"], regles: { routes: (n, u) => poulx(u) ? (lent === "ancien" ? 5000 : lent === "croise" ? 2600 : "ok") : { attendre: lent === "ancien" ? 300 : lent === "croise" ? 6000 : 2500, modif: moitie } } }, async o => {
      await o.ctx.grantPermissions(["geolocation"]); await o.ctx.setGeolocation({ latitude: 43.6, longitude: 3.9 }); await o.page.waitForSelector("#list .spot", { timeout: 20000 });
      await o.page.click("#gpsBtn"); await dormir(700); if (lent === "croise") await dormir(2500); const pendant = await vue(o); await dormir(6500); const r = await o.page.evaluate(() => { const T = window.__T; return { mins: T.state.drive.mins, src: T.state.drive.src, garde: JSON.parse(localStorage.getItem("cp_drive")).mins }; }), v = await vue(o);
      const ap = z => z.marche_min ?? 10, att = global.window.SPOTS.every((z, k) => r.mins[z.id] === Math.round(ROUTES.durations[0][k + 1] / 2 / 60) + ap(z));
      const l = [[`${{ ancien: "ancienne réponse arrivée après la nouvelle", nouveau: "nouvelle réponse lente", croise: "ancienne réponse arrivée pendant qu'on attend la nouvelle" }[lent]} : temps de route du nouveau départ`, att && JSON.stringify(r.mins) === JSON.stringify(r.garde), { poste5: r.mins[5] }], ["… départ dit en bas de page, bandeau parti", /ma position/.test(v.bas) && !v.prov, `${v.bas.slice(-70)} ; ${v.prov}`]];
      if (lent !== "ancien") l.push(["… pendant l'attente, le bandeau dit que les routes manquent", /routes/.test(pendant.manque), pendant.prov]); return l; });
    return [...await jouer("ancien"), ...await jouer("nouveau"), ...await jouer("croise")]; } },

  B8: { nom: "interdictions à la minute près (400 fenêtres au hasard)", f: x => avec(x, {}, async o => {
    await eg.pret(o.page); const r = await o.page.evaluate(() => {
      const T = window.__T, P = T.state.plan, sp = T.SPOTS.find(z => z.id === 5), route = T.state.drive, faux = []; let g = 12345; const al = n => (g = (g * 1103515245 + 12345) % 2147483648) % n, p2 = v => String(v).padStart(2, "0"); let touchees = 0, demies = 0;
      for (let k = 0; k < 400; k++) {
        const de = al(96) * 15, dur = (1 + al(60)) * 15, a = (de + dur) % 1440; if (de === a) continue; const h = m => `${p2(Math.floor(m / 60))}:${p2(m % 60)}`;
        sp.interdit = [{ du: "12-01", au: "01-31", de: h(de), a: h(a), quoi: "EXEMPLE FABRIQUÉ", source: "https://exemple.test", verifie: "2026-12-24" }];
        const m = 20 + al(90); T.state.drive = { ...route, mins: { ...route.mins, 5: m } }; Object.assign(P, { species: "loup", day: 1 + al(4), depart: h(al(96) * 15), hours: 3 + al(12) / 2 });
        const x = T.planFor(T.departDate()).find(z => z.spot.id === 5), fin = x.start.getTime() + (P.hours * 60 - 2 * m) * 60000; if (fin <= x.start.getTime()) continue; let permis = 0, total = 0;
        for (let t = x.start.getTime(); t < fin; t += 60000) { const d = new Date(t), q = d.getHours() * 60 + d.getMinutes(), non = de < a ? q >= de && q < a : q >= de || q < a; total++; if (!non) permis++; }
        if (permis < total) touchees++; if (x.start.getMinutes() > 30) demies++;
        if (Math.abs(x.fishMin - permis) > 0.01 || (x.feasible && permis < 45)) faux.push({ depart: P.depart, h: P.hours, route: m, de: h(de), a: h(a), appli: x.fishMin, vrai: permis });
      }
      delete sp.interdit; T.state.drive = route; return { faux, touchees, demies }; });
    return [["minutes de pêche permises = compte fait minute par minute", !r.faux.length && r.touchees > 100 && r.demies > 50, r.faux.length ? { faux: r.faux.length, exemple: r.faux[0] } : `${r.touchees} fenêtres touchées, ${r.demies} arrivées après la demie`]]; }) },

  TI: { nom: "tous les postes interdits", f: async x => {
    const S = await x.nouveauSrv(RACINE); S.remplace["/js/spots.js"] = t => t + `\n;window.SPOTS.forEach(s => { s.interdit = [{ du: "01-01", au: "12-31", quoi: "EXEMPLE FABRIQUÉ", source: "https://exemple.test", verifie: "2026-12-24" }]; });\n`;
    try { return await avec({ ...x, srv: S }, {}, async o => { await eg.pret(o.page); await dormir(500); const v = await vue(o); return [["l'appli dit d'abord que c'est interdit, pas que la route est trop longue", /^(Pêche|Tous?).*interdit/i.test(v.reco || ""), v.reco]]; }); } finally { await S.fermer(); } } },

  F404: { nom: "fichiers du site en erreur après une ouverture normale", f: async x => {
    const S = await x.nouveauSrv(RACINE); return avecSW(x, S, async o => { await o.page.goto(S.url); await eg.pret(o.page); await swPret(o.page); await dormir(1500);
      Object.assign(S.code, { "/js/app.js": 404, "/index.html": 503, "/css/style.css": 500, "/vendor/leaflet/leaflet.js": 404 }); o.erreurs.length = 0; await o.page.goto(S.url, { waitUntil: "domcontentloaded" }); const t = await attendre(async () => (await vue(o)).n >= 16, 12000);
      return [["404 et 503 du serveur : la copie gardée sert (liste, carte, style)", t != null && await o.page.evaluate(() => !!document.querySelector("#map.leaflet-container") && getComputedStyle(document.querySelector("nav.bottom")).position === "fixed"), s(t)], ["0 erreur JS", !o.erreurs.length, o.erreurs]]; }); } },

  RR: { nom: "règles rappelées sous le « Meilleur choix »", f: x => avec(x, {}, async o => {
    await eg.pret(o.page); await dormir(500); const r = await o.page.evaluate(() => { const T = window.__T, out = [], n = t => t.replace(/\s+/g, " "); T.SPOTS.filter(z => !z.horsClassement).forEach(z => { const route = T.state.drive; T.state.drive = { ...route, mins: Object.fromEntries(T.SPOTS.map(y => [y.id, y.id === z.id ? 30 : 900])) }; T.render(); const e = document.querySelector("#reco .reco-regle"), h = document.querySelector("#reco h2");
      const a = z.reglement || (/interdi|règlement|restriction/i.test(z.attention || "") ? z.attention : ""); out.push({ id: z.id, premier: h && n(h.innerText) === n(z.name), attendu: !!a, vu: !!e, texte: !e || !a || n(e.textContent).includes(n(a)) }); T.state.drive = route; }); T.render(); return out; });
    const carnon = r.find(z => z.id === 11), faux = r.filter(z => !z.premier || z.attendu !== z.vu || !z.texte); return [["Carnon (11) en tête : règle visible", !!carnon && carnon.vu && carnon.attendu, carnon], [`${r.length} postes mis en tête un par un : règle présente quand la fiche en a une, absente sinon, texte entier`, !faux.length, faux.length ? faux : `${r.filter(z => z.vu).length} avec règle`]]; }) },

  R1: { nom: "page rechargée pendant le téléchargement", f: async x => {
    const out = []; for (const ms of [120, 200, 280, 360, 700]) { const o = await page(x, { regles: { debit_rhone: 300, debit_vidourle: 100, habituel: 50, mer: 400 } }); try { await dormir(ms); await o.page.reload(); const t = await attendre(async () => { const v = await vue(o); return v.n >= 16 && !v.prov && !v.bandeau; }, 12000);
      await dormir(400); const f = await o.page.evaluate(() => Object.values(window.__T.state.flows || {}).filter(z => z.ref).length), bon = await classes(o.page) === x.REF; out.push([`rechargée après ${ms} ms : les 5 fleuves arrivent et le classement est celui de main`, t != null && f === 5 && bon && !o.erreurs.length, `${s(t)} ; ${f}/5 fleuves ; ${(await vue(o)).nom}`]); } finally { await o.ctx.close(); } } return out; } },

  V1: { nom: "vieille réponse arrivée après une plus récente", f: async x => {
    const F = eg.fabrique(x.REP, x.H), autre = { meteo_modeles: F.fois(/wind_speed/, 3), mer: F.fois(/wave_height/, 5) }, out = [], pic = (l, re) => Math.max(...l.flatMap(z => Object.entries(z.hourly).filter(([k]) => re.test(k)).flatMap(([, t]) => t.map(v => v ?? 0)))), pics = [pic(F.lire("meteo_modeles"), /wind_speed/), pic(F.lire("mer"), /wave_height/)];
    for (const qui of ["meteo_modeles", "mer"]) out.push(...await avec(x, { regles: { [qui]: n => n === 1 ? { attendre: 6000, modif: autre[qui] } : "ok" } }, async o => {
      await dormir(1500); await o.page.click("#refreshBtn"); const t = await attendre(async () => { const v = await vue(o); return v.n >= 16 && !v.prov; }, 4000); await dormir(6500);
      return [[`${qui} : « Mettre à jour » prend la réponse récente, la vieille ne l'écrase pas à l'écran`, t != null && await classes(o.page) === x.REF, s(t)], /* constat seulement (main fait pareil) : */ ...(x.constats ? (x.constats[`${qui} : la vieille réponse remplace la récente dans la mémoire du téléphone`] = !(await o.page.evaluate(([v, m]) => { const c = JSON.parse(localStorage.getItem("cp_data2")), pic = (l, re) => Math.max(...l.flatMap(z => Object.entries(z.hourly).filter(([k]) => re.test(k)).flatMap(([, t]) => t.map(x => x ?? 0)))); return Math.abs(pic(c.f, /wind_speed/) - v) < 0.01 && Math.abs(pic(c.s, /wave_height/) - m) < 0.01; }, pics)), []) : [])]; })); return out; } },

  // --- 3e contrôle (24 déc. 2026, matin) : chaque scénario échoue sur c709cf0
  C1: { nom: "sortie notée sans prévision de mer", f: async x => {
    const j = h => new Date(x.H - h * HEURE), p2 = v => String(v).padStart(2, "0"), snap = (v, prov) => ({ wind: 10, windDir: 0, gust: 15, hsLocal: null, sea: "?", light: "jour", scoreLoup: v, scoreDorade: v, merProvisoire: prov });
    const sortie = (k, d, sn) => ({ id: +d + k, date: `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`, start: `${p2(d.getHours())}:00`, dur: 2, spotId: 5, species: "loup", nLoup: k === 0 ? 1 : 0, nDorade: 0, lure: "", notes: "", snapshot: sn });
    const lire = o => o.page.evaluate(() => { const T = window.__T, L = T.learnFor(T.SPOTS.find(z => z.id === 5), "loup", 0.5); return { f: +L.factor.toFixed(6), n: L.n, c: T.state.carnet.map(e => e.snapshot && [e.snapshot.merProvisoire || "", e.snapshot.scoreLoup, e.snapshot.hsLocal]), range: (JSON.parse(localStorage.getItem("cp_carnet")) || []).map(e => e.snapshot && e.snapshot.merProvisoire || ""),
      juste: T.state.carnet.map(e => { const t = new Date(`${e.date}T${e.start}`), i = T.state.data.times.findIndex(z => Math.abs(z - t) < 1800001); return i < 0 ? null : window.MODEL.score(T.SPOTS.find(z => z.id === 5), "loup", T.conditions(T.SPOTS.find(z => z.id === 5), i)).score; }) }; });
    const essai = c => avec(x, { carnet: c, releves: [] }, async o => { await eg.pret(o.page); await dormir(700); return [await lire(o)]; }).then(l => l[0]);
    const recent = await essai([0, 1, 2, 3, 4].map(k => sortie(k, j(6 + k), snap(90, "mer inconnue"))));
    const vieux = [0, 1, 2, 3, 4].map(k => sortie(k, j(24 * 60 + k), snap(90, "houle de la bouée"))), ailleurs = [0, 1, 2, 3, 4].map(k => ({ ...sortie(k, j(24 * 70 + k), snap(40)), spotId: 15, nLoup: k < 3 ? 1 : 0 }));
    const a = await essai([...vieux, ...ailleurs]), b = await essai([...vieux.map(e => ({ ...e, snapshot: null })), ...ailleurs]), c = await essai([...vieux.map(e => ({ ...e, snapshot: { ...e.snapshot, merProvisoire: undefined } })), ...ailleurs]);
    return [["mer arrivée : note et conditions recalculées, et rangées dans le téléphone", recent.c.every((z, k) => z[0] === "" && z[1] === recent.juste[k] && z[2] != null) && recent.range.every(z => z === ""), recent],
      ["sortie trop ancienne pour être recalculée : sa fausse note ne compte pas", a.f === b.f && a.f !== c.f, { note_fausse_marquee: a.f, sans_note: b.f, note_prise_au_serieux: c.f }]]; } },

  C2: { nom: "appli restée ouverte 33 h", f: x => avec(x, { libre: ["debit_rhone", "debit_orb", "debit_lez", "debit_vidourle", "debit_herault"] }, async o => {
    await eg.pret(o.page); await dormir(500); const demandes = () => o.net.journal.filter(e => e.s === "meteo_modeles").length, n0 = demandes(), jour0 = await o.page.evaluate(() => document.querySelector("#goDay").options[2].text);
    o.net.regles = { meteo_modeles: 2500 }; await o.page.clock.setFixedTime(new Date(x.H + 33 * HEURE)); await o.page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await dormir(400); const v = await vue(o); await dormir(4500); const w = await vue(o), jour1 = await o.page.evaluate(() => document.querySelector("#goDay").options[2].text);
    return [["au retour : date des prévisions dite, « provisoire », et météo redemandée", demandes() === n0 + 1 && /Prévisions reçues/.test(v.bandeau || "") && /\(provisoire\)/i.test(v.reco || ""), { avant: n0, apres: demandes(), bandeau: v.bandeau, reco: (v.reco || "").slice(0, 60) }],
      ["puis le bandeau du haut part et la date est celle du moment", !w.bandeau && w.bas !== v.bas, w.bas.slice(0, 60)], ["liste des jours refaite", jour0 !== jour1, `${jour0} → ${jour1}`]]; }) },

  C3: { nom: "extrait de la règle", f: x => avec(x, {}, async o => {
    await eg.pret(o.page); await dormir(500); const r = await o.page.evaluate(() => { const T = window.__T, route = T.state.drive, out = {}; for (const id of [3, 6, 9, 11, 12, 16, 27]) { T.state.drive = { ...route, mins: Object.fromEntries(T.SPOTS.map(y => [y.id, y.id === id ? 30 : 900])) }; T.render(); const e = document.querySelector("#reco .reco-regle"), z = e && (e.querySelector("summary") || e); out[id] = z ? z.innerText.replace(/\s+/g, " ") : null; } T.state.drive = route; T.render(); return out; });
    const veut = { 3: /interdite du 15 juin au 15 septembre/, 6: /leurre interdit dans le port/, 9: /aucune restriction du 1er novembre au 30 avril/, 11: /Pêche interdite depuis les ouvrages du port/, 12: /restriction horaire en saison/, 16: /pêche à la ligne interdite/, 27: /interdite depuis les jetées, enrochements et épis/ };
    return Object.entries(veut).map(([id, re]) => [`poste ${id} : la phrase qui interdit est visible sans rien ouvrir`, re.test(r[id] || ""), r[id]]); }) },

  C4: { nom: "règles signalées dans la liste et les ex aequo", f: x => avec(x, {}, async o => {
    await eg.pret(o.page); await dormir(500); const r = await o.page.evaluate(() => { const T = window.__T, P = T.state.plan, regle = z => !z.horsClassement && !!(z.reglement || /interdi|règlement|restriction/i.test(z.attention || "")), par = Object.fromEntries(T.SPOTS.map(z => [z.id, z])), faux = [], garde = { ...P }; let vus = 0;
      for (const species of ["loup", "dorade", "les deux"]) for (const day of [0, 1, 2, 3, 4]) for (const depart of ["05:00", "08:00", "13:00", "17:00"]) { Object.assign(P, { species, day, depart, hours: 6 }); T.render();
        document.querySelectorAll("#list .spot").forEach(e => { if (!!e.querySelector(".regles-a-lire") !== regle(par[+e.dataset.id])) faux.push([+e.dataset.id, "liste"]); });
        document.querySelectorAll("#reco .reco-egaux [data-open]").forEach(e => { const t = e.nextSibling.textContent; if (/⚠ règles/.test(t) !== regle(par[+e.dataset.open])) faux.push([+e.dataset.open, t]); else if (/⚠/.test(t)) vus++; }); }
      Object.assign(P, garde); T.render(); return { faux, vus }; });
    return [["60 sorties : « ⚠ règles » là où la fiche en a, et nulle part ailleurs", !r.faux.length && r.vus > 0, r.faux.length ? r.faux.slice(0, 5) : `${r.vus} ex aequo signalés`]]; }) },

  C6: { nom: "Hub'Eau en panne et coups d'œil répétés", f: x => avec(x, { regles: { debit: "echec", habituel: "echec" }, libre: ["debit_rhone", "debit_orb", "debit_lez", "debit_vidourle", "debit_herault"] }, async o => {
    await attendre(async () => (await vue(o)).n >= 16, 9000); await dormir(500);
    for (let k = 1; k <= 8; k++) { await o.page.clock.setFixedTime(new Date(x.H + k * 2 * 60000)); await o.page.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await dormir(3400); }
    const n = o.net.journal.filter(e => e.s === "habituel_rhone").length; return [["8 retours en 16 min : 5 essais au plus, puis pause de 10 min", n >= 2 && n <= 5, `${n} essais`]]; }) },

  C7: { nom: "bandeau du haut la nuit", f: x => avec(x, {}, async o => {
    await eg.pret(o.page); const c = await o.page.evaluate(() => { const b = document.querySelector("#banner"); b.hidden = false; b.textContent = "x"; const lum = t => { const [r, g, v] = t.match(/[\d.]+/g).map(Number).map(z => { z /= 255; return z <= 0.03928 ? z / 12.92 : ((z + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * v; };
      return ["jour", "nuit"].map(t => { document.documentElement.dataset.theme = t; const k = getComputedStyle(b), a = lum(k.color), d = lum(k.backgroundColor); return +((Math.max(a, d) + 0.05) / (Math.min(a, d) + 0.05)).toFixed(2); }); });
    return [["contraste d'au moins 4,5 de jour et de nuit", c.every(v => v >= 4.5), c]]; }) },

  C8: { nom: "prévisions gardées de 8 jours, sans réseau", f: x => { const H = x.H + 8 * 24 * HEURE; return avec({ ...x, H }, { regles: { "*": "coupe" }, memoire: { cp_data2: { ...eg.fabrique(x.REP, x.H).previsions(0) } } }, async o => {
    await dormir(3500); const v = await vue(o); return [["l'appli dit que les prévisions sont trop anciennes", /trop ancienne/.test(v.reco || "") && /Pas de réseau/.test(v.bandeau || ""), { reco: v.reco, bandeau: v.bandeau }]]; }); } },

  C9: { nom: "mémoire pleine, carnet enregistré en fichier", f: x => avec(x, { carnet: true, avant: () => { const f = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === "cp_export") throw new DOMException("plein", "QuotaExceededError"); return f.call(this, k, v); }; } }, async o => {
    await eg.pret(o.page); await o.page.evaluate(() => window.__T.showView("carnet")); await o.page.click("#exportFileBtn"); await dormir(300); const t = await o.page.evaluate(() => document.querySelector("#exportInfo").innerText);
    return [["« Dernier fichier » donne l'heure, pas « jamais »", !/jamais/.test(t) && /Tout y est/.test(t), t]]; }) },

  C10: { nom: "réseau coupé, météo de 2 h", f: x => avec(x, {}, async o => {
    await eg.pret(o.page); await dormir(500); await o.page.clock.setFixedTime(new Date(x.H + 2 * HEURE)); await o.ctx.setOffline(true); await dormir(300); const v = await vue(o);
    return [["« Meilleur choix (provisoire) » tout de suite", /\(provisoire\)/i.test(v.reco || "") && /Pas de réseau/.test(v.bandeau || ""), (v.reco || "").slice(0, 50)]]; }) },

  // --- 4e contrôle (24 déc. 2026, après-midi) : chaque scénario échoue sur f95ebc9
  D1: { nom: "appli ouverte à deux endroits", f: async x => {
    const noter = (p, n) => p.evaluate(n => { document.querySelector("#fNotes").value = n; document.querySelector("#carnetForm").requestSubmit(); }, n), range = p => p.evaluate(() => JSON.parse(localStorage.getItem("cp_carnet") || "[]").map(e => e.notes).sort().join(",")), out = [];
    // endormie : la fenêtre A ne reçoit pas le signal « storage » (appli gelée par Android) ; seule la relecture avant d'écrire la protège.
    for (const endormie of [true, false]) out.push(...(await avec(x, { regles: { mer: "echec" }, avant: endormie ? () => { if (!sessionStorage.getItem("B")) window.addEventListener("storage", e => e.stopImmediatePropagation(), true); } : null }, async o => {
      const A = o.page; await attendre(async () => (await vue(o)).n >= 16, 9000); await noter(A, "S1"); await dormir(300);
      o.net.regles = {}; const B = await o.ctx.newPage(); await B.clock.setFixedTime(new Date(x.H + 60000)); await B.goto(x.srv.url); await eg.pret(B); await noter(B, "S2"); await dormir(20); await B.clock.setFixedTime(new Date(x.H + 120000)); await noter(B, "S3"); await dormir(300);
      const vuA = await A.evaluate(() => window.__T.state.carnet.length);
      const t = await attendre(async () => { const v = await vue(o); return !v.prov && !v.bandeau; }, 16000); await dormir(500); const l1 = await range(B), prov = await A.evaluate(() => JSON.parse(localStorage.getItem("cp_carnet")).filter(e => e.snapshot && e.snapshot.merProvisoire).length);
      const del = p => p.evaluate(() => { const b = [...document.querySelectorAll("#carnetList .entry")].find(e => /S1/.test(e.textContent)); b.querySelector("[data-del]").click(); });
      await B.evaluate(() => { const T = window.__T; T.showView("carnet"); }); const a = async (p, min, f) => { await p.clock.setFixedTime(new Date(x.H + min * 60000)); await f(p); await dormir(250); };
      await a(B, 3, p => noter(p, "S5")); await a(A, 4, p => noter(p, "S4")); await a(B, 5, p => noter(p, "S6")); await a(A, 6, del); const l2 = await range(A);
      // Relevés « Je suis sur place » : même règle.
      const relever = p => p.evaluate(() => { window.__T.openSpot(5); document.querySelector("#hereBtn").click(); document.querySelector('#releveBox [data-rel="eau"]').click(); document.querySelector("#relSave").click(); }), nr = p => p.evaluate(() => JSON.parse(localStorage.getItem("cp_releves") || "[]").length);
      await a(A, 7, relever); await a(B, 8, relever); await a(A, 9, relever); await a(B, 10, relever); const r4 = await nr(A); await a(A, 11, p => p.evaluate(() => document.querySelector("#relUndo").click())); const r3 = await nr(A);
      return [["mer revenue dans la 1re fenêtre : les sorties notées dans la 2e restent, note recalculée", t != null && l1 === "S1,S2,S3" && prov === 0, { l1, prov }], ["ajout puis suppression dans la 1re : rien d'autre ne bouge", l2 === "S2,S3,S4,S5,S6", l2], ["relevés notés tour à tour dans les deux, puis un annulé : aucun perdu", r4 === 4 && r3 === 3, { r4, r3 }], ...(endormie ? [] : [["la 1re montre aussi les sorties de la 2e", vuA === 3, vuA]])]; })).map(([n, b, d]) => [`${endormie ? "1re fenêtre endormie" : "deux fenêtres actives"} : ${n}`, b, d]));
    return out; } },

  D2: { nom: "réponse d'Open-Meteo reçue mais abîmée", f: async x => {
    const J = f => t => { const j = JSON.parse(t); return JSON.stringify(f(j) || j); }, sansH = k => J(j => { delete j[k].hourly; }), out = [];
    const vides = J(j => { j.forEach(z => { for (const k in z.hourly) if (k !== "time") z.hourly[k] = z.hourly[k].map(() => null); }); }), sansT = J(j => { j.forEach(z => { z.hourly.time = []; }); });
    const trou = J(j => { j.forEach(z => { for (const k in z.hourly) if (k !== "time") z.hourly[k] = z.hourly[k].map((v, i) => { const t = Date.parse(z.hourly.time[i]); return t > x.H - 2 * HEURE && t < x.H + 24 * HEURE ? null : v; }); }); });
    const vieilles = J(j => { j.forEach(z => { z.hourly.time = z.hourly.time.map(t => { const d = new Date(Date.parse(t + "Z") - 10 * 24 * HEURE); return d.toISOString().slice(0, 16); }); }); });
    const cas = { "mer, une zone sans heures": { mer: sansH(2) }, "mer, une zone vide": { mer: J(j => { j[1] = null; }) }, "mer, 2 zones sur 5": { mer: J(j => j.slice(0, 2)) }, "météo, une zone sans heures": { meteo_modeles: sansH(3), meteo_defaut: sansH(3) }, "météo, liste vide": { meteo_modeles: () => "[]", meteo_defaut: () => "[]" }, "météo, valeurs vides": { meteo_modeles: vides, meteo_defaut: vides }, "météo, heures d'il y a 10 jours": { meteo_modeles: vieilles, meteo_defaut: vieilles }, "météo, rien pour les 24 h à venir": { meteo_modeles: trou, meteo_defaut: trou }, "météo, heures absentes": { meteo_modeles: sansT, meteo_defaut: sansT }, "météo, sans lever du soleil": { meteo_modeles: J(j => { j.forEach(z => delete z.daily); }), meteo_defaut: J(j => { j.forEach(z => delete z.daily); }) } };
    for (const [nom, modif] of Object.entries(cas)) out.push(...(await avec(x, { modif }, async o => {
      await dormir(3000); const v = await vue(o), dit = nom.startsWith("mer") ? v.n >= 16 && /mer pas reçue/.test(v.prov || "") : /météo/i.test(v.bandeau || "") && !/Chargement/.test(v.reco || "");
      o.net.modif = {}; const t = await attendre(async () => { const w = await vue(o); return w.n >= 16 && !w.prov && !w.bandeau; }, 14000); const egal = t != null && await classes(o.page) === x.REF;
      await o.page.reload(); const t2 = await attendre(async () => (await vue(o)).n >= 16, 5000);
      return [["c'est dit", dit, { n: v.n, prov: v.prov, bandeau: v.bandeau, reco: (v.reco || "").slice(0, 50) }], ["service réparé : tout revient seul, classement de main", egal, s(t)], ["rechargée : liste là", t2 != null, s(t2)]]; })).map(([n, b, d]) => [`${nom} : ${n}`, b, d]));
    return out; } },

  D3: { nom: "écran resté allumé après 3 essais ratés", f: async x => {
    // Délais raccourcis pour l'essai : essais à 0,3 s au lieu de 10, 30 et 60 s ; contrôle toutes les 1,5 s au lieu de 5 min.
    const S = await x.nouveauSrv(RACINE), f = S.remplace["/js/app.js"]; let faits = 0; const change = (t, a, b) => { if (t.split(a).length === 2) faits++; return t.replace(a, b); };
    S.remplace["/js/app.js"] = t => change(change(f(t), "RETRY_S = [10, 30, 60]", "RETRY_S = [0.3, 0.3, 0.3]"), "const TIC = 5 * 60 * 1000", "const TIC = 1500"); const y = { ...x, srv: S };
    const a = await avec(y, {}, async o => {
      await eg.pret(o.page); await dormir(500); o.net.toutCoupe = true; await o.page.click("#refreshBtn"); await dormir(6000); const v = await vue(o), n0 = o.net.journal.length;
      o.net.toutCoupe = false; const t = await attendre(async () => !(await vue(o)).bandeau, 6000); return [["Wi-Fi sans internet dit", /Pas de réseau/.test(v.bandeau || ""), v.bandeau], ["internet revenu, sans rien toucher : bandeau parti", t != null, { t: s(t), demandes: o.net.journal.length - n0 }]]; });
    const b = await avec(y, { regles: { debit_orb: "echec" }, libre: ["debit_rhone", "debit_orb", "debit_lez", "debit_vidourle", "debit_herault"] }, async o => {
      const n = () => o.net.journal.filter(e => e.s === "debit_orb").length; await attendre(async () => (await vue(o)).n >= 16, 9000); await dormir(6000); const n1 = n(); await dormir(4000); const n2 = n(), v = await vue(o);
      await o.page.clock.setFixedTime(new Date(x.H + 11 * 60000)); o.net.regles = {}; const t = await attendre(async () => !(await vue(o)).prov, 6000);
      return [["un fleuve en panne : 4 essais, puis plus rien pendant 10 min", n1 === 4 && n2 === n1, { n1, n2 }], ["… le bandeau ne promet plus que ça va changer", /il manque une donnée/.test(v.prov || "") && !/peut encore changer/.test(v.prov || ""), v.prov], ["… 10 min plus tard le fleuve répond : bandeau parti seul", t != null, s(t)]]; });
    const c = await avec(y, { regles: { debit: "echec", mer: "echec" } }, async o => {
      const n = q => o.net.journal.filter(e => e.s === q).length; await attendre(async () => (await vue(o)).n >= 16, 9000); await dormir(7000); const d1 = n("debit_rhone"), m1 = n("mer"); await dormir(4500); const d2 = n("debit_rhone"), m2 = n("mer");
      return [["mer et débits en panne ensemble : la mer est redemandée, les débits gardent leur pause", d2 === d1 && m2 > m1, { d1, d2, m1, m2 }]]; });
    await S.fermer(); return [["délais bien raccourcis pour l'essai", faits >= 2, faits], ...a, ...b, ...c]; } },

  D4: { nom: "fichier des bouées avec une entrée vide", f: x => avec(x, { modif: { houle: t => { const j = JSON.parse(t); j.bouees.unshift(null); j.bouees[1].mesures.unshift(null, { ...j.bouees[1].mesures[0], h: "1.2", hmax: "2" }); return JSON.stringify(j); } } }, async o => {
    await eg.pret(o.page); await dormir(700); return [["liste et classement de main", await classes(o.page) === x.REF, null]]; }) },

  D6: { nom: "mémoire pleine : supprimer pour faire de la place", f: async x => {
    const sortie = (id, n) => ({ id, spotId: 5, date: "2026-11-20", start: "08:00", dur: 2, species: "loup", nLoup: 0, nDorade: 0, lure: "", notes: n, snapshot: null });
    return avec(x, { carnet: [sortie(3, "V3"), sortie(2, "V2"), sortie(1, "V1")], releves: [] }, async o => {
      const A = o.page; await eg.pret(A); await A.evaluate(() => { const f = Storage.prototype.setItem; window.plein = true; Storage.prototype.setItem = function (k, v) { if (window.plein && k === "cp_carnet" && v.length > (localStorage.getItem(k) || "").length) throw new DOMException("plein", "QuotaExceededError"); return f.call(this, k, v); }; });
      const noter = n => A.evaluate(n => { document.querySelector("#fNotes").value = n; document.querySelector("#carnetForm").requestSubmit(); }, n), sup = n => A.evaluate(n => { const e = [...document.querySelectorAll("#carnetList .entry")].find(e => e.textContent.includes(n)); e.querySelector("[data-del]").click(); }, n);
      const ecran = () => A.evaluate(() => window.__T.state.carnet.map(e => e.notes.slice(0, 5)).join(",")), tel = () => A.evaluate(() => JSON.parse(localStorage.getItem("cp_carnet")).map(e => e.notes.slice(0, 5)).join(","));
      await noter("NEUVE" + "z".repeat(2000)); const e0 = await ecran(), t0 = await tel(); await sup("V1"); const e1 = await ecran(); await sup("V2"); const e2 = await ecran(); await A.evaluate(() => { window.plein = false; }); await A.clock.setFixedTime(new Date(x.H + 60000)); await noter("APRES"); const e3 = await ecran(), t3 = await tel();
      return [["la sortie pas gardée reste à l'écran", e0 === "NEUVE,V3,V2,V1" && t0 === "V3,V2,V1", { e0, t0 }], ["2 suppressions : aucune ne revient", e1 === "NEUVE,V3,V2" && e2 === "NEUVE,V3", { e1, e2 }], ["la place revient : tout est rangé, rien ne revient", e3 === "APRES,NEUVE,V3" && t3 === e3, { e3, t3 }]]; }); } },

  D7: { nom: "« C'est envoyé » et 2e fenêtre", f: x => {
    return avec(x, { avant: () => { window.open = () => null; if (!localStorage.getItem("cp_releves")) localStorage.setItem("cp_releves", JSON.stringify([1766000000000, 1765000000000].map(id => ({ v: 1, id, t: new Date(id).toISOString(), poste: 5, nom: "P5", vu: { eau: null, mer: null, pechable: "oui" }, appli: {}, envoye: null })))); } }, async o => {
      await eg.pret(o.page); const B = await o.ctx.newPage(); await B.clock.setFixedTime(new Date(x.H)); await B.goto(x.srv.url); await eg.pret(B); await o.page.evaluate(() => { window.__T.showView("carnet"); document.querySelector("#sendBtn").click(); });
      await B.evaluate(() => { document.querySelector("#fNotes").value = "B1"; document.querySelector("#carnetForm").requestSubmit(); }); await dormir(500); const la = await o.page.evaluate(() => !document.querySelector("#sendConfirm").hidden && !!document.querySelector("#sentYes"));
      await o.page.evaluate(() => document.querySelector("#sentYes").click()); await dormir(200); const r = await o.page.evaluate(() => [JSON.parse(localStorage.getItem("cp_releves")).filter(z => !z.envoye).length, JSON.parse(localStorage.getItem("cp_carnet")).length]);
      return [["le bouton reste, les relevés sont marqués envoyés, la sortie de l'autre fenêtre reste", la && r[0] === 0 && r[1] === 1, { la, r }]]; }).then(async l => l.concat(await avec(x, { avant: () => { window.open = () => null; } }, async o => {
      // La pêche liée au relevé est notée dans l'autre fenêtre pendant que GitHub est ouvert : le relevé doit repartir avec elle.
      const A = o.page; await eg.pret(A); const go = (p, f) => p.evaluate(f);
      await go(A, () => { window.__T.openSpot(5); document.querySelector("#hereBtn").click(); document.querySelector('#releveBox [data-rel="eau"]').click(); document.querySelector("#relSave").click(); });
      const B = await o.ctx.newPage(); await B.clock.setFixedTime(new Date(x.H + 60000)); await B.goto(x.srv.url); await eg.pret(B);
      await go(A, () => { window.__T.showView("carnet"); document.querySelector("#sendBtn").click(); }); await go(B, () => { const T = window.__T; T.openSpot(5); document.querySelector("#logHere").click(); document.querySelector("#fLoup").value = "4"; document.querySelector("#carnetForm").requestSubmit(); }); await dormir(300);
      const lie = await go(A, () => JSON.parse(localStorage.getItem("cp_carnet"))[0].releveId === JSON.parse(localStorage.getItem("cp_releves"))[0].id); await go(A, () => document.querySelector("#sentYes").click()); await dormir(200);
      const e = await go(A, () => { const r = JSON.parse(localStorage.getItem("cp_releves"))[0]; return [r.envoye, !!r.complement, document.querySelector("#sendBtn").disabled]; });
      return [["pêche notée après l'ouverture du ticket : le relevé repartira avec elle", lie && e[0] === null && e[1] && !e[2], { lie, e }]]; }))); } },

  D8: { nom: "mémoire pleine : note refaite ici, sortie supprimée ailleurs", f: async x => {
    const sortie = (id, n, sn) => ({ id, spotId: 5, date: new Date(x.H - 6 * HEURE).toLocaleDateString("sv"), start: "08:00", dur: 2, species: "loup", nLoup: 0, nDorade: 0, lure: "", notes: n, snapshot: sn });
    return avec(x, { regles: { mer: "echec" }, releves: [], carnet: [sortie(2, "V2", null), sortie(1, "PROV", { merProvisoire: "houle inconnue", scoreLoup: 90, scoreDorade: 90, wind: 1, windDir: 1, sea: "?", light: "jour" })],
      avant: () => { const f = Storage.prototype.setItem; window.plein = true; Storage.prototype.setItem = function (k, v) { if (window.plein && k === "cp_carnet" && sessionStorage.getItem("essai_pose") === "1" && window.__T) throw new DOMException("plein", "QuotaExceededError"); return f.call(this, k, v); }; } }, async o => {
      const A = o.page; await attendre(async () => (await vue(o)).n >= 16, 9000); o.net.regles = {};
      const t = await attendre(() => A.evaluate(() => window.__T.state.carnet.every(e => !e.snapshot || !e.snapshot.merProvisoire)), 16000); const enAttente = await A.evaluate(() => /houle inconnue/.test(localStorage.getItem("cp_carnet")));
      await A.evaluate(() => { const T = JSON.parse(localStorage.getItem("cp_carnet")).filter(e => e.id !== 1); window.plein = false; localStorage.setItem("cp_carnet", JSON.stringify(T)); document.querySelector("#fNotes").value = "APRES"; document.querySelector("#carnetForm").requestSubmit(); }); await dormir(200); // effet d'une suppression dans l'autre fenêtre
      const l = await A.evaluate(() => JSON.parse(localStorage.getItem("cp_carnet")).map(e => e.notes).join(",")); return [["la sortie supprimée ailleurs ne revient pas", t != null && enAttente && l === "APRES,V2", { t: s(t), enAttente, l }]]; }); } },

  // Relecture à l'aveugle du 25 déc. 2026 (N3)
  E1: { nom: "mise à jour depuis main : mémoires des autres applis de la même adresse", f: async x => {
    const S = await x.nouveauSrv(x.MAIN);
    return avecSW(x, S, async o => {
      await o.page.goto(S.url); await o.page.waitForSelector("#list .spot"); await swPret(o.page);
      await o.page.evaluate(() => Promise.all(["repas-v7", "bourse-lab-v3"].map(k => caches.open(k).then(c => c.put("/temoin", new Response("ok"))))));
      S.racine = RACINE; await o.page.goto(S.url); const cles = () => o.page.evaluate(() => caches.keys());
      const t = await attendre(async () => { const k = await cles(); return k.includes("carte-peche-v33") && !k.includes("carte-peche-v32"); }, 25000); const k = await cles();
      return [["l'ancienne mémoire d'« Où pêcher » part, celles des autres restent", t != null && k.includes("repas-v7") && k.includes("bourse-lab-v3"), k.join()]]; }); } },

  E2: { nom: "appli laissée ouverte la nuit : date de la fiche de sortie", f: x => avec(x, {}, async o => {
    const p = o.page; await attendre(async () => (await vue(o)).n >= 16, 20000);
    const lire = () => p.evaluate(() => { const d = new Date(), z = n => String(n).padStart(2, "0"); return [document.querySelector("#fDate").value, document.querySelector("#fStart").value, `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`, `${z(d.getHours())}:00`]; });
    const aller = v => p.evaluate(v => document.querySelector(`nav button[data-view=${v}]`).click(), v);
    await p.clock.setFixedTime(new Date(x.H + 14 * HEURE)); await aller("carnet"); const a = await lire();
    await p.fill("#fNotes", "commencé"); await aller("sortie"); await p.clock.setFixedTime(new Date(x.H + 17 * HEURE)); await aller("carnet"); const b = await lire();
    return [["fiche vide : date et heure de maintenant", a[0] === a[2] && a[1] === a[3], a.join()], ["fiche commencée : rien n'est changé", b[0] === a[0] && b[1] === a[1] && b[3] !== a[3], b.join()]]; }) },

  D5: { nom: "tâche alertes", f: async () => { const l = fs.readFileSync(path.join(RACINE, ".github/workflows/alertes.yml"), "utf8").split("\n").filter(z => /^\s*[^#]*curl .*--retry /.test(z));
    return [["chaque téléchargement réessayé a une durée totale limitée", l.length === 3 && l.every(z => /--retry-max-time \d+/.test(z)), `${l.length} lignes`]]; } },
};

async function lancer(cle, x) { try { return (await NR[cle].f(x)).map(([n, b, d]) => [`${cle} ${NR[cle].nom} : ${n}`, !!b, d]); } catch (e) { return [[`${cle} ${NR[cle].nom} : sans plantage`, false, e.stack.slice(0, 350)]]; } }
async function contexte({ nav, MAIN, REP, REF: dejaRef, mut = {} }) { // mut : { fichier: texte → texte }, appliqué à la branche seulement (mutations.js)
  const nouveauSrv = async racine => { const S = await serveur(racine), m = f => t => S.racine === RACINE && mut[f] ? mut[f](t) : t; Object.keys(mut).forEach(f => { S.remplace[f] = m(f); }); S.remplace["/js/app.js"] = t => instrumenter(m("/js/app.js")(t)); return S; };
  if (dejaRef) return { nav, MAIN, REP, H: eg.heureRep(REP), REF: dejaRef, nouveauSrv, srv: await nouveauSrv(RACINE) };
  const H = eg.heureRep(REP), SM = await nouveauSrv(MAIN), m = await eg.ouvrir(nav, SM, REP, H); await eg.pret(m.page); await dormir(800); const REF = await classes(m.page); await m.ctx.close(); await SM.fermer();
  return { nav, MAIN, REP, H, REF, nouveauSrv, srv: await nouveauSrv(RACINE) };
}
module.exports = async function nonregression({ nav, MAIN, REP, ok, info }) {
  const x = await contexte({ nav, MAIN, REP }); info.constats = x.constats = {}; const seuls = (process.env.SEUL || "").split(",").filter(Boolean);
  for (const cle of Object.keys(NR)) if (!seuls.length || seuls.includes(cle)) for (const [n, b, d] of await lancer(cle, x)) ok(P, n, b, d);
  await x.srv.fermer();
};
Object.assign(module.exports, { NR, lancer, contexte });
