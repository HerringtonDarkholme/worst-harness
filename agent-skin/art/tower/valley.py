# Everything outside the window: moonlit sky, mountains, the walled city, forest, river, three towers with a lit window, the beast.
# Composition is written in screen pixels of the 1280x720 player picture: S(px, py, distance) gives the point in the world.
from kit import *
import numpy as np, hashlib, tempfile, inspect
F=360/math.tan(rad(27.7)); FLOOR=-48.; MOON=V((.42,.80,.42)).normalized(); R=np.random.default_rng(11)
def S(px,py,d): return ((px-640)/F*d,d,1.22+(360-py)/F*d)
def cached(f,*a):  # slow number work is kept in the temporary folder; the key is the source text, so a change always runs again
    k=os.path.join(tempfile.gettempdir(),"tower_"+f.__name__+hashlib.md5((KEY+repr(a)).encode()).hexdigest()[:12]+".npy")
    if os.path.exists(k): return np.load(k)
    v=f(*a); np.save(k,v); return v
# ---------------------------------------------------------------- numbers: noise
PERM=np.random.default_rng(5).permutation(4096); ANG=np.random.default_rng(6).random(4096)*2*np.pi; GX,GY=np.cos(ANG).astype("f4"),np.sin(ANG).astype("f4")
def gn(x,y,seed=0):  # gradient noise, about -1..1
    i,j=np.floor(x).astype(np.int64),np.floor(y).astype(np.int64); u,v=(x-i).astype("f4"),(y-j).astype("f4"); a,b=u*u*u*(u*(u*6-15)+10),v*v*v*(v*(v*6-15)+10)
    def c(p,q): h=PERM[(PERM[(i+p+seed*37)&4095]+j+q)&4095]; return GX[h]*(u-p)+GY[h]*(v-q)
    l=c(0,0); m=c(0,1); return 1.5*((l+(c(1,0)-l)*a)*(1-b)+(m+(c(1,1)-m)*a)*b)
def fbm(x,y,n=5,seed=0,gain=.5,ridge=False):
    s=0.; a=1.; t=0.
    for o in range(n): q=gn(x,y,seed+o); s=s+a*(1-2*np.abs(q) if ridge else q); t+=a; a*=gain; x,y=x*1.93+y*.52+7.1,y*1.93-x*.52+3.7
    return s/t
def step(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
# ---------------------------------------------------------------- the land: height field, 2 m per cell
RES=2.; X0,X1,Y0,Y1=-2200,2200,100,2900
RIDGES=[  # crest line in the picture, then: how wide the foot is, how sharp, side spurs
 ([(40,250,2500),(150,212,2450),(250,244,2380),(345,214,2350),(425,238,2300),(500,200,2320),(556,146,2350),(600,182,2380),(668,226,2400),(745,248,2450),(830,268,2500),(900,276,2550),(980,262,2500),(1050,232,2400),(1130,196,2350),(1240,220,2300)],1.05,1.5,1),
 ([(556,146,2350),(590,232,2080),(566,282,1850),(606,328,1650)],.95,1.4,1),
 ([(500,200,2320),(440,274,1980),(452,322,1720)],.95,1.4,1),
 ([(20,120,1300),(110,190,1280),(178,216,1230),(250,268,1200),(318,288,1230),(392,330,1260),(470,352,1300)],1.15,1.45,1),
 ([(1290,170,1120),(1180,232,1120),(1106,286,1110),(1040,300,1090),(962,318,1080),(890,322,1070),(828,340,1080),(760,356,1120)],1.15,1.45,1),
 ([(60,300,760),(150,336,740),(235,352,720),(330,368,740),(420,384,800)],1.6,1.3,1),
 ([(1240,300,700),(1150,330,690),(1060,350,680),(975,372,700),(900,388,760)],1.6,1.3,1)]
RIVER=[(700,1750,40),(560,1450,60),(760,1180,75),(540,980,80),(700,800,80),(860,690,70),(1010,620,50),(1250,600,40)]
def poly(pts,n=14):  # smooth line through points
    P=np.array(pts,float); Q=[]
    for i in range(len(P)-1):
        a,b,c,d=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)]
        for t in np.arange(n)/n: Q.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.array(Q+[P[-1]])
RIV=poly([((p-640)/F*d,d,w) for p,d,w in RIVER])
def near_line(x,y,L):  # distance to a polyline, and the third value along it
    best=np.full(x.shape,1e9,"f4"); val=np.zeros(x.shape,"f4")
    for a,b in zip(L,L[1:]):
        e=b[:2]-a[:2]; t=np.clip(((x-a[0])*e[0]+(y-a[1])*e[1])/(e@e+1e-9),0,1); d=np.hypot(x-a[0]-t*e[0],y-a[1]-t*e[1]); m=d<best; best=np.where(m,d,best); val=np.where(m,a[2]+(b[2]-a[2])*t,val)
    return best,val
KNOLLS=[(478,700,17,44),(628,880,20,60),(925,640,10,40)]
def plain(x,y):  # the valley floor: flat in the middle, the town climbs a hill on both sides, a crag for the keep
    s=np.abs(x)/(y*.62+60); h=FLOOR+26*step(.25,1.15,s)*step(900,300,y)+5*fbm(x/160,y/160,4,40)+1.2*fbm(x/34,y/34,3,44)
    return h+16*np.exp(-(np.hypot((x+142)/38,(y-335)/30))**2.6)+7*np.exp(-(np.hypot((x-95)/60,(y-390)/40))**2)+sum(k*np.exp(-(np.hypot(x-(px-640)/F*d,y-d)/w)**2.4) for px,d,k,w in KNOLLS)
def land():
    c=RES*2; gx,gy=np.meshgrid(np.arange(X0,X1,c),np.arange(Y0,Y1,c),indexing="ij"); gx=gx.astype("f4"); gy=gy.astype("f4"); w=np.clip((gy-450)/900,0,1)
    qx=gx+w*(70*fbm(gx/420,gy/420,4,1)+16*fbm(gx/90,gy/90,3,9)); qy=gy+w*(70*fbm(gx/420,gy/420,4,2)+16*fbm(gx/90,gy/90,3,12)); H=np.full(gx.shape,FLOOR,"f4"); rnd=np.random.default_rng(3)
    def seg(a,b,k,p,extra=0):
        nonlocal H
        r=k*(max(a[2],b[2])-FLOOR)+90; i0,i1=[int(np.clip((v-X0)/c,0,gx.shape[0])) for v in (min(a[0],b[0])-r,max(a[0],b[0])+r)]; j0,j1=[int(np.clip((v-Y0)/c,0,gx.shape[1])) for v in (min(a[1],b[1])-r,max(a[1],b[1])+r)]
        if i1<=i0 or j1<=j0: return
        x,y=qx[i0:i1,j0:j1],qy[i0:i1,j0:j1]; e=(b-a)[:2]; t=np.clip(((x-a[0])*e[0]+(y-a[1])*e[1])/(e@e+1e-9),0,1); d=np.hypot(x-a[0]-t*e[0],y-a[1]-t*e[1]); z=a[2]+(b[2]-a[2])*t-FLOOR
        H[i0:i1,j0:j1]=np.maximum(H[i0:i1,j0:j1],FLOOR+z*np.clip(1-d/(k*z+1),0,1)**p)
    for pts,k,p,sp in RIDGES:
        L=np.array([S(*q) for q in pts]); D=[]
        for a,b in zip(L,L[1:]):  # break the crest into notches and towers
            n=max(2,int(np.linalg.norm(b-a)/105))
            for t in np.arange(n)/n: q=a+(b-a)*t; q[2]+=(q[2]-FLOOR)*.055*rnd.normal()*(t>0); D.append(q)
        D.append(L[-1])
        for a,b in zip(D,D[1:]): seg(a,b,k,p)
        side=1
        for i in range(1,len(D)-1):  # spurs run down from the crest, left and right
            h=D[i][2]-FLOOR; e=(D[i+1]-D[i-1])[:2]; e=e/np.linalg.norm(e); nrm=np.array([-e[1],e[0]])*side; side=-side; q=D[i].copy(); q[2]-=h*.04; u=nrm+e*rnd.uniform(-.5,.5); u/=np.linalg.norm(u); m=5; ln=h*k*rnd.uniform(.6,.95)
            for s in range(m): u=u+np.array([-u[1],u[0]])*rnd.normal()*.35; u/=np.linalg.norm(u); b=np.array([*(q[:2]+u*ln/m),q[2]-h*rnd.uniform(.09,.19)]); b[2]=max(b[2],FLOOR+4); seg(q,b,k*.62,1.25); q=b
    H=H.repeat(2,0).repeat(2,1)
    for _ in range(3): H=(H+np.roll(H,1,0)+np.roll(H,1,1)+np.roll(H,(1,1),(0,1)))/4
    H=np.roll(H,(-1,-1),(0,1)); x,y=np.meshgrid(np.arange(X0,X1,RES,dtype="f4"),np.arange(Y0,Y1,RES,dtype="f4"),indexing="ij"); A=np.clip((H-FLOOR)/60,0,1)
    H=H+A*20*fbm(x/260,y/260,3,20,ridge=True)*np.clip((H-FLOOR)/300,.15,1)
    def blur(a,n):
        for _ in range(n): a=(np.roll(a,1,0)+np.roll(a,-1,0)+2*a)/4; a=(np.roll(a,1,1)+np.roll(a,-1,1)+2*a)/4
        return a
    for size,amp,sm in ((270,.20,24),(130,.20,12),(62,.16,6),(30,.12,3),(14,.08,1)):  # water and avalanches cut gullies straight down the slope, big ones first
        g0,g1=np.gradient(blur(H,sm),RES); sl=np.hypot(g0,g1)+1e-5; ax,ay=-g1/sl,g0/sl; u,v=x/size,y/size; ci,cj=np.floor(u).astype(np.int64),np.floor(v).astype(np.int64); num=den=0.
        for i in(-1,0,1):
            for j in(-1,0,1):
                h=PERM[(PERM[(ci+i+size)&4095]+cj+j)&4095]; cx=ci+i+.5+.42*GX[h]; cy=cj+j+.5+.42*GY[h]; dx,dy=(u-cx).astype("f4"),(v-cy).astype("f4"); wt=np.clip(1.44-dx*dx-dy*dy,0,2)**3; num=num+wt*np.cos((dx*ax+dy*ay)*5.2+ANG[h]).astype("f4"); den=den+wt
        q=num/(den+1e-6); q=1-2*np.sqrt(np.clip(1-q,0,2)/2); H=H+size*amp*q*np.clip(sl*1.5-.25,0,1)*A
    H=H+A*np.clip((H-FLOOR)/200,.1,1)*1.5*fbm(x/11,y/11,3,60)
    P=plain(x,y); k=7.; H=np.where(H<FLOOR+.5,P,np.maximum(H,P)+k*np.exp(-np.abs(H-P)/k)*.5)
    d,wd=near_line(x[::2,::2],y[::2,::2],RIV); d,wd=[q.repeat(2,0).repeat(2,1) for q in(d,wd)]; d=blur(d,2)+7*fbm(x/60,y/60,3,70); f=step(-14,60,d-wd); H=(FLOOR-6)*(1-f)+np.maximum(H,FLOOR-1.2)*f
    return H.astype("f4")
