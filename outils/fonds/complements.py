# Compléments de la bande de fonds là où le laser n'a rien mesuré (30 déc. 2026, demande de Nico). Entrée : sondes du Shom (Licence Ouverte 2.0), telecharger_leves.py → /tmp/w/lv.
# Sortie : fonds/b2/<z>/<x>_<y>.webp (carreaux de fonds/b1 complétés, ou nouveaux) + js/bande2.js. Un point du laser n'est JAMAIS changé : on ne remplit que les zéros.
# Rouge = même code que b1 (0 vide, 1 à 251 = profondeur, 255 terre). Vert = origine : 0 laser, 4 = sondeur multifaisceau 2010 (S201103500), 5 = sondeur 1981-1983 (S198400900).
# Zéros : les sondes partent du zéro des cartes marines, le laser du zéro IGN69. 2010 : + 0,39 m, calé sur 4 831 points communs devant le Grau (écart 5-95 % : ± 5 cm ; cote officielle 0,285).
#   Thau : + 0,31 m (RAM du Shom, Sète : -0,307 ; aucun point commun pour vérifier dans l'étang).
# 2010 : 1 point pour ≈ 2 m. Thau : sondes tous les ≈ 90 m, surface tendue entre elles (triangles de côté < 260 m), rien au-delà.
import numpy as np, os, glob, shutil, re, sys
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import Delaunay
from scipy.interpolate import LinearNDInterpolator
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."); W = sys.argv[1] if len(sys.argv) > 1 else "/tmp/w/lv"; O = f"{R}/fonds/b2"
shutil.rmtree(O, ignore_errors=True)
L = lambda k: np.loadtxt(f"{W}/{k}/{k}/{k}.xyz", delimiter=",", skiprows=3, usecols=(0, 1, 2), ndmin=2)
def XY(lon, lat, z): n = 256 * 2**z; return (lon + 180) / 360 * n, (.5 - np.arctanh(np.sin(np.radians(lat))) / (2 * np.pi)) * n
class Raster: # mosaïque alignée sur les carreaux : a[y - y0, x - x0], NaN = vide
    def __init__(s, a, x0, y0, z): s.a, s.x0, s.y0, s.z = a, x0, y0, z
    def moitie(s):
        q = np.stack([s.a[i::2, j::2] for i in (0, 1) for j in (0, 1)]); n = np.isfinite(q).sum(0)
        return Raster(np.where(n >= 2, np.nansum(q, 0) / np.maximum(n, 1), np.nan), s.x0 // 2, s.y0 // 2, s.z - 1)
    def carreau(s, x, y): # 258 x 258, bord compris
        o = np.full((258, 258), np.nan); i0, j0 = x * 256 - 1 - s.x0, y * 256 - 1 - s.y0; h, w = s.a.shape
        a, b, c, d = max(0, i0), max(0, j0), min(w, i0 + 258), min(h, j0 + 258)
        if a < c and b < d: o[b - j0:d - j0, a - i0:c - i0] = s.a[b:d, a:c]
        return o
    def fin(s, z, x, y): # agrandi (bilinéaire), pour compléter un carreau plus fin
        f = 2 ** (z - s.z); g = (np.arange(-1, 257) + .5) / f - .5; X, Y = np.meshgrid(x * 256 / f + g - s.x0, y * 256 / f + g - s.y0)
        return map_coordinates(np.where(np.isfinite(s.a), s.a, -999), [Y, X], order=1, cval=-999) if (X.max() > 0 and Y.max() > 0 and X.min() < s.a.shape[1] and Y.min() < s.a.shape[0]) else np.full((258, 258), -999.)
def cadre(lon, lat, z): # multiple de 64 carreaux du zoom 16, pour que les moitiés tombent juste
    X, Y = XY(lon, lat, z); p = 256 * 2 ** (z - 10); return int(X.min() // p * p), int(Y.min() // p * p), int((X.max() // p + 1) * p), int((Y.max() // p + 1) * p), X, Y
# --- 2010, multifaisceau
a = L("S201103500"); a = a[(a[:, 1] > 43.5185) | (a[:, 0] < 4.095)] # devant Port-Camargue, la flèche de l'Espiguette a avancé entre 2010 et 2015 (jusqu'à 5 m d'écart) : 2010 écarté là
x0, y0, x1, y1, X, Y = cadre(a[:, 0], a[:, 1], 15); w, h = x1 - x0, y1 - y0
X16, Y16 = XY(a[:, 0], a[:, 1], 16); X0, Y0 = int(X16.min()) // 256 * 256 - 256, int(Y16.min()) // 256 * 256 - 256; W16, H16 = (int(X16.max()) // 256 + 2) * 256 - X0, (int(Y16.max()) // 256 + 2) * 256 - Y0
k = (Y16 - Y0).astype(int) * W16 + (X16 - X0).astype(int); n = np.bincount(k, minlength=W16 * H16).reshape(H16, W16).astype("f4"); s = np.bincount(k, a[:, 2] + .39, W16 * H16).reshape(H16, W16).astype("f4")
gn, gs = gaussian_filter(n, 1.2), gaussian_filter(s, 1.2); m = np.where(gaussian_filter((n > 0).astype("f4"), 1.2) > .12, gs / np.maximum(gn, 1e-6), np.nan) # trous de 2-3 points bouchés, pas plus
M = {16: Raster(m, X0, Y0, 16)}
def pair(r): # cadre pair avant de réduire
    dx, dy = r.x0 % 512, r.y0 % 512; b = np.pad(r.a, ((dy, 0), (dx, 0)), constant_values=np.nan); b = np.pad(b, ((0, -b.shape[0] % 512), (0, -b.shape[1] % 512)), constant_values=np.nan); return Raster(b, r.x0 - dx, r.y0 - dy, r.z)
for z in range(15, 9, -1): M[z] = pair(M[z + 1]).moitie()
# --- Thau, 1981-1983
from matplotlib.path import Path
P = Path([(3.505, 43.325), (3.545, 43.325), (3.60, 43.372), (3.655, 43.395), (3.683, 43.405), (3.705, 43.410), (3.708, 43.447), (3.68, 43.468), (3.655, 43.462), (3.505, 43.375)])
t = L("S198400900"); t = t[P.contains_points(t[:, :2])]; TX, TY = XY(t[:, 0], t[:, 1], 14); px0, py0 = int(TX.min()) // 256 * 256, int(TY.min()) // 256 * 256; pw, ph = (int(TX.max()) // 256 + 1) * 256 - px0, (int(TY.max()) // 256 + 1) * 256 - py0
D = Delaunay(np.c_[TX, TY]); C = np.c_[TX, TY][D.simplices]; mpp = 156543.03 * np.cos(np.radians(43.4)) / 2**14
cote = np.max([np.hypot(*(C[:, i] - C[:, j]).T) for i, j in ((0, 1), (1, 2), (2, 0))], 0) * mpp; gx, gy = np.meshgrid(np.arange(pw) + px0 + .5, np.arange(ph) + py0 + .5)
q = np.c_[gx.ravel(), gy.ravel()]; f = D.find_simplex(q); v = LinearNDInterpolator(D, t[:, 2] + .31)(q); v[(f < 0) | (cote[f] > 260)] = np.nan
T = {14: Raster(v.reshape(ph, pw), px0, py0, 14)}
for z in range(13, 9, -1): T[z] = pair(T[z + 1]).moitie()
print("Thau :", len(t), "sondes, côté médian des triangles", round(float(np.median(cote))), "m,", round(np.isfinite(v).sum() * mpp**2 / 1e6, 1), "km²")
# --- fusion
src = open(f"{R}/js/bande.js").read(); AN = {z: {(x, y[:-1]): y[-1] for x, ys in (c.split(":") for c in l.split()) for y in ys.split(",")} for z, l in re.findall(r'(\d+): "([^"]+)"', src)}
J = {}; nb = [0, 0]
def ecrire(z, x, y, couches):
    p = f"{R}/fonds/b1/{z}/{x}_{y}.webp"; an = AN.get(str(z), {}).get((str(x), str(y))); g = np.asarray(Image.open(p).convert("RGB"))[..., 0].copy() if an else np.zeros((258, 258), "u1"); s = np.zeros_like(g)
    for c, code in couches:
        ok = (g == 0) & np.isfinite(c) & (c > -5); g[ok] = np.clip(np.round(c[ok] * 20) + 1, 1, 251); s[ok] = code
    u = s[1:-1, 1:-1] > 0
    if u.sum() < 12: return
    os.makedirs(f"{O}/{z}", exist_ok=True); Image.fromarray(np.dstack([g, s, g])).save(f"{O}/{z}/{x}_{y}.webp", lossless=True, quality=100, method=6)
    J.setdefault(z, {}).setdefault(x, []).append(f"{y}{(an or 'd').upper()}"); nb[bool(an)] += 1
for z in range(16, 9, -1):
    K = set((int(x), int(y)) for x, y in AN[str(z)])
    def touche(r): return {(x, y) for x in range(r.x0 // 256, (r.x0 + r.a.shape[1]) // 256) for y in range(r.y0 // 256, (r.y0 + r.a.shape[0]) // 256)}
    f = 2 ** max(0, z - 14); th = {(x * f + i, y * f + j) for x, y in touche(T[min(z, 14)]) for i in range(f) for j in range(f)}
    A = (touche(M[z]) & K if z == 16 else touche(M[z])) | (th & K if z > 14 else th)
    for x, y in sorted(A): ecrire(z, x, y, [(M[z].carreau(x, y), 4), (T[z].carreau(x, y) if z <= 14 else T[14].fin(z, x, y), 5)])
open(f"{R}/js/bande2.js", "w").write("// Carreaux complétés là où le laser n'a rien vu : fonds/b2/<z>/<x>_<y>.webp, à la place de ceux de fonds/b1. FICHIER FABRIQUÉ par outils/fonds/complements.py : ne pas modifier à la main.\n// Lettre = année du laser du carreau (A = 2013, B = oct. 2014, C = sept. 2015, D = aucun). Origine de chaque point : couche verte (4 = sondeur 2010, 5 = sondeur 1981-1983). Source : Shom, levés S201103500 et S198400900 (Licence Ouverte). [M]\nwindow.BANDE2 = {\n" + ",\n".join(f'  {z}: "' + " ".join(f"{x}:{','.join(l)}" for x, l in sorted(J[z].items())) + '"' for z in sorted(J)) + "\n};\n")
print("carreaux nouveaux", nb[0], "complétés", nb[1], {z: sum(map(len, J[z].values())) for z in J}, round(sum(os.path.getsize(p) for p in glob.glob(O + "/*/*")) / 1e6, 2), "Mo")
