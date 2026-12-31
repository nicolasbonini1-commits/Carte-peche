# Passe des Abîmes (étang du Ponant), levé multifaisceau du 21 mars 2024 (CASAGEC pour le port de La Grande Motte), lu dans le PDF public du port (31 déc. 2026).
# Entrée : le PDF (planches 1 et 3), https://www.portdelagrandemotte.fr/wp-content/uploads/2024/04/Bathymetrie-passe-des-abymes-1.pdf → python3 outils/fonds/ponant2024.py fichier.pdf
# Sortie : fonds/b3/<z>/<x>_<y>.webp + js/bande3.js (carreaux de b1 ou b2 où le levé 2024 REMPLACE le laser de 2015 : la passe s'est comblée depuis) ; couche verte = 6 pour ces points.
# 1. Le calque des couleurs est séparé de la photo dans le PDF. Couleur → altitude par la teinte (l'ombrage ne change que la luminosité), légende du PDF.
# 2. La légende est décalée d'une demi-classe : recalée sur les courbes de niveau du PDF (-1 à -6 m). Contrôle sur les sondes imprimées, qui ne servent pas au calage.
# 3. Position : repères Lambert 93 du cadre (échelle retrouvée = celle de la règle graphique, 2,8344 pt/m). Altitudes IGN69, comme le laser : aucun décalage.
import sys, os, re, shutil, json, numpy as np, pymupdf
from PIL import Image
from pyproj import Transformer
from scipy.ndimage import distance_transform_edt, binary_closing
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."); d = pymupdf.open(sys.argv[1]); K = 1147.92 / 4783; N = 65536 * 256; X0, Y0 = 20.12, 14.64
LEG = [(255,0,0),(255,63,0),(255,126,0),(255,191,0),(255,255,0),(212,233,0),(170,212,0),(128,191,0),(84,170,0),(42,149,0),(0,128,0),(0,153,51),(0,177,102),(0,204,153),(0,228,204),(0,255,255),(0,219,255),(0,182,255),(0,145,255),(0,110,255),(0,73,255),(0,36,255),(0,0,255)]
zz = np.arange(3.5, -7.501, -.01); cc = np.stack([np.interp(-zz, np.arange(23) * .5 - 3.5, np.array(LEG, float)[:, i]) for i in range(3)], 1); cc /= np.linalg.norm(cc, axis=1, keepdims=True)
def pix(x): p = pymupdf.Pixmap(d, x); return np.frombuffer(p.samples, "u1").reshape(p.h, p.stride)[:, :p.w * p.n].reshape(p.h, p.w, p.n)
def brut(xref):
    a = pix(xref)[..., :3]; m = pix(d.extract_image(xref)["smask"])[..., 0] > 200; v = a.reshape(-1, 3).astype(float); q = np.linalg.norm(v, axis=1); o = np.full(len(v), np.nan)
    for i in range(0, len(v), 20000): s = v[i:i + 20000] / np.maximum(q[i:i + 20000], 1)[:, None] @ cc.T; o[i:i + 20000] = np.where((s.max(1) > .985) & (q[i:i + 20000] > 25), zz[s.argmax(1)], np.nan)
    o = o.reshape(m.shape); o[~m] = np.nan; return o
P = [(0, 15, [43.28, 357.2, 671.12, 985.04], 6273300, [297.84, 611.76], 788800, 593.96, 789000), (1, 55, [45.2, 359.12, 673.04, 986.84], 6273500, [260.04, 573.96], 788900, 514.88, 789100)]
B = [brut(p[1]) for p in P]
def lu(z, x, y, r=3): i, j = int((y - Y0) / K), int((x - X0) / K); w = z[max(0, i - r):i + r + 1, max(0, j - r):j + r + 1]; return float(np.nanmedian(w)) if np.isfinite(w).sum() > 7 else np.nan
V = [] # courbes de niveau
for p, z in enumerate(B):
    for q in d[p].get_drawings():
        L = [i for i in q["items"] if i[0] == "l"]
        if q["type"] == "s" and len(L) >= 12:
            v = [w for i in L if np.isfinite(w := lu(z, i[1].x, i[1].y))]
            if len(v) > 10: V.append((len(v), np.median(v)))
