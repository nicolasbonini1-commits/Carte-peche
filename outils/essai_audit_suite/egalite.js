// ÉGALITÉ avec main : à réponses et horloge égales, une fois tout arrivé, le classement, chaque facteur et chaque texte affiché doivent
// être identiques, SAUF la liste VOULUS ci-dessous (changements d'affichage demandés). Voir LISEZMOI.md : ce que ça prouve, et pas.
const { RACINE, serveur, Reseau, instrumenter, sha, TEL, dormir, fs, path } = require("./outil.js");

// Carnet fabriqué (valeurs inventées pour l'essai) : 8 sorties, dont 2 écartées (relevé « pêchable : non », moins d'1 h).
const sn = (l, d) => ({ wind: 12, windDir: 315, gust: 20, sea: "peu agitée", falling: false, light: "aube", scoreLoup: l, scoreDorade: d });
const CARNET = [
  [1, 5, 2, "loup", 1, 0, sn(70, 40)], [2, 5, 3, "loup", 0, 0, sn(65, 40)], [3, 5, 2, "les deux", 2, 1, sn(80, 55)], [4, 5, 2.5, "loup", 1, 0, sn(60, 30)], [5, 5, 2, "loup", 1, 0, null],
  [6, 5, 2, "loup", 0, 0, sn(75, 20)], [7, 8, 0.5, "loup", 0, 0, sn(75, 20)], [77, 5, 1, "loup", 0, 0, sn(50, 90)], [78, 5, 1, "loup", 0, 0, sn(90, 10)], [8, 11, 2, "loup", 0, 0, sn(72, 20)], [9, 11, 2, "dorade", 0, 2, sn(50, 66)], [10, 22, 3, "loup", 0, 0, sn(58, 20)],
  // dorade : 6 sorties au Lez (12), dont 1 sans note gardée et 1 d'exactement 1 h ; notes loup et dorade très différentes exprès
  [21, 12, 2, "dorade", 0, 1, sn(20, 80)], [22, 12, 2, "dorade", 0, 0, sn(15, 85)], [23, 12, 1, "dorade", 0, 2, sn(25, 70)], [24, 12, 3, "dorade", 0, 1, null], [25, 12, 2, "les deux", 1, 1, sn(30, 75)], [26, 12, 4, "dorade", 0, 0, sn(18, 60)],
  [27, 13, 2, "dorade", 0, 0, sn(70, 30)], [28, 13, 2, "dorade", 0, 0, sn(75, 35)], [29, 13, 2, "dorade", 0, 0, null], [30, 13, 2, "dorade", 0, 0, sn(72, 33)], [31, 13, 2, "dorade", 0, 0, sn(68, 31)]
].map(([id, spotId, dur, species, nLoup, nDorade, snapshot]) => ({ id, spotId, date: "2026-11-" + String(1 + (id % 28)).padStart(2, "0"), start: "06:30", dur, species, nLoup, nDorade, maxSize: null, lure: "essai", notes: "", bites: null, nets: null, trawlers: null, water: null, releveId: id === 6 ? 777 : null, snapshot }));
const RELEVES = [{ v: 1, id: 777, t: "2026-11-16T05:30:00.000Z", poste: 5, nom: "essai", vu: { eau: "marron", mer: null, pechable: "non" }, appli: {}, envoye: null }];

// Changements d'affichage VOULUS entre main et la branche. Tout le reste doit être identique, texte pour texte.
const VOULUS = [
  ["Meilleur choix", ".reco-egaux", "ligne « Ex aequo » (action 3), contrôlée à part contre les notes de main"],
  ["Meilleur choix", ".reco-regle", "rappel des règles déjà écrites dans la fiche"],
  ["Meilleur choix", "Ensuite : …", "les 2 postes qui suivent le paquet d'ex aequo, au lieu des 2e et 3e"],
  ["Meilleur choix", "(provisoire)", "étiquette tant qu'une donnée manque (action 1)"],
  ["Fiche", "Interdictions par période… / L'appli ne tient pas compte…", "ligne ajoutée (action 7)"],
  ["Fiche des points 18, 19, 20, 28, 29", "notes, /100, x/5, bande de couleurs, tableau des facteurs, bandeau", "plus de note (action 4)"],
  ["Liste", "« ⚠ règles à lire dans la fiche »", "rappel, contrôlé à part (scénario C4)"],
  ["Liste", "titres « Ex aequo : … »", "cadres (action 3), contrôlés à part contre les notes de main"],
  ["Liste, points 18, 19, 20, 28, 29", "pastille, meilleure heure, bande", "plus de note (action 4)"],
  ["Ligne du bas", "« vent des zones (vent au poste pas reçu) », bouées pas reçues", "dit ce qui manque (action 1)"],
  ["Carte", "chiffre dans le marqueur, couleur du chiffre", "ex aequo et contraste ; la couleur du point, elle, doit être la même"],
];

