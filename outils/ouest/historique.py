#!/usr/bin/env python3
"""Relevés 2020 → aujourd'hui pour caler la couleur de l'eau des postes de l'ouest : débits Hérault et Orb (Hub'Eau),
météo ERA5 et houle era5_ocean aux zones S (Sète – Marseillan) et A (Agde – Valras). Mêmes API que l'essai turbidité."""
import json, sys, time, urllib.request, urllib.parse, datetime as dt
OUT = sys.argv[1]; HIER = (dt.date.today()-dt.timedelta(days=1)).isoformat()
def get(u):
    for k in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Carte-peche (usage perso)"}), timeout=300) as r: return json.loads(r.read())
        except Exception as e: print("échec", str(e)[:120], u[:110], flush=True); time.sleep(8*(k+1))
def hub(c, g, d):
    u = "https://hubeau.eaufrance.fr/api/v2/hydrometrie/obs_elab?"+urllib.parse.urlencode({"code_entite": c, "grandeur_hydro_elab": g, "date_debut_obs_elab": d, "size": 20000, "fields": "date_obs_elab,resultat_obs_elab"}); rows = []
    while u:
        j = get(u)
        if not j or "data" not in j: break
        rows += [[x["date_obs_elab"], x["resultat_obs_elab"]] for x in j["data"]]; u = j.get("next")
    return rows
deb = {n: {"station": c, "QmnJ": hub(c, "QmnJ", "2019-12-01"), "QmM": hub(c, "QmM", "1990-01-01")} for n, c in {"herault": "Y237002001", "orb_beziers": "Y258002002", "orb_thezan": "Y257002001"}.items()}
for n, d in deb.items(): print(n, len(d["QmnJ"]), "jours", d["QmnJ"][:1], d["QmnJ"][-1:], len(d["QmM"]), "mois")
json.dump(deb, open(OUT+"/debits_ouest.json", "w"))
Z = {"W": [43.44, 3.90], "S": [43.30, 3.62], "A": [43.25, 3.45]}
q = {"latitude": ",".join(str(v[0]) for v in Z.values()), "longitude": ",".join(str(v[1]) for v in Z.values()), "start_date": "2020-01-01", "end_date": HIER, "timezone": "Europe/Paris"}
m = get("https://archive-api.open-meteo.com/v1/archive?"+urllib.parse.urlencode({**q, "hourly": "wind_speed_10m,precipitation"}))
json.dump({"zones": list(Z), "data": m}, open(OUT+"/meteo_ouest.json", "w"))
h = get("https://marine-api.open-meteo.com/v1/marine?"+urllib.parse.urlencode({**q, "hourly": "wave_height,wave_direction", "models": "era5_ocean"}))
json.dump({"zones": list(Z), "modele": "era5_ocean", "data": h}, open(OUT+"/houle_ouest.json", "w"))
print("météo", type(m), "houle", type(h), [ (x["latitude"], x["longitude"]) for x in h] if isinstance(h, list) else h)
