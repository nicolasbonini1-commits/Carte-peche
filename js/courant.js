// Courant (30 déc. 2026, demandes de Nico : flèches du courant, fines et à l'échelle, fleuves et chenaux compris).
// 1. MER : modèle côtier HYCOM3D du Shom, configuration Méditerranée nord, 1/60° (≈ 1,9 km sur 1,3 km), une valeur par heure, recalculé chaque
//    jour, prévu jusqu'à 4 jours ; vent ARPEGE de Météo-France, marée, débits des grands fleuves. Licence Ouverte 2.0 : citer le Shom.
//    Lu en images (service WMS, style « encoding » = niveaux de gris) : composantes u (est) et v (nord) en m/s, décodées ici. Contrôle du
//    30 déc. sur 90 points contre la lecture directe du service : écart maximum 0,01 m/s (0,03 km/h).
//    Comparé au modèle mondial SMOC (16-31 déc., toutes les 6 h, 8 points) : même sens à moins de 45° dans 48 à 100 % des cas (Petit Rhône 67 %).
//    Il voit le panache du Grand Rhône (sel 30 au lieu de 37), PAS le Petit Rhône ni les autres fleuves : d'où la partie 2.
// 2. FLEUVES : vitesse moyenne = débit mesuré (Hub'Eau) ÷ (largeur × profondeur) du chenal. Ordre de grandeur, pas une mesure.
// 3. GRAUS d'étang : aucun capteur de courant. Sens PROBABLE [P, à vérifier sur place] d'après le niveau de la mer mesuré à Port-Camargue :
//    mer au-dessus de sa moyenne de 24 h et qui monte = l'eau entre dans l'étang ; en dessous et qui descend = elle sort.
(function () {
  const G = { x0: 190, x1: 300, y0: 2588, y1: 2616 }, W = G.x1 - G.x0 + 1, H = G.y1 - G.y0 + 1; // centres des mailles en soixantièmes de degré
  const WMS = "https://services.data.shom.fr/ncwms2/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=default-scalar/encoding&CRS=CRS:84&FORMAT=image/png&TRANSPARENT=true&COLORSCALERANGE=-1.25,1.25&NUMCOLORBANDS=250" +
    `&BBOX=${[(G.x0 - .5) / 60, (G.y0 - .5) / 60, (G.x1 + .5) / 60, (G.y1 + .5) / 60].map(v => v.toFixed(6)).join(",")}&WIDTH=${W}&HEIGHT=${H}`;
  const url = (c, h) => `${WMS}&LAYERS=HYDRODYN-SURF_HYCOM3D-SURF_R2000_MEDOCNORD/${c}&TIME=${new Date(h).toISOString()}`;
  const ms = g => 0.0102 * g - 1.28536; // gris -> m/s (droite calée sur 90 points)
  // Deux images -> texte court à garder dans le téléphone (2 octets par maille ; 0 = pas de mer)
  function ranger(u, v) { let s = ""; for (let k = 0; k < W * H; k++) s += u[4 * k + 3] && v[4 * k + 3] ? String.fromCharCode(Math.max(1, u[4 * k]), Math.max(1, v[4 * k])) : "\0\0"; return btoa(s); }
  const ouvrir = b => atob(b);
  // Courant en un point : moyenne pondérée des 4 mailles voisines qui sont en mer
  function lire(ch, lat, lon) {
    const x = lon * 60 - G.x0, y = G.y1 - lat * 60, i = Math.floor(x), j = Math.floor(y); let p = 0, u = 0, v = 0;
    for (const [a, b] of [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]]) {
      if (a < 0 || b < 0 || a >= W || b >= H) continue; const k = 2 * (b * W + a), g = ch.charCodeAt(k); if (!g) continue;
      const w = (1 - Math.abs(x - a)) * (1 - Math.abs(y - b)); p += w; u += w * ms(g); v += w * ms(ch.charCodeAt(k + 1));
    }
    if (p < 0.2) return null; u /= p; v /= p;
    return { v: Math.hypot(u, v) * 3.6, d: (Math.atan2(u, v) * 180 / Math.PI + 360) % 360 };
  }
  // Chenaux : axe OpenStreetMap, de la sortie vers l'amont, un point tous les 80 m (outils/courant/chenaux.py). l = largeur, p = profondeurs moyennes possibles (m).
  // Orb et Lez : profondeur mesurée au laser (Shom, 2015). Petit Rhône et Hérault : largeur OSM, profondeur INCONNUE, fourchette [P].
  // Petit Rhône : ≈ 10 % du débit du Rhône, 14 % en forte crue (fiche UHC25, eaufrance). Pas de Carnon (porte qui ferme l'étang quand la mer est haute) ni de Frontignan (pas d'axe relevé).
  const CHENAUX = {
    1: { nom: "Petit Rhône", type: "fleuve", q: "rhone", part: Q => Q > 4000 ? 0.14 : 0.10, l: 145, p: [2.5, 5], axe: [[43.44995, 4.39771], [43.4506, 4.39728], [43.45126, 4.3969], [43.45196, 4.39666], [43.45265, 4.3964], [43.45334, 4.39613], [43.45396, 4.39562], [43.45434, 4.39479]] },
    12: { nom: "Lez", type: "fleuve", q: "lez", l: 28, p: [1.5, 2], axe: [[43.52589, 3.93485], [43.52587, 3.9339], [43.5263, 3.93315], [43.52678, 3.93241], [43.5272, 3.93161], [43.52763, 3.93081], [43.52806, 3.93002], [43.52848, 3.92922]] },
    26: { nom: "Hérault", type: "fleuve", q: "herault", l: 112, p: [3, 6], axe: [[43.28249, 3.44386], [43.28321, 3.44397], [43.28392, 3.44401], [43.28464, 3.44403], [43.28536, 3.44405], [43.28608, 3.44407], [43.2868, 3.44411], [43.28752, 3.44416]] },
    27: { nom: "Orb", type: "fleuve", q: "orb", l: 94, p: [3.4, 3.6], axe: [[43.2467, 3.29822], [43.2474, 3.29798], [43.24809, 3.29773], [43.2488, 3.29755], [43.24951, 3.29749], [43.25023, 3.29746], [43.25094, 3.29759], [43.25165, 3.29778]] },
    6: { nom: "Chenal du Grau-du-Roi", type: "grau", q: "vidourle", axe: [[43.53485, 4.13196], [43.53525, 4.13278], [43.53565, 4.13361], [43.53605, 4.13443], [43.53645, 4.13526], [43.53685, 4.13608], [43.53724, 4.13691], [43.53764, 4.13773]] },
    8: { nom: "Passe du Ponant", type: "grau", q: "vidourle", axe: [[43.55462, 4.10059], [43.55529, 4.10095], [43.55596, 4.10131], [43.55663, 4.10167], [43.55727, 4.10211], [43.5579, 4.1026], [43.55852, 4.10309]] },
    13: { nom: "Grau du Prévost", type: "grau", axe: [[43.51835, 3.91524], [43.51868, 3.91436], [43.51914, 3.9136], [43.51966, 3.91293], [43.52025, 3.91236]] },
    23: { nom: "Grau de Pisse-Saumes", type: "grau", axe: [[43.31855, 3.55674], [43.31897, 3.55594], [43.3194, 3.55515], [43.31983, 3.55435], [43.32025, 3.55355], [43.32068, 3.55275], [43.32113, 3.55198], [43.32167, 3.55132]] }
  };
  // Vitesse moyenne d'un fleuve, en km/h : [au plus creux, au moins creux]
  const vitesse = (c, Q) => { const q = Q * (c.part ? c.part(Q) : 1); return { q, v: [c.p[1], c.p[0]].map(p => q / (c.l * p) * 3.6) }; };
  // Niveau de la mer : pts = [[ms, mm]] triés. Écart à la moyenne de 24 h et variation sur 3 h, en cm. Sens seulement si les deux sont d'accord et l'écart ≥ 5 cm [P].
  function niveau(pts) {
    const n = pts && pts.length; if (!n) return null; const [t, z] = pts[n - 1], jour = pts.filter(p => p[0] > t - 24 * 3600000), avant = pts.filter(p => p[0] <= t - 2.5 * 3600000 && p[0] >= t - 4 * 3600000).pop();
    if (jour.length < 15 || !avant) return null;
    const e = (z - jour.reduce((s, p) => s + p[1], 0) / jour.length) / 10, m = (z - avant[1]) / 10;
    return { t, e, m, sens: e >= 5 && m >= 1 ? "entre" : e <= -5 && m <= -1 ? "sort" : null };
  }
  const VERS = ["le nord", "le nord-est", "l'est", "le sud-est", "le sud", "le sud-ouest", "l'ouest", "le nord-ouest"], vers = d => VERS[Math.round(((d % 360) + 360) % 360 / 45) % 8];
  const C = { G, W, H, url, ms, ranger, ouvrir, lire, CHENAUX, vitesse, niveau, vers, DIST: { src: "fonds/dist.png", n: 8 } }; // distance à la terre, 8 points par maille (outils/courant/distance.py)
  if (typeof window !== "undefined") window.COURANT = C;
  if (typeof module !== "undefined") module.exports = C;
})();