KEY=inspect.getsource(land)+inspect.getsource(plain)+repr(RIDGES)+repr((RIVER,KNOLLS))+inspect.getsource(fbm)+repr((X0,X1,Y0,Y1,RES))
LAND=cached(land)
def ground(x,y,a=None): 
    a=LAND if a is None else a; u=np.clip((np.asarray(x,"f4")-X0)/RES,0,a.shape[0]-1.01); v=np.clip((np.asarray(y,"f4")-Y0)/RES,0,a.shape[1]-1.01); i,j=u.astype(int),v.astype(int); u,v=u-i,v-j
    return (a[i,j]*(1-u)+a[i+1,j]*u)*(1-v)+(a[i,j+1]*(1-u)+a[i+1,j+1]*u)*v
# ---------------------------------------------------------------- shader sums written as sums
class E:
    def __init__(s,t,k,vec=False): s.t,s.k,s.vec=t,k,vec
    def op(s,name,*o,vec=None,out=0):
        v=s.vec if vec is None else vec; n=s.t.nodes.new("ShaderNodeVectorMath" if v else "ShaderNodeMath"); n.operation=name
        for i,q in enumerate((s,)+o):
            sock=n.inputs["Scale"] if name=="SCALE" and i==1 else n.inputs[i]
            if isinstance(q,E): s.t.links.new(q.k,sock)
            else: sock.default_value=(q,)*3 if sock.type=="VECTOR" and isinstance(q,(int,float)) else q
        return E(s.t,n.outputs[out],v and name not in("DOT_PRODUCT","LENGTH","DISTANCE"))
    def __add__(s,o): return s.op("ADD",o)
    def __sub__(s,o): return s.op("SUBTRACT",o)
    def __rsub__(s,o): return (s*-1.)+o
    def __mul__(s,o): return s.op("SCALE",o) if s.vec and not(isinstance(o,E) and o.vec or isinstance(o,tuple)) else s.op("MULTIPLY",o)
    def __truediv__(s,o): return s.op("DIVIDE",o)
    def __rtruediv__(s,o): return s.op("POWER",-1.)*o
    __radd__=__add__; __rmul__=__mul__
    def pow(s,p): return s.op("MAXIMUM",0.).op("POWER",p)
    def exp(s): return s.op("EXPONENT")
    def clip(s): return s.op("ADD",0.).set(use_clamp=True)
    def set(s,**k): [setattr(s.k.node,a,b) for a,b in k.items()]; return s
    def step(s,a,b): n=s.t.nodes.new("ShaderNodeMapRange"); n.interpolation_type="SMOOTHSTEP"; s.t.links.new(s.k,n.inputs[0]); n.inputs[1].default_value,n.inputs[2].default_value=a,b; return E(s.t,n.outputs[0])
    def dot(s,o): return s.op("DOT_PRODUCT",o,out=1)
    def len(s): return s.op("LENGTH",out=1)
    def norm(s): return s.op("NORMALIZE")
    def xyz(s): n=s.t.nodes.new("ShaderNodeSeparateXYZ"); s.t.links.new(s.k,n.inputs[0]); return [E(s.t,q) for q in n.outputs]
    def noise(s,scale,detail=6,rough=.55,warp=0.): n=s.t.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value=scale; n.inputs["Detail"].default_value=detail; n.inputs["Roughness"].default_value=rough; n.inputs["Distortion"].default_value=warp; s.t.links.new(s.k,n.inputs[0]); return E(s.t,n.outputs[0])
def vec(t,x,y,z=0.):
    n=t.nodes.new("ShaderNodeCombineXYZ")
    for i,q in enumerate((x,y,z)): t.links.new(q.k,n.inputs[i]) if isinstance(q,E) else setattr(n.inputs[i],"default_value",q)
    return E(t,n.outputs[0],True)
def blend_f(f,a,b): return f*(b-a)+a if isinstance(b,E) else f*(b-a)+a
def rgb(t,c): n=t.nodes.new("ShaderNodeCombineXYZ"); [setattr(n.inputs[i],"default_value",c[i]) for i in range(3)]; return E(t,n.outputs[0],True)
def blend(f,a,b): return a+(b-a)*f  # colours as vectors
def out_of(t,kind,i=0,vec=False): n=t.nodes.new("ShaderNode"+kind); return E(t,n.outputs[i],vec)
def air_colour(t,d):  # colour of the far air in direction d: blue-black on the left, moonlit on the right
    g=d.dot(tuple(MOON)); up=d.xyz()[2]; near=g.pow(5.)*.75+g.pow(24.)*.6; c=blend(up.step(-.06,.36),rgb(t,(.020,.036,.074)),rgb(t,(.0045,.0085,.022))); return c+rgb(t,(.060,.096,.160))*near
def haze_group():
    g=bpy.data.node_groups.new("AIR","ShaderNodeTree"); g.interface.new_socket("Shader",in_out="INPUT",socket_type="NodeSocketShader"); g.interface.new_socket("Shader",in_out="OUTPUT",socket_type="NodeSocketShader"); i=g.nodes.new("NodeGroupInput"); o=g.nodes.new("NodeGroupOutput")
    p=out_of(g,"NewGeometry",0,True); v=p-tuple(EYE); d=v.len(); z=p.xyz()[2]; low=lambda q:((q-FLOOR)/-38.).exp().op("MINIMUM",1.2)
    wisp=(p*(1.,1.6,3.)).noise(.0045,4,.55,.6).step(.30,.72); fog=low((z+EYE.z)*.5)*.66+low(z)*.17+.05; t=d*(1/2900)+d*fog*(wisp*1.3+.25)*(1/900); f=(1-(t*-1.).exp()).clip()
    e=g.nodes.new("ShaderNodeEmission"); g.links.new((air_colour(g,v.norm())*1.).k,e.inputs[0]); lp=g.nodes.new("ShaderNodeLightPath"); see=E(g,lp.outputs["Is Camera Ray"]).op("MAXIMUM",E(g,lp.outputs["Is Transmission Ray"])); g.links.new(see.k,e.inputs[1]); m=g.nodes.new("ShaderNodeMixShader"); g.links.new(f.k,m.inputs[0]); g.links.new(i.outputs[0],m.inputs[1]); g.links.new(e.outputs[0],m.inputs[2]); g.links.new(m.outputs[0],o.inputs[0]); return g
AIR=haze_group()
def air(m):  # put the distance between the eye and a material
    t=m.node_tree; o=next(n for n in t.nodes if n.type=="OUTPUT_MATERIAL"); s=o.inputs[0].links[0].from_socket; g=t.nodes.new("ShaderNodeGroup"); g.node_tree=AIR; t.links.new(s,g.inputs[0]); t.links.new(g.outputs[0],o.inputs[0]); return m
