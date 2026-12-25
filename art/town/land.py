# The land: plaster hills, a pond with a brook, lanes with crossings, tracks with ballast, static grass, wire trees. What stands where is written in plots.py.
from kit import *
import plots
MAIN=Path([(-12.5,4.4),(-12.05,2.5),(-11.35,.6),(-10.2,-1.25),(-8.2,-2.78),(-5.4,-3.78),(-2.6,-4.17),(0,-4.27),(2.6,-4.17),(5.4,-3.78),(8.2,-2.78),(10.2,-1.25),(11.35,.6),(12.05,2.5),(12.5,4.4)]); MID=shift(MAIN,.64)
INNER=Path([(-8.0,3.2),(-7.75,1.4),(-7.1,-.35),(-5.5,-1.72),(-2.8,-2.55),(0,-2.75),(2.8,-2.55),(5.5,-1.72),(7.1,-.35),(7.75,1.4),(8.0,3.2)])
TRACKS=[MAIN,MID,INNER]; GATE=.6   # the portals stand where the main line crosses this y
LANES=[(Path(p),w) for p,w in plots.LANES]; BROOK=Path(plots.BROOK); POND=plots.POND; BUILT=3.2
_gx,_gy=np.arange(-23.1,23.11,.05),np.arange(-5.6,11.1,.05); _D={}
def away(p,X,Y):  # distance to a line, read from a picture of it: a thousand times quicker than asking every point
    if id(p) not in _D: gx,gy=np.meshgrid(_gx,_gy); _D[id(p)]=p.dist(gx,gy)
    D=_D[id(p)]; u=np.clip((np.asarray(X,float)-_gx[0])/.05,0,D.shape[1]-1.001); v=np.clip((np.asarray(Y,float)-_gy[0])/.05,0,D.shape[0]-1.001); i,j=u.astype(int),v.astype(int); a,b=u-i,v-j; return (D[j,i]*(1-a)+D[j,i+1]*a)*(1-b)+(D[j+1,i]*(1-a)+D[j+1,i+1]*a)*b
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def wave(X,Y,k,s): return np.sin(X*k+s)*np.cos(Y*k*1.13+s*2.1)*.5+np.sin(X*k*2.3+Y*k*1.7+s*3)*.25+np.sin(X*k*4.1-Y*k*3.7+s)*.12
_c,_s=math.cos(POND[4]),math.sin(POND[4])
def pond(X,Y): u=((X-POND[0])*_c+(Y-POND[1])*_s)/POND[2]; v=(-(X-POND[0])*_s+(Y-POND[1])*_c)/POND[3]; a=np.arctan2(v,u); return np.hypot(u,v)-1-.09*np.sin(a*3+1)-.05*np.sin(a*5)   # 0 at the shore
def shore(t,r=1.0): q=r*(1+.09*math.sin(t*3+1)+.05*math.sin(t*5)); u,v=math.cos(t)*POND[2]*q,math.sin(t)*POND[3]*q; return POND[0]+u*_c-v*_s,POND[1]+u*_s+v*_c
_t=[MAIN.t[np.argmin(np.abs(MAIN.P[:,1]-GATE)+(MAIN.P[:,0]*k<0)*99)] for k in(-1,1)]; GATES=[]
for k,t in zip((-1,1),_t): p,d=shift(MAIN,.32).pos(t); GATES.append((p,V((d.x,d.y,0)).normalized()*(1 if k<0 else -1)))   # its middle, and the way out
def inside(X,Y):
    r=0
    for p,d in GATES: back=-((X-p.x)*d.x+(Y-p.y)*d.y); side=np.abs(-(X-p.x)*d.y+(Y-p.y)*d.x); r=r+np.where(side<.92,sm(.40,.48,back),sm(.05,.13,back))*(np.abs(X-p.x)<3.2)*(X*p.x>0)
    return np.clip(r,0,1)
CROSS=[]   # where a lane goes over a line: x, y, the way of the line
for p,_w in LANES:
    for q in TRACKS:
        D=np.hypot(q.P[:,None,0]-p.P[None,::2,0],q.P[:,None,1]-p.P[None,::2,1]); i,j=np.unravel_index(np.argmin(D),D.shape)
        if D[i,j]<.06 and inside(q.P[i,0],q.P[i,1])<.5: d=q.pos(q.t[i])[1]; CROSS.append((q.P[i,0],q.P[i,1],math.atan2(d.y,d.x),_w))
_CW=CROSS; CROSS=[c[:3] for c in CROSS]
def _hill(X,Y):
    X,Y=np.asarray(X,float),np.asarray(Y,float); A=np.abs(X); H=1.75*sm(9.2,12.6,A)*sm(-.2,3.4,Y)+.75*sm(1.6,6.5,Y)*sm(7.8,10,A)+.45*sm(11.2,13.5,A)*sm(-3.4,-.5,Y); d=np.minimum(away(MAIN,X,Y),away(MID,X,Y)); i=inside(X,Y)
    H=H*(1-(1-i)*(1-sm(.40,1.15,d))); H=np.maximum(H,i*1.62*(1-sm(.95,2.0,d))); flat=np.minimum(away(INNER,X,Y),d+10*i); town=(np.abs(X)<9.6)&(Y>-2.4)
    H=H+(wave(X,Y,1.15,1.3)*.11+.07)*sm(.30,1.2,flat)*np.where(town,.25,1.0)*sm(YF-.1,YF+.7,Y); H=H+(.045-H)*(1-sm(.12,.60,pond(X,Y))); H=H-.20*(1-sm(-.20,.14,pond(X,Y))); H=H-.12*(1-sm(.07,.20,away(BROOK,X,Y)))*(1-i)
    for x,y,a in CROSS: H=H+.062*(1-sm(.42,.85,np.hypot(X-x,Y-y)))*(np.max([1-sm(w*.9,w*1.5,away(p,X,Y)) for p,w in LANES],0))
    return H
_LEVEL=[(x,y,rad(a),h["w"]/2+.06,h["d"]/2+g[1]/2+.03,g[1]/2,float(_hill(x,y))) for x,y,a,h,g in plots.PLOTS]   # level ground under every plot, built or not
def height(X,Y):
    X,Y=np.asarray(X,float),np.asarray(Y,float); H=_hill(X,Y)
    for x,y,k,hw,hd,back,z in _LEVEL:
        c,s=math.cos(k),math.sin(k); U=(X-x)*c+(Y-y)*s; W=-(X-x)*s+(Y-y)*c+back; t=(1-sm(0,.28,np.abs(U)-hw))*(1-sm(0,.28,np.abs(W)-hd)); H=H*(1-t)+z*t
    return H
