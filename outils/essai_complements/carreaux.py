# Le laser n'est jamais changé : chaque point mesuré de fonds/b1 est identique dans fonds/b2 ; et les compléments se raccordent au laser sans marche.
import glob, os, sys, re, numpy as np
from PIL import Image
g = lambda p: np.asarray(Image.open(p).convert("RGB")); mal = n = neufs = 0; saut = []; dans = []
for p in sorted(glob.glob("fonds/b2/*/*.webp")):
    b = g(p); q = p.replace("/b2/", "/b1/"); v, s = b[..., 0].astype(int), b[..., 1]; neufs += int((s > 0).sum())
    if os.path.exists(q): a = g(q)[..., 0]; n += int((a > 0).sum()); mal += int(((a > 0) & ((b[..., 0] != a) | (s != 0))).sum())
    if "/15/" in p or "/16/" in p:
        ok = (v > 0) & (v < 251); c = (s[:, 1:] == 4) & (s[:, :-1] == 0) & ok[:, 1:] & ok[:, :-1]; saut += list(abs(v[:, 1:] - v[:, :-1])[c] * .05); d = (s[:, 1:] == 0) & (s[:, :-1] == 0) & ok[:, 1:] & ok[:, :-1]; dans += list(abs(v[:, 1:] - v[:, :-1])[d][::50] * .05)
js = open("js/bande2.js").read(); nb = sum(len(y.split(":")[1].split(",")) for _, l in re.findall(r'(\d+): "([^"]+)"', js) for y in l.split())
R = [("points du laser inchangés", mal == 0 and n > 0, f"{n} contrôlés, {mal} changés"), ("liste = fichiers", nb == len(glob.glob("fonds/b2/*/*.webp")), nb), ("raccord 2010 / laser : marche médiane sous 15 cm", len(saut) > 50 and np.median(saut) <= .151, f"{len(saut)} contacts, médiane {np.median(saut):.2f} m, 95 % {np.percentile(saut, 95):.2f} m (dans le laser : {np.median(dans):.2f} / {np.percentile(dans, 95):.2f})")]
for a, b, c in R: print("OK  " if b else "RATÉ", a, ":", c)
z = [p for p in glob.glob("fonds/b3/*/*.webp")]; m3 = n3 = t3 = 0
for p in z: # passe du Ponant 2024 : hors du levé, rien ne change ; la terre reste de la terre
    q = p.replace("/b3/", "/b2/"); q = q if os.path.exists(q) else p.replace("/b3/", "/b1/"); a, b = g(q)[..., 0], g(p); o = b[..., 1] == 6; m3 += int(((a != b[..., 0]) & ~o).sum()) + int(((a == 255) & o).sum()); n3 += a.size; t3 += int(o.sum())
c = ("Ponant 2024 : rien de changé hors du levé, terre gardée", m3 == 0 and t3 > 3000, f"{t3} points de 2024 sur {n3}, {m3} erreurs"); R.append(c); print("OK  " if c[1] else "RATÉ", c[0], ":", c[2])
print(neufs, "points ajoutés"); sys.exit(0 if all(r[1] for r in R) else 1)