V = np.array(V); xs, ys = [.28], [0.]
for c, a, b in ((-1, -1.2, -.3), (-2, -2.2, -1.4), (-3, -3.1, -2.3), (-4, -4.1, -3.2), (-5, -5.3, -4.4), (-6, -6.6, -5.5)): s = V[(V[:, 1] > a) & (V[:, 1] < b)]; xs.append(np.average(s[:, 1], weights=s[:, 0])); ys.append(c)
xs, ys = np.array(xs), np.array(ys, float); print("calage des couleurs :", dict(zip(ys.tolist(), xs.round(2).tolist())))
def cal(z): return np.where(z > xs[0], z - xs[0], np.where(z < xs[-1], ys[-1] + z - xs[-1], np.interp(-z, -xs, ys)))
SONDES = ["57.92,333.96,-2.24 103.88,339.96,-2.09 150.08,338.28,-1.84 56.96,383.4,-2.39 39.8,426.48,-2.55 101.96,415.92,-2.41 88.4,456.96,-2.36 149.84,440.4,-2.09 197.24,416.16,-1.84 241.4,425.16,-1.32 261.2,387.36,-1.23 302.12,406.32,-1.14 315.2,365.4,-.27 347.24,393.84,-1.26 382.88,360.36,-1.06 435.08,378.96,-1.39 486.8,347.4,-1.74 531.2,362.04,-1.66 572,337.56,-1.85 614.36,341.88,-1.53 651.08,320.04,-1.61 718.16,317.52,-1.26 758.6,331.32,-1.41 762.2,288.24,-.86 809.12,322.44,-1.67 863.24,307.68,-1.82 910.4,310.44,-1.67 960.32,307.56,-1.77 1028.48,295.44,-1.74 1064.84,321.96,-1.76 1106.72,312.6,-2.22 1150.64,286.44,-.97",
 "651.32,221.04,-1.23 576.68,235.2,-.39 503.72,242.52,-.97 381.56,251.64,-1.74 628.4,257.28,-3.51 676.16,262.8,-3.90 640.04,270.12,-5.05 459.8,268.8,-2.22 544.76,272.52,-2.67 417.92,278.16,-1.76 594.32,285.12,-3.33 640.04,297.96,-5.09 669.2,334.2,-3.27 561.08,334.08,-1.67 603.68,336.96,-3.35 647.24,344.4,-6.13 637.64,362.88,-4.70 570.44,401.04,-1.58 621.8,402.0,-2.42 671,398.04,-2.75 622.28,446.4,-1.06"]
E = np.array([cal(lu(B[p], float(x), float(y))) - float(v) for p in (0, 1) for x, y, v in (t.split(",") for t in SONDES[p].split())]); print(f"sondes imprimées : {len(E)}, biais {np.median(E):.3f} m, écart moyen {abs(E).mean():.3f}, 90 % sous {np.percentile(abs(E), 90):.2f}, max {abs(E).max():.2f}")
assert abs(np.median(E)) < .03 and np.median(abs(E)) < .05
c = 100 / 313.92; T = Transformer.from_crs(2154, 4326, always_xy=True).transform; Q = []
for (p, _, xt, Yt, yl, Xl, xb, Xb), z in zip(P, B):
    b = ((Xb - Xl - 100) - c * (652.44 - yl[1])) / (xb - 20); E0 = np.mean([Xl + 100 * i - 20 * b - y * c for i, y in enumerate(yl)] + [Xb - xb * b - 652.44 * c]); N0 = np.mean([Yt + 100 * i - x * c + Y0 * b for i, x in enumerate(xt)])
    assert abs(1 / np.hypot(b, c) - 2.8344) < .002; i, j = np.nonzero(np.isfinite(z)); x, y = X0 + (j + .5) * K, Y0 + (i + .5) * K; lon, lat = T(E0 + x * b + y * c, N0 + x * c - y * b); Q.append(np.c_[lon, lat, -cal(z[i, j])])
