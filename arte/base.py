import os
import numpy as np
from scipy.ndimage import gaussian_filter as gf, map_coordinates
from PIL import Image, ImageDraw
# Tela em pé: 1200x1320. Com LARGO=1 a mesma cena ganha 400 px de cada lado (capas do app).
OX=400 if os.environ.get('LARGO') else 0
W,H=1200+2*OX,1320
Y,XP=np.mgrid[0:H,0:W].astype(np.float32)
X=XP-OX
hx=lambda c:np.array([int(c[i:i+2],16) for i in(1,3,5)],np.float32)
def ruido(s,sx,sy,ang=0):
    r=np.random.default_rng(s).standard_normal((H,W)).astype(np.float32)
    n=gf(r,(sy,sx),mode='wrap')
    if ang:
        c,k=np.cos(ang),np.sin(ang);xx=(XP-W/2)*c+(Y-H/2)*k;yy=-(XP-W/2)*k+(Y-H/2)*c
        n=map_coordinates(n,[(yy+H/2)%(H-1),(xx+W/2)%(W-1)],order=1)
    return n/n.std()
def grad(cs,t):
    t=np.clip(t,0,1)[...,None]*(len(cs)-1);i=np.clip(np.floor(t).astype(int),0,len(cs)-2);C=np.stack([hx(c) for c in cs]);f=t-i
    f=f*f*(3-2*f)
    return C[i[...,0]]*(1-f)+C[i[...,0]+1]*f
def pincel(rgb,s,forca=7,ang=0.,cor=5):
    a=ruido(s,46,2.2,ang);b=ruido(s+1,120,16,ang);v=(a*.65+b*.75)*forca
    q=ruido(s+2,90,26,ang)*cor
    o=rgb+v[...,None];o[...,0]+=q;o[...,2]-=q;return o
def linha(s,base,amps,rug=3.):
    r=np.random.default_rng(s);x=np.arange(W)-OX;y=np.full(W,float(base))
    for a,l in amps: y+=a*np.sin(2*np.pi*x/l+r.uniform(0,6.28))
    y+=gf(r.standard_normal(W),5)*rug*4+gf(r.standard_normal(W),1.2)*rug*.8;return y
def mist(img,cor,m): m=np.clip(m,0,1)[...,None];return img*(1-m)+cor*m
def morro(img,y,cs,s,prof=520,ang=0.,forca=7,luz=None,borda=16):
    d=Y-y[None,:];m=np.clip(d/2+.5,0,1);c=pincel(grad(cs,d/prof),s,forca,ang)
    if luz is not None: c=mist(c,hx(luz),np.exp(-np.clip(d,0,None)/borda)*.55*(.6+.4*np.clip(ruido(s+5,30,3),-1,1)))
    return mist(img,c,m)
def forma(img,pts,cor,s,suave=1.1,forca=6,ang=0.,rug=2.2,alfa=1.):
    k=2;M=Image.new('L',(W*k,H*k),0);d=ImageDraw.Draw(M)
    for p in(pts if isinstance(pts[0][0],(list,tuple)) else [pts]): d.polygon([((a+OX)*k,b*k) for a,b in p],fill=255)
    m=np.asarray(M.resize((W,H),Image.LANCZOS),np.float32)/255
    if rug: m=map_coordinates(m,[Y+ruido(s+7,5,5)*rug*.5,XP+ruido(s+8,5,5)*rug*.5],order=1)
    m=gf(m,suave)*alfa;c=cor if isinstance(cor,np.ndarray) and cor.ndim==3 else np.broadcast_to(hx(cor),(H,W,3)).copy()
    return mist(img,pincel(c,s,forca,ang),m)
def curva(ps,n=14):
    """Catmull-Rom fechada"""
    P=np.array(ps,float);o=[]
    for i in range(len(P)):
        a,b,c,d=P[i-1],P[i],P[(i+1)%len(P)],P[(i+2)%len(P)]
        for t in np.linspace(0,1,n,endpoint=False): o.append(tuple(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3)))
    return o
def tr(ps,x,y,e=1.,fx=1): return [(x+a*e*fx,y+b*e) for a,b in ps]
def bolas(img,pts,cores,s,rmin,rmax,ang=0.):
    r=np.random.default_rng(s);k=1;I=Image.fromarray(np.clip(img,0,255).astype(np.uint8));
    for x,y in pts:
        a,b=r.uniform(rmin,rmax),r.uniform(rmin,rmax)*.55;c=hx(cores[r.integers(len(cores))])+r.normal(0,6);t=r.uniform(-.7,.7)+ang
        L=Image.new('L',(int(4*a)+4,)*2,0);ImageDraw.Draw(L).ellipse([a+2,2*a-b+2,3*a+2,2*a+b+2],fill=225);L=L.rotate(np.degrees(t),Image.BICUBIC)
        I.paste(tuple(int(v) for v in np.clip(c,0,255)),(int(x+OX-2*a),int(y-2*a)),L)
    return np.asarray(I,np.float32)
def fim(img,nome,s=99):
    img=img+ruido(s,.8,.8)[...,None]*3.2+ruido(s+1,1.6,5)[...,None]*1.6
    Image.fromarray(np.clip(img,0,255).astype(np.uint8)).save(nome+('-largo' if OX else '')+'.png')
