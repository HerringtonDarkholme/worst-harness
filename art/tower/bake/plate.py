# Renders the light as the eye at the desk sees it, one kind of light at a time:
#   Blender -b tower.blend --python plate.py -- <work folder> <width> <samples> <job,job..>
# A job is <what>:<light>. What: "back", all that keeps still; "cut", the things that move or stand free, in rounds in which they do not
# overlap; "valley" and "beast". Light: see LIGHT below; "tint" is the bare colour of things, for lights that the browser adds.
# Everything that is not in the picture still throws its shadow, so the picture behind a moving thing is clean, but shaded as at rest.
import sys, os, json, time; sys.dont_write_bytecode=True
import bpy, math, numpy as np
from mathutils import Vector as V
from bpy_extras.object_utils import world_to_camera_view as see
A=sys.argv[sys.argv.index("--")+1:]; OUT,WIDTH,N,JOBS=A[0],int(A[1]),int(A[2]),A[3].split(","); sc=bpy.context.scene; O=sc.objects; EYE=V((0,0,1.22)); os.makedirs(OUT+"/raw",exist_ok=True)
TX,TY=1.36,.76                                    # tangent of half the view, across and up: wider than any window it is shown in
VX,V0,V1,VW=.80,-.26,.545,.75                     # the valley's own view: across, bottom, top; its width as a part of WIDTH
LIGHT={"cold":("sky.001","moon"),"candle":("candle_light",),"hearth":("hearth","right_hand","left_hand"),"flames":("sconce","sconce.001","l_flame_lamp"),"brazier":("brazier_fire",),"gem":("gem_glow",),"mana":("mana_large_glow","mana_small_glow")}
GLOW={"candle":("flame_candle","molten","wick_ember"),"flames":("flame","wax"),"brazier":("coal","fire"),"gem":("gem",),"mana":("scrying_water","mana_large","mana_small")}
c=sc.camera; d=c.data; d.clip_start=.02; d.clip_end=3000; d.sensor_width=36; d.sensor_fit="HORIZONTAL"; R=sc.render; Y=sc.cycles
sc.view_settings.view_transform="Raw"; sc.view_settings.look="None"; sc.view_settings.exposure=0; R.film_transparent=True; R.image_settings.file_format="OPEN_EXR"; R.image_settings.color_depth="16"; R.image_settings.color_mode="RGBA"; Y.use_adaptive_sampling=True; Y.adaptive_threshold=.02; R.use_persistent_data=True
if os.environ.get("TOWER_GPU"): P=bpy.context.preferences.addons["cycles"].preferences; P.compute_device_type="METAL"; P.get_devices(); [setattr(q,"use",q.type!="CPU") for q in P.devices]; Y.device="GPU"  # twenty times as fast, but the whole Mac stutters
else: Y.device="CPU"
vl=sc.view_layers[0]; vl.use_pass_diffuse_color=vl.use_pass_glossy_color=vl.use_pass_z=True
layer=lambda o:o.get("layer","none"); SOFT=("letter","coin","nail","quill"); OUTSIDE=[o for o in O if layer(o)=="valley"]; ROOM=[o for o in O if layer(o)!="valley" and o.type!="LIGHT"]; LAMPS=[o for o in O if o.type=="LIGHT"]; hidden={o.name:o.hide_render for o in O}
base={}                                           # each material's own glow, to put back
for m in bpy.data.materials:
    if m.node_tree:
        for n in m.node_tree.nodes:
            if n.type in("EMISSION","BSDF_PRINCIPLED"): s=n.inputs["Strength" if n.type=="EMISSION" else "Emission Strength"]; base[(m.name,n.name)]=(s,s.default_value,[k.from_socket for k in s.links])
def glow(name,on):
    for (m,_),(s,v,links) in base.items():
        if m!=name: continue
        for k in list(s.links): bpy.data.materials[m].node_tree.links.remove(k)
        s.default_value=v if on else 0
        if on: [bpy.data.materials[m].node_tree.links.new(k,s) for k in links]
inside={s.material.name for o in ROOM for s in o.material_slots if s.material}; world=sc.world.node_tree.nodes["Background"].inputs[1]; WORLD=world.default_value
def light(kind):
    for o in LAMPS: o.hide_render=o.name not in LIGHT.get(kind,())
    for m in inside: glow(m,m in GLOW.get(kind,()))
    world.default_value=WORLD if kind=="cold" else 0
def view(room):
    c.location=EYE; c.rotation_euler=(math.radians(90),0,0)
    if room: d.lens=18/TX; d.shift_x=d.shift_y=0; R.resolution_x=WIDTH; R.resolution_y=round(WIDTH*TY/TX)
    else: d.lens=18/VX; d.shift_x=0; d.shift_y=(V0+V1)/2/(2*VX); R.resolution_x=round(WIDTH*VW); R.resolution_y=round(R.resolution_x*(V1-V0)/(2*VX))
def shoot(path,samples,tint=False,depth=False,box=None):
    R.image_settings.media_type="MULTI_LAYER_IMAGE" if tint or depth else "IMAGE"; R.image_settings.file_format="OPEN_EXR_MULTILAYER" if tint or depth else "OPEN_EXR"; R.image_settings.color_depth="32" if depth else "16"
    Y.samples=samples; Y.use_denoising=not(tint or depth); R.use_border=bool(box); R.use_crop_to_border=False
    if box: R.border_min_x,R.border_max_x,R.border_min_y,R.border_max_y=box
    t=time.time(); R.filepath=path; bpy.ops.render.render(write_still=True); print("SHOT",os.path.basename(path),"%.0f s"%(time.time()-t),flush=True)
