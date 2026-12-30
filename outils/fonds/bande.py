# Bande de fonds continue le long de la côte, de Valras au Grand Rhône (30 déc. 2026, demande de Nico : plus de coupure autour des postes).
# Entrée : grilles à 1 m téléchargées par telecharger_bande.py (/tmp/w/mnt). Sortie : fonds/b1/<z>/<x>_<y>.webp + js/bande.js (liste et date des carreaux).
# Carreaux au découpage des cartes web (Mercator), 258 x 258 : 256 + 1 point de bord de chaque côté, pour que ni l'ombrage ni les traits ne montrent de joint.
# Un octet par point : 0 = pas de mesure, 255 = terre, 1 à 251 = profondeur (v - 1) x 0,05 m (251 = 12,5 m et plus). Rien n'est inventé : un trou du relevé reste un trou.
# z16 (1 point pour 1,7 m) à moins de 400 m de la terre, z15 (3,5 m) partout, z14 à z10 pour la vue de loin.
import glob,os,re,json,math,sys,shutil,numpy as np
from PIL import Image
from pyproj import Transformer
from scipy.ndimage import gaussian_filter,label,binary_dilation,maximum_filter
from concurrent.futures import ProcessPoolExecutor
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..');W='/tmp/w';OUT=f'{R}/fonds/b1'
C=20037508.342789244;I=Transformer.from_crs(3857,2154,always_xy=True).transform
VIDE=-32768
def lire(p): # .asc -> .npz en centimètres (une fois)
    o=p[:-4]+'.npz'
    if os.path.exists(o):return
    h={}
    with open(p) as g:
        for _ in range(6):a,b=g.readline().split();h[a.lower()]=float(b)
        a=np.array(g.read().split(),dtype='f4').reshape(int(h['nrows']),int(h['ncols']))
    bad=(a==h['nodata_value'])|(a<-90)|(a>300);c=np.clip(np.round(a*100),-9000,30000).astype('i2');c[bad]=VIDE
    cs=h['cellsize'];x0=h.get('xllcorner',h.get('xllcenter',0)-cs/2);y0=h.get('yllcorner',h.get('yllcenter',0)-cs/2)
    np.savez_compressed(o,c=c,h=np.array([x0,y0,cs]))
def index():
    D={'LR':{},'PA':{}}
    for p in glob.glob(W+'/mnt/*/**/*.asc',recursive=True):
        if 'MNT5' in p:continue
        m=re.search(r'_(\d{4})_(\d{4})_',os.path.basename(p));k='LR' if 'L3D_MAR' in p else 'PA'
        an='2013' if k=='PA' else re.search(r'MNT1m-(\d{4})',p)[1]
        D[k].setdefault((int(m[1]),int(m[2])),[]).append((an,p[:-4]+'.npz'))
    for k in D:
        for q in D[k]:D[k][q].sort(reverse=True)
    return D
IDX=index();MEM={}
def dalle(p):
    if p not in MEM:
        if len(MEM)>60:MEM.clear()
        z=np.load(p);MEM[p]=(z['c'],*z['h'])
    return MEM[p]
def lit(X,Y): # altitude (m) et année en Lambert 93 ; LR d'abord (le plus récent), PACA pour compléter
    o=np.full(X.shape,np.nan,'f4');an=np.zeros(X.shape,'u1')
    kx=np.floor((X+.5)/1000).astype(int);ky=np.floor((Y-.5)/1000).astype(int)+1
    for k in set(zip(kx.ravel().tolist(),ky.ravel().tolist())):
        m=(kx==k[0])&(ky==k[1])
        for S in('LR','PA'):
            for a,p in IDX[S].get(k,[]):
                q=m&~np.isfinite(o)
                if not q.any():break
                c,x0,y0,cs=dalle(p);i=((X[q]-x0)/cs).astype(int);j=c.shape[0]-1-((Y[q]-y0)/cs).astype(int);ok=(i>=0)&(i<c.shape[1])&(j>=0)&(j<c.shape[0])
                v=np.full(i.shape,np.nan,'f4');t=c[j[ok],i[ok]];v[ok]=np.where(t==VIDE,np.nan,t/100);o[q]=v;w=an[q];w[np.isfinite(v)]=int(a)-2000;an[q]=w
    return o,an
