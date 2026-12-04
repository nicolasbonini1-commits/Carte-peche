"""Photo Sentinel-2 (couleurs naturelles, 10 m) autour d'un poste de js/spots.js.
Usage : python3 s2_poste.py <id_poste> [demi_largeur_m=1500] [jours=20]
Cherche la scène la moins nuageuse des N derniers jours (catalogue STAC Earth Search, AWS, gratuit, sans compte),
télécharge l'image TCI de la tuile (~250 Mo, la lecture partielle échoue derrière le proxy de la session) et découpe autour du poste.
Sentinel-2 passe ≈ 11 h 40 heure d'hiver ; nuages fréquents (voir REPRISE : jugé peu utile seul le 19 nov.)."""
import sys, re, json, subprocess, datetime as dt, pathlib, numpy as np, rasterio
from rasterio.windows import from_bounds
from pyproj import Transformer
from PIL import Image, ImageDraw, ImageFont
ici = pathlib.Path(__file__).resolve().parent
pid, half, jours = int(sys.argv[1]), float(sys.argv[2]) if len(sys.argv) > 2 else 1500, int(sys.argv[3]) if len(sys.argv) > 3 else 20
src_js = (ici / "../../js/spots.js").read_text()
bloc = re.search(r"id: %d, name: \"([^\"]+)\".*?lat: ([\d.]+), lon: ([\d.]+)" % pid, src_js, re.S)
nom, lat0, lon0 = bloc.group(1), float(bloc.group(2)), float(bloc.group(3))
fin = dt.datetime.utcnow(); debut = fin - dt.timedelta(days=jours)
req = {"collections": ["sentinel-2-l2a"], "intersects": {"type": "Point", "coordinates": [lon0, lat0]},
       "datetime": f"{debut:%Y-%m-%dT00:00:00Z}/{fin:%Y-%m-%dT23:59:59Z}", "limit": 50}
out = subprocess.run(["curl", "-s", "-X", "POST", "https://earth-search.aws.element84.com/v1/search",
                      "-H", "Content-Type: application/json", "-d", json.dumps(req)], capture_output=True, text=True).stdout
scenes = sorted(json.loads(out)["features"], key=lambda f: f["properties"]["eo:cloud_cover"])
for f in sorted(scenes, key=lambda f: f["properties"]["datetime"]):
    print(f["properties"]["datetime"][:16], round(f["properties"]["eo:cloud_cover"]), "% nuages (toute la tuile)")
best = scenes[0]; date = best["properties"]["datetime"][:16]
tif = pathlib.Path("/tmp") / (best["id"] + "_TCI.tif")
if not tif.exists(): subprocess.run(["curl", "-s", "-o", str(tif), best["assets"]["visual"]["href"]], check=True)
with rasterio.open(tif) as s:
    tr = Transformer.from_crs("EPSG:4326", s.crs, always_xy=True); x0, y0 = tr.transform(lon0, lat0)
    w = from_bounds(x0 - half, y0 - half * 0.75, x0 + half, y0 + half * 0.75, s.transform)
    arr = s.read(window=w); wt = s.window_transform(w)
img = np.transpose(arr, (1, 2, 0)).astype(float); lo, hi = np.percentile(img, 2), np.percentile(img, 99.5)
im = Image.fromarray(np.clip((img - lo) / (hi - lo) * 255, 0, 255).astype(np.uint8))
k = max(1, int(900 / im.width)); im = im.resize((im.width * k, im.height * k), Image.NEAREST); d = ImageDraw.Draw(im)
try: font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
except OSError: font = ImageFont.load_default()
c, r = ~wt * tr.transform(lon0, lat0); d.ellipse([c*k-7, r*k-7, c*k+7, r*k+7], outline=(255, 60, 60), width=3)
d.rectangle([0, 0, im.width, 34], fill=(0, 0, 0)); d.text((8, 5), f"Poste {pid} {nom} - Sentinel-2 {date} UTC", fill="white", font=font)
dest = f"poste{pid}_{date[:10]}.png"; im.save(dest); print("écrit :", dest, "| scène", best["id"], round(best["properties"]["eo:cloud_cover"]), "% nuages")
