# Lays the rendered light into sheets for the browser:  Blender -b --python pack.py -- <work folder>
# The window is empty in the picture of the room, so the cut-outs lie there, and in a strip below. Every kind of light has the same layout.
# Values are linear light / range, cube root: fine steps in the dark, where this scene lives. plates.json holds ranges and places.
import sys, json, os, glob, subprocess, numpy as np, OpenImageIO as oiio
OUT=sys.argv[sys.argv.index("--")+1]; RAW=OUT+"/raw/"; info=json.load(open(RAW+"rounds.json")); box,L=info["box"],info["rounds"]
SIZE={"cold":1,"candle":1,"hearth":1,"flames":.5,"brazier":.5,"gem":.5,"mana":.5,"tint":.5}; RANGE={}; GLASS=("flask_large_glass","flask_small_glass","glass_fast_bulb")
def read(name,parts=("",)):
    i=oiio.ImageInput.open(RAW+name+".exr"); got={}; k=0
    while i.seek_subimage(k,0):
        s=i.spec(); a=i.read_image(k,0,0,s.nchannels,"float").reshape(s.height,s.width,-1); key=s.channelnames[0].rsplit(".",1)[0].split(".")[-1] if "." in s.channelnames[0] else ""; full=np.zeros((s.full_height,s.full_width,s.nchannels),"f4"); full[s.y:s.y+s.height,s.x:s.x+s.width]=a; got[key]=full; k+=1
    i.close(); return got
def bleed(rgb,al,steps):  # carry the colour of an edge past it, so that a small move of the head shows no seam
    solid=al>.2; rgb=np.where(solid[...,None],rgb/np.maximum(al,.2)[...,None],0); m=solid.astype("f4")
    for r in steps:
        s=np.zeros_like(rgb); t=np.zeros_like(m); w=m[...,None]
        for dy,dx in((-r,0),(r,0),(0,-r),(0,r),(-r,-r),(r,r),(-r,r),(r,-r)): s+=np.roll(rgb*w,(dy,dx),(0,1)); t+=np.roll(m,(dy,dx),(0,1))
        f=(m<.5)&(t>0); rgb=np.where(f[...,None],s/np.maximum(t,1e-6)[...,None],rgb); m=np.where(f,1,m)
    return rgb