# ---------------------------------------------------------------- sky
def sky():
    m=bpy.data.materials.new("sky"); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); d=(out_of(t,"NewGeometry",0,True)-tuple(EYE)).norm(); x,y,z=d.xyz(); c=air_colour(t,d); g=d.dot(tuple(MOON))
    k=1/(z.op("MAXIMUM",0.)+.16); p=vec(t,x*k,y*k*1.0,0.); sun=tuple(q*.16 for q in (MOON.x,MOON.y,0)); w=p+vec(t,p.noise(1.1,3,.5)-.5,(p+(5.,2.,0.)).noise(1.1,3,.5)-.5)*.9
    a=w.noise(1.15,9,.58,.35); b=(w+sun).noise(1.15,5,.55,.35); tear=(w*(1.,2.2,1.)).noise(5.5,7,.62,.8); den=(a+(tear-.5)*.20).step(.44,.63); thin=(den*(1-den)*4).clip(); lit=((a-b)*3.2+.35).clip()
    glow=g.pow(9.)*.95+g.pow(40.)*1.0+.04; body=blend(z.step(.0,.5),rgb(t,(.020,.034,.066)),rgb(t,(.007,.012,.026))); silver=rgb(t,(.30,.42,.62))*(glow*(lit*.75+thin*.55+.10)); cloud=body+silver
    v=t.nodes.new("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value=95; t.links.new(d.k,v.inputs[0]); star=(1-E(t,v.outputs["Distance"])*9.5).clip().pow(2.)*(d.noise(30,2)).step(.5,.7)*.55; c=c+rgb(t,(.8,.9,1.))*star*z.step(.08,.3)
    c=blend(den*z.step(.005,.16)*.92,c,cloud); e=t.nodes.new("ShaderNodeEmission"); t.links.new(c.k,e.inputs[0]); o=t.nodes.new("ShaderNodeOutputMaterial"); t.links.new(e.outputs[0],o.inputs[0])
    A=[rad(a) for a in range(20,161,4)]; q=obj("sky",loft([[EYE+V((math.cos(a)*math.cos(rad(h)),math.sin(a)*math.cos(rad(h)),math.sin(rad(h))))*2850 for a in A] for h in range(-6,62,4)],False,False),m); q.visible_shadow=q.visible_diffuse=q.visible_glossy=q.visible_volume_scatter=False; return q
sky()
# ---------------------------------------------------------------- ground
def grid(name,P,Q,m,uv=None):
    me=bpy.data.meshes.new(name); me.from_pydata(P.tolist(),[],Q.tolist()); me.polygons.foreach_set("use_smooth",[True]*len(Q)); me.update(); o=bpy.data.objects.new(name,me); col.objects.link(o); me.materials.append(m); return o
def land_material():
    H=LAND; g0,g1=np.gradient(H,RES); n=1/np.sqrt(1+g0*g0+g1*g1); lap=sum(np.roll(H,s*k,a) for a in(0,1) for s in(-1,1) for k in(1,3))/8-H; im=bpy.data.images.new("land",H.shape[0],H.shape[1],float_buffer=True,alpha=True); im.colorspace_settings.name="Non-Color"; im.alpha_mode="CHANNEL_PACKED"
    im.pixels.foreach_set(np.stack([-g0*n,-g1*n,n,np.clip(.5+lap*.35,0,1)],-1).transpose(1,0,2).astype("f4").ravel()); im.pack()
    n=N("land"); t=n.t; p=out_of(t,"NewGeometry",0,True); x,y,z=p.xyz(); q=n.add("TexImage"); q.image=im; q.extension="EXTEND"; t.links.new(vec(t,(x-X0+RES/2)/(X1-X0),(y-Y0+RES/2)/(Y1-Y0)).k,q.inputs[0]); nm=E(t,q.outputs[0],True); hollow=E(t,q.outputs[1]); nz=nm.xyz()[2]
    f=p.noise(.05,7,.68); g=p.noise(.45,6,.7); s=nz+(hollow-.5)*.30+(f-.5)*.30+(g-.5)*.12; snow=s.step(.47,.57); rock=blend(f.step(.3,.7),rgb(t,(.020,.022,.029)),rgb(t,(.075,.078,.090)))
    wood=(p*(1.,1.,.35)).noise(.09,5,.72).step(.47,.56)*z.step(95.,20.)*z.step(-46.,-38.)*nz.step(.60,.78)*y.step(900.,1050.); c=blend(snow,rock,rgb(t,(.70,.76,.86))); c=blend(wood*.93,c,rgb(t,(.010,.014,.017)))
    face=nm.dot(tuple(V((.80,.12,.58)).normalized())).step(-.05,.92); c=c*blend_f(y.step(520.,900.),1.,face*1.05+.16)  # the moon is behind the mountains: help it to separate lit from dark sides
    a=t.nodes.new("ShaderNodeAttribute"); a.attribute_name="lane"; rut=(E(t,a.outputs["Fac"])+(p.noise(.5,5,.7)-.5)*.9).step(.35,.85); c=blend(rut*.72,c,blend(p.noise(1.1,5,.7).step(.35,.65),rgb(t,(.075,.066,.060)),rgb(t,(.30,.31,.34))))
    b=n.bump(g.k,.55,1.1,n.bump(f.k,.5,5.,nm.k)); shine=snow*(1-wood)*nm.dot(tuple(V((.86,.05,.50)).normalized())).step(.35,.98)*y.step(520.,1000.); return air(n.done(c.k,.86,0,b,**{"Emission Color":rgb(t,(.36,.52,.80)).k,"Emission Strength":(shine*.115).k}))
def terrain():
    nr,nc=390,540; ex=np.linspace(-.73,.73,nc); d=np.concatenate([np.geomspace(185,700,110)[:-1],np.geomspace(700,2690,nr-109)]); D=np.broadcast_to(d[:,None],(nr,nc)); X=D*ex; Z=ground(X,D); s=(Z-EYE.z)/D; top=np.maximum.accumulate(s,0); see=(s>=top-.0035)&(s>-.235)
    for _ in range(2): see=see|np.roll(see,1,0)|np.roll(see,-1,0)
    see=see|np.roll(see,1,1)|np.roll(see,-1,1); f=see[:-1,:-1]&see[1:,:-1]&see[1:,1:]&see[:-1,1:]; i=np.arange(nr*nc).reshape(nr,nc); Q=np.stack([i[:-1,:-1][f],i[:-1,1:][f],i[1:,1:][f],i[1:,:-1][f]],-1); u,inv=np.unique(Q,return_inverse=True); P=np.stack([X,D,Z],-1).reshape(-1,3)[u]
    o=grid("land",P,inv.reshape(-1,4),land_material()); k=near_lanes(P[:,0],P[:,1]); a=o.data.attributes.new("lane","FLOAT","POINT"); a.data.foreach_set("value",np.asarray(k,"f4")); return o
def ice():
    n=N("ice"); t=n.t; p=out_of(t,"NewGeometry",0,True); a=p.noise(.022,6,.62,.5).step(.44,.60); f=(p*(1.,1.,1.)).noise(.3,6,.7); c=blend(a,rgb(t,(.012,.022,.036)),rgb(t,(.55,.62,.74))); r=a*.6+f*.18+.10; m=air(n.done(c.k,r.k,0,n.bump(f.k,.25,.25))); obj("river",loft([[V((x,y,FLOOR-3.2)) for x in(-900,1100)] for y in(520,1900)],False,False),m)
ice()

# ---------------------------------------------------------------- building: many small parts in one mesh
def plain_mat(name,a,b,scale=.6,rough=.9,vary=.0,bump=.4,dist=.08):  # two colours broken by noise, a little different for each object
    n=N(name); t=n.t; p=out_of(t,"NewGeometry",0,True); f=p.noise(scale,6,.7); c=blend(f.step(.3,.7),rgb(t,a),rgb(t,b))
    if vary: r=out_of(t,"ObjectInfo",5); r.k=next(n for n in t.nodes if n.type=="OBJECT_INFO").outputs["Random"]; c=c*(r*vary*2+(1-vary))
    return air(n.done(c.k,rough,0,n.bump(p.noise(scale*5,5,.7).k,bump,dist)))
MW=plain_mat("wall_stone",(.030,.030,.033),(.105,.100,.095),.5,vary=.3); MP=plain_mat("plaster",(.10,.085,.065),(.26,.22,.17),.7,vary=.45); MT=plain_mat("timber",(.010,.007,.005),(.030,.021,.015),1.5); MR=plain_mat("slate",(.016,.018,.024),(.048,.050,.060),1.8,vary=.4,bump=.8); MS=plain_mat("snow_roof",(.62,.68,.78),(.76,.81,.89),.8,.8,bump=.5,dist=.15); MK=plain_mat("great_stone",(.028,.030,.036),(.110,.108,.110),.22,vary=.1,bump=.7,dist=.25)
def window_mat():
    n=N("windows"); t=n.t; w=t.nodes.new("ShaderNodeAttribute"); w.attribute_name="win"; w=E(t,w.outputs["Fac"]); o=t.nodes.new("ShaderNodeObjectInfo"); r=E(t,o.outputs["Random"]); q=(w+r*7.13).op("FRACT"); on=q.op("GREATER_THAN",.58); h=(q*13.7).op("FRACT"); c=blend(h,rgb(t,(1.,.36,.08)),rgb(t,(1.,.58,.22)))
    m=n.done((.010,.014,.022),.25,0,None,**{"Emission Color":c.k,"Emission Strength":(on*(h*h*8.+2.2)).k}); m.cycles.emission_sampling="NONE"; return air(m)
def bare(m):  # wind has blown the snow off here and there
    t=m.node_tree; p=out_of(t,"NewGeometry",0,True); q=t.nodes["Principled BSDF"].inputs["Base Color"]; c=E(t,q.links[0].from_socket,True); f=(p.noise(.16,7,.72)).step(.60,.67); t.links.new(blend(f*.8,c,rgb(t,(.050,.054,.066))).k,q)
bare(MS)
MG=window_mat(); MATS=[MW,MP,MT,MR,MS,MG,MK]; STONE_,PLASTER,TIMBER,SLATE,SNOWY,GLASS,GREAT=range(7)
def hot(name,color,power): n=N(name); m=n.done((0,0,0),1,0,None,**{"Emission Color":color,"Emission Strength":power}); m.cycles.emission_sampling="NONE"; return air(m)
class Build:
    def __init__(s): s.v,s.f,s.m,s.w=[],[],[],[]; s.r=np.random.default_rng(1)
    def face(s,pts,m,win=0.): i=len(s.v); s.v+=[tuple(p) for p in pts]; s.f.append(tuple(range(i,i+len(pts)))); s.m.append(m); s.w.append(win)
    def rings(s,R,m,cap=True,mcap=None):  # skin over closed outlines, bottom first
        i=len(s.v); n=len(R[0]); s.v+=[tuple(p) for r in R for p in r]
        for a in range(len(R)-1):
            for k in range(n): s.f.append((i+a*n+k,i+a*n+(k+1)%n,i+(a+1)*n+(k+1)%n,i+(a+1)*n+k)); s.m.append(m); s.w.append(0.)
        if cap: s.f.append(tuple(i+(len(R)-1)*n+k for k in range(n))); s.m.append(m if mcap is None else mcap); s.w.append(0.)
    def box(s,x0,x1,y0,y1,z0,z1,m,mt=None): s.rings([[(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)] for z in(z0,z1)],m,True,mt)
    def drum(s,x,y,prof,m,n=14,mcap=None,cap=True): s.rings([[(x+r*math.cos(2*math.pi*(k+.5)/n),y+r*math.sin(2*math.pi*(k+.5)/n),z) for k in range(n)] for r,z in prof],m,cap,mcap)
    def cone(s,x,y,r,z,h,n=14):  # steep roof: slate at the eave, snow above, a finial
        w=[1+s.r.uniform(-.05,.05) for _ in range(n)]; ring=lambda q,zz,o=0:[(x+(q*w[k]+o)*math.cos(2*math.pi*(k+.5)/n),y+(q*w[k]+o)*math.sin(2*math.pi*(k+.5)/n),zz) for k in range(n)]
        s.rings([ring(r*1.0,z-.2),ring(r*1.14,z-.3),ring(r*.98,z+h*.09)],SLATE,False); s.rings([ring(r*.97,z+h*.08,.12),ring(r*.90,z+h*.13,.25),ring(r*.55,z+h*.44,.18),ring(r*.22,z+h*.78,.1),ring(.04,z+h)],SNOWY); s.box(x-.09,x+.09,y-.09,y+.09,z+h-.3,z+h+1.8,TIMBER)
    def merlons_round(s,x,y,r,z,n=11,h=1.7):
        for k in range(n):
            a=2*math.pi*k/n; b=a+2*math.pi/n*.56; P=lambda q,g:(x+q*math.cos(g),y+q*math.sin(g)); s.rings([[(*P(r-.7,a),zz),(*P(r,a),zz),(*P(r,b),zz),(*P(r-.7,b),zz)] for zz in(z,z+h)],GREAT,True,SNOWY)
    def merlons(s,x0,x1,y0,y1,z,w=1.7,g=1.4,h=1.7,t=.7):
        for a,b,c,horiz in((x0,x1,y0,1),(x0,x1,y1-t,1),(y0,y1,x0,0),(y0,y1,x1-t,0)):
            n=max(2,int((b-a)/(w+g))); p=(b-a)/n
            for k in range(n+1):
                q0=max(a,a+k*p-w/2); q1=min(b,a+k*p+w/2); s.box(*((q0,q1,c,c+t) if horiz else (c,c+t,q0,q1)),z,z+h,GREAT,SNOWY)
    def window(s,x,y,z,w,h,nx,ny,m=GLASS,frame=True):  # upright pane facing (nx,ny)
        tx,ty=-ny,nx
        def pane(a,b,o,mm,q): s.face([(x+tx*i*a+nx*o,y+ty*i*a+ny*o,z+j*b) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))],mm,q)
        if frame: pane(w/2+.16,h/2+.16,.05,TIMBER,0)
        pane(w/2,h/2,.09,m,s.r.random())
    def strip(s,a,b,w,o):  # timber on a wall: from a to b, w wide, o = outward
        a,b,o=V(a),V(b),V(o); u=(b-a).cross(o).normalized()*w/2; k=o*.05; s.face([a-u+k,b-u+k,b+u+k,a+u+k],TIMBER)
    def roof(s,x0,x1,y0,y1,z,g,ov=.55,og=.45,ny=5,thick=.42,sag=.0,sides=(-1,1)):  # ridge along y, snow lying on slate
        cx=(x0+x1)/2; hw=(x1-x0)/2; T=g/hw; L=hw+ov; ln=math.hypot(1,T); nx,nz=T/ln,1/ln; Y=[y0-og+(y1-y0+2*og)*i/ny for i in range(ny+1)]; dip=[-sag*(1-(2*i/ny-1)**2) for i in range(ny+1)]
        for d in sides:
            P=lambda i,q,o:(cx+d*(L*q+nx*o),Y[i],z+g-T*L*q+nz*o+dip[i]*(1-q*.6))
            for i in range(ny): s.face([P(i,0,.18),P(i,1,.18),P(i+1,1,.18),P(i+1,0,.18)][::d],SLATE); s.face([P(i,1,.18),P(i,1,-.12),P(i+1,1,-.12),P(i+1,1,.18)][::d],SLATE)
            for i in(0,ny): s.face([P(i,0,-.12),P(i,1,-.12),P(i,1,.18),P(i,0,.18)],TIMBER)
            low=[min(.99,.90+.10*s.r.random()-.16*(s.r.random()<.22)) for _ in Y]; tk=[thick*s.r.uniform(.7,1.3) for _ in Y]; Q=[.0,.34,.72,1.]; H=[.75,1.,1.05,.55]
            G=[[(lambda pp:(pp[0],pp[1]+(-.10 if i==0 else .10 if i==ny else 0),pp[2]))(P(i,low[i]*q,.18+tk[i]*h*s.r.uniform(.85,1.15) if j else .18+thick*.75)) for j,(q,h) in enumerate(zip(Q,H))] for i in range(ny+1)]
            for i in range(ny):
                for j in range(3): s.face([G[i][j],G[i][j+1],G[i+1][j+1],G[i+1][j]][::d],SNOWY)
                s.face([G[i][3],P(i,low[i],.17),P(i+1,low[i+1],.17),G[i+1][3]][::d],SNOWY)
            for i in(0,ny):
                for j in range(3): a,b=G[i][j],G[i][j+1]; s.face([a,b,(b[0],b[1],b[2]-tk[i]*.9),(a[0],a[1],a[2]-tk[i]*.9)],SNOWY)
    def gable(s,x0,x1,y,z,g,d,m=GREAT): s.face([(x0,y,z),(x1,y,z),((x0+x1)/2,y,z+g)][::-d],m); s.window((x0+x1)/2,y,z+g*.32,(x1-x0)*.09,(x1-x0)*.16,0,d,frame=False)
    def mesh(s,name,mats=None):
        me=bpy.data.meshes.new(name); me.from_pydata(s.v,[],s.f); used=sorted(set(s.m)); [me.materials.append((mats or MATS)[k]) for k in used]; me.polygons.foreach_set("material_index",[used.index(k) for k in s.m]); a=me.attributes.new("win","FLOAT","FACE"); a.data.foreach_set("value",s.w); me.update(); return me
