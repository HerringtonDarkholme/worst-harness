# The lamps of the loading picture one after another: sums of the lights that plate.py has baked apart (lampl, lampr, lampm, ring), coded like the plates.
#   render.sh plate.py <folder>/lamps 4096 48 back:lampl,back:lampr,back:lampm,back:ring,front:lampl,front:lampr,front:lampm,front:ring     python loading.py <folder>     then loading.mjs
import numpy as np,OpenImageIO as o,subprocess,sys
D=sys.argv[1]; r=lambda l,k:np.nan_to_num(o.ImageBuf(f"{D}/lamps/{l}-{k}.exr").get_pixels(o.FLOAT))
for l in("back","front"):
    P={k:r(l,k) for k in("ring","lampl","lampr","lampm")}
    for n,W in(("ring",dict(ring=3.6)),("left",dict(ring=2.5,lampl=1,lampm=.08)),("right",dict(ring=.8,lampl=1,lampr=1,lampm=.35))):
        a=sum(P[k]*w for k,w in W.items()); c=a[...,:3]
        if l=="front": k=P["ring"][...,3:4]; c=np.where(k>.02,c/np.maximum(k,.02),0)
        b=(np.cbrt(np.clip(c/8,0,1))*255+.5).astype("u1"); q=o.ImageOutput.create(f"{D}/{l}-{n}.png"); q.open(f"{D}/{l}-{n}.png",o.ImageSpec(b.shape[1],b.shape[0],3,"uint8")); q.write_image(b); q.close(); print(l,n,b.mean())
