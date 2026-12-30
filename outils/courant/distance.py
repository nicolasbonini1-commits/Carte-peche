# fonds/dist.png : distance à la terre pour chaque emplacement possible d'une flèche de mer (30 déc. 2026, remplace mer.png et masque.py).
# Demande de Nico : aucune flèche sur la terre. mer.png avait un point tous les 130 m : trop grossier de près.
# Un pixel = un emplacement (1/8 de maille du modèle du Shom, 1/480 de degré, soit ≈ 168 m sur 232 m). Valeur v : distance = v²/4 mètres, arrondie vers le bas ; 0 = terre ou eau fermée.
# Terre = tout point vu comme terre par UNE des deux sources : relevés laser du Shom (carreaux fonds/b1, digues et épis compris) OU trait de côte OpenStreetMap (roaring_landmask).
# Eau fermée = ports, chenaux, lits, étangs : tout ce où un cercle de 300 m de rayon n'entre pas. Pas de flèche de mer dedans, le modèle ne les voit pas.
# Calcul sur la grille Mercator du zoom 13 (≈ 14 m par point). pip install roaring-landmask scipy pillow numpy ; ≈ 2 min, ≈ 2 Go de mémoire.
import glob, os, sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
from roaring_landmask import RoaringLandmask
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")
N = 256 * 2**13; X0, X1, Y0, Y1 = 190, 300, 2588, 2616  # mailles de js/courant.js, en soixantièmes de degré
px = lambda lon: (lon + 180) / 360 * N
py = lambda lat: (0.5 - np.arctanh(np.sin(np.radians(lat))) / (2 * np.pi)) * N
a, b, h, k = int(px(X0/60 - .12)), int(px(X1/60 + .12)), int(py(Y1/60 + .06)), int(py(Y0/60 - .06))
lon = (np.arange(a, b) + .5) / N * 360 - 180; lat = np.degrees(np.arcsin(np.tanh((0.5 - (np.arange(h, k) + .5) / N) * 2 * np.pi)))
M = RoaringLandmask.new(); terre = np.zeros((k - h, b - a), bool)
for j in range(0, k - h, 100):  # par bandes de 100 lignes
    X, Y = np.meshgrid(lon, lat[j:j+100]); terre[j:j+100] = M.contains_many(X.ravel(), Y.ravel()).reshape(X.shape)
osm = terre.mean()
for z in (15, 16):
    f = 2 ** (z - 13); n = 256 // f
    for p in glob.glob(f"{R}/fonds/b1/{z}/*.webp"):
        x, y = map(int, os.path.basename(p)[:-5].split("_")); v = np.asarray(Image.open(p).convert("RGB"))[1:257, 1:257, 0]
        t = (v >= 253).reshape(n, f, n, f).sum((1, 3)) >= 2  # 2 points de terre suffisent : une digue fine compte
        i, j = x * n - a, y * n - h
        if i < 0 or j < 0 or i + n > b - a or j + n > k - h: continue
        terre[j:j+n, i:i+n] |= t
m = 40075016.686 / N * np.cos(np.radians(lat)); mm = float(m.min())
D = nd.distance_transform_edt(~terre).astype("f4")
large = D * mm >= 300; lab, _ = nd.label(large); large = lab == np.bincount(lab[lab > 0]).argmax(); del lab
ouvert = nd.distance_transform_edt(~large).astype("f4") * mm <= 300; del large
D = np.where(ouvert & ~terre, np.maximum(0, D - 1.5) * m[:, None], 0)  # 1 point et demi retiré : la terre commence au bord du point, pas au milieu
gx = np.arange(X0 * 8, X1 * 8 + 1) / 480; gy = np.arange(Y1 * 8, Y0 * 8 - 1, -1) / 480
I = np.floor(px(gx)).astype(int) - a; J = np.floor(py(gy)).astype(int) - h; d = D[np.ix_(J, I)]
v = np.minimum(255, np.floor(2 * np.sqrt(d))).astype("u1"); o = f"{R}/fonds/dist.png"; Image.fromarray(v).save(o, optimize=True)
if len(sys.argv) > 1: np.savez_compressed(sys.argv[1], terre=terre, ouvert=ouvert, a=a, h=h)
print("grille", terre.shape, "terre OSM", round(osm, 4), "avec laser", round(terre.mean(), 4), "| dist.png", v.shape, os.path.getsize(o), "octets, en mer :", round((v > 0).mean(), 3))
