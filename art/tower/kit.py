# Shared by every part of the Tower: units are metres, +Y is out of the window, +Z is up. Materials, shape helpers, the mage's eye, the window.
import bpy, bmesh, math, os, random
from mathutils import Vector as V, Matrix, Euler, noise
HERE=os.path.dirname(os.path.abspath(__file__))+"/"; bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; col=sc.collection; rad=math.radians
# ---- the room. The eye, the desk top, the window. Text stands in the window, inside TEXT (x0,x1,z0,z1 on the plane y=WIN_Y): keep it calm.
EYE=V((0,0,1.22)); DESK_Z=.86; DESK_Y=(.45,1.45); WIN_Y=3.0; WIN_HW=2.35; SILL=.50; SPRING=1.35; CROWN=2.74; TEXT=(-1.62,1.62,.85,2.30)
def arch(q,hw=WIN_HW,sill=SILL,spring=SPRING,crown=CROWN,y=WIN_Y):  # q 0..1 from the left foot over the crown to the right foot: upright jambs, then a pointed arch
    s=-1 if q<.5 else 1; t=1-abs(2*q-1); k=.28
    if t<k: return V((s*hw,y,sill+(spring-sill)*t/k))
    a=(t-k)/(1-k); h=crown-spring; R=(hw*hw+h*h)/(2*hw); 
    if h>=hw: A=a*math.atan2(h,hw-R) if R<hw else a*math.asin(min(1,h/R)); return V((s*(hw-R+R*math.cos(A)),y,spring+R*math.sin(A)))
    u=math.cos(a*math.pi/2)**.9; return V((s*hw*u,y,spring+h*(1-u**1.32)**.66))  # broad, with a soft point
# ---------------------------------------------------------------- materials (Cycles only: the light is painted from the eye later, so any node is allowed)
class N:  # small helper to wire nodes: n=N("name"); n.noise(..), n.ramp(..)
    def __init__(s,name): s.m=bpy.data.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.p=s.t.nodes["Principled BSDF"]; s.co=s.add("TexCoord").outputs["Object"]
    def add(s,kind,**kw):
        n=s.t.nodes.new("ShaderNode"+kind)
        for k,v in kw.items(): setattr(n,k,v)
        return n
    def link(s,a,b): s.t.links.new(a,b); return b
    def map(s,scale=(1,1,1),rot=(0,0,0),src=None): n=s.add("Mapping"); n.inputs["Scale"].default_value=scale; n.inputs["Rotation"].default_value=rot; s.link(src or s.co,n.inputs["Vector"]); return n.outputs[0]
    def noise(s,scale,detail=6,rough=.6,co=None,warp=0): n=s.add("TexNoise"); n.inputs["Scale"].default_value=scale; n.inputs["Detail"].default_value=detail; n.inputs["Roughness"].default_value=rough; n.inputs["Distortion"].default_value=warp; s.link(co or s.co,n.inputs["Vector"]); return n.outputs["Fac"]
    def ramp(s,src,*stops):  # stops: (position, value or colour)
        n=s.add("ValToRGB"); e=n.color_ramp.elements
        while len(e)<len(stops): e.new(.5)
        for q,(at,c) in zip(e,stops): q.position=at; q.color=(c,c,c,1) if isinstance(c,(int,float)) else (*c,1)
        s.link(src,n.inputs[0]); return n.outputs[0]
    def mix(s,f,a,b,mode="MIX"):
        n=s.add("Mix",data_type="RGBA",blend_type=mode)
        for sock,v in ((n.inputs[0],f),(n.inputs[6],a),(n.inputs[7],b)):
            if hasattr(v,"node"): s.link(v,sock)
            elif sock==n.inputs[0]: sock.default_value=v
            else: sock.default_value=(*((v,)*3 if isinstance(v,(int,float)) else v),1)
        return n.outputs[2]
    def edges(s,r=.004,lo=.02,hi=.22):  # 1 on sharp edges: worn, rubbed, bright
        b=s.add("Bevel",samples=4); b.inputs["Radius"].default_value=r; g=s.add("NewGeometry"); d=s.add("VectorMath",operation="DOT_PRODUCT"); s.link(b.outputs[0],d.inputs[0]); s.link(g.outputs["Normal"],d.inputs[1]); i=s.add("Math",operation="SUBTRACT"); i.inputs[0].default_value=1; s.link(d.outputs["Value"],i.inputs[1]); return s.ramp(i.outputs[0],(lo,0),(hi,1))
    def cavity(s,dist=.05): a=s.add("AmbientOcclusion",samples=4); a.inputs["Distance"].default_value=dist; return s.ramp(a.outputs["AO"],(.35,0),(.9,1))  # 0 in corners: dirt, soot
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
def wood(name,dark=(.018,.009,.005),light=(.115,.055,.024),axis="X",wear=.5):  # long grain along `axis`
    n=N(name); st={"X":(1.2,14,14),"Y":(14,1.2,14),"Z":(14,14,1.2)}[axis]; co=n.map(st); g=n.noise(3.2,9,.68,co,1.1); f=n.noise(26,4,.6,co); c=n.mix(n.ramp(g,(.32,0),(.68,1)),dark,light); c=n.mix(n.ramp(f,(.38,.55),(.6,0)),c,tuple(x*.35 for x in dark)); c=n.mix(n.cavity(.04),n.mix(.65,c,(.004,.003,.002)),c); e=n.edges(.005); w=n.mix(n.noise(9),0,e,"MIX"); c=n.mix(w if wear else 0,c,tuple(min(1,x*2.4*wear+x) for x in light)); return n.done(c,n.ramp(g,(.3,.62),(.7,.38)),0,n.bump(f,.35,.0012,n.bump(g,.5,.003)))