def nrm(X,Y): e=.05; g=np.stack([-(height(X+e,Y)-height(X-e,Y))/(2*e),-(height(X,Y+e)-height(X,Y-e))/(2*e),np.ones_like(X)],1); return g/np.linalg.norm(g,axis=1,keepdims=True)
GARDENS=[]   # of the houses that stand: x, y, turn, half width, half depth of the garden in front, and where its gate is
for x,y,a,h,g in plots.PLOTS[:plots.BUILT]: k=rad(a); v=-(h["d"]/2+g[1]/2); GARDENS.append((x,y,k,h["w"]/2,h["d"]/2,g[0]/2,g[1]/2,g[2],g[4]))
def local(x,y,k,X,Y): c,s=math.cos(k),math.sin(k); X,Y=X-x,Y-y; return X*c+Y*s,-X*s+Y*c
def _rect(U,V_,hw,hd,e=.03): return (1-sm(0,e,np.abs(U)-hw))*(1-sm(0,e,np.abs(V_)-hd))
def road(X,Y):
    X,Y=np.asarray(X,float),np.asarray(Y,float); w0=.02*wave(X,Y,9,1); r=np.max([1-sm(w*.80,w*1.15,away(p,X,Y)+w0) for p,w in LANES]+[1-sm(.0,.10,np.maximum(np.abs(X)-2.9,np.abs(Y+1.95)-.42)),1-sm(.30,.42,np.hypot((X-plots.CRANE[0])/1.35,Y-plots.CRANE[1])+w0)],0)
    for x,y,k,w,d,gw,gd,gate,what in GARDENS:   # the path from the gate to the door; a yard of gravel at the shop, the barn and the building site
        U,W=local(x,y,k,X,Y); r=np.maximum(r,_rect(U-gate,W+d+gd,.045,gd+.10)); 
        if what in("shop","site","hay"): r=np.maximum(r,_rect(U,W+d+gd,gw,gd+.03,.08))
    return r
def lawn(X,Y):  # mown: the gardens
    r=np.zeros(np.shape(X)); 
    for x,y,k,w,d,gw,gd,gate,what in GARDENS: U,W=local(x,y,k,X,Y); r=np.maximum(r,_rect(U,W+(gd-.10),gw+.03,d+gd+.16,.06))
    return r
def soil(X,Y):  # dug beds: along the wall and the fence, and rows of vegetables
    r=np.zeros(np.shape(X))
    for x,y,k,w,d,gw,gd,gate,what in GARDENS:
        U,W=local(x,y,k,X,Y); free=(np.abs(U-gate)>.075)
        if what in("flowers","wash","orchard"): r=np.maximum(r,free*np.maximum(_rect(U,W+d+.035,w,.035,.02),_rect(U,W+d+2*gd-.045,gw-.03,.028,.02)))
        if what=="kitchen": r=np.maximum(r,free*_rect(U,W+d+gd+.01,gw-.05,gd-.045,.02)*(.55+.45*np.sin(U*62)))
    return r
def under(X,Y):  # inside a house nothing grows
    r=np.zeros(np.shape(X),bool)
    for x,y,k,w,d,gw,gd,gate,what in GARDENS: U,W=local(x,y,k,X,Y); r|=(np.abs(U)<w+.02)&(np.abs(W)<d+.02)
    return r
def bed(X,Y): return np.max([1-sm(.27,.40,away(p,X,Y)+.03*wave(X,Y,8,2)) for p in TRACKS],0)*(1-inside(X,Y))
def brook(X,Y): return 1-sm(.10,.15,away(BROOK,X,Y)+.02*wave(X,Y,9,4))
YB=11
def ground():
    xs=np.arange(-23,23.01,.05); ys=np.arange(YF,YB,.05); X,Y=np.meshgrid(xs,ys); Z=height(X,Y); r=road(X,Y); b=bed(X,Y); so=soil(X,Y); st=brook(X,Y); nx,ny=len(xs),len(ys); w=np.maximum(1-sm(-.02,.16,pond(X,Y)),st)
    gy,gx=np.gradient(Z,.05); steep=sm(.55,1.1,np.hypot(gx,gy)); Z=Z-.012*r*(1-b)+.022*so+steep*(.10*wave(X*2.2,Y*2.2,3.1,.4)+.05*wave(X,Y,11,2.2))
    me=bpy.data.meshes.new("land"); me.vertices.add(nx*ny); me.vertices.foreach_set("co",np.stack([X,Y,Z],2).ravel()); i=(np.arange(ny-1)[:,None]*nx+np.arange(nx-1)).ravel(); f=np.stack([i,i+1,i+nx+1,i+nx],1); me.loops.add(f.size); me.loops.foreach_set("vertex_index",f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set("loop_start",np.arange(len(f))*4); me.update(calc_edges=True)
    a=me.color_attributes.new("mask","FLOAT_COLOR","POINT"); a.data.foreach_set("color",np.stack([r,b,w,np.ones_like(X)],2).ravel()); a=me.color_attributes.new("soil","FLOAT_COLOR","POINT"); a.data.foreach_set("color",np.stack([so,steep,so*0,np.ones_like(X)],2).ravel()); me.polygons.foreach_set("use_smooth",np.ones(len(f),bool))
    n=N("land"); at_=n.add("Attribute",attribute_name="mask"); s=n.add("SeparateColor"); n.link(at_.outputs["Color"],s.inputs[0]); R,G,B=s.outputs[:3]; at_=n.add("Attribute",attribute_name="soil"); s2=n.add("SeparateColor"); n.link(at_.outputs["Color"],s2.inputs[0]); q=n.noise(1.1,6,.62); f=n.noise(9,6,.7); g=n.noise(60,4,.7); str_=n.noise(2.6,7,.68,n.map((1,1,4.5),(.12,.2,0)),.6)
    c=n.mix(n.ramp(q,(.36,0),(.64,1)),lin("#59692f"),lin("#76833f")); c=n.mix(n.ramp(f,(.62,0),(.78,.30)),c,lin("#8f8450")); rock=n.mix(n.ramp(str_,(.36,0),(.62,1)),lin("#5f584c"),lin("#a89b85")); rock=n.mix(n.ramp(f,(.5,0),(.72,.55)),rock,lin("#6c7345")); rock=n.mix(n.ramp(str_,(.30,.7),(.42,0)),rock,lin("#2f2a22")); c=n.mix(n.ramp(s2.outputs[1],(.25,0),(.6,1)),c,rock)
    gr=n.mix(n.ramp(g,(.35,0),(.66,1)),lin("#9c8c71"),lin("#cdbfa3")); gr=n.mix(n.ramp(f,(.4,.45),(.65,0)),gr,lin("#7f6f55")); c=n.mix(R,c,gr); c=n.mix(n.ramp(s2.outputs[0],(.2,0),(.6,1)),c,n.mix(n.ramp(g,(.35,0),(.66,1)),lin("#3d2c1e"),lin("#6b5038"))); c=n.mix(n.math("MULTIPLY",G,n.math("SUBTRACT",1,n.math("MULTIPLY",R,.85))),c,lin("#6f6659")); c=n.mix(B,c,lin("#4b4630")); c=n.mix(n.cavity(.12),tuple(x*.35 for x in lin("#6f6547")),c)
    o=bpy.data.objects.new("land",me); col.objects.link(o); me.materials.append(n.done(c,.94,0,n.bump(g,.45,.005,n.bump(f,.3,.012,n.bump(n.math("MULTIPLY",str_,s2.outputs[1]),1.0,.06)))))
    raw("base",[(-23,YF,-.36),(23,YF,-.36),(23,YB,-.36),(-23,YB,-.36),(-23,YB,-9),(23,YB,-9)],[(0,1,2,3),(3,2,5,4)],paint("base","#c9a878",.6))
def water():  # the pond, and the brook that feeds it
    m=N("pondwater"); v=m.noise(7,3,.5); at_=m.add("Attribute",attribute_name="deep").outputs["Fac"]; m.done(m.mix(m.ramp(at_,(.05,0),(.75,1)),lin("#6f7a55"),m.mix(m.ramp(v,(.35,0),(.7,1)),lin("#143a44"),lin("#295a63"))),.035,0,m.bump(m.noise(9,3,.5),.05,.004),**{"Specular IOR Level":1.0,"Coat Weight":1,"Coat Roughness":.02,"Coat IOR":1.6}); a=np.linspace(0,6.2832,72,endpoint=False); zc=float(height(POND[0],POND[1])); o=raw("water",[(*shore(t,r),zc+.158) for r in(.02,.45,.70,.85,.95,1.08) for t in a],[(k*72+i,k*72+(i+1)%72,(k+1)*72+(i+1)%72,(k+1)*72+i) for k in range(5) for i in range(72)],m.m,True); q=o.data.attributes.new("deep","FLOAT","POINT"); q.data.foreach_set("value",[v for v in(1,.9,.62,.32,.10,0) for _ in a])
    P=BROOK.P[::2]; T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); z=np.array([float(height(p[0],p[1])) for p in P])+.045; z=np.convolve(np.pad(z,4,"edge"),np.ones(9)/9,"valid"); vs=[(p[0]-t[1]*k,p[1]+t[0]*k,max(h,zc+.156)) for p,t,h in zip(P,T,z) for k in(-.135,.135)]; raw("water",vs,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(P)-1)],m.m,True); return zc+.158
