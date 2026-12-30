// Courant de surface au large (30 déc. 2026, demande de Nico : « notifier via des flèches le courant, si possible actualisé »).
// Source : Open-Meteo Marine, modèle SMOC de Mercator Océan / Copernicus Marine : circulation générale + marée + dérive due aux vagues,
// maille 1/12° (≈ 8 km), une valeur par heure, recalculé une fois par jour. La direction est celle VERS laquelle l'eau va
// (contraire du vent et de la houle). Vérifié sur 3 mois et 22 points à moins de 8 km du bord (29 sept. - 30 déc. 2026) : houle de SE
// ≥ 1,2 m -> courant vers O ou NO 86 % du temps ; houle de SO -> vers E ou SE 85 %.
// Fiabilité [S] (rapport de qualité Copernicus CMEMS-GLO-QUID-001-024, relu le 30 déc.) : la circulation du modèle sous-estime la vitesse
// (pente ≈ 0,5 face aux bouées dérivantes) mais tourne peu (écart d'angle médian 3°) ; près des côtes d'Espagne, pointes mesurées jusqu'à
// presque 3 fois plus fortes que le modèle. Mesuré devant Sète par 65 m de fond (Michaud et al. 2013) : au plus 0,4 m/s (1,4 km/h) par temps
// ordinaire, 0,8 m/s (2,9 km/h) en tempête ; le modèle n'a pas dépassé 2,0 km/h sur ces 3 mois. D'où : le sens compte plus que la force.
// Ne dit rien du courant au pied d'une digue, dans un chenal ou entre les barres d'une plage : la maille est trop grande.
(function () {
  // Centres des mailles en mer, de 0,5 à 20 km du bord, en douzièmes de degré [lat, lon] (outils/courant/points.py)
  const PTS = [[516,38],[516,39],[517,38],[517,39],[517,40],[517,41],[518,39],[518,40],[518,41],[518,42],[518,43],[518,44],[518,56],[518,57],[518,58],[518,59],[519,40],[519,41],[519,42],[519,43],[519,44],[519,45],[519,46],[519,53],[519,54],[519,55],[519,56],[519,57],[519,58],[519,59],[520,43],[520,44],[520,45],[520,46],[520,47],[520,48],[520,49],[520,50],[520,51],[520,52],[520,53],[520,54],[520,55],[520,56],[520,57],[520,59],[521,45],[521,46],[521,47],[521,48],[521,49],[521,50],[521,51],[521,52],[521,53],[521,54],[521,55],[521,59],[522,47],[522,48],[522,49]];
  const JOURS = 6; // le jour même + 5, comme le choix du jour de sortie
  const url = () => "https://marine-api.open-meteo.com/v1/marine?latitude=" + PTS.map(p => (p[0] / 12).toFixed(4)).join(",") +
    "&longitude=" + PTS.map(p => (p[1] / 12).toFixed(4)).join(",") +
    "&hourly=ocean_current_velocity,ocean_current_direction&forecast_days=" + JOURS + "&timezone=Europe%2FParis&cell_selection=nearest";
  const META = "https://marine-api.open-meteo.com/data/meteofrance_currents/static/meta.json"; // heure du dernier calcul du modèle
  // Réponse -> forme courte à garder dans le téléphone : t = heures, v = vitesses en dixièmes de km/h, d = directions en degrés
  function reduire(j, at, calcul) {
    if (!Array.isArray(j) || j.length !== PTS.length) throw new Error("réponse inattendue");
    return { at, calcul: calcul || null, n: PTS.length, t: j[0].hourly.time,
      v: j.map(x => x.hourly.ocean_current_velocity.map(q => q == null ? null : Math.round(q * 10))),
      d: j.map(x => x.hourly.ocean_current_direction.map(q => q == null ? null : Math.round(q))) };
  }
  // Rang de l'heure la plus proche de la date t (Date) ; -1 si elle n'est pas couverte à 1 h près
  function rang(c, t) {
    let m = -1, e = 3600001;
    c.t.forEach((x, k) => { const q = Math.abs(new Date(x) - t); if (q < e) { e = q; m = k; } });
    return m;
  }
  const valeur = (c, p, k) => k < 0 || c.v[p][k] == null || c.d[p][k] == null ? null : { v: c.v[p][k] / 10, d: c.d[p][k] };
  const centre = p => [PTS[p][0] / 12, PTS[p][1] / 12];
  // Classes tirées des 3 derniers mois sur ces 22 points : médiane 0,4 km/h, 9 heures sur 10 sous 0,9 km/h.
  const classe = v => v < 0.05 ? -1 : v < 0.5 ? 0 : v < 1 ? 1 : 2;
  const NOMS = ["faible", "moyen", "fort"], VERS = ["le nord", "le nord-est", "l'est", "le sud-est", "le sud", "le sud-ouest", "l'ouest", "le nord-ouest"];
  const vers = d => VERS[Math.round(((d % 360) + 360) % 360 / 45) % 8];
  const C = { PTS, JOURS, META, url, reduire, rang, valeur, centre, classe, NOMS, vers };
  if (typeof window !== "undefined") window.COURANT = C;
  if (typeof module !== "undefined") module.exports = C;
})();
