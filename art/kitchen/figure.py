# Cuts figures out of their plain green (or magenta) pictures and gives them the light values of the room:
#   BASE=<first picture> python figure.py -- <assets folder> <name>=<picture.png> ...        writes <name>.webp, colour above coverage, and figures.json
# INNER=1 (2: the same without anything green): figures with green in them; their pictures come from one sheet, so their colours need no evening out.
# FIT=x,y,half w,half h: the part that is the same in all poses, by which they are laid over each other (the head; for the helpers the hat).
# Beside a picture x/concept.png a file x/held.json may say what the figure holds into things of the room: [["wood"|"steel"|"all"|"poly", radius, [[x,y],[x,y],...]], ...], in parts
# of the picture (the radius in parts of its height). limbs.py makes a mask of it. A file x/at.json, [scale, dx, dy], helps where a picture is painted smaller.
# The pictures show what a screen should show; the room is computed in real light and goes through a curve (light.js). So each colour is traced back through that curve.
import sys, json, os, subprocess, numpy as np, OpenImageIO as oiio
OUT=sys.argv[sys.argv.index("--")+1]; ARGS=sys.argv[sys.argv.index("--")+2:]; RANGE=8.; EXPOSURE,CONTRAST=[float(x) for x in __import__("re").search(r"EXPOSURE = ([\d.]+), CONTRAST = ([\d.]+)",open(os.path.dirname(os.path.abspath(__file__))+"/../../src/themes/kitchen/light.js").read()).groups()]
def load(p): b=oiio.ImageBuf(p); a=b.get_pixels(oiio.FLOAT); return a[...,:3]
def blur(a,s):
    r=max(1,int(s*3)); k=np.exp(-.5*(np.arange(-r,r+1)/s)**2); k/=k.sum(); a=np.pad(a,((r,r),(r,r))+((0,0),)*(a.ndim-2),mode="edge"); a=np.apply_along_axis(lambda v:np.convolve(v,k,"valid"),0,a); return np.apply_along_axis(lambda v:np.convolve(v,k,"valid"),1,a).astype("f4")
m=lambda r:np.array(r,"f8").reshape(3,3)
A=m([.6274,.0691,.0164,.3293,.9195,.088,.0433,.0113,.8956]); B=m([1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187])
I=m([.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859]); O=m([1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405])
P=lambda x:15.5*x**6-40.14*x**5+31.96*x**4-6.868*x**3+.4298*x**2+.1191*x-.00232
def shown(c): v=.18*np.maximum(c*EXPOSURE/.18,0)**CONTRAST; v=P(np.clip((np.log2(np.maximum(v@A@I,1e-10))+12.47393)/16.5,0,1)); return np.clip(np.maximum(v@O,0)**2.2@B,0,1)
TABLE=None
def light(srgb):  # through a table, then a few steps for each colour
    global TABLE
    n=33; g=np.linspace(0,1,n); T=np.stack(np.meshgrid(g,g,g,indexing="ij"),-1).reshape(-1,3); lin=np.where(T<=.04045,T/12.92,((T+.055)/1.055)**2.4); w=np.clip(lin,2e-4,.965)
    def back(w,many):
        v=w*.8
        for _ in range(many): v=np.clip(v*(w/np.maximum(shown(v),1e-4))**.6,1e-6,RANGE)
        return v
    if TABLE is None:
        if os.environ.get("INNER"):  # a glowing orange cannot be shown on this film and would turn to salmon: take it as dark as it must be to keep its hue
            k=np.ones(len(w)); steps=np.linspace(1,.64,10); bad=[np.abs(np.cbrt(shown(back(w*x,70)))-np.cbrt(w*x)).max(1) for x in steps]; done=bad[0]<.085
            for x0,x1,e0,e1 in zip(steps,steps[1:],bad,bad[1:]): hit=~done&(e1<.085); k[hit]=x0+(x1-x0)*np.clip((e0[hit]-.085)/np.maximum(e0[hit]-e1[hit],1e-6),0,1); done|=hit
            k[~done]=.64; w=w*k[:,None]
        TABLE=np.cbrt(back(w,160)/RANGE).reshape(n,n,n,3)
    L=TABLE; q=np.clip(srgb,0,1)*(n-1); i=np.minimum(q.astype(int),n-2); f=q-i; o=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1): o=o+L[i[...,0]+a,i[...,1]+b,i[...,2]+c]*(np.where(a,f[...,0],1-f[...,0])*np.where(b,f[...,1],1-f[...,1])*np.where(c,f[...,2],1-f[...,2]))[...,None]
    return o
def grade(F):  # the room is darker than a studio: deep colours go deeper, pale cloth and eyes stay
    y=F@np.array([.2126,.7152,.0722]); sat=(F.max(2)-F.min(2))/np.maximum(F.max(2),1e-3); k=np.clip((sat-.30)/.25,0,1)*np.clip((.62-y)/.35,0,1); D=F**np.array([1.30,1.22,1.12])*np.array([.93,.93,.98]); return (F+(D-F)*k[...,None]).astype("f4")
