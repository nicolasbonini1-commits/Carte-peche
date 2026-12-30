# Sondes anciennes montrées une par une, avec leur date (30 déc. 2026) : chenal du Grau-du-Roi (1958), trou qui reste devant le Grau (1981-1983) et lit du Petit Rhône (1972-1974). Pas de surface calculée entre elles.
# Entrée : levés du Shom (telecharger_leves.py → /tmp/w/lv). Sortie : js/sondes_data.js. Profondeurs sous le zéro IGN69 comme le laser : + 0,29 m (Port-Camargue) et + 0,27 m (Saintes-Maries), RAM du Shom.
import numpy as np, sys, os, re, json
from PIL import Image
W = sys.argv[1] if len(sys.argv) > 1 else "/tmp/w/lv"; L = lambda k: np.loadtxt(f"{W}/{k}/{k}/{k}.xyz", delimiter=",", skiprows=3, usecols=(0, 1, 2), ndmin=2); N = 65536
def laser(lon, lat):
    s = np.sin(np.radians(lat)); X = (lon + 180) / 360 * N; Y = (.5 - np.arctanh(s) / (2 * np.pi)) * N; p = f"fonds/b1/16/{int(X)}_{int(Y)}.webp"
    return 0 if not os.path.exists(p) else int(np.asarray(Image.open(p).convert("RGB"))[1 + int(Y % 1 * 256), 1 + int(X % 1 * 256), 0])
def pres(p, axe, d): # à moins de d mètres de l'axe
    q = [((x - p[0]) * 80700, (y - p[1]) * 111320) for y, x in axe]; m = 1e9
    for (a, b), (c, e) in zip(q, q[1:]):
        t = max(0, min(1, -(a * (c - a) + b * (e - b)) / ((c - a) ** 2 + (e - b) ** 2))); m = min(m, np.hypot(a + t * (c - a), b + t * (e - b)))
    return m <= d
js = open("js/courant.js").read(); axe = lambda i: json.loads(re.search(rf"^\s+{i}: .*?axe: (\[\[.*?\]\])", js, re.M)[1])
G = [q for q in L("S195800500") if pres(q, [[43.53475, 4.1312]] + axe(6) + [[43.54005, 4.1427]], 28) and q[2] >= .3 and laser(q[0], q[1]) == 0]
R = [q for q in L("S197501300") if pres(q, axe(1) + [[43.4551, 4.3938]], 70) and q[2] >= .3 and not 0 < laser(q[0], q[1]) < 252]
f = lambda P, c: [[round(q[1], 6), round(q[0], 6), round(q[2] + c, 1)] for q in P]
V = L("S198400900"); bz = lambda q: (lambda p: 0 if not os.path.exists(p) else int(np.asarray(Image.open(p).convert("RGB"))[1 + int(tuile(q, 15)[1] % 1 * 256), 1 + int(tuile(q, 15)[0] % 1 * 256), 0]))(f"fonds/b2/15/{int(tuile(q, 15)[0])}_{int(tuile(q, 15)[1])}.webp")
def tuile(q, z): return (q[0] + 180) / 360 * 2**z, (.5 - np.arctanh(np.sin(np.radians(q[1]))) / (2 * np.pi)) * 2**z
B1 = lambda q: 0 if not os.path.exists(p := f"fonds/b1/15/{int(tuile(q, 15)[0])}_{int(tuile(q, 15)[1])}.webp") else int(np.asarray(Image.open(p).convert("RGB"))[1 + int(tuile(q, 15)[1] % 1 * 256), 1 + int(tuile(q, 15)[0] % 1 * 256), 0])
E = [q for q in V if 4.085 < q[0] < 4.133 and 43.521 < q[1] < 43.545 and bz(q) == 0 and B1(q) == 0 and laser(q[0], q[1]) == 0] # trou qui reste devant le Grau (après complements.py)
D = [dict(poste=6, an="1981-1983", nom="Devant le Grau-du-Roi", pts=f(E, .29)), dict(poste=6, an="1958", nom="Chenal du Grau-du-Roi", pts=f(G, .29)), dict(poste=1, an="1972-1974", nom="Lit du Petit Rhône", pts=f(R, .27))]
for d in D: z = [p[2] for p in d["pts"]]; print(d["nom"], len(z), "sondes", min(z), "à", max(z), "médiane", np.median(z)); print(sorted(d["pts"], key=lambda p: p[1])[::4])
open("js/sondes_data.js", "w").write("// Sondes anciennes, une par une : [latitude, longitude, profondeur en m]. FICHIER FABRIQUÉ par outils/fonds/sondes.py. Source : Shom, levés S195800500, S197501300 et S198400900 (Licence Ouverte 2.0). [M, ancien]\nwindow.SONDES = " + json.dumps(D, ensure_ascii=False) + ";\n")
