# Relevé OSM des chenaux (axe des cours d'eau et plans d'eau) autour des embouchures, pour placer les flèches des fleuves et des graus.
import urllib.request, urllib.parse, json, time
P = {1:(43.4500,4.3977),6:(43.5347,4.1322),8:(43.5529,4.0991),12:(43.5260,3.9345),13:(43.5180,3.9152),16:(43.4303,3.7775),23:(43.3180,3.5600),26:(43.2804,3.4428),27:(43.2456,3.2995),29:(43.3309,4.8385),11:(43.5399,3.9772)}
q = "[out:json][timeout:120];(" + "".join(f'way["waterway"~"river|canal|fairway|stream"](around:1500,{a},{b});way["natural"="water"](around:900,{a},{b});relation["natural"="water"](around:300,{a},{b});' for a, b in P.values()) + ");out geom tags;"
for k in range(4):
    for s in ("https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter"):
        try:
            r = urllib.request.urlopen(urllib.request.Request(s, data=urllib.parse.urlencode({"data": q}).encode(), headers={"User-Agent": "Carte-peche (usage personnel)"}), timeout=150).read()
            d = json.loads(r); print(s, len(d["elements"]))
            if d["elements"]: open("/tmp/out/osm.json", "w").write(json.dumps(d)); raise SystemExit
        except SystemExit: raise
        except Exception as e: print(s, e)
    time.sleep(20)
