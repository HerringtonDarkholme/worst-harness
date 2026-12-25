# Shared by all parts of Tiny Town. 1 unit = 1 dm of the real table; +X right, +Y away from you, +Z up; the board stands at y = 0.
# A shift lens: the film is parallel to the board (it leans back by LEAN) and to the front panel of the table, so both are exact rectangles in the picture.
# Everything that carries words is placed in picture points (px, py of 3456 x 2234); the browser can use the same numbers.
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from base import *
from base import bpy,bmesh,math,random,V,Matrix,Euler,noise
import numpy as np
import places as PL
PW,PH,FAR,PPD,FPX,CX,CY=3456,2234,float(PL.FAR),float(PL.PPD),float(PL.FPX),PL.PW/2,float(PL.CY); LEAN=rad(PL.LEAN)
RIGHT=V((1,0,0)); LOOK=V((0,math.cos(LEAN),-math.sin(LEAN))); UP=V((0,math.sin(LEAN),math.cos(LEAN))); EYE=V((0,0,PL.BASE))-(LOOK-UP*((PL.BOARD[3]-CY)/FPX))*FAR
def at(px,py,d=FAR): return EYE+LOOK*d+RIGHT*((px-CX)/FPX*d)-UP*((py-CY)/FPX*d)
def film(px,py,d=FAR): p=at(px,py,d); m=Matrix((RIGHT,UP,-LOOK)).transposed().to_4x4(); m.translation=p; return m   # local x right, y up, z towards you
def pix(p): q=V(p)-EYE; d=q.dot(LOOK); return (CX+FPX*q.dot(RIGHT)/d, CY-FPX*q.dot(UP)/d, d)
_q=LOOK-UP*((PL.PANEL-CY)/FPX); FRONT=-EYE.z/_q.z; YF=EYE.y+_q.y*FRONT; FPD=FPX/FRONT   # depth of the front panel, and its picture points per dm
random.seed(7); RNG=np.random.default_rng(7)
SPOTS={}   # name: [x,y,w,h] in picture points, for the words
class Mass:  # many small parts as one object per material, so that a house or a wagon stays one thing that can be moved or left out
    def __init__(s,name,bevel=.004,layer=None): s.name=name; s.b={}; s.bevel=bevel; s.layer=layer; s.root=bpy.data.objects.new(name,None); col.objects.link(s.root)
    def bm(s,m):
        if m.name not in s.b: s.b[m.name]=(bmesh.new(),m)
        return s.b[m.name][0]
    def box(s,m,c,z,rot=None):
        b=s.bm(m); x,y,h=z[0]/2,z[1]/2,z[2]/2; c=V(c); R=rot.to_matrix() if isinstance(rot,Euler) else rot; f=lambda p:c+(R@V(p) if R else V(p))
        v=[b.verts.new(f(p)) for p in((-x,-y,-h),(x,-y,-h),(x,y,-h),(-x,y,-h),(-x,-y,h),(x,-y,h),(x,y,h),(-x,y,h))]
        for q in((3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)): b.faces.new([v[i] for i in q])
    def prism(s,m,pts,a,b2,axis="x"):  # a flat outline (u,z) pulled along x or y from a to b2
        b=s.bm(m); g=(lambda u,z,t:(t,u,z)) if axis=="x" else (lambda u,z,t:(u,t,z)); A=[b.verts.new(g(u,z,a)) for u,z in pts]; B=[b.verts.new(g(u,z,b2)) for u,z in pts]; n=len(pts)
        f=[b.faces.new(A),b.faces.new(B[::-1])]+[b.faces.new((A[i],B[i],B[(i+1)%n],A[(i+1)%n])[::-1]) for i in range(n)]; bmesh.ops.recalc_face_normals(b,faces=f)
    def cyl(s,m,p,q,r,n=12,r2=None):
        b=s.bm(m); p,q=V(p),V(q); d=(q-p).normalized(); a=d.cross(V((0,0,1)) if abs(d.z)<.9 else V((1,0,0))).normalized(); c=d.cross(a); r2=r if r2 is None else r2
        A,B=[[b.verts.new(o+(a*math.cos(2*math.pi*i/n)+c*math.sin(2*math.pi*i/n))*k) for i in range(n)] for o,k in((p,r),(q,r2))]
        for i in range(n): b.faces.new((A[i],A[(i+1)%n],B[(i+1)%n],B[i]))
        b.faces.new(A[::-1]); b.faces.new(B)
    def mesh(s,m,me,M=None):
        b=s.bm(m); t=me.copy(); M and t.transform(M); b.from_mesh(t); bpy.data.meshes.remove(t)
    def done(s,M=None):
        for b,m in s.b.values():
            me=bpy.data.meshes.new(s.name); b.to_mesh(me); b.free(); o=obj(s.name+"."+m.name,me,m,s.bevel,2 if s.bevel>.003 else 1); o.parent=s.root
            if s.layer: o["layer"]=s.layer
        if M is not None: s.root.matrix_world=M if isinstance(M,Matrix) else Matrix.LocRotScale(V(M[0]),Euler((0,0,M[1])),V((1,1,1))*(M[2] if len(M)>2 else 1))
        return s.root
