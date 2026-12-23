# Packs the painted light for the browser:  render.sh pack.py <work folder> <assets folder>
# Values are cube roots of light / RANGE: fine steps in the dark. front-edge.webp says where the front layer covers the back; cut.webp holds the parts that move, cropped: warm, cool, coverage.
import sys, json, os, subprocess, numpy as np, OpenImageIO as oiio
RAW,OUT=sys.argv[sys.argv.index("--")+1:][:2]; os.makedirs(OUT,exist_ok=True); RANGE=8.
def read(n): b=oiio.ImageBuf(f"{RAW}/{n}.exr"); return b.get_pixels(oiio.FLOAT)
def enc(a): a=a.copy(); a[...,:3]=np.cbrt(np.clip(np.nan_to_num(a[...,:3])/RANGE,0,1)); return a
def full(a,rounds=24):  # colour without its coverage, carried on past the edge, so that no rounding can light up an outline
    a=np.nan_to_num(a.astype("f4")); k=a[...,3:4]; c=np.where(k>.02,a[...,:3]/np.maximum(k,.02),0); w=np.clip((k-.02)/.3,0,1); c=c*w; base=c/np.maximum(w,1e-6); has=(w>0)
    for _ in range(rounds):
        s=np.zeros_like(c); n=np.zeros_like(w)
        for dy,dx in((0,1),(0,-1),(1,0),(-1,0)): s+=np.roll(base*has,(dy,dx),(0,1)); n+=np.roll(has.astype("f4"),(dy,dx),(0,1))
        new=(~has)&(n>0); base=np.where(new,s/np.maximum(n,1),base); has=has|new
    return np.concatenate([np.where(has,base,0),np.clip(k,0,1)],2)
def dither(b): return b+(np.random.default_rng(1).random(b.shape[:2]+(1,))-.5)/255
def save(name,a,q):
    b=(np.clip(dither(a),0,1)*255+.5).astype("u1"); p=f"{RAW}/{name}.png"; o=oiio.ImageOutput.create(p); o.open(p,oiio.ImageSpec(b.shape[1],b.shape[0],b.shape[2],"uint8")); o.write_image(b); o.close()
    subprocess.run(["/opt/homebrew/bin/cwebp","-quiet","-exact","-m","6","-q",str(q),"-sharp_yuv","-alpha_q","100",p,"-o",f"{OUT}/{name}.webp"],check=True); print("INFO",name,b.shape,os.path.getsize(f"{OUT}/{name}.webp")//1000,"kB",flush=True)
for k,q in(("warm",92),("cool",90),("fire",84)): save("back-"+k,enc(read("back-"+k)[...,:3]),q)
f=read("front-warm"); F=enc(full(f)); save("front-warm",F[...,:3],93); save("front-edge",F[...,3:4].repeat(3,2),96)
for k,q in(("cool",90),("fire",84)): save("front-"+k,enc(full(read("front-"+k))[...,:3]),q)
# ---- the parts that move
w=full(read("cut-warm")); c=full(read("cut-cool")+read("cut-fire")*np.array([1,1,1,0],"f4")); H,W=w.shape[:2]; c=c.repeat(2,0).repeat(2,1)[:H,:W]; c[...,3]=w[...,3]
U=lambda x:-.1875+1.375*x/W; Vv=lambda y:-.16+1.2225*y/H; X=lambda u:int((u+.1875)/1.375*W); Yy=lambda v:int((v+.16)/1.2225*H); parts={}; rows=[]; xoff=0
for name,(u0,u1,v0,v1) in dict(lid=(.17,.30,.83,.96),bell=(.71,.83,.80,.955),potlid=(.87,1.0,.5,.72)).items():
    A=w[Yy(v0):Yy(v1),X(u0):X(u1),3]>.004; ys=np.where(A.any(1))[0]; xs=np.where(A.any(0))[0]; x0,x1,y0,y1=int(X(u0)+xs[0]-3),int(X(u0)+xs[-1]+4),int(Yy(v0)+ys[0]-3),int(Yy(v0)+ys[-1]+4); rows.append((name,x0,x1,y0,y1))
hh=max(r[4]-r[3] for r in rows); ww=sum(r[2]-r[1] for r in rows); sheet=np.zeros((hh*3,ww,3),"f4")
for n,x0,x1,y0,y1 in rows: E=enc(w[y0:y1,x0:x1]); sheet[0:y1-y0,xoff:xoff+x1-x0]=E[...,:3]; sheet[hh:hh+y1-y0,xoff:xoff+x1-x0]=enc(c[y0:y1,x0:x1])[...,:3]; sheet[2*hh:2*hh+y1-y0,xoff:xoff+x1-x0]=E[...,3:4]; parts[n]=dict(uv=[U(x0),Vv(y0),U(x1),Vv(y1)],at=[xoff/ww,0,(xoff+x1-x0)/ww,(y1-y0)/hh/3]); xoff+=x1-x0
save("cut",sheet,95)
# ---- the worktop without what lies about: one piece of the front, its light, its coverage, the cool light and the fire, one below the other
CLEAR=(-.018,.685,.656,.845); w=full(read("clear-warm")); H,W=w.shape[:2]; two=lambda n: full(read(n)).repeat(2,0).repeat(2,1)[:H,:W]; x0,x1,y0,y1=X(CLEAR[0]),X(CLEAR[2]),Yy(CLEAR[1]),Yy(CLEAR[3]); E=enc(w[y0:y1,x0:x1])
save("front-clear",np.concatenate([E[...,:3],E[...,3:4].repeat(3,2),enc(two("clear-cool")[y0:y1,x0:x1])[...,:3],enc(two("clear-fire")[y0:y1,x0:x1])[...,:3]]),88)
for k in("warm","cool"): save("env-"+k,enc(read("env-"+k)[...,:3]),92)
s=json.load(open(f"{RAW}/spots.json")); s.update(range=RANGE,cut=parts,clear=[round(v,6) for v in(U(x0),Vv(y0),U(x1),Vv(y1))]); json.dump(s,open(f"{OUT}/spots.json","w")); print("INFO",json.dumps(parts))