# ---------------------------------------------------------------- track, in the scale of the trains (1.5)
STEELR=metal("railtop","#b9b2a4",.34,.2); RUST=paint("railside","#6f4a34",.75); SLEEPER=paint("sleeper","#54402f",.85,.22); STONE=paint("ballast","#8d8375",.95,.35); TS=1.5
def track(p,name):
    g=.083*TS; M=Mass(name,.0); n=len(p.P); T=np.gradient(p.P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); S=np.stack([-T[:,1],T[:,0],0*T[:,0]],1); q=1.45
    for k in(-1,1):
        C=p.P+S*g*k; prof=((-.017,.053),(.017,.053),(.006,.060),(.009,.0785),(-.009,.0785),(-.006,.060)); V_=[tuple(C[i]+S[i]*u*q+np.array((0,0,h*q))) for i in range(0,n,2) for u,h in prof]; m=len(prof); N_=len(range(0,n,2)); raw(name+".rail",V_,[(i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j) for i in range(N_-1) for j in range(m)],RUST)
        V2=[tuple(C[i]+S[i]*u*q+np.array((0,0,.0790*q))) for i in range(0,n,2) for u in(-.0088,.0088)]; raw(name+".shine",V2,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(N_-1)],STEELR)
    t=.04
    while t<p.len: q_,d=p.pos(t); M.box(SLEEPER,q_+V((0,0,.058+random.uniform(-.003,.003))),(.066,.43,.040),Euler((0,0,math.atan2(d.y,d.x)+random.uniform(-.03,.03)))); [M.box(RUST,q_+V((-d.y,d.x,0))*g*k+V((0,0,.080)),(.040,.062,.010),Euler((0,0,math.atan2(d.y,d.x)))) for k in(-1,1)]; t+=.152
    M.done(); n=int(p.len*1900); t=RNG.uniform(0,p.len,n); C=np.stack([np.interp(t,p.t,p.P[:,i]) for i in range(3)],1); T=np.stack([np.interp(t,p.t,np.gradient(p.P[:,i])) for i in range(3)],1); T/=np.linalg.norm(T,axis=1,keepdims=True); w=np.clip(RNG.normal(0,.19,n),-.46,.46); P=C+np.stack([-T[:,1],T[:,0],0*w],1)*w[:,None]; P[:,2]+=np.interp(np.abs(w),[0,.24,.44],[.042,.046,.002]); return P
def rocks(P,name="stones",m=None,lo=.016,hi=.034):
    for k in range(4):
        b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=1,radius=.5); [setattr(v,"co",v.co*random.uniform(.60,1.1)) for v in b.verts]; me=bpy.data.meshes.new("stone"); b.to_mesh(me); o=bpy.data.objects.new("stone%d"%k,me); col.objects.link(o); me.materials.append(m or STONE); Q=P[k::4]; n=len(Q); d=RNG.normal(0,1,(n,3)); d/=np.linalg.norm(d,axis=1,keepdims=True); scatter(name+"%d"%k,Q,d,RNG.uniform(0,6.3,n),RNG.uniform(lo,hi,n),o)