def scatter(name,P,Nn,ang,size,child):  # one child on each little square; instances cost nearly no memory
    P,Nn=np.asarray(P,float),np.asarray(Nn,float); n=len(P)
    if not n: return
    ref=np.where(np.abs(Nn[:,2:3])<.9,[[0,0,1.]],[[1.,0,0]]); a=np.cross(ref,Nn); a/=np.linalg.norm(a,axis=1,keepdims=True); b=np.cross(Nn,a); c,s=np.cos(ang)[:,None],np.sin(ang)[:,None]; u=(a*c+b*s)*(np.asarray(size)[:,None]/2); v=(-a*s+b*c)*(np.asarray(size)[:,None]/2)
    vs=np.stack([P-u-v,P+u-v,P+u+v,P-u+v],1).reshape(-1,3); me=bpy.data.meshes.new(name); me.vertices.add(4*n); me.vertices.foreach_set("co",vs.ravel()); me.loops.add(4*n); me.loops.foreach_set("vertex_index",np.arange(4*n)); me.polygons.add(n); me.polygons.foreach_set("loop_start",np.arange(n)*4); me.update(calc_edges=True)
    o=bpy.data.objects.new(name,me); col.objects.link(o); o.instance_type="FACES"; o.use_instance_faces_scale=True; o.show_instancer_for_render=False; child.parent=o; child.location=(0,0,0); return o
def raw(name,verts,faces,m,smooth=False): me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts],[],faces); o=bpy.data.objects.new(name,me); col.objects.link(o); me.materials.append(m); [setattr(p,"use_smooth",smooth) for p in me.polygons]; return o
class Path:
    def __init__(s,pts,z=0):
        q=curve([(p[0],p[1],p[2] if len(p)>2 else z) for p in pts],24); P=np.array([tuple(p) for p in q]); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; n=int(d[-1]/.05); t=np.linspace(0,d[-1],n); s.P=np.stack([np.interp(t,d,P[:,i]) for i in range(3)],1); s.t=t; s.len=d[-1]
    def pos(s,t): p=V([float(np.interp(t,s.t,s.P[:,i])) for i in range(3)]); q=V([float(np.interp(min(t+.05,s.len),s.t,s.P[:,i])-np.interp(max(t-.05,0),s.t,s.P[:,i])) for i in range(3)]).normalized(); return p,q
    def near(s,x): return s.t[np.argmin(np.abs(s.P[:,0]-x))]
    def dist(s,X,Y): 
        D=np.full(X.shape,1e9)
        for p in s.P[::3]: D=np.minimum(D,(X-p[0])**2+(Y-p[1])**2)
        return np.sqrt(D)
def shift(p,k):  # a line beside a line
    T=np.gradient(p.P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); Q=p.P+np.stack([-T[:,1],T[:,0],0*T[:,0]],1)*k; r=Path.__new__(Path); r.P=Q; d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]; r.t=d; r.len=float(d[-1]); return r
def frame(p,d): z=V((0,0,1)); y=z.cross(d).normalized(); m=Matrix((d,y,d.cross(y))).transposed().to_4x4(); m.translation=p; return m
# ------------------------------------------------ materials of the workbench
def paint(name,color,rough=.72,vary=.10,wear=.35,core="#d9cdb6",brush=.12,uv=False):  # chalky model paint on card or plaster: brush marks, thin edges, a wash in the corners
    n=N(name); c0=lin(color); i=n.rnd(); a=n.noise(2.3,5,.6); f=n.noise(26,5,.7); c=n.mix(n.math("MULTIPLY",n.ramp(a,(.3,1),(.7,0)),vary*2.2),c0,tuple(x*.55 for x in c0)); c=n.mix(n.math("MULTIPLY",i,vary),c,tuple(min(1,x*1.5+.02) for x in c0)); c=n.mix(n.ramp(f,(.42,.16),(.62,0)),c,tuple(x*.55 for x in c0))
    c=n.mix(n.cavity(.05),tuple(x*.34+.004 for x in c0),c); e=n.math("MULTIPLY",n.edges(.004,.03,.25),n.ramp(f,(.45,.1),(.62,wear))); c=n.mix(e,c,lin(core)); s=n.noise(5,3,.6,n.map((30,30,1.5)))
    return n.done(c,n.ramp(f,(.3,rough-.08),(.7,rough+.10)),0,n.bump(s,brush,.002,n.bump(f,.18,.002)))
