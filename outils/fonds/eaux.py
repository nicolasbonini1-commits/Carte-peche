# Chenaux, ports, fleuves et étangs près des postes (31 déc. 2026, demandes de Nico : distance du bord au toucher ; zones des chenaux pas identifiées).
# Entrée : BD TOPO de l'IGN, « surface_hydrographique » (service WFS de la Géoplateforme, Licence Ouverte 2.0), précision annoncée 2,5 m.
# Sortie : fonds/e1/<z>/<x>_<y>.webp (256 x 256, un octet par point) + js/eaux.js (noms, liste des carreaux).
#   0 = ce n'est pas un plan d'eau de l'IGN (terre, ou mer), 1 = autre eau sans nom ici, 2 et plus = numéro dans EAUX.noms.
# Ces carreaux ne donnent AUCUNE profondeur : ils disent où il y a de l'eau, pour la marquer « pas mesurée » quand aucun relevé ne la couvre.
# Usage : python3 outils/fonds/eaux.py [dossier de travail]
import json,math,os,sys,time,shutil,subprocess,urllib.request,urllib.parse,numpy as np,shapely
from shapely.geometry import shape,Point
from PIL import Image
from pyproj import Transformer
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..');W=sys.argv[1] if len(sys.argv)>1 else '/tmp/w';OUT=f'{R}/fonds/e1'
os.makedirs(W,exist_ok=True)
ZONES=[(3.24,43.20,3.60,43.36),(3.60,43.30,3.86,43.50),(3.86,43.48,4.16,43.60),(4.08,43.42,4.46,43.58),(4.78,43.30,4.92,43.42)]
# Fin de l'identifiant IGN -> nom. Noms : BD TOPO (toponymie, cours d'eau) ; « chenal sud » : nom d'usage de la fiche du poste 5.
NOMS={'18322893':'Petit Rhône','48797406':'Canal des Launes','03561303':'Port Gardian','03561299':'Chenal sud de Port Camargue','03561301':'Port Camargue','03561300':'Chenal du Grau-du-Roi',
 '03561302':'Port du Grau-du-Roi','19758091':'Chenal maritime','27504867':"Plan d'eau du Vidourle",'88881189':'Vidourle','03561298':'Port de La Grande Motte','03561297':'Port de Carnon','44406152':'Lez',
 '03561296':'Port de Palavas','03561295':'Port de Frontignan','44406947':'Canal de Sète','03561294':'Port de Sète','44406984':'Canal des Quilles','03561293':'Canal des Quilles','03561292':'Port de Marseillan-Plage',
 '44407470':'Canal de Pisse-Saumes','03561290':"Port du Cap d'Agde",'44210217':'Hérault','44408121':'Orb','44210355':'Port de Valras','48797408':'Grand Rhône',
 '18322892':'Petit Rhône','18322894':'Petit Rhône','05402176':'Vidourle ou canal du Rhône à Sète', # 1re ligne : bords du lit sans axe IGN ; 05402176 : un seul contour IGN pour les deux
 **{i:'Canal du Rhône à Sète' for i in('44406018','44622463','44406207','44406721','79231027','44406849','39728680')},'44406920':'Canal de la Peyrade'}
LOIN=3000 # m : au-delà de cette distance d'un poste, pas de carreau (Petit et Grand Rhône, grands étangs)
def telecharger():
    F={}
    for b in ZONES:
        i=0
        while True:
            q=dict(SERVICE='WFS',VERSION='2.0.0',REQUEST='GetFeature',TYPENAMES='BDTOPO_V3:surface_hydrographique',OUTPUTFORMAT='application/json',SRSNAME='EPSG:4326',COUNT=1000,STARTINDEX=i,SORTBY='cleabs',BBOX=f'{b[1]},{b[0]},{b[3]},{b[2]},urn:ogc:def:crs:EPSG::4326')
            for k in range(4):
                try:d=json.load(urllib.request.urlopen('https://data.geopf.fr/wfs/ows?'+urllib.parse.urlencode(q),timeout=120));break
                except Exception:
                    if k==3:raise
                    time.sleep(5)
            for f in d['features']:F[f['id']]=f
            i+=1000
            if len(d['features'])<1000:break
    return list(F.values())
