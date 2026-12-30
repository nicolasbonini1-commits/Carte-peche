# Télécharge les sondes des levés du Shom utilisés en complément du laser (Licence Ouverte 2.0) → /tmp/w/lv/<levé>/<levé>/<levé>.xyz. Suite : complements.py et sondes.py.
import requests, os, py7zr
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry
S = requests.Session(); S.mount("https://", HTTPAdapter(max_retries=Retry(total=8, backoff_factor=1, status_forcelist=[429, 500, 502, 503, 504])))
for k, g in {"S201103500": "APRES_2005", "S198400900": "1970-1990", "S197501300": "1970-1990", "S195800500": "AVANT_1970"}.items():
    u = f"https://services.data.shom.fr/INSPIRE/telechargement/prepackageGroup/LEVES_BATHY_{g}_PACK_DL/prepackage/{k}"; d = f"/tmp/w/lv/{k}"
    for f in S.get(u, timeout=90).json()["downloadFiles"]:
        os.makedirs(d, exist_ok=True); o = f"{d}.7z"; open(o, "wb").write(S.get(f"{u}/file/{f['fileName']}", timeout=600).content); py7zr.SevenZipFile(o).extractall(d); print(k, os.path.getsize(o))
