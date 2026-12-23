// ÉGALITÉ avec main : à réponses et horloge égales, une fois tout arrivé, le classement et chaque facteur doivent être identiques.
const { RACINE, serveur, Reseau, instrumenter, sha, TEL, dormir, fs, path } = require("./outil.js");

// Carnet fabriqué (valeurs inventées pour l'essai) : 8 sorties, dont 2 écartées (relevé « pêchable : non », moins d'1 h).
const sn = (l, d) => ({ wind: 12, windDir: 315, gust: 20, sea: "peu agitée", falling: false, light: "aube", scoreLoup: l, scoreDorade: d });
const CARNET = [
  [1, 5, 2, "loup", 1, 0, sn(70, 40)], [2, 5, 3, "loup", 0, 0, sn(65, 40)], [3, 5, 2, "les deux", 2, 1, sn(80, 55)], [4, 5, 2.5, "loup", 1, 0, sn(60, 30)], [5, 5, 2, "loup", 1, 0, null],
  [6, 5, 2, "loup", 0, 0, sn(75, 20)], [7, 8, 0.5, "loup", 0, 0, sn(75, 20)], [8, 11, 2, "loup", 0, 0, sn(72, 20)], [9, 11, 2, "dorade", 0, 2, sn(50, 66)], [10, 22, 3, "loup", 0, 0, sn(58, 20)]
].map(([id, spotId, dur, species, nLoup, nDorade, snapshot]) => ({ id, spotId, date: "2026-11-1" + (id % 10), start: "06:30", dur, species, nLoup, nDorade, maxSize: null, lure: "essai", notes: "", bites: null, nets: null, trawlers: null, water: null, releveId: id === 6 ? 777 : null, snapshot }));
const RELEVES = [{ v: 1, id: 777, t: "2026-11-16T05:30:00.000Z", poste: 5, nom: "essai", vu: { eau: "marron", mer: null, pechable: "non" }, appli: {}, envoye: null }];

// --- exécuté dans la page ---
const PLANS = () => {
  const T = window.__T, P = T.state.plan, garde = { ...P }, out = {};
  for (const species of ["loup", "dorade", "les deux"]) for (const hours of [2.5, 4, 10]) for (let day = 0; day < 6; day++) for (const depart of ["04:30", "06:00", "13:00", "18:00", "22:00"]) {
    Object.assign(P, { species, hours, day, depart });
    out[`${species}|${hours} h|j+${day}|${depart}`] = T.planFor(T.departDate()).map(r => [r.spot.id, r.rank, r.score, r.feasible, r.drive, +r.start, +r.end, r.fishMin,
      r.best && [r.best.i, +r.best.t, r.best.score, r.best.species, r.best.scenario, r.best.safety], r.hours.map(h => [h.i, h.score, h.species])]);
  }
  Object.assign(P, garde); return out;
};
const NOTE = (T, s, i, e) => { const r = T.scoreAt(s, i, e); return [r.score, r.scenario, r.safety, r.factors.map(f => [f.k, f.v, f.note ?? null, f.why])]; };
// merProv (branche) : « mer pas encore reçue ». Absent de main ; il doit valoir null une fois tout arrivé, sinon c'est une différence.
const NOTES = async src => {
  const T = window.__T, f = eval(src), out = {}, n = T.state.data.times.length;
  const h = async x => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(x))))].map(b => b.toString(16).padStart(2, "0")).join("");
  let cas = 0;
  for (const s of T.SPOTS) {
    for (const e of ["loup", "dorade"]) { const l = []; for (let i = 0; i < n; i++) { l.push(f(T, s, i, e)); cas++; } out[`${s.id}|${e}`] = await h(l); }
    const c = []; for (let i = 0; i < n; i++) { const { spot, ...r } = T.conditions(s, i); if (r.merProv === null) delete r.merProv; c.push(r); } out[`${s.id}|conditions`] = await h(c);
  }
  return { cas, heures: n, out };
};
const DETAIL = ({ src, cle }) => { // toutes les heures d'un poste, pour montrer la 1re différence
  const T = window.__T, f = eval(src), [id, e] = cle.split("|"), s = T.SPOTS.find(x => x.id === +id);
  return T.state.data.times.map((t, i) => e === "conditions" ? (({ spot, merProv, ...r }) => merProv == null ? r : { ...r, merProv })(T.conditions(s, i)) : f(T, s, i, e));
};
const ECRAN = () => {
  const tx = q => { const e = document.querySelector(q); return e ? e.innerText.replace(/\s+/g, " ").trim() : null; };
  const liste = [...document.querySelectorAll("#list .spot")].map(b => { const p = b.querySelector(".pill"); return { id: +b.dataset.id, note: p ? p.innerText.trim() : null, nom: b.querySelector("b").innerText,
    heure: (/meilleure heure (\d\d h \d\d)/.exec(b.innerText) || [])[1] || null, route: (/(\d+) min/.exec(b.innerText) || [])[1] || null, bande: [...b.querySelectorAll(".strip i")].map(i => i.title).join("|") }; });
  const hors = new Set(window.SPOTS.filter(s => s.horsClassement).map(s => s.id));
  return { classes: liste.filter(x => !hors.has(x.id)), hors: liste.filter(x => hors.has(x.id)).map(x => x.id),
    reco: { nom: tx("#reco h2"), note: tx("#reco .pill") }, quand: tx("#when"), conditions: tx("#cond"), alertes: tx("#alerts") };
};
// ----------------------------