def place(name,me,at,turn=0.,size=1.): o=bpy.data.objects.new(name,me); o.location=at; o.rotation_euler=(0,0,turn); o.scale=(size,)*3; col.objects.link(o); return o
def house(seed,w,l,h,deg,far=False):  # gable end faces -y; stone below, timber and plaster above, everything a little crooked
    b=Build(); r=b.r=np.random.default_rng(seed); g=w/2*math.tan(rad(deg)); h0=h*.46; j=0 if far else .32; x,y=w/2,l/2; stone_all=r.random()<.28; up=STONE_ if stone_all else PLASTER; lean=r.uniform(-.12,.12)
    b.rings([[(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)] for z in(-3.,h0)],STONE_,False); x+=j; y+=j; b.rings([[(-x+k,-y,z),(x+k,-y,z),(x+k,y,z),(-x+k,y,z)] for z,k in((h0,0),(h,lean))],up,False)
    for d in(-1,1): b.face([(-x+lean,d*y,h),(x+lean,d*y,h),(lean*1.5,d*y,h+g)][::-d],up)
    b.roof(-x,x,-y,y,h,g,ny=3 if far else 5,sag=0 if far else r.uniform(.05,.4),og=r.uniform(.3,.6))
    fl=[h0+(h-h0)*.55]+([h0*.55] if h0>2.2 else [])
    for d in(-1,1):
        for z in fl: 
            n=2 if w<7.5 else 3
            for k in range(n): (r.random()<.88) and b.window((k-(n-1)/2)*w/n*.86,d*y-(d*j if z<h0 else 0),z,.85,1.25,0,d,frame=not far)
        b.window(lean,d*y,h+g*.30,.75,1.1,0,d,frame=False)
        for z in fl:
            n=max(2,int(l/3.1))
            for k in range(n): (r.random()<.75) and b.window(d*(x-(j if z<h0 else 0)),(k-(n-1)/2)*l/n*.9,z,.8,1.15,d,0,frame=False)
        if not(far or stone_all):
            o=(0,d,0); W=.30; Yd=d*y
            for q in(-1,-.33,.33,1): b.strip((q*(x-.15),Yd,h0),(q*(x-.15),Yd,h),W,o)
            b.strip((-x,Yd,h0+.1),(x,Yd,h0+.1),W,o); b.strip((-x,Yd,h),(x,Yd,h),W*1.2,o); b.strip((-x*.52,Yd,h+g*.48),(x*.52,Yd,h+g*.48),W,o); b.strip((0,Yd,h+g*.48),(0,Yd,h+g*.95),W,o); b.strip((-x*.95,Yd,h0),(-x*.36,Yd,h),W*.8,o); b.strip((x*.95,Yd,h0),(x*.36,Yd,h),W*.8,o)
            o=(d,0,0); n=max(3,int(l/2.6))
            for k in range(n+1): q=-y+.15+(2*y-.3)*k/n; b.strip((d*x,q,h0),(d*x,q,h),W,o)
            b.strip((d*x,-y,h0+.1),(d*x,y,h0+.1),W,o)
    if not far:
        for d in(-1,1):  # dormers
            for k in range(int(r.integers(0,3)) if l>9 else 0):
                q=(k-.5)*l*.42+r.uniform(-.5,.5); zz=h+g*.30; xo=x*.86; b.box(min(d*xo,d*x*.30),max(d*xo,d*x*.30),q-.8,q+.8,zz-.7,zz+.9,up); b.window(d*xo,q,zz+.15,.8,1.,d,0,frame=False)
                e=[(d*(xo+.35),q-1.1,zz+.75),(d*(xo+.35),q,zz+2.05),(d*(xo+.35),q+1.1,zz+.75)]; f=[(d*x*.18,p[1],p[2]+.05) for p in e]; b.face([e[0],e[1],f[1],f[0]][::d],SNOWY); b.face([e[1],e[2],f[2],f[1]][::d],SNOWY); b.face([(p[0],p[1],p[2]-.02) for p in e][::d],TIMBER)
    for k in range(1+(r.random()<.5)): cx=r.choice([-1,1])*w*r.uniform(.12,.26); cy=l*r.uniform(-.36,.36); t=h+g+r.uniform(.5,1.6); b.box(cx-.55,cx+.55,cy-.5,cy+.5,h+g*.3,t,STONE_); b.box(cx-.68,cx+.68,cy-.63,cy+.63,t-.25,t+.22,STONE_,SNOWY)
    if r.random()<.45 and not far: d=r.choice([-1,1]); e=l*.3; b.box(min(d*x,d*(x+2.6)),max(d*x,d*(x+2.6)),-e,e,-3,h0*.75,STONE_); b.face([(d*x,-e-.3,h0*.75+1.9),(d*(x+3.),-e-.3,h0*.75+.1),(d*(x+3.),e+.3,h0*.75+.1),(d*x,e+.3,h0*.75+1.9)][::d],SNOWY)  # lean-to
    return b.mesh("house%d"%seed)
# ---------------------------------------------------------------- town plan: lanes, the wall, then houses along the lanes
wall_r=lambda a:478-150*(np.abs(a)/.62)**2.1+9*np.sin(a*9+1)
def ring(r0,a0=-.68,a1=.68,n=60): a=np.linspace(a0,a1,n); r=r0+11*gn(a*4.3,a*0+r0*.37,3)+5*gn(a*13,a*0+r0*.2,4)-26*(np.abs(a)/.62)**2; return np.stack([r*np.sin(a),r*np.cos(a),a*0+2.8],-1)
GATE_A=.088; GP=np.array([wall_r(GATE_A)*math.sin(GATE_A),wall_r(GATE_A)*math.cos(GATE_A)]); MARKET=(30.,312.,16.); KEEP=(-142.,335.); TEMPLE=(98.,392.)
MAIN=poly([(GP[0],GP[1],4.6),(39,425,5.6),(33,384,5.6),(31,345,5.6),(26,306,6),(21,268,5.8),(20,232,5.6),(15,196,5.4),(14,165,5)],8)
LANES=[MAIN]+[L[np.hypot(L[:,0],L[:,1])<wall_r(np.arctan2(L[:,0],L[:,1]))-16] for L in(ring(r) for r in(203,229,257,287,319,352,387,424,456))]+[poly([(math.sin(a+.05*math.sin(r*.031+a*9))*r,math.cos(a+.05*math.sin(r*.031+a*9))*r,2.4) for r in range(188,int(wall_r(a))-12,28)],4) for a in(-.50,-.33,-.15,.21,.36,.52)]
def lane_map():  # distance to the edge of the nearest lane, one value per metre
    x,y=np.meshgrid(np.arange(-340,341,dtype="f4"),np.arange(140,501,dtype="f4"),indexing="ij"); m=np.full(x.shape,1e9,"f4")
    for L in LANES:
        if len(L)>1: d,w=near_line(x,y,L); m=np.minimum(m,d-w)
    return m
def lane_gap(x,y): return LANE[int(np.clip(round(x)+340,0,680)),int(np.clip(round(y)-140,0,360))]
def corners(x,y,w,l,a): c,s=math.cos(a),math.sin(a); return np.array([(x+c*i*w/2-s*j*l/2,y+s*i*w/2+c*j*l/2) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))])
def hit(A,B):
    for P in(A,B):
        for k in range(2):
            n=P[k+1]-P[k]; a,b=A@n,B@n
            if a.max()<=b.min() or b.max()<=a.min(): return False
    return True
