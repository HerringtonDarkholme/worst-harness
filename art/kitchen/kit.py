# Shared by all parts of the kitchen. The eye is the origin, +Y goes into the kitchen, +Z is up; units are metres (of a toy-sized kitchen).
# The browser has the same map in src/themes/kitchen/places.js: at(u,v,depth) here is world(u,v,depth) there.
import bpy, bmesh, math, os, sys, random
from mathutils import Vector as V, Matrix, Euler, noise
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; col=sc.collection; rad=math.radians
WIDE,TALL,HOR=.5*16/9,.5,.36
def at(u,v,d): return V(((u-.5)*WIDE*d,d,(HOR-v)*TALL*d))
def lin(h): h=h.lstrip("#"); return tuple(((c/12.92) if c<=.04045 else ((c+.055)/1.055)**2.4) for c in (int(h[i:i+2],16)/255 for i in(0,2,4)))
class N:  # small helper to wire nodes
    def __init__(s,name,uv=False): s.m=bpy.data.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.p=s.t.nodes["Principled BSDF"]; s.co=s.add("TexCoord").outputs["UV" if uv else "Object"]
    def add(s,kind,**kw):
        n=s.t.nodes.new("ShaderNode"+kind)
        for k,v in kw.items(): setattr(n,k,v)
        return n
    def link(s,a,b): s.t.links.new(a,b); return b
    def map(s,scale=(1,1,1),rot=(0,0,0),src=None,loc=(0,0,0)): n=s.add("Mapping"); n.inputs["Scale"].default_value=scale; n.inputs["Rotation"].default_value=rot; n.inputs["Location"].default_value=loc; s.link(src or s.co,n.inputs["Vector"]); return n.outputs[0]
    def noise(s,scale,detail=6,rough=.6,co=None,warp=0): n=s.add("TexNoise"); n.inputs["Scale"].default_value=scale; n.inputs["Detail"].default_value=detail; n.inputs["Roughness"].default_value=rough; n.inputs["Distortion"].default_value=warp; s.link(co or s.co,n.inputs["Vector"]); return n.outputs["Fac"]
    def ramp(s,src,*stops):
        n=s.add("ValToRGB"); e=n.color_ramp.elements
        while len(e)<len(stops): e.new(.5)
        for q,(p,c) in zip(e,stops): q.position=p; q.color=(c,c,c,1) if isinstance(c,(int,float)) else (*c,1)
        s.link(src,n.inputs[0]); return n.outputs[0]
    def mix(s,f,a,b,mode="MIX"):
        n=s.add("Mix",data_type="RGBA",blend_type=mode)
        for sock,v in ((n.inputs[0],f),(n.inputs[6],a),(n.inputs[7],b)):
            if hasattr(v,"node"): s.link(v,sock)
            elif sock==n.inputs[0]: sock.default_value=v
            else: sock.default_value=(*((v,)*3 if isinstance(v,(int,float)) else v),1)
        return n.outputs[2]
    def math(s,op,a,b=0):
        n=s.add("Math",operation=op)
        for i,v in enumerate((a,b)):
            if hasattr(v,"node"): s.link(v,n.inputs[i])
            else: n.inputs[i].default_value=v
        return n.outputs[0]
    def sep(s,src=None): n=s.add("SeparateXYZ"); s.link(src or s.co,n.inputs[0]); return n.outputs
    def edges(s,r=.004,lo=.02,hi=.22):  # 1 on sharp edges: worn, rubbed, bright
        b=s.add("Bevel",samples=4); b.inputs["Radius"].default_value=r; g=s.add("NewGeometry"); d=s.add("VectorMath",operation="DOT_PRODUCT"); s.link(b.outputs[0],d.inputs[0]); s.link(g.outputs["Normal"],d.inputs[1]); i=s.add("Math",operation="SUBTRACT"); i.inputs[0].default_value=1; s.link(d.outputs["Value"],i.inputs[1]); return s.ramp(i.outputs[0],(lo,0),(hi,1))
    def cavity(s,dist=.05): a=s.add("AmbientOcclusion",samples=4); a.inputs["Distance"].default_value=dist; return s.ramp(a.outputs["AO"],(.35,0),(.9,1))
    def rnd(s): return s.add("NewGeometry").outputs["Random Per Island"]
    def bump(s,src,strength,dist=.002,under=None):
        b=s.add("Bump"); b.inputs["Strength"].default_value=strength; b.inputs["Distance"].default_value=dist; s.link(src,b.inputs["Height"])
        if under: s.link(under,b.inputs["Normal"])
        return b.outputs[0]
    def done(s,color,rough,metal=0,normal=None,**kw):
        for k,v in {"Base Color":color,"Roughness":rough,"Metallic":metal,"Normal":normal,**kw}.items():
            if v is None: continue
            i=s.p.inputs[k]
            if hasattr(v,"node"): s.link(v,i)
            else: i.default_value=(*v,1) if isinstance(v,tuple) and len(v)==3 and i.type=="RGBA" else v
        return s.m
