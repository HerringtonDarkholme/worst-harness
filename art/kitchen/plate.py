# Paints the light, one kind at a time:  render.sh plate.py <work folder> <width> <samples> <job,job..>     job = back|front|cut|env|z : warm|cool|fire
#   clear  the worktop without the things that lie about, for when many subagents need the place
#   back   everything behind the worktop, out of focus     front  board, worktop, range, pass; the rest is see-through     cut  the parts that move, alone     env  what a thing at the chef's place mirrors
# Nothing that is left out of a picture stops throwing shadow or colour. The chef is not in it: the browser shades by it.
import sys, os; sys.dont_write_bytecode=True; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import things, back, lights, time, json
A=sys.argv[sys.argv.index("--")+1:]; OUT,WIDTH,NS,JOBS=A[0],int(A[1]),int(A[2]),A[3].split(","); os.makedirs(OUT,exist_ok=True)
c=bpy.data.cameras.new("eye"); cam=bpy.data.objects.new("eye",c); col.objects.link(cam); sc.camera=cam; cam.rotation_euler=(rad(90),0,0); c.sensor_width=36; c.sensor_fit="HORIZONTAL"; c.clip_start=.05; c.clip_end=60
U0,V0,U1,V1=-.1875,-.16,1.1875,1.0625; w=(U1-U0)*WIDE; h=(V1-V0)*TALL; R=sc.render; R.engine="CYCLES"; Y=sc.cycles; Y.device="CPU"; Y.samples=NS; Y.use_adaptive_sampling=True; Y.adaptive_threshold=.015; Y.use_denoising=True; Y.denoising_prefilter="ACCURATE"; Y.max_bounces=7; Y.caustics_reflective=Y.caustics_refractive=False; Y.sample_clamp_indirect=4; Y.sample_clamp_direct=40
sc.view_settings.view_transform="Raw"; R.image_settings.file_format="OPEN_EXR"; R.image_settings.color_depth="16"; R.image_settings.color_mode="RGBA"
rest={}   # each material's own glow
for m in bpy.data.materials:
    for n in m.node_tree.nodes:
        if n.type in("EMISSION","BSDF_PRINCIPLED"): s=n.inputs["Strength" if n.type=="EMISSION" else "Emission Strength"]; rest[(m.name,n.name)]=(s,s.default_value,[k.from_socket for k in s.links])
own={k for v in lights.GLOWS.values() for k in v}; world=sc.world.node_tree.nodes["Background"].inputs[1]; WORLD=world.default_value
def light(kind):
    for o in sc.objects:
        if o.type=="LIGHT": o.hide_render=kind!="all" and not o.name.startswith(tuple(lights.KIND[kind]))
    for (m,_),(s,v,links) in rest.items():
        on=kind=="all" or (m in lights.GLOWS.get(kind,()) if m in own else kind in("warm","lampm"))
        for k in list(s.links): bpy.data.materials[m].node_tree.links.remove(k)
        s.default_value=v if on else 0
        if on: [bpy.data.materials[m].node_tree.links.new(k,s) for k in links]
    world.default_value=WORLD if kind in("warm","lampm","all") else 0
CLEAR=(-.02,.66,.68,.86)
CUT=("lid","bell","bellbutton","potlid"); L=lambda o:o.get("layer")
def show(what):
    for o in sc.objects:
        if o.type!="MESH": continue
        k=L(o); o.hide_render=what=="clear" and bool(o.get("loose")); o.visible_camera=k=="back" if what=="back" else k=="front" if what in("front","clear","z") else k in CUT if what=="cut" else True
def camera(width): c.type="PERSP"; c.lens=36/w; c.shift_x=0; c.shift_y=(HOR-(V0+V1)/2)*TALL/w; cam.location=(0,0,0); cam.rotation_euler=(rad(90),0,0); R.resolution_x=width; R.resolution_y=width//2
def shoot(name): t=time.time(); R.filepath=f"{OUT}/{name}.exr"; bpy.ops.render.render(write_still=True); print("SHOT",name,"%.0f s"%(time.time()-t),flush=True)
for job in JOBS:
    what,kind=(job+":all").split(":")[:2]; light(kind); show(what); k=1 if kind=="warm" and what!="back" else .5; R.use_border=what=="clear"; R.border_min_x,R.border_max_x,R.border_min_y,R.border_max_y=[(CLEAR[0]-U0)/(U1-U0),(CLEAR[2]-U0)/(U1-U0),1-(CLEAR[3]-V0)/(V1-V0),1-(CLEAR[1]-V0)/(V1-V0)]; camera(int(WIDTH*k)); R.film_transparent=what!="back"; c.dof.use_dof=what=="back"; c.dof.focus_distance=2.7; c.dof.aperture_fstop=2.4; Y.samples=NS; Y.use_denoising=True
    if what=="env":
        R.film_transparent=False; c.type="PANO"; c.panorama_type="EQUIRECTANGULAR"; c.shift_y=0; cam.location=(.63,3.45,-.15); cam.rotation_euler=(rad(90),0,rad(180)); R.resolution_x,R.resolution_y=512,256; Y.samples=96
    if what=="z":
        R.film_transparent=True; Y.samples=1; Y.use_denoising=False; sc.view_layers[0].use_pass_z=True; R.image_settings.media_type="MULTI_LAYER_IMAGE"; R.image_settings.file_format="OPEN_EXR_MULTILAYER"; R.image_settings.color_depth="32"; shoot("z"); R.image_settings.media_type="IMAGE"; R.image_settings.file_format="OPEN_EXR"; R.image_settings.color_depth="16"; continue
    shoot(f"{what}-{kind}")
v=lambda p:[round(p.x,5),round(p.z,5),round(-p.y,5)]; J=things.json_live
json.dump(dict(knob=v(J["knob"][0]),fast=v(J["fast"][0]),slope=J["knob"][1],pot=v(J["pot"]),pan=v(J["pan"]),chop=v(J["chop"]),gas=v(J["gas"]),jars=[v(p) for p in J["jars"]],strip=dict(at=v(things.STRIP["at"]),w=things.STRIP["w"],h=things.STRIP["h"]),lid=v(things.LP),bell=v(things.BP)),open(OUT+"/spots.json","w"))