// --- exécuté dans la page ---
const PLANS = () => {
  const T = window.__T, P = T.state.plan, garde = { ...P }, route = T.state.drive, out = {};
  const lire = () => T.planFor(T.departDate()).map(r => [r.spot.id, r.rank, r.score, r.feasible, r.drive, +r.start, +r.end, r.fishMin,
    r.best && [r.best.i, +r.best.t, r.best.score, r.best.species, r.best.scenario, r.best.safety], r.hours.map(h => [h.i, h.score, h.species, h.safety])]);
  for (const species of ["loup", "dorade", "les deux"]) for (const hours of [2.5, 4, 10]) for (let day = 0; day < 6; day++) for (const depart of ["04:30", "06:00", "13:00", "18:00", "22:00"]) {
    Object.assign(P, { species, hours, day, depart }); out[`${species}|${hours} h|j+${day}|${depart}`] = lire();
  }
  // Fenêtres limites : même temps de route forcé partout → 44, 45, 46, 40, 50 min de pêche ; arrivée à la demie, 1 min avant, 1 min après.
  for (const [hours, routes] of [[4, [97, 97.5, 98, 95, 100, 89, 90, 91, 60, 30, 29, 31, 0]], [2.5, [52.5, 50, 55, 53, 30, 120]]]) for (const m of routes) for (const day of [1, 3]) {
    T.state.drive = { ...route, mins: Object.fromEntries(T.SPOTS.map(s => [s.id, m])) }; Object.assign(P, { species: "loup", hours, day, depart: "06:00" }); out[`route forcée ${m} min|${hours} h|j+${day}`] = lire();
  }
  T.state.drive = route; Object.assign(P, garde); return out;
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
// Tout le texte affiché, bloc par bloc (texte, liens, infobulles des bandes de couleurs). VOULUS est retiré ici, et rien d'autre.
const LECTURE = async () => {
  const T = window.__T, P = T.state.plan, garde = { ...P }, jour0 = T.state.dayView;
  const HORS = window.SPOTS.filter(s => s.horsClassement).map(s => s.id), n = t => t.replace(/\s+/g, " ").trim();
  const sansRappel = e => { if (!e.querySelector(".regles-a-lire")) return e.textContent; const c = e.cloneNode(true); c.querySelectorAll(".regles-a-lire").forEach(z => z.remove()); return c.textContent; };
  const bloc = e => [n(sansRappel(e)), ...[...e.querySelectorAll("a"), ...(e.matches("a") ? [e] : [])].map(a => a.getAttribute("href")), ...[...e.querySelectorAll(".strip i"), ...(e.matches(".strip") ? e.children : [])].map(i => i.title)].join(" ¦ ");
  const out = {};
  const reco = () => [...document.querySelector("#reco").children].filter(e => !e.matches(".reco-egaux, .reco-regle") && !/^Ensuite :/.test(n(e.textContent))).map(e => bloc(e).replace("Meilleur choix (provisoire)", "Meilleur choix"));
  const LIGNE = /^(Interdictions par période : aucune enregistrée|L'appli ne tient pas compte toute seule des interdictions)/;
  const NOTE = /^(Meilleure heure de ta fenêtre|Heure regardée ci-dessous|Mer pour la pêche à|Mer maintenant|Pourquoi cette note|Les conditions à|La note est le produit|Pas de note ici|48 prochaines heures)/;
  const fiche = (id, jour) => {
    T.state.dayView = jour; T.openSpot(id); const hors = HORS.includes(id), box = document.querySelector("#sheetBody");
    if (hors) box.querySelectorAll(".win .pill, .win .hors").forEach(e => e.remove());
    const l = [...box.children].filter(e => !LIGNE.test(n(e.textContent)) && !(hors && (e.matches("h2, .explore-banner, table.facts, .strip") || NOTE.test(n(e.textContent))))).map(bloc);
    document.querySelector("#sheetClose").click(); return l;
  };
  const poser = o => { Object.assign(P, o); T.render(); };
  for (const [nom, o] of [["loup demain 6 h", { day: 1, depart: "06:00", hours: 5, species: "loup" }], ["dorade j+2 13 h", { day: 2, depart: "13:00", hours: 7, species: "dorade" }], ["les deux aujourd'hui 17 h", { day: 0, depart: "17:00", hours: 6, species: "les deux" }]]) {
    poser(o);
    out[`meilleur choix, ${nom}`] = reco();
    out[`liste, ${nom}`] = [...document.querySelectorAll("#list .spot")].map(b => HORS.includes(+b.dataset.id) ? [+b.dataset.id, n(b.querySelector("b").textContent), n(b.querySelector("small").textContent).replace(/ · meilleure heure \d\d h \d\d$/, "")] : [+b.dataset.id, bloc(b)]);
    out[`quand partir, ${nom}`] = [...document.querySelectorAll("#when > *")].map(bloc);
    out[`conditions, ${nom}`] = [...document.querySelectorAll("#cond > *")].map(bloc);
    out[`carte, ${nom}`] = T.SPOTS.map(s => [s.id, T.markers[s.id].halo.options.fillColor, T.markers[s.id].dot.getLatLng().toString(), (/background:([^;"]+)/.exec(T.markers[s.id].dot._icon.innerHTML) || [])[1]]);
  }
  for (const [species, jours, ids] of [["loup", [0], T.SPOTS.map(s => s.id)], ["loup", [1, 3], [1, 5, 8, 11, 17, 24, 29]], ["dorade", [0, 2], [1, 6, 12, 17, 26]], ["les deux", [1], [3, 9, 14, 27]]]) {
    poser({ day: 1, depart: "06:00", hours: 10, species });
    for (const j of jours) for (const id of ids) out[`fiche ${id}, ${species}, jour +${j}`] = fiche(id, j);
  }
  Object.assign(P, garde); T.state.dayView = jour0; T.render();
  out["meilleur choix, à l'ouverture"] = reco();
  out.alertes = [...document.querySelectorAll("#alerts > *")].map(bloc); out["ligne du bas"] = [n(document.querySelector("#fresh").textContent).replace(/ · (vent des zones \(vent au poste pas reçu\)|[^·]*bouées[^·]*)$/, "").replace(/ · (vent des zones \(vent au poste pas reçu\))/, "")];
  return out;
};
// Ex aequo affichés par la branche (à l'ouverture) : comparés à ce qu'on calcule ici à partir des notes affichées par MAIN.
const PAQUETS = () => ({ titres: [...document.querySelectorAll("#list .exaequo")].map(e => ({ titre: (e.querySelector(".exaequo-titre") || {}).textContent, ids: [...e.querySelectorAll(".spot")].map(b => +b.dataset.id) })),
  reco: [...document.querySelectorAll("#reco .reco-egaux [data-open]")].map(b => +b.dataset.open), texte: (document.querySelector("#reco .reco-egaux") || {}).textContent || "" });
// ----------------------------
function paquetsAttendus(classes) { // classes : liste de main ; 3 points au plus sous le 1er du paquet
  const l = classes.filter(c => /^\d+$/.test(c.note || "")).map(c => ({ id: c.id, note: +c.note })), out = [];
  for (const c of l) { const p = out[out.length - 1]; if (p && p[0].note - c.note <= 3) p.push(c); else out.push([c]); }
  return out;
}
function verifPaquets(classes, vu) {
  const a = paquetsAttendus(classes), g = a.filter(p => p.length > 1), pb = [];
  if (JSON.stringify(g.map(p => p.map(c => c.id))) !== JSON.stringify(vu.titres.map(t => t.ids))) pb.push({ attendus: g.map(p => p.map(c => c.id)), vus: vu.titres.map(t => t.ids) });
  g.forEach((p, k) => { const t = vu.titres[k] && vu.titres[k].titre || ""; if (!t.includes(`${p.length} postes`) || !t.includes(String(p[0].note)) || !t.includes(String(p[p.length - 1].note))) pb.push({ titre: t, attendu: [p.length, p[0].note, p[p.length - 1].note] }); });
  const tete = a[0] ? a[0].slice(1) : [];
  if (JSON.stringify(vu.reco) !== JSON.stringify(tete.slice(0, 3).map(c => c.id)) || (tete.length > 3 && !vu.texte.includes(`${tete.length - 3} autre`))) pb.push({ reco: vu.reco, attendu: tete.map(c => c.id) });
  return pb;
}

async function pret(page, ms = 40000) { // toutes les données arrivées
  await page.waitForFunction(() => { const s = window.__T && window.__T.state; return s && s.data && !s.data.mer /* branche : mer du jour reçue */ && s.ventRaw && s.houle && s.drive && s.drive.src === "OSRM" && s.flows && Object.keys(s.flows).length === 5 && Object.values(s.flows).every(f => f.ref) && document.querySelectorAll("#list .spot").length === window.SPOTS.length; }, null, { timeout: ms, polling: 200 });
}
// Cas de secours : tout n'arrivera pas. On attend la liste, puis que plus rien ne soit en vol.
const pretSecours = (page, ms = 40000) => page.waitForFunction(() => document.querySelectorAll("#list .spot").length === window.SPOTS.length, null, { timeout: ms, polling: 200 });
async function ouvrir(nav, srv, rep, heure, { regles = {}, carnet = false, releves = RELEVES, avant = null, memoire = null, modif = null, libre = [] } = {}) {
  const ctx = await nav.newContext({ ...TEL, serviceWorkers: "block" }), net = new Reseau(rep, regles, { horloge: +new Date(heure), libre }); await net.brancher(ctx);
  if (modif) net.modif = modif;
  const page = await ctx.newPage(), erreurs = []; page.on("pageerror", e => erreurs.push(e.message));
  await page.clock.setFixedTime(new Date(heure));
  const m = { ...(memoire || {}), ...(carnet ? { cp_carnet: carnet === true ? CARNET : carnet, cp_releves: releves } : {}) };
  // Posé une seule fois : un rechargement garde ce que l'appli a rangé depuis.
  if (Object.keys(m).length) await page.addInitScript(m => { if (sessionStorage.getItem("essai_pose")) return; sessionStorage.setItem("essai_pose", "1"); for (const [k, v] of Object.entries(m)) localStorage.setItem(k, JSON.stringify(v)); }, m);
  if (avant) await page.addInitScript(avant);
  await page.goto(srv.url, { waitUntil: "domcontentloaded" });
  return { ctx, page, net, erreurs };
}
const SECONDAIRES = ["tuile", "photo_image"];
const enVol = net => net.journal.some(e => !SECONDAIRES.includes(e.s) && e.fin == null);
async function mesurer(o, secours = false) {
  await (secours ? pretSecours : pret)(o.page);
  // le dernier service attendu a fini : plus rien en vol, puis un temps de repos pour les derniers dessins
  for (let k = 0; k < 100 && enVol(o.net); k++) await dormir(200);
  await dormir(700);
  const ecran = await o.page.evaluate(ECRAN), paquets = await o.page.evaluate(PAQUETS), appels = o.net.journal.filter(e => !["tuile", "photo_image", "unpkg", "google"].includes(e.s)).map(e => e.u);
  return { ecran, paquets, plans: await o.page.evaluate(PLANS), notes: await o.page.evaluate(NOTES, `(${NOTE})`), lecture: await o.page.evaluate(LECTURE), demandes: [...new Set(appels)].sort(), refusees: o.net.differentes || [] };
}
const diffs = (a, b) => Object.keys({ ...a, ...b }).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
async function comparer(A, B, oa, ob) { // A = main, B = branche
  const r = { ecran: diffs(A.ecran, B.ecran), plans: diffs(A.plans, B.plans), notes: diffs(A.notes.out, B.notes.out), lecture: diffs(A.lecture, B.lecture), paquets: verifPaquets(A.ecran.classes, B.paquets), demandes: [], refusees: [...A.refusees.map(x => "main : " + x), ...B.refusees.map(x => "branche : " + x)], exemple: null };
  if (A.demandes.length && B.demandes.length) r.demandes = [...A.demandes.filter(u => !B.demandes.includes(u)).map(u => "main seule : " + u), ...B.demandes.filter(u => !A.demandes.includes(u)).map(u => "branche seule : " + u)];
  if (r.ecran.length) r.exemple = { ecran: r.ecran[0], main: A.ecran[r.ecran[0]], branche: B.ecran[r.ecran[0]] };
  if (r.lecture.length) { const k = r.lecture[0], x = A.lecture[k] || [], y = B.lecture[k] || [], i = Math.max(0, [...Array(Math.max(x.length, y.length)).keys()].findIndex(n => JSON.stringify(x[n]) !== JSON.stringify(y[n]))); r.exemple = { affichage: k, bloc: i, main: x[i], branche: y[i] }; }
  if (r.plans.length) { const k = r.plans[0], i = A.plans[k].findIndex((x, n) => JSON.stringify(x) !== JSON.stringify(B.plans[k][n])); r.exemple = { plan: k, rang: i, main: A.plans[k][i], branche: B.plans[k][i] }; }
  if (r.notes.length) {
    const cle = r.notes[0], arg = { src: `(${NOTE})`, cle }, [x, y] = [await oa.page.evaluate(DETAIL, arg), await ob.page.evaluate(DETAIL, arg)];
    const i = x.findIndex((v, n) => JSON.stringify(v) !== JSON.stringify(y[n])); r.exemple = { ...(r.exemple || {}), note: cle, heure: i, main_note: x[i], branche_note: y[i] };
  }
  r.egal = ["ecran", "plans", "notes", "lecture", "paquets", "demandes", "refusees"].every(k => !r[k].length);
  return r;
}
const resume = r => r.egal ? "0 différence" : { ...Object.fromEntries(["ecran", "plans", "notes", "lecture", "paquets", "demandes", "refusees"].filter(k => r[k].length).map(k => [k, [r[k].length, ...r[k].slice(0, 4)]])), exemple: r.exemple };

// ---------- Données de départ et réponses abîmées exprès (les mêmes pour main et la branche) ----------
const HEURE = 3600000;
function fabrique(rep, H) {
  const lire = n => JSON.parse(fs.readFileSync(path.join(rep, n + ".json"), "utf8")), json = f => t => { const j = JSON.parse(t); return JSON.stringify(f(j) || j); };
  const SP = global.window.SPOTS, RV = global.window.RIVERS;
  const vent = (age, bouge) => { const r = lire("vent_postes"); if (bouge) r.forEach(p => { for (const k in p.hourly) if (/speed|gusts/.test(k)) p.hourly[k] = p.hourly[k].map(v => v == null ? v : v + 9); }); return { at: H - age * HEURE, ids: SP.map(s => s.id), sig: SP.map(s => `${s.lat.toFixed(4)},${s.lon.toFixed(4)}`).join(";"), pos: SP.map(s => [+s.lat.toFixed(4), +s.lon.toFixed(4)]), r }; };
  // Prévisions gardées : volontairement différentes des nouvelles (+7 km/h de vent, houle × 1,5) pour voir lesquelles servent.
  const previsions = age => { const f = lire("meteo_modeles"), s = lire("mer"); f.forEach(z => { for (const k in z.hourly) if (/wind_speed/.test(k)) z.hourly[k] = z.hourly[k].map(v => v == null ? v : v + 7); }); s.forEach(z => { z.hourly.wave_height = z.hourly.wave_height.map(v => v == null ? v : v * 1.5); }); return { at: H - age * HEURE, f, s, multi: true }; };
  const debits = age => { const rivers = {}; for (const k in RV) rivers[k] = { name: RV[k].name, ref: null, pts: lire("debit_" + k).data.map(o => [Date.parse(o.date_obs) - age * HEURE, o.resultat_obs == null ? null : o.resultat_obs / RV[k].div]).filter(p => isFinite(p[0]) && p[1] != null).sort((a, b) => a[0] - b[0]) }; return { at: H - age * HEURE, rivers }; };
  const decaler = h => json(j => { j.data.forEach(o => { o.date_obs = new Date(Date.parse(o.date_obs) - h * HEURE).toISOString().slice(0, 19) + "Z"; }); });
  const fois = (re, x) => json(l => { l.forEach(z => { for (const k in z.hourly) if (re.test(k)) z.hourly[k] = z.hourly[k].map(v => v == null ? v : +(v * x).toFixed(2)); }); });
  // Gros temps : valeurs minimales, pas des multiples (le 24 déc. à 3 h 26, mer trop calme : × 6 ne suffisait pas à déclencher le danger).
  const plancher = (re, x, mini) => json(l => { l.forEach(z => { for (const k in z.hourly) if (re.test(k)) z.hourly[k] = z.hourly[k].map((v, i) => v == null ? v : +Math.max(v * x, mini + (i % 24) / 24).toFixed(2)); }); });
  const grosTemps = { meteo_modeles: plancher(/gusts/, 5, 75), vent_postes: plancher(/gusts/, 5, 75), mer: plancher(/wave_height/, 6, 3), houle: json(j => { j.bouees.forEach(b => { b.mesures.forEach(m => { if (m.h != null) m.h *= 3; }); b.prevu.forEach(m => { if (m.h != null) m.h *= 3; }); }); }) };
  const cinqPoints = json(j => { j.data = j.data.slice().sort((a, b) => Date.parse(b.date_obs) - Date.parse(a.date_obs)).slice(0, 5); });
  const deplacer = o => Object.fromEntries(Object.entries(o).map(([id, [a, b]]) => { const s = SP.find(z => z.id === +id); return [id, [+(s.lat + a).toFixed(5), +(s.lon + b).toFixed(5)]]; }));
  const crue = (de, a, x) => json(j => { j.data.forEach(o => { const age = (H - Date.parse(o.date_obs)) / 86400000; if (age >= de && age <= a && o.resultat_obs != null) o.resultat_obs *= x; }); });
  return { crue, deplacer, lire, json, vent, previsions, debits, decaler, fois, grosTemps, cinqPoints };
}
const SANS_NOTES = CARNET.map(e => ({ ...e, snapshot: null }));
// Chaque cas : même départ, mêmes réponses pour main et la branche. s = secours (tout n'arrive pas).
const CAS = {
  normal: { nom: "heure de l'enregistrement" },
  carnet10h: { nom: "10 h plus tard, carnet de 23 sorties", dh: 10, o: () => ({ carnet: true }) },
  carnetSansNotes: { nom: "carnet dont aucune sortie n'a de note gardée", o: () => ({ carnet: SANS_NOTES }) },
  osrm: { nom: "routes : OSRM en panne (estimation à vol d'oiseau)", s: 1, o: () => ({ regles: { routes: "echec" } }) },
  meteoSecours: { nom: "météo de secours (modèle par défaut d'Open-Meteo)", s: 1, o: () => ({ regles: { meteo_modeles: "echec" } }) },
  ventVieux: { nom: "vent des postes gardé depuis 7 h, plus de réponse (vent de la zone)", s: 1, o: f => ({ memoire: { cp_vent: f.vent(7, 1) }, regles: { vent_postes: "echec" } }) },
  ventGarde: { nom: "vent des postes gardé depuis 5 h, plus de réponse (encore utilisé)", s: 1, o: f => ({ memoire: { cp_vent: f.vent(5, 1) }, regles: { vent_postes: "echec" } }) },
  posteDeplace: { nom: "3 postes déplacés à la main (latitude seule, longitude seule, les deux), vent gardé d'avant", s: 1, o: f => ({ memoire: { cp_vent: f.vent(1, 1), cp_pos: f.deplacer({ 5: [0.01, 0], 11: [0, 0.02], 17: [0.02, 0.02] }) }, regles: { vent_postes: "echec" }, libre: ["vent_postes", "routes"] }) },
  debitsGardes: { nom: "débits gardés depuis 2 h, plus de réponse", s: 1, o: f => ({ memoire: { cp_flow: f.debits(2) }, regles: { debit: "coupe" } }) },
  stationPauvre: { nom: "une station ne donne que 5 mesures (ignorée)", s: 1, o: f => ({ modif: { debit_vidourle: f.cinqPoints } }) },
  crueAncienne: { nom: "crue du Rhône et du Vidourle fabriquée il y a 13 à 16 jours (mémoire des crues)", o: f => ({ modif: { debit_rhone: f.crue(13, 16, 200), debit_vidourle: f.crue(13, 16, 200) } }) },
  previsions1h: { nom: "prévisions gardées depuis 1 h (redemandées)", o: f => ({ memoire: { cp_data2: f.previsions(1) } }) },
  previsions20min: { nom: "prévisions gardées depuis 20 min (gardées)", o: f => ({ memoire: { cp_data2: f.previsions(1 / 3) } }) },
  grosTemps: { nom: "gros temps fabriqué (rafales de 75 km/h et houle de 3 m au moins)", o: f => ({ modif: f.grosTemps }) },
};
const DESORDRE = [["mer en dernier (4 s)", { mer: 4000 }], ["débits en dernier (11 s, après l'affichage)", { debit: 11000 }], ["débits habituels lents (11 s)", { habituel: 11000 }], ["vent des postes en dernier (6 s)", { vent_postes: 6000 }],
  ["routes en dernier (11 s)", { routes: 11000 }], ["houle des bouées en dernier (9 s)", { houle: 9000 }], ["météo en dernier (12 s)", { meteo_modeles: 12000 }], ["mer après débits et routes lents (13 s)", { mer: 13000, debit: 10000, routes: 9000 }]];
const heureRep = REP => Date.parse(JSON.parse(fs.readFileSync(path.join(REP, "index.json"))).fin);
async function lancerCas(nav, srv, REP, cle) { const c = CAS[cle], H = heureRep(REP) + (c.dh || 0) * HEURE, o = await ouvrir(nav, srv, REP, H, c.o ? c.o(fabrique(REP, H)) : {}); return { o, c }; }

module.exports = async function egalite({ nav, MAIN, REP, ok, info }) {
  const SM = await serveur(MAIN), SB = await serveur(RACINE); SM.remplace["/js/app.js"] = SB.remplace["/js/app.js"] = instrumenter;
  const emp = f => [MAIN, RACINE].map(d => sha(fs.readFileSync(path.join(d, f))));
  for (const f of ["js/model.js", "js/data.js", "js/spots.js"]) { const [a, b] = emp(f); ok("égalité", `${f} identique à main (empreinte sha256)`, a === b, a.slice(0, 16) + (a === b ? "" : " ≠ " + b.slice(0, 16))); }
  { const [a, b] = emp("js/app.js"); ok("égalité", "js/app.js différent de main (sinon on comparerait main à lui-même)", a !== b, `main ${a.slice(0, 12)}, branche ${b.slice(0, 12)}`); }
  info.voulus = VOULUS; let total = 0, fiches = 0, ref = null;
  for (const cle of Object.keys(CAS)) {
    const nom = CAS[cle].nom;
    try {
      const [ma, mb] = await Promise.all([lancerCas(nav, SM, REP, cle), lancerCas(nav, SB, REP, cle)]), oa = ma.o, ob = mb.o, s = !!CAS[cle].s;
      const [a, b] = await Promise.all([mesurer(oa, s), mesurer(ob, s)]), r = await comparer(a, b, oa, ob);
      total += a.notes.cas; fiches += Object.keys(a.lecture).filter(k => /^fiche/.test(k)).length;
      ok("égalité", `${nom} : ${Object.keys(a.plans).length} plans, ${a.notes.cas} notes et facteurs, ${Object.keys(a.lecture).length} écrans et fiches, ${a.demandes.length} demandes`, r.egal && !ob.erreurs.length, r.egal && ob.erreurs.length ? "erreurs JS : " + ob.erreurs : resume(r));
      // Le cas teste-t-il vraiment quelque chose ? (état lu dans main)
      const temoin = await oa.page.evaluate(() => { const T = window.__T, L = (id, e) => T.learnFor(T.SPOTS.find(s => s.id === id), e); return { route: T.state.drive.src, modeles: T.state.data.multi, vents: [...new Set(T.SPOTS.map(s => T.conditions(s, 340).windSrc))].join("+"), fleuves: Object.keys(T.state.flows).length, loup5: L(5, "loup"), dorade12: L(12, "dorade"), dorade13: L(13, "dorade"), danger: !!document.querySelector("#reco .warn"), meteo: T.state.data.fetchedAt.toISOString() }; });
      const VRAI = { carnet10h: t => t.loup5.factor !== 1 && t.loup5.ecart > 0 && t.dorade12.compte && t.dorade12.factor > 1 && t.dorade13.compte && t.dorade13.factor < 1, osrm: t => t.route === "estimation", meteoSecours: t => t.modeles === false, ventVieux: t => t.vents === "zone", ventGarde: t => t.vents === "poste", posteDeplace: t => t.vents.includes("zone") && t.vents.includes("poste"), debitsGardes: t => t.fleuves === 5, stationPauvre: t => t.fleuves === 4, grosTemps: t => t.danger }[cle];
      if (VRAI) ok("égalité", `${nom} : la situation voulue est bien là (lue dans main)`, VRAI(temoin), VRAI(temoin) ? null : temoin);
      if (cle === "normal") { ref = a; ref.oa = oa; info.ecran_main = a.ecran.classes.map(x => `${x.nom} ${x.note}`); } else await oa.ctx.close();
      await ob.ctx.close();
    } catch (e) { ok("égalité", nom, false, "plantage : " + e.stack.slice(0, 300)); }
  }
  // Données dans le désordre : l'état final de la branche doit rester celui de main (réponses toutes arrivées d'un coup).
  for (const [nom, regles] of DESORDRE) {
    const ob = await ouvrir(nav, SB, REP, heureRep(REP), { regles });
    try { const b = await mesurer(ob), r = await comparer(ref, b, ref.oa, ob); ok("égalité", `${nom} : même résultat final que main`, r.egal && !ob.erreurs.length, resume(r)); }
    catch (e) { ok("égalité", `${nom} : même résultat final que main`, false, String(e.message).slice(0, 200)); }
    await ob.ctx.close();
  }
  // Le test sait-il échouer ? 2 témoins ici ; le catalogue complet est dans mutations.js.
  for (const [nom, f, de, a] of [["coefficient « digue » du loup par mer calme", "/js/model.js", null, null], ["pondération 0,6 / 0,4 de la note de sortie", "/js/app.js", "0.6 * max + 0.4 * mean", "0.61 * max + 0.39 * mean"]]) {
    const S2 = await serveur(RACINE); let touche = false;
    S2.remplace["/js/app.js"] = t => { let x = instrumenter(t); if (f === "/js/app.js") { touche = x.includes(de); x = x.replace(de, a); } return x; };
    if (f === "/js/model.js") S2.remplace[f] = t => t.replace(/("calme":\s*\{[^}]*digue:\s*)([\d.]+)/, (m, p, v) => { touche = true; return p + (+v + 0.01).toFixed(2); });
    const ob = await ouvrir(nav, S2, REP, heureRep(REP)), b = await mesurer(ob), r = await comparer(ref, b, ref.oa, ob);
    ok("égalité", `le test sait échouer : ${nom} changé de 0,01 → vu`, touche && !r.egal, touche ? { plans: r.plans.length, notes: r.notes.length, affichage: r.lecture.length } : "motif introuvable");
    await ob.ctx.close(); await S2.fermer();
  }
  await ref.oa.ctx.close(); await SM.fermer(); await SB.fermer();
  Object.assign(info, { notes_comparees: total, fiches_comparees: fiches });
};
Object.assign(module.exports, { ouvrir, pret, mesurer, comparer, resume, fabrique, lancerCas, heureRep, CAS, VOULUS, ECRAN, CARNET, RELEVES });
