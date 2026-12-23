# key.py name.png ... : takes the green out of the painted arms and puts them into the theme. Run with a python that has numpy:
#   /Applications/Blender.app/Contents/Resources/5.*/python/bin/python3* key.py chop.png stir.png ladle.png jar.png
import sys,os,subprocess as S,numpy as np
import json
ROOT={"chop":"left","take":"left","stir":"right","ladle":"right","jar":"top"}; LINES={}   # where the arm comes in
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../../src/themes/kitchen-top")
for f in sys.argv[1:]:
    w,h=map(int,S.check_output(["magick","identify","-format","%w %h",f]).split()); a=np.frombuffer(S.check_output(["magick",f,"-depth","8","rgb:-"]),np.uint8).reshape(h,w,3)/255
    r,g,b=a[...,0],a[...,1],a[...,2]; m=np.maximum(r,b); k=np.clip((g-m-.03)/.92,0,1); k=np.where(g>m,k,0); al=1-k; al=np.clip((al-.10)/.86,0,1)   # how much green ground shines through
    c=np.stack([r,np.minimum(g,np.maximum(m-.0,0)),b],-1)/np.maximum(1-k,.08)[...,None]; c[...,1]=np.minimum(c[...,1],np.maximum(c[...,0],c[...,2])); c=np.clip(c,0,1)
    # the edge takes the colour of the skin beside it, so that no dark or green line is left
    for _ in range(5):
        s=np.zeros_like(c); n=np.zeros((h,w)); q=(al>.98).astype(float) if _==0 else q2
        for dy in(-1,0,1):
            for dx in(-1,0,1): s+=np.roll(c*q[...,None],(dy,dx),(0,1)); n+=np.roll(q,(dy,dx),(0,1))
        new=(q==0)&(n>0); c[new]=s[new]/n[new][:,None]; q2=np.maximum(q,new)
    ys,xs=np.where(al>.02); print(f,w,h,"box",xs.min(),ys.min(),xs.max(),ys.max())
    # the middle line: for each step along the arm the middle of what is there, smoothed. a: from the root to the tool, n: across
    n=os.path.splitext(os.path.basename(f))[0]; m2=al if ROOT[n]!="top" else al.T; m2=m2[:,::-1] if ROOT[n]=="right" else m2; hit=m2>.5; N=m2.shape[1]; top=np.where(hit.any(0),hit.argmax(0),np.nan); bot=np.where(hit.any(0),m2.shape[0]-1-hit[::-1].argmax(0),np.nan); mid=(top+bot)/2; q=np.isnan(mid); mid[q]=np.interp(np.flatnonzero(q),np.flatnonzero(~q),mid[~q])
    pad=np.concatenate([2*mid[0]-mid[60:0:-1],mid,2*mid[-1]-mid[-2:-62:-1]]); kern=np.hanning(121); mid=np.convolve(pad,kern/kern.sum(),"valid"); LINES[n]={"root":ROOT[n],"w":w,"h":h,"line":[round(float(mid[min(N-1,i)]),1) for i in range(0,N+20,20)]}
    out=(np.concatenate([c,al[...,None]],-1)*255+.5).astype(np.uint8).tobytes(); p="/tmp/%s-key.png"%n if not os.environ.get("TMPDIR") else os.environ["TMPDIR"]+"/%s-key.png"%n
    S.run(["magick","-size","%dx%d"%(w,h),"-depth","8","rgba:-",p],input=out,check=True); S.run(["cwebp","-quiet","-q","90","-alpha_q","95","-m","6","-sharp_yuv",p,"-o",OUT+"/arm-%s.webp"%n],check=True)
p=OUT+"/arms.json"; old=json.load(open(p)) if os.path.exists(p) else {}; old.update(LINES); json.dump(old,open(p,"w"))
