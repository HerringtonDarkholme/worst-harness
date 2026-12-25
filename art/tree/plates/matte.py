# Cuts sky+valley, branches and wood out of the sharp plate. ./py matte.py PLATE BACK OUTPREFIX
import im, numpy as np, sys
P,Bk,out=sys.argv[1:4]; Wp,Rf=(sys.argv[4:6]+['wood/concept.png','clean/concept.png'])[:2] if len(sys.argv)>5 else ('wood/concept.png','clean/concept.png'); TH=float(sys.argv[6]) if len(sys.argv)>6 else .20; W,H=3840,2160; g=im.gauss
def big(m,r,f=np.maximum):
    m=np.pad(m,r,mode='edge')  # no wrapping round from the other edge
    for ax in (0,1):
        o=m.copy()
        for i in range(1,r+1): o=f(o,np.roll(m,i,ax)); o=f(o,np.roll(m,-i,ax))
        m=o
    return m[r:-r,r:-r]
small=lambda m,r: big(m,r,np.minimum)
def fill(c,m,ss=(1.5,4,10,28)):  # colours of m spread outwards
    o=np.zeros_like(c); have=np.zeros(m.shape,np.float32)
    for s in ss:
        k=2 if s>3 else 1; k=8 if s>9 else k; cc=c[::k,::k]; mm=m[::k,::k]; d=g(mm,s/k); q=g(cc*mm[...,None],s/k)/np.maximum(d,1e-5)[...,None]
        if k>1: d=im.grow(d,m.shape); q=im.grow(q,m.shape)
        w=np.clip(d*30,0,1)*(1-have); o+=q*w[...,None]; have+=w
    return o,have
C=im.load(P); B=im.load(Bk,(W,H))
# 1 the bare wood: mask from the picture on plain grey, laid on the plate
w0=im.load(Wp,(1672,941)); c0=im.load(Rf,(1672,941)); u,v=im.flow(im.lum(c0),im.lum(w0)); 
grey=np.median(w0[60:600,60:600].reshape(-1,3),0); wd=np.linalg.norm(w0-grey,axis=2); solid=(wd>.09).astype(np.float32); solid=small(big(solid,3),3)
import collections
def flood(m,seeds):  # region of m connected with the seeds
    r=np.zeros_like(m); 
    for y,x in seeds: r[y,x]=m[y,x]
    while True:
        n=r
        for ax in (0,1):
            for d in (1,-1):
                q=n if d>0 else np.flip(n,ax); acc=np.zeros(q.shape[1-ax],bool); o=np.empty_like(q); mm=m if d>0 else np.flip(m,ax)
                for i in range(q.shape[ax]):
                    a=q[i] if ax==0 else q[:,i]; mi=mm[i] if ax==0 else mm[:,i]; acc=(acc|a)&mi
                    if ax==0:o[i]=acc
                    else:o[:,i]=acc
                n=n|(o if d>0 else np.flip(o,ax))
        if (n==r).all(): return r
        r=n
grey_bg=flood(solid<.5,[(100,100),(500,600),(60,1610),(40,1620)]); wm=1-grey_bg.astype(np.float32)
X,Y=np.meshgrid(np.arange(1672),np.arange(941)); wm=im.sample(wm,X+g(u*wm,15)/np.maximum(g(wm,15),.05),Y+np.float32(.9)); wm=im.grow(wm,(H,W))
wood=np.clip((g(wm,1.6)-.5)*3+.5,0,1)
# 2 the background: original where it is open sky, the picture without tree behind the leaves, fitted in tone
corr=np.zeros_like(B)
for _ in range(3):
    D=np.linalg.norm(C-B-corr,axis=2); sky=((g(D,2)<.05)&(big(D,7)<.07)&(big(wood,7)<.02)).astype(np.float32); k=8; m=sky[::k,::k]; d=(C-B)[::k,::k]; q=np.zeros_like(d); have=np.zeros(m.shape,np.float32)
    for s in (4,12,40,120): e=g(m,s); z=np.clip(e*8,0,1)*(1-have); q+=g(d*m[...,None],s)/np.maximum(e,1e-5)[...,None]*z[...,None]; have+=z
    corr=im.grow(g(q,3),(H,W))
