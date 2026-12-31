// Vue « Fonds » : bande continue le long de la côte (30 déc. 2026, demande de Nico : les fonds s'arrêtaient net autour des postes).
// Carreaux fonds/b1/ (outils/fonds/bande.py, relevés laser du Shom) coloriés et ombrés ici, dans le téléphone, avec la même échelle partout.
(function () {
  const N = 258, TEINTES = [[242,226,176],[191,224,184],[127,203,189],[69,171,196],[43,134,189],[37,99,166],[35,74,140],[30,52,111],[22,31,77]];
  const RAMPE = new Float32Array(253 * 3); // couleur de chaque profondeur, par pas de 5 cm
  for (let c = 1; c < 253; c++) { const k = Math.min(7.999, (c - 1) * 0.05), a = Math.floor(k), t = k - a; for (let q = 0; q < 3; q++) RAMPE[3 * c + q] = TEINTES[a][q] + (TEINTES[a + 1][q] - TEINTES[a][q]) * t; }
  const ANS = { a: "2013", b: "oct. 2014", c: "sept. 2015" }, LISTE = {}, MEM = new Map();
  Object.entries(window.BANDE || {}).forEach(([z, t]) => { const m = LISTE[z] = new Map(); t.split(" ").forEach(c => { const [x, ys] = c.split(":"); ys.split(",").forEach(y => m.set(`${x}_${y.slice(0, -1)}`, ANS[y.slice(-1)])); }); });
  // Carreaux complétés par d'autres relevés du Shom (js/bande2.js, dossier b2) : ils remplacent ceux de b1 ; l'origine de chaque point est dans leur couche verte
  const B2 = new Set(); Object.entries(window.BANDE2 || {}).forEach(([z, t]) => { const m = LISTE[z] || (LISTE[z] = new Map()); t.split(" ").forEach(c => { const [x, ys] = c.split(":"); ys.split(",").forEach(y => { const n = `${x}_${y.slice(0, -1)}`; m.set(n, ANS[y.slice(-1).toLowerCase()] || ""); B2.add(`${z}/${n}`); }); }); });
  const B3 = new Set(); Object.entries(window.BANDE3 || {}).forEach(([z, t]) => t.split(" ").forEach(c => { const [x, ys] = c.split(":"); ys.split(",").forEach(y => B3.add(`${z}/${x}_${y.slice(0, -1)}`)); })); // passe du Ponant, mars 2024 (js/bande3.js) : le levé récent remplace le laser
  const SOURCES = { 6: "sondeur multifaisceau du port de La Grande Motte (CASAGEC), 21 mars 2024, lu sur la carte publiée, ± 10 cm (plus dans les blocs)", 4: "sondeur multifaisceau du Shom, 2010, calé sur le laser", 5: "sondeur du Shom, 1981-1983, un point tous les 90 m, lissé entre eux, ± 30 cm à 1 m" };
  // Carreau le plus fin qui couvre z/x/y : lui-même, sinon son parent (z16 près du bord seulement, z15 partout)
  function source(z, x, y) { for (let k = 0; k <= z - 10; k++) { const m = LISTE[z - k]; if (m && m.has(`${x >> k}_${y >> k}`)) return { z: z - k, x: x >> k, y: y >> k, k, vol: m.get(`${x >> k}_${y >> k}`) }; } return null; }
  function lire(s) {
    const cle = `${s.z}/${s.x}_${s.y}`; let p = MEM.get(cle); if (p) return p;
    p = new Promise((oui, non) => {
      const img = new Image();
      img.onload = () => { const cv = document.createElement("canvas"); cv.width = cv.height = N; const cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(img, 0, 0); const d = cx.getImageData(0, 0, N, N).data, v = new Uint8Array(N * N); for (let i = 0; i < v.length; i++) v[i] = d[4 * i]; if (B2.has(cle) || B3.has(cle)) { p.o = new Uint8Array(N * N); for (let i = 0; i < v.length; i++) p.o[i] = d[4 * i + 1]; } p.v = v; oui(v); };
      img.onerror = () => { MEM.delete(cle); non(new Error("carreau absent")); };
      img.src = `fonds/${B3.has(cle) ? "b3" : B2.has(cle) ? "b2" : "b1"}/${cle}.webp`;
    });
    MEM.set(cle, p); if (MEM.size > 160) MEM.delete(MEM.keys().next().value); return p;
  }
  // Codes de profondeur (décimaux) de la zone demandée, 258 x 258 ; 0 = pas de mesure ou terre
  function extraire(v, s, x, y) {
    const o = new Float32Array(N * N), val = c => c > 0 && c < 253;
    if (!s.k) { for (let i = 0; i < o.length; i++) o[i] = val(v[i]) ? v[i] : 0; return o; }
    const f = 1 / (1 << s.k), ox = (x - (s.x << s.k)) * 256 * f, oy = (y - (s.y << s.k)) * 256 * f;
    for (let j = 0; j < N; j++) {
      const b = oy + (j - 0.5) * f + 0.5, y0 = Math.max(0, Math.min(N - 2, Math.floor(b))), ty = b - y0;
      for (let i = 0; i < N; i++) {
        const a = ox + (i - 0.5) * f + 0.5, x0 = Math.max(0, Math.min(N - 2, Math.floor(a))), tx = a - x0, q = y0 * N + x0, A = v[q], B = v[q + 1], C = v[q + N], D = v[q + N + 1];
        if (val(A) && val(B) && val(C) && val(D)) o[j * N + i] = (A * (1 - tx) + B * tx) * (1 - ty) + (C * (1 - tx) + D * tx) * ty;
        else { const n = v[q + (tx > 0.5 ? 1 : 0) + (ty > 0.5 ? N : 0)]; o[j * N + i] = val(n) ? n : 0; }
      }
    }
    return o;
  }
  // Ombrage : lumière du nord-ouest, pentes exagérées (un peu plus de loin) ; traits tous les mètres à partir du zoom 14
  function peindre(cx, o, z, lat) {
    const im = cx.createImageData(256, 256), d = im.data, pas = 156543.03 * Math.cos(lat * Math.PI / 180) / Math.pow(2, z), g = 1.1 * 0.05 * 3 / (2 * pas) * (z >= 15 ? 1 : z === 14 ? 1.5 : 2.5), traits = z >= 14, m = c => Math.floor((c - 1) * 0.05 + 1e-6);
    for (let j = 1; j <= 256; j++) for (let i = 1; i <= 256; i++) {
      const k = j * N + i, c = o[k]; if (!c) continue;
      const l = o[k - 1], r = o[k + 1], h = o[k - N], b = o[k + N];
      let f = 1 - g * ((l && r ? r - l : 0) + (h && b ? b - h : 0)); f = f < 0.55 ? 0.55 : f > 1.3 ? 1.3 : f;
      if (traits) { const e = m(c); if ((r && m(r) !== e) || (b && m(b) !== e)) f *= 0.62; }
      const p = 4 * ((j - 1) * 256 + i - 1), q = 3 * Math.min(252, Math.round(c));
      d[p] = Math.min(255, RAMPE[q] * f); d[p + 1] = Math.min(255, RAMPE[q + 1] * f); d[p + 2] = Math.min(255, RAMPE[q + 2] * f); d[p + 3] = 255;
    }
    cx.putImageData(im, 0, 0);
  }
  // Profondeurs écrites sur les traits de 1 m : même densité partout, jamais deux chiffres à moins de 70 points d'écran (marge au bord du carreau comprise)
  function chiffres(o, evite) {
    const t = [], r = [], m = c => Math.floor((c - 1) * 0.05 + 1e-6);
    for (let j = 37; j < 221; j += 3) for (let i = 37; i < 221; i++) { const k = j * N + i, c = o[k], b = o[k + 1], e = o[k + N]; if (!c) continue; const a = m(c), q = b && m(b) !== a ? m(b) : e && m(e) !== a ? m(e) : a; if (q !== a) t.push([(i * 7919 + j * 104729) % 9973, i, j, Math.max(a, q)]); }
    t.sort((a, b) => a[0] - b[0]);
    for (const [, i, j, e] of t) { if (r.length === 4) break; if (e <= 12 && r.every(q => Math.hypot(q[0] - i, q[1] - j) >= 70) && evite.every(q => Math.abs(q[0] - i) >= 48 || Math.abs(q[1] - j) >= 22)) r.push([i, j, e]); }
    return r;
  }
  // ---- Chenaux, ports, fleuves et étangs (31 déc. 2026) : contours de l'IGN, fonds/e1 + js/eaux.js. Aucune profondeur dedans : ils disent où il y a de l'eau.
  const EAU = {}, MEMEAU = new Map(), NOMS = (window.EAUX || { noms: [] }).noms;
  Object.entries((window.EAUX || {}).carreaux || {}).forEach(([z, t]) => { const m = EAU[z] = new Set(); t.split(" ").forEach(c => { const [x, ys] = c.split(":"); ys.split(",").forEach(y => m.add(`${x}_${y}`)); }); });
  function sourceEau(z, x, y) { if (z < 13) return null; const k = Math.max(0, z - 15), a = x >> k, b = y >> k; return EAU[z - k] && EAU[z - k].has(`${a}_${b}`) ? { z: z - k, x: a, y: b, k } : null; }
  function lireEau(s) {
    const cle = `${s.z}/${s.x}_${s.y}`; let p = MEMEAU.get(cle); if (p) return p;
    p = new Promise((oui, non) => {
      const img = new Image();
      img.onload = () => { const cv = document.createElement("canvas"); cv.width = cv.height = 256; const cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(img, 0, 0); const d = cx.getImageData(0, 0, 256, 256).data, v = new Uint8Array(65536); for (let i = 0; i < v.length; i++) v[i] = d[4 * i]; oui(v); };
      img.onerror = () => { MEMEAU.delete(cle); non(new Error("carreau absent")); };
      img.src = `fonds/e1/${cle}.webp`;
    });
    MEMEAU.set(cle, p); if (MEMEAU.size > 120) MEMEAU.delete(MEMEAU.keys().next().value); return p;
  }
  // Numéro du plan d'eau pour le point i, j (0 à 255) du carreau z/x/y dont la source est s
  const numero = (v, s, x, y, i, j) => { const n = 1 << s.k; return v[Math.floor(((y & (n - 1)) * 256 + j + 0.5) / n) * 256 + Math.floor(((x & (n - 1)) * 256 + i + 0.5) / n)]; };
  // Rayures sur l'eau nommée sans aucun relevé : « il y a de l'eau, le fond n'est pas connu ». o = profondeurs du carreau (null s'il n'y en a pas).
  function rayer(cx, v, s, x, y, o) {
    const im = cx.getImageData(0, 0, 256, 256), d = im.data; let n = 0;
    for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
      if ((o && o[(j + 1) * N + i + 1]) || numero(v, s, x, y, i, j) < 2) continue; n++;
      const t = (i + j) & 15, p = 4 * (j * 256 + i); if (t < 3) { d[p] = 255; d[p + 1] = 255; d[p + 2] = 255; d[p + 3] = 150; } else { d[p] = 70; d[p + 1] = 84; d[p + 2] = 104; d[p + 3] = 105; }
    }
    if (n) cx.putImageData(im, 0, 0); return n;
  }
  // ---- Distance du bord (31 déc. 2026, demande de Nico). Bord = premier point de terre, digue ou quai autour du point touché :
  // laser du Shom là où il a volé (1,7 m par point à moins de 400 m de la terre), contour de l'IGN pour les chenaux et étangs qu'il n'a pas vus.
  // Un morceau de terre isolé dans l'eau (brise-lames, îlot) est donné à part : on ne peut pas y pêcher à pied sec. Moins de 35 m² : ignoré (bouée, bateau, bruit).
  // État d'un point : 0 = inconnu, 1 = eau, 2 = terre.
  async function carteBord(lat, lon, z, rayon) {
    const s = Math.sin(lat * Math.PI / 180), T = 256 * Math.pow(2, z), px = (lon + 180) / 360 * T, py = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * T, pas = 156543.03 * Math.cos(lat * Math.PI / 180) / Math.pow(2, z);
    const r = Math.ceil(rayon / pas), n = 2 * r + 1, X0 = Math.floor(px) - r, Y0 = Math.floor(py) - r, E = new Uint8Array(n * n), Q = new Uint8Array(n * n), att = [];
    for (let ty = Y0 >> 8; ty <= (Y0 + n - 1) >> 8; ty++) for (let tx = X0 >> 8; tx <= (X0 + n - 1) >> 8; tx++) {
      const a = source(z, tx, ty), b = a && a.z >= 15 ? a : null, e = sourceEau(z, tx, ty);
      att.push(Promise.all([b ? lire(b) : null, e ? lireEau(e) : null]).then(([v, w]) => {
        const i0 = Math.max(0, X0 - tx * 256), i1 = Math.min(255, X0 + n - 1 - tx * 256), j0 = Math.max(0, Y0 - ty * 256), j1 = Math.min(255, Y0 + n - 1 - ty * 256), m = b ? 1 << b.k : 1;
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const q = w ? numero(w, e, tx, ty, i, j) : 0, k = (ty * 256 + j - Y0) * n + tx * 256 + i - X0; Q[k] = q; if (q) { E[k] = 1; continue; }
          if (!v) { E[k] = w ? 2 : 0; continue; }
          const c = v[(1 + Math.floor(((ty & (m - 1)) * 256 + j + 0.5) / m)) * N + 1 + Math.floor(((tx & (m - 1)) * 256 + i + 0.5) / m)]; E[k] = c >= 253 ? 2 : c ? 1 : 0;
        }
      }));
    }
    await Promise.all(att); return { E, Q, n, r, pas, X0, Y0, T };
  }
  async function bord(lat, lon) {
    for (const [z, rayon] of [[16, 300], [15, 1200]]) {
      const c = await carteBord(lat, lon, z, rayon), { E, n, r, pas } = c, ici = r * n + r; if (E[ici] === 2) return { terre: true };
      const pt = []; for (let k = 0; k < E.length; k++) if (E[k] === 2) { const d = Math.hypot(k % n - r, Math.floor(k / n) - r) * pas; if (d <= rayon) pt.push([d, k]); }
      pt.sort((a, b) => a[0] - b[0]); const vu = new Uint8Array(E.length); let ilot = null;
      for (const [d, k] of pt) {
        if (vu[k]) continue; vu[k] = 1; const pile = [k]; let aire = 0, touche = false; // étendue de ce morceau de terre
        while (pile.length) { const q = pile.pop(), x = q % n, y = (q - x) / n; aire++; if (!x || !y || x === n - 1 || y === n - 1) { touche = true; continue; } for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const t = q + b * n + a; if (E[t] === 2 && !vu[t]) { vu[t] = 1; pile.push(t); } } }
        aire *= pas * pas; if (aire < 35 && !touche) continue;
        const x = c.X0 + k % n + 0.5, y = c.Y0 + Math.floor(k / n) + 0.5, u = Math.PI * (1 - 2 * y / c.T), p = { d, lat: Math.atan(Math.sinh(u)) * 180 / Math.PI, lon: x / c.T * 360 - 180 };
        if (!touche && aire < 20000) { ilot = ilot || p; continue; } // isolé et moins de 2 ha
        return { rive: p, ilot };
      }
      if (z === 15) return { rive: null, ilot, loin: rayon };
    }
  }
  // Plan d'eau nommé au point touché : { nom } ou null
  async function eau(lat, lon) {
    const s = Math.sin(lat * Math.PI / 180), px = (lon + 180) / 360 * 32768, py = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 32768, e = sourceEau(15, Math.floor(px), Math.floor(py)); if (!e) return null;
    const q = (await lireEau(e))[Math.floor((py % 1) * 256) * 256 + Math.floor((px % 1) * 256)]; return q ? { nom: q > 1 ? NOMS[q - 2][0] : "" } : null;
  }
  window.RELIEF = { source, lire, extraire, peindre, chiffres, sourceEau, lireEau, rayer, bord, eau, noms: NOMS,
    // Le laser a-t-il vu de la terre ici ? (carreaux déjà en mémoire)
    aSec(lat, lon) { const f = this.octet(lat, lon); return f != null && f >= 253; },
    octet(lat, lon) {
      const s = Math.sin(lat * Math.PI / 180), px = (lon + 180) / 360 * 65536, py = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 65536;
      for (let k = 0; k <= 5; k++) { const x = px / (1 << k), y = py / (1 << k), n = `${Math.floor(x)}_${Math.floor(y)}`, p = LISTE[16 - k] && LISTE[16 - k].has(n) && MEM.get(`${16 - k}/${n}`); if (p && p.v) return p.v[(1 + Math.floor((y % 1) * 256)) * N + 1 + Math.floor((x % 1) * 256)]; }
      return null;
    },
    // Fond mesuré en un point (latitude, longitude), dans les carreaux déjà en mémoire : { z, vol } ou null
    fond(lat, lon) {
      const s = Math.sin(lat * Math.PI / 180), px = (lon + 180) / 360 * 65536, py = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 65536;
      for (let k = 0; k <= 5; k++) { const x = px / (1 << k), y = py / (1 << k), m = LISTE[16 - k], n = `${Math.floor(x)}_${Math.floor(y)}`, p = m && m.has(n) && MEM.get(`${16 - k}/${n}`); if (!p || !p.v) continue; const i = (1 + Math.floor((y % 1) * 256)) * N + 1 + Math.floor((x % 1) * 256), c = p.v[i]; return c > 0 && c < 253 ? { z: (c - 1) * 0.05, plus: c >= 251, vol: m.get(n), source: SOURCES[p.o && p.o[i]] || `relevé laser du Shom, ${m.get(n)}, ± 30 à 50 cm` } : null; }
      return null;
    } };
})();
