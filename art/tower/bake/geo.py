# Writes the shapes for the browser:  Blender -b tower.blend --python geo.py -- <work folder>
#   shell.glb  "room", all that keeps still, and one node per cut-out with its origin on its axis. Positions only: the light is in the plates.
#              page, page_left and parchment keep their UV, to be written on.
#   parts.glb  what the browser lights itself: the knights by joint, with colour * cavity and (metal, roughness) at the corners; the gem; the water
import sys, os, json; sys.dont_write_bytecode=True
import bpy, bmesh, math, numpy as np
from mathutils import Vector as V, Matrix
from mathutils.bvhtree import BVHTree
OUT=sys.argv[sys.argv.index("--")+1]; sc=bpy.context.scene; O=sc.objects; col=sc.collection; EYE=np.array((0,0,1.22)); F=960/.9325; TX,TY=1.36,.76
for o in O: o.hide_viewport=False
dg=bpy.context.evaluated_depsgraph_get(); layer=lambda o:o.get("layer","none")
def data(o,uv=False):  # world space points and triangles
    e=o.evaluated_get(dg); m=e.to_mesh(); m.calc_loop_triangles(); v=np.empty(len(m.vertices)*3,"f4"); m.vertices.foreach_get("co",v); v=v.reshape(-1,3); t=np.empty(len(m.loop_triangles)*3,"i4"); m.loop_triangles.foreach_get("vertices",t); t=t.reshape(-1,3); M=np.array(o.matrix_world); q=None
    if uv: l=np.empty(len(m.loop_triangles)*3,"i4"); m.loop_triangles.foreach_get("loops",l); u=np.empty(len(m.loops)*2,"f4"); m.uv_layers[0].data.foreach_get("uv",u); q=np.zeros((len(v),2),"f4"); q[t.ravel()]=u.reshape(-1,2)[l]
    e.to_mesh_clear(); v=v@M[:3,:3].T+M[:3,3]; t=t if np.linalg.det(M[:3,:3])>0 else t[:,::-1]; return v,t,q
def seen(v,t,turn=.05):  # drop what faces away from the eye, or lies outside the widest view. turn: how far a thing may turn or the head move
    p=v[t]; c=p.mean(1)-EYE; n=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]); l=np.linalg.norm(n,axis=1)+1e-12; d=np.linalg.norm(c,axis=1); ok=(n*c).sum(1)/l/d<turn; y=np.maximum(p[...,1]-EYE[1],.02); x,z=np.abs(p[...,0])/y,np.abs(p[...,2]-EYE[2])/y; inside=(p[...,1]>.02)&(x<TX*1.04)&(z<TY*1.04); big=np.linalg.norm(p.max(1)-p.min(1),axis=1)>.12
    return t[ok&(inside.any(1)|(big&(p[...,1]>.02).any(1)))]
def weld(v,t,q=None):
    k=np.round(v/2e-5).astype("i8"); _,i,inv=np.unique(k,axis=0,return_index=True,return_inverse=True); t=inv.ravel()[t]; t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]; u,r=np.unique(t,return_inverse=True); return v[i][u],r.reshape(-1,3),(q[i][u] if q is not None else None)
def area(v,t): p=v[t]; y=np.maximum(p[...,1],.1); s=np.stack([p[...,0]/y,(p[...,2]-EYE[2])/y],-1)*F; a,b=s[:,1]-s[:,0],s[:,2]-s[:,0]; return float(np.abs(a[:,0]*b[:,1]-a[:,1]*b[:,0]).sum()/2)  # pixels at 1920 wide
def thin(v,t,want):
    if len(t)<=want*1.15: return v,t
    me=bpy.data.meshes.new("x"); me.from_pydata(v.tolist(),[],t.tolist()); o=bpy.data.objects.new("x",me); col.objects.link(o); m=o.modifiers.new("d","DECIMATE"); m.ratio=want/len(t); bpy.context.view_layer.update(); g=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(g).to_mesh(); e.calc_loop_triangles(); a=np.array([p.co for p in e.vertices],"f4"); b=np.array([p.vertices for p in e.loop_triangles],"i4"); bpy.data.objects.remove(o); return a,b
