// Scénarios de panne et d'usage, réponses rejouées. Première partie : réseau ; deuxième : affichage, interdits, carnet.
const { RACINE, serveur, Reseau, instrumenter, TEL, dormir, fs, path } = require("./outil.js");
const { ouvrir, pret, ECRAN, CARNET, RELEVES } = require("./egalite.js");
const P = "scénario";
const VUE = () => { const $ = s => document.querySelector(s), vis = e => !!e && !e.hidden && e.getClientRects().length > 0, pr = $("#provisoire"), T = window.__T;
  return { n: document.querySelectorAll("#list .spot").length, prov: vis(pr) ? pr.innerText.replace(/\s+/g, " ") : null, manque: vis(pr) ? pr.dataset.manque || "" : null, bandeau: vis($("#banner")) ? $("#banner").innerText : null,
    tag: ($("#reco .tag") || {}).innerText || null, reco: ($("#reco h2") || $("#reco")).innerText, note: ($("#reco .pill") || {}).innerText || null, alertes: $("#alerts").innerText.replace(/\s+/g, " ").slice(0, 400) }; };
// Suit l'écran : 1er moment (s depuis l'ouverture) où chaque condition devient vraie.
async function suivre(page, t0, conds, maxMs) {
  const vus = {}, fil = []; let avant = "";
  while (Date.now() - t0 < maxMs && Object.keys(vus).length < Object.keys(conds).length) {
    const v = await page.evaluate(VUE).catch(() => null);
    if (v) { const t = +((Date.now() - t0) / 1000).toFixed(1), cle = `${v.n}|${v.manque}|${v.bandeau}|${v.reco.slice(0, 40)}|${v.note}`;
      if (cle !== avant) { avant = cle; fil.push({ t, n: v.n, manque: v.manque, bandeau: v.bandeau, reco: v.reco.slice(0, 40), note: v.note }); }
      for (const [k, f] of Object.entries(conds)) if (!(k in vus) && f(v, vus)) vus[k] = { t, v }; }
    await dormir(120);
  }
  return { vus, fil };
}
const listeOk = v => v.n >= 16;
const s1 = x => x ? x.t + " s" : "jamais";

