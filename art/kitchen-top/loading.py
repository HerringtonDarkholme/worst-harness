# The loading scene of the kitchen:  <a python with numpy> loading.py <folder of all.sh>     no Blender: it is made of rest.png and full.png. Writes assets/loading/kitchen-*.webp and says where they lie (index.html has the numbers)
#   kitchen-<shape>.webp   the lit table without the baking paper. The wood under it is put together, plank by plank, from the free wood at both ends of the wide picture (the planks lie alike in all three)
#   kitchen-<shape>-sheet.webp   the paper from the spindle down to the torn edge, with its shadow, on nothing: it is pulled out        kitchen-fire.webp   only the light of the flames, on black
import sys,os,json,subprocess as S,numpy as np
D=os.path.dirname(os.path.abspath(__file__)); O=sys.argv[1]; OUT=D+"/../../assets/loading"; sys.path.insert(0,D); sys.dont_write_bytecode=True; import places as PL
BX,BY=280,150; SEAMS=[55,374,673,1012,1291,1601,1950,2239]; SHIFT=dict(tall=145,mid=0,wide=0); FREE=590   # the gaps between the planks in the wide picture; how much further down they are; how much wood is free at an end
def load(f): w,h=map(int,S.check_output(["magick","identify","-format","%w %h",f]).split()); return np.frombuffer(S.check_output(["magick",f,"-depth","8","rgb:-"]),np.uint8).reshape(h,w,3).astype(np.float32)/255
def save(a,name,width,q,alpha=90):
    h,w,n=a.shape; p="%s/%s.png"%(O,name); S.run(["magick","-size","%dx%d"%(w,h),"-depth","8",("rgba" if n==4 else "rgb")+":-","-filter","Mitchell","-resize","%dx"%width,p],input=(np.clip(a,0,1)*255+.5).astype(np.uint8).tobytes(),check=True)
    f="%s/%s.webp"%(OUT,name); S.run(["cwebp","-quiet","-m","6","-q",str(q),"-alpha_q",str(alpha),"-sharp_yuv",p,"-o",f],check=True); print(name,os.path.getsize(f))
step=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def blur(a,r):
    for ax in(0,1):
        k=np.pad(a,[(r+1,r) if i==ax else (0,0) for i in range(a.ndim)],mode="edge").cumsum(ax,dtype=np.float64); n=a.shape[ax]; a=((np.take(k,range(2*r+1,2*r+1+n),ax)-np.take(k,range(n),ax))/(2*r+1)).astype(np.float32)
    return a
def light(a,rects):   # how bright the bare wood is, everywhere: a smooth surface through the places where wood can be seen
    h,w=a.shape[:2]; X=[];Y=[]; terms=lambda x,y:np.stack([np.ones_like(x),x,y,x*x,x*y,y*y,x*x*x,y*y*y],-1)
    for x0,y0,x1,y1 in rects:
        for y in range(y0,y1-32,32):
            for x in range(x0,x1-32,32): X.append(((x+16)/w-.5,(y+16)/h-.5)); Y.append(np.log(a[y:y+32,x:x+32].mean((0,1))+.004))
    X=np.array(X); c=np.linalg.lstsq(terms(X[:,0],X[:,1]),np.array(Y),rcond=None)[0]; gy,gx=np.mgrid[0:h,0:w]; return np.exp(terms((gx/w-.5).astype(np.float32),(gy/h-.5).astype(np.float32))@c.astype(np.float32))
R={s:load("%s/%s/rest.png"%(O,s)) for s in("tall","mid","wide")}; L={}
for s,a in R.items():
    h,w=a.shape[:2]; P=PL.places(s); wide=s=="wide"; low=int(P["PAD"][3])+BY+60; L[s]=light(a,[(0,0,FREE if wide else 200,h),(4560 if wide else 3800,0,w,h),(1300 if wide else 800,0,3700 if wide else 3000,140),(1300 if wide else 800,low,3700 if wide else 2700,h)])
grain=R["wide"]/L["wide"]; ends=[grain[:,:FREE],grain[:,4560:]]; ends+=[e[:,::-1] for e in ends]
def wood(s,w,h):   # planks as wide as the picture, each with its pieces in another order
    out=np.ones((h,w,3),np.float32); d=SHIFT[s]; cuts=[0]+SEAMS+[h-d]; r=np.random.default_rng(7)
    for i,(y0,y1) in enumerate(zip(cuts,cuts[1:])):
        y1=min(y1,grain.shape[0]); x=-int(r.integers(0,300)); row=None; order=list(r.permutation(4))
        while x<w:
            e=ends[order[0]]; order=order[1:]+[order[0]]; n=e.shape[1]; a=max(0,x); b=min(w,x+n)
            if b>a:
                t=(step(np.arange(a,b),x,x+110) if row is not None else np.ones(b-a))[None,:,None]; row=np.ones((y1-y0,w,3),np.float32) if row is None else row; row[:,a:b]=row[:,a:b]*(1-t)+e[y0:y1,a-x:b-x]*t
            x+=n-110
        Y0,Y1=y0+d,min(h,y1+d); out[Y0:Y1]=row[:Y1-Y0]
    return out