def stones(name,a,b): n=N(name); i=n.rnd(); f=n.noise(16,6,.7); q=n.noise(3,4,.6); c=n.mix(i,lin(a),lin(b)); c=n.mix(n.ramp(f,(.4,.35),(.65,0)),c,(.05,.045,.035)); c=n.mix(n.ramp(q,(.55,0),(.75,.45)),c,lin("#6d7146")); return n.done(n.mix(n.cavity(.04),(.04,.035,.03),c),.9,0,n.bump(f,.5,.005))
MASON=stones("mason","#94897a","#bfb29c");
# ---------------------------------------------------------------- static grass, flowers
CLEAR=[]   # rectangles where nothing grows: (x, y, half w, half d)
def zone(X,Y):  # how high the grass stands: mown in the gardens, grazed on the slopes, long at the water and along the ballast
    d=np.min([away(p,X,Y) for p in TRACKS],0); h=1+.32*wave(X,Y,.8,2.2)+.16*wave(X,Y,3.1,.9); h=h+.55*(1-sm(.02,.55,pond(X,Y)))+.45*(1-sm(.10,.26,away(BROOK,X,Y)))+.30*sm(.36,.44,d)*(1-sm(.50,.70,d)); return h*(1-.50*lawn(X,Y))
GREENS=(("#4a6b4c",.10,.95),("#64804f",.20,1.0),("#7c9155",.25,1.0),("#979f5f",.28,1.0),("#b3a672",.30,1.25),("#75994f",.12,.8))   # shade, meadow, meadow, light, dry, mown
def grass(dens=1.0):
    n0=int(2600000*dens); U=lambda a=0,b=1: RNG.uniform(a,b,n0); X,Y=U(-22.5,22.5),U(YF+.01,10.9); a1,a2,a3,a4,turn_,size,pick,fl,kind=U(),U(-1,1),U(-1,1),U(-.15,.15),U(0,6.3),U(.036,.064),U(),U(),U()   # every tuft has its luck before anything is taken away, so that the empty and the full table have the same grass
    far=sm(1.5,8,Y); keep=(a1>far*.55)&((np.abs(X)>9.0)|(Y<2.4)); patch=wave(X,Y,2.6,.7)+.35*wave(X,Y,7,.2)
    keep&=(road(X,Y)<.25+.3*a2)&(bed(X,Y)<.30+.3*a3)&(patch>-1.4+a4)&(pond(X,Y)>.07)&(brook(X,Y)<.5)&(soil(X,Y)<.35+.2*a2)&~under(X,Y)
    for cx,cy,hw,hd in CLEAR: keep&=~((np.abs(X-cx)<hw)&(np.abs(Y-cy)<hd))
    X,Y,turn_,size,pick,fl,kind=[q[keep] for q in(X,Y,turn_,size,pick,fl,kind)]; Nn=nrm(X,Y); s=Nn[:,2]>.70; X,Y,Nn,turn_,size,pick,fl,kind=[q[s] for q in(X,Y,Nn,turn_,size,pick,fl,kind)]; Z=height(X,Y)-.012*road(X,Y); n=len(X); print("INFO grass",n)
    lw=lawn(X,Y); size=size*np.clip(zone(X,Y),.45,2.0); t=(pick-.5)*.62+.55*wave(X,Y,.75,3)+.34*wave(X,Y,2.3,1)+.15*wave(X,Y,6.5,1)-.10*sm(.5,4,Y); q=np.digitize(t,(-.42,-.12,.20,.60)); q=np.where((lw>.5)&(kind<.8),5,q)
    up=Nn*.4+np.array([0,0,.6]); up/=np.linalg.norm(up,axis=1,keepdims=True)
    for k,(c,lean,big) in enumerate(GREENS):
        me=bpy.data.meshes.new("tuft"); vs=[];fs=[]
        for i in range(17):
            a=random.uniform(0,6.28); r_=random.uniform(0,.60); p=V((math.cos(a)*r_,math.sin(a)*r_,0)); l=V((random.gauss(0,lean),random.gauss(0,lean),random.uniform(.45,1.0))); w=V((math.cos(a*3),math.sin(a*3),0))*.026; j=len(vs); vs+=[p-w,p+w,p+l*.6+w*.7,p+l*.6-w*.7,p+l+V((l.x*.5,l.y*.5,-.05))]; fs+=[(j,j+1,j+2,j+3),(j+3,j+2,j+4)]
        me.from_pydata([tuple(v) for v in vs],[],fs); m=N("blade%d"%k); i=m.add("ObjectInfo").outputs["Random"]; c0=lin(c); tip=m.sep()[2]; cc=m.mix(i,tuple(x*.74 for x in c0),tuple(min(1,x*1.22) for x in c0)); cc=m.mix(m.ramp(tip,(.05,1),(.55,0)),cc,tuple(x*.42 for x in c0)); m.done(cc,.8); m.p.inputs["Specular IOR Level"].default_value=.12; me.materials.append(thin(m,c,.28)); o=bpy.data.objects.new("tuft%d"%k,me); col.objects.link(o); s=q==k; scatter("grass%d"%k,np.stack([X[s],Y[s],Z[s]],1),up[s],turn_[s],size[s]*big,o)
    # flowers stand in drifts, each kind has its own places
    b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=1,radius=.5); ball_=bpy.data.meshes.new("bloom"); b.to_mesh(ball_); b.free()
    for k,(c,f,at_,d,lo,hi) in enumerate((("#f4eee0",1.7,5.0,.10,.013,.022),("#e8c24a",1.3,2.1,.08,.013,.021),("#cf4a38",2.1,8.3,.07,.016,.026),("#c18bbd",1.5,11.7,.08,.012,.020),("#6f86c4",1.9,14.2,.07,.012,.020))):
        me=ball_.copy(); me.materials.append(plain("bloom%d"%k,c,.75)); o=bpy.data.objects.new("bloom%d"%k,me); col.objects.link(o); w=wave(X,Y,f,at_); s=np.flatnonzero((((w>.60)&(fl<d*.8))|(fl<.0006))&(lw<.3)&(np.floor(kind*977)%5!=k)); scatter("blooms%d"%k,np.stack([X[s],Y[s],Z[s]+size[s]*.86],1),Nn[s],turn_[s],lo+(hi-lo)*kind[s],o)
def thin(n,color,much=.35):  # leaves let some light through
    nd=n.t.nodes; out=next(q for q in nd if q.type=="OUTPUT_MATERIAL"); tr=nd.new("ShaderNodeBsdfTranslucent"); mx=nd.new("ShaderNodeMixShader"); mx.inputs[0].default_value=much; src=n.p.inputs["Base Color"]
    if src.is_linked: n.t.links.new(src.links[0].from_socket,tr.inputs[0])
    else: tr.inputs[0].default_value=(*lin(color),1)
    n.t.links.new(n.p.outputs[0],mx.inputs[1]); n.t.links.new(tr.outputs[0],mx.inputs[2]); n.t.links.new(mx.outputs[0],out.inputs["Surface"]); return n.m