async function pret(page, ms = 40000) { // toutes les données arrivées
  await page.waitForFunction(() => { const s = window.__T && window.__T.state; return s && s.data && !s.data.mer /* branche : mer du jour reçue */ && s.ventRaw && s.houle && s.drive && s.drive.src === "OSRM" && s.flows && Object.keys(s.flows).length === 5 && Object.values(s.flows).every(f => f.ref) && document.querySelectorAll("#list .spot").length === window.SPOTS.length; }, null, { timeout: ms, polling: 200 });
}
async function ouvrir(nav, srv, rep, heure, { regles = {}, carnet = false, avant = null } = {}) {
  const ctx = await nav.newContext({ ...TEL, serviceWorkers: "block" }), net = new Reseau(rep, regles); await net.brancher(ctx);
  const page = await ctx.newPage(), erreurs = []; page.on("pageerror", e => erreurs.push(e.message));
  await page.clock.setFixedTime(new Date(heure));
  if (carnet) await page.addInitScript(([c, r]) => { localStorage.setItem("cp_carnet", JSON.stringify(c)); localStorage.setItem("cp_releves", JSON.stringify(r)); }, [CARNET, RELEVES]);
  if (avant) await page.addInitScript(avant);
  await page.goto(srv.url, { waitUntil: "domcontentloaded" });
  return { ctx, page, net, erreurs };
}
async function mesurer(o) {
  await pret(o.page);
  // le dernier service attendu a fini : plus rien en vol, puis un temps de repos pour les derniers dessins
  for (let k = 0; k < 100 && o.net.journal.some(e => e.s !== "tuile" && e.s !== "photo_image" && e.fin == null); k++) await dormir(200);
  await dormir(700);
  return { ecran: await o.page.evaluate(ECRAN), plans: await o.page.evaluate(PLANS), notes: await o.page.evaluate(NOTES, `(${NOTE})`) };
}
const diffs = (a, b) => Object.keys({ ...a, ...b }).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
async function comparer(A, B, oa, ob) { // A = main, B = branche
  const r = { ecran: diffs(A.ecran, B.ecran), plans: diffs(A.plans, B.plans), notes: diffs(A.notes.out, B.notes.out), exemple: null };
  if (r.ecran.length) r.exemple = { ecran: r.ecran[0], main: A.ecran[r.ecran[0]], branche: B.ecran[r.ecran[0]] };
  if (r.plans.length) { const k = r.plans[0], i = A.plans[k].findIndex((x, n) => JSON.stringify(x) !== JSON.stringify(B.plans[k][n])); r.exemple = { plan: k, rang: i, main: A.plans[k][i], branche: B.plans[k][i] }; }
  if (r.notes.length) {
    const cle = r.notes[0], arg = { src: `(${NOTE})`, cle }, [x, y] = [await oa.page.evaluate(DETAIL, arg), await ob.page.evaluate(DETAIL, arg)];
    const i = x.findIndex((v, n) => JSON.stringify(v) !== JSON.stringify(y[n])); r.exemple = { ...(r.exemple || {}), note: cle, heure: i, main_note: x[i], branche_note: y[i] };
  }
  r.egal = !r.ecran.length && !r.plans.length && !r.notes.length;
  return r;
}