KINDS=[(6.6,9.5,5.6,57),(7.4,11.,6.2,55),(6.2,8.2,5.0,60),(8.2,12.5,6.6,54),(7.0,10.,7.8,58),(9.2,14.,6.4,52),(6.0,9.,7.2,62),(7.8,9.6,5.8,56),(6.8,13.,5.4,58),(8.6,10.5,8.0,55),(5.4,7.0,4.2,58),(5.0,6.2,3.6,54)]
def town_plan():
    done=[]; plan=[]; r=np.random.default_rng(23)
    def attempt(x,y,k,a,m=.5):
        w,l=KINDS[k%12][:2]; d=math.hypot(x,y); an=math.atan2(x,y)
        if abs(an)>.665 or d>wall_r(an)-11-l/2 or d<178 or math.hypot(x-MARKET[0],y-MARKET[1])<MARKET[2]+l*.45 or math.hypot(x-KEEP[0],(y-KEEP[1])*1.1)<33 or (abs(x-TEMPLE[0])<18 and abs(y-TEMPLE[1])<30): return False
        P=corners(x,y,w+m,l+m,a)
        for X,Y,Q in done:
            if abs(X-x)<18 and abs(Y-y)<18 and hit(P,Q): return False
        if min(lane_gap(*p) for p in [*corners(x,y,w*.9,l*.9,a),(x,y)])<0: return False
        done.append((x,y,P)); z=float(min(ground(*q) for q in P)); plan.append((x,y,z-.1,a,k,r.uniform(.94,1.08))); return True
    for L in LANES:
        if len(L)<2: continue
        seg=np.hypot(*np.diff(L[:,:2],axis=0).T); T=np.concatenate([[0],np.cumsum(seg)])
        for side in(-1,1):
            t=r.uniform(0,4)
            while t<T[-1]:
                i=min(np.searchsorted(T,t,side="right")-1,len(L)-2); q=L[i]+(L[i+1]-L[i])*(t-T[i])/seg[i]; e=(L[i+1]-L[i])[:2]/seg[i]; nrm=np.array([-e[1],e[0]])*side; k=int(r.integers(0,18)); w,l=KINDS[k%12][:2]; gable=r.random()<.55; dep,wid=(l,w) if gable else (w,l); p=q[:2]+nrm*(q[2]+dep/2+r.uniform(.2,1.6)); a=math.atan2(e[1],e[0])+(0 if gable else math.pi/2)+(math.pi if side<0 else 0)+r.normal()*.05
                t+=wid*(1. if attempt(*p,k,a) else .35)+r.uniform(.2,1.3)
    for _ in range(2600):  # back yards
        an=r.uniform(-.69,.69); d=math.sqrt(r.uniform(180**2,470**2)); x,y=d*math.sin(an),d*math.cos(an); k=int(r.choice([2,6,7,10,11,10,11])); attempt(x,y,k,-an+r.integers(0,4)*math.pi/2+r.normal()*.2,1.1)
    return np.array(plan)
KEY+=repr([L.round(2).tolist() for L in LANES])+repr((KINDS,MARKET,KEEP,TEMPLE,GP))+inspect.getsource(town_plan)+inspect.getsource(ring)
def town():
    near=[house(100+i,*k) for i,k in enumerate(KINDS)]+[house(140+i,*k) for i,k in enumerate(KINDS[:6])]; far=[house(200+i,*k,far=True) for i,k in enumerate(KINDS)]
    global LANE; LANE=cached(lane_map); P=cached(town_plan); print("HOUSES",len(P))
    for i,(x,y,z,a,k,q) in enumerate(P): k=int(k); place("house_%03d"%i,near[k] if math.hypot(x,y)<330 else far[k%12],(x,y,z),a,q)
    return P
HOUSES=town()
def near_lanes(x,y): m=np.where((np.abs(x)<339)&(y<499)&(y>141),LANE[np.clip(np.round(x)+340,0,680).astype(int),np.clip(np.round(y)-140,0,360).astype(int)],99); return np.clip(.9-np.maximum(m,-1)/2.2,0,1)
terrain()
def level(x,y): return float(ground(x,y))
def great_wall():
    b=Build(); a=np.linspace(-.72,.72,220); r=wall_r(a); x,y=r*np.sin(a),r*np.cos(a); g=ground(x,y).astype(float)
    for _ in range(40): g[1:-1]=(g[:-2]+g[1:-1]*2+g[2:])/4
    top=g+16.5; tx,ty=np.gradient(x),np.gradient(y); l=np.hypot(tx,ty); nx,ny=-ty/l,tx/l; s=np.sign(nx*x+ny*y); nx,ny=nx*s,ny*s; cum=np.concatenate([[0],np.cumsum(np.hypot(np.diff(x),np.diff(y)))])
    prof=[(-3.4,-18),(-2.6,-1.2),(-2.9,-.9),(-2.9,.75),(-2.35,.75),(-2.35,0),(2.2,0),(2.2,1.2),(3.0,1.2),(3.0,-1.5),(3.9,-18)]; mt=[GREAT,GREAT,GREAT,SNOWY,GREAT,SNOWY,GREAT,SNOWY,GREAT,GREAT]
    for i in range(len(a)-1):
        for k in range(len(prof)-1): b.face([(x[q]+nx[q]*prof[p][0],y[q]+ny[q]*prof[p][0],top[q]+prof[p][1]) for q,p in((i,k),(i+1,k),(i+1,k+1),(i,k+1))],mt[k])
    at=lambda t:[float(np.interp(t,cum,v)) for v in(x,y,top,nx,ny)]
    t=0
    while t<cum[-1]:  # merlons on the outer side
        X0_,Y0_,Z,u,v=at(t); X1_,Y1_,Z1,_,_=at(t+1.9); b.rings([[(X0_+u*2.25,Y0_+v*2.25,z),(X1_+u*2.25,Y1_+v*2.25,z),(X1_+u*3.,Y1_+v*3.,z),(X0_+u*3.,Y0_+v*3.,z)] for z in(Z+1.1,Z+2.7)],GREAT,True,SNOWY); t+=3.5
    for t in np.arange(6,cum[-1],11): X,Y,Z,u,v=at(t); p,q=-v,u; b.rings([[(X-u*e-p*w,Y-v*e-q*w,z),(X-u*e+p*w,Y-v*e+q*w,z),(X-u*2.4+p*w,Y-v*2.4+q*w,z),(X-u*2.4-p*w,Y-v*2.4-q*w,z)] for e,w,z in((5.0,1.1,Z-18),(4.0,1.,Z-7),(2.7,.9,Z-2.2))],GREAT,True,SNOWY)  # buttresses
    fires=[]; tg=float(np.interp(GATE_A,a,cum)); n=0
    for t in np.arange(tg%52-26,cum[-1],52):
        if abs(t-tg)<18 or t<0: continue
        X,Y,Z,u,v=at(t); n+=1; h=b.r.uniform(7,11); X+=u*1.5; Y+=v*1.5
        if n%3: b.drum(X,Y,[(7.6,Z-20),(6.3,Z-9),(6.1,Z+h-3),(7.1,Z+h-1.2),(7.1,Z+h)],GREAT,14,SNOWY); (b.cone(X,Y,6.9,Z+h+2.6,11.5) or b.drum(X,Y,[(5.6,Z+h),(5.6,Z+h+2.8)],TIMBER,14)) if n%2 else b.merlons_round(X,Y,7.1,Z+h)
        else: b.box(X-6.4,X+6.4,Y-6.4,Y+6.4,Z-20,Z+h-1.5,GREAT); b.box(X-7,X+7,Y-7,Y+7,Z+h-1.5,Z+h,GREAT,SNOWY); b.merlons(X-7,X+7,Y-7,Y+7,Z+h)
        b.window(X,Y-7.0 if n%3 else Y-6.4,Z+h-5,.9,2.2,0,-1); fires.append((X-u*2,Y-v*2-3,Z+h+.3,n%2==0))
    X,Y,Z,u,v=at(tg)  # gate house
    for d in(-1,1): q=X+d*11.5; b.drum(q,Y,[(8.4,Z-20),(7.4,Z-6),(7.2,Z+9),(8.3,Z+11),(8.3,Z+12.2)],GREAT,18,SNOWY); b.drum(q,Y,[(6.6,Z+12),(6.6,Z+15)],TIMBER,18); b.cone(q,Y,7.9,Z+14.8,14,18); [b.window(q+o,Y-7.45,Z+zz,.9,2.,0,-1) for o in(-2.2,2.2) for zz in(-2,5)]
    b.box(X-6,X+6,Y-5.4,Y+5.4,Z-3.5,Z+7,GREAT); b.roof(X-6.2,X+6.2,Y-5.2,Y+5.2,Z+7,8.5,thick=.6); b.gable(X-6.2,X+6.2,Y-5.2,Z+7,8.5,-1); [b.window(X+o,Y-5.4,Z+3.4,1.2,2.2,0,-1) for o in(-3.4,0,3.4)]
    A=[(X-4.2,Z-3.4),(X-4.2,Z-13.4)]+[(X-4.2*math.cos(k*math.pi/10),Z-10+5.6*math.sin(k*math.pi/10)) for k in range(0)]; b.box(X-6,X-4.2,Y-5.4,Y+5.4,Z-20,Z-3.4,GREAT); b.box(X+4.2,X+6,Y-5.4,Y+5.4,Z-20,Z-3.4,GREAT)
    P=[(X-4.2*math.cos(k*math.pi/10),Z-8.+4.7*math.sin(k*math.pi/10)) for k in range(11)]
    for (p0,z0),(p1,z1) in zip(P,P[1:]): b.face([(p0,Y-5.4,z0),(p1,Y-5.4,z1),(p1,Y-5.4,Z-3.3),(p0,Y-5.4,Z-3.3)],GREAT); b.face([(p0,Y-5.4,z0),(p0,Y+5.4,z0),(p1,Y+5.4,z1),(p1,Y-5.4,z1)],GREAT)
    place("great_wall",b.mesh("great_wall"),(0,0,0)); walk=[at(t) for t in np.arange(4,cum[-1],26)]; return fires,[(q[0],q[1]-.5,q[2]) for q in walk],(X,Y,Z)
