# What lets a painted figure move (src/themes/kitchen/figure.js), made after figure.py has cut its pictures:
#   <name>-arms.webp  half size. Above: one arm in red, one in green, one in blue, each with what it holds. Below: green what is held into things of the room; red the hole an arm leaves in the body, blue the same with its shadow
#   <name>-body.webp  half size, colour above coverage: the body beside an arm, grown in under it
#   <name>-shut.webp  the skin around the eyes when they are closed, laid exactly over the open ones
#   python limbs.py -- <assets folder> <job.json>     { base: picture, poses: { name: { picture, shut: picture, eyes: [[x,y,half w,half h],...], arms: [[[x,y],...], ...] } }, own, plain, least, close, and for a pose again (under its arms the first picture is seen as it is) }
# With "traced": true the outlines are exact and in parts of the pose's own picture. Otherwise an arm is where the pose differs from the first picture, inside a rough outline. All other places are parts of the FIRST picture, or with "own": true of the pose's own; then figures.json says where the eyes are.
import sys, json, os, subprocess, numpy as np, OpenImageIO as oiio
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from figure import load, blur, cut, fit, light, grade, even, held
OUT=sys.argv[sys.argv.index("--")+1]; JOB=json.load(open(sys.argv[sys.argv.index("--")+2])); HERE=os.path.dirname(os.path.abspath(sys.argv[sys.argv.index("--")+2])); at=lambda p:os.path.join(HERE,p)
def save(a,q,*how): b=np.ascontiguousarray((np.clip(a,0,1)*255+.5).astype("u1")); t=at("limbs-tmp.png"); o=oiio.ImageOutput.create(t); o.open(t,oiio.ImageSpec(b.shape[1],b.shape[0],3,"uint8")); o.write_image(b); o.close(); subprocess.run(["/opt/homebrew/bin/cwebp","-quiet","-m","6",*how,t,"-o",q],check=True); os.remove(t); return os.path.getsize(q)
def sample(a,x,y): h,w=a.shape[:2]; x0=np.clip(np.floor(x).astype(int),0,w-2); y0=np.clip(np.floor(y).astype(int),0,h-2); fx=np.clip(x-x0,0,1); fy=np.clip(y-y0,0,1); fx,fy=(fx[...,None],fy[...,None]) if a.ndim>2 else (fx,fy); return a[y0,x0]*(1-fx)*(1-fy)+a[y0,x0+1]*fx*(1-fy)+a[y0+1,x0]*(1-fx)*fy+a[y0+1,x0+1]*fx*fy
def inside(pts,W,H): yy,xx=np.mgrid[0:H,0:W].astype("f4"); P=np.array(pts)*[W,H]; ins=np.zeros((H,W),bool); [ins.__ixor__(((ay>yy)!=(by>yy))&(xx<(bx-ax)*(yy-ay)/(by-ay+1e-9)+ax)) for (ax,ay),(bx,by) in zip(P,np.roll(P,-1,0))]; return ins
def biggest(m,least=.12):  # the parts of a mask that are large, without holes
    lab=np.zeros(m.shape,int); n=0; H,W=m.shape; sizes=[]
    def flood(free,y,x):
        seen=np.zeros(m.shape,bool); st=[(y,x)]
        while st:
            y,x=st.pop()
            if seen[y,x] or not free[y,x]: continue
            a=x; 
            while a>0 and free[y,a-1] and not seen[y,a-1]: a-=1
            b=x
            while b<W-1 and free[y,b+1] and not seen[y,b+1]: b+=1
            seen[y,a:b+1]=True
            for yy in (y-1,y+1):
                if 0<=yy<H:
                    r=free[yy,a:b+1]&~seen[yy,a:b+1]; i=np.where(r&~np.r_[False,r[:-1]])[0]; st+= [(yy,a+int(k)) for k in i]
        return seen
    left=m.copy(); parts=[]
    while left.any(): y,x=np.unravel_index(left.argmax(),m.shape); s=flood(left,y,x); parts.append((s.sum(),s)); left&=~s
    if not parts: return m
    top=max(k for k,_ in parts); out=np.zeros(m.shape,bool)
    for k,s in parts:
        if k>top*least: out|=s
    pad=np.pad(out,1); keep=m.shape; ground=~pad; 
    m2=ground; H,W=pad.shape; m=pad; seen=flood(m2,0,0); return ~seen[1:-1,1:-1]
