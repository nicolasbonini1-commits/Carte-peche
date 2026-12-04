"""Débit du Rhône à Tarascon (V720001002) : 7 derniers jours (horaire) comparés à la médiane des débits moyens de décembre depuis 1990 (QmM).
Mêmes requêtes que js/app.js. Source : Hub'Eau, hydrométrie (Licence Ouverte). Sortie : /tmp/out/rhone.json."""
import json, statistics, urllib.request, datetime as dt, os
os.makedirs("/tmp/out", exist_ok=True)
S = "V720001002"; G = lambda u: json.loads(urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Carte-peche"}), timeout=60).read())
since = (dt.datetime.utcnow() - dt.timedelta(days=7)).strftime("%Y-%m-%dT%H:%M:%SZ")
tr = G(f"https://hubeau.eaufrance.fr/api/v2/hydrometrie/observations_tr?code_entite={S}&grandeur_hydro=Q&timestep=60&date_debut_obs={since}&size=500&fields=date_obs,resultat_obs")["data"]
el = G(f"https://hubeau.eaufrance.fr/api/v2/hydrometrie/obs_elab?code_entite={S}&grandeur_hydro_elab=QmM&date_debut_obs_elab=1990-01-01&size=1000&fields=date_obs_elab,resultat_obs_elab")["data"]
dec = [x["resultat_obs_elab"] / 1000 for x in el if x["date_obs_elab"][5:7] == "12" and x["resultat_obs_elab"] is not None]
tr.sort(key=lambda x: x["date_obs"])
par_jour = {}
for x in tr: par_jour.setdefault(x["date_obs"][:10], []).append(x["resultat_obs"] / 1000)
med = statistics.median(dec)
r = {"station": S, "unite": "m3/s", "mediane_decembre": round(med), "n_decembres": len(dec), "min_dec": round(min(dec)), "max_dec": round(max(dec)),
     "par_jour": {k: {"moy": round(sum(v) / len(v)), "max": round(max(v)), "ratio_mediane": round(sum(v) / len(v) / med, 2)} for k, v in par_jour.items()},
     "dernier": {"t": tr[-1]["date_obs"], "q": round(tr[-1]["resultat_obs"] / 1000)} if tr else None}
json.dump(r, open("/tmp/out/rhone.json", "w"), indent=1); print(json.dumps(r, indent=1))
