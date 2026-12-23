# Renders the cabin's light as seen from the seat, one layer per kind of light, for projection onto the same geometry in the browser.
#   Blender -b -t 4 --python plate.py -- <outdir> <width> <samples> <layer>     layer: sea amber lit env
# Layers are linear light / RANGE, square root encoded. Outside the metal the picture is transparent.
import sys, os; sys.dont_write_bytecode=True; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
A=sys.argv[sys.argv.index("--")+1:]; OUT,WIDTH,N,LAYER=A[0],int(A[1]),int(A[2]),A[3]; sys.argv=[*sys.argv[:sys.argv.index("--")+1],"sea0.png",str(N)]
from kit import *
import hull, console, props, light
TX,TY=1.36,0.76; RANGE={"sea":4,"amber":8,"lit":2,"env":8}[LAYER]                                # tangent of half the view, across and up
MOVES=("needle_","sw_","lever_","dial_","guard_"); LIT=("btn_","key_","gauge_","sonar_dish","screen_",*[f"lamp_{i}" for i in range(1,9)]); has=lambda o,p: o.name.startswith(p)
for o in col.objects:
    if has(o,MOVES) or has(o,"label_"): o.hide_render=True
    if o.name.startswith("sea"): o.visible_camera=False
warm=lambda c: c[0]>c[2]
for o in col.objects:
    if o.type!="LIGHT": continue
    kind="amber" if warm(o.data.color) else "sea"; o.hide_render = kind!=LAYER and LAYER!="env"
def dim(m,keep):
    if not m or not m.use_nodes: return
    for n in m.node_tree.nodes:
        if n.type=="EMISSION" and not keep: n.inputs["Strength"].default_value=0; [m.node_tree.links.remove(k) for k in list(n.inputs["Strength"].links)]
        if n.type=="BSDF_PRINCIPLED" and not keep: n.inputs["Emission Strength"].default_value=0; [m.node_tree.links.remove(k) for k in list(n.inputs["Emission Strength"].links)]
use={}
for o in col.objects:
    if o.type in ("MESH","CURVE"):
        for s in o.material_slots: use.setdefault(s.material.name,set()).add("lit" if has(o,LIT) else "sea" if o.name.startswith(("sea","cove")) or s.material.name.startswith(("cove","halo","cool")) else "amber")
for o in col.objects: # a material shared by a control and the fixed parts gets a copy for the control
    if o.type=="MESH" and has(o,LIT):
        for s in o.material_slots:
            if len(use[s.material.name])>1: s.material=bpy.data.materials.get("lit_"+s.material.name) or [setattr(m,"name","lit_"+s.material.name) or m for m in [s.material.copy()]][0]; use.setdefault(s.material.name,{"lit"})
for n,k in use.items():
    kinds=k if len(k)==1 or n.startswith("lit_") else k-{"lit"}; dim(bpy.data.materials[n], LAYER in kinds or (LAYER=="env" and "lit" not in kinds))
for o in col.objects: # displays and the sonar are drawn live: they only light their surroundings here
    if has(o,("screen_","sonar_dish")) and LAYER=="lit": o.hide_render=True
if LAYER not in ("sea","env"): sc.world.node_tree.nodes["Background"].inputs[1].default_value=0
c=sc.camera; c.data.dof.use_dof=False; sc.render.film_transparent=LAYER!="env"; sc.view_settings.view_transform="Raw"; sc.view_settings.look="None"; sc.view_settings.exposure=0; sc.cycles.samples=N; sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=.02
if LAYER=="env": c.data.type="PANO"; c.data.panorama_type="EQUIRECTANGULAR"; c.location=(0,.85,.95); c.rotation_euler=(rad(90),0,0); c.data.clip_start=.05; sc.render.resolution_x=WIDTH; sc.render.resolution_y=WIDTH//2; [setattr(o,"visible_camera",True) for o in col.objects if o.name.startswith("sea")]
else: c.location=EYE+V((0,-.10,.02)); c.rotation_euler=(rad(90),0,0); c.data.sensor_width=36; c.data.sensor_fit="HORIZONTAL"; c.data.lens=18/TX; sc.render.resolution_x=WIDTH; sc.render.resolution_y=round(WIDTH*TY/TX)
sc.render.image_settings.file_format="OPEN_EXR"; sc.render.image_settings.color_depth="16"; sc.render.image_settings.color_mode="RGBA"; os.makedirs(OUT,exist_ok=True); sc.render.filepath=f"{OUT}/{LAYER}.exr"; bpy.ops.render.render(write_still=True)
im=bpy.data.images.load(f"{OUT}/{LAYER}.exr"); w,h=im.size; a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(h,w,4); rgb,al=a[...,:3].copy(),a[...,3:].copy()
if LAYER!="env": # carry the colour of an edge a little way past it, so that a small move of the head never shows a seam
    solid=al>.98; rgb=np.where(solid,rgb,0); m=solid.astype(np.float32)
    for r in (1,1,2,3,4,6,8,10):
        s=np.zeros_like(rgb); t=np.zeros_like(m)
        for dy,dx in ((-r,0),(r,0),(0,-r),(0,r),(-r,-r),(r,r),(-r,r),(r,-r)): s+=np.roll(rgb*m,(dy,dx),(0,1)); t+=np.roll(m,(dy,dx),(0,1))
        f=(m<.5)&(t>0); rgb=np.where(f,s/np.maximum(t,1e-6),rgb); m=np.where(f,1,m)
print("STATS",LAYER,"mean",rgb.mean((0,1)).round(4),"p99.9",np.quantile(rgb,.999).round(3),"max",rgb.max().round(2))
v=np.sqrt(np.clip(rgb/RANGE,0,1)); v+=(np.random.default_rng(1).random(v.shape)-.5)/255; o=bpy.data.images.new("out",w,h); o.colorspace_settings.name="Non-Color"; o.pixels.foreach_set(np.concatenate([np.clip(v,0,1),np.ones((h,w,1))],2).astype(np.float32).ravel()); o.filepath_raw=f"{OUT}/{LAYER}.png"; o.file_format="PNG"; o.save()
