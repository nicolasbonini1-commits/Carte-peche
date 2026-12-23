// Interdictions de pêche par poste et par période (24 déc. 2026, audit action 8 : la mécanique seulement).
// AUCUNE règle n'est remplie : une règle n'entre dans js/spots.js qu'après lecture du texte à sa source (arrêté de la mairie,
// règlement du port, préfecture…). Une règle fausse est pire que pas de règle.
//
// Format : champ « interdit » d'un poste (js/spots.js), tableau de règles :
//   interdit: [
//     { du: "06-15", au: "09-15",      // période, bornes comprises : « MM-JJ » = chaque année (peut passer le Nouvel An : "11-15" → "02-15"),
//                                      //   ou « AAAA-MM-JJ » = une seule fois. Les deux bornes dans le même format.
//       de: "09:00", a: "19:00",       // heures (facultatif, sinon toute la journée) ; "22:00" → "06:00" passe minuit
//                                      //   (la nuit du dernier jour va jusqu'au lendemain matin). "24:00" permis pour a.
//       quoi: "pêche interdite sur la plage", // ce qui est interdit, en clair
//       source: "https://…",           // adresse du texte, ou sa référence (« arrêté municipal n° … du … »)
//       verifie: "2026-12-24" }        // jour où le texte a été lu
//   ]
// Règle sans source, sans date de vérification ou mal écrite : PAS appliquée, et signalée (REGLES.controler, console du navigateur).
// Heures : celles du téléphone (heure de Paris). Une heure de l'appli couvre [t, t + 1 h[ : elle est interdite dès que la règle
// en touche une partie.
(function () {
  const RE_AN = /^(\d{4})-(\d{2})-(\d{2})$/, RE_MJ = /^(\d{2})-(\d{2})$/, RE_H = /^(\d{2}):(\d{2})$/;
  const existe = (a, m, j) => { const d = new Date(a, m - 1, j); return d.getMonth() === m - 1 && d.getDate() === j; };
  // « MM-JJ » → 2024 (bissextile) pour accepter le 29 février.
  const dateOk = s => { let m; if (typeof s !== "string") return null; if ((m = RE_AN.exec(s))) return existe(+m[1], +m[2], +m[3]) ? "an" : null; if ((m = RE_MJ.exec(s))) return existe(2024, +m[1], +m[2]) ? "mj" : null; return null; };
  const minutes = (s, fin) => { const m = typeof s === "string" && RE_H.exec(s); if (!m || +m[2] > 59) return null; const v = +m[1] * 60 + +m[2]; return v < 1440 || (fin && v === 1440) ? v : null; };
  const texte = s => typeof s === "string" && s.trim() !== "";

  // Renvoie null si la règle est bonne, sinon ce qui ne va pas.
  function erreur(r) {
    if (!r || typeof r !== "object" || Array.isArray(r)) return "règle illisible";
    const a = dateOk(r.du), b = dateOk(r.au);
    if (!a || !b) return "période « du » / « au » absente ou mal écrite";
    if (a !== b) return "« du » et « au » pas dans le même format";
    if (a === "an" && r.du > r.au) return "« du » après « au »";
    if ((r.de == null) !== (r.a == null)) return "« de » sans « a », ou l'inverse";
    if (r.de != null) { const x = minutes(r.de), y = minutes(r.a, true); if (x == null || y == null) return "heures mal écrites (HH:MM)"; if (x === y) return "heures « de » et « a » identiques"; }
    if (!texte(r.quoi)) return "« quoi » absent";
    if (!texte(r.source)) return "source absente";
    if (dateOk(r.verifie) !== "an") return "date de vérification absente ou mal écrite";
    return null;
  }
  const valides = spot => Array.isArray(spot && spot.interdit) ? spot.interdit.filter(r => !erreur(r)) : [];
  // Toutes les règles refusées : [{ poste, nom, k (place dans le tableau), pb }]
  function controler(spots) {
    const out = [];
    (spots || []).forEach(s => {
      if (s.interdit == null) return;
      if (!Array.isArray(s.interdit)) { out.push({ poste: s.id, nom: s.name, k: null, pb: "« interdit » doit être un tableau" }); return; }
      s.interdit.forEach((r, k) => { const pb = erreur(r); if (pb) out.push({ poste: s.id, nom: s.name, k, pb }); });
    });
    return out;
  }
  const p2 = n => String(n).padStart(2, "0");
  // Le jour d (date locale) est-il dans la période ?
  function jourDedans(r, d) {
    const mj = `${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
    if (dateOk(r.du) === "an") { const k = `${d.getFullYear()}-${mj}`; return k >= r.du && k <= r.au; }
    return r.du <= r.au ? mj >= r.du && mj <= r.au : mj >= r.du || mj <= r.au;
  }
  // La règle touche-t-elle l'intervalle [t, t + dureeMin[ ? On regarde les intervalles interdits de la veille (passage de minuit),
  // du jour et du lendemain.
  function active(r, t, dureeMin = 60) {
    const x = t.getTime(), y = x + dureeMin * 60000;
    for (let k = -1; k <= 1; k++) {
      const j = new Date(t.getFullYear(), t.getMonth(), t.getDate() + k);
      if (!jourDedans(r, j)) continue;
      const de = r.de == null ? 0 : minutes(r.de); let a = r.a == null ? 1440 : minutes(r.a, true);
      if (a < de) a += 1440;
      const at = m => new Date(j.getFullYear(), j.getMonth(), j.getDate(), 0, m).getTime();
      if (at(de) < y && at(a) > x) return true;
    }
    return false;
  }
  // Règle qui interdit la pêche à ce poste pendant l'heure t, ou null.
  const interditA = (spot, t) => valides(spot).find(r => active(r, t)) || null;

  const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const jour = s => { const m = s.split("-").map(Number), [a, mo, j] = m.length === 3 ? m : [null, ...m]; return `${j === 1 ? "1er" : j} ${MOIS[mo - 1]}${a ? " " + a : ""}`; };
  const heure = s => { const [h, m] = s.split(":"); return `${+h} h${m === "00" ? "" : " " + m}`; };
  // « du 15 juin au 15 septembre, chaque année, de 9 h à 19 h »
  const periode = r => `${r.du === r.au ? `le ${jour(r.du)}` : `du ${jour(r.du)} au ${jour(r.au)}`}${dateOk(r.du) === "mj" ? ", chaque année" : ""}${r.de != null ? `, de ${heure(r.de)} à ${heure(r.a)}` : ", toute la journée"}`;
  const resume = r => `${r.quoi.trim()} ${periode(r)}`;
  // Source : lien seulement si c'est une adresse http(s), sinon null (texte simple).
  const lien = r => /^https?:\/\/[^\s"'<>]+$/i.test(r.source.trim()) ? r.source.trim() : null;

  const REGLES = { erreur, valides, controler, active, interditA, periode, resume, lien, jour };
  if (typeof window !== "undefined") window.REGLES = REGLES;
  if (typeof module !== "undefined") module.exports = REGLES;
})();