P=f'{W}/surface_hydrographique_tout.json'
if not os.path.exists(P):json.dump(telecharger(),open(P,'w'))
C=20037508.342789244;M=Transformer.from_crs(4326,3857,always_xy=True).transform
proj=lambda g:shapely.transform(g,lambda a:np.column_stack(M(a[:,0],a[:,1])))
S=json.loads(subprocess.check_output(['node','-e',f'global.window={{}};require("{os.path.abspath(R)}/js/spots.js");console.log(JSON.stringify(window.SPOTS.map(s=>[s.lon,s.lat])))']))
postes=shapely.union_all([Point(*M(*s)) for s in S]);k0=1/math.cos(math.radians(43.45)) # mètres de carte par mètre réel
G=[];noms=[];num={}
for f in json.load(open(P)):
    p=f['properties'];i=p['cleabs'][-8:]
    if p['position_par_rapport_au_sol'] not in(None,'0'):continue
    g=shapely.make_valid(proj(shape(f['geometry'])));d=g.distance(postes)/k0;ha=g.area/k0**2/1e4
    if d>LOIN+2000:continue
    n=NOMS.get(i) or (p['cpx_toponyme_de_plan_d_eau'] if p['cpx_toponyme_de_plan_d_eau'] and p['persistance']=='Permanent' and ha>=20 and d<1500 else None)
    if n:n=n[0].upper()+n[1:]
    if n and n not in num:num[n]=len(noms)+2;noms.append([n,None])
    G.append((num.get(n,1),g,p['persistance']))
manque=set(NOMS.values())-set(num);assert not manque,manque
# Point d'écriture du nom : le point le plus « au large » de la partie proche des postes
import shapely.ops as so
I=Transformer.from_crs(3857,4326,always_xy=True).transform
for n,k in num.items():
    g=shapely.union_all([a for q,a,_ in G if q==k]).intersection(postes.buffer(1200*k0));parts=[a for a in getattr(g,'geoms',[g]) if a.area>0]
    if not parts:continue
    c=so.polylabel(max(parts,key=lambda a:a.area),5);lo,la=I(c.x,c.y);noms[k-2][1]=[round(la,5),round(lo,5)]
G.sort(key=lambda t:t[0]!=1) # les zones nommées par-dessus
tree=shapely.STRtree([g for _,g,_ in G])
if os.path.exists(OUT):shutil.rmtree(OUT)
Z=15;T=2*C/2**Z;pas=T/256;L={}
nommees=shapely.union_all([g.intersection(postes.buffer((LOIN if g.area<3e7 else 6000)*k0)) for k,g,_ in G if k>1]);x0,y0,x1,y1=nommees.bounds;tot=0
for x in range(int((x0+C)//T),int((x1+C)//T)+1):
    for y in range(int((C-y1)//T),int((C-y0)//T)+1):
        b=shapely.box(-C+x*T,C-(y+1)*T,-C+(x+1)*T,C-y*T)
        if not nommees.intersects(b):continue
        X,Y=np.meshgrid(-C+x*T+(np.arange(256)+.5)*pas,C-y*T-(np.arange(256)+.5)*pas);a=np.zeros((256,256),'u1')
        for j in sorted(tree.query(b)):
            k,g,_=G[j];q=g.intersection(b)
            if q.is_empty:continue
            shapely.prepare(q);a[shapely.contains_xy(q,X,Y)]=k
        if (a>1).any():L[(Z,x,y)]=a
for z in(14,13): # vue de loin : un point sur deux
    D={}
    for(q,x,y),a in list(L.items()):
        if q!=z+1:continue
        D.setdefault((x>>1,y>>1),np.zeros((256,256),'u1'))[(y&1)*128:(y&1)*128+128,(x&1)*128:(x&1)*128+128]=a[::2,::2]
    for(x,y),a in D.items():L[(z,x,y)]=a
liste={}
for(z,x,y),a in sorted(L.items()):
    os.makedirs(f'{OUT}/{z}',exist_ok=True);p=f'{OUT}/{z}/{x}_{y}.webp';Image.fromarray(np.dstack([a]*3)).save(p,lossless=True,method=6);assert (np.array(Image.open(p).convert('RGB'))[...,0]==a).all();tot+=os.path.getsize(p);liste.setdefault(z,{}).setdefault(x,[]).append(y)
with open(f'{R}/js/eaux.js','w') as f:
    f.write("// Chenaux, ports, fleuves et étangs près des postes : nom et contour. FICHIER FABRIQUÉ par outils/fonds/eaux.py : ne pas modifier à la main.\n// Source : IGN, BD TOPO (Licence Ouverte 2.0), contours à 2,5 m près. Aucune profondeur ici. noms : [nom, point où l'écrire], numéro = rang + 2 dans fonds/e1. [M]\n")
    f.write('window.EAUX = '+json.dumps({'noms':noms,'carreaux':{z:' '.join(f"{x}:{','.join(map(str,v))}" for x,v in d.items()) for z,d in liste.items()}},ensure_ascii=False)+';\n')
print(len(noms),'zones',{z:sum(map(len,d.values())) for z,d in liste.items()},tot//1024,'Ko');print(noms)
