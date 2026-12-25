# The whole bridge in one picture:  Blender -b -t 4 --python scene.py -- /abs/out.png [sea0.png|sea1.png] [samples] [only=hull,console] [cam=x,y,z,tx,ty,tz]
import sys, os; sys.dont_write_bytecode=True; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
A=sys.argv[sys.argv.index("--")+1:]; only=next((x[5:].split(",") for x in A if x.startswith("only=")),["hull","console","props"])
import importlib
for p in only: importlib.import_module(p)
import light
for x in A:
    if x.startswith("cam="): v=[float(q) for q in x[4:].split(",")]; c=sc.camera; c.location=v[:3]; c.rotation_euler=(V(v[3:])-V(v[:3])).to_track_quat("-Z","Y").to_euler(); c.data.dof.use_dof=False
sc.render.filepath=A[0]; bpy.ops.render.render(write_still=True); dg=bpy.context.evaluated_depsgraph_get(); print("TRIANGLES",sum(len(o.evaluated_get(dg).data.loop_triangles) if (o.type=="MESH" and not o.evaluated_get(dg).data.calc_loop_triangles()) else 0 for o in col.objects))
