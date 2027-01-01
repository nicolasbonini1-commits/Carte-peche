// Repris de outils/essai_audit_suite/egalite.js (24 déc. 2026) : carnet fabriqué, plans de sortie et notes lus DANS la page, dans les deux versions.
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
const ALERTES = () => { const T = window.__T, d = T.state.data, n = +new Date(); return [0, 12, 30, 60].map(h => T.M.alerts(d, new Date(n + h * 3600000))); };
module.exports = { CARNET, RELEVES, PLANS, NOTES, NOTE: NOTE.toString(), ALERTES };