# ---------------------------------------------------------------- trees: twisted wire, dark foam, torn flakes in two or three greens
WIRE=paint("wire","#5a4433",.88,.2,.2); BARK=paint("bark","#cfc6b4",.85,.5,.2,"#5a5046"); LEAF=[]; FOAM=[]
#             shade      middle     light
for k,(d,a,b) in enumerate((("#3a5229","#6c863a","#acb955"),("#2f4d30","#56773c","#90a554"),("#5b6324","#8d9438","#c9c15e"),("#8d6a55","#dfa3ae","#f8dfe0"),("#6d7a4c","#dcdcc6","#fbf8ec"),("#4a6428","#7f9a3d","#bcc868"),("#28432f","#4a6b45","#86996a"),("#7a4a25","#b9713a","#dca155"))):
    n=N("leaf%d"%k); i=n.rnd(); c=n.mix(n.ramp(i,(.05,0),(.95,1)),lin(a),lin(b)); c=n.mix(n.math("MULTIPLY",n.ramp(n.noise(5,3,.5),(.40,1),(.60,0)),.45),c,lin(d)); c=n.mix(n.cavity(.10),tuple(x*.55 for x in lin(d)),c); n.done(c,.82); n.p.inputs["Specular IOR Level"].default_value=.2; LEAF.append(thin(n,a,.30))
    n=N("foam%d"%k); f=n.noise(38,4,.7); FOAM.append(n.done(n.mix(n.ramp(f,(.35,0),(.7,1)),tuple(x*.45 for x in lin(d)),lin(d)),.95,0,n.bump(f,.8,.01)))
def flock(blobs,dens=9000,size=.0115):  # little torn flakes on the outside of many small balls
    B=np.array([(*c,r) for c,r in blobs],float); cnt=np.maximum(8,(dens*B[:,3]**2*4).astype(int)); C=np.repeat(B,cnt,0); m=len(C); g=lambda: (lambda v: v/np.linalg.norm(v,axis=1,keepdims=True))(RNG.normal(0,1,(m,3))); d=g(); p=C[:,:3]+d*C[:,3:]*(RNG.uniform(.78,1.10,(m,1))+.10*np.sin(C[:,:1]*91+d[:,:1]*7))
    a=g()+d*.35; a/=np.linalg.norm(a,axis=1,keepdims=True); b=np.cross(a,d); b/=np.maximum(np.linalg.norm(b,axis=1,keepdims=True),1e-6); s=size*RNG.uniform(.5,1.2,(m,1)); vs=np.stack([p+a*s,p+b*s*.70,p-a*s*.95,p-b*s*.70],1).reshape(-1,3); return vs,np.arange(4*m).reshape(-1,4)
def _foam(blobs,k=.80):  # the dark lumps behind the flakes
    b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=1,radius=1); V0=np.array([tuple(v.co) for v in b.verts]); F0=np.array([[v.index for v in f.verts] for f in b.faces]); b.free(); vs=[];fs=[]
    for i,(c,r) in enumerate(blobs): vs.append(V0*RNG.uniform(.75,1.1,(len(V0),1))*r*k+np.array(tuple(c))); fs.append(F0+i*len(V0))
    return np.concatenate(vs),np.concatenate(fs)
def pack(name,parts):  # several lumps of corners and faces, each with its paint, as one mesh
    me=bpy.data.meshes.new(name); off=0; V_=[];F_=[];M_=[]
    for k,(vs,fs,m) in enumerate(parts): vs=np.asarray(vs,float).reshape(-1,3); fs=[tuple(int(q)+off for q in f) for f in (fs.tolist() if hasattr(fs,"tolist") else fs)]; V_.append(vs); F_+=fs; M_+=[k]*len(fs); off+=len(vs); me.materials.append(m)
    me.from_pydata(np.concatenate(V_).tolist(),[],F_); me.polygons.foreach_set("material_index",np.array(M_)); return me
def _twigs(tops,h,m,thick=.021,low=.30):  # twisted wire: a stem that opens into branches
    V_=[];F_=[]
    for i,t in enumerate(tops):
        a=6.28*i/len(tops); tb=tube([(math.cos(a)*.040,math.sin(a)*.040,-.03),(math.cos(a+1.2)*.022,math.sin(a+1.2)*.022,h*.10),(math.cos(a+2.4)*.018+t.x*.10,math.sin(a+2.4)*.018+t.y*.10,h*low),(t.x*.55,t.y*.55,(h*low+t.z)/2),tuple(t)],lambda q:thick*(1-.80*q),6); o=len(V_); V_+=[tuple(v.co) for v in tb.vertices]; F_+=[tuple(v+o for v in p.vertices) for p in tb.polygons]; bpy.data.meshes.remove(tb)
    return V_,F_,m
