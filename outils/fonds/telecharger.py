# Télécharge, dalle par dalle, seulement les grilles à 1 m utiles autour des postes (relevés laser du Shom, Licence Ouverte).
# Usage : python3 telecharger.py <produit> <rayon en m>   (produits : L3D_MAR_LR_2014_2015_PACK_DL, LITTO3D_PACA_2015_PACK_DL,
#   LITTO3D_LR_2009_PACK_DL ; L3D_MAR_LR_2011_PACK_DL s'appelle « MNS » dans l'archive : variable MOTIF).
# Astuce : l'archive d'une dalle pèse jusqu'à 1,5 Go ; on lit son sommaire puis les seuls morceaux utiles (3 à 15 Mo).
# Dossier de travail : /tmp/w (spots.json = export de js/spots.js, r_<produit> = liste des dalles). Paquets : py7zr, pyproj, requests, numpy.
import sys,json,os,time,re
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lecture_shom import *;import py7zr
from pyproj import Transformer
T=Transformer.from_crs(4326,2154,always_xy=True).transform
SP=json.load(open('/tmp/w/spots.json'))
prod,R=sys.argv[1],float(sys.argv[2])
need={}
for s in SP:
    pts=[(s['lat'],s['lon'])]+[(a['lat'],a['lon']) for a in s['autour']]
    for la,lo in pts:
        x,y=T(lo,la)
        for dx in(-R,0,R):
            for dy in(-R,0,R):
                X,Y=x+dx,y+dy;km=(int(X//1000),int(Y//1000)+1);t=f"{km[0]//5*5:04d}_{-(-km[1]//5)*5:04d}"
                need.setdefault(t,set()).add(f"{km[0]:04d}_{km[1]:04d}")
have={x['prepackageName'] for x in json.load(open('/tmp/w/r_'+prod))['prepackageResources']}
out=f'/tmp/w/mnt/{prod}';os.makedirs(out,exist_ok=True)
for t in sorted(need):
    if t not in have: print(t,'absent',sorted(need[t]),flush=True);continue
    if os.path.exists(f'{out}/{t}.ok'):continue
    t0=time.time()
    try:
        f=RF(url(prod,t),size(prod,t));z=py7zr.SevenZipFile(f)
        names=z.getnames()
        tg=[n for n in names if n.endswith('.asc') and re.search(os.environ.get('MOTIF',r'_MNT_|MNT1m|MNT_1m'),n) and any('_'+k+'_' in n for k in need[t]) and 'MNT5' not in n]
        if not tg: print(t,'rien',[n for n in names if n.endswith('.asc')][:3],flush=True)
        else: z.extract(path=f'{out}',targets=tg)
        open(f'{out}/{t}.ok','w').write('\n'.join(tg));print(t,len(tg),'/',len(need[t]),round(f.dl/1e6,1),'Mo',round(time.time()-t0),'s',flush=True)
    except Exception as e: print(t,'ERR',repr(e)[:200],flush=True)
