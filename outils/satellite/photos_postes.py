"""Photos satellite récentes de chaque poste, pour la fiche de l'appli (demande de Nico, 4 déc. 2026).

Lancé chaque jour par la tâche GitHub « photos » (.github/workflows/photos.yml) :
  python3 photos_postes.py <postes.json> <dossier précédent> <dossier de sortie> [jours=45] [ids=1,2,...]
- postes.json : liste {id, name, lat, lon, autour} tirée de js/spots.js ;
- dossier précédent : contenu actuel de la branche « photos » (photos.json + images), pour garder les photos déjà faites ;
- sortie : photos.json + une image JPEG par photo gardée (≈ 100 Ko), au plus PAR_POSTE par poste, les plus récentes.

Source : Sentinel-2 L2A (Copernicus, ESA), catalogue STAC « Earth Search » d'Element 84 sur AWS : gratuit, sans compte ni clé.
Image en couleurs naturelles (TCI, 10 m par pixel), passage vers 11 h 40 heure d'hiver.
Une photo n'est gardée que si le POSTE est dégagé : dans un carré de ±600 m autour du poste, la carte de classification
Sentinel-2 (SCL, 20 m) compte moins de 5 % de nuages, ombres de nuages ou cirrus (classes 3, 8, 9, 10) et moins de 5 % de
pixels sans donnée (bord de passage). Le pourcentage de nuages de toute l'image (110 km) ne sert pas : il est souvent
élevé alors que la côte est dégagée, ou l'inverse.
Même réglage de couleurs pour toutes les photos (pas d'étirement propre à chaque image), pour pouvoir comparer
la couleur de l'eau d'une date à l'autre. Couleur à l'œil = indication, pas une mesure de turbidité.
Variable S2_TELECHARGER=1 : télécharge les fichiers entiers au lieu de lire un morceau (essai derrière un proxy).
"""
import sys, os, json, re, subprocess, datetime as dt, pathlib, hashlib
import numpy as np, rasterio
from rasterio.windows import from_bounds
from pyproj import Transformer
from PIL import Image, ImageDraw

PAR_POSTE = 2            # photos gardées par poste
DEMI_X, DEMI_Y = 1500, 1125   # image de 3 km × 2,25 km centrée sur le poste
DEMI_NUAGE = 600         # carré de contrôle des nuages autour du poste
SEUIL_NUAGE, SEUIL_VIDE = 0.05, 0.05
NUAGE = (3, 8, 9, 10)    # SCL : ombre de nuage, nuage moyen, nuage dense, cirrus
STAC = "https://earth-search.aws.element84.com/v1/search"

def curl_json(url, body):
    out = subprocess.run(["curl", "-sS", "-m", "60", "--retry", "3", "--retry-delay", "10", "-X", "POST", url,
                          "-H", "Content-Type: application/json", "-d", json.dumps(body)], capture_output=True, text=True)
    return json.loads(out.stdout)

_cache = {}
def ouvrir(href):
    """Ouvre un COG distant (lecture d'un morceau seulement) ou, avec S2_TELECHARGER=1, le fichier entier téléchargé."""
    if os.environ.get("S2_TELECHARGER") == "1":
        f = pathlib.Path("/tmp/s2cache") / hashlib.md5(href.encode()).hexdigest()
        f.parent.mkdir(exist_ok=True)
        if not f.exists(): subprocess.run(["curl", "-sS", "-o", str(f), href], check=True)
        return rasterio.open(f)
    return rasterio.open(href)

def lire(href, lat, lon, dx, dy):
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_MAX_RETRY="3", GDAL_HTTP_RETRY_DELAY="5"), ouvrir(href) as s:
        tr = Transformer.from_crs("EPSG:4326", s.crs, always_xy=True)
        x, y = tr.transform(lon, lat)
        w = from_bounds(x - dx, y - dy, x + dx, y + dy, s.transform)
        a = s.read(window=w, boundless=True, fill_value=0)
        return a, s.window_transform(w), tr

def controle_nuages(scl_href, lat, lon):
    a, _, _ = lire(scl_href, lat, lon, DEMI_NUAGE, DEMI_NUAGE)
    a = a[0]; n = a.size
    vide = float((a == 0).sum()) / n
    nuage = float(np.isin(a, NUAGE).sum()) / max(1, (a != 0).sum())
    return nuage, vide

