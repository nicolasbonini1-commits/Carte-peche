# Zones loup autour de la passe du Ponant avec le levé du 21 mars 2024 (fonds/b3) à la place du laser de sept. 2015 là où il existe (1er janv. 2027).
# Usage : node (export de js/spots.js → /tmp/w/spots.json), telecharger.py L3D_MAR_LR_2011_PACK_DL 450 (MOTIF='MNS|MNT'), puis python3 outils/fonds/zones2024.py
#   À relancer après generer.py + verifier_zones.js, qui remettent les zones sur 2015.
# Entrées : fonds/p<point>.png (2015, jamais modifiés : ils servent de comparaison), fonds/b3/16, relief de 2011 (/tmp/w/mnt).
# Sortie : fonds/p<point>v2024.png SEULEMENT si le levé 2024 touche la zone à portée de lancer ; rouge = profondeur, même code que p*.png ;
#   vert = rouge, sauf aux points de 2024 où vert = 0 ; bleu = profondeur de 2015. js/loup.js s'en sert pour ne pas prendre la marche entre les deux relevés pour une cassure ou un creux.
# Terre et ouvrages : ceux de 2015, inchangés. Suite automatique : verifier_zones2024.js (stabilité contre 2015 et 2011, ligne du point dans js/zones.js).
import sys, os, json, math, subprocess, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from grille import *
from PIL import Image
from scipy.ndimage import gaussian_filter, binary_dilation
ICI = os.path.dirname(os.path.abspath(__file__)); R = os.path.abspath(ICI + "/../.."); G = "/tmp/w/g24"; POINTS = ["8", "8_1", "8_2", "18"]; D = "L3D_MAR_LR_2011_PACK_DL"
assert IDX[D], "relief de 2011 absent : lancer telecharger.py"
Z = json.loads(subprocess.check_output(["node", "-e", f"global.window={{}};require('{R}/js/zones.js');console.log(JSON.stringify(window.ZONES))"]))
M = Transformer.from_crs(4326, 3857, always_xy=True); MI = Transformer.from_crs(3857, 2154, always_xy=True); TOUR = 2 * math.pi * 6378137; N16 = 65536 * 256
mos = np.vstack([np.asarray(Image.open(f"{R}/fonds/b3/16/33514_{y}.webp").convert("RGB"))[1:-1, 1:-1] for y in (23941, 23942)]); r = mos[..., 0]; de24 = (mos[..., 1] == 6) & (r > 0) & (r < 252); z24 = np.where(de24, (r - 1.) * .05, 0)
def lire24(gx, gy): # points Web Mercator → profondeur 2024 : moyenne pondérée des 4 carreaux voisins mesurés en 2024 ; rien si le carreau sous le point ne l'est pas
    px = (gx / TOUR + .5) * N16 - 33514 * 256; py = (.5 - gy / TOUR) * N16 - 23941 * 256; H, W = de24.shape; s = np.zeros(gx.shape); w = np.zeros(gx.shape)
    pris = lambda i, j: (i >= 0) & (j >= 0) & (i < H) & (j < W) & de24[i.clip(0, H - 1), j.clip(0, W - 1)]
    a, b = np.floor(px - .5).astype(int), np.floor(py - .5).astype(int); fx, fy = px - .5 - a, py - .5 - b
    for di, dj, k in ((0, 0, (1 - fx) * (1 - fy)), (0, 1, fx * (1 - fy)), (1, 0, (1 - fx) * fy), (1, 1, fx * fy)): i, j = b + di, a + dj; m = pris(i, j) * k; s += m * z24[i.clip(0, H - 1), j.clip(0, W - 1)]; w += m
    return np.where(pris(np.floor(py).astype(int), np.floor(px).astype(int)), s / np.maximum(w, 1e-9), np.nan)
os.makedirs(G, exist_ok=True); [os.remove(f"{G}/{f}") for f in os.listdir(G)]; print("points de 2024 au zoom 16 :", int(de24.sum()))
for c in POINTS:
    f = Z[c]; x0, y0 = M.transform(f["g"][1], f["g"][0]); x1, y1 = M.transform(f["g"][3], f["g"][2]); v0 = np.array(Image.open(f"{R}/fonds/p{c}.png")); assert v0.ndim == 2; n = len(v0); p = (x1 - x0) / n
    gx, gy = np.meshgrid(x0 + (np.arange(n) + .5) * p, y1 - (np.arange(n) + .5) * p); q = lire24(gx, gy); eau = (v0 > 0) & (v0 < 254); src = np.isfinite(q) & (v0 < 254); z15 = (v0 - 1.) * .05
    v = v0.copy(); v[src] = np.clip(np.round(q[src] * 20) + 1, 1, 251)
    # 2011 sur la même grille, comme exporter_reliefs.py
    lx, ly = MI.transform(gx, gy); z = val(D, lx, ly); ok = np.isfinite(z); w = gaussian_filter(ok.astype(float), 1.5); z2 = gaussian_filter(np.where(ok, z, 0), 1.5) / np.maximum(w, 1e-6)
    a = np.zeros((n, n), "uint8"); a[ok] = np.clip(np.round(-z2[ok] / .05) + 1, 1, 253); a[ok & (z2 > 0)] = 255; a[v0 >= 254] = v0[v0 >= 254]; a[(a == 255) & eau] = 0
    for nom, t in (("2015", v0), ("2024", v), ("src", src.astype("uint8")), ("2011", a)): t.tofile(f"{G}/{c}_{nom}.bin")
    rx, ry = M.transform(f["pt"][1], f["pt"][0]); json.dump(dict(N=n, pas=1.5, rx=(rx - x0) / p, ry=(y1 - ry) / p), open(f"{G}/{c}.json", "w"))
    print(f"{c} : {int(src.sum())} points de la grille pris en 2024 ({int((np.isfinite(q) & (v0 >= 254)).sum())} sur la terre de 2015 laissés), dont {int((src & (v0 == 0)).sum())} jamais mesurés en 2015", end="")
    if (src & eau).any():
        d = (q - z15)[src & eau]; b = (q - z15)[src & eau & binary_dilation(eau & ~src)]; print(f" ; 2024 - 2015 : médiane {np.median(d):+.2f} m (quartiles {np.percentile(d, 25):+.2f} / {np.percentile(d, 75):+.2f})\n    le long de la limite, {len(b)} points : marche médiane {np.median(abs(b)):.2f} m, 90 % sous {np.percentile(abs(b), 90):.2f}, max {abs(b).max():.2f}, {100 * (abs(b) > .3).mean():.0f} % au-dessus de 0,30 m", end="")
    print()
    vert = v.copy(); vert[src] = 0; Image.fromarray(np.dstack([v, vert, v0])).save(f"{G}/{c}.png", optimize=True)
subprocess.check_call(["node", f"{ICI}/verifier_zones2024.js"])