AIR_TREE=next(q for q in bpy.data.node_groups if q.name=="AIR"); AIR=next(n for n in AIR_TREE.nodes if n.type=="EMISSION").inputs["Strength"]; AIR_FROM=AIR.links[0].from_socket  # the haze shines for the eye only
# ---- rounds of cut-outs: greedy, by the box each one fills in the picture
def rounds():
    view(True); bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); box={}
    for o in ROOM:
        k=layer(o)
        if k in("back","real","none"): continue
        m=o.evaluated_get(dg).to_mesh(); p=np.empty(len(m.vertices)*3,"f4"); m.vertices.foreach_get("co",p); p=p.reshape(-1,3)@np.array(o.matrix_world)[:3,:3].T+np.array(o.matrix_world)[:3,3]; q=np.stack([p[:,0]/p[:,1]/TX,(p[:,2]-EYE.z)/p[:,1]/TY],1)*.5+.5; a=[float(v) for v in(*np.nanmin(q,0),*np.nanmax(q,0))]; b=box.get(k,[9,9,-9,-9]); box[k]=[min(a[0],b[0]),min(a[1],b[1]),max(a[2],b[2]),max(a[3],b[3])]
    pad=.004; L=[]
    for k in sorted(box,key=lambda k:-(box[k][2]-box[k][0])*(box[k][3]-box[k][1])):
        a=box[k]; free=lambda g:all(a[2]+pad<box[j][0] or box[j][2]+pad<a[0] or a[3]+pad<box[j][1] or box[j][3]+pad<a[1] for j in g) and not(k[:9]=="ring_mode" and any(j[:9]=="ring_mode" for j in g))
        g=next((g for g in L if free(g)),None); g.append(k) if g is not None else L.append([k])
    json.dump(dict(box=box,rounds=L),open(OUT+"/raw/rounds.json","w")); return box,L
box,L=rounds(); print("ROUNDS",[len(g) for g in L])
def show(names):  # what the camera sees; the rest only shades. Poses of the dial take turns
    ring=next((n for n in names if n.startswith("ring_mode@")),"ring_mode@0")
    for o in ROOM:
        k=layer(o); o.visible_camera=k in names; o.hide_render=hidden[o.name] or k=="none" and not o.name.startswith("flame_")
        if k.startswith("ring_mode@"): o.hide_render=k!=ring
        if k.startswith(SOFT) or k=="real" and not o.name.startswith(("mana","gem","bowl")): o.hide_render=k not in names
        if o.name.startswith("flame_quill"): o.hide_render=True
for job in JOBS:
    what,kind=(job+":").split(":")[:2]; t0=time.time()
    if what=="env":  # what a small piece of metal on the desk mirrors, all lights together
        for o in OUTSIDE: o.hide_render=True
        for o in ROOM: o.visible_camera=True; o.hide_render=hidden[o.name] or layer(o)=="real" and not o.name.startswith("gem") or layer(o) in("minion_board","quill") or o.name=="flame_quill"
        for o in LAMPS: o.hide_render=not any(o.name in l for l in LIGHT.values())
        for m in inside: glow(m,any(m in l for l in GLOW.values()))
        world.default_value=WORLD; R.film_transparent=False; d.type="PANO"; d.panorama_type="EQUIRECTANGULAR"; d.shift_y=0; c.location=(.28,1.22,1.0); c.rotation_euler=(math.radians(90),0,0); R.resolution_x,R.resolution_y=512,256; shoot(f"{OUT}/raw/env.exr",N); d.type="PERSP"; R.film_transparent=True
    elif what in("back","cut"):
        for o in OUTSIDE: o.hide_render=True
        light(kind if kind!="tint" else "cold"); view(True)
        for i,g in enumerate([["back"]] if what=="back" else L):
            show(g); b=None if what=="back" else (max(0,min(box[k][0] for k in g)-.005),min(1,max(box[k][2] for k in g)+.005),max(0,min(box[k][1] for k in g)-.005),min(1,max(box[k][3] for k in g)+.005))
            shoot(f"{OUT}/raw/{what}{'' if what=='back' else i}-{kind}.exr",12 if kind=="tint" else N,tint=kind=="tint",box=b)
    else:
        view(False)
        for o in ROOM+LAMPS: o.hide_render=True
        beast=lambda o:o.name.startswith("beast"); lit={"moon":("moon","beast_back","beast_side"),"haze":(),"fire":("fire_","torch")}.get(kind,()); world.default_value=WORLD if kind=="haze" else 0
        for o in LAMPS: o.hide_render=not o.name.startswith(lit) if lit else True
        for o in OUTSIDE:
            if o.type=="LIGHT": continue
            o.hide_render=o.name in("sky","smoke","mist","glow") or o.name.startswith(("window_","beast_eye")); o.visible_camera=beast(o)==(what=="beast")
            if what=="valley" and beast(o): o.hide_render=True
        for m in {n for n,_ in base}:
            if m in inside: continue
            glow(m, kind=="moon" if m in("land","beast") else kind=="fire" if m=="fire.001" else False)
        for k in list(AIR.links): AIR_TREE.links.remove(k)
        AIR.default_value=0
        if kind=="haze": AIR_TREE.links.new(AIR_FROM,AIR)
        shoot(f"{OUT}/raw/{what}-{kind}.exr",1 if kind=="depth" else N,depth=kind=="depth")
        for o in OUTSIDE: o.hide_render=hidden[o.name]