TOWERS,WALK,GATE=great_wall()
def keep():
    b=Build(); b.r=np.random.default_rng(8); z=-1.
    for x0,x1,y0,y1,h in((-22,20,-15,-12.6,8),(-22,20,13,15.4,8),(-22,-19.6,-15,15,8),(17.6,20,-15,15,8)): b.box(x0,x1,y0,y1,-16,h,GREAT,SNOWY); b.merlons(x0,x1,y0,y1,h)
    for X,Y,q,h in((-21,-14,4.6,13),(19,-14,5.2,15),(-21,14,4.4,15),(19,14,4.4,13)): b.drum(X,Y,[(q*1.15,-16),(q,-2),(q,h-2),(q*1.16,h-1),(q*1.16,h)],GREAT,14,SNOWY); b.cone(X,Y,q*1.1,h,q*2.0)
    b.box(-9,7,-6,10,-4,25,GREAT); b.box(-9.8,7.8,-6.8,10.8,23,24.6,GREAT,SNOWY); b.merlons(-9.8,7.8,-6.8,10.8,24.6); b.roof(-7.2,5.2,-4.4,8.4,25,10.5,thick=.6); b.gable(-7.2,5.2,-4.4,25,10.5,-1)
    for X,Y in((-9.4,-6.4),(7.4,-6.4),(7.4,10.4)): b.drum(X,Y,[(1.2,15),(2.3,18),(2.3,28.5)],GREAT,10); b.cone(X,Y,2.4,28.5,6.5,10)
    b.drum(-9.5,10.5,[(4.2,-4),(3.8,31),(4.9,33),(4.9,36)],GREAT,14); b.cone(-9.5,10.5,4.9,36,13)
    b.box(8,17,-8,8,-4,9,GREAT); b.roof(8,17,-8,8,9,7,thick=.55); b.gable(8,17,-8,9,7,-1)
    for x,zz in((-5,5),(0,5),(4,5),(-5,11.5),(1,11.5),(4,18),(-1,18),(-6,18)): b.window(x,-6,zz,1.1,2.4,0,-1)
    for x in(10,12.5,15): b.window(x,-8,4.5,1.1,2.6,0,-1)
    b.window(-9.5,6.4,27,1.,2.2,0,-1); b.window(-9.5,5.5,34.4,1.1,1.8,0,-1); X,Y=KEEP; place("keep",b.mesh("keep"),(X,Y,level(X,Y)-1),.24)
keep()
def temple():  # long hall with a tall bell tower
    b=Build(); b.r=np.random.default_rng(9); b.box(-7,7,-17,19,-6,11,GREAT); b.roof(-7,7,-17,19,11,15,ny=9,thick=.6,sag=.3)
    for d in(-1,1): b.face([(-7,1+d*18,11),(7,1+d*18,11),(0,1+d*18,26)][::-d],GREAT); b.box(min(d*7,d*11.5),max(d*7,d*11.5),-13,17,-6,5.5,GREAT); b.face([(d*6.9,-13.4,9.6),(d*12.2,-13.4,5.4),(d*12.2,17.4,5.4),(d*6.9,17.4,9.6)][::d],SNOWY); [b.window(d*11.5,y,1.5,1.2,3.6,d,0) for y in range(-10,17,5)]; [b.box(min(d*11,d*13),max(d*11,d*13),y-.6,y+.6,-6,4.6,GREAT,SNOWY) for y in np.arange(-12.5,18,5)]
    for z,w,h in((4.5,1.3,5),(13.5,1.6,5)): [b.window(q,-17,z,w,h,0,-1) for q in((-3.6,0,3.6) if z<9 else(0,))]
    b.rings([[(-3.6*s,-22.5+3.6-3.6*s,z),(3.6*s,-22.5+3.6-3.6*s,z),(3.6*s,-22.5+3.6+3.6*s,z),(-3.6*s,-22.5+3.6+3.6*s,z)] for s,z in((1.1,-6),(1,8),(1,27),(1.18,28),(1.18,29.5))],GREAT,True,SNOWY); b.window(0,-22.6,21,1.7,5.2,0,-1); b.window(3.7,-19,21,1.7,5.2,1,0); [b.cone(dx,-19+dy,.8,29.5,4.5,6) for dx in(-3.4,3.4) for dy in(-3.4,3.4)]; b.cone(0,-19,3.7,29.5,21,8); X,Y=TEMPLE; place("temple",b.mesh("temple"),(X,Y,level(X,Y)-.5),-.5)
temple()
# ---------------------------------------------------------------- three other towers, each with one window still lit
HALOS=[]; LIT=hot("window_lit",(1,.52,.17),9)
def far_tower(i,px,d,h,w,turn):
    X=(px-640)/F*d; Z=level(X,d); b=Build(); b.r=np.random.default_rng(60+i); r=w/2
    b.drum(0,0,[(r*2.6,-14),(r*1.9,2),(r*1.25,6),(r*.92,h*.35),(r*.80,h*.66),(r*1.16,h*.74),(r*1.2,h*.90)],GREAT,16,SNOWY)
    if i==2: b.merlons_round(0,0,r*1.2,h*.90,10,2.2); b.drum(r*.2,0,[(r*.66,h*.9),(r*.66,h*1.02)],GREAT,12); b.cone(r*.2,0,r*.72,h*1.02,h*.26,12)
    else: b.cone(0,0,r*1.22,h*.90,h*.36,16)
    for k in range(3): a=math.pi/2+1.85*(k-1)+(i-2)*.18; q=r*1.1; b.drum(q*math.cos(a),q*math.sin(a),[(.4,h*.55),(r*.36,h*.64),(r*.36,h*(.94+.05*k))],GREAT,9); b.cone(q*math.cos(a),q*math.sin(a),r*.38,h*(.94+.05*k),h*.15,9)
    b.box(-r*2.4,-r*.6,-r*.9,r*.9,-14,h*.18,GREAT); b.roof(-r*2.4,-r*.6,-r*.9,r*.9,h*.18,r*1.3,thick=.7); b.gable(-r*2.4,-r*.6,-r*.9,h*.18,r*1.3,-1); place("far_tower_%d"%i,b.mesh("far_tower_%d"%i),(X,d,Z))
    at=V((X,d,Z+h*.80)); f=(EYE-at); f.z=0; f.normalize(); p=at+f*(r*1.24); ww,hh=1.7,3.0; arc=[V((ww*math.cos(q),0,hh*.35+ww*1.3*math.sin(q))) for q in np.linspace(0,math.pi,9)]; me=bpy.data.meshes.new("w"); me.from_pydata([V((-ww,0,-hh)),V((ww,0,-hh))]+arc,[],[tuple(range(11))]); o=obj("window_%d"%i,me,LIT,smooth=False,at=p); o.rotation_euler=(0,0,math.atan2(f.y,f.x)+math.pi/2); HALOS.append((p+f*2,15,.55,(1,.50,.17)))
far_tower(1,478,700,50,17,0); far_tower(2,628,880,60,19,0); far_tower(3,925,640,48,15,0)
# ---------------------------------------------------------------- forest
def tree(r,tiers,n):
    P=[];T=[]; h=1.
    for k in range(tiers):
        z1=1-(k/tiers)**1.15*.86 if k else 1.; z0=z1-(.30+.12*k/tiers); w=.045+.19*((k+1)/tiers)**.9; i=len(P); P.append((r.normal()*.006,r.normal()*.006,z1)); o=r.uniform(0,6)
        for q in range(n): a=o+2*math.pi*q/n; f=w*(1.12 if q%2 else .70)*r.uniform(.82,1.18); P.append((f*math.cos(a),f*math.sin(a),max(z0+r.uniform(-.03,.03)+(0 if q%2 else .035),.0)))
        T+=[(i,i+1+q,i+1+(q+1)%n) for q in range(n)]
    return np.array(P),np.array(T)
def tree_mat():
    n=N("pine"); t=n.t; p=out_of(t,"NewGeometry",0,True); g=t.nodes.new("ShaderNodeNewGeometry"); nz=E(t,g.outputs["Normal"],True).xyz()[2]; f=p.noise(.55,5,.75); w=(f+(nz-.45)*.5+(p.noise(.02,3)-.5)*.7).step(.50,.62); return air(n.done(blend(w*.85,rgb(t,(.006,.010,.011)),rgb(t,(.50,.57,.68))).k,.9,0,None))
MTREE=tree_mat(); TA=[tree(np.random.default_rng(300+i),5,8) for i in range(6)]; TB=[tree(np.random.default_rng(330+i),3,7) for i in range(5)]
def trees(name,pts):  # (x,y,z,height,near)
    P=[];T=[];c=0; r=np.random.default_rng(2)
    for x,y,z,h,near in pts: p,t=(TA if near else TB)[int(r.integers(0,5))]; a=r.uniform(0,6); q=p*h; w=r.uniform(.85,1.25); P.append(np.stack([x+(q[:,0]*math.cos(a)-q[:,1]*math.sin(a))*w,y+(q[:,0]*math.sin(a)+q[:,1]*math.cos(a))*w,z-.6+q[:,2]],-1)); T.append(t+c); c+=len(p)
    me=bpy.data.meshes.new(name); me.from_pydata(np.concatenate(P).tolist(),[],np.concatenate(T).tolist()); return obj(name,me,MTREE,smooth=False)
def forest():
    r=np.random.default_rng(31); n=60000; d=r.uniform(330**2,1080**2,n)**.5; x=d*r.uniform(-.72,.72,n); den=fbm(x/120,d/120,4,90)+.55*step(.25,.62,np.abs(x/d))-.25+.2*step(700,900,d); an=np.arctan2(x,d); rr=np.hypot(x,d); z=ground(x,d); e=4; sl=np.hypot(ground(x+e,d)-ground(x-e,d),ground(x,d+e)-ground(x,d-e))/(2*e); rv,wd=near_line(x.astype("f4"),d.astype("f4"),RIV); road=near_line(x.astype("f4"),d.astype("f4"),ROAD)[0]
    ok=(den>.12+.35*r.random(n))&(rr>wall_r(an)+34)&(rv>wd+16)&(sl<.95)&(z>FLOOR-2)&(z<90+30*r.random(n))&(road>9)
    for i in(1,2,3): o=bpy.data.objects["far_tower_%d"%i].location; ok&=np.hypot(x-o.x,d-o.y)>20
    k=np.flatnonzero(ok); sc=(z-EYE.z)/d; k=k[:3300]; print("TREES",len(k)); trees("forest",[(x[i],d[i],z[i],r.uniform(11,22)*(1.15 if d[i]>700 else 1),d[i]<640) for i in k])
ROAD=poly([(GP[0],GP[1],4),(GP[0]+8,GP[1]+40,4),(80,570,4),(40,640,4),(-40,730,4),(-30,850,4)],8)
forest()

# ---------------------------------------------------------------- the beast: a hill that stood up. Stone and roots for a body, old pines still growing on its back
P3=np.random.default_rng(7).random((64,64,64)).astype("f4")
def n3(p):
    i=np.floor(p).astype(np.int32); f=(p-i).astype("f4"); f=f*f*(3-2*f); x,y,z=[i[...,k]&63 for k in range(3)]; X,Y,Z=(x+1)&63,(y+1)&63,(z+1)&63; a,b,c=f[...,0],f[...,1],f[...,2]; l=lambda u,v,t:u+(v-u)*t
    return l(l(l(P3[x,y,z],P3[X,y,z],a),l(P3[x,Y,z],P3[X,Y,z],a),b),l(l(P3[x,y,Z],P3[X,y,Z],a),l(P3[x,Y,Z],P3[X,Y,Z],a),b),c)