base=at(JOB["base"]); J=json.load(open(OUT+"/figures.json")); FB,AB=cut(base); INFO={}
for name,p in JOB["poses"].items():
    q=at(p["picture"]); same=os.path.abspath(q)==os.path.abspath(base); F,a=(FB,AB) if same else cut(q); H,W=a.shape; h=os.path.join(os.path.dirname(q),"at.json"); _,k,dx,dy=(1,1.,0,0) if same else fit(q,base,json.load(open(h)) if os.path.exists(h) else None)
    yy,xx=np.mgrid[0:H,0:W].astype("f4"); bx,by=((xx-W/2)/k+W/2-dx,(yy-H/2)/k+H/2-dy); there=(lambda pts:pts) if JOB.get("own") else lambda pts:[[((x*W+dx-W/2)*k+W/2)/W,((y*H+dy-H/2)*k+H/2)/H] for x,y in pts]  # place in the first picture of each point here, and back
    pre=p.get("name",name); s=J[pre]; X0,Y0=(int(round((s["x"]+dx-W/2)*k+W/2)),int(round((s["y"]+dy-H/2)*k+H/2))) if not same else (int(s["x"]),int(s["y"])); w,h=int(round(s["w"]*k)),int(round(s["h"]*k)); crop=lambda m:m[Y0:Y0+h,X0:X0+w]
    if p.get("arms"):
        E=F if JOB.get("plain") else even(F,a,FB,AB); g=.45; now=E*a[...,None]+g*(1-a[...,None]); rest=sample(FB*AB[...,None]+g*(1-AB[...,None]),bx,by); away=np.sqrt((blur(now-rest,1.6)**2).sum(2)); M=np.zeros((H,W,3),"f4")
        for i,pts in enumerate(p["arms"]):
            if p.get("traced"): m=np.clip((blur(inside(pts,W,H).astype("f4"),1.3)-.12)/.6,0,1); M[...,i]=np.minimum(m,1-M[...,:i].max(2)) if i else m; continue
            ins=inside(there(pts),W,H); d=(away>JOB.get("least",.075))&ins; r=JOB.get("close",5); d=(blur(d.astype("f4"),r)>.42)&ins; d=biggest(d); d=blur(d.astype("f4"),max(2,r*.6))>.45; m=np.clip((blur(d.astype("f4"),1.6)-.22)/.5,0,1); M[...,i]=m
            for j in range(i): M[...,i]=np.minimum(M[...,i],1-M[...,j])
        m=crop(M)[::2,::2]; hold=held(q,F,a); hold=np.zeros(a.shape,"f4") if hold is None else hold; U=M.max(2); wide=lambda r,b:np.clip(blur((blur(U,r)>.04).astype("f4"),b)*1.15,0,1); hold=np.stack([wide(2.6,1.2),hold,np.maximum(wide(9,7),0)],2); hold=crop(hold)[::2,::2]
        # what a moving arm uncovers beside it: the colours of the body around the arm, grown in under it, and how far the body goes
        z=2; big=blur(U,3.2)>.035; far=((~big)&(a>.97)).astype("f4")[::z,::z]; none=(~big).astype("f4")[::z,::z]; E=(F if JOB.get("plain") else even(F,a,FB,AB))[::z,::z]; al=a[::z,::z]; S=0; n0=1e-12; T=0; n1=1e-12
        for sg,wt in((1.2,1.),(3,.01),(7,1e-4),(16,1e-6),(40,1e-8)): S=S+blur(E*far[...,None],sg)*wt; n0=n0+blur(far,sg)[...,None]*wt; T=T+blur(al*none,sg)*wt; n1=n1+blur(none,sg)*wt
        keep=far[...,None]; fill=E*keep+S/n0*(1-keep); body_=np.where(none>0,al,np.clip((T/n1-.4)/.2,0,1))
        if p.get("again"): soft=blur(big.astype("f4"),2)[::z,::z]; fill=E*(1-soft[...,None])+sample(FB,bx,by)[::z,::z]*soft[...,None]; body_=al*(1-soft)+sample(AB[...,None],bx,by)[::z,::z,0]*soft  # these lie so well over the first picture that it can show what is really there, such as a plate
        c4=lambda m:m[Y0//z:(Y0+h)//z,X0//z:(X0+w)//z]; save(np.concatenate([light(grade(np.clip(c4(fill),0,1).astype("f4"))),np.repeat(c4(body_)[...,None],3,2)],0),f"{OUT}/{pre}-body.webp","-q","82","-sharp_yuv"); n=save(np.concatenate([m,hold],0),f"{OUT}/{pre}-arms.webp","-q","88","-sharp_yuv"); print("arms",name,m.shape,n//1000,"kB",flush=True)
        view=now*(1-.55*M.max(2)[...,None])+.55*M; b=(np.clip(view,0,1)*255).astype("u1"); o=oiio.ImageOutput.create(at(f"see-{pre}.png")); o.open(at(f"see-{pre}.png"),oiio.ImageSpec(W,H,3,"uint8")); o.write_image(b); o.close()
    if p.get("shut"):
        z=at(p["shut"]); G,b=cut(z); eyes=np.array(p["eyes"]); hw,hh=eyes[:,2].max(),eyes[:,3].max(); box=[eyes[:,0].min()-2.3*hw,eyes[:,1].min()-2.9*hh,eyes[:,0].max()+2.3*hw,eyes[:,1].max()+2.3*hh]; (x0,y0),(x1,y1)=there([box[:2],box[2:]]); x0,x1,y0,y1=int(x0*W),int(x1*W),int(y0*H),int(y1*H)
        # lay it over the open picture: brows, mouth and cheeks are the same in both. A wider look around the face finds the shift
        def edge(q): g=blur(q@np.array([.3,.6,.1],"f4"),1.2); gy,gx=np.gradient(g); return np.hypot(gx,gy)
        px,py=int((x1-x0)*.5),int((y1-y0)*.45); u0,u1,v0,v1=max(8,x0-px),min(W-8,x1+px),max(8,y0-py),min(H-8,y1+py); A=edge(F[v0:v1,u0:u1]); wgt=np.ones_like(A); wgt[:]=1; Yv,Xv=np.mgrid[v0:v1,u0:u1]
        for ex,ey,ew,eh in p["eyes"]: (cx,cy),=there([[ex,ey]]); wgt*=1-np.exp(-(((Xv-cx*W)/(ew*W*1.35))**4+((Yv-cy*H)/(eh*H*1.5))**4))
        best=(1e9,0,0)
        for sy in range(-7,8):
            for sx in range(-7,8):
                e=(((edge_all:=globals().setdefault("_e",{})).setdefault(z,edge(G))[v0+sy:v1+sy,u0+sx:u1+sx]-A)**2*wgt).sum()/wgt.sum()
                if e<best[0]: best=(e,sx,sy)
        _,sx,sy=best; C=G[y0+sy:y1+sy,x0+sx:x1+sx]; D=(F if same or JOB.get("plain") else even(F,a,FB,AB))[y0:y1,x0:x1]; Yv,Xv=np.mgrid[y0:y1,x0:x1]; ring=np.ones(C.shape[:2],"f4")
        for ex,ey,ew,eh in p["eyes"]: (cx,cy),=there([[ex,ey]]); ring*=1-np.exp(-(((Xv-cx*W)/(ew*W*1.5))**2+((Yv-cy*H)/(eh*H*1.6))**2)**2)
        r=max(4,int((y1-y0)*.10)); n=np.maximum(blur(ring,r),1e-3)[...,None]; gain=(blur(np.maximum(D,.004)*ring[...,None],r)/n+.01)/(blur(np.maximum(C,.004)*ring[...,None],r)/n+.01); C=np.clip(C*np.clip(gain,.6,1.6),0,1); n=save(light(grade(C)),f"{OUT}/{pre}-shut.webp","-q","92","-sharp_yuv")
        X=lambda x:((x-W/2)/k+W/2-dx)/W; Y=lambda y:((y-H/2)/k+H/2-dy)/H; INFO[pre]=dict(box=[round(float(v),5) for v in (X(x0),Y(y0),(x1-x0)/k/W,(y1-y0)/k/H)]); INFO[pre].update(dict(eyes=[[round(float(v),4) for v in (X(ex*W),Y(ey*H),ew/k,eh/k)] for ex,ey,ew,eh in p["eyes"]]) if JOB.get("own") else {}); print("shut",name,"shift",sx,sy,INFO[pre]["box"],n//1000,"kB",flush=True); globals()["_e"].clear()
for n,b in INFO.items(): J[n].update(b)
json.dump(J,open(OUT+"/figures.json","w"))
