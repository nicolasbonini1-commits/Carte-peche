# Exporte les reliefs 2014-2015, 2011 et 2009 sur la même grille, pour verifier_zones.js
import sys,os;RAC=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..');sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from grille import *
import math;from PIL import Image;from scipy.ndimage import gaussian_filter
A,B,D,E=list(IDX);S=json.load(open('/tmp/w/spots.json'))
import subprocess
F=json.loads(subprocess.check_output(['node','-e',"global.window={};require('"+os.path.abspath(RAC)+"/js/zones.js');console.log(JSON.stringify(window.ZONES))"]))
os.makedirs('/tmp/w/g',exist_ok=True)
M=Transformer.from_crs(4326,3857,always_xy=True);MI=Transformer.from_crs(3857,2154,always_xy=True)
import glob
for q in glob.glob('/tmp/w/g/*'):os.remove(q)
T={s['id']:s for s in S}
for cle,f in F.items():
    if 'g' not in f:continue
    s=T[f['s']]
    x0,y0=M.transform(f['g'][1],f['g'][0]);x1,y1=M.transform(f['g'][3],f['g'][2]);v0=np.array(Image.open(f"{RAC}/fonds/{f['f']}.png"));n=v0.shape[0];p=(x1-x0)/n
    gx,gy=np.meshgrid(x0+(np.arange(n)+.5)*p,y1-(np.arange(n)+.5)*p);lx,ly=MI.transform(gx,gy)
    rx,ry=M.transform(f['pt'][1],f['pt'][0]);meta=dict(rx=(rx-x0)/p,ry=(y1-ry)/p,pas=1.5,N=n,type=s['type'],name=f['nom'],poste=f['s'])
    v0.tofile(f"/tmp/w/g/{cle}.bin")
    for q,t in((D,'2011'),(E,'2009')):
        if t=='2009' and f['s'] in(8,18):continue   # pas mesuré en 2009 (valeurs de remplissage autour)
        z=val(q,lx,ly);ok=np.isfinite(z);w=gaussian_filter(ok.astype(float),1.5);z2=gaussian_filter(np.where(ok,z,0),1.5)/np.maximum(w,1e-6)
        v=np.zeros((n,n),'uint8');v[ok]=np.clip(np.round(-z2[ok]/.05)+1,1,253);v[ok&(z2>0)]=255;v[v0>=254]=v0[v0>=254];v[(v==255)&(v0>0)&(v0<254)]=0
        meta[t]=round(float((v[(v0>0)&(v0<254)]>0).mean()),2);v.tofile(f"/tmp/w/g/{cle}_{t}.bin")
    json.dump(meta,open(f"/tmp/w/g/{cle}.json",'w'))
