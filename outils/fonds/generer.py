# Fabrique js/fonds.js (profondeurs à portée de lancer, relief, stabilité) et fonds/p<id>.png (grille de profondeur pour la vue « Relief »).
# Demande de Nico, 30 déc. 2026 : appliquer à tous les postes la méthode « Fonds à portée de lancer » de la page Notion « Postes à loup à l'aveugle ».
# Source : Shom, Litto3D partie maritime Languedoc-Roussillon 2014-2015 (postes 1 à 28) et Litto3D PACA (vols de 2013, poste 29) ;
# comparés aux relevés 2009 et 2011. Altitudes IGN69 ; précision verticale annoncée à 95 % : 30 à 50 cm (notice du produit, V. 20160326).
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from grille import *
import warnings,math;warnings.filterwarnings('ignore')
from PIL import Image
from scipy.ndimage import gaussian_filter
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..')
S=json.load(open('/tmp/w/spots.json'));A,B,D,E=list(IDX);DS=(10,20,30,45,60)
# Date des vols (notice Shom) : Port Camargue → Saintes et Agde → Sète : oct. 2014 ; Sète → Port Camargue et Port-la-Nouvelle → Agde : sept. 2015.
VOL={1:'oct. 2014',2:'oct. 2014',3:'oct. 2014',4:'oct. 2014',5:'oct. 2014',21:'oct. 2014',22:'oct. 2014',23:'oct. 2014',24:'oct. 2014',25:'oct. 2014',29:'2013'}
SANS={17:"le relevé (2013) montre une lagune à cet endroit : la côte a bougé depuis",19:"l'étang du Ponant n'a pas été mesuré",20:"l'étang du Ponant n'a pas été mesuré",28:"l'étang de Thau n'a pas été mesuré ici"}
# Reliefs déjà relevés à la main dans la page Notion (30 déc.), recontrôlés ici sur les mêmes grilles
VISER={1:dict(t="creux entre les deux brise-lames",z=4.9,lat=43.44686,lon=4.40275,avant="4,5 m en 2009, 4,0 en 2011"),
 8:dict(t="chenal collé à la jetée, côté passe",z=2.8,lat=43.55372,lon=4.09958,avant="2,4 m en 2011"),
 13:dict(t="fosse contre la jetée ouest, côté mer",z=4.2,lat=43.51827,lon=3.91436,avant="3,9 m en 2009, 1,9 à 3,2 en 2011 : pas stable")}
SANS_2009={8,18} # passe des Abîmes et chenal du Ponant : pas mesurés en 2009 (valeurs de remplissage autour)
REF={1:0} # poste 1 = milieu de l'embouchure : on mesure depuis la pointe de la digue (1er point « autour »), là où on pêche
def eau(P,la,lo,sea):
    pr=prof(P,la,lo,sea,np.arange(0,200))
    for i in range(0,170):
        s=pr[i:i+10]
        if np.isfinite(s).all() and (s<-0.3).all():return i
def med(p,la,lo,sea,w,d):
    v=np.concatenate([prof(p,la,lo,sea+a,[w+d-2,w+d,w+d+2]) for a in(-20,-10,0,10,20)])
    return None if np.isfinite(v).sum()<8 else round(-float(np.nanmedian(v)),1)
def plat(p,la,lo,sea,w): # valeur de remplissage (eau non mesurée) : le profil brut ne varie pas du tout
    v=prof(p,la,lo,sea,w+np.arange(8,40));return np.isfinite(v).sum()<10 or np.nanstd(v)<0.02
def serie(p,la,lo,sea,w):
    o=[]
    if plat(p,la,lo,sea,w):return o
    for d in DS:
        z=med(p,la,lo,sea,w,d)
        if z is None or z<=0.1:break   # autre jetée ou plage en face : on s'arrête
        o.append(z)
    return o
def creux(P,la,lo,sea,w,pr):
    x,y=T(lo,la);best=None
    for a in range(-80,81,4):
        az=math.radians(sea+a)
        for d in range(6,62,2):
            r=(w if abs(a)<30 else 0)+d;X=x+math.sin(az)*r;Y=y+math.cos(az)*r
            g=val(P,[X+i for i in(-1,0,1)]*3,[Y+j for j in(-1,0,1) for _ in range(3)])
            if np.isfinite(g).sum()<9:continue
            z=float(-g.mean());ref=float(np.interp(d,DS[:len(pr)],pr))
            if z-ref>=0.6 and(best is None or z>best[0]+.05):best=(z,X,Y,d)
    if not best:return None
    lo2,la2=TI(best[1],best[2]);z=lambda p:(lambda v:None if not np.isfinite(v) else round(-v,1))(float(np.nanmean(val(p,[best[1]-2,best[1],best[1]+2],[best[2]]*3))))
    dist=math.hypot(best[1]-x,best[2]-y);cap=(math.degrees(math.atan2(best[1]-x,best[2]-y))+360)%360
    return dict(z=round(best[0],1),lat=round(la2,5),lon=round(lo2,5),m=round(dist),cap=round(cap),avant={k:v for k,v in(('2009',z(E)),('2011',z(D))) if v is not None and v>0})
