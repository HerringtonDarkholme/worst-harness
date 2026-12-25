# One picture:   render.sh shoot.py out=/abs/name [w=1152] [n=24] [crop=x0,y0,x1,y1 in picture points] [only=pot,wood] [hide=slip,...] [ev=0] [state=full|rest] [pot=0..1]
# All layers:    render.sh shoot.py parts=/abs/folder w=4016 n=100       (all.sh puts them together: sheet.py)
#   rest.png  everything cold, empty and off     full.png  everything on: the browser takes only the places in PARTS from it (places.py)
#   board-0.png  the empty board     board-b.png  with the bunch of chives     board-1..6.png  with more and more of what is cut     carry-b.png, carry-p.png  bunch and pile alone, on nothing: an arm carries them
#   card.png  the menu card alone, on nothing (card.py)        cover.png  the menu closed (cover.py)        what=card,boards: card.png lies open in its boards
#   near-*.png  a thing as it is and with the lamp near to it (near.py)
#   pot-00..20.png  the stock pot in steps of 5 percent        knob-00..24.png  the knob in steps of 10 degrees
import sys,os; sys.dont_write_bytecode=True; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import time,json
A=dict(x.split("=") for x in sys.argv[sys.argv.index("--")+1:]); t0=time.time(); ONLY=[q for q in A.get("only","").split(",") if q]; HIDE=[q for q in A.get("hide","").split(",") if q]; HERE=os.path.dirname(os.path.abspath(__file__))
import table, light, things, hob; grown(); light.link()
_f=os.path.join(HERE,'labels-%s.json'%PL.SHAPE); _old=json.load(open(_f)) if os.path.exists(_f) else {}   # the relief is only made with RELIEF=...: its height stays as it was
if not ONLY: json.dump({**{k:v for k,v in _old.items() if k=='relief'},**LABELS},open(_f,'w'))
print("INFO built %.0f s, %d objects"%(time.time()-t0,len(sc.objects)),flush=True)
c=bpy.data.cameras.new("eye"); cam=bpy.data.objects.new("eye",c); col.objects.link(cam); sc.camera=cam; cam.location=EYE; c.clip_start=.5; c.clip_end=60; c.sensor_fit="HORIZONTAL"; c.sensor_width=36
GW,GH=PL.PW+2*PL.BX,PL.PH+2*PL.BY; c.lens=36*EYE.z*PPU/GW; c.shift_x=-EYE.x*PPU/GW; c.shift_y=-EYE.y*PPU/GW   # with the margin of wood
R=sc.render; R.resolution_x=int(A.get("w","1152")); R.resolution_y=round(R.resolution_x*GH/GW); R.pixel_aspect_y=1/FORE; R.engine="CYCLES"; Y=sc.cycles
# on the processor, in tiles: the graphics chip took 9.7 GB of the shared memory. DEVICE=gpu only when the computer is free
import os
if os.environ.get("DEVICE")=="gpu": pr=bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type="METAL"; pr.get_devices(); [setattr(d,"use",d.type=="METAL") for d in pr.devices]; Y.device="GPU"
else: Y.device="CPU"
R.use_persistent_data=False; Y.use_auto_tile=True; Y.tile_size=1024; Y.denoising_use_gpu=False
Y.samples=int(A.get("n","24")); Y.use_adaptive_sampling=True; Y.adaptive_threshold=float(A.get("th",".02")); sc.view_layers[0].cycles.denoising_store_passes=False; Y.denoising_prefilter="ACCURATE"; Y.denoising_input_passes="RGB_ALBEDO_NORMAL"; Y.use_denoising=True; Y.max_bounces=7; Y.transparent_max_bounces=10; Y.caustics_reflective=Y.caustics_refractive=False; Y.sample_clamp_indirect=4
W_=sc.view_settings; W_.view_transform="Khronos PBR Neutral"; W_.look="None"; W_.exposure=float(A.get("ev","0")); R.image_settings.file_format="PNG"
FOOD=("food","flame","p.","dice","lentil","pepper","pea.","pea","bed","oil","spice","ring","wait","flamelight","flametip"); KEEP=("p.none",)
def turn(o,axis,a,at): o.matrix_basis=Matrix.Translation(at)@Matrix.Rotation(a,4,axis)@Matrix.Translation(-at)@Matrix([list(q) for q in o["home"]])
def state(on):  # rest: nothing cooks, bowls and tins are empty, the switch is down, the tap is closed
    for o in col.objects:
        if o.name.startswith(FOOD) and not o.name.startswith(KEEP): o.hide_render=not on
        if o.name.startswith("timerhand"): o.hide_render=True     # the browser turns it
        if "home" not in o and o.name.startswith(("switchlever","switchknob","tapwing","knobbar","knobline")): o["home"]=[list(q) for q in o.matrix_basis]
        if o.name.startswith("switch") and "home" in o: turn(o,"X",0 if on else rad(52),S(*PL.SWITCH,.056))
        if o.name.startswith("tapwing"): turn(o,"Z",0 if on else rad(90),T(*PL.TAP[:2],.038))