for s,a in R.items():
    h,w=a.shape[:2]; P=PL.places(s); x0,y0,x1,y1=[int(v) for v in P["PAPER"]]; top=y0+17; box=(x0-14,top,x1+44,y1+66); X0,Y0,X1,Y1=[v+o for v,o in zip(box,(BX,BY,BX,BY))]
    b=wood(s,w,h)*L[s]; edge=[]   # the lamp makes the wood at the left edge brighter than the smooth surface says: measured where wood lies there, and lost again further in
    for y in range(Y0,Y1,24):
        v=a[y:y+24,X0-34:X0-4].mean((0,1)); g=b[y:y+24,X0-34:X0-4].mean((0,1)); edge.append(np.clip(v/g,.95,1.9) if v[2]<.30 and v[0]>v[2]*2.2 and v[0]>.25 else [np.nan]*3)
    edge=np.array(edge,np.float32); n=np.arange(len(edge)); ok=~np.isnan(edge[:,0]); edge=np.stack([np.interp(n,n[ok],edge[ok,c]) for c in range(3)],-1); edge=blur(np.repeat(edge,24,0)[:Y1-Y0,None],60); b[Y0:Y1]*=1+(edge-1)*np.exp(-np.maximum(np.arange(w)-X0,0)/520.)[None,:,None]; gy,gx=np.mgrid[0:h,0:w].astype(np.float32); m=step(gx,X0-2,X0+10)*step(X1-gx,-2,20)*step(gy,Y0-1,Y0+1)*step(Y1-gy,-2,24); bare=a*(1-m[...,None])+b*m[...,None]
    full=load("%s/%s/full.png"%(O,s)); LB=json.load(open(D+"/labels-%s.json"%s))   # as the live table begins: the pot a fifth full, the knob in the middle, the seven spices there
    u0,v0,u1,v1=[int(v)+o for v,o in zip(P["PARTS"]["dabba"],(BX,BY,BX,BY))]; bare[v0:v1,u0:u1]=full[v0:v1,u0:u1]
    for f,q,(cx,cy,rx,ry) in(("pot-04",P["POTBOX"],LB["potrim"]),("knob-12",P["KNOBBOX"],(LB["knob"][0],LB["knob"][1]-8*PL.K,LB["knob"][2]*1.02,LB["knob"][3]*1.2))):
        c=load("%s/tall/%s.png"%(O,f)); v,u=np.mgrid[0:c.shape[0],0:c.shape[1]].astype(np.float32); on=step(1.02-np.hypot((u+q[0]-cx)/rx,(v+q[1]-cy)/ry),0,.05)[...,None]; q=np.s_[q[1]+BY:q[1]+BY+c.shape[0],q[0]+BX:q[0]+BX+c.shape[1]]; bare[q]=bare[q]*(1-on)+c*on
    sheet=np.zeros((Y1-Y0,X1-X0,4),np.float32); c=a[Y0:Y1,X0:X1]; g=bare[Y0:Y1,X0:X1]; on=step(c[...,2],.30,.46); on=np.where(blur(on,8)>.93,1,on); dark=np.clip(1-blur(c.mean(2),5)/np.maximum(blur(g.mean(2),5),.02),0,1)*(blur(on,12)<.97)*m[Y0:Y1,X0:X1]
    dark*=1-step(on,.0,.6); al=np.maximum(on,dark*(1-on)); full=blur(np.where(on[...,None]>.9,c,0),6)/np.maximum(blur((on>.9).astype(np.float32),6),.01)[...,None]; sheet[...,:3]=np.where(on[...,None]>.9,c,np.where(on[...,None]>.02,full,0)); sheet[...,3]=al
    save(bare,"kitchen-"+s,2000 if s=="wide" else 1700,52); save(sheet,"kitchen-%s-sheet"%s,1100,50,70); print(s,"picture",(w,h),"sheet, in points of the picture with its margin",(X0,Y0,X1-X0,Y1-Y0))
f=load(O+"/tall/full.png"); P=PL.places("tall"); x0,y0,x1,y1=[int(v) for v in P["PARTS"]["fire"]]; q=np.s_[y0+BY:y1+BY,x0+BX:x1+BX]; d=np.clip(f[q]-R["tall"][q],0,1); gy,gx=np.mgrid[y0:y1,x0:x1].astype(np.float32); F=PL.places("tall")
LB=json.load(open(D+"/labels-tall.json")); cx,cy,rx,ry=LB["potrim"]; d*=step(np.hypot((gx-cx)/rx,(gy-cy)/ry),.98,1.04)[...,None]
for n in("food0","food1"): cx,cy,rx,ry=LB[n]; d*=step(np.hypot((gx-cx)/rx,(gy-cy)/ry),1.12,1.3)[...,None]
d*=(step(gx,x0,x0+16)*step(x1-gx,0,16)*step(gy,y0,y0+16)*step(y1-gy,0,16))[...,None]; save(d,"kitchen-fire",300,60); print("fire, from the middle of the rim of the pot",(x0-LB["potrim"][0],y0-LB["potrim"][1],x1-x0,y1-y0))
