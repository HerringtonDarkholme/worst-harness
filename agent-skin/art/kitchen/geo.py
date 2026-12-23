# The painted things as bare shapes, for depth and shadow in the browser:  render.sh geo.py <assets folder>      shell.glb, positions only
import sys, os; sys.dont_write_bytecode=True; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import things
OUT=sys.argv[sys.argv.index("--")+1]; dg=bpy.context.evaluated_depsgraph_get()
SKIP=("stave","plank","slate","chalk","duster","felt","screw","corner","link","bead","tl","sheet","gmark","gface","pscrew","bolt","hang","tpot","herb","lemon","fruitbowl","dish","cloth","f_top","clip","kwell","well","cap","burner","cork","band","gframe","gback","rknob","foot","gstrap","tplate","kring")
bm=bmesh.new(); n=0
for o in list(sc.objects):
    if o.type!="MESH" or o.get("layer")!="front" or o.name.split(".")[0] in SKIP: continue
    b=o.name.split(".")[0]; e=o.evaluated_get(dg); me=bpy.data.meshes.new_from_object(e); me.transform(o.matrix_world)
    if len(me.polygons)>900 and b not in("grate",):  # keep the outline, drop what it does not need
        t=bpy.data.objects.new("t",me); col.objects.link(t); d=t.modifiers.new("d","DECIMATE"); d.ratio=max(.12,700/len(me.polygons)); me=bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t); dg=bpy.context.evaluated_depsgraph_get()
    bm.from_mesh(me); n+=1
w=things.WZ
for a,b,y0,y1,z in((things.XL,things.XS,things.Y0+.018,things.Y1,w),(-2.3,2.3,things.P0,things.P1,things.PZ)): v=[bm.verts.new(p) for p in((a,y0,z),(b,y0,z),(b,y1,z),(a,y1,z),(a,y1,z-.3),(b,y1,z-.3))]; bm.faces.new(v[:4]); bm.faces.new((v[3],v[2],v[5],v[4]))
B=things.B; p,q=at(B[0],B[1],things.BY),at(B[2],B[3],things.BY); v=[bm.verts.new(c) for c in((p.x,things.BY+.02,p.z),(q.x,things.BY+.02,p.z),(q.x,things.BY+.02,q.z),(p.x,things.BY+.02,q.z))]; bm.faces.new(v)
bmesh.ops.triangulate(bm,faces=bm.faces); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0004); me=bpy.data.meshes.new("shell"); bm.to_mesh(me); [setattr(p,"use_smooth",True) for p in me.polygons]
for o in list(sc.objects): bpy.data.objects.remove(o)
o=bpy.data.objects.new("shell",me); col.objects.link(o); o.select_set(True); print("INFO shell",n,"things",len(me.polygons),"triangles",len(me.vertices),"points")
bpy.ops.export_scene.gltf(filepath=f"{OUT}/shell.glb",export_format="GLB",use_selection=True,export_materials="NONE",export_texcoords=False,export_normals=False,export_yup=True); print("INFO",os.path.getsize(f"{OUT}/shell.glb")//1000,"kB")
