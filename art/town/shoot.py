# One picture (layer=fore: the table with an empty background; layer=room: only the room):  render.sh shoot.py out=/abs/name [w=1152] [n=24] [board=black|cream] [grass=1] [crop=x0,y0,x1,y1 in picture points] [ev=0]     writes name.exr, name.png, spots.json beside it
import sys,os; sys.dont_write_bytecode=True; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import time,json
A=dict(x.split("=") for x in sys.argv[sys.argv.index("--")+1:]); OUT=A["out"]; t0=time.time()
import land, houses as H, trains as T, board as B, front, room
land.build(A.get("grass","1")=="1"); H.town(); H.green(); T.trains(float(A.get("train","4.1"))); T.signal(); B.build(land.TREES); front.build(); room.room(); room.light([o for o in col.objects if o.type=="MESH" and o.name.startswith(("board","slate","timetable","ttflaps","sign.folder","sign.branch","sign.cost","sign.menu"))]); import morning; morning.light(A.get("day","morning")); print("INFO built %.0f s, %d objects"%(time.time()-t0,len(sc.objects)),flush=True)
import age; age.apply() if A.get("age","1")=="1" else None   # the desk has been in use for ninety years
if A.get("day")=="night": import night; night.light(float(A.get("lamps","1")))
if A.get("lantern"): import lantern; lantern.add()   # the left tunnel by lantern light
LAY=A.get("layer","all"); ROOM=("wall","window","floor","outside")
for o in col.objects:
    if LAY!="all" and o.type=="MESH" and (o.name.split(".")[0].rstrip("0123456789") in ROOM)!=(LAY=="room"): o.visible_camera=False
HIDE=[q for q in A.get("hide","").split(",") if q]
for o in col.objects:
    if o.type in("MESH","META") and any(o.name.startswith(q) for q in HIDE): o.hide_render=True
if A.get("flat"):   # the cards become one flat wall: white print (flat=ink) or bare card (flat=card). What is left is only the light that falls there
    import casing as K; INK=plain("ink","#ffffff",.55); INK.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value=0; mm=INK if A["flat"]=="ink" else K.FLAP; on=bpy.data.collections["cardlight"]
    for nme,(x0,y0,x1,y1) in(("flatboard",(480,234,2976,1206)),("flatrow",(PL.TOOL[0],PL.TOOL[1]+2,PL.TOOL[2],PL.TOOL[3]-2)),("flattasks",(PL.TX[0]-6,PL.TX[1]-2,PL.TX[2]+4,PL.TX[1]+PL.TROWS*PL.TPITCH))): a,b=K.P(x0,y0,.06),K.P(x1,y1,.06); o=raw(nme,[(a.x,b.y,.06),(b.x,b.y,.06),(b.x,a.y,.06),(a.x,a.y,.06)],[(0,1,2,3)],mm); o.matrix_world=K.F0; on.objects.link(o); bpy.data.collections["nosun"].objects.link(o); [setattr(q.light_linking,"link_state","EXCLUDE") for q in bpy.data.collections["nosun"].collection_objects]
    if A["flat"]=="ink":
        for o in col.objects:
            if o.type=="MESH":
                for q in o.material_slots:
                    if q.material and q.material.name.split(".")[0] in("darkenamel","paper","modelgreen","plate"): q.material=INK
c=bpy.data.cameras.new("eye"); cam=bpy.data.objects.new("eye",c); col.objects.link(cam); sc.camera=cam; cam.matrix_world=Matrix.Translation(EYE)@Matrix((RIGHT,UP,-LOOK)).transposed().to_4x4(); c.clip_start=.5; c.clip_end=200; c.sensor_fit="HORIZONTAL"; c.sensor_width=36
GX,GY,GW,GH=(PL.WIDE if A.get("wide") else (0,0,PW,PH)); c.lens=36*FPX/GW; c.shift_x=(GX+GW/2-CX)/GW; c.shift_y=-(GY+GH/2-CY)/GW
R=sc.render; W=int(A.get("w","1152")); R.resolution_x=W; R.resolution_y=round(W*GH/GW); R.engine="CYCLES"; Y=sc.cycles; Y.device="CPU"; Y.use_auto_tile=True; Y.tile_size=1024; Y.denoising_use_gpu=False
Y.samples=int(A.get("n","24")); Y.use_adaptive_sampling=True; Y.adaptive_threshold=.02; Y.use_denoising=True; Y.max_bounces=7; Y.volume_bounces=3; Y.transparent_max_bounces=12; Y.caustics_reflective=Y.caustics_refractive=False; Y.sample_clamp_indirect=5; R.film_transparent=LAY=="fore"
if "crop" in A: x0,y0,x1,y1=map(float,A["crop"].split(",")); R.use_border=True; R.use_crop_to_border=True; R.border_min_x,R.border_max_x,R.border_min_y,R.border_max_y=(x0-GX)/GW,(x1-GX)/GW,1-(y1-GY)/GH,1-(y0-GY)/GH
V_=sc.view_settings; V_.view_transform="AgX"; V_.look="AgX - Medium High Contrast"; V_.exposure=float(A.get("ev","0")); sc.view_layers[0].use_pass_z=True
json.dump({k:[round(q,1) for q in v] for k,v in SPOTS.items()},open(os.path.join(os.path.dirname(OUT),"spots.json"),"w"),indent=0)
if LAY=="depth":   # how far every point is from the eye, 28 to 48 dm: black to white, 16 bit. For the softness of the far hills and for trains that go behind houses
    n=N("depth"); q=n.add("CameraData").outputs["View Z Depth"]; n.done((0,0,0),1,0,None,**{"Emission Color":n.ramp(n.math("DIVIDE",n.math("SUBTRACT",q,28),20),(0,0),(1,1)),"Emission Strength":1.0}); n.p.inputs["Specular IOR Level"].default_value=0; sc.view_layers[0].material_override=n.m
    for o in col.objects:
        if o.name.startswith(("steam","smoke")): o.hide_render=True
    V_.view_transform="Raw"; V_.look="None"; V_.exposure=0; Y.use_denoising=False; Y.samples=min(Y.samples,8); R.image_settings.color_depth="16"
if A.get("folk"): import folk; folk.run(A["folk"],R); sys.exit(0)
if A.get("poses"): import poses; R.image_settings.file_format="PNG"; poses.run(A["poses"],R,GX,GY,GW,GH,A.get("only")); sys.exit(0)
R.image_settings.file_format="PNG"; R.filepath=OUT+".png"; t=time.time(); bpy.ops.render.render(write_still=True); print("SHOT",OUT,"%.0f s"%(time.time()-t))
