# Small picture helpers on numpy alone; files go through ImageMagick. Floats 0..1, shape (h, w, c).
import numpy as np, subprocess as sp
def load(p, size=None, alpha=False, args=()):
    c = 4 if alpha else 3
    if size is None:
        w, h = map(int, sp.check_output(['magick','identify','-format','%w %h',p]).split()[:2])
    else: w, h = size
    r = ['-filter','Lanczos','-resize',f'{w}x{h}!'] if size else []
    d = sp.check_output(['magick',p,*args,*r,'-depth','16','-endian','LSB',('rgba' if alpha else 'rgb')+':-'])
    return (np.frombuffer(d,'<u2').reshape(h,w,c)/65535).astype(np.float32)
def save(p, a, args=()):
    a = np.atleast_3d(a); h, w, c = a.shape; f = {1:'gray',3:'rgb',4:'rgba'}[c]
    sp.run(['magick','-size',f'{w}x{h}','-depth','16','-endian','LSB',f+':-',*args,p],input=(np.clip(a,0,1)*65535+.5).astype('<u2').tobytes(),check=True)
def gauss(a, s):
    if s <= 0: return a
    r = int(3*s+1); k = np.exp(-.5*(np.arange(-r,r+1)/s)**2); k = (k/k.sum()).astype(np.float32); sq = a.ndim==2; a = np.atleast_3d(a)
    for ax in (0,1):
        pad = [(0,0)]*3; pad[ax]=(r,r); b = np.pad(a,pad,mode='edge'); n = a.shape[ax]; o = np.zeros_like(a)
        for i,q in enumerate(k): o += q*(b[i:i+n] if ax==0 else b[:,i:i+n])
        a = o
    return a[...,0] if sq else a
def lum(a): return a[...,:3]@np.array([.2126,.7152,.0722],np.float32)
def half(a): a = gauss(a,.8); return a[::2,::2]
def grow(a, shape):  # bilinear to shape
    h,w = shape; y = np.clip((np.arange(h)+.5)*a.shape[0]/h-.5,0,a.shape[0]-1); x = np.clip((np.arange(w)+.5)*a.shape[1]/w-.5,0,a.shape[1]-1)
    return sample(a, *np.meshgrid(x,y))
def sample(a, x, y):
    h,w = a.shape[:2]; x = np.clip(x,0,w-1.001); y = np.clip(y,0,h-1.001); i=x.astype(int); j=y.astype(int); f=(x-i).astype(np.float32); g=(y-j).astype(np.float32)
    if a.ndim==3: f=f[...,None]; g=g[...,None]
    i1=np.minimum(i+1,w-1); j1=np.minimum(j+1,h-1)
    return (a[j,i]*(1-f)+a[j,i1]*f)*(1-g)+(a[j1,i]*(1-f)+a[j1,i1]*f)*g
def flow(a, b, levels=5, win=9, it=4, smooth=6):
    """Where in b lies each point of a: b(x+u, y+v) = a(x, y). Lucas-Kanade on local-normalised brightness."""
    def norm(z): m=gauss(z,12); return (z-m)/np.sqrt(gauss((z-m)**2,12)+2e-4)
    A=[a];B=[b]
    for _ in range(levels-1): A.append(half(A[-1])); B.append(half(B[-1]))
    u=v=np.zeros_like(A[-1])
    for p,q in zip(A[::-1],B[::-1]):
        k = p.shape[1]/u.shape[1]; u=grow(u,p.shape)*k; v=grow(v,p.shape)*k; p=norm(p); q=norm(q); X,Y=np.meshgrid(np.arange(p.shape[1]),np.arange(p.shape[0]))
        gy,gx=np.gradient(p); xx=gauss(gx*gx,win/2)+.02; yy=gauss(gy*gy,win/2)+.02; xy=gauss(gx*gy,win/2); d=xx*yy-xy*xy
        for _ in range(it):
            e=p-sample(q,X+u,Y+v); e=np.clip(e,-1.5,1.5); ex=gauss(gx*e,win/2); ey=gauss(gy*e,win/2)
            u=u+np.clip((yy*ex-xy*ey)/d,-2,2); v=v+np.clip((xx*ey-xy*ex)/d,-2,2); u=gauss(u,smooth/2); v=gauss(v,smooth/2)
    return u,v