def crown(h,w,lumps=34,low=.34,top=.92,shape=1.0):  # boughs around a stem, each a small cloud of lumps, with air between them
    out=[]; n=max(7,lumps//4)
    for i in range(n):
        u=(i+.5)/n; z=low+(top-low)*u; r=w*math.sqrt(max(.02,1-(2*u-.86)**2*shape))*random.uniform(.46,.82); a=i*2.4+random.uniform(-.4,.4); c=V((math.cos(a)*r,math.sin(a)*r,h*z)); R=w*random.uniform(.44,.60); out.append((tuple(c),R*.62))
        for _ in range(4): d=V((random.gauss(0,1),random.gauss(0,1),random.gauss(.15,.7))).normalized(); out.append((tuple(c+d*R*random.uniform(.45,.75)),R*random.uniform(.30,.48)))
    return out+[((0,0,h*(low+(top-low)*u)),w*k) for u,k in((.26,.46),(.52,.56),(.76,.44))]
def tree(kind):  # 0 oak, 1 linden, 2 golden elm, 3 fir, 4 cherry, 5 apple in white blossom, 6 willow, 7 poplar, 8 birch, 9 apple with apples
    h=random.uniform(.84,1.05)
    if kind==3:  # a fir: tier on tier of drooping branches
        h=random.uniform(1.0,1.35); vs=[];fs=[]; tiers=24
        for i in range(tiers):
            u=i/tiers; z=h*(.10+.88*u); R=.33*(1-u)**.86+.018; n=max(5,int(15*(1-u)+4))
            for k in range(n):
                a=6.283*(k+random.uniform(-.3,.3))/n+i*1.1; L=R*random.uniform(.72,1.08); d=V((math.cos(a),math.sin(a),0)); sd=V((-d.y,d.x,0)); m=max(5,int(L/.009))
                for q in range(m):
                    t=(q+.5)/m; p=V((0,0,z))+d*(L*t)+V((0,0,-L*(.55*t*t+.10*t)+.02*t)); wdt=.030*(1-.55*t)+.006
                    for sg in(-1,1): e=(sd*sg+d*.7+V((0,0,random.uniform(-.35,.05)))).normalized()*wdt*random.uniform(.8,1.2); w=d.cross(e).normalized()*.0032+V((0,0,.002)); j=len(vs); vs+=[p-d*.004,p+d*.004+w,p+e]; fs+=[(j,j+1,j+2)]
        return pack("tree",[(vs,fs,LEAF[1] if random.random()<.6 else LEAF[6]),_twigs([V((0,0,h*.99))]*2,h,WIRE,.024)])
    if kind==6:  # a willow: hanging threads
        vs=[];fs=[]
        for i in range(1100):
            a=random.uniform(0,6.28); r=.44*math.sqrt(random.random()); z=h*(1.0-.42*(r/.44)**2.2); L=random.uniform(.30,.70)*h*(.5+.5*r/.44); g=random.uniform(.05,.14); jx,jy=random.gauss(0,.012),random.gauss(0,.012); m=int(L/.017)
            for k in range(m): t=k/m; q=V((math.cos(a)*(r+g*t)+jx*math.sin(t*5+a),math.sin(a)*(r+g*t)+jy*math.cos(t*4+a),z-L*t)); w=V((random.gauss(0,1),random.gauss(0,1),0)).normalized()*.0058; j=len(vs); vs+=[q-w,q+w,q+w*.4+V((0,0,-.026))]; fs+=[(j,j+1,j+2)]
        bl=[((math.cos(i*2.4)*.21*(i/9),math.sin(i*2.4)*.21*(i/9),h*(.86-.10*(i/9))),.13) for i in range(9)]
        return pack("tree",[(vs,fs,LEAF[5]),(*_foam(bl,.85),FOAM[0]),_twigs([V((math.cos(i)*.24,math.sin(i)*.24,h*.85)) for i in range(5)],h,WIRE,.030)])
    lf={0:0,1:1,2:2,4:3,5:4,7:0,8:5,9:0}[kind]; stem=WIRE; dens,size=10500,.0112
    if kind==7: h*=1.25; bl=[((random.gauss(0,.020),random.gauss(0,.020),h*(.12+.86*u)),.115*math.sin(math.pi*(.12+.80*u))**.7*random.uniform(.8,1.1)) for u in [i/22 for i in range(23)]]+[((math.cos(i*2.4)*.075*(1-i/30),math.sin(i*2.4)*.075*(1-i/30),h*(.14+.72*i/30)),.055) for i in range(30)]; tops=[V((0,0,h*.9))]*3
    elif kind==8: h*=1.1; bl=[(c,r*.92) for c,r in crown(h,.25,40,.26,.98,.8)]; dens=15000; stem=BARK; tops=[V(b[0]) for b in bl[::6]]
    elif kind in(4,5,9): h*=.72; bl=crown(h,random.uniform(.29,.34),36,.40,.90); dens=9000; tops=[V(b[0]) for b in bl[::5]]
    else: bl=crown(h,random.uniform(.33,.40),random.choice((40,46)),.32,.90); tops=[V(b[0]) for b in bl[::5]]
    parts=[(*flock(bl,dens,size),LEAF[lf])]
    parts.append((*_foam(bl,.80 if kind!=8 else .62),FOAM[lf if kind not in(4,5) else 0]))
    if kind in(4,5): parts.append((*flock(bl,1500,.0125),LEAF[5]))   # the first leaves between the blossom
    if kind==9: parts.append((*_foam([(tuple(V(c)+V((random.gauss(0,1),random.gauss(0,1),random.gauss(-.2,.8))).normalized()*r*1.05),.016) for c,r in bl for _ in range(2)],1.0),plain("applered","#b8382b",.4)))
    parts.append(_twigs(tops,h,stem)); return pack("tree",parts)
TREES={k:[tree(k) for _ in range({0:4,1:3,3:4}.get(k,2))] for k in range(10)}
def shrub(k): bl=[((random.gauss(0,.075),random.gauss(0,.075),random.uniform(.03,.13)),random.uniform(.045,.085)) for _ in range(11)]; return pack("shrub",[(*flock(bl,9500,.0098),LEAF[k]),(*_foam(bl),FOAM[k if k not in(3,4) else 0])]+([(*flock(bl,3200,.0105),LEAF[0])] if k in(3,4) else []))
SHRUBS={k:[shrub(k) for _ in range(3)] for k in range(8)}
def _put(me,x,y,s,name): o=bpy.data.objects.new(name,me); col.objects.link(o); o.location=(x,y,float(height(x,y))-.01); o.rotation_euler=(random.gauss(0,.04),random.gauss(0,.04),random.uniform(0,6.3)); o.scale=(s*random.uniform(.92,1.1),)*2+(s*random.uniform(.9,1.12),); return o
def plant(x,y,kind=0,s=1): return _put(random.choice(TREES[kind]),x,y,s,"tree")
def bush(x,y,kind=0,s=1): return _put(random.choice(SHRUBS[kind]),x,y,s,"bush")
def hedge(pts,h=.10,k=1):  # clipped
    bl=[]
    for a,b in zip(pts,pts[1:]): a,b=V((*a,0)),V((*b,0)); n=max(1,int((b-a).length/.040)); bl+=[((q.x+random.gauss(0,.004),q.y+random.gauss(0,.004),float(height(q.x,q.y))+z),.040) for q in (a.lerp(b,i/n) for i in range(n+1)) for z in(.025,h*.62)]
    o=bpy.data.objects.new("hedge",pack("hedge",[(*flock(bl,9500,.0085),LEAF[k]),(*_foam(bl,.88),FOAM[k])])); col.objects.link(o); return o
def ivy(name,pts,k=1,size=.0125,dens=1.0,m=None):  # leaves on a wall: pts are (place, way out, radius)
    vs=[];fs=[]
    for p,nrm_,r in pts:
        a=V(nrm_).normalized(); u=a.cross(V((0,0,1)) if abs(a.z)<.9 else V((1,0,0))).normalized(); w=u.cross(a)
        for _ in range(int(6200*r*r*dens)+3): q=V(p)+(u*random.gauss(0,.5)+w*random.gauss(0,.5))*r+a*random.uniform(.002,.030); e=(a+V((random.gauss(0,.5),random.gauss(0,.5),random.gauss(0,.5)))).normalized(); x=e.cross(V((.1,.2,1))).normalized()*size*random.uniform(.6,1.2); y=e.cross(x).normalized()*size*random.uniform(.6,1.1); j=len(vs); vs+=[q-x,q+y,q+x,q-y]; fs.append((j,j+1,j+2,j+3))
    return raw(name,vs,fs,m or LEAF[k])
def wall(pts,h=.105,name="drywall"):  # dry stone: rows of flat stones, and a row that stands on edge
    M=Mass(name,.004)
    for a,b in zip(pts,pts[1:]):
        a,b=V((*a,0)),V((*b,0)); L=(b-a).length; ang=math.atan2(b.y-a.y,b.x-a.x); d=(b-a).normalized(); s=V((-d.y,d.x,0))
        for r in range(3):
            t=random.uniform(-.03,0)
            while t<L: l=random.uniform(.05,.10); q=a+d*min(t+l/2,L-.01); M.box(MASON,(q.x+s.x*random.gauss(0,.004),q.y+s.y*random.gauss(0,.004),float(height(q.x,q.y))+h*(r+.42)/3.3),(l*.95,.056-.006*r,h/3.5),Euler((random.gauss(0,.04),random.gauss(0,.04),ang+random.gauss(0,.05)))); t+=l
        t=.01
        while t<L: l=random.uniform(.020,.034); q=a+d*t; M.box(MASON,(q.x,q.y,float(height(q.x,q.y))+h*1.04),(l*.9,.056,h*.34),Euler((0,random.gauss(.12,.10),ang))); t+=l
    M.done()
FENCE=paint("fence","#b3a58c",.88,.35,.3); PICKET=paint("picket","#efe8d8",.75,.06,.3,"#b9a888")
def fence(pts,kind="rail",M=None):
    own=M is None; M=M or Mass("fence",.002)
    for a,b in zip(pts,pts[1:]):
        a,b=V((*a,0)),V((*b,0)); L=(b-a).length; st=.26 if kind=="rail" else .052; n=max(1,round(L/st)); ang=math.atan2(b.y-a.y,b.x-a.x); P=[a.lerp(b,i/n) for i in range(n+1)]; [setattr(q,"z",float(height(q.x,q.y))) for q in P]
        if kind=="rail":
            for q in P: M.box(FENCE,q+V((0,0,.085)),(.028,.028,.23),Euler((random.gauss(0,.05),random.gauss(0,.05),ang)))
            for p,q in zip(P,P[1:]): [M.cyl(FENCE,p+V((0,0,h+random.uniform(-.008,.008))),q+V((0,0,h+random.uniform(-.008,.008))),.0085,6) for h in(.085,.150)]
        else:
            for q in P: M.box(PICKET,q+V((0,0,.062)),(.026,.009,.115+random.uniform(-.006,.006)),Euler((random.gauss(0,.03),random.gauss(0,.05),ang)))
            for p,q in zip(P[::4],P[4::4]+[P[-1]]): [M.cyl(PICKET,p+V((0,0,h)),q+V((0,0,h)),.0055,5) for h in(.040,.085)]
    own and M.done()
# ---------------------------------------------------------------- stone portals for two lines
BLACK=plain("black","#000000",1); BLACK.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value=0
def portal(p,d):
    M=Mass("portal",.009); R=.70; zc=.50; h=.135   # local: x along the way out, y across
    for r in range(12):
        z=.05+r*h
        for k in(-1,1):
            y=(math.sqrt(max(0,(R+.10)**2-(z-zc)**2)) if z>zc else R+.10) if z<zc+R+.10 else 0; y=y or (0 if r%2 else .08); w0=1.25+.05*max(0,9-r) if k!=(1 if p.x<0 else -1) else .98
            while y<w0: l=min(random.uniform(.16,.30),w0-y+.02); M.box(MASON,(random.uniform(-.010,.010),k*(y+l/2),z),(.20,l-.012,h-.011)); y+=l
    for i in range(17): a=math.pi*(i+.5)/17; M.box(MASON,(.045,math.cos(a)*(R+.075),zc+math.sin(a)*(R+.075)),(.25,.165,.135),Euler((a,0,0)))
    for k in(-1,1): [M.box(MASON,(.045,k*(R+.075),.07+i*.15),(.25,.17,.138)) for i in range(3)]
    L0,L1=(-1.35,1.03) if p.x<0 else (-1.03,1.35)
    for i in range(11): M.box(MASON,(.04,L0+(L1-L0)*(i+.5)/11,.06+12*h),(.31,(L1-L0)/11-.012,.085))
    for i in range(9): M.box(MASON,(.02,L0+.05+(L1-L0-.1)*(i+.5)/9,.155+12*h),(.22,(L1-L0-.1)/9-.012,.115))
    M.box(BLACK,(-.33,0,.65),(.02,1.72,1.4)); [M.box(BLACK,(-.20,k*(R+.12),.6),(.30,.02,1.3)) for k in(-1,1)]; M.box(BLACK,(-.20,0,zc+R+.12),(.30,1.7,.02)); M.done(frame(p,d))
def crossing(x,y,a,w):  # planks between and beside the rails
    M=Mass("crossing",.003); g=.083*TS; c,s=math.cos(a),math.sin(a); P=paint("crossplank","#8a7258",.85,.3,.35); L=2*w+.10
    for u in(-.092,-.046,0,.046,.092,-g-.052,-g-.100,g+.052,g+.100): M.box(P,(x-s*u,y+c*u,.098+random.uniform(-.002,.002)),(L*random.uniform(.97,1.02),.042,.018),Euler((0,0,a+random.gauss(0,.006))))
    M.done()
CRAG=None
def crag(x,y,z,r):  # a rock of cast plaster: flat breaks, moss on top
    b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=3,radius=1); pl=[V((random.gauss(0,1),random.gauss(0,1),random.gauss(0,.8))).normalized() for _ in range(9)]
    for v in b.verts:
        for n_ in pl: e=v.co.dot(n_)-.62; v.co-=n_*max(0,e)*.92
        v.co+=v.co.normalized()*.10*noise.noise(v.co*2.6+V((x,y,z)))
        v.co=V((v.co.x*1.15,v.co.y*1.0,v.co.z*.85))*r
    me=bpy.data.meshes.new("crag"); b.to_mesh(me); b.free(); o=bpy.data.objects.new("crag",me); col.objects.link(o); me.materials.append(CRAG); o.location=(x,y,z); o.rotation_euler=(random.gauss(0,.3),random.gauss(0,.3),random.uniform(0,6.3))