def stone(name,dark=(.030,.030,.034),light=(.150,.142,.132),scale=1,bump=1):
    n=N(name); a=n.noise(2.2*scale,10,.66); b=n.noise(17*scale,8,.7); pit=n.noise(75*scale,4,.6); c=n.mix(n.ramp(a,(.3,0),(.7,1)),dark,light); c=n.mix(n.ramp(b,(.35,.6),(.6,0)),c,dark); c=n.mix(n.cavity(.12),n.mix(.7,c,(.006,.006,.007)),c); c=n.mix(n.mix(n.noise(6),0,n.edges(.012)),c,tuple(x*1.7 for x in light)); return n.done(c,n.ramp(b,(.3,.95),(.7,.72)),0,n.bump(pit,.35*bump,.003,n.bump(b,.7*bump,.012,n.bump(a,.6*bump,.03))))
def metal(name,color,rough=.38,dirt=(.012,.009,.006),hammer=.0,bright=1.9):  # iron, brass, silver: tarnished in the hollows, rubbed bright on the edges
    n=N(name); a=n.noise(7,9,.68); f=n.noise(120,3,.6); c=n.mix(n.ramp(a,(.35,.75),(.66,0)),color,tuple(x*.3 for x in color)); k=n.cavity(.018); c=n.mix(k,dirt,c); e=n.edges(.0025); c=n.mix(e,c,tuple(min(1,x*bright) for x in color)); r=n.mix(e,n.ramp(a,(.3,min(1,rough+.25)),(.7,rough)),rough*.6); nb=n.bump(f,.12,.0006)
    if hammer: v=n.add("TexVoronoi",feature="SMOOTH_F1"); v.inputs["Scale"].default_value=hammer; n.link(n.co,v.inputs["Vector"]); nb=n.bump(v.outputs["Distance"],.45,.003,nb)
    return n.done(c,r,n.ramp(k,(0,.35),(.5,1)),nb)