Q = np.vstack(Q); gx, gy = (Q[:, 0] + 180) / 360 * N, (.5 - np.arctanh(np.sin(np.radians(Q[:, 1]))) / (2 * np.pi)) * N
# mosaïque au zoom 16, cadre pair jusqu'au zoom 13
p = 256 * 8; x0, y0 = int(gx.min()) // p * p - p, int(gy.min()) // p * p - p; W, H = int(gx.max()) // p * p + 2 * p - x0, int(gy.max()) // p * p + 2 * p - y0
k = (gy - y0).astype(int) * W + (gx - x0).astype(int); n = np.bincount(k, minlength=W * H).reshape(H, W); D = np.where(n >= 12, np.bincount(k, Q[:, 2], W * H).reshape(H, W) / np.maximum(n, 1), np.nan).astype("f4"); del k, n
src = {f: {(z, int(x), int(y[:-1])): y[-1] for z, l in re.findall(r'(\d+): "([^"]+)"', open(f"{R}/js/{f}.js").read()) for x, ys_ in (t.split(":") for t in l.split()) for y in ys_.split(",")} for f in ("bande", "bande2")}
O = f"{R}/fonds/b3"; shutil.rmtree(O, ignore_errors=True); J = {}; C = np.zeros((H, W), bool); nb = 0
for z in range(16, 12, -1):
    h, w = D.shape; bord = np.pad(D, 1, constant_values=np.nan)
    for ty in range(h // 256):
        for tx in range(w // 256):
            v = bord[ty * 256:ty * 256 + 258, tx * 256:tx * 256 + 258]
            if not np.isfinite(v).any(): continue
            x, y = (x0 >> (16 - z)) // 256 + tx, (y0 >> (16 - z)) // 256 + ty; b2 = (str(z), x, y) in src["bande2"]; an = src["bande2" if b2 else "bande"].get((str(z), x, y))
            assert an, (z, x, y); g = np.asarray(Image.open(f"{R}/fonds/{'b2' if b2 else 'b1'}/{z}/{x}_{y}.webp").convert("RGB")); r = g[..., 0].copy(); s = g[..., 1].copy() if b2 else np.zeros_like(r)
            ok = np.isfinite(v) & (v > 0) & (r != 255); r[ok] = np.clip(np.round(v[ok] * 20) + 1, 1, 251); s[ok] = 6 # la terre du laser reste de la terre
            if z == 16: C[ty * 256:ty * 256 + 256, tx * 256:tx * 256 + 256] = ok[1:-1, 1:-1]
            os.makedirs(f"{O}/{z}", exist_ok=True); Image.fromarray(np.dstack([r, s, r])).save(f"{O}/{z}/{x}_{y}.webp", lossless=True, quality=100, method=6); J.setdefault(z, {}).setdefault(x, []).append(f"{y}{an.upper()}"); nb += 1
    q = np.stack([D[i::2, j::2] for i in (0, 1) for j in (0, 1)]); m = np.isfinite(q).sum(0); D = np.where(m >= 2, np.nansum(q, 0) / np.maximum(m, 1), np.nan)
# contour du levé (pointillé sur la carte)
from matplotlib import pyplot as plt
S = binary_closing(C, iterations=2); ct = max(plt.contour(S.astype(float), [.5]).allsegs[0], key=len)
def simple(L, e): # Douglas-Peucker
    a, b = L[0], L[-1]; u = b - a; q = np.abs(u[0] * (L[:, 1] - a[1]) - u[1] * (L[:, 0] - a[0])) / max(np.hypot(*u), 1e-9) if np.hypot(*u) > 1e-6 else np.hypot(*(L - a).T); i = q.argmax()
    return np.vstack([simple(L[:i + 1], e)[:-1], simple(L[i:], e)]) if q[i] > e else np.vstack([a, b])
G = [[round(float(np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * (y0 + y + .5) / N))))), 6), round(float((x0 + x + .5) / N * 360 - 180), 6)] for x, y in simple(ct, 1.2)]
open(f"{R}/js/bande3.js", "w").write("// Passe des Abîmes : levé multifaisceau du 21 mars 2024 à la place du laser de 2015 (fonds/b3). FICHIER FABRIQUÉ par outils/fonds/ponant2024.py : ne pas modifier à la main.\n// Source : port de La Grande Motte / CASAGEC, planches 1 et 3 du 19 avril 2024, altitudes IGN69. Même format que bande2.js ; couche verte = 6 pour ces points. CONTOUR2024 = limite du levé. [M]\nwindow.BANDE3 = {\n" + ",\n".join(f'  {z}: "' + " ".join(f"{x}:{','.join(l)}" for x, l in sorted(J[z].items())) + '"' for z in sorted(J)) + "\n};\nwindow.CONTOUR2024 = " + json.dumps(G) + ";\n")
print("carreaux", nb, {z: sum(map(len, J[z].values())) for z in J}, "points 2024 au zoom 16 :", int(C.sum()), "; contour", len(G), "sommets")