def made(name,v,t,M=None,q=None,smooth=False):
    M=M or Matrix.Identity(4); I=np.array(M.inverted()); v=v@I[:3,:3].T+I[:3,3]; me=bpy.data.meshes.new(name); me.from_pydata(v.tolist(),[],t.tolist())
    if q is not None: u=me.uv_layers.new(name="UVMap"); u.data.foreach_set("uv",q[t.ravel()].ravel())
    o=bpy.data.objects.new("X_"+name,me); o.matrix_world=M; col.objects.link(o); return o
PIX=float(os.environ.get("TOWER_PIX",15)); MOVES=("key_","btn_stop","glass_fast","sand_","scale_beam","scale_pan","coin","quill","bellows","seal","nail","letter","ring_mode"); THIN=("quill","letter"); FINE={"candle":5,"quill":5,"ring_mode@0":5}; shell=[]; V_,T_,base=[],[],0; total=0; sets={}
WRITE=("page","page_left","parchment")
for o in list(O):
    k=layer(o)
    if o.type!="MESH" or k in("none","real","valley") or (k.startswith("ring_mode@") and k!="ring_mode@0"): continue
    if o.name in WRITE: v,t,q=data(o,True); t=seen(v,t); u,r=np.unique(t,return_inverse=True); shell.append(made(o.name,v[u],r.reshape(-1,3),None,q[u])); total+=len(t); continue
    v,t,_=data(o); t=seen(v,t,2 if k.startswith(THIN) else .55 if k.startswith(MOVES) else .06)
    if not len(t): continue
    v,t,_=weld(v,t)
    if o.name not in("cat_coat","cat_whiskers"): v,t=thin(v,t,max(24,int(area(v,t)*(2 if k.startswith(MOVES) else 1)/(.7 if k.startswith("nail") else FINE.get(k,PIX)))))
    if k=="back": V_.append(v); T_.append(t+base); base+=len(v)
    else: sets.setdefault(k,[]).append((o,v,t))
v,t,_=weld(np.concatenate(V_),np.concatenate(T_)); shell.append(made("room",v,t)); total+=len(t); print("ROOM",len(t),"triangles"); parent={}
for k,l in sets.items():
    name=k.split("@")[0]; o=next((q for q,_,_ in l if q.name in(k,name)),l[0][0]); M=o.matrix_world.copy(); base=0; A,B=[],[]
    if name=="hanging_lamp": M=Matrix.Translation((-1.4,2.2,2.775))   # it swings from its hook
    if name.startswith(("letter","coin","nail")): c=np.concatenate([v for _,v,_ in l]); M=Matrix.Translation(V((c.min(0)+c.max(0)).tolist())/2)
    for _,v,t in l: A.append(v); B.append(t+base); base+=len(v)
    t=np.concatenate(B); shell.append(made(name,np.concatenate(A),t,M)); total+=len(t); print("CUT",name,len(t))