def paper(name,color=(.62,.47,.29),glow=0): n=N(name); a=n.noise(5,9,.7); f=n.noise(160,4,.7); c=n.mix(n.ramp(a,(.34,.7),(.62,0)),color,tuple(x*.45 for x in color)); c=n.mix(n.cavity(.03),tuple(x*.25 for x in color),c); return n.done(c,.82,0,n.bump(f,.25,.0006,n.bump(a,.3,.002)),**{"Subsurface Weight":.12,"Subsurface Radius":(.01,.006,.003)})
def leather(name,color=(.07,.022,.012)): n=N(name); v=n.add("TexVoronoi"); v.inputs["Scale"].default_value=260; n.link(n.co,v.inputs["Vector"]); a=n.noise(6,8,.7); c=n.mix(n.ramp(a,(.35,.7),(.65,0)),color,tuple(x*.3 for x in color)); c=n.mix(n.edges(.004),c,tuple(min(1,x*3+.02) for x in color)); return n.done(c,n.ramp(a,(.3,.62),(.7,.40)),0,n.bump(v.outputs["Distance"],.4,.001,n.bump(a,.4,.003)))
def wax(name,color=(.78,.62,.40),glow=0): n=N(name); a=n.noise(9,5,.6); return n.done(n.mix(n.ramp(a,(.35,.4),(.65,0)),color,tuple(x*.6 for x in color)),.42,0,n.bump(a,.4,.004),**{"Subsurface Weight":.7,"Subsurface Radius":(.035,.014,.005),"Subsurface Scale":.6,"Emission Color":(1,.42,.10),"Emission Strength":glow})
def cloth(name,color=(.10,.012,.012)): n=N(name); w=n.add("TexWave"); w.inputs["Scale"].default_value=190; n.link(n.co,w.inputs["Vector"]); a=n.noise(5,7,.7); return n.done(n.mix(n.ramp(a,(.3,.6),(.7,0)),color,tuple(x*.35 for x in color)),.92,0,n.bump(w.outputs["Fac"],.3,.0008,n.bump(a,.4,.006)),**{"Sheen Weight":.35,"Sheen Roughness":.5})
def snow(name="snow",color=(.72,.78,.88)): n=N(name); a=n.noise(14,8,.7); return n.done(color,.75,0,n.bump(a,.5,.02),**{"Subsurface Weight":.25,"Subsurface Radius":(.02,.03,.05)})
def glass(name,color=(.10,.35,.9),glow=1.5): n=N(name); return n.done(color,.06,0,None,**{"Coat Weight":1,"Emission Color":color,"Emission Strength":glow})
def emit(name,color,power): n=N(name); return n.done((0,0,0),1,0,None,**{"Emission Color":color,"Emission Strength":power})
OAK=wood("oak"); OAKY=wood("oak_y",axis="Y"); OAKZ=wood("oak_z",axis="Z"); STONE=stone("stone"); IRON=metal("iron",(.060,.062,.068),.46,hammer=34); BRASS=metal("brass",(.52,.33,.12),.30); SILVER=metal("silver",(.55,.56,.58),.26); GOLD=metal("gold",(.80,.50,.16),.22)
PAPER=paper("vellum"); LEATHER=leather("leather"); WAX=wax("wax"); SNOW=snow(); FLAME=emit("flame",(1,.50,.13),60)
# ---------------------------------------------------------------- shapes
def obj(name,me,m,bevel=0,seg=3,smooth=True,at=None,turn=None):
    o=bpy.data.objects.new(name,me); col.objects.link(o); me.materials.append(m)
    if at is not None: o.location=at
    if turn is not None: o.rotation_euler=turn
    if bevel: b=o.modifiers.new("b","BEVEL"); b.width=bevel; b.segments=seg; b.limit_method="ANGLE"; b.angle_limit=rad(28)
    if smooth:
        for p in me.polygons: p.use_smooth=True
        me.set_sharp_from_angle(angle=rad(36))
    return o
def loft(rings,closed_ring=True,cap=True):
    bm=bmesh.new(); vs=[[bm.verts.new(p) for p in r] for r in rings]; n=len(rings[0]); k=n if closed_ring else n-1
    for a,b in zip(vs,vs[1:]):
        for i in range(k): bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
    if cap and closed_ring: bm.faces.new(vs[0][::-1]); bm.faces.new(vs[-1])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new("m"); bm.to_mesh(me); bm.free(); return me
def box(sx,sy,sz): x,y,z=sx/2,sy/2,sz/2; return loft([[V((-x,-y,h)),V((x,-y,h)),V((x,y,h)),V((-x,y,h))] for h in (-z,z)])
def turn(profile,n=40): return loft([[V((r*math.cos(2*math.pi*i/n),r*math.sin(2*math.pi*i/n),z)) for i in range(n)] for r,z in profile])  # lathe: [(radius,height),..]
def tube(path,r,n=10,cap=True):  # r: number or function of 0..1
    P=[V(p) for p in path]; R=[]; up=V((0,0,1))
    for i,p in enumerate(P):
        d=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized(); a=d.cross(up if abs(d.dot(up))<.95 else V((1,0,0))).normalized(); b=d.cross(a); q=r(i/(len(P)-1)) if callable(r) else r; R.append([p+(a*math.cos(2*math.pi*k/n)+b*math.sin(2*math.pi*k/n))*q for k in range(n)])
    return loft(R,cap=cap)
def rough(o,amount,scale,cuts=0,seed=0):  # knock a shape out of true: hand-cut stone, old wood
    if cuts: m=o.modifiers.new("s","SUBSURF"); m.subdivision_type="SIMPLE"; m.levels=m.render_levels=cuts
    t=bpy.data.textures.new("r%d"%seed,"CLOUDS"); t.noise_scale=scale; t.noise_depth=3; d=o.modifiers.new("d","DISPLACE"); d.texture=t; d.strength=amount; d.texture_coords="GLOBAL"; return o
def lamp(name,at,power,color=(1,.50,.18),size=.02): l=bpy.data.lights.new(name,"POINT"); l.energy=power; l.color=color; l.shadow_soft_size=size; o=bpy.data.objects.new(name,l); o.location=at; col.objects.link(o); return o
