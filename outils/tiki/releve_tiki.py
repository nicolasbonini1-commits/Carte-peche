"""Relevé OSM + profondeur EMODnet + photo aérienne Esri autour du Tiki (poste 1, rive est du Petit Rhône).
But : sourcer la « digue du Tiki » et le « ponton du Tiki » (conseils T1) au lieu de les estimer.
Point de départ : repère placé par Nico le 4 déc. 2026 (43.450841, 4.398363). Sortie : /tmp/sortie."""
import json, math, os, time, urllib.parse, urllib.request
from PIL import Image, ImageDraw

C = (43.4495, 4.3995)          # centre de la recherche (entre le Tiki et l'embouchure)
NICO = (43.450841, 4.398363)
R = 700                          # rayon de recherche (m)
OUT = "/tmp/sortie"; os.makedirs(OUT, exist_ok=True)
UA = {"User-Agent": "Carte-peche (usage perso) github.com/nicolasbonini1-commits/Carte-peche"}
SERV = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter",
        "https://overpass.kumi.systems/api/interpreter"]

def get(url, data=None, t=90):
    req = urllib.request.Request(url, data=data, headers=UA)
    with urllib.request.urlopen(req, timeout=t) as r: return r.read()

q = f"""[out:json][timeout:60];
(
  nwr(around:{R},{C[0]},{C[1]})[man_made~"^(pier|groyne|breakwater|quay|jetty)$"];
  nwr(around:{R},{C[0]},{C[1]})[leisure~"^(fishing|slipway|marina)$"];
  nwr(around:{R},{C[0]},{C[1]})[amenity~"^(ferry_terminal|parking|restaurant)$"];
  nwr(around:{R},{C[0]},{C[1]})[name~"tiki",i];
  nwr(around:{R},{C[0]},{C[1]})[waterway~"^(dock|boatyard)$"];
  way(around:250,{C[0]},{C[1]})[highway];
  way(around:{R},{C[0]},{C[1]})[natural~"^(coastline|water)$"];
  way(around:{R},{C[0]},{C[1]})[waterway=riverbank];
);
out tags geom;"""
journal = []; osm = None
for s in SERV:
    for essai in range(2):
        t0 = time.time()
        try:
            osm = json.loads(get(s, urllib.parse.urlencode({"data": q}).encode(), 120))
            journal.append(f"{s} essai {essai+1} : OK en {time.time()-t0:.1f} s, {len(osm['elements'])} éléments"); break
        except Exception as e:
            journal.append(f"{s} essai {essai+1} : {e} ({time.time()-t0:.1f} s)"); time.sleep(10)
    if osm: break
if not osm: osm = {"elements": []}

def m(a, b): return math.hypot((a[0]-b[0])*111195, (a[1]-b[1])*111195*math.cos(math.radians(a[0])))
def pts(e):
    if "lat" in e: return [(e["lat"], e["lon"])]
    if "geometry" in e: return [(g["lat"], g["lon"]) for g in e["geometry"] if g]
    if "members" in e: return [(g["lat"], g["lon"]) for mb in e["members"] for g in (mb.get("geometry") or []) if g]
    return []

def depth(lat, lon):
    try:
        d = json.loads(get(f"https://rest.emodnet-bathymetry.eu/depth_sample?geom=POINT({lon:.5f}%20{lat:.5f})", t=30))
        return d.get("avg")
    except Exception as e: return f"erreur {e}"

resume = []
for e in osm["elements"]:
    t = e.get("tags", {}); P = pts(e)
    if not P: continue
    interessant = any(k in t for k in ("man_made", "leisure", "amenity")) or "tiki" in json.dumps(t).lower()
    item = {"osm": f"{e['type']}/{e['id']}", "tags": t, "n_points": len(P),
            "plus_pres_du_repere_m": round(min(m(NICO, p) for p in P)),
            "debut": P[0], "fin": P[-1]}
    if len(P) > 1: item["longueur_m"] = round(sum(m(P[i], P[i+1]) for i in range(len(P)-1)))
    if interessant:
        item["profondeur_debut"] = depth(*P[0]); item["profondeur_fin"] = depth(*P[-1])
        resume.append(item)
resume.sort(key=lambda x: x["plus_pres_du_repere_m"])
json.dump({"date": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "repere_nico": NICO, "centre": C, "rayon_m": R,
           "sources": {"osm": "© contributeurs OpenStreetMap (ODbL), via Overpass", "profondeur": "EMODnet Bathymetry depth_sample (maille ~115 m)",
                       "photo": "Esri World Imagery"}, "journal": journal, "ouvrages": resume},
          open(f"{OUT}/tiki.json", "w"), ensure_ascii=False, indent=1)
json.dump(osm, open(f"{OUT}/tiki_osm_brut.json", "w"))

# Photo aérienne Esri + tracés OSM (pontons/digues en rouge, pêche en jaune, repère de Nico en cyan, route en blanc fin)

lat0, lon0, lat1, lon1 = 43.4455, 4.3940, 43.4530, 4.4055
W, H = 1400, int(1400 * (lat1-lat0) / ((lon1-lon0)*math.cos(math.radians(43.45))))
url = ("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?"
       f"bbox={lon0},{lat0},{lon1},{lat1}&bboxSR=4326&imageSR=4326&size={W},{H}&format=jpg&f=image")
try:
    open("/tmp/esri.jpg", "wb").write(get(url, t=60)); im = Image.open("/tmp/esri.jpg").convert("RGB"); journal.append("Esri OK")
except Exception as e:
    im = Image.new("RGB", (W, H), (40, 40, 40)); journal.append(f"Esri : {e}")
W, H = im.size
dr = ImageDraw.Draw(im)
def xy(p): return ((p[1]-lon0)/(lon1-lon0)*W, (lat1-p[0])/(lat1-lat0)*H)
for e in osm["elements"]:
    t = e.get("tags", {}); P = [xy(p) for p in pts(e)]
    if not P: continue
    if t.get("man_made") in ("pier", "groyne", "breakwater", "quay", "jetty"): col, w = (255, 40, 40), 5
    elif t.get("leisure") in ("fishing", "slipway"): col, w = (255, 230, 0), 5
    elif "highway" in t: col, w = (255, 255, 255), 1
    else: continue
    if len(P) == 1: dr.ellipse([P[0][0]-9, P[0][1]-9, P[0][0]+9, P[0][1]+9], outline=col, width=4)
    else: dr.line(P, fill=col, width=w)
    lab = (t.get("man_made") or t.get("leisure") or "") + (" " + t["name"] if "name" in t else "")
    if lab.strip() and "highway" not in t: dr.text((P[-1][0]+8, P[-1][1]-8), f"{lab} ({e['type'][0]}{e['id']})", fill=col)
x, y = xy(NICO); dr.ellipse([x-11, y-11, x+11, y+11], outline=(0, 255, 255), width=4); dr.text((x+14, y-6), "repère Nico", fill=(0, 255, 255))
# échelle 100 m
px = 100 / (111195*math.cos(math.radians(43.45))) / (lon1-lon0) * W
dr.line([(30, H-30), (30+px, H-30)], fill=(255, 255, 255), width=4); dr.text((30, H-50), "100 m", fill=(255, 255, 255))
dr.text((30, 20), "Esri World Imagery ; tracés © contributeurs OpenStreetMap", fill=(255, 255, 255))
im.save(f"{OUT}/tiki_sat.jpg", quality=88)
json.dump(journal, open(f"{OUT}/journal.json", "w"), ensure_ascii=False, indent=1)
print("\n".join(journal)); print(json.dumps(resume, ensure_ascii=False)[:4000])
