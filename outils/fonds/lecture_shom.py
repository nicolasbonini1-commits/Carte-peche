import requests,io,sys
S=requests.Session()
class RF(io.RawIOBase):
    def __init__(s,url,size):
        s.u=url;s.n=size;s.p=0;s.buf=b'';s.b0=0;s.dl=0
    def seekable(s):return True
    def readable(s):return True
    def tell(s):return s.p
    def seek(s,o,w=0):
        s.p={0:o,1:s.p+o,2:s.n+o}[w];return s.p
    def read(s,k=-1):
        if k is None or k<0:k=s.n-s.p
        k=min(k,s.n-s.p)
        if k<=0:return b''
        if not(s.b0<=s.p and s.p+k<=s.b0+len(s.buf)):
            z=max(k,1<<20);e=min(s.n,s.p+z)-1
            for t in range(6):
                try:
                    r=S.get(s.u,headers={'Range':f'bytes={s.p}-{e}'},timeout=90)
                    if r.status_code in(200,206) and len(r.content)==e-s.p+1:break
                    print('st',r.status_code,len(r.content),file=sys.stderr)
                    if r.status_code==200: raise SystemExit('no range')
                except requests.RequestException as x:print(x,file=sys.stderr)
            s.buf=r.content;s.b0=s.p;s.dl+=len(s.buf)
        d=s.buf[s.p-s.b0:s.p-s.b0+k];s.p+=k;return d
    def readinto(s,b):
        d=s.read(len(b));b[:len(d)]=d;return len(d)
def url(prod,t):return f"https://services.data.shom.fr/INSPIRE/telechargement/prepackageGroup/{prod}/prepackage/{t}/file/{t}.7z"
def size(prod,t):return S.get(f"https://services.data.shom.fr/INSPIRE/telechargement/prepackageGroup/{prod}/prepackage/{t}",timeout=60).json()['downloadFiles'][0]['fileSize']