module.exports = async function egalite({ nav, MAIN, REP, ok, info }) {
  const SM = await serveur(MAIN), SB = await serveur(RACINE); SM.remplace["/js/app.js"] = SB.remplace["/js/app.js"] = instrumenter;
  for (const f of ["js/model.js", "js/data.js", "js/spots.js"]) { const [a, b] = [MAIN, RACINE].map(d => sha(fs.readFileSync(path.join(d, f)))); ok("égalité", `${f} identique à main (empreinte sha256)`, a === b, a.slice(0, 16) + (a === b ? "" : " ≠ " + b.slice(0, 16))); }
  const fin = JSON.parse(fs.readFileSync(path.join(REP, "index.json"))).fin, H0 = Date.parse(fin);
  const cas = [["heure de l'enregistrement", H0, {}], ["10 h plus tard, carnet de 10 sorties", H0 + 10 * 3600000, { carnet: true }], ["heure de l'enregistrement, carnet", H0, { carnet: true }]];
  let total = 0, ref = null;
  for (const [nom, h, opt] of cas) {
    const [oa, ob] = await Promise.all([ouvrir(nav, SM, REP, h, opt), ouvrir(nav, SB, REP, h, opt)]);
    const [a, b] = await Promise.all([mesurer(oa), mesurer(ob)]), r = await comparer(a, b, oa, ob);
    total += a.notes.cas;
    ok("égalité", `${nom} : ${Object.keys(a.plans).length} plans de sortie, ${a.notes.cas} notes avec tous leurs facteurs, écran`, r.egal && !ob.erreurs.length, r.egal ? `0 différence${ob.erreurs.length ? " mais erreurs JS " + ob.erreurs : ""}` : r);
    if (opt.carnet) { const ec = await ob.page.evaluate(() => { const T = window.__T, x = T.learnFor(T.SPOTS.find(s => s.id === 5), "loup"); return x; }); ok("égalité", `${nom} : le carnet d'essai agit vraiment (facteur ≠ 1, sortie écartée)`, ec.factor !== 1 && ec.ecart > 0, { facteur: ec.factor, sorties: ec.n, ecartees: ec.ecart }); }
    if (!ref) { ref = a; ref.oa = oa; info.ecran_main = a.ecran.classes.map(x => `${x.nom} ${x.note}`); } else await oa.ctx.close();
    await ob.ctx.close();
  }
  // Données dans le désordre : l'état final de la branche doit rester celui de main (réponses toutes arrivées d'un coup).
  for (const [nom, regles] of [["mer en dernier (4 s)", { mer: 4000 }], ["débits en dernier (11 s, après l'affichage)", { debit: 11000 }], ["débits habituels lents (11 s)", { habituel: 11000 }], ["vent des postes en dernier (6 s)", { vent_postes: 6000 }],
    ["routes en dernier (11 s)", { routes: 11000 }], ["houle des bouées en dernier (9 s)", { houle: 9000 }], ["météo en dernier (12 s)", { meteo_modeles: 12000 }], ["mer après débits et routes lents (13 s)", { mer: 13000, debit: 10000, routes: 9000 }]]) {
    const ob = await ouvrir(nav, SB, REP, H0, { regles });
    try { const b = await mesurer(ob), r = await comparer(ref, b, ref.oa, ob); ok("égalité", `${nom} : même résultat final que main`, r.egal && !ob.erreurs.length, r.egal ? "0 différence" : r); }
    catch (e) { ok("égalité", `${nom} : même résultat final que main`, false, String(e.message).slice(0, 200)); }
    await ob.ctx.close();
  }
  // Le test sait-il échouer ? Un coefficient changé dans la branche doit être vu.
  for (const [nom, f, de, a] of [["coefficient « digue » du loup par mer calme", "/js/model.js", null, null], ["pondération 0,6 / 0,4 de la note de sortie", "/js/app.js", "0.6 * max + 0.4 * mean", "0.61 * max + 0.39 * mean"]]) {
    const S2 = await serveur(RACINE); let touche = false;
    S2.remplace["/js/app.js"] = t => { let x = instrumenter(t); if (f === "/js/app.js") { touche = x.includes(de); x = x.replace(de, a); } return x; };
    if (f === "/js/model.js") S2.remplace[f] = t => t.replace(/("calme":\s*\{[^}]*digue:\s*)([\d.]+)/, (m, p, v) => { touche = true; return p + (+v + 0.01).toFixed(2); });
    const ob = await ouvrir(nav, S2, REP, H0), b = await mesurer(ob), r = await comparer(ref, b, ref.oa, ob);
    ok("égalité", `le test sait échouer : ${nom} changé de 0,01 → vu`, touche && !r.egal, touche ? { plans: r.plans.length, notes: r.notes.length, ecran: r.ecran } : "motif introuvable");
    await ob.ctx.close(); await S2.fermer();
  }
  await ref.oa.ctx.close(); await SM.fermer(); await SB.fermer();
  info.notes_comparees = total;
};
Object.assign(module.exports, { ouvrir, pret, mesurer, comparer, ECRAN, CARNET, RELEVES });
