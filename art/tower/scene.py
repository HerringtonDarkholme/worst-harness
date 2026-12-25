# The whole study in one picture:  Blender -b -t 4 --python scene.py -- /abs/out.png [samples] [only=room,desk] [cam=x,y,z,tx,ty,tz] [size=1280x720] [fov=30]
import sys, os; sys.dont_write_bytecode=True; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import importlib
A=sys.argv[sys.argv.index("--")+1:]; opt=dict(x.split("=") for x in A if "=" in x)
for p in opt.get("only","room,desk,company,valley").split(","):
    if os.path.exists(HERE+p+".py"): importlib.import_module(p)
import light
if "cam" in opt: v=[float(q) for q in opt["cam"].split(",")]; c=sc.camera; c.location=v[:3]; c.rotation_euler=(V(v[3:])-V(v[:3])).to_track_quat("-Z","Y").to_euler()
if "fov" in opt: sc.camera.data.angle=rad(float(opt["fov"]))
if "size" in opt: sc.render.resolution_x,sc.render.resolution_y=[int(q) for q in opt["size"].split("x")]
sc.cycles.samples=next((int(x) for x in A[1:] if x.isdigit()),48); sc.render.filepath=A[0]; bpy.ops.render.render(write_still=True)
dg=bpy.context.evaluated_depsgraph_get(); n=0
for o in sc.objects:
    if o.type=="MESH": m=o.evaluated_get(dg).data; m.calc_loop_triangles(); n+=len(m.loop_triangles)
print("TRIANGLES",n)