# ---------------------------------------------------------------- the knights, the gem, the water
LOOK={"knight_steel":((.50,.49,.47),1,.33),"knight_iron":((.20,.20,.21),1,.42),"knight_bronze":((.47,.28,.125),1,.35),"knight_brass":((.66,.44,.17),1,.29),"knight_mail":((.20,.20,.205),1,.46),"strap":((.075,.032,.016),0,.55),"madder":((.27,.026,.018),0,.88),"woad":((.045,.080,.14),0,.88),"shield_paint":((.24,.020,.014),0,.7),"moss_wool":((.06,.08,.035),0,.9),"oak_z":((.075,.036,.016),0,.55),"vellum":((.55,.42,.26),0,.8),"wax":((.7,.55,.35),0,.5),"lantern_fire":((1,.62,.25),0,1)}
men=[o for o in O if o.type=="MESH" and layer(o)=="real" and o.name.split("_")[0] in("arm","leg","body","head","eyes")]; tree={}; rng=np.random.default_rng(3); D=rng.normal(size=(40,3)); D/=np.linalg.norm(D,axis=1,keepdims=True); parts=[]
for i in range(1,7): P=[data(o) for o in men if o.name.endswith("_%d"%i)]; off=np.cumsum([0]+[len(p[0]) for p in P]); tree[i]=BVHTree.FromPolygons(np.concatenate([p[0] for p in P]).tolist(),np.concatenate([p[1]+k for p,k in zip(P,off)]).tolist())
for o in men:
    me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); q=bpy.data.objects.new("X_"+o.name,me); col.objects.link(q); q.matrix_world=o.matrix_world
    if not o.name.startswith("eyes"): m=q.modifiers.new("d","DECIMATE"); m.ratio=.5; bpy.context.view_layer.update(); n=bpy.data.meshes.new_from_object(q.evaluated_get(bpy.context.evaluated_depsgraph_get())); q.modifiers.clear(); q.data=me=n
    names=[m.name.split(".")[0] for m in me.materials]; M=o.matrix_world; R3=M.to_3x3(); bv=tree[int(o.name[-1])]; ao=[]
    for p in me.vertices:
        n=(R3@p.normal).normalized(); w=M@p.co+n*.0003; hit=tot=0
        for d in D:
            d=V(d); c=d.dot(n)
            if c<0: d,c=-d,-c
            tot+=c; hit+=c*(bv.ray_cast(w,d,.012)[0] is not None)
        ao.append(1-hit/max(tot,1e-6))
    a=me.color_attributes.new("Color","FLOAT_COLOR","CORNER"); u=me.uv_layers.new(name="UVMap") if not me.uv_layers else me.uv_layers[0]
    for f in me.polygons:
        c,mt,ro=LOOK.get(names[f.material_index],((.5,.4,.28),0,.6))
        for l in f.loop_indices: k=.12+.88*ao[me.loops[l].vertex_index]**1.3; a.data[l].color=(*(x*k for x in c),1); u.data[l].uv=(mt,ro)
    me.materials.clear(); parts.append(q)
for o in [q for q in O if q.name.startswith("minion_") and q.type=="EMPTY"]: e=bpy.data.objects.new("X_"+o.name,None); e.matrix_world=o.matrix_world; col.objects.link(e); parts.append(e)
for n in("gem","bowl_water"): o=O[n]; me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.materials.clear(); q=bpy.data.objects.new("X_"+n,me); q.matrix_world=o.matrix_world; col.objects.link(q); parts.append(q)
def hang(child,par): c,p=[bpy.data.objects.get("X_"+n) for n in(child,par)]; w=c.matrix_world.copy(); bpy.context.view_layer.update(); c.parent=p; c.matrix_parent_inverse=p.matrix_world.inverted(); c.matrix_world=w
bpy.context.view_layer.update()
for i in range(1,7):
    for a,b in((f"body_{i}",f"minion_{i}"),(f"leg_l_{i}",f"minion_{i}"),(f"leg_r_{i}",f"minion_{i}"),(f"head_{i}",f"body_{i}"),(f"arm_l_{i}",f"body_{i}"),(f"arm_r_{i}",f"body_{i}"),(f"eyes_{i}",f"head_{i}")):
        if bpy.data.objects.get("X_"+a): hang(a,b)
    bpy.context.view_layer.update()
def write(objs,path,**k):
    bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in objs]; bpy.ops.export_scene.gltf(filepath=path,export_format="GLB",use_selection=True,export_apply=True,export_animations=False,export_materials="NONE",export_meshopt_compression_enable=True,**k); print("SIZE",os.path.basename(path),os.path.getsize(path)//1000,"kB")
n=sum(sum(len(f.vertices)-2 for f in o.data.polygons) for o in parts if o.type=="MESH"); print("TRIANGLES shell",total,"parts",n)
write(shell,OUT+"/shell.glb",export_normals=False,export_texcoords=True); write(parts,OUT+"/parts.glb",export_normals=True,export_texcoords=True,export_vertex_color="ACTIVE",export_all_vertex_colors=False)
