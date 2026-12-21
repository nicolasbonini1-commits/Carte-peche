#!/usr/bin/env python3
"""La Tamarissière vue par Sentinel-2 avant et pendant le dragage (21 déc. 2026). Toutes les scènes depuis le 1er nov. :
image en couleurs (même réglage que l'appli), nuages, et turbidité estimée depuis la bande rouge B04 à 10 m
(formule de Dogliotti et al. 2015 : T = A·ρ/(1−ρ/C), A = 228,1, C = 0,1641 ; correction d'atmosphère terrestre L2A,
donc valeurs RELATIVES seulement, à comparer d'une date et d'une zone à l'autre). Usage : s2_tama.py SORTIE"""
import sys, json, pathlib, datetime as dt, numpy as np
sys.path.insert(0, "outils/satellite"); import photos_postes as P
from PIL import Image, ImageDraw
S = pathlib.Path(sys.argv[1]); S.mkdir(parents=True, exist_ok=True)
T = {"id": 26, "lat": 43.28043, "lon": 3.44276, "autour": []}
# zones de 60 m de côté : (nom, lat, lon) ; feux OSM pour les jetées, le reste par décalage depuis le feu rouge
def dec(e, n): return T["lat"] + n / 111320, T["lon"] + e / (111320 * np.cos(np.radians(T["lat"])))
Z = {"devant le phare (100 m sud)": dec(0, -100), "entre les jetées": dec(45, 60), "300 m sud": dec(0, -300), "plage Tamarissière (ouest 250 m)": dec(-250, -60),
     "devant plage du Grau d'Agde": dec(420, 0), "1 km sud (témoin)": dec(0, -1000), "1,4 km ouest (témoin)": dec(-1400, -300)}
r = P.curl_json(P.STAC, {"collections": ["sentinel-2-l2a"], "intersects": {"type": "Point", "coordinates": [T["lon"], T["lat"]]},
    "datetime": f"2026-11-01T00:00:00Z/{dt.datetime.now(dt.timezone.utc):%Y-%m-%dT%H:%M:%SZ}", "limit": 200})
out = []; vus = set()
for f in sorted(r.get("features", []), key=lambda f: f["properties"]["datetime"], reverse=True):
    p = f["properties"]; d = p["datetime"][:16]; L = {"date": d, "scene": f["id"], "nuages_image": p.get("eo:cloud_cover")}
    try:
        n, ni, v = P.controle_nuages(f["assets"]["scl"]["href"], T["lat"], T["lon"]); L.update(nuages_600m=round(n, 3), nuages_3km=round(ni, 3), vide=round(v, 3))
        if v < .05 and d[:10] not in vus:
            vus.add(d[:10]); nom = f"tama_{d[:10]}.jpg"; P.image(f["assets"]["visual"]["href"], T, d.replace("T", " ") + " UTC", S / nom); L["fichier"] = nom
            if ni < .4:
                off = 0 if p.get("earthsearch:boa_offset_applied", True) else -1000; L["offset"] = off; L["boa"] = p.get("earthsearch:boa_offset_applied")
                t = {}
                for k, (la, lo) in Z.items():
                    a, _, _ = P.lire(f["assets"]["red"]["href"], la, lo, 30, 30); s, _, _ = P.lire(f["assets"]["scl"]["href"], la, lo, 30, 30)
                    x = a[0][a[0] > 0].astype(float); rho = np.clip((np.median(x) + off) / 1e4, 0, .15); t[k] = {"rho": round(float(rho), 4), "T": round(float(228.1 * rho / (1 - rho / .1641)), 1), "scl": sorted(set(int(q) for q in np.unique(s)))}
                L["zones"] = t
    except Exception as e: L["erreur"] = str(e)[:150]
    out.append(L); print(json.dumps(L, ensure_ascii=False), flush=True)
json.dump(out, open(S / "s2_tama.json", "w"), ensure_ascii=False, indent=1)