B=B+corr; D=np.linalg.norm(C-B,axis=2); s0=g(small(sky,8),9)[...,None]; back=C*s0+B*(1-s0); back=np.where(s0>.999,C,back)
# 3 the branches
core=(D>TH).astype(np.float32)
if TH<.2:  # snow has nearly the sky's colour: outline from the picture of the whole winter tree on plain magenta
    m0=im.load('tree-winter/concept.png',(1672,941)); mg=np.median(m0[60:600,60:600].reshape(-1,3),0); key=np.minimum(m0[...,0],m0[...,2])-m0[...,1]; tm=1-np.clip((key-.06)/(min(mg[0],mg[2])-mg[1]-.16),0,1)
    b0=im.load(Bk,(1672,941)); c1=im.load(Rf,(1672,941)); u,v=im.flow(im.lum(c1),im.lum(np.where(tm[...,None]>.5,m0,b0))); print('magenta picture shift median %.2f, 98%% %.2f'%(np.median(np.hypot(u,v)),np.percentile(np.hypot(u,v),98)))
    n=g(big(small(tm,1),4),2)+1e-3; u,v=[np.clip(g(q*n,6)/g(n,6),-2.5,2.5) for q in (np.clip(u,-3,3),np.clip(v,-3,3))]  # shift from the tree, not from the empty sky
    tm=im.grow(im.sample(tm,X+u,Y+v),(H,W)); core=np.maximum(core*(big(tm,3)>.45),(small(tm,2)>.6)).astype(np.float32); limit=np.clip(g(big(tm,2),1.2)*2.4-.5,0,1)
F,_=fill(C,small(core,1)); f=F-B; a=np.clip(((C-B)*f).sum(2)/np.maximum((f*f).sum(2),.02),0,1); a=np.clip((a-.10)/.78,0,1)
near=np.clip(g(core,3)*14,0,1); a=np.maximum(a*near,small(core,1)); a=a*limit if TH<.2 else a; a0=a.copy(); band=np.clip((g(wood,4)-.03)*12,0,1); inner=np.clip((g(wood,4)-.93)*14,0,1); near_=np.clip((g(wood,2.5)-.12)*4,0,1); shut=np.clip((g(small(big((a>.5).astype(np.float32),7),7),2)-.5)*3+.5,0,1); aw=np.maximum(a,shut*near_);  # round growth, holes closed only inside the outline
wood=np.maximum(inner,aw*np.clip(g(band,1.5),0,1))
if TH<.2:  # winter: trunk above as in summer, its colours differ enough from the sky; snowy bough below by the outline of the green picture, a little wide, with the picture's own colours
    sw=im.load('sum-wood.png',alpha=True)[...,3]; b2=big((sw>.5).astype(np.float32),12); i2=small((sw>.5).astype(np.float32),5); up=np.maximum(i2,aw*b2)*limit; up=np.clip((g(small(big((up>.5).astype(np.float32),4),4),1.2)-.5)*2+.5,0,1)
    low=np.clip((g(big((wm>.5).astype(np.float32),5),2.4)-.5)*2+.5,0,1); y0=np.linspace(0,1,H)[:,None]; t=np.clip((y0-.44)/.03,0,1); wide=up*(1-t)+np.maximum(low,up)*t; wood=wide*limit
    band=np.maximum(big((wood>.5).astype(np.float32),2)*(1-t),(wide>.02)*t); inner=(wood>.98).astype(np.float32); keepC=(t>.5)&(wood>.02)
a[band>.5]=0
col=np.where(a[...,None]>.97,C,np.clip((C-(1-a[...,None])*B)/np.maximum(a[...,None],.3),0,1)); t=np.clip((a[...,None]-.5)*2.5,0,1); col=col*t+F*(1-t)
# below the wood the limbs go on for a while
solidb=small(((a>.95)&(band<.02)).astype(np.float32),2); under=(band>.02); ext,h=fill(C,solidb,(3,8,20)); edge=g(solidb,14); a2=np.where(under,np.clip(edge*6-.6,0,1),a); col=np.where(under[...,None],ext,col)
spread,_=fill(col,(a2>.5).astype(np.float32),(2,8,30)); col=np.where(a2[...,None]>.02,col,spread)
sure=((inner>.5)|((a0>.9)&(D>.2)))&(wood>.9); wc,_=fill(C,small(sure.astype(np.float32),1),(2,6,20)); t=np.clip(g(sure.astype(np.float32),1)*2-1,0,1)[...,None]; wcol=C*t+wc*(1-t)
if TH<.2: wcol=np.where(keepC[...,None],C,wcol)
im.save(out+'-back.png',back); im.save(out+'-branches.png',np.dstack([col,a2])); im.save(out+'-wood.png',np.dstack([wcol,wood]))
c=back*(1-a2[...,None])+col*a2[...,None]; c=c*(1-wood[...,None])+wcol*wood[...,None]; e=np.abs(c-C).max(2); print('rebuilt against plate: mean %.4f, 99%% %.3f, over .1: %.3f%%'%(e.mean(),np.percentile(e,99),(e>.1).mean()*100)); im.save(out+'-err.png',e*4)