def save(name,a,quality=None,scale=1):
    a=np.clip(a,0,1)
    if scale!=1: k=round(1/scale); h,w=a.shape[0]//k*k,a.shape[1]//k*k; a=a[:h,:w].reshape(h//k,k,w//k,k,-1).mean((1,3))
    b=(a*255+.5).astype("u1"); p=f"{OUT}/{name}.png"; o=oiio.ImageOutput.create(p); o.open(p,oiio.ImageSpec(b.shape[1],b.shape[0],b.shape[2],"uint8")); o.write_image(b); o.close(); print("SHEET",name,b.shape)
    subprocess.run(["/opt/homebrew/bin/cwebp","-quiet","-exact","-m","6",*(["-lossless"] if quality is None else ["-q",str(quality),"-sharp_yuv","-alpha_q","100"]),p,"-o",f"{OUT}/{name}.webp"],check=True); print("SIZE",name,os.path.getsize(f"{OUT}/{name}.webp")//1000,"kB")
# ---- the layout, from the first light
back=read("back-cold")[""]; H,W=back.shape[:2]; al=back[...,3]; g=8; gh=(H*2)//g; gw=W//g; occ=np.zeros((gh,gw),bool); a=al[:H//g*g,:gw*g].reshape(H//g,g,gw,g).max((1,3))>0
for dy in(-2,-1,0,1,2):
    for dx in(-2,-1,0,1,2): occ[:H//g]|=np.roll(a,(dy,dx),(0,1))
occ[:, :1]=occ[:,-1:]=True; at={}; pad=max(6,W//400)
rect={k:(max(0,int(b[0]*W)-pad),max(0,int((1-b[3])*H)-pad),min(W,int(b[2]*W)+pad+1),min(H,int((1-b[1])*H)+pad+1)) for k,b in box.items()}
for k in sorted(rect,key=lambda k:-(rect[k][3]-rect[k][1])*1000-(rect[k][2]-rect[k][0])):
    x0,y0,x1,y1=rect[k]; ox,oy=x0%g,y0%g; w=-(-(x1-x0+ox)//g); h=-(-(y1-y0+oy)//g); S=np.pad(occ.astype("i4").cumsum(0).cumsum(1),((1,0),(1,0))); free=(S[h:,w:]-S[:-h,w:]-S[h:,:-w]+S[:-h,:-w])==0; r,c=np.argwhere(free)[0]; occ[r:r+h,c:c+w]=True; at[k]=(int(c*g+ox-x0),int(r*g+oy-y0))
used=max(rect[k][3]+at[k][1] for k in at); HS=max(H,-(-used//16)*16); print("LAYOUT",W,H,"sheet",HS,"cut-outs",len(at))
where={k:i for i,G in enumerate(L) for k in G}; alpha=np.ones((HS,W,1),"f4")
def sheet(kind,key):
    out=np.zeros((HS,W,3),"f4"); b=read("back-"+kind); ref=b[""] if "" in b else b["Combined"]; pick=(lambda d:d[""][...,:3]) if kind!="tint" else (lambda d:d["Diffuse Color"][...,:3]+.55*d["Glossy Color"][...,:3])
    out[:H]=bleed(pick(b),ref[...,3],(1,1,2,3,5,8,13,20)); cuts=[read(f"cut{i}-{kind}") for i in range(len(L))]
    hole=np.zeros((HS,W),bool)
    for k,(dx,dy) in at.items():
        x0,y0,x1,y1=rect[k]; d=cuts[where[k]]; A=(d[""] if "" in d else d["Combined"])[y0:y1,x0:x1,3]; c=pick(d)[y0:y1,x0:x1]; c=c if k in GLASS else bleed(c,A,(1,1,2,3)+((4,6,9) if pad>9 else ())); Y,X=slice(y0+dy,y1+dy),slice(x0+dx,x1+dx); out[Y,X]=np.maximum(c,0)
        if k in GLASS: alpha[Y,X,0]=np.clip(A,0,1)
    return out
for kind,s in SIZE.items():
    if not os.path.exists(RAW+f"back-{kind}.exr"): print("MISSING",kind); continue
    a=sheet(kind,""); v=a[a.max(2)>0]; q=np.quantile(v,(.5,.99,.999,.9999)); top=float(max(.02,min(q[3],6 if kind!="tint" else 1))); RANGE[kind]=round(top,4); print("LIGHT",kind,"middle %.4f, 99%% %.3f, 99.9%% %.3f, 99.99%% %.3f, most %.1f"%(*q,v.max()))
    e=np.cbrt(np.clip(a/top,0,1)); save(kind,np.concatenate([e,alpha],2) if kind=="tint" else e,84 if s==1 else 86,s)
if os.path.exists(RAW+"env.exr"): e=read("env")[""][...,:3]; save("env",np.cbrt(np.clip(e/8,0,1)),90)
out=dict(size=[W,H,HS],range=RANGE,at={k:[round(dx/W,6),round(dy/HS,6)] for k,(dx,dy) in at.items()},box={k:[round(v,4) for v in b] for k,b in box.items()})
# ---- the valley, and the beast in a strip below it
if os.path.exists(RAW+"valley-moon.exr"):
    z=read("valley-depth"); d=z["Depth"][...,0]; h,w=d.shape; bz=read("beast-depth") if os.path.exists(RAW+"beast-depth.exr") else None; B=bz["Combined"][...,3] if bz else np.zeros((h,w),"f4"); r,c=np.where(B>.01); y0,y1,x0,x1=(max(0,r.min()-12)//4*4,min(h,r.max()+12),max(0,c.min()-12)//4*4,min(w,c.max()+12)) if len(r) else(0,0,0,0); bh=-(-(y1-y0)//4)*4; HV=h+bh
    out["valley"]=dict(size=[w,h,HV],range={},beast=[x0/w,y0/h,x1/w,y1/h],shift=[-x0/w,(h-y0)/HV]); far=lambda q:np.where(q>1e5,1,np.clip(np.log(np.maximum(q,1)/120)/math_log,0,.996)); math_log=np.log(3000/120)
    for kind in("haze","moon","fire"):
        a=np.zeros((HV,w,3),"f4"); b=read("valley-"+kind)[""]; a[:h]=bleed(b[...,:3],b[...,3],(1,1,2,3,5,8))
        if bz: q=read("beast-"+kind)[""][y0:y1,x0:x1]; a[h:h+y1-y0,:x1-x0]=bleed(q[...,:3],q[...,3],(1,1,2,3,5,8))
        v=a[a.max(2)>0]; top=float(np.quantile(v,.9998)); out["valley"]["range"][kind]=round(top,4); print("VALLEY",kind,"middle %.4f 99.9%% %.3f"%tuple(np.quantile(v,(.5,.999)))); save("valley-"+kind,np.cbrt(np.clip(a/top,0,1)),84)
    a=np.zeros((HV,w,3),"f4"); cover=read("valley-haze")[""][...,3]; a[:h,:,0]=far(d); a[:h,:,1]=cover
    if bz: a[h:h+y1-y0,:x1-x0,0]=far(bz["Depth"][y0:y1,x0:x1,0]); a[h:h+y1-y0,:x1-x0,1]=read("beast-haze")[""][y0:y1,x0:x1,3]
    a[...,0]=np.round(a[...,0]*85)*3/255; save("valley-form",a,None,.5)
json.dump(out,open(OUT+"/plates.json","w"),separators=(",",":"),default=lambda v:v.item()); print("DONE")
