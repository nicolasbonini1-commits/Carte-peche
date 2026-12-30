"""Essai (30 déc. 2026, demande de Nico) : quel satellite gratuit peut compléter Sentinel-2 ? Mesure, pour chaque source sans compte,
les jours réellement disponibles et le délai de mise en ligne. N'écrit que dans /tmp/out (branche essais-satellites)."""
import json, os, re, subprocess, datetime as dt, urllib.parse as up, io
import numpy as np
from PIL import Image
OUT = "/tmp/out"; os.makedirs(OUT, exist_ok=True)
UA = "Carte-peche essai satellites (usage perso)"
LOG = open(f"{OUT}/journal.txt", "w")
def log(*a): print(*a, flush=True); print(*a, file=LOG, flush=True)
def get(url, t=60, data=None):
    c = ["curl", "-sS", "-L", "-m", str(t), "--retry", "2", "-A", UA, "-w", "\n%{http_code}", url]
    if data: c += ["-X", "POST", "-H", "Content-Type: application/json", "-d", json.dumps(data)]
    r = subprocess.run(c, capture_output=True); b, _, code = r.stdout.rpartition(b"\n"); return code.decode(), b
BB = (3.2, 43.15, 4.95, 43.65); W, H = 1400, 550
auj = dt.date.today(); jours = [auj - dt.timedelta(k) for k in range(0, 21)]
def wms(base, layer, jour, nom, v="1.1.1", srs="EPSG:4326", extra=""):
    u = f"{base}?SERVICE=WMS&REQUEST=GetMap&VERSION={v}&LAYERS={up.quote(layer)}&STYLES=&SRS={srs}&BBOX={','.join(map(str, BB))}&WIDTH={W}&HEIGHT={H}&FORMAT=image/png&TRANSPARENT=TRUE&TIME={jour}{extra}"
    code, b = get(u)
    try:
        im = Image.open(io.BytesIO(b)).convert("RGBA"); a = np.asarray(im).astype(int)
        plein = float(((a[..., 3] > 0) & (a[..., :3].sum(-1) > 0)).mean())
        if plein > .01: im.convert("RGB").save(f"{OUT}/{nom}_{str(jour)[:10]}.jpg", quality=85)
        return f"{plein:.0%}"
    except Exception: return f"HTTP {code} {b[:120]!r}"
# 1. NASA GIBS
G = "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi"
code, b = get(G + "?SERVICE=WMS&REQUEST=GetCapabilities&VERSION=1.1.1", 120)
noms = sorted(set(re.findall(r"<Name>([^<]+)</Name>", b.decode("utf8", "ignore"))))
log("GIBS", code, len(noms), "couches ;", [n for n in noms if re.search(r"HLS|OLCI|Sentinel|Landsat|True_?Color|TrueColor", n, re.I)])
for l in ["HLS_L30_Nadir_BRDF_Adjusted_Reflectance", "HLS_S30_Nadir_BRDF_Adjusted_Reflectance", "VIIRS_NOAA20_CorrectedReflectance_TrueColor", "VIIRS_NOAA21_CorrectedReflectance_TrueColor", "MODIS_Terra_CorrectedReflectance_TrueColor", "MODIS_Aqua_CorrectedReflectance_TrueColor", "OCI_PACE_True_Color"]:
    n = jours if l.startswith("HLS") else jours[:6]
    log("GIBS", l, {str(j)[5:]: wms(G, l, j, "gibs_" + l[:12]) for j in n})
# 2. EUMETSAT EUMETView (Sentinel-3 OLCI 300 m)
E = "https://view.eumetsat.int/geoserver/wms"
code, b = get(E + "?service=WMS&request=GetCapabilities&version=1.3.0", 120); txt = b.decode("utf8", "ignore")
noms = sorted(set(re.findall(r"<Name>([^<]+)</Name>", txt)))
ol = [n for n in noms if re.search("olci|sentinel3|s3", n, re.I)]
log("EUMETView", code, len(noms), "couches ; Sentinel-3 :", ol)
for n in ol:
    m = re.search(re.escape(f"<Name>{n}</Name>") + r".*?<Dimension name=\"time\"[^>]*>([^<]*)<", txt, re.S); log("  temps", n, m.group(1)[-160:].strip() if m else None)
for n in [x for x in ol if re.search("rgb", x, re.I)][:3]:
    log("EUMETView", n, {str(j)[5:]: wms(E, n, f"{j}T00:00:00Z/{j}T23:59:59Z", "s3_" + re.sub(r"\W", "", n)[-22:]) for j in jours[:8]})
# 3. HLS (Landsat 8/9 harmonisé, NASA) : délai de mise en ligne au catalogue
deb = auj - dt.timedelta(75)
for c in ("HLSL30", "HLSS30"):
    code, b = get(f"https://cmr.earthdata.nasa.gov/search/granules.umm_json?short_name={c}&version=2.0&bounding_box=3.2,43.2,4.9,43.6&temporal={deb}T00:00:00Z,{auj}T23:59:59Z&page_size=300&sort_key=start_date", 90)
    try:
        vu = {}
        for it in json.loads(b)["items"]:
            u = it["umm"]; t = u["TemporalExtent"]["RangeDateTime"]["BeginningDateTime"] if "RangeDateTime" in u["TemporalExtent"] else u["TemporalExtent"]["SingleDateTime"]
            p = [x["Date"] for x in u.get("ProviderDates", []) if x["Type"] in ("Insert", "Create")] or [it["meta"]["revision-date"]]
            tuile = u["GranuleUR"].split(".")[2]; prod = u.get("DataGranule", {}).get("ProductionDateTime")
            vu.setdefault(t[:10], []).append((tuile, t[:16], (prod or "")[:16], p[0][:16], [x["ShortName"] for x in u.get("Platforms", [])]))
        for j in sorted(vu): log(c, j, vu[j])
    except Exception as e: log(c, code, str(e), b[:300])
# 4. Landsat niveau 1 temps réel (USGS) et Planetary Computer
for nom, url, col in (("USGS", "https://landsatlook.usgs.gov/stac-server/search", ["landsat-c2l1"]), ("PlanetaryComputer", "https://planetarycomputer.microsoft.com/api/stac/v1/search", ["landsat-c2-l2"]), ("PC-S3", "https://planetarycomputer.microsoft.com/api/stac/v1/search", ["sentinel-3-olci-lfr-l2-netcdf"])):
    code, b = get(url, 90, {"collections": col, "bbox": [3.2, 43.2, 4.9, 43.6], "datetime": f"{auj - dt.timedelta(45)}T00:00:00Z/{auj}T23:59:59Z", "limit": 100})
    try:
        fs = sorted(json.loads(b)["features"], key=lambda f: f["properties"]["datetime"] or "")
        log(nom, code, len(fs))
        for f in fs[-40:]: log("  ", f["id"], f["properties"]["datetime"], "créé", f["properties"].get("created"), "nuages", f["properties"].get("eo:cloud_cover"))
        if fs:
            a = fs[-1]["assets"]; h = {k: a[k]["href"] for k in ("red", "reduced_resolution_browse", "thumbnail", "rendered_preview") if k in a}; log("  liens", h)
            for k, x in h.items():
                r = subprocess.run(["curl", "-sS", "-L", "-m", "40", "-r", "0-2000", "-A", UA, "-o", "/tmp/x", "-w", "%{http_code} %{content_type} %{url_effective}", x], capture_output=True, text=True); log("   accès", k, r.stdout[:200])
    except Exception as e: log(nom, code, str(e), b[:300])
