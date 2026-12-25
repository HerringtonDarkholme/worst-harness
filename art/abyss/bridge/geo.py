# Writes the shapes for the browser:  Blender -b -t 4 --python geo.py -- <outdir>
#   bridge-shell.glb  everything that keeps still, positions only: "shell" plus one node per control that lights up (its light is in the plates)
#   bridge-parts.glb  moving parts with normals and materials, and the quads the browser draws on (labels, display, sonar, dials)
import sys, os; sys.dont_write_bytecode=True; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
A=sys.argv[sys.argv.index("--")+1:]; OUT=A[0]; os.makedirs(OUT,exist_ok=True)
from kit import *
import hull, console, props
TX,TY=1.36,0.76; MOVES=("needle_","sw_","lever_","dial_","guard_"); DRAWN=("label_","screen_","sonar_dish"); GLOWS=("btn_","key_","gauge_",*[f"lamp_{i}" for i in range(1,9)]); dg=bpy.context.evaluated_depsgraph_get()
eye=np.array(EYE+V((0,-.10,.02))); shell_v,shell_f,base=[],[],0; keep=[]
def data(o):
    e=o.evaluated_get(dg); m=e.to_mesh(); m.calc_loop_triangles(); n=len(m.vertices); v=np.empty(n*3,np.float32); m.vertices.foreach_get("co",v); v=v.reshape(-1,3); t=np.empty(len(m.loop_triangles)*3,np.int32); m.loop_triangles.foreach_get("vertices",t); t=t.reshape(-1,3); M=np.array(o.matrix_world); e.to_mesh_clear(); return v@M[:3,:3].T+M[:3,3], t if np.linalg.det(M[:3,:3])>0 else t[:,::-1]
def seen(v,t): # drop what faces away from the seat or lies outside the widest view; 6 cm of freedom for the head
    p=v[t]; c=p.mean(1)-eye; n=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]); l=np.linalg.norm(n,axis=1)+1e-12; ok=((n*c).sum(1)/l<.06)
    q=p-eye; y=q[...,1]; ax,ay=np.abs(q[...,0]),np.abs(q[...,2]); front=(y>.02); inside=front&(ax<y*TX*1.03)&(ay<y*TY*1.03); big=np.linalg.norm(p.max(1)-p.min(1),axis=1)>.12
    return t[ok&(inside.any(1)|(big&front.any(1)))]
def weld(v,t):
    k=np.round(v/2e-5).astype(np.int64); _,i,inv=np.unique(k,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); t=inv[t]; t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]; u,r=np.unique(t,return_inverse=True); return v[i][u],r.reshape(-1,3)
def mesh(name,v,t): m=bpy.data.meshes.new(name); m.from_pydata(v.tolist(),[],t.tolist()); o=bpy.data.objects.new("X_"+name,m); col.objects.link(o); return o
names=[]
for o in list(col.objects):
    if o.type not in ("MESH","CURVE") or o.name.startswith(("sea","sonar_lens","glass")): continue
    if (o.name.startswith(MOVES+DRAWN) and not o.name.startswith("label_back")) or (o.parent and o.parent.name.startswith(MOVES)): keep.append(o); continue
    v,t=data(o); t=seen(v,t)
    if not len(t): continue
    if o.name.startswith(GLOWS): v,t=weld(v,t); names.append((o.name,v,t)); continue
    shell_v.append(v); shell_f.append(t+base); base+=len(v)
v,t=weld(np.concatenate(shell_v),np.concatenate(shell_f)); made=[mesh("shell",v,t)]+[mesh(n,a,b) for n,a,b in names]; print("SHELL",len(t),"triangles",len(v),"points; lights:",[n for n,_,_ in names]); print("PARTS",[(o.name,o.parent.name if o.parent else None) for o in keep])
def write(objs,path,**k):
    bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in objs]; bpy.ops.export_scene.gltf(filepath=path,export_format="GLB",use_selection=True,export_apply=True,export_animations=False,**k); print("SIZE",os.path.basename(path),os.path.getsize(path)//1000,"kB")
write(made,OUT+"/bridge-shell.glb",export_normals=False,export_texcoords=False,export_materials="NONE"); write(keep,OUT+"/bridge-parts.glb",export_normals=True,export_texcoords=True,export_materials="EXPORT",export_image_format="NONE")