def image(tci_href, spot, date_txt, dest):
    a, wt, tr = lire(tci_href, spot["lat"], spot["lon"], DEMI_X, DEMI_Y)
    img = np.transpose(a, (1, 2, 0)).astype(float)
    img = np.clip((img - 10) * 1.35, 0, 255).astype(np.uint8)   # réglage fixe, identique pour toutes les photos
    im = Image.fromarray(img)
    k = 3; im = im.resize((im.width * k, im.height * k), Image.NEAREST)
    d = ImageDraw.Draw(im)
    def rond(lat, lon, coul, r):
        c, l = ~wt * tr.transform(lon, lat); c, l = c * k, l * k
        d.ellipse([c - r, l - r, c + r, l + r], outline=coul, width=3)
    for p in spot.get("autour") or []: rond(p["lat"], p["lon"], (255, 220, 0), 6)
    rond(spot["lat"], spot["lon"], (255, 60, 60), 9)
    d.rectangle([0, im.height - 22, im.width, im.height], fill=(0, 0, 0))
    d.text((6, im.height - 18), f"Poste {spot['id']} - Sentinel-2 {date_txt} - contient des donnees Copernicus Sentinel modifiees", fill=(255, 255, 255))
    im.save(dest, "JPEG", quality=82, optimize=True)

def main():
    postes = json.load(open(sys.argv[1]))
    avant, sortie = pathlib.Path(sys.argv[2]), pathlib.Path(sys.argv[3])
    jours = int(sys.argv[4]) if len(sys.argv) > 4 else 45
    seuls = set(int(x) for x in sys.argv[5].split(",")) if len(sys.argv) > 5 and sys.argv[5] else None
    sortie.mkdir(parents=True, exist_ok=True)
    try: ancien = json.load(open(avant / "photos.json"))["postes"]
    except Exception: ancien = {}
    fin = dt.datetime.now(dt.timezone.utc); debut = fin - dt.timedelta(days=jours)
    res, journal = {}, []
    for sp in postes:
        sid = str(sp["id"])
        gardees = [p for p in ancien.get(sid, []) if (avant / p["fichier"]).exists()]
        if seuls is not None and sp["id"] not in seuls:
            res[sid] = gardees; continue
        deja = {p["scene"] for p in gardees}
        try:
            r = curl_json(STAC, {"collections": ["sentinel-2-l2a"], "intersects": {"type": "Point", "coordinates": [sp["lon"], sp["lat"]]},
                                 "datetime": f"{debut:%Y-%m-%dT%H:%M:%SZ}/{fin:%Y-%m-%dT%H:%M:%SZ}", "limit": 100})
            scenes = sorted(r.get("features", []), key=lambda f: f["properties"]["datetime"], reverse=True)
        except Exception as e:
            journal.append(f"poste {sid} : catalogue injoignable ({e}) : photos précédentes gardées"); res[sid] = gardees; continue
        nouvelles, jours_vus = [], set()
        for f in scenes:
            date = f["properties"]["datetime"]
            # assez de photos plus récentes que cette scène (nouvelles + déjà gardées) : inutile de remonter plus loin
            if len(nouvelles) + sum(1 for g in gardees if g["date"] > date) >= PAR_POSTE: break
            if f["id"] in deja or date[:10] in jours_vus or any(g["date"][:10] == date[:10] for g in gardees): continue
            try:
                nuage, vide = controle_nuages(f["assets"]["scl"]["href"], sp["lat"], sp["lon"])
            except Exception as e:
                journal.append(f"poste {sid} {date[:16]} : SCL illisible ({str(e)[:80]})"); continue
            ligne = f"poste {sid} {date[:16]} : nuages au poste {nuage:.0%}, sans donnée {vide:.0%}"
            if nuage >= SEUIL_NUAGE or vide >= SEUIL_VIDE:
                journal.append(ligne + " → écartée"); continue
            jours_vus.add(date[:10])
            nom = f"p{sid}_{date[:10]}_{date[11:13]}{date[14:16]}.jpg"
            try:
                image(f["assets"]["visual"]["href"], sp, date[:16].replace("T", " ") + " UTC", sortie / nom)
            except Exception as e:
                journal.append(ligne + f" → image ratée ({str(e)[:80]})"); continue
            journal.append(ligne + " → gardée")
            nouvelles.append({"date": date, "fichier": nom, "nuages_poste": round(nuage * 100), "nuages_image": round(f["properties"].get("eo:cloud_cover", -1)), "scene": f["id"]})
        tout = sorted(nouvelles + gardees, key=lambda p: p["date"], reverse=True)[:PAR_POSTE]
        for p in tout:
            if not (sortie / p["fichier"]).exists(): (sortie / p["fichier"]).write_bytes((avant / p["fichier"]).read_bytes())
        res[sid] = tout
    json.dump({"genere": fin.isoformat(timespec="minutes"), "source": "Copernicus Sentinel-2 L2A (ESA), catalogue Earth Search (Element 84, AWS)",
               "regle": f"poste dégagé : < {SEUIL_NUAGE:.0%} de nuages et < {SEUIL_VIDE:.0%} sans donnée à ±{DEMI_NUAGE} m ; {PAR_POSTE} photos max par poste",
               "postes": res}, open(sortie / "photos.json", "w"), ensure_ascii=False, indent=1)
    (sortie / "journal.txt").write_text("\n".join(journal) + "\n")
    print("\n".join(journal))
    print({k: len(v) for k, v in res.items()})

if __name__ == "__main__":
    main()