def f3(p,n=4,ridge=False):
    v=0;a=.5;t=0
    for k in range(n): q=n3(p+k*17.3); v=v+a*(1-np.abs(2*q-1) if ridge else q); t+=a; a*=.5; p=p*2.03
    return v/t
smin=lambda a,b,k:(lambda h:b+(a-b)*h-k*h*(1-h))(np.clip(.5+.5*(b-a)/k,0,1))
def egg(p,c,r,turn=None):
    q=p-np.array(c,"f4"); r=np.array(r,"f4")
    if turn is not None: q=q@np.array(Euler([rad(v) for v in turn]).to_matrix(),"f4")
    k=np.linalg.norm(q/r,axis=-1); return k*(k-1)/np.maximum(np.linalg.norm(q/(r*r),axis=-1),1e-6)
def limb(p,pts,k=8):  # (x,y,z,r)
    d=None
    for a,b in zip(pts,pts[1:]):
        a,b=np.array(a,"f4"),np.array(b,"f4"); e=(b-a)[:3]; t=np.clip(((p-a[:3])@e)/(e@e),0,1); q=np.linalg.norm(p-a[:3]-t[...,None]*e,axis=-1)-(a[3]+(b[3]-a[3])*t); d=q if d is None else smin(d,q,k)
    return d
def slab(p,c,r,seed,turn):
    g=np.random.default_rng(seed); q=((p-np.array(c,"f4"))@np.array(Euler([rad(v) for v in turn]).to_matrix(),"f4"))/np.array(r,"f4"); d=np.linalg.norm(q,axis=-1)-1.05
    for i in range(12): n=g.normal(size=3); n/=np.linalg.norm(n); d=np.maximum(d,q@n.astype("f4")-g.uniform(.55,.9))
    return d*float(min(r))
BEAST=V(((905-640)/F*1185,1185,FLOOR))
def crest(px): d=max(range(1000,1180,4),key=lambda d:(level((px-640)/F*d,d)-EYE.z)/d); return ((px-640)/F*d-BEAST.x,d-BEAST.y,level((px-640)/F*d,d)-FLOOR)
HANDS=[crest(790),crest(884)]
def beast_shape(p):
    d=egg(p,(36,16,232),(64,56,62)); d=smin(d,limb(p,[(40,20,232,55),(104,46,204,50),(166,74,150,43),(206,84,88,36)],30),26); d=smin(d,egg(p,(10,4,200),(44,42,44)),22)
    d=smin(d,limb(p,[(2,-10,244,34),(-52,-34,246,23),(-104,-48,244,18)],14),16)  # neck, low and forward
    T=(0,-26,63); h=V((-.45,-.89,0)); s_=V((.89,-.45,0)); c=V((-126,-60,238))  # skull centre, the way it looks, its side
    A=lambda f,s,u,r:(*(c+h*f+s_*s+V((0,0,u))),r)
    H=smin(egg(p,c,(38,33,19),T),limb(p,[A(6,0,-6,21),A(44,0,-28,17),A(70,0,-56,11)],10),9); H=smin(H,egg(p,A(-6,0,13,0)[:3],(43,39,8),T),5)  # a broad hood that runs out into a heavy blunt beak
    for q in(-1,1): H=np.maximum(H,-egg(p,A(36,q*19,-7,0)[:3],(15,12,6.5),T)); H=smin(H,limb(p,[A(4,q*30,-12,8),A(20,q*42,-32,8),A(40,q*42,-60,6.5),A(56,q*32,-86,4)],5),5)  # deep eyes, cheek tusks like roots
    J=limb(p,[A(-4,0,-28,14),A(22,0,-62,12),A(42,0,-92,7)],8); d=smin(d,H,9); d=smin(d,J,8)
    for k,(f,u,t,r) in enumerate(((-24,18,20,9),(-44,16,27,10),(-66,14,19,9),(-30,14,13,8))): d=np.minimum(d,slab(p,A(f,(k%2-.5)*14,u,0)[:3],(r*.8,r,t),60+k,(0,38+k*4,51)))  # broken crest behind the head
    (ax,ay,az),(bx,by,bz)=HANDS
    d=smin(d,limb(p,[(0,14,190,30),(-70,14,128,20),(ax+40,ay+30,az+24,15),(ax,ay+4,az+13,13)],10),12)  # far arm, reaching over the ridge
    d=smin(d,limb(p,[(44,-34,230,35),(46,-100,172,22),(bx+14,by+16,bz+36,14),(bx,by+4,bz+14,13)],10),14)  # near arm, bearing the weight
    for hx,hy,hz in HANDS:
        for u,v in((-36,-14),(-20,-30),(4,-34),(26,-24)): d=smin(d,limb(p,[(hx+u*.25,hy+v*.2,hz+15,9),(hx+u*.72,hy+v*.6,hz+20,7.),(hx+u*1.05,hy+v*1.0,hz-1,5.),(hx+u*1.2,hy+v*1.25,hz-28,1.6)],3),4)
    d=d+(f3(p*.035,4)-.5)*13+(f3(p*.11+5,4,True)-.6)*-7+(f3(p*.3,2)-.5)*2.5
    g=np.random.default_rng(12)
    for i in range(16):  # standing stones along the spine
        t=(i+.5)/16; x=-20+215*t+g.uniform(-9,9); q=x*.42; y=q+g.uniform(-34,20); z=np.interp(x,[-30,10,45,104,166,206],[262,286,294,256,194,124])+g.uniform(-10,2)-abs(y-q)*.35; h_=g.uniform(13,25)*(1.75 if i in(4,6,7) else 1); d=np.minimum(d,slab(p,(x,y,z+h_*.35),(h_*.30,h_*.28,h_),40+i,(g.uniform(-14,14),g.uniform(8,34),g.uniform(0,90))))
    for i in range(8): c_=(g.uniform(0,110),g.uniform(-60,-30),g.uniform(170,250)); d=smin(d,slab(p,c_,[g.uniform(12,20) for _ in range(3)],80+i,(g.uniform(-30,30),)*3),4)
    return d
def beast_mesh():
    import openvdb as vdb
    lo=np.array([-285,-190,20],float); hi=np.array([262,150,335],float); vx=2.2; n=np.ceil((hi-lo)/vx).astype(int); A=np.empty(n,"f4"); y,z=np.meshgrid(lo[1]+np.arange(n[1])*vx,lo[2]+np.arange(n[2])*vx,indexing="ij")
    for i in range(0,n[0],16): e=min(i+16,n[0]); p=np.empty((e-i,n[1],n[2],3),"f4"); p[...,0]=(lo[0]+np.arange(i,e)*vx)[:,None,None]; p[...,1]=y; p[...,2]=z; A[i:e]=beast_shape(p)
    w=3*vx; g=vdb.FloatGrid(w); g.gridClass=vdb.GridClass.LEVEL_SET; g.copyFromArray(np.clip(A,-w,w)); P,T,Q=g.convertToPolygons(0.,.12); T=np.concatenate([T[:,::-1],Q[:,[3,2,1]],Q[:,[3,1,0]]]) if len(T) else np.concatenate([Q[:,[3,2,1]],Q[:,[3,1,0]]]); return np.concatenate([[len(P)],(P*vx+lo).ravel(),T.ravel()]).astype("f8")
KEY+=inspect.getsource(beast_shape)+inspect.getsource(beast_mesh)+repr((HANDS,tuple(BEAST)))
def beast_object():
    a=cached(beast_mesh); n=int(a[0]); P=a[1:1+n*3].reshape(-1,3); T=a[1+n*3:].reshape(-1,3).astype(int); r=np.random.default_rng(4)
    n=N("beast"); t=n.t; p=out_of(t,"NewGeometry",0,True); g=t.nodes.new("ShaderNodeNewGeometry"); nz=E(t,g.outputs["Normal"],True).xyz()[2]; f=p.noise(.045,7,.7); w=(nz+(f-.5)*.8).step(.60,.76); hide=blend(p.noise(.12,6,.7).step(.3,.7),rgb(t,(.008,.009,.012)),rgb(t,(.045,.046,.052))); skin=air(n.done(blend(w*.8,hide,rgb(t,(.52,.60,.72))).k,.9,0,n.bump(p.noise(.14,7,.75).k,.9,4.),**{"Emission Color":(.36,.52,.80,1),"Emission Strength":(E(t,g.outputs["Normal"],True).dot(tuple(V((.80,-.10,.60)).normalized())).step(.45,1.)*(f*.05+w*.06)).k}))
    o=obj("beast",bpy.data.meshes.new("beast"),skin,at=BEAST); me=bpy.data.meshes.new("beast"); me.from_pydata(P.tolist(),[],T.tolist()); me.materials.append(skin); me.polygons.foreach_set("use_smooth",[True]*len(T)); me.update(); o.data=me; print("BEAST",len(T))
    from mathutils.bvhtree import BVHTree
    bv=BVHTree.FromPolygons(P.tolist(),T.tolist()); pts=[]
    for _ in range(420):  # pines on its back
        x,y=r.uniform(-25,190),r.uniform(-50,95); q,nn,_,_=bv.ray_cast(V((x,y,400)),V((0,0,-1)))
        if q and nn.z>.55 and f3(np.array([x*.03,y*.03,1.],"f4"))>.47: pts.append((x,y,q.z-1,r.uniform(13,24),False))
    q=trees("beast_pines",pts); q.parent=o; S_=[];F_=[]
    for _ in range(900):  # ice and roots hang from jaw, arms and chest
        x,y,z=r.uniform(-190,90),r.uniform(-130,40),r.uniform(60,130); h,nn,_,_=bv.ray_cast(V((x,y,z)),V((0,0,1)))
        if h is None or nn.z>-.35 or h.z<112: continue
        L=r.uniform(8,30)*(1.2 if x<-40 else .8); q=r.uniform(.8,2.); i=len(S_); S_+=[(x+q*math.cos(c),y+q*math.sin(c),h.z+3) for c in(0,2.1,4.2)]+[(x+r.normal()*1.5,y,h.z-L)]; F_+=[(i,i+1,i+3),(i+1,i+2,i+3),(i+2,i,i+3)]
    me=bpy.data.meshes.new("beast_roots"); me.from_pydata(S_,[],F_); q=obj("beast_roots",me,skin,smooth=False); q.parent=o
    E_=hot("ember_eye",(1,.20,.035),4)
    for k,c in enumerate([tuple(V((-126,-60,230))+V((-.45,-.89,0))*37+V((.89,-.45,0))*18*q) for q in(1,-1)]):
        h,_,_,_=bv.ray_cast(EYE-BEAST,(V(c)-(EYE-BEAST)).normalized()); print("EYE",k,h); q=obj("beast_eye_%d"%(k+1),turn([(0.02,-1.5),(2.2,-1.1),(3.4,0),(2.2,1.),(.02,1.3)],10),E_,at=(h or V(c))+(EYE-BEAST-V(c)).normalized()*1.); q.parent=o; HALOS.append((BEAST+q.location+(EYE-BEAST).normalized()*8,15,.16,(1,.16,.03)))
