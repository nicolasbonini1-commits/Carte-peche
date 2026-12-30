# Axe, largeur et profondeur des chenaux près des embouchures (30 déc. 2026). Entrée : osm.json (outils/courant/osm_chenaux.py) et fonds/p*.png (laser du Shom).
import json, math, sys, numpy as np
from PIL import Image
from shapely.geometry import Polygon, LineString, Point
osm = {e["id"]: e for e in json.load(open(sys.argv[1]))["elements"] if e["type"] == "way"}
K = 111200.; KX = K * math.cos(math.radians(43.45))
xy = lambda q: (q["lon"] * KX, q["lat"] * K)
ll = lambda p: [round(p[1] / K, 5), round(p[0] / KX, 5)]
C = {1: (231712579, 791608949, "p1"), 6: (43113969, 11112344, "p6"), 8: (361043660, None, "p8"), 12: (380131786, 11009710, "p12"), 13: (9219451, 11011005, "p13"), 16: (None, 20567726, "p16"), 23: (5205196, 83930885, "p23"), 26: (155949485, 37439252, "p26"), 27: (548711306, None, "p27")}
import subprocess
Z = json.loads(subprocess.run(["node", "-e", "global.window={};require('./js/zones.js');require('./js/fonds.js');console.log(JSON.stringify(Object.fromEntries(Object.entries(window.FONDS).map(([k,f])=>['p'+k,f.g]))))"], capture_output=True, text=True).stdout)
def fond(gr):
    a = np.array(Image.open(f"fonds/{gr}.png").convert("L")).astype(float); g = Z[gr]
    def f(p):
        la, lo = p[1] / K, p[0] / KX; y = int((g[2] - la) / (g[2] - g[0]) * a.shape[0]); x = int((lo - g[1]) / (g[3] - g[1]) * a.shape[1])
        if not (0 <= x < a.shape[1] and 0 <= y < a.shape[0]): return None
        v = a[y, x]; return None if v == 0 else -1 if v >= 254 else (v - 1) * .05
    return f
for i, (ax, po, gr) in C.items():
    f = fond(gr); poly = Polygon([xy(q) for q in osm[po]["geometry"]]).buffer(0) if po else None
    if not ax: print(i, "pas d'axe ; plan d'eau", poly.area if poly else None, ll(poly.centroid.coords[0])); continue
    L = LineString([xy(q) for q in osm[ax]["geometry"]]); n = L.length; pts = [L.interpolate(n - d) for d in (0, 80, 160, 240, 320, 400, 480, 560) if n - d > 0]
    b = [round(math.degrees(math.atan2(L.interpolate(n - d + 40).x - L.interpolate(n - d - 40).x, L.interpolate(n - d + 40).y - L.interpolate(n - d - 40).y)) % 360) for d in (80, 160, 240, 320, 400, 480) if n - d - 40 > 0]
    W = []; H = []
    for d in range(40, int(min(n - 20, 800)), 40):
        p, q = L.interpolate(n - d - 10), L.interpolate(n - d + 10); vx, vy = q.x - p.x, q.y - p.y; m = math.hypot(vx, vy) or 1; nx, ny = -vy / m, vx / m; c = L.interpolate(n - d)
        if poly:
            s = LineString([(c.x - 300 * nx, c.y - 300 * ny), (c.x + 300 * nx, c.y + 300 * ny)]).intersection(poly); parts = [s] if s.geom_type == "LineString" else list(s.geoms)
            parts = [k for k in parts if k.distance(c) < 5]; W += [round(parts[0].length)] if parts else []
        prof = [f((c.x + t * nx, c.y + t * ny)) for t in range(-90, 91, 3)]
        # largeur laser : de l'axe jusqu'à la première terre de chaque côté
        def cote(s):
            t = 0
            while t < 200 and f((c.x + s * t * nx, c.y + s * t * ny)) not in (-1,) : t += 2
            return t if t < 200 and f((c.x, c.y)) != -1 else None
        a, e = cote(1), cote(-1)
        if a and e:
            z = [f((c.x + t * nx, c.y + t * ny)) for t in range(-e, a, 2)]; zz = [k for k in z if k and k > 0]
            H.append((a + e, round(float(np.mean(zz)), 1) if zz else None, round(len(zz) / len(z), 2), max(zz) if zz else None))
    print(i, "axe", [ll(p.coords[0]) for p in pts], "cap", b); print("   largeur OSM", W, "médiane", np.median(W) if W else None); print("   laser (largeur, prof. moy., part vue, max)", H)