# ---------------------------------------------------------------- materials
def wood(name,dark="#5b3016",light="#a8652f",axis="X",wear=.5,rough=.42,scale=1):
    n=N(name); d,l=lin(dark),lin(light); st={"X":(1.1,13,13),"Y":(13,1.1,13),"Z":(13,13,1.1)}[axis]; isl=n.rnd(); off=n.add("VectorMath",operation="ADD"); n.link(n.co,off.inputs[0]); c3=n.add("CombineXYZ"); [n.link(n.math("MULTIPLY",isl,q),c3.inputs[i]) for i,q in enumerate((7.3,3.1,5.7))]; n.link(c3.outputs[0],off.inputs[1])
    co=n.map(tuple(x*scale for x in st),src=off.outputs[0]); g=n.noise(3.0,7,.62,co,1.3); f=n.noise(22,4,.6,co); c=n.mix(n.ramp(g,(.30,0),(.70,1)),d,l); c=n.mix(n.ramp(f,(.36,.45),(.6,0)),c,tuple(x*.45 for x in d)); c=n.mix(n.math("MULTIPLY",isl,.34),c,tuple(x*.55 for x in d)); k=n.cavity(.02); c=n.mix(k,tuple(x*.25 for x in d),c); e=n.edges(.004); c=n.mix(n.math("MULTIPLY",e,wear),c,tuple(min(1,x*1.7+.03) for x in l)); a=n.noise(4,5,.6)
    return n.done(c,n.ramp(a,(.3,rough-.08),(.7,rough+.12)),0,n.bump(f,.16,.0006,n.bump(g,.25,.0014)),**{"Coat Weight":.35,"Coat Roughness":.28})
def metal(name,color,rough=.3,dirt=.35,scale=1,brushed=None):
    n=N(name); c0=lin(color); a=n.noise(6*scale,6,.65); s=n.noise(60*scale,3,.6); c=n.mix(n.ramp(a,(.3,.45),(.66,0)),c0,tuple(x*(1-dirt) for x in c0)); k=n.cavity(.012); c=n.mix(k,tuple(x*.2 for x in c0),c); e=n.edges(.002); c=n.mix(e,c,tuple(min(1,x*1.35) for x in c0)); nb=n.bump(s,.05,.0004)
    if brushed: b=n.noise(9,3,.7,n.map(brushed)); nb=n.bump(b,.10,.0004); r=n.ramp(b,(.3,rough-.04),(.7,rough+.12))
    else: r=n.ramp(a,(.3,rough+.12),(.7,rough))
    return n.done(c,r,1,nb)
def enamel(name,color,rough=.16,chips=None,speck=0):  # glass on iron: deep and shiny, dark where it has chipped
    n=N(name); c0=lin(color); a=n.noise(3,4,.55); c=n.mix(n.ramp(a,(.3,.18),(.7,0)),c0,tuple(x*.62 for x in c0)); c=n.mix(n.cavity(.012),tuple(x*.35 for x in c0),c); r=rough
    if speck: v=n.noise(230,2,.5); c=n.mix(n.ramp(v,(.70,0),(.73,speck)),c,(.03,.035,.05))
    if chips: e=n.edges(.003,.05,.3); q=n.ramp(n.noise(38,5,.7),(.56,0),(.60,1)); f=n.math("MULTIPLY",e,q); c=n.mix(f,c,lin(chips)); r=n.mix(f,rough,.75)
    return n.done(c,r,0,n.bump(a,.10,.003),**{"Coat Weight":.8,"Coat Roughness":.06})
