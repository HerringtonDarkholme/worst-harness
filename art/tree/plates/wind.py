import im, numpy as np
exec(open('matte.py').read().split("def fill")[0].split("P,Bk,out")[0]); g=im.gauss
exec("def big"+open('matte.py').read().split("def big")[1].split("def fill")[0])
w,h=1920,1080; b=im.load('bare/concept.png',(w,h)); k=im.load('back/concept.png',(w,h)); d=np.linalg.norm(b-k,axis=2); d=(d>.27).astype(np.float32)
wood=im.load('sum-wood.png',(w,h),alpha=True)[...,3]; limb=small(d,5); limb=np.minimum(big(limb,8),big(d,1)); limb=np.maximum(limb,(wood>.3))
im.save('limb.png',np.minimum(big(small(d,5),8),big(d,1)))
s=np.full((h//2,w//2),999.,np.float32); m=limb[::2,::2]>.5; s[m]=0; lf=lambda q:np.append(q[1:],999); rt=lambda q:np.append(999,q[:-1])
for _ in range(2):   # chamfer distance in steps of rows and columns
    for i in range(1,s.shape[0]): s[i]=np.minimum(s[i],np.minimum(s[i-1]+1,np.minimum(rt(s[i-1]),lf(s[i-1]))+1.4))
    for i in range(s.shape[0]-2,-1,-1): s[i]=np.minimum(s[i],np.minimum(s[i+1]+1,np.minimum(rt(s[i+1]),lf(s[i+1]))+1.4))
    for i in range(1,s.shape[1]): s[:,i]=np.minimum(s[:,i],s[:,i-1]+1)
    for i in range(s.shape[1]-2,-1,-1): s[:,i]=np.minimum(s[:,i],s[:,i+1]+1)
t=np.clip((s-1.5)/24,0,1); t=g(t*t*(3-2*t),2.5)*(s>0)
im.save('wind.png',t)
# rough depth, 0 far .. 1 near
Y,X=np.meshgrid(np.linspace(0,1,h),np.linspace(0,1,w),indexing='ij'); a=im.load('sum-branches.png',(w,h),alpha=True)[...,3]; L=g(im.lum(im.load('sharp.png',(w,h))),10)
far=np.clip((Y-.5)*.25,0,.12); br=.45+.12*X; wd=np.clip(.62+.3*np.clip((Y-.7)/.3,0,1)+.12*np.clip((X-.8)/.2,0,1)+(L-.35)*.12,0,1); q=far*(1-a)+br*a; q=q*(1-wood)+wd*wood; im.save('depth.png',q)
