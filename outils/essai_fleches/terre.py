# Contrôle à part, sans dist.png : chaque point de chaque flèche relevée par essai.js est-il sur la terre ?
# Terre = relevé laser du Shom à 1,7 m (carreaux z16, sinon z15) ou trait de côte OSM exact. Témoin : la v38 doit être prise en défaut.
import json, math, os, re, sys, numpy as np
from functools import lru_cache
from PIL import Image
from roaring_landmask import RoaringLandmask
O = sys.argv[1]; R = sys.argv[2] if len(sys.argv) > 2 else "."; M = RoaringLandmask.new(); D = json.load(open(f"{O}/fleches.json")); S = {}
@lru_cache(3000)
def carreau(z, x, y):
    p = f"{R}/fonds/b1/{z}/{x}_{y}.webp"; return np.asarray(Image.open(p).convert("RGB"))[..., 0] if os.path.exists(p) else None
def laser(la, lo): # True terre, False eau, None pas mesuré
    s = math.sin(math.radians(la)); X = (lo + 180) / 360; Y = .5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)
    for z in (16, 15):
        x, y = X * 2**z, Y * 2**z; c = carreau(z, int(x), int(y))
        if c is not None:
            v = c[1 + int(y % 1 * 256), 1 + int(x % 1 * 256)]
            if v: return bool(v >= 253)
    return None
# Petit Rhône : le laser de 2014-2015 code le milieu du lit comme de la terre (eau trouble). La photo Sentinel-2 du 29 déc. 2026 montre l'axe OSM au milieu de l'eau, large de 145 m : on y accepte 50 m autour de l'axe.
AXE1 = json.loads(re.search(r'^\s+1: .*?axe: (\[\[.*?\]\])', open(f"{R}/js/courant.js").read(), re.M)[1])
def lit(la, lo):
    return min(math.hypot((a + (c - a) * k / 9 - la) * 111320, (b + (d - b) * k / 9 - lo) * 80800) for (a, b), (c, d) in zip(AXE1, AXE1[1:]) for k in range(10)) < 50
def points(la, lo, d, l, z): # flèche droite : 13 points et les 2 barbes de la pointe
    m = 156543.03 * math.cos(math.radians(la)) / 2**z; r = math.radians(d); s, c = math.sin(r), math.cos(r); t = min(6, 2.5 + l * .14)
    P = [(k * l / 12 - l / 2, 0) for k in range(13)] + ([(l / 2 - t, .62 * t), (l / 2 - t, -.62 * t)] if l >= 3 else [])
    return [(la + (a * c - b * s) * m / 111320, lo + (a * s + b * c) * m / (111320 * math.cos(math.radians(la)))) for a, b in P]
bilan = []
for v in ("main", "branche"):
    n = mal = no = malo = 0; ex = []; exo = []; vu = set(); parz = {}
    for e in D[v]:
        z = e["z"]
        for q in e["vues"]:
            k = (z, round(q[0], 5), round(q[1], 5))
            if k in vu: continue
            vu.add(k); n += 1; l = q[4] if len(q) > 4 else min(60, q[2] * (40 if z >= 13 else 26)); P = points(q[0], q[1], q[3], l, z)
            osm = M.contains_many(np.array([p[1] for p in P]), np.array([p[0] for p in P])).any()
            if osm or any(laser(*p) for p in P): mal += 1; parz[z] = parz.get(z, 0) + 1; ex.append([z, round(q[0], 5), round(q[1], 5), "OSM" if osm else "laser"])
        for q in e["orange"]:
            if len(q) < 5: continue
            k = (z, q[0], q[2])
            if k in vu: continue
            vu.add(k); no += 1
            if any(laser(*p) and not (q[0] == "1" and lit(*p)) for p in q[4]): malo += 1; exo.append([z, q[0], q[2]])
    print(v, ": mer", n, "flèches,", mal, "touchent la terre", parz, "| fleuves", no, "dont", malo, "sur la terre", exo[:12]); print("   ex.", ex[:6]); bilan.append(dict(version=v, mer=n, mer_sur_terre=mal, par_zoom=parz, fleuves=no, fleuves_sur_terre=malo, exemples=ex[:40], exemples_fleuves=exo[:40]))
json.dump(bilan, open(f"{O}/terre.json", "w"), indent=1); a, b = bilan
r = [("témoin : défaut retrouvé dans la version de départ", a["mer_sur_terre"] > 0), ("aucune flèche de mer sur la terre", b["mer"] > 0 and b["mer_sur_terre"] == 0), ("aucune flèche de fleuve sur la terre", b["fleuves"] > 0 and b["fleuves_sur_terre"] == 0)]
for x, y in r: print("OK  " if y else "RATÉ", x)
sys.exit(0 if all(y for _, y in r) else 1)