def plain(name,color,rough=.6,glow=0,**kw): n=N(name); return n.done(lin(color),rough,0,None,**({"Emission Color":lin(color),"Emission Strength":glow} if glow else {}),**kw)
def emit(name,color,power): n=N(name); return n.done((0,0,0),1,0,None,**{"Emission Color":lin(color),"Emission Strength":power})
def glass(name,color="#ffffff",rough=.03): n=N(name); return n.done(lin(color),rough,0,None,**{"Transmission Weight":1,"IOR":1.45})
# ---------------------------------------------------------------- shapes
def obj(name,me,m,bevel=0,seg=3,smooth=True,at=None,turn=None,sub=0,parent=None):
    o=bpy.data.objects.new(name,me); col.objects.link(o)
    for x in (m if isinstance(m,(list,tuple)) else [m]): me.materials.append(x)
    if at is not None: o.location=at
    if turn is not None: o.rotation_euler=turn
    if bevel: b=o.modifiers.new("b","BEVEL"); b.width=bevel; b.segments=seg; b.limit_method="ANGLE"; b.angle_limit=rad(28)
    if sub: q=o.modifiers.new("s","SUBSURF"); q.levels=q.render_levels=sub
    if smooth:
        for p in me.polygons: p.use_smooth=True
        me.set_sharp_from_angle(angle=rad(38))
    if parent: o.parent=parent
    return o
def loft(rings,closed_ring=True,cap=True):
    bm=bmesh.new(); vs=[[bm.verts.new(p) for p in r] for r in rings]; n=len(rings[0]); k=n if closed_ring else n-1
    for a,b in zip(vs,vs[1:]):
        for i in range(k): bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
    if cap and closed_ring: bm.faces.new(vs[0][::-1]); bm.faces.new(vs[-1])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new("m"); bm.to_mesh(me); bm.free(); return me
def box(sx,sy,sz): x,y,z=sx/2,sy/2,sz/2; return loft([[V((-x,-y,h)),V((x,-y,h)),V((x,y,h)),V((-x,y,h))] for h in (-z,z)])
def turn(profile,n=64): return loft([[V((max(r,1e-5)*math.cos(2*math.pi*i/n),max(r,1e-5)*math.sin(2*math.pi*i/n),z)) for i in range(n)] for r,z in profile])
def curve(pts,k=6):  # smooth profile through points
    P=[V((*p,0)) if len(p)==2 else V(p) for p in pts]; out=[]
    for i in range(len(P)-1):
        a,b,c,d=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)]
        for j in range(k): t=j/k; out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    out.append(P[-1]); return out
def lathe(pts,k=6,n=64): return turn([(p.x,p.y) for p in curve(pts,k)],n)
def tube(path,r,n=12,cap=True):
    P=[V(p) for p in path]; R=[]; a=None
    for i,p in enumerate(P):
        d=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized()
        if a is None: a=d.cross(V((0,0,1)) if abs(d.z)<.9 else V((1,0,0))).normalized()
        a=(a-d*a.dot(d)).normalized(); b=d.cross(a); q=r(i/(len(P)-1)) if callable(r) else r; R.append([p+(a*math.cos(2*math.pi*k/n)+b*math.sin(2*math.pi*k/n))*q for k in range(n)])
    return loft(R,cap=cap)
def area(name,p,size,power,color,to,shape="DISK",sy=None):
    l=bpy.data.lights.new(name,"AREA"); l.energy=power; l.color=lin(color); l.shape=shape if not sy else "RECTANGLE"; l.size=size
    if sy: l.size_y=sy
    o=bpy.data.objects.new(name,l); o.location=p; o.rotation_euler=(V(to)-V(p)).to_track_quat("-Z","Y").to_euler(); col.objects.link(o); return o
def point(name,p,power,color,size=.02): l=bpy.data.lights.new(name,"POINT"); l.energy=power; l.color=lin(color); l.shadow_soft_size=size; o=bpy.data.objects.new(name,l); o.location=p; col.objects.link(o); return o
def mark(layer,before):  # everything made since `before` belongs to this layer
    for o in sc.objects:
        if o not in before and "layer" not in o: o["layer"]=layer
def have(): return set(sc.objects)