beast_object()
# ---------------------------------------------------------------- fire, its light, and the soft glow of damp winter air around it
def flame_mesh(seed,h):
    r=np.random.default_rng(seed); b=Build()
    for k in range(5): x,y,q,hh=r.normal()*h*.16*(k>0),r.normal()*h*.16*(k>0),h*r.uniform(.12,.2),h*(1 if k==0 else r.uniform(.4,.75)); b.drum(x,y,[(q*.6,0),(q,hh*.22),(q*.7,hh*.5),(q*.3,hh*.8),(.02,hh)],0,7)
    return b.mesh("flame",[FIRE])
FIRE=hot("fire",(1,.33,.06),16); FLAMES=[flame_mesh(i,1.) for i in range(4)]
def fire(i,x,y,h,power=1.,z=None): z=level(x,y) if z is None else z; place("flame_valley_%d"%i,FLAMES[i%4],(x,y,z),i*1.3,h); lamp("fire_%d"%i,(x,y-1,z+h*.8),5200*power*h*h/9,(1,.42,.12),h*.3); HALOS.append((V((x,y,z+h*.5)),h*5.5,.75*power**.5,(1,.36,.08)))
FIRES=[(MARKET[0],MARKET[1],3.4,1.2),(-46,462,3.6,1.),(-214,352,3.4,1.),(176,436,3.6,1.),(150,560,7.,1.),(-150,560,5.5,1.),(292,590,6.,1.)]
for i,q in enumerate(FIRES): fire(i+1,*q)
def torches():
    b=Build(); r=np.random.default_rng(9)
    def torch(x,y,z,p,h=.8): b.box(x-.07,x+.07,y-.07,y+.07,z-3,z,1); b.drum(x,y,[(.12*h,z),(.30*h,z+.3*h),(.2*h,z+.8*h),(.02,z+1.4*h)],0,6); p and lamp("torch",(x,y-.6,z+.6),p,(1,.46,.15),.25); HALOS.append((V((x,y,z+.6)),4.2,.45,(1,.40,.11)))
    for k,(x,y,z) in enumerate(WALK): torch(x,y,z+1.4,900 if k%2 else 0,1.2)
    for x,y,z,open_ in TOWERS: open_ and torch(x,y+2,z+.5,2600,2.4)
    X,Y,Z=GATE; [torch(X+d*5.6,Y-6.2,Z-7,2600,1.6) for d in(-1,1)]; torch(X,Y,Z-12,3500,1.4)
    for L,gap in [(MAIN,15)]+[(L,47) for L in LANES[1:]]:
        c=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(L[:,:2],axis=0).T))])
        for t in np.arange(r.uniform(3,gap),c[-1],gap): x,y=np.interp(t,c,L[:,0]),np.interp(t,c,L[:,1]); s=1 if r.random()<.5 else -1; torch(x+s*(4.4 if gap<30 else 2.4),y,level(x,y)+3.1,880 if gap<30 else 950)
    place("torches",b.mesh("torches",[FIRE,MT]),(0,0,0))
torches()
def cards(name,items,m):  # (centre, half width, half height, strength, colour): soft pictures that face the eye, no shadow, no light
    P=[];C=[];S_=[]; me=bpy.data.meshes.new(name)
    for c,w,h,s,k in items: f=(EYE-c).normalized(); r=V((0,0,1)).cross(f).normalized(); u=f.cross(r) if h==w else V((0,0,1)); P+=[c+r*i*w+u*j*h for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]; C+=[(*k,1)]; S_.append(s)
    me.from_pydata(P,[],[(i*4,i*4+1,i*4+2,i*4+3) for i in range(len(items))]); uv=me.uv_layers.new(); uv.data.foreach_set("uv",[0,0,1,0,1,1,0,1]*len(items)); a=me.attributes.new("tint","FLOAT_COLOR","FACE"); a.data.foreach_set("color",np.array(C,"f4").ravel()); a=me.attributes.new("power","FLOAT","FACE"); a.data.foreach_set("value",S_)
    o=obj(name,me,m,smooth=False); o.visible_shadow=o.visible_diffuse=o.visible_glossy=False; return o
def card_mat(name,smoke):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); uv=out_of(t,"UVMap",0,True); u,v,_=uv.xyz(); a=t.nodes.new("ShaderNodeAttribute"); a.attribute_name="tint"; tint=E(t,a.outputs["Vector"],True); a=t.nodes.new("ShaderNodeAttribute"); a.attribute_name="power"; pw=E(t,a.outputs["Fac"]); o=t.nodes.new("ShaderNodeOutputMaterial"); e=t.nodes.new("ShaderNodeEmission"); tr=t.nodes.new("ShaderNodeBsdfTransparent")
    if smoke:
        p=out_of(t,"NewGeometry",0,True); bend=(v*v)*.30+(p*(.0,.0,1.)).noise(.05,3)*.16*v; w=v*.30+.05; q=((u-bend-.18)/w); f=(p*(1.,1.,.55)).noise(.13,6,.65,1.2).step(.34,.68); k=((q*q)*-2.2).exp()*f*v.step(0.,.05)*(1-v.step(.25,1.))*pw; c=blend((v*-7.).exp(),rgb(t,(.050,.066,.100)),tint*.34); mix=t.nodes.new("ShaderNodeMixShader"); t.links.new(c.k,e.inputs[0]); t.links.new(k.clip().k,mix.inputs[0]); t.links.new(tr.outputs[0],mix.inputs[1]); t.links.new(e.outputs[0],mix.inputs[2])
    else: d=(uv-(.5,.5,0.)).len()*2; k=((1-d).clip().pow(2.6)*.35+(1-d*2.2).clip().pow(2.)*.5)*pw; mix=t.nodes.new("ShaderNodeAddShader"); t.links.new(tint.k,e.inputs[0]); t.links.new(k.k,e.inputs[1]); t.links.new(tr.outputs[0],mix.inputs[0]); t.links.new(e.outputs[0],mix.inputs[1])
    t.links.new(mix.outputs[0],o.inputs[0]); m.cycles.emission_sampling="NONE"; return m
sc.cycles.transparent_max_bounces=24
cards("smoke",[(V((x+h*3,y+3,level(x,y)+h*7)),h*6,h*7,.85,(1,.36,.10)) for x,y,h,_ in FIRES[3:]]+[(V((x+4,y,z+KINDS[int(k)%12][2]*q+18)),7,11,.30,(.05,.07,.10)) for x,y,z,a,k,q in HOUSES[::9]],card_mat("smoke",True))
def mist_mat():
    m=bpy.data.materials.new("mist"); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); u,v,_=out_of(t,"UVMap",0,True).xyz(); p=out_of(t,"NewGeometry",0,True); a=t.nodes.new("ShaderNodeAttribute"); a.attribute_name="tint"; b=t.nodes.new("ShaderNodeAttribute"); b.attribute_name="power"; f=(p*(1.,1.,2.4)).noise(.0042,7,.58,.7).step(.30,.72); k=f*(u*(1-u)*4).pow(1.2)*v.step(0.,.25)*(1-v.step(.35,1.))*E(t,b.outputs["Fac"]); e=t.nodes.new("ShaderNodeEmission"); t.links.new(a.outputs["Color"],e.inputs[0]); x=t.nodes.new("ShaderNodeMixShader"); t.links.new(k.clip().k,x.inputs[0]); t.links.new(t.nodes.new("ShaderNodeBsdfTransparent").outputs[0],x.inputs[1]); t.links.new(e.outputs[0],x.inputs[2]); t.links.new(x.outputs[0],t.nodes.new("ShaderNodeOutputMaterial").inputs[0]); m.cycles.emission_sampling="NONE"; return m
bank=lambda px,py,d,w,h,s,c:(V(S(px,py,d)),w/F*d,h/F*d,s,c)
cards("mist",[bank(850,292,1420,260,75,.85,(.105,.160,.250)),bank(600,352,1560,300,34,.55,(.034,.056,.100)),bank(330,360,1000,190,22,.45,(.022,.038,.070)),bank(960,362,960,200,24,.55,(.050,.078,.130))],mist_mat())
cards("glow",[(c,r,r,s,k) for c,r,s,k in HALOS],card_mat("glow",False))

def people():  # guards, carts and stalls on the street and the market: they give the scale
    b=Build(); r=b.r=np.random.default_rng(77)
    def man(x,y,spear=False): z=level(x,y); q=r.uniform(.9,1.1); b.drum(x,y,[(.42*q,z),(.34*q,z+.9*q),(.26*q,z+1.45*q),(.13,z+1.52*q)],0,6); b.drum(x,y,[(.13,z+1.48*q),(.17,z+1.65*q),(.06,z+1.85*q)],1,5); spear and b.box(x+.45,x+.51,y-.03,y+.03,z,z+2.7,1)
    for _ in range(34): t=r.uniform(0,len(MAIN)-1.01); q=MAIN[int(t)]; man(q[0]+r.normal()*2.2,q[1]+r.uniform(-6,6),r.random()<.4)
    for _ in range(16): a=r.uniform(0,6.28); d=r.uniform(3.2,10); man(MARKET[0]+d*math.cos(a),MARKET[1]+d*math.sin(a))
    for k in range(9):
        a=k*.7+.2; x,y=MARKET[0]+12.5*math.cos(a),MARKET[1]+12.5*math.sin(a); z=level(x,y)
        if abs(x-26)<6.5: continue
        b.box(x-1.6,x+1.6,y-.9,y+.9,z,z+1.,2); [b.box(x+i*1.6-.07,x+i*1.6+.07,y+j*1.2-.07,y+j*1.2+.07,z,z+2.5,1) for i in(-1,1) for j in(-1,1)]; b.roof(x-1.5,x+1.5,y-1.3,y+1.3,z+2.4,.9,ov=.35,og=.2,ny=2,thick=.22)
    for k in range(5): q=MAIN[8+k*11]; x,y=q[0]+(3.4 if k%2 else -3.4),q[1]; z=level(x,y); b.box(x-.8,x+.8,y-1.6,y+1.6,z+.6,z+1.3,1,4); [b.box(x+i*.95-.08,x+i*.95+.08,y+j*1.-.5,y+j*1.+.5,z,z+1.,1) for i in(-1,1) for j in(-1,1)]
    place("people",b.mesh("people",[MW,MT,MP,MR,MS]),(0,0,0))
people()