def even(F,a,G,b):  # each picture is painted a little redder or paler than the last: bring the skin of the head to the values of the first one
    def skin(q,k): h,w=k.shape; yy,xx=np.mgrid[0:h,0:w]; z=(k>.98)&(np.abs(xx/w-.52)<.17)&(np.abs(yy/h-.27)<.09); v=q[z]; return np.median(v,0)
    m,n=skin(F,a),skin(G,b); print("skin",m.round(3),n.round(3)); g=np.clip(np.log(n)/np.log(m),.8,1.3); sat=(F.max(2)-F.min(2))/np.maximum(F.max(2),1e-3); k=np.clip((sat-.25)/.2,0,1)[...,None]; return (F*(1-k)+np.maximum(F,1e-4)**g*k).astype("f4")
def cut(p):
    C=load(p); K=np.median(np.concatenate([C[:8].reshape(-1,3),C[-8:].reshape(-1,3),C[:,:8].reshape(-1,3),C[:,-8:].reshape(-1,3)]),0); pink=K[0]>.5; over=np.minimum(C[...,0],C[...,2])-C[...,1] if pink else C[...,1]-np.maximum(C[...,0],C[...,2]); full=min(K[0],K[2])-K[1] if pink else K[1]-max(K[0],K[2]); a=1-np.clip((over-.03)/(full*.86-.03),0,1); a=np.clip((a-.06)/.88,0,1)
    F=(C-(1-a[...,None])*K)/np.maximum(a[...,None],.08); F[...,1]=F[...,1] if pink else np.minimum(F[...,1],np.maximum(F[...,0],F[...,2])); F=np.clip(F,0,1)
    if os.environ.get("INNER")=="1": inner=(blur((over>.45*full).astype("f4"),2.)<.004); a=np.where(inner,1,a); F=np.where(inner[...,None],C,F)  # green things that the figure wears or holds stay green
    sure=(blur((a>.97).astype("f4"),1.6)>.93).astype("f4"); n=blur(sure,2.4)[...,None]; near=blur(F*sure[...,None],2.4)/np.maximum(n,1e-4); t=blur(sure,1.)[...,None]; F=np.where(n>1e-3,near*(1-t)+F*t,F); a=np.clip((a-.38)/.57,0,1)  # the outermost line has the green of the ground in it: it takes the colour from further in
    wide=blur(sure,9)[...,None]; far=blur(F*sure[...,None],9)/np.maximum(wide,1e-4); F=np.where((a[...,None]<.02)&(n<=1e-3),far,F); print("key",K.round(2)); return F,a
def fit(p,base,at=None):  # poses are painted one by one: find how far the head has moved or grown against the first picture, so that it stays where it is when the pose changes
    def edge(q,k):
        g=load(q)@np.array([.3,.6,.1]); g=blur(g,2)[::2,::2]; h,w=g.shape; yy,xx=np.mgrid[0:h,0:w]; sx,sy=(xx-w/2)*k+w/2,(yy-h/2)*k+h/2; x0=np.clip(sx.astype(int),0,w-2); y0=np.clip(sy.astype(int),0,h-2); fx,fy=np.clip(sx-x0,0,1),np.clip(sy-y0,0,1); g=g[y0,x0]*(1-fx)*(1-fy)+g[y0,x0+1]*fx*(1-fy)+g[y0+1,x0]*(1-fx)*fy+g[y0+1,x0+1]*fx*fy; dy,dx=np.gradient(g); return np.hypot(dx,dy)
    SPAN=at and (at[0]-.03,at[0]+.0301); X,Y=(at[1],at[2]) if at else (0,0); B=edge(base,1.); h,w=B.shape; yy,xx=np.mgrid[0:h,0:w]; fx,fy,fw,fh=[float(v) for v in os.environ.get("FIT",".51,.36,.24,.25").split(",")]; W=np.exp(-(((xx/w-fx)/fw)**4+((yy/h-fy)/fh)**4)); fb=np.conj(np.fft.rfft2((B-B.mean())*W)); best=(-1,)
    for k in np.arange(*(SPAN or ((.97,1.0301) if os.environ.get("INNER") else (.94,1.0601))),.005):
        E=edge(p,k); E=np.roll(E,(-int(Y/2),-int(X/2)),(0,1)); c=np.fft.irfft2(np.fft.rfft2((E-E.mean())*W)*fb,s=E.shape); r=60; c=np.roll(c,(r,r),(0,1))[:2*r+1,:2*r+1]; i=np.unravel_index(c.argmax(),c.shape); v=c.max()/np.linalg.norm((E-E.mean())*W)/np.linalg.norm((B-B.mean())*W)
        if v>best[0]: best=(v,k,(i[1]-r)*2+int(X/2)*2,(i[0]-r)*2+int(Y/2)*2)
    return best  # a point q of the new picture lies at ((q-c)/k+c)-(dx,dy) in the first one
