# Shared by every part of the bridge: units are metres, +Y is the bow, +Z is up. Materials, shape helpers, the pilot's eye, the arches.
import bpy, bmesh, math, sys, numpy as np
from mathutils import Vector as V, Matrix, Euler
import os; HERE=os.path.dirname(os.path.abspath(__file__))+"/"; W=HERE+"tex/"; bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; col=sc.collection; rad=math.radians
# ---------------------------------------------------------------- materials
def mat(name,color,metal,rough,bump=0.0,scale=60,coat=0,aniso=0,var=0.12):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; p=n["Principled BSDF"]; p.inputs["Base Color"].default_value=(*color,1); p.inputs["Metallic"].default_value=metal; p.inputs["Coat Weight"].default_value=coat; p.inputs["Coat Roughness"].default_value=0.12; p.inputs["Anisotropic"].default_value=aniso
    t=n.new("ShaderNodeTexCoord"); a=n.new("ShaderNodeTexNoise"); a.inputs["Scale"].default_value=3.2; a.inputs["Detail"].default_value=9; a.inputs["Roughness"].default_value=.65; l.new(t.outputs["Object"],a.inputs["Vector"]); r=n.new("ShaderNodeMapRange"); r.inputs["From Min"].default_value=.3; r.inputs["From Max"].default_value=.7; r.inputs["To Min"].default_value=max(.03,rough-var); r.inputs["To Max"].default_value=min(1,rough+var); l.new(a.outputs["Fac"],r.inputs["Value"]); l.new(r.outputs["Result"],p.inputs["Roughness"])
    if bump: b=n.new("ShaderNodeTexNoise"); b.inputs["Scale"].default_value=scale; b.inputs["Detail"].default_value=4; l.new(t.outputs["Object"],b.inputs["Vector"]); q=n.new("ShaderNodeBump"); q.inputs["Strength"].default_value=bump; q.inputs["Distance"].default_value=.002; l.new(b.outputs["Fac"],q.inputs["Height"]); l.new(q.outputs["Normal"],p.inputs["Normal"])
    return m
def emit(name,color,power,image=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; n.clear(); o=n.new("ShaderNodeOutputMaterial"); e=n.new("ShaderNodeEmission"); e.inputs["Color"].default_value=(*color,1); e.inputs["Strength"].default_value=power
    if image: i=n.new("ShaderNodeTexImage"); i.image=bpy.data.images.load(image) if isinstance(image,str) else image; i.extension="EXTEND"; l.new(i.outputs["Color"],e.inputs["Color"])
    l.new(e.outputs[0],o.inputs[0]); return m
def screen(name,image,power):
    m=emit(name,(1,1,1),power,image); tint=True; n=m.node_tree.nodes; l=m.node_tree.links; o=[x for x in n if x.type=="OUTPUT_MATERIAL"][0]; e=[x for x in n if x.type=="EMISSION"][0]; g=n.new("ShaderNodeBsdfGlossy"); g.inputs["Roughness"].default_value=.06; g.inputs["Color"].default_value=(.75,.85,1,1); f=n.new("ShaderNodeFresnel"); f.inputs["IOR"].default_value=1.38; d=n.new("ShaderNodeBsdfDiffuse"); d.inputs["Color"].default_value=(.002,.002,.0025,1); x=n.new("ShaderNodeMixShader"); l.new(f.outputs[0],x.inputs[0]); l.new(d.outputs[0],x.inputs[1]); l.new(g.outputs[0],x.inputs[2]); a=n.new("ShaderNodeAddShader"); l.new(x.outputs[0],a.inputs[0]); l.new(e.outputs[0],a.inputs[1]); l.new(a.outputs[0],o.inputs[0])
    mx=n.new("ShaderNodeMix"); mx.data_type="RGBA"; mx.blend_type="MULTIPLY"; mx.inputs[0].default_value=1; mx.inputs[7].default_value=(.42,.86,1.15,1); src=e.inputs["Color"].links[0].from_socket; l.new(src,mx.inputs[6]); ad=n.new("ShaderNodeMix"); ad.data_type="RGBA"; ad.blend_type="ADD"; ad.inputs[0].default_value=1; ad.inputs[7].default_value=(.0015,.010,.020,1); l.new(mx.outputs[2],ad.inputs[6]); l.new(ad.outputs[2],e.inputs["Color"]); return m
TI=mat("steel",(.20,.25,.29),1,.36,.15,220,aniso=.3); DK=mat("dark",(.020,.030,.040),.55,.40,.25,320,coat=.3); CE=mat("panel",(.040,.060,.075),.45,.42,.18,420,coat=.25); RB=mat("rubber",(.008,.010,.012),0,.7,.5,500); BK=mat("black",(.003,.004,.006),0,.22,coat=1,var=.05); DE=mat("deck",(.02,.03,.036),.6,.45,.4,140); TOP=mat("desktop",(.030,.045,.058),.35,.30,.08,600,coat=.5)
LINE=emit("line",(1,.42,.10),2.2); COOL=emit("cool",(.10,.62,1),3); AMB=emit("amber",(1,.40,.09),9)
# ---------------------------------------------------------------- shapes
def obj(name,me,m,bevel=0,seg=3,smooth=True):
    o=bpy.data.objects.new(name,me); col.objects.link(o); me.materials.append(m)
    if bevel: b=o.modifiers.new("b","BEVEL"); b.width=bevel; b.segments=seg; b.limit_method="ANGLE"; b.angle_limit=rad(28); b.harden_normals=True
    if smooth:
        for p in me.polygons: p.use_smooth=True
        me.set_sharp_from_angle(angle=rad(32))
    return o
def loft(rings,closed_ring=True,cap=True):
    bm=bmesh.new(); vs=[[bm.verts.new(p) for p in r] for r in rings]; n=len(rings[0]); k=n if closed_ring else n-1
    for a,b in zip(vs,vs[1:]):
        for i in range(k): bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
    if cap and closed_ring: bm.faces.new(vs[0][::-1]); bm.faces.new(vs[-1])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new("m"); bm.to_mesh(me); bm.free(); return me
def box(sx,sy,sz): x,y,z=sx/2,sy/2,sz/2; return loft([[V((-x,-y,-z)),V((x,-y,-z)),V((x,y,-z)),V((-x,y,-z))],[V((-x,-y,z)),V((x,-y,z)),V((x,y,z)),V((-x,y,z))]])
def rrect(w,h,r,n=6): out=[]; [out.append((sx*(w/2-r)+r*math.cos(a),sy*(h/2-r)+r*math.sin(a))) for sx,sy,q in ((1,1,0),(-1,1,1),(-1,-1,2),(1,-1,3)) for a in [math.pi/2*(q+i/n) for i in range(n+1)]]; return out
def slab(w,h,d,r): R=rrect(w,h,r); return loft([[V((x,y,0)) for x,y in R],[V((x,y,d)) for x,y in R]])
# ---- shared shape of the room
EYE=V((0,0,1.25)); SILL=.36
def arch(y,hw,top,q):  # q 0..1 from the left foot over the crown to the right foot. A gothic line: upright, then leaning in to a soft point
    s=abs(2*q-1); side=-1 if q<.5 else 1; t=1-s; ang=t*math.pi/2; x=hw*(math.cos(ang)**.62)*(1+.05*math.sin(ang*2)); z=SILL+(top-SILL)*(math.sin(ang)**.80); return V((side*x,y,z))
ARCH=[(1.30,1.66,2.30),(2.05,2.24,2.62),(3.05,2.88,2.92),(4.45,3.48,2.84)]