def shot(out,crop=None):
    R.use_border=R.use_crop_to_border=bool(crop)
    if crop: x0,y0,x1,y1=crop; R.border_min_x,R.border_max_x,R.border_min_y,R.border_max_y=(x0+PL.BX)/GW,(x1+PL.BX)/GW,1-(y1+PL.BY)/GH,1-(y0+PL.BY)/GH
    R.filepath=out+".png"; t=time.time(); bpy.ops.render.render(write_still=True); print("SHOT",out,"%.0f s"%(time.time()-t),flush=True)
bpy.context.view_layer.update()

if "parts" in A:
    O=A["parts"]; os.makedirs(O,exist_ok=True); bpy.context.view_layer.update(); what=A.get("what","rest,full,pot,knob").split(",")
    state(False)
    if "rest" in what: shot(O+"/rest")
    BOX=[[float(q) for q in b.split(",")] for b in A.get("patch","").split("+") if b]     # patch=x0,y0,x1,y1+...: only these places of rest and full anew, all.sh lays them into the old pictures
    for i,b in enumerate(BOX): shot(O+"/rest-patch%d"%i,b)
    state(True)
    if "full" in what: shot(O+"/full")
    for i,b in enumerate(BOX): shot(O+"/full-patch%d"%i,b)
    if "pot" in what:
        Y.samples=max(32,int(A["n"])*2//3)
        for i in range(21): hob.stock(i/20); shot(O+"/pot-%02d"%i,PL.NOW["POTBOX"])
        hob.stock(.63)
    if "board" in what:
        rings=[o for o in col.objects if o.name.startswith("ring")]; bunch=[o for o in col.objects if o.name.startswith("chive")]; box=PL.NOW["BOARDBOX"]; full=(30,62,98,136,174,len(rings))
        def show(b,n): [setattr(o,"hide_render",not b) for o in bunch]; [setattr(o,"hide_render",i>=n) for i,o in enumerate(rings)]
        for name,b,n in [("0",0,0),("b",1,0)]+[(str(i+1),0,n) for i,n in enumerate(full)]: show(b,n); shot(O+"/board-"+name,box)
        if PL.SHAPE=="tall":
            R.film_transparent=True; R.image_settings.color_mode="RGBA"; back=[o for o in col.objects if o.type=="MESH" and o not in rings and o not in bunch]
            for o in back: o.visible_camera=False
            show(1,0); shot(O+"/carry-b",box); show(0,999); shot(O+"/carry-p",box); R.film_transparent=False; R.image_settings.color_mode="RGB"
            for o in back: o.visible_camera=True
        show(1,999)
    if "card" in what:
        import card
        if "boards" in what: import cover; cover.opened()
        bpy.context.view_layer.update(); R.film_transparent=True; R.image_settings.color_mode="RGBA"; back=[o for o in col.objects if o.type=="MESH" and not o.name.startswith("menu")]
        for o in back: o.visible_camera=False
        shot(O+"/card",PL.NOW["CARDBOX"]); R.film_transparent=False; R.image_settings.color_mode="RGB"
        for o in col.objects:
            if o.name.startswith("menu"): o.hide_render=True
            o.visible_camera=True
    if "small" in what: import cover; cover.small(*[float(q) for q in A["at"].split(",")]); state(False); shot(O+"/small",[float(q) for q in A["crop"].split(",")]); sys.exit()   # at=x,y,size,degrees: how the closed menu would look on the wood
    if "cover" in what:
        import cover; cover.closed(); bpy.context.view_layer.update(); R.film_transparent=True; R.image_settings.color_mode="RGBA"
        for o in col.objects:
            if o.type=="MESH" and not o.name.startswith("menu"): o.visible_camera=False
        shot(O+"/cover",cover.BOX); sys.exit()   # alone: it hides things and leaves them so
    if "near" in what: import near; b=near.shoot(shot,O,[q for q in A.get("things","").split(",") if q],state); f=O+"/near.json"; old=json.load(open(f)) if os.path.exists(f) else {}; old.update(b); json.dump(old,open(f,"w")); sys.exit()   # alone: it hides things and leaves them so; near-sheet.py makes the sheet
    if "berry" in what: import berry; berry.shoot(shot,O,tuple(A.get("pieces","berry,note,way").split(",")),A.get("quick","")); sys.exit()   # alone: it hides things and leaves them so; berry-sheet.py makes the sheet
    if "knob" in what:
        state(False)
        for i in range(25):
            for o in col.objects:
                if o.name.startswith(("knobbar","knobline")): turn(o,"Z",rad(210-10*i)-rad(30),S(*PL.KNOB[:2],things.PH_))
            shot(O+"/knob-%02d"%i,PL.NOW["KNOBBOX"])
else:
    state(A.get("state","full")=="full"); hob.stock(float(A.get("pot",".63")))
    for o in col.objects:
        if o.type=="MESH" and ((ONLY and not any(o.name.startswith(q) for q in ONLY)) or any(o.name.startswith(q) for q in HIDE)): o.hide_render=True
    shot(A["out"],tuple(map(float,A["crop"].split(","))) if "crop" in A else None)