def _crag():
    n=N("crag"); f=n.noise(7,7,.72); q=n.noise(26,5,.7); up=n.sep(n.add("NewGeometry").outputs["Normal"])[2]; c=n.mix(n.ramp(f,(.34,0),(.64,1)),lin("#655d50"),lin("#a59a86")); c=n.mix(n.ramp(q,(.36,.5),(.6,0)),c,lin("#4d463b")); c=n.mix(n.math("MULTIPLY",n.ramp(up,(.45,0),(.85,1)),n.ramp(f,(.38,.2),(.58,1))),c,lin("#65753f")); c=n.mix(n.cavity(.10),lin("#2c271f"),c); return n.done(c,.93,0,n.bump(q,.5,.006,n.bump(f,.9,.03)))
def overgrow():  # the portals belong to the hill: moss and ivy over the top, bushes and ferns at the feet, boulders
    for (p,d),k in zip(GATES,(-1,1)):
        T=frame(p,d); zt=1.80; L=[]
        for i in range(30): y=random.uniform(-1.0,.98) if k>0 else random.uniform(-.98,1.0); drop=random.random()**1.6*(.30 if abs(y)<.62 else .80); n=int(drop/.05)+1; L+=[(T@V((.205 if zt-.05*j>1.62 else .115,y+random.gauss(0,.015),zt-.05*j)),d,.055*(1-.45*j/n)) for j in range(n)]
        ivy("ivy.portal",L,1,.017); ivy("moss.portal",[(T@V((random.uniform(-.10,.12),random.uniform(-1.1,1.1),1.845)),(0,.05,1),.06) for _ in range(34)],0,.011)
        for y,s,kind in((-1.18,.9,1),(-1.36,1.15,6),(1.16,.9,0),(1.34,1.1,1),(1.52,.8,2),(-1.56,.8,0)): q=T@V((random.uniform(-.05,.30),y,0)); bush(q.x,q.y,kind,s)
        for y,x_,s,kind in((-.75,-.25,1.0,1),(-.30,-.35,.8,6),(.15,-.28,1.05,0),(.62,-.32,.9,1),(.95,-.2,.8,2),(-1.05,-.15,.9,0)): q=T@V((x_,y,0)); o=bush(q.x,q.y,kind,s); o.location.z=1.72
        side=-1 if k<0 else 1
        for i in range(26): w=-side; y=w*random.uniform(-1.62,-1.02) if i%3 else w*random.uniform(1.05,1.40); u=random.random(); q=T@V((random.uniform(-.55,.05)-.10*u,y,0)); r_=random.uniform(.13,.30)*(1.1-.45*u); crag(q.x,q.y,.05+u*1.45,r_)
    n=420; a=RNG.uniform(-1,1,n); x=np.sign(a)*(9.6+np.abs(a)*5.5); y=RNG.uniform(-1.2,4.0,n); e=.05; g=np.hypot(height(x+e,y)-height(x-e,y),height(x,y+e)-height(x,y-e))/(2*e); s=(g>.55)&(inside(x,y)<.05)&(bed(x,y)<.05); rocks(np.stack([x[s],y[s],height(x[s],y[s])],1),"boulder",CRAG,.05,.20)
