"""Vue large de toute la côte par VIIRS, en complément des photos Sentinel-2 (demande de Nico, 30 déc. 2026).

Lancé chaque jour par la tâche « photos », après photos_postes.py :
  python3 vue_large.py <postes.json> <dossier précédent> <dossier de sortie>
Ajoute « large » à photos.json et range une image par jour gardé (large_AAAA-MM-JJ_N2x_xxxxxx.jpg). Si le service ne répond
pas, les images d'avant sont gardées ; en cas de panne, photos.json reste tel que photos_postes.py l'a écrit.

Source : NASA GIBS, sans compte ni clé, couches « VIIRS CorrectedReflectance TrueColor » de NOAA-20 et NOAA-21 (375 m),
passages en début d'après-midi, tous les jours. Montre les panaches et l'eau chargée au large, pas une digue ni un chenal.
Un poste est « visible » si moins de 20 % du cercle de 4 km autour de lui est clair (plus sombre des trois couleurs > 85 sur
255 : nuage ou voile). Réglé sur 17 jours où Sentinel-2 donne la vérité (26 nov. - 29 déc. 2026), 650 cas ; les désaccords
viennent surtout de nuages qui ont bougé entre les deux passages (détail : chantiers/7-photos-satellite.md).
Un jour est gardé si la moitié des postes au moins est visible ; du même jour, l'image la plus dégagée des deux satellites.
L'appli choisit pour chaque poste l'image la plus récente et une image antérieure où ce poste est visible.
"""
import sys, json, io, time, hashlib, pathlib, subprocess, datetime as dt
import numpy as np
from PIL import Image

BORNES = (3.2, 43.15, 4.95, 43.65)       # ouest, sud, est, nord : de Valras au Grand Rhône
LARGEUR, HAUTEUR = 1400, 550             # ≈ 100 m par pixel, même échelle dans les deux sens
RAYON_KM, CLAIR, PART_MAX = 4, 85, 0.20
PART_POSTES, AGE_MAX_JOURS = 0.5, 5
ECLAIRCIR = 1.6                          # réglage fixe, le même pour toutes les images, pour pouvoir les comparer
SATELLITES = {"N21": ("NOAA-21", "VIIRS_NOAA21_CorrectedReflectance_TrueColor"), "N20": ("NOAA-20", "VIIRS_NOAA20_CorrectedReflectance_TrueColor")}
GIBS = "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi"

def demander(couche, jour):
    url = (f"{GIBS}?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS={couche}&STYLES=&SRS=EPSG:4326&BBOX={','.join(map(str, BORNES))}"
           f"&WIDTH={LARGEUR}&HEIGHT={HAUTEUR}&FORMAT=image/jpeg&TIME={jour}")
    for essai in range(3):
        b = subprocess.run(["curl", "-sS", "-m", "60", "-A", "Carte-peche (usage perso)", url], capture_output=True).stdout
        try: return Image.open(io.BytesIO(b)).convert("RGB")
        except Exception: time.sleep(5)
    return None

def visibles(im, postes):
    a = np.asarray(im).astype(int); yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    o, s, e, n = BORNES; r = RAYON_KM * 1000 / ((n - s) * 111200 / a.shape[0]); ok = []
    for p in postes:
        x, y = (p["lon"] - o) / (e - o) * a.shape[1], (n - p["lat"]) / (n - s) * a.shape[0]
        px = a[(xx - x) ** 2 + (yy - y) ** 2 <= r * r]
        clair, vide = float((px.min(-1) > CLAIR).mean()), float((px.sum(-1) < 6).mean())
        if clair <= PART_MAX and vide < 0.05: ok.append(p["id"])
    return ok

def main():
    postes, avant, sortie = json.load(open(sys.argv[1])), pathlib.Path(sys.argv[2]), pathlib.Path(sys.argv[3])
    try: ancien = {p["date"]: p for p in json.load(open(avant / "photos.json")).get("large", []) if (avant / p["fichier"]).exists()}
    except Exception: ancien = {}
    auj = dt.datetime.now(dt.timezone.utc).date(); liste, journal = [], []
    for k in range(AGE_MAX_JOURS + 1):
        jour = (auj - dt.timedelta(days=k)).isoformat(); vues, muets = [], 0
        for code, (nom, couche) in SATELLITES.items():
            im = demander(couche, jour)
            if im is None: muets += 1; journal.append(f"vue large {jour} {nom} : pas de réponse"); continue
            v = visibles(im, postes); vues.append((len(v), code, nom, im, v))
            journal.append(f"vue large {jour} {nom} : {len(v)}/{len(postes)} postes visibles")
        vues.sort(key=lambda t: -t[0])
        if vues and vues[0][0] >= PART_POSTES * len(postes):
            _, code, nom, im, v = vues[0]
            im = im.point(lambda c: min(255, int(c * ECLAIRCIR))); b = io.BytesIO(); im.save(b, "JPEG", quality=84, optimize=True)
            # Empreinte dans le nom : l'appli garde une image pour toujours, une image complétée plus tard doit changer de nom.
            f = f"large_{jour}_{code}_{hashlib.md5(b.getvalue()).hexdigest()[:6]}.jpg"
            (sortie / f).write_bytes(b.getvalue()); liste.append({"date": jour, "fichier": f, "satellite": nom, "visibles": v})
        elif muets and jour in ancien:
            p = ancien[jour]; (sortie / p["fichier"]).write_bytes((avant / p["fichier"]).read_bytes()); liste.append(p)
            journal.append(f"vue large {jour} : image précédente gardée")
    d = json.load(open(sortie / "photos.json")); d["large"], d["large_bornes"] = liste, BORNES
    json.dump(d, open(sortie / "photos.json", "w"), ensure_ascii=False, indent=1)
    with open(sortie / "journal.txt", "a") as j: j.write("\n".join(journal) + "\n")
    print("\n".join(journal)); print([(p["date"], p["satellite"], len(p["visibles"])) for p in liste])

if __name__ == "__main__":
    main()