# ---- Mer ou étang ? Carte à 10 m : ce qui est relié à la mer, plus les vrais fonds (> 1 m) des chenaux du Languedoc, plus l'eau autour des postes.
# Sans ce tri, les étangs et marais de Camargue, sous le zéro, seraient coloriés comme de la mer.
G=10;GX0,GX1,GY0,GY1=715000,857000,6225000,6285000
def carte_mer():
    H,L=(GY1-GY0)//G,(GX1-GX0)//G;lr=np.full((H,L),np.nan,'f4');pa=lr.copy()
    for S,M in(('LR',lr),('PA',pa)):
        for k,l in IDX[S].items():
            for a,p in l:
                c,x0,y0,cs=dalle(p);s=int(G/cs);b=c[s//2::s,s//2::s].astype('f4')/100;b[b<-300]=np.nan
                x=int(round((x0-GX0)/G));y=int(round((GY1-(y0+c.shape[0]*cs))/G))
                if x<0 or y<0 or x+b.shape[1]>L or y+b.shape[0]>H:continue
                d=M[y:y+b.shape[0],x:x+b.shape[1]];u=np.isfinite(b)&~np.isfinite(d);d[u]=b[u]
    a=np.where(np.isfinite(lr),lr,pa);h=np.ones((3,3))
    l,_=label(a<-0.5,h);nb=np.bincount(l.ravel());prof=[k for k in np.unique(l[a<-5]) if k and nb[k]>5000];m=np.isin(l,prof)
    l,_=label(lr<-1,h);nb=np.bincount(l.ravel());nb[0]=0;m|=nb[l]>=20
    src=open(f'{R}/js/zones.js').read();T=Transformer.from_crs(4326,2154,always_xy=True).transform;boite=np.zeros((H,L),bool)
    for g in set(re.findall(r'"g": \[([^\]]+)\]',src)):
        s,o,n,e=map(float,g.split(','));x1,y1=T(o,s);x2,y2=T(e,n);boite[int((GY1-y2)/G):int((GY1-y1)/G)+1,int((x1-GX0)/G):int((x2-GX0)/G)+1]=1
    # plan d'eau entier s'il touche la grille d'un poste (0,1 à 200 ha) : ni coupure au bord de la grille, ni grand étang
    l,_=label(a<-0.5,h);nb=np.bincount(l.ravel());nb[0]=0;q=np.unique(l[boite]);q=q[(nb[q]>=10)&(nb[q]<=20000)];m|=np.isin(l,q)
    m=binary_dilation(m,h,6);terre=maximum_filter((a>0.3),2*40+1)  # terre à moins de 400 m
    return m,terre,a
def coder(z,ok,mer):
    v=np.zeros(z.shape,'u1');v[ok]=np.clip(np.round(-z[ok]*20)+1,1,251);v[ok&((z>0)|~mer)]=255;return v
def moitie(z): # moyenne 2 x 2 des points mesurés (au moins 2)
    q=np.stack([z[::2,::2],z[1::2,::2],z[::2,1::2],z[1::2,1::2]]);n=np.isfinite(q).sum(0);s=np.nansum(q,0);return np.where(n>=2,s/np.maximum(n,1),np.nan)
def ecrire(z,x,y,v):
    os.makedirs(f'{OUT}/{z}',exist_ok=True);Image.fromarray(v,'L').convert('RGB').save(f'{OUT}/{z}/{x}_{y}.webp',lossless=True,quality=100,method=4)
B=16 # bord en points z16
def bloc(a): # un carreau z14 = 4 x 4 carreaux z16
    bx,by=a;p=2*C/2**16/256;n=1024+2*B;X=-C+(bx*1024-B+np.arange(n)+.5)*p;Y=C-(by*1024-B+np.arange(n)+.5)*p
    gx,gy=np.meshgrid(X,Y);lx,ly=I(gx,gy);ii=((GY1-ly)/G).astype(int);jj=((lx-GX0)/G).astype(int)
    d=(ii>=0)&(jj>=0)&(ii<MER.shape[0])&(jj<MER.shape[1]);mer=np.zeros(d.shape,bool);mer[d]=MER[ii[d],jj[d]]
    if not mer.any():return []
    t=np.zeros(d.shape,bool);t[d]=TERRE[ii[d],jj[d]];z,an=lit(lx,ly);ok=np.isfinite(z)
    if not(ok&mer&(z<=0)).any():return []
    w=gaussian_filter(ok.astype('f4'),1);z=np.where(ok,gaussian_filter(np.where(ok,z,0),1)/np.maximum(w,1e-6),np.nan)
    res=[];annee=lambda s:int(np.bincount(s[s>0].ravel()).argmax()) if (s>0).any() else 0
    # Hors mer : terre. Fait avant les moyennes pour que la vue de loin garde le même trait de côte.
    z=np.where(ok&~mer,1.,z)
    v=coder(z,ok,mer)
    for i in range(4):
        for j in range(4):
            y0,x0=B+i*256,B+j*256;s=v[y0-1:y0+257,x0-1:x0+257];c=s[1:-1,1:-1]
            if ((c>0)&(c<255)).any() and t[y0:y0+256,x0:x0+256].any():ecrire(16,bx*4+j,by*4+i,s);res.append((16,bx*4+j,by*4+i,annee(an[y0:y0+256,x0:x0+256])))
    z15=moitie(z);o=np.isfinite(z15);v=coder(z15,o,np.ones_like(o))
    for i in range(2):
        for j in range(2):
            y0,x0=B//2+i*256,B//2+j*256;s=v[y0-1:y0+257,x0-1:x0+257];c=s[1:-1,1:-1]
            if ((c>0)&(c<255)).any():ecrire(15,bx*2+j,by*2+i,s);res.append((15,bx*2+j,by*2+i,annee(an[B+i*512:B+i*512+512,B+j*512:B+j*512+512])))
    z14=moitie(z15);np.save(f'{W}/z14/{bx}_{by}.npy',z14[B//4:-B//4,B//4:-B//4]);return res+[(14,bx,by,annee(an))]
if __name__=='__main__':
    A=[p for p in glob.glob(W+'/mnt/*/**/*.asc',recursive=True) if 'MNT5' not in p]
    with ProcessPoolExecutor(2) as e:list(e.map(lire,A,chunksize=8))
MER=TERRE=None
def init():
    global MER,TERRE;z=np.load(f'{W}/mer.npz');MER,TERRE=z['m'],z['t']
if __name__=='__main__' and sys.argv[1:]!=['loin']: # « loin » : refait seulement les niveaux 10 à 14 et js/bande.js
    m,t,a=carte_mer();np.savez_compressed(f'{W}/mer.npz',m=m,t=t)
    shutil.rmtree(OUT,ignore_errors=True);shutil.rmtree(f'{W}/z14',ignore_errors=True);os.makedirs(f'{W}/z14')
    T=lambda lo,la:((lo+180)/360*2**14,(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*2**14)
    x0,y1=T(3.24,43.17);x1,y0=T(4.875,43.60);L=[(x,y) for x in range(int(x0),int(x1)+1) for y in range(int(y0),int(y1)+1)]
    with ProcessPoolExecutor(2,initializer=init) as e:res=[r for q in e.map(bloc,L,chunksize=4) for r in q]
    json.dump(res,open(f'{W}/res.json','w'))
if __name__=='__main__':
    res=[tuple(r) for r in json.load(open(f'{W}/res.json'))]
    # z14 à z10, à partir de la mosaïque z14
    X=[r[1] for r in res if r[0]==14];Y=[r[2] for r in res if r[0]==14];ax,ay=min(X)//16*16,min(Y)//16*16;nx,ny=(max(X)//16+1)*16-ax,(max(Y)//16+1)*16-ay
    M=np.full((ny*256,nx*256),np.nan,'f4');A14={(r[1],r[2]):r[3] for r in res if r[0]==14}
    for(x,y)in A14:M[(y-ay)*256:(y-ay+1)*256,(x-ax)*256:(x-ax+1)*256]=np.load(f'{W}/z14/{x}_{y}.npy')
    res=[r for r in res if r[0]!=14]
    for z in(14,13,12,11,10):
        k=2**(14-z);v=coder(M,np.isfinite(M),np.ones(M.shape,bool));v=np.pad(v,1)
        for i in range(M.shape[0]//256):
            for j in range(M.shape[1]//256):
                s=v[i*256:i*256+258,j*256:j*256+258];c=s[1:-1,1:-1]
                if ((c>0)&(c<255)).any():
                    x,y=ax//k+j,ay//k+i;ecrire(z,x,y,s);res.append((z,x,y,max((A14[q] for q in A14 if q[0]//k==x and q[1]//k==y),default=0)))
        M=moitie(M)
    J={}
    for z,x,y,a in res:J.setdefault(z,{}).setdefault(x,[]).append((y,a))
    lig=[f'  {z}: "'+' '.join(f"{x}:"+','.join(f"{y}{'abc'[{13:0,14:1,15:2}.get(a,1)]}" for y,a in sorted(l)) for x,l in sorted(J[z].items()))+'"' for z in sorted(J)]
    open(f'{R}/js/bande.js','w').write("// Bande de fonds continue le long de la côte : liste des carreaux fonds/b1/<z>/<x>_<y>.webp. FICHIER FABRIQUÉ par outils/fonds/bande.py : ne pas modifier à la main.\n// Par niveau de zoom : « x:y… » ; lettre = année du vol (a = 2013, b = oct. 2014, c = sept. 2015). Source : Shom, Litto3D (Licence Ouverte). [M]\nwindow.BANDE = {\n"+',\n'.join(lig)+"\n};\n")
    for z in sorted(J):
        f=glob.glob(f'{OUT}/{z}/*');print(z,len(f),'carreaux',round(sum(map(os.path.getsize,f))/1e6,2),'Mo')
