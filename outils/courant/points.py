# Points de la couche « Courant » (js/courant.js), 30 déc. 2026.
# Grille du modèle = 1/12° (≈ 9 km nord-sud, 7 km est-ouest). On garde les mailles qui répondent ET dont le centre est en mer, de 0,5 à 20 km du bord
# (trait de côte détaillé : paquet Python roaring-landmask, OSM + GSHHG). Lancer : pip install roaring-landmask numpy ; python3 outils/courant/points.py
import json, math, urllib.request
import numpy as np
from roaring_landmask import RoaringLandmask
m = RoaringLandmask.new()
pts = [(a, b) for a in range(516, 524) for b in range(38, 60)]
def dist(la, lo):
    for d in np.arange(0, 21, .25):
        for t in np.arange(0, 360, 6 if d > 3 else 15):
            if m.contains(lo + d * math.sin(math.radians(t)) / (111.2 * math.cos(math.radians(la))), la + d * math.cos(math.radians(t)) / 111.2): return d
    return 99
u = ("https://marine-api.open-meteo.com/v1/marine?latitude=" + ",".join(f"{a/12:.4f}" for a, b in pts) + "&longitude=" + ",".join(f"{b/12:.4f}" for a, b in pts)
     + "&hourly=ocean_current_velocity&forecast_days=1&cell_selection=nearest")
r = json.loads(urllib.request.urlopen(u, timeout=90).read())
ok = [p for p, x in zip(pts, r) if any(v is not None for v in x["hourly"]["ocean_current_velocity"]) and .5 <= dist(p[0] / 12, p[1] / 12) <= 20.5]
print(len(ok)); print(json.dumps([list(p) for p in ok], separators=(",", ":")))