def grille_png(sid,P,la,lo,sea):
    # 400 x 400 points de 1,5 m, alignés sur la projection de la carte ; valeur 0 = pas de mesure, 255 = terre, 254 = ouvrage ou roche émergé
    # (terre à plus de 0,6 m avec une pente d'au moins 35 % à moins de 4 m : digue, épi, jetée, falaise), sinon (v-1) x 5 cm de fond
    M=Transformer.from_crs(4326,3857,always_xy=True);MI=Transformer.from_crs(3857,2154,always_xy=True);ML=Transformer.from_crs(3857,4326,always_xy=True)
    k=1/math.cos(math.radians(la));cx,cy=M.transform(lo,la);cx+=math.sin(math.radians(sea))*80*k;cy+=math.cos(math.radians(sea))*80*k;p=1.5*k;n=400
    X=cx+(np.arange(n)-n/2+.5)*p;Y=cy-(np.arange(n)-n/2+.5)*p;gx,gy=np.meshgrid(X,Y);lx,ly=MI.transform(gx,gy);z=val(P,lx,ly)
    ok=np.isfinite(z);f=np.where(ok,z,0);w=gaussian_filter(ok.astype(float),1);z2=np.where(ok,gaussian_filter(f,1)/np.maximum(w,1e-6),np.nan)
    v=np.zeros((n,n),'uint8');v[ok]=np.clip(np.round(-z2[ok]/.05)+1,1,253);v[ok&(z2>0)]=255
    from scipy.ndimage import maximum_filter
    gy,gx=np.gradient(np.where(ok,z,0),1.5);raide=maximum_filter(np.hypot(gx,gy)*ok,5)>=0.35;v[ok&(z>0.6)&raide]=254
    Image.fromarray(v,'L').save(f'{R}/fonds/p{sid}.png',optimize=True)
    w1,s1=ML.transform(cx-n/2*p,cy-n/2*p);e1,n1=ML.transform(cx+n/2*p,cy+n/2*p);return [round(q,6) for q in(s1,w1,n1,e1)],round(float((v>0).mean()),2)
out={}
for s in S:
    i=s['id']
    if i in SANS:out[i]=dict(sans=SANS[i]);continue
    pt=s['autour'][REF[i]] if i in REF else s;la,lo,sea=pt['lat'],pt['lon'],s['seaward'];P=B if i==29 else A
    w=eau(P,la,lo,sea)
    if w is None:out[i]=dict(sans="pas de mesure utilisable");print(i,'RIEN');continue
    p=serie(P,la,lo,sea,w);h={n:serie(q,la,lo,sea,w) for n,q in(('2009',E),('2011',D)) if not(n=='2009' and i in SANS_2009)}
    e=[abs(a-b) for q in h.values() for a,b in list(zip(q,p))[1:]]   # écarts à 20-60 m entre relevés
    o=dict(vol=VOL.get(i,'sept. 2015'),p=p);
    if len(p)<5:o['stop']=True
    if i in REF:o['ref']=pt['name']
    if i in VISER:o['viser']=VISER[i]
    c=creux(P,la,lo,sea,w,p)
    if c and i in SANS_2009:c['avant'].pop('2009',None)
    if c:o['creux']=c
    if e:o['ecart']=round(max(e),1);o['ans']=[n for n,q in h.items() if len(q)>1]
    o['pt']=[la,lo]
    o['g'],cov=grille_png(i,P,la,lo,sea)
    au=[]
    for a in s['autour']:
        if a['lat']==la:continue
        q=eau(P,a['lat'],a['lon'],sea);z=serie(P,a['lat'],a['lon'],sea,q) if q is not None else []
        au.append([a['name'],z[2] if len(z)>2 else None])
    if au:o['autour']=au
    out[i]=o;print(i,s['name'][:28],'eau à',w,'m',p,'écart',o.get('ecart'),h,c,'couv',cov)
js="// Fonds à portée de lancer, poste par poste. FICHIER FABRIQUÉ par outils/fonds/generer.py (30 déc. 2026) : ne pas modifier à la main.\n// p = profondeur médiane (m) à 10, 20, 30, 45 et 60 m du bord de l'eau, face au large (±20°) ; stop = un ouvrage ou la terre coupe la suite.\n// creux = point nettement plus profond (≥ 0,6 m) à portée ; avant = profondeur au même point en 2009 et 2011 ; ecart = plus grand écart entre relevés à 20-60 m.\n// g = coins de fonds/p<id>.png [S, O, N, E]. Source : Shom, Litto3D (Licence Ouverte), altitudes IGN69, ± 30 à 50 cm. [M]\nwindow.FONDS = {\n"+",\n".join(f"  {k}: {json.dumps(v,ensure_ascii=False)}" for k,v in out.items())+"\n};\n"
open(f'{R}/js/fonds.js','w').write(js)
