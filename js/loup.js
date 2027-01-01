// Zones où chercher le loup d'abord, d'après le relief (ESSAI du 30 déc. 2026, demande de Nico). Détail et sources : chantiers/9-zones-loup.md
// CE QUE C'EST : « SI un loup est à portée de lancer, où est-il le plus probablement ? » La somme sur la zone à portée vaut 100 %.
// CE QUE CE N'EST PAS : la chance qu'il y ait un loup (pour ça : la note du poste).
// Ce que disent les études [S] : en saison froide le loup va plus profond et remonte la nuit (Oslofjord, télémétrie : < 4 m de juin à sept.,
//   ≈ 11 m en nov., 7 m d'écart jour/nuit) ; il fréquente les brise-lames de 4 à 7 m de fond (Adriatique). AUCUNE étude trouvée ne chiffre l'effet
//   d'un creux, d'une pente ou d'une digue à l'échelle de quelques mètres : les forces ci-dessous sont des hypothèses [P].
// Pour ne pas faire semblant de les connaître, on tire 80 jeux de forces au hasard, « aucun effet » compris (rapport 1), et on fait la moyenne.
(function () {
  const L = {};
  // Rapport maximal de fréquentation entre un endroit très favorable et un endroit neutre, pour chaque critère [P]
  L.MAX = { fond: 4, creux: 3, pente: 3, ouvrage: 4 };
  L.PORTEE = 60;   // m, lancer
  L.RIVE = 150;    // m de rive autour du poste
  L.TERRE = 80;    // m, distance maximale entre le point et la terre du relevé
  L.TIRAGES = 80;
  const lim = x => x < 0 ? 0 : x > 1 ? 1 : x;
  const alea = g => () => { g |= 0; g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  // v : octets de fonds/p<id>.png (N x N) ; pas : taille d'un point en m ; rx, ry : position du poste en points ; lumiere : jour | aube | nuit ; froid : eau < 14 °C
  // src et v15 (facultatifs, passe du Ponant) : src = 1 pour un point du levé de 2024, 0 pour le laser de 2015 ; v15 = la même grille, toute en 2015.
  //   La marche entre les deux relevés (0,5 m en médiane) vient des 8 ans et demi, pas du fond : aucune pente n'est calculée à cheval sur la limite, et le creux d'un
  //   point de 2015 se mesure contre le fond moyen de 2015 (sinon il paraît creux à côté du sable de 2024). Fabriqué par outils/fonds/zones2024.py. Sans src, rien ne change.
  L.zone = ({ v, N, pas, rx, ry, lumiere, froid, src, v15 }) => {
    const n = N >> 1, p = pas * 2, m = n * n, Z = new Float32Array(m), T = new Uint8Array(m), O = new Uint8Array(m), J = src ? new Uint8Array(m) : null; // J : 1 = eau de 2015, 2 = eau de 2024, 3 = les deux
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      let s = 0, c = 0, t = 0, o = 0;
      for (const k of [2 * y * N + 2 * x, 2 * y * N + 2 * x + 1, (2 * y + 1) * N + 2 * x, (2 * y + 1) * N + 2 * x + 1]) { const a = v[k]; if (a === 254) { o++; t++; } else if (a === 255) t++; else if (a > 0) { s += (a - 1) * 0.05; c++; if (J) J[y * n + x] |= src[k] ? 2 : 1; } }
      const k = y * n + x; T[k] = t >= 2 ? 1 : 0; O[k] = o >= 2 ? 1 : 0; Z[k] = t < 2 && c ? s / c : NaN;
    }
    // Rive joignable : terre d'un seul tenant depuis le poste (les brise-lames détachés sont écartés), à 150 m au plus
    const X = Math.round(rx / 2), Y = Math.round(ry / 2); let dep = -1, best = 1e9;
    for (let k = 0; k < m; k++) if (T[k]) { const d = Math.hypot(k % n - X, (k / n | 0) - Y); if (d < best) { best = d; dep = k; } }
    if (dep < 0 || best * p > L.TERRE) return null;
    const R = new Uint8Array(m), pile = [dep]; R[dep] = 1;
    while (pile.length) { const k = pile.pop(), x = k % n, y = k / n | 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = x + i, b = y + j, q = b * n + a; if (a >= 0 && b >= 0 && a < n && b < n && T[q] && !R[q] && Math.hypot(a - X, b - Y) * p <= L.RIVE) { R[q] = 1; pile.push(q); } } }
    const dist = (M, max) => { // distance (m) au plus proche point de M, exacte jusqu'à max
      const D = new Float32Array(m).fill(1e9), r = Math.ceil(max / p);
      for (let k = 0; k < m; k++) if (M[k]) { const x = k % n, y = k / n | 0, bord = x && y && x < n - 1 && y < n - 1 && M[k - 1] && M[k + 1] && M[k - n] && M[k + n]; if (bord) continue;
        for (let j = Math.max(0, y - r); j <= Math.min(n - 1, y + r); j++) for (let i = Math.max(0, x - r); i <= Math.min(n - 1, x + r); i++) { const d = Math.hypot(i - x, j - y) * p; if (d < D[j * n + i]) D[j * n + i] = d; } }
      return D;
    };
    const dR = dist(R, L.PORTEE), dO = dist(O, 20);
    // Moyenne du fond dans un carré de 60 m (eau seulement), par sommes cumulées
    const sommes = Z => {
      const A = new Float64Array((n + 1) * (n + 1)), C = new Float64Array((n + 1) * (n + 1));
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const z = Z[y * n + x], e = z >= 0 ? 1 : 0, q = (y + 1) * (n + 1) + x + 1; A[q] = (e ? z : 0) + A[q - 1] + A[q - n - 1] - A[q - n - 2]; C[q] = e + C[q - 1] + C[q - n - 1] - C[q - n - 2]; }
      return [A, C];
    };
    const [A, C] = sommes(Z), [A15, C15] = J ? sommes(Z.map((z, k) => { const a = 2 * (k / n | 0) * N + 2 * (k % n); let s = 0, c = 0; for (const q of [a, a + 1, a + N, a + N + 1]) if (v15[q] > 0 && v15[q] < 254) { s += (v15[q] - 1) * 0.05; c++; } return z >= 0 && c ? s / c : NaN; })) : [];
    const w = Math.round(30 / p), cases = [], F = [];
    for (let k = 0; k < m; k++) {
      if (!(Z[k] >= 0.4) || dR[k] > L.PORTEE) continue;
      const x = k % n, y = k / n | 0, x0 = Math.max(0, x - w), x1 = Math.min(n, x + w + 1), y0 = Math.max(0, y - w), y1 = Math.min(n, y + w + 1), S = M => M[y1 * (n + 1) + x1] - M[y0 * (n + 1) + x1] - M[y1 * (n + 1) + x0] + M[y0 * (n + 1) + x0];
      const z = Z[k], g = d => { if (J && [k, k - 2 * d, k - d, k + d, k + 2 * d].some(q => J[q] === 3 || (J[q] && J[q] !== J[k]))) return 0; const a = Z[k - 2 * d], b = Z[k + 2 * d]; return a >= 0 && b >= 0 ? (b - a) / (4 * p) : 0; };
      const pente = x > 1 && x < n - 2 && y > 1 && y < n - 2 ? Math.hypot(g(1), g(n)) : 0, ouv = lim(1 - (dO[k] - 3) / 15);
      const moy = J && J[k] === 1 ? S(A15) / S(C15) : S(A) / S(C);
      const jour = lim((z - 1) / 3), nuit = 1 - lim((z - 2) / 4);
      cases.push(k); F.push([jour, nuit, lim((z - moy - 0.15) / 0.6), lim((pente - 0.02) / 0.08) * (1 - ouv), ouv]); // pente au pied d'un ouvrage : déjà comptée dans « ouvrage »
    }
    if (cases.length < 50) return null;
    const rnd = alea(20261230), P = new Float64Array(cases.length), partJour = lumiere === "jour" ? 1 : lumiere === "nuit" ? 0 : 0.5;
    for (let t = 0; t < L.TIRAGES; t++) {
      const b = q => rnd() * Math.log(q), bj = b(L.MAX.fond) * (froid ? 1 : 0.3), bn = (rnd() * 2 - 1) * Math.log(2), bc = b(L.MAX.creux), bp = b(L.MAX.pente), bo = b(L.MAX.ouvrage);
      let s = 0; const e = F.map(f => { const q = Math.exp(partJour * bj * f[0] + (1 - partJour) * bn * f[1] + bc * f[2] + bp * f[3] + bo * f[4]); s += q; return q; });
      for (let i = 0; i < e.length; i++) P[i] += e[i] / s / L.TIRAGES;
    }
    // Plus petites surfaces qui réunissent 25, 50 et 75 % des chances
    const ordre = [...P.keys()].sort((a, b) => P[b] - P[a]), niveau = new Uint8Array(m), part = {}; let cum = 0;
    ordre.forEach((i, r) => { niveau[cases[i]] = cum < 0.25 ? 3 : cum < 0.5 ? 2 : cum < 0.75 ? 1 : 0; if (cum < 0.25) part[25] = (r + 1) / ordre.length; if (cum < 0.5) part[50] = (r + 1) / ordre.length; cum += P[i]; });
    return { n, p, niveau, cases, P, part, max: P[ordre[0]] * ordre.length };
  };
  if (typeof window !== "undefined") window.LOUP = L;
  if (typeof module !== "undefined") module.exports = L;
})();