module.exports = async function scenarios({ nav, MAIN, REP, OUT, ok, info }) {
  const SM = await serveur(MAIN), SB = await serveur(RACINE); SM.remplace["/js/app.js"] = SB.remplace["/js/app.js"] = instrumenter;
  const H = Date.parse(JSON.parse(fs.readFileSync(path.join(REP, "index.json"))).fin), t0 = () => Date.now();
  info.fils = {};
  const cas = async (nom, f) => { try { await f(); } catch (e) { ok(P, nom, false, "plantage : " + e.stack.slice(0, 400)); } };
  const page = (srv, opt = {}) => ouvrir(nav, srv, REP, opt.heure || H, opt);
  // Écran final de référence : main, tout arrivé, même horloge.
  const om = await page(SM); await pret(om.page); await dormir(800); const REF = await om.page.evaluate(ECRAN);
  const finalOk = async (o, nom) => { await pret(o.page, 90000).catch(() => { }); await dormir(1500); const e = await o.page.evaluate(ECRAN), v = await o.page.evaluate(VUE);
    ok(P, `${nom} : à la fin, classement de main et bandeau provisoire parti`, JSON.stringify(e.classes) === JSON.stringify(REF.classes) && !v.prov, { bandeau: v.prov, haut: v.bandeau, premier: e.classes[0] && e.classes[0].nom + " " + e.classes[0].note }); };
  const js0 = (o, nom) => { const d = o.net && o.net.differentes || []; ok(P, `${nom} : 0 erreur JS, demandes toutes conformes`, !o.erreurs.length && !d.length, o.erreurs.length || d.length ? [...o.erreurs, ...d] : null); };

  // --- Mer d'Open-Meteo muette, toute première ouverture (rien de gardé), main et branche en même temps
  await cas("mer muette, 1re ouverture", async () => {
    const regles = { mer: "muet" }, t = t0(), [a, b] = await Promise.all([page(SM, { regles: { ...regles } }), page(SB, { regles: { ...regles } })]);
    const [ra, rb] = await Promise.all([suivre(a.page, t, { liste: listeOk }, 75000), suivre(b.page, t, { liste: listeOk, prov: v => listeOk(v) && v.prov, dit: v => listeOk(v) && v.prov && /pas reçue/.test(v.prov) }, 75000)]);
    info.fils["mer muette, main"] = ra.fil; info.fils["mer muette, branche"] = rb.fil;
    ok(P, "mer muette, 1re ouverture : la liste s'affiche en moins de 12 s", rb.vus.liste && rb.vus.liste.t < 12, `branche ${s1(rb.vus.liste)} ; main ${ra.vus.liste ? s1(ra.vus.liste) : "rien après 75 s"}`);
    const v = rb.vus.prov && rb.vus.prov.v;
    ok(P, "mer muette : bandeau provisoire qui parle de la mer et des bouées", v && /mer/.test(v.manque) && /bou[ée]e/i.test(v.prov), v && v.prov);
    ok(P, "mer muette : « Meilleur choix » marqué provisoire", v && /provisoire/i.test(v.tag || ""), v && v.tag);
    const mer = await b.page.evaluate(() => { const T = window.__T; return T.planFor(T.departDate()).filter(r => r.feasible).map(r => { const f = r.best.factors.find(f => f.k === "Mer"); return [r.spot.id, f.note, f.why]; }); });
    ok(P, "mer muette : la houle des bouées compte dans la note de chaque poste faisable", mer.length > 10 && mer.every(x => x[1] != null), { sans: mer.filter(x => x[1] == null).map(x => x[0]), exemple: mer[0] });
    ok(P, "mer muette : l'appli dit que les coups de mer ne sont pas calculés", /coups? de mer pas encore calcul/i.test((await b.page.evaluate(VUE)).alertes), null);
    // Après le délai (60 s) : la liste reste ; puis la mer revient, l'essai automatique la prend.
    ok(P, "mer muette, après l'abandon (60 s) : la liste reste et l'appli dit « pas reçue »", rb.vus.dit, `${s1(rb.vus.dit)} ; ${rb.vus.dit && rb.vus.dit.v.prov}`);
    b.net.regles.mer = "ok"; await finalOk(b, "mer revenue après la panne (essai automatique)"); js0(b, "mer muette"); await a.ctx.close(); await b.ctx.close();
  });
  await cas("mer en échec", async () => {
    const t = t0(), b = await page(SB, { regles: { mer: "echec" } }), r = await suivre(b.page, t, { liste: v => listeOk(v) && v.prov }, 12000);
    ok(P, "mer en échec (HTTP 500), 1re ouverture : liste + bandeau", r.vus.liste && /mer/.test(r.vus.liste.v.manque), `${s1(r.vus.liste)} ; ${r.vus.liste && r.vus.liste.v.prov}`);
    b.net.regles.mer = "ok"; await finalOk(b, "mer en échec puis revenue"); js0(b, "mer en échec"); await b.ctx.close();
  });
  await cas("mer et bouées muettes", async () => {
    const t = t0(), b = await page(SB, { regles: { mer: "muet", houle: "muet" } }), r = await suivre(b.page, t, { liste: v => listeOk(v) && v.prov && /mer/.test(v.manque) }, 14000);
    ok(P, "mer ET bouées muettes : liste quand même, houle dite inconnue", r.vus.liste && /inconnue/i.test(r.vus.liste.v.prov), `${s1(r.vus.liste)} ; ${r.vus.liste && r.vus.liste.v.prov}`);
    ok(P, "mer ET bouées muettes : avertissement de danger non évalué", await b.page.evaluate(() => /danger/i.test(document.querySelector("#reco").innerText)), null);
    js0(b, "mer et bouées muettes"); await b.ctx.close();
  });
  await cas("mer muette, prévision gardée", async () => {
    const o = await page(SB); await pret(o.page); await dormir(500); const st = await o.ctx.storageState(); await o.ctx.close();
    const ctx = await nav.newContext({ ...TEL, serviceWorkers: "block", storageState: st }), net = new Reseau(REP, { mer: "muet" }, { horloge: H + 5 * 3600000 }); await net.brancher(ctx);
    const pg = await ctx.newPage(), err = []; pg.on("pageerror", e => err.push(e.message)); await pg.clock.setFixedTime(new Date(H + 5 * 3600000));
    const t = t0(); await pg.goto(SB.url); const r = await suivre(pg, t, { liste: listeOk, prov: v => v.prov && /mer/.test(v.manque) && !v.bandeau }, 14000); info.fils["mer muette, prévision de 5 h"] = r.fil;
    ok(P, "mer muette, prévision de mer gardée (5 h) : affichée et datée", r.vus.prov && /reçue/.test(r.vus.prov.v.prov), `liste ${s1(r.vus.liste)} ; ${r.vus.prov && r.vus.prov.v.prov}`);
    ok(P, "mer muette, prévision gardée : 0 erreur JS", !err.length, err.length ? err : null); await ctx.close();
  });
  await cas("mer gardée illisible (données d'une version plus ancienne)", async () => {
    for (const [nom, c] of [["texte cassé", "{pas du json"], ["sans mer", JSON.stringify({ at: H - 3600000 * 3, f: [], multi: true })], ["null", "null"]]) {
      const b = await page(SB, { avant: `if(!sessionStorage.getItem("x")){sessionStorage.setItem("x",1);localStorage.setItem("cp_data2", ${JSON.stringify(c)});}` });
      await finalOk(b, `données gardées abîmées (${nom})`); js0(b, `données gardées abîmées (${nom})`); await b.ctx.close();
    }
  });
  // --- Débits
  await cas("débits lents", async () => {
    const t = t0(), b = await page(SB, { regles: { debit: 9000 } }), r = await suivre(b.page, t, { prov: v => listeOk(v) && v.prov && /debit/.test(v.manque), parti: (v, vus) => vus.prov && listeOk(v) && !v.prov }, 25000); info.fils["débits lents"] = r.fil;
    ok(P, "débits lents (9 s) : bandeau provisoire présent, puis disparu quand ils arrivent", r.vus.prov && r.vus.parti, `présent à ${s1(r.vus.prov)}, parti à ${s1(r.vus.parti)} ; ${r.vus.prov && r.vus.prov.v.prov}`);
    await finalOk(b, "débits lents"); js0(b, "débits lents"); await b.ctx.close();
  });
  await cas("débits muets", async () => {
    const t = t0(), b = await page(SB, { regles: { debit: "muet" } }), r = await suivre(b.page, t, { liste: v => listeOk(v) && v.prov && /debit/.test(v.manque) }, 14000);
    while (Date.now() - t < 19000) await dormir(300);
    const v = await b.page.evaluate(VUE); ok(P, "débits muets : après l'abandon (15 s), le bandeau reste et nomme les fleuves", r.vus.liste && v.prov && /Rhône/.test(v.prov), v.prov); js0(b, "débits muets"); await b.ctx.close();
  });
  await cas("un fleuve sans débit habituel", async () => {
    const b = await page(SB, { regles: { habituel_rhone: "echec" } }); await b.page.waitForSelector("#list .spot"); await dormir(4000);
    const v = await b.page.evaluate(VUE); ok(P, "débit habituel du Rhône manquant : dit dans le bandeau", v.prov && /habituel/.test(v.prov) && /Rhône/.test(v.prov), v.prov); js0(b, "débit habituel manquant"); await b.ctx.close();
  });
  await cas("tout muet sauf météo", async () => {
    const t = t0(), b = await page(SB, { regles: { "*": "muet", meteo_modeles: "ok" } }), r = await suivre(b.page, t, { liste: listeOk }, 14000);
    ok(P, "tout muet sauf la météo : la liste s'affiche, l'écran répond", r.vus.liste, `${s1(r.vus.liste)} ; ${r.vus.liste && r.vus.liste.v.prov}`);
    await b.page.selectOption("#pSpecies", "dorade"); await dormir(300); ok(P, "tout muet sauf la météo : changer d'espèce recalcule", /dorade/i.test(await b.page.evaluate(() => document.querySelector("#reco").innerText)), null); js0(b, "tout muet sauf la météo"); await b.ctx.close();
  });
  await cas("météo muette", async () => {
    const b = await page(SB, { regles: { meteo: "coupe" } }); await dormir(4000); const v = await b.page.evaluate(VUE);
    ok(P, "aucune météo (réseau coupé côté météo), rien de gardé : message clair, pas de liste vide trompeuse", v.n === 0 && /pas de (réseau|données)/i.test((v.bandeau || "") + v.reco), { bandeau: v.bandeau, reco: v.reco });
    b.net.regles.meteo = "ok"; await finalOk(b, "météo revenue"); js0(b, "météo muette"); await b.ctx.close();
  });
  // --- Affichage
  await cas("affichage", async () => {
    const b = await page(SB); await pret(b.page); await dormir(800);
    const pos = pg => pg.evaluate(() => { const r = s => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().top + scrollY) : null; }; return { bloc: r("#reco"), nom: r("#reco h2"), boutons: r("#reco .row"), nav: Math.round(document.querySelector("nav.bottom").getBoundingClientRect().top) }; });
    const pb = await pos(b.page), pm = await pos(om.page); info.position_meilleur_choix = { main: pm, branche: pb };
    ok(P, "« Meilleur choix » visible sans défiler (412×915)", pb.nom != null && pb.nom < 260 && pb.boutons < pb.nav, { main_px: pm.nom, branche_px: pb.nom, boutons_px: pb.boutons, barre_px: pb.nav });
    const L = await b.page.evaluate(() => [...document.querySelectorAll("#list .spot")].map(e => ({ spot: true, id: +e.dataset.id || null, cls: e.className, note: e.querySelector(".pill") ? +e.querySelector(".pill").innerText : null, txt: e.innerText.replace(/\s+/g, " ").slice(0, 160), bande: !!e.querySelector(".strip") })));
    info.liste = L.map(x => x.txt);
    const HORS = [18, 19, 20, 28, 29], cl = L.filter(x => x.spot && !HORS.includes(x.id) && Number.isFinite(x.note)), tete = cl.filter(x => cl[0].note - x.note <= 3), reste = cl.filter(x => cl[0].note - x.note > 3);
    const ex = await b.page.evaluate(() => { const li = [...document.querySelectorAll("#list .exaequo")]; return { n: li.length, reco: document.querySelector("#reco").innerText.replace(/\s+/g, " "), txt: li.map(e => e.innerText.replace(/\s+/g, " ").slice(0, 80)) }; });
    ok(P, "ex aequo du 1er (3 points ou moins) signalés dans « Meilleur choix »", tete.length < 2 || /ex aequo/i.test(ex.reco), { tete: tete.map(x => `${x.id}:${x.note}`), reco: ex.reco.slice(0, 500) });
    ok(P, "ex aequo visibles dans la liste", ex.n > 0, ex.txt.slice(0, 6));
    const h = L.filter(x => x.spot && HORS.includes(x.id));
    ok(P, "points hors classement (18, 19, 20, 28, 29) sans note dans la liste", h.length === 5 && h.every(x => x.note == null && !/\d+\s*\/\s*100/.test(x.txt)), h.map(x => ({ id: x.id, note: x.note, txt: x.txt.slice(0, 90) })));
    for (const id of HORS) { const f = await b.page.evaluate(id => { window.__T.openSpot(id); const s = document.querySelector("#sheetBody"); const r = { pills: [...s.querySelectorAll(".pill")].map(p => p.innerText).filter(t => /\d/.test(t)), sur100: (s.innerText.match(/\d+\s*\/\s*100/g) || []) }; document.querySelector("#sheetClose").click(); return r; }, id);
      ok(P, `fiche du poste ${id} : aucune note affichée`, !f.pills.length && !f.sur100.length, f); }
    const g = await b.page.evaluate(() => { window.__T.openSpot(5); const s = document.querySelector("#sheetBody"), r = [...s.querySelectorAll(".pill")].map(p => p.innerText); document.querySelector("#sheetClose").click(); return r; });
    ok(P, "fiche d'un poste classé : la note est toujours là", g.length && /\d/.test(g[0]), g);
    const mk = await b.page.evaluate(() => [...document.querySelectorAll(".leaflet-marker-icon")].length); ok(P, "carte : un marqueur par poste (29)", mk === 29, mk);
    const ext = b.net.journal.filter(e => ["unpkg", "google", "autre"].includes(e.s)).map(e => e.u); ok(P, "aucune requête vers unpkg, Google ou un domaine inconnu", !ext.length, ext.length ? ext : null);
    const casse = SB.demandes.filter(p => !fs.existsSync(path.join(RACINE, p.endsWith("/") ? p + "index.html" : p))); ok(P, "aucun fichier local manquant (404)", !casse.length, casse.length ? casse : null);
    const pol = await b.page.evaluate(async () => { await document.fonts.ready; return { jour: getComputedStyle(document.body).fontFamily, chargees: [...document.fonts].filter(f => f.status === "loaded").map(f => f.family + " " + f.weight), swap: [...document.fonts].every(f => f.display === "swap" || f.display === "optional" || f.display === "fallback") }; });
    ok(P, "polices : chargées depuis le dépôt, affichage non bloqué (font-display)", pol.chargees.length > 0 && pol.swap, pol);
    // Défilement : un redessin ne fait pas sauter la page
    js0(b, "affichage"); await b.ctx.close();
  });
  // --- Jours et réglages : le calcul suit, sur les deux versions, par le formulaire
  await cas("réglages", async () => {
    const b = await page(SB); await pret(b.page); await dormir(500); let bon = 0, tot = 0; const ex = [];
    for (const [j, d, h, e] of [["1", "17:00", "5", "dorade"], ["3", "05:00", "3", "les deux"], ["5", "12:00", "8", "loup"]]) for (const o of [om, b]) await o.page.evaluate(([j, d, h, e]) => { const $ = s => document.querySelector(s); $("#pDay").value = j; $("#pDepart").value = d; $("#pHours").value = h; $("#pSpecies").value = e; $("#pSpecies").dispatchEvent(new Event("input", { bubbles: true })); }, [j, d, h, e]).then(async () => { if (o === b) { await dormir(300); const [x, y] = [await om.page.evaluate(ECRAN), await b.page.evaluate(ECRAN)]; tot++; if (JSON.stringify(x.classes) === JSON.stringify(y.classes)) bon++; else ex.push([j, d, h, e]); } });
    ok(P, "réglages changés par le formulaire (3 combinaisons) : même liste que main", bon === tot, ex.length ? ex : `${bon}/${tot}`); js0(b, "réglages"); await b.ctx.close();
  });
  for (const f of ["interdit.js", "carnet.js", "horsreseau.js"]) await require("./" + f)({ nav, MAIN, REP, OUT, ok, info, H, page, cas, js0, SM, SB, REF, ECRAN, VUE, om });
  await om.ctx.close(); await SM.fermer(); await SB.fermer();
};
Object.assign(module.exports, { VUE });
