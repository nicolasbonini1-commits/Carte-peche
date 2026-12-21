#!/usr/bin/env python3
"""Couleur de l'eau aux postes de l'ouest (Frontignan → Valras), 21 déc. 2026.
Même produit et même lecture que l'essai turbidité et le poste 17 (Copernicus Marine OCEANCOLOUR_MED_BGC_HR_L3_NRT_009_205,
couche TUR, WMTS GetFeatureInfo sans compte, zoom 14). Dates : celles où au moins un des postes 11 à 16 avait une valeur
(branche essais-turbidite-satellite), + toutes les dates depuis le 15 nov. 2026 (pour voir l'eau de ces derniers jours).
Usage : python3 eau_telecharger.py turbidite_16_postes.json SORTIE"""
import json, math, os, sys, time, datetime as dt, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
ANC, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
T0 = time.time(); LIM = 75 * 60
WMTS = "https://wmts.marine.copernicus.eu/teroWmts"
COUCHE = "OCEANCOLOUR_MED_BGC_HR_L3_NRT_009_205/cmems_obs_oc_med_bgc_tur-spm-chl_nrt_l3-hr-mosaic_P1D-m_202107/TUR"
P = json.load(open("outils/ouest/postes_eau.json"))
STAT = {"req": 0, "echec": 0}
log = lambda *a: print(f"[{time.time()-T0:6.0f} s]", *a, flush=True)
def large(la, lo, b, m):
    b = math.radians(b); return [round(la + m*math.cos(b)/111320, 5), round(lo + m*math.sin(b)/(111320*math.cos(math.radians(la))), 5)]
def tuile(la, lo, z):
    n = 2**z; x = (lo+180)/360*n; y = (1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n
    return int(y), int(x), int((x % 1)*256), int((y % 1)*256)
couche = json.load(open("outils/ouest/couche.json")) if os.path.exists("outils/ouest/couche.json") else {}
LAYER, TMS = couche.get("id", COUCHE), couche.get("tms", "EPSG:3857")
def gfi(la, lo, t):
    r, c, i, j = tuile(la, lo, 14)
    q = {"service": "WMTS", "version": "1.0.0", "request": "GetFeatureInfo", "layer": LAYER, "tilematrixset": TMS, "tilematrix": "14",
         "tilerow": r, "tilecol": c, "i": i, "j": j, "infoformat": "application/json", "time": t}
    for k in range(3):
        STAT["req"] += 1
        try:
            with urllib.request.urlopen(urllib.request.Request(WMTS+"?"+urllib.parse.urlencode(q), headers={"User-Agent": "Carte-peche (usage perso)"}), timeout=60) as r_:
                p = json.loads(r_.read())["features"][0]["properties"]; v = p.get("value")
                return (float(v) if isinstance(v, (int, float)) and not math.isnan(v) and 0 < v < 1e4 else None), [p.get("lat"), p.get("lon")]
        except Exception as e:
            err = str(e)[:100]
            if "400" in err or "404" in err: return None, None
            STAT["echec"] += 1; time.sleep(3*(k+1))
    return None, None
pts = [{"id": f"{s['id']}_{m}", "poste": s["id"], "m": m, "ll": large(s["lat"], s["lon"], s["seaward"], m)} for s in P for m in s.get("m", [300, 1000])]
anc = json.load(open(ANC))["dates"]
dates = sorted(d for d, v in anc.items() if any(k.split("_")[0] in ("11", "12", "13", "14", "15", "16") for k in v))
d = dt.date(2026, 11, 15)
while d < dt.date.today(): dates.append(d.isoformat()); d += dt.timedelta(days=1)
dates = sorted(set(dates), reverse=True)  # les plus récentes d'abord
log(len(pts), "points,", len(dates), "dates")
res, pix = {}, {}
def une(a):
    p, t = a; v, ll = gfi(*p["ll"], t+"T00:00:00Z"); return p["id"], v, ll
with ThreadPoolExecutor(8) as ex:
    for k, t in enumerate(dates):
        if time.time()-T0 > LIM: log("temps limite, arrêt à", t); break
        o = {}
        for i, v, ll in ex.map(une, [(p, t) for p in pts]):
            if v is not None: o[i] = v; pix.setdefault(i, ll)
        if o: res[t] = o
        if k % 40 == 0: log(k, t, o, STAT); json.dump({"couche": LAYER, "unite": "FNU", "dates": res}, open(OUT+"/turbidite_ouest.json", "w"))
for p in pts: p["pixel_lu"] = pix.get(p["id"])
json.dump(pts, open(OUT+"/turbidite_ouest_points.json", "w")); json.dump({"couche": LAYER, "unite": "FNU", "dates": res}, open(OUT+"/turbidite_ouest.json", "w"))
log("fini", len(res), "dates avec valeur", STAT)
