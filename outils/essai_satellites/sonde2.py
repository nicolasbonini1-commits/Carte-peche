"""2e sonde : planche des vues quotidiennes VIIRS (NOAA-20, NOAA-21, Suomi NPP ; 375 m) et Landsat (HLS 30 m) sur 5 semaines."""
import io, os, subprocess, datetime as dt, json
import numpy as np
from PIL import Image, ImageDraw
OUT = "/tmp/out"; os.makedirs(OUT, exist_ok=True)
G = "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi"
def vue(l, j, bb=(3.2, 43.15, 4.95, 43.65), W=700, H=275):
    u = f"{G}?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS={l}&STYLES=&SRS=EPSG:4326&BBOX={','.join(map(str, bb))}&WIDTH={W}&HEIGHT={H}&FORMAT=image/jpeg&TIME={j}"
    for k in range(3):
        b = subprocess.run(["curl", "-sS", "-m", "60", u], capture_output=True).stdout
        try: return Image.open(io.BytesIO(b)).convert("RGB")
        except Exception: pass
    return None
S = {"N21": "VIIRS_NOAA21_CorrectedReflectance_TrueColor", "N20": "VIIRS_NOAA20_CorrectedReflectance_TrueColor", "NPP": "VIIRS_SNPP_CorrectedReflectance_TrueColor"}
jours = [dt.date(2026, 11, 26) + dt.timedelta(k) for k in range(34)]
pleins = {}
for m in range(0, 34, 9):
    lot = jours[m:m + 9]; P = Image.new("RGB", (2100, 295 * len(lot)))
    for i, j in enumerate(lot):
        for c, (n, l) in enumerate(S.items()):
            im = vue(l, j); d = ImageDraw.Draw(P)
            if im: P.paste(im, (700 * c, 295 * i + 20)); pleins[f"{j} {n}"] = round(float((np.asarray(im).sum(-1) > 30).mean()), 2)
            else: pleins[f"{j} {n}"] = None
            d.text((700 * c + 5, 295 * i + 4), f"{j} {n}", fill=(255, 255, 0))
    P.save(f"{OUT}/viirs_{m // 9 + 1}.jpg", quality=80)
for j in ("2026-11-30", "2026-12-01", "2026-12-08", "2026-12-09", "2026-12-16", "2026-12-24", "2026-12-25"):
    im = vue("HLS_L30_Nadir_BRDF_Adjusted_Reflectance", j, W=1400, H=550)
    if im: im.save(f"{OUT}/hls_{j}.jpg", quality=85)
    im = vue("HLS_L30_Nadir_BRDF_Adjusted_Reflectance", j, bb=(3.96, 43.53, 3.997, 43.55), W=600, H=450)
    if im: im.save(f"{OUT}/hls_carnon_{j}.jpg", quality=85)
json.dump(pleins, open(f"{OUT}/viirs_pleins.json", "w"), indent=0)