def tiles(name,a,b): n=N(name); i=n.rnd(); f=n.noise(18,5,.7); c=n.mix(i,lin(a),lin(b)); c=n.mix(n.ramp(f,(.45,.35),(.66,0)),c,(.03,.028,.02)); c=n.mix(n.ramp(n.noise(5,4,.6),(.56,0),(.72,.45)),c,lin("#7d8453")); return n.done(n.mix(n.cavity(.03),(.02,.015,.012),c),.82,0,n.bump(f,.3,.002))
def masonry(name,a,b,joint="#8f8370",w=.135,h=.058,rough=.88,bump=.5):  # dressed stone or brick, on walls that look any way
    n=N(name); s=n.sep(); c3=n.add("CombineXYZ"); n.link(n.math("ADD",s[0],s[1]),c3.inputs[0]); n.link(s[2],c3.inputs[1]); t=n.add("TexBrick",offset=.5); n.link(c3.outputs[0],t.inputs["Vector"]); t.inputs["Color1"].default_value=(*lin(a),1); t.inputs["Color2"].default_value=(*lin(b),1); t.inputs["Mortar"].default_value=(*lin(joint),1); t.inputs["Scale"].default_value=1; t.inputs["Mortar Size"].default_value=.004; t.inputs["Mortar Smooth"].default_value=.3; t.inputs["Brick Width"].default_value=w; t.inputs["Row Height"].default_value=h
    f=n.noise(20,6,.7); q=n.noise(2.2,4,.6); c=n.mix(n.ramp(q,(.35,.35),(.68,0)),t.outputs["Color"],tuple(x*.55 for x in lin(a))); c=n.mix(n.ramp(f,(.4,.22),(.62,0)),c,tuple(x*.45 for x in lin(a))); c=n.mix(n.cavity(.05),tuple(x*.30 for x in lin(a)),c); inv=n.math("SUBTRACT",1,t.outputs["Fac"]); return n.done(c,rough,0,n.bump(f,.3,.003,n.bump(inv,bump,.004)))
def lift(px,py,z,d): k=(d-z)/d; return CX+(px-CX)*k,CY+(py-CY)*k   # where to put a thing that stands z proud of depth d, so that it is seen at px,py
def livery(name,color,rough=.40,chips="#6b5a48"):  # satin model paint: a little uneven, dust on what looks up, worn edges, dirt in the corners
    n=N(name); c0=lin(color); a=n.noise(4,5,.6); f=n.noise(34,5,.7); c=n.mix(n.ramp(a,(.32,.28),(.68,0)),c0,tuple(x*.60 for x in c0)); up=n.sep(n.add("NewGeometry").outputs["Normal"])[2]
    c=n.mix(n.math("MULTIPLY",n.ramp(up,(.45,0),(1,.34)),n.ramp(f,(.35,.45),(.7,1))),c,lin("#b9a98c")); c=n.mix(n.cavity(.035),tuple(x*.28 for x in c0),c); e=n.math("MULTIPLY",n.edges(.003,.05,.3),n.ramp(f,(.50,0),(.62,.8))); c=n.mix(e,c,lin(chips))
    return n.done(c,n.ramp(f,(.3,rough-.07),(.7,rough+.16)),0,n.bump(n.noise(5,3,.6,n.map((3,30,30))),.10,.0015,n.bump(f,.10,.0015)),**{"Coat Weight":.22,"Coat Roughness":.22})
def cloud(name,blobs,dens=26):  # steam and smoke: a real little cloud (in the browser these are soft moving puffs instead)
    mb=bpy.data.metaballs.new(name); mb.resolution=mb.render_resolution=.022; mb.threshold=.30
    for c,r in blobs:
        for _ in range(5): e=mb.elements.new(); q=V((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1)))*r*.42; e.co=V(c)+q; e.radius=r*random.uniform(.95,1.5)
    o=bpy.data.objects.new(name,mb); col.objects.link(o); n=N(name); t=n.t if hasattr(n,"t") else n.m.node_tree; nd=t.nodes; out=next(q for q in nd if q.type=="OUTPUT_MATERIAL"); [t.links.remove(l) for l in list(out.inputs["Surface"].links)]
    v=nd.new("ShaderNodeVolumePrincipled"); v.inputs["Color"].default_value=(.97,.96,.94,1); v.inputs["Anisotropy"].default_value=.2; v.inputs["Emission Strength"].default_value=1.5; v.inputs["Emission Color"].default_value=(1,.97,.92,1); g=n.noise(9,6,.72); n.link(n.math("MULTIPLY",n.ramp(g,(.42,.0),(.70,1)),dens),v.inputs["Density"]); t.links.new(v.outputs[0],out.inputs["Volume"]); mb.materials.append(n.m); return o
