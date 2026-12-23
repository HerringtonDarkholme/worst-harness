# The 4K plate: enlarged picture, close-ups warped onto it, colour of the original in the large, detail of the close-ups in the small.
import im, numpy as np, os, sys
from concurrent.futures import ThreadPoolExecutor
W,H=3840,2160; K=W/1672
base=im.load('clean/concept.png',(W,H)); L=im.lum(base)
gone=np.clip(im.gauss((np.abs(im.gauss(im.load('src.png')-im.load('clean/concept.png'),1.5)).max(2)>.045).astype(np.float32),8)*24-.3,0,1); gone[:, 1065:]=0; gone[172:]=0; gone=im.gauss(gone,3); gone=im.grow(gone,(H,W)) # where the hanging twigs were
def tile(n):
    f=f'{n}/concept.png'
    if not os.path.exists(f): return None
    x,y=[round(int(q)*K) for q in open(f'{n}/pos').read().split()]; w,h=1672,round(410*H/941)
    t=im.load(f,(w,h)); w=min(w,W-x); h=min(h,H-y); t=t[:h,:w]; b=base[y:y+h,x:x+w]
    u,v=im.flow(L[y:y+h,x:x+w],im.lum(t),levels=5,win=13,smooth=10); X,Y=np.meshgrid(np.arange(w),np.arange(h)); r=im.sample(t,X+u,Y+v)
    d=np.hypot(u,v); print(n,'shift median %.1f, 98%% %.1f px at 4K'%(np.median(d),np.percentile(d,98)),flush=True)
    r=np.clip(r+im.gauss(b-r,14),0,1)
    ex=np.minimum(np.arange(w),np.arange(w)[::-1])/150; ey=np.minimum(np.arange(h),np.arange(h)[::-1])/150
    if x==0: ex=np.maximum(ex,(np.arange(w)<w/2)*1.)
    if x+w>=W-3: ex=np.maximum(ex,(np.arange(w)>w/2)*1.)
    if y+h>=H-3: ey=np.maximum(ey,(np.arange(h)>h/2)*1.)
    if y==0: ey=np.maximum(ey,(np.arange(h)<h/2)*1.)
    s=lambda q:(lambda c:c*c*(3-2*c))(np.clip(q,0,1)); return x,y,w,h,r,(s(ey)[:,None]*s(ex)[None]).astype(np.float32)**3*(1-(n!='t7')*gone[y:y+h,x:x+w])
with ThreadPoolExecutor(3) as ex: tiles=[t for t in ex.map(tile,['t1','t2','t3','t4','t5','t6','t7']) if t]
A=np.zeros((H,W,3),np.float32); B=np.zeros((H,W,1),np.float32); M=np.zeros((H,W,1),np.float32)
for x,y,w,h,r,m in tiles: A[y:y+h,x:x+w]+=r*m[...,None]; B[y:y+h,x:x+w,0]+=m; M[y:y+h,x:x+w,0]=np.maximum(M[y:y+h,x:x+w,0],m)
M=np.clip(M*8,0,1); out=base*(1-M)+A/np.maximum(B,1e-5)*M; im.save('sharp.png',out)
