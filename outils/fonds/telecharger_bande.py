# Télécharge toutes les grilles à 1 m de la côte, de Valras au Grand Rhône, pour la bande continue (30 déc. 2026). Suite : bande.py.
# Listes des dalles : https://services.data.shom.fr/INSPIRE/telechargement/prepackageGroup/<produit> → /tmp/w/r_<produit>. ≈ 80 dalles, ≈ 1,2 Go lus, 5 min.
import sys,os,re,json,time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lecture_shom import *;import py7zr
from concurrent.futures import ProcessPoolExecutor
LR,PA='L3D_MAR_LR_2014_2015_PACK_DL','LITTO3D_PACA_2015_PACK_DL'
def un(a):
    p,t=a;out=f'/tmp/w/mnt/{p}';os.makedirs(out,exist_ok=True)
    if os.path.exists(f'{out}/{t}.tout'):return f'{t} deja'
    for essai in range(3):
        try:
            t0=time.time();f=RF(url(p,t),size(p,t));z=py7zr.SevenZipFile(f)
            tg=[n for n in z.getnames() if n.endswith('.asc') and 'MNT5' not in n and re.search(r'_MNT_|MNT1m',n)]
            if tg:z.extract(path=out,targets=tg)
            open(f'{out}/{t}.tout','w').write('\n'.join(tg));return f'{p[:8]} {t} {len(tg)} grilles {f.dl/1e6:.0f} Mo {time.time()-t0:.0f} s'
        except Exception as e:r=repr(e)[:160]
    return f'{t} ERR {r}'
def noms(p):return sorted(x['prepackageName'] for x in json.load(open('/tmp/w/r_'+p))['prepackageResources'])
L=[(LR,t) for t in noms(LR) if int(t[:4])>=715]+[(PA,t) for t in noms(PA) if 805<=int(t[:4])<=850 and int(t[5:])<=6265]
print(len(L),'dalles',flush=True)
with ProcessPoolExecutor(5) as ex:
    for r in ex.map(un,L):print(r,flush=True)
print('FINI')