def build(green=True,dens=1.0):
    global CRAG; CRAG=_crag()
    ground(); z=water(); R_=np.concatenate([track(p,n) for p,n in((MAIN,"main"),(MID,"mid"),(INNER,"inner"))]); free=np.min([np.where(np.hypot(R_[:,0]-x,R_[:,1]-y)<.75,np.min([away(p,R_[:,0],R_[:,1])-w for p,w in LANES],0),9) for x,y,a,_ in _CW],0); rocks(R_[free>.02]); [crossing(*c) for c in _CW]; [portal(*g) for g in GATES]; overgrow()
    a=RNG.uniform(0,6.283,260); q=np.array([shore(t,1.05+RNG.normal(0,.05)) for t in a]); rocks(np.c_[q,height(q[:,0],q[:,1])+.012],"shore",None,.03,.10); vs,fs=[],[]
    for i in range(3600):
        t=random.uniform(0,6.283); 
        c=math.sin(t*4+.8)+.6*math.sin(t*9+2); back=math.sin(t+POND[4])>-.15; 
        if c<(.10 if back else .75) and random.random()<.93: continue
        r=random.gauss(1.0,.055); x,y=shore(t,r); p=V((x,y,float(height(x,y)))); l=V((random.gauss(0,.03),random.gauss(0,.03),random.uniform(.10,.25)*(1 if back else .55))); w=V((math.cos(t*5),math.sin(t*5),0))*.006; j=len(vs); vs+=[p-w,p+w,p+l]; fs.append((j,j+1,j+2))
    t=RNG.uniform(0,BROOK.len,240); q=np.stack([np.interp(t,BROOK.t,BROOK.P[:,k]) for k in(0,1)],1); T=np.stack([np.interp(t,BROOK.t,np.gradient(BROOK.P[:,k])) for k in(0,1)],1); T/=np.linalg.norm(T,axis=1,keepdims=True); q+=np.stack([-T[:,1],T[:,0]],1)*(np.sign(RNG.uniform(-1,1,240))*RNG.uniform(.115,.18,240))[:,None]; rocks(np.c_[q,height(q[:,0],q[:,1])+.01],"shore",None,.025,.075)
    raw("reeds",vs,fs,LEAF[5]); G_=paint("lily","#4f7a3a",.5,.2); M=Mass("lilies",.0)
    C_=paint("cattail","#5b3a22",.9); W_=paint("lilyflower","#f3dfe2",.6)
    for _ in range(46):
        t=random.uniform(0,6.283); 
        if math.sin(t+POND[4])<-.1: continue
        x,y=shore(t,random.gauss(1.0,.05)); g=float(height(x,y)); h=random.uniform(.17,.27); lx,ly=random.gauss(0,.02),random.gauss(0,.02); M.cyl(C_,(x,y,g),(x+lx,y+ly,g+h),.0028,5); M.cyl(C_,(x+lx*.82,y+ly*.82,g+h*.82),(x+lx,y+ly,g+h),.0085,7)
    for _ in range(34):
        t=random.choice((1.1,2.0,5.6,.3))+random.gauss(0,.28); x,y=shore(t,random.uniform(.50,.86)); q=random.uniform(.024,.044); M.cyl(G_,(x,y,z+.001),(x,y,z+.005),q,14)
        if random.random()<.22: M.cyl(W_,(x,y,z+.005),(x,y,z+.022),.006,8,.016)
    M.done(); green and grass(dens)
