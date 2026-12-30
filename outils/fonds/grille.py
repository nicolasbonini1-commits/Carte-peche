# Lit les grilles téléchargées : val(produit, x, y) en Lambert 93, prof(produit, lat, lon, azimut, distances). Altitudes IGN69.
import numpy as np,glob,re,os,json
from pyproj import Transformer
T=Transformer.from_crs(4326,2154,always_xy=True).transform; TI=Transformer.from_crs(2154,4326,always_xy=True).transform
IDX={}
for p in ['L3D_MAR_LR_2014_2015_PACK_DL','LITTO3D_PACA_2015_PACK_DL','L3D_MAR_LR_2011_PACK_DL','LITTO3D_LR_2009_PACK_DL']:
    IDX[p]={}
    for f in glob.glob(f'/tmp/w/mnt/{p}/**/*.asc',recursive=True):
        if 'MNT5' in f: continue
        m=re.search(r'_(\d{4})_(\d{4})_',os.path.basename(f)); IDX[p].setdefault((int(m[1]),int(m[2])),f)
C={}
def tile(p,k):
    if (p,k) in C:return C[p,k]
    f=IDX[p].get(k)
    if not f: C[p,k]=None;return None
    c=f+'.npz'
    if os.path.exists(c): z=np.load(c);r=(z['a'],*z['h'])
    else:
        h={}
        with open(f) as g:
            for i in range(6): a,b=g.readline().split();h[a.lower()]=float(b)
            a=np.loadtxt(g,dtype='f4')
        nd=h['nodata_value'];a[(a==nd)|(a<-90)|(a>90)]=np.nan
        cs=h['cellsize'];x0=h.get('xllcorner',h.get('xllcenter',0)-cs/2);y0=h.get('yllcorner',h.get('yllcenter',0)-cs/2)
        r=(a,x0,y0,cs);np.savez_compressed(c,a=a,h=np.array([x0,y0,cs]))
    C[p,k]=r;return r
def val(p,x,y):
    x=np.atleast_1d(np.asarray(x,float));y=np.atleast_1d(np.asarray(y,float));o=np.full(x.shape,np.nan)
    kx=np.floor((x+.5)/1000).astype(int);ky=np.floor((y-.5)/1000).astype(int)+1 # les dalles sont décalées d'un demi-mètre
    for k in set(zip(kx.ravel().tolist(),ky.ravel().tolist())):
        t=tile(p,k)
        if t is None: continue
        a,x0,y0,cs=t;m=(kx==k[0])&(ky==k[1])
        c=((x[m]-x0)/cs).astype(int);r=a.shape[0]-1-((y[m]-y0)/cs).astype(int)
        ok=(c>=0)&(c<a.shape[1])&(r>=0)&(r<a.shape[0]);v=np.full(c.shape,np.nan);v[ok]=a[r[ok],c[ok]];o[m]=v
    if '2009' in p: o[np.isclose(o,-0.5)]=np.nan # 2009 : -0,50 = eau non mesurée (remplissage)
    return o
def prof(p,lat,lon,az,ds):
    x,y=T(lon,lat);a=np.radians(az);return val(p,x+np.sin(a)*np.array(ds),y+np.cos(a)*np.array(ds))