def held(p,F,a):
    q=os.path.join(os.path.dirname(os.path.abspath(p)),"held.json")
    if not os.path.exists(q): return None
    H,W=a.shape; yy,xx=np.mgrid[0:H,0:W].astype("f4"); M=np.zeros((H,W),"f4"); r,g,b=F[...,0],F[...,1],F[...,2]
    for kind,rad,pts in json.load(open(q)):
        d=np.full((H,W),1e9,"f4")
        for (ax,ay),(bx,by) in zip(pts,pts[1:] if len(pts)>1 else pts): ax,ay,bx,by=ax*W,ay*H,bx*W,by*H; vx,vy=bx-ax,by-ay; t=np.clip(((xx-ax)*vx+(yy-ay)*vy)/max(vx*vx+vy*vy,1e-6),0,1); d=np.minimum(d,np.hypot(xx-ax-t*vx,yy-ay-t*vy))
        zone=np.clip((rad*H-d)/3,0,1); y=.3*r+.6*g+.1*b; sat=(F.max(2)-F.min(2))/np.maximum(F.max(2),1e-3)
        ok=np.ones_like(d) if kind=="all" else np.clip((g/np.maximum(r,1e-3)-.52)/.08,0,1) if kind=="wood" else np.clip((.30-sat)/.10,0,1)
        if kind=="poly": ok=np.zeros((H,W),"f4"); P=np.array(pts)*[W,H]; n=len(P); ins=np.zeros((H,W),bool)
        if kind=="poly":
            for (ax,ay),(bx,by) in zip(P,np.roll(P,-1,0)): ins^=((ay>yy)!=(by>yy))&(xx<(bx-ax)*(yy-ay)/(by-ay+1e-9)+ax)
            zone=np.clip(blur(ins.astype("f4"),1.5)*2.4-.25,0,1); ok=np.ones_like(d)
        elif kind!="all": ok=(blur(ok,2.5)>.5).astype("f4"); ok=(blur(ok,4)>.35).astype("f4"); ok=blur(ok,1.)
        M=np.maximum(M,zone*ok)
    return M
J={}; f=OUT+"/figures.json"
if os.path.exists(f): J=json.load(open(f))
if __name__=="__main__":
    BASE=os.environ.get("BASE")
    for x in ARGS:
        name,p=x.split("=",1); F,a=cut(p); F=F if not BASE or os.environ.get("INNER") or os.path.abspath(BASE)==os.path.abspath(p) else even(F,a,*cut(BASE)); ys=np.where((a>.1).any(1))[0]; xs=np.where((a>.1).any(0))[0]; x0,x1,y0,y1=max(0,xs[0]-6),min(a.shape[1],xs[-1]+7),max(0,ys[0]-6),min(a.shape[0],ys[-1]+7); x1-=(x1-x0)%2; y1-=(y1-y0)%2; F,a=F[y0:y1,x0:x1],a[y0:y1,x0:x1]
        e=light(grade(F)); s=np.concatenate([e,np.repeat(a[...,None],3,2)],0); b=(np.clip(s,0,1)*255+.5).astype("u1"); t="/tmp" if 0 else os.path.dirname(os.path.abspath(p)); q=f"{t}/{name}-cut.png"; o=oiio.ImageOutput.create(q); o.open(q,oiio.ImageSpec(b.shape[1],b.shape[0],3,"uint8")); o.write_image(b); o.close(); subprocess.run(["/opt/homebrew/bin/cwebp","-quiet","-m","6","-q","93","-sharp_yuv",q,"-o",f"{OUT}/{name}.webp"],check=True)
        J[name]=dict(w=int(x1-x0),h=int(y1-y0),x=int(x0),y=int(y0),W=int(load(p).shape[1]),H=int(load(p).shape[0])); 
        if BASE and os.path.abspath(BASE)!=os.path.abspath(p): h=os.path.join(os.path.dirname(os.path.abspath(p)),"at.json"); v,k,dx,dy=fit(p,BASE,json.load(open(h)) if os.path.exists(h) else None); j=J[name]; j.update(x=round(float((j["x"]-j["W"]/2)/k+j["W"]/2-dx),1),y=round(float((j["y"]-j["H"]/2)/k+j["H"]/2-dy),1),w=round(float(j["w"]/k),1),h=round(float(j["h"]/k),1)); print("fit",name,round(float(v),3),"scale",round(float(k),3),dx,dy)
        print("INFO",name,J[name],os.path.getsize(f"{OUT}/{name}.webp")//1000,"kB",flush=True)
    json.dump(J,open(f,"w"))
