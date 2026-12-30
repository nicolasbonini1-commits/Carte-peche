# Sonde (30 déc. 2026) : le modèle côtier du Shom (HYCOM3D, ≈ 2 km) est-il accessible, à jour, et voit-il les fleuves ?
import urllib.request, datetime as dt, io, zipfile, gzip, os, re, json, time
UA = {"User-Agent": "Carte-peche (usage personnel)"}
def get(u, t=120):
    q = time.time()
    try:
        r = urllib.request.urlopen(urllib.request.Request(u, headers={**UA, "Origin": "https://nicolasbonini1-commits.github.io"}), timeout=t); b = r.read()
        print(r.status, len(b), round(time.time() - q, 1), "s", "CORS:", r.headers.get("access-control-allow-origin"), u[:170]); return b
    except Exception as e: print("ECHEC", e, u[:170]); return None
B = "https://services.data.shom.fr/telechargement/oceano/"
j0 = dt.date.today(); ok = None
for k in (-1, 0, 1, 2, 3, 4, 5):
    n = "HYDRODYN-SURF_HYCOM3D-SURF_R2000_MEDOCNORD_" + (j0 + dt.timedelta(k)).strftime("%Y%m%d")
    b = get(B + n + ".dl.zip")
    if b and k in (0, 4): ok = (n, b)
    if b and ok and ok[0] == n:
        try:
            z = zipfile.ZipFile(io.BytesIO(b)); print([(i.filename, i.file_size) for i in z.infolist()])
            f = [i for i in z.namelist() if ".nc" in i][0]; d = z.read(f); d = gzip.decompress(d) if f.endswith(".gz") else d
            open("/tmp/x.nc", "wb").write(d)
            import netCDF4, numpy as np
            D = netCDF4.Dataset("/tmp/x.nc"); print({a: str(D.getncattr(a))[:160] for a in D.ncattrs()})
            for v in D.variables.values(): print(v.name, v.dimensions, v.shape, v.dtype, getattr(v, "units", ""), getattr(v, "standard_name", getattr(v, "long_name", "")))
            lon = D.variables[[v for v in D.variables if v.lower().startswith("lon")][0]][:]; lat = D.variables[[v for v in D.variables if v.lower().startswith("lat")][0]][:]
            print("lon", lon.min(), lon.max(), "lat", lat.min(), lat.max(), "pas", float(np.diff(lon)[0]) if lon.ndim == 1 else "2D")
            uv = [v for v in D.variables if re.search(r"^(u|v)|vel|current|sal", v, re.I)]; print(uv)
            if lon.ndim == 1:
                I = np.where((lon > 4.2) & (lon < 5.0))[0]; J = np.where((lat > 43.2) & (lat < 43.6))[0]
                for v in uv:
                    a = np.ma.squeeze(D.variables[v][:]); print(v, a.shape)
                    if a.ndim == 3:
                        print("lon", np.round(lon[I], 2))
                        for j in J[::-1]: print(f"{lat[j]:.3f}", " ".join("  . " if np.ma.is_masked(q) else f"{float(q):4.1f}" if abs(float(q)) >= 9 else f"{float(q):4.2f}"[-5:] for q in a[8, j, I]))
        except Exception as e: print("LECTURE", repr(e))
c = get("https://services.data.shom.fr/ncwms2/wms?SERVICE=WMS&REQUEST=GetCapabilities&VERSION=1.3.0")
if c: t = c.decode("utf8", "ignore"); print(sorted(set(re.findall(r"<Name>([^<]*HYCOM3D-SURF[^<]*MED[^<]*)</Name>", t)))[:20])
h = "https://hubeau.eaufrance.fr/api/v2/hydrometrie/"
for co in ("13096", "13004", "30117", "30258", "30133", "34192", "34344"):
    b = get(h + f"referentiel/stations?code_commune_station={co}&format=json&size=50&fields=code_station,libelle_station,en_service,libelle_cours_eau")
    if b: print(co, [(x["code_station"], x["libelle_station"], x["en_service"]) for x in json.loads(b)["data"]])
b = get(h + "referentiel/stations?bbox=3.2,43.2,4.95,43.75&en_service=true&format=json&size=200&fields=code_station,libelle_station,longitude_station,latitude_station")
if b:
    for x in json.loads(b)["data"]: print(x)
