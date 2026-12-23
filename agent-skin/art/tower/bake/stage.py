# Builds the whole study once and saves it, prepared for the bake:  Blender -b --python stage.py -- <work folder>
#   tower.blend  the scene, with things that move apart from each other cut into their own objects, and each part marked with
#                o["layer"]: "back" (keeps still, lies in the plate), "real" (lit in the browser), "none", or the name of its cut-out.
#   world.json   what the browser draws alive in the valley: windows, flames, chimneys, towers, roads
import sys, os, json, zlib; sys.dont_write_bytecode=True; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT=sys.argv[sys.argv.index("--")+1]; os.makedirs(OUT,exist_ok=True)
from kit import *
import numpy as np
had={}
import room; had["room"]=set(o.name for o in sc.objects)
import desk; had["desk"]=set(o.name for o in sc.objects)-had["room"]
import company; had["company"]=set(o.name for o in sc.objects)-had["room"]-had["desk"]
import valley; had["valley"]=set(o.name for o in sc.objects)-had["room"]-had["desk"]-had["company"]
import light
dg=bpy.context.evaluated_depsgraph_get(); O=sc.objects
def solid(o):  # its modifiers become its mesh
    if o.modifiers: me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data=me
    return o
def loose(me):  # number of the connected piece for each polygon
    p=list(range(len(me.vertices)))
    def root(i):
        while p[i]!=i: p[i]=p[p[i]]; i=p[i]
        return i
    for e in me.edges: a,b=root(e.vertices[0]),root(e.vertices[1]); p[a]=b
    return [root(f.vertices[0]) for f in me.polygons]
def cut(name,rule):  # rule(material name, centre of the connected piece in object space) -> new name, or None to stay
    o=solid(O[name]); me=o.data; mats=[m.name for m in me.materials]; k=loose(me); c={}
    for f,i in zip(me.polygons,k): s=c.setdefault((i,f.material_index),[V((0,0,0)),0.]); s[0]+=f.center*f.area; s[1]+=f.area
    to={q:rule(mats[q[1]],s[0]/max(s[1],1e-12)) for q,s in c.items()}; tag=[to[(i,f.material_index)] for f,i in zip(me.polygons,k)]; made=[]
    for new in sorted({t for t in tag if t})+[None]:
        bm=bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[f for f,t in zip(list(bm.faces),tag) if t!=new],context="FACES"); m=me.copy(); bm.to_mesh(m); bm.free()
        if new: q=o.copy(); q.data=m; q.name=new; col.objects.link(q); made.append(q)
        else: last=m
    o.data=last; bpy.context.view_layer.update(); return made
cut("flask_large",lambda m,c:"flask_large_glass" if m=="blown" else None); cut("flask_small",lambda m,c:"flask_small_glass" if m=="blown" else None)
cut("glass_fast",lambda m,c:"glass_fast_bulb" if m=="bulb" else ("sand_low" if c.z<.026 else "sand_fall" if c.z<.042 else "sand_top") if m=="sand" else None)
H=.236; cut("candle",lambda m,c:"nail_%d"%(1+round((c.z/H-.155)/.165)) if m in("old_brass","mark_line") else None)
cut("letters",lambda m,c:"letters_twine" if m=="twine" else "letter_%d"%(1+min(3,int((c.z-.0002)/.005))) if m!="letter_wax" else "letter_4")
n_=[0]
def coin(m,c):
    if m=="coin": n_[0]+=1; return "coin_%d"%n_[0]
cut("scale_pan_r",coin); cut("bellows",lambda m,c:"bellows_lung" if m=="bellows_leather" else None)
# ---- which cut-out each thing belongs to. Order does not matter; what overlaps is rendered in different rounds
part=lambda n:next((p for p,s in had.items() if n in s),"made")
SETS={"cat":("cat","cat_coat","cat_whiskers"),"cat_books":("cat_book_high","cat_book_low"),"bellows":("bellows","bellows_rest"),"staff":("staff","staff_holder"),"duck":("duck","duck_snow")}
SOLO=("candle_dish","candle","bowl","scale","scale_beam","scale_pan_l","scale_pan_r","glass_fast","glass_fast_bulb","sand_low","sand_fall","sand_top","letters_stone","letters_twine","quill","flask_large","flask_large_glass","flask_small","flask_small_glass","btn_","seal_deny","seal_allow","ring_stand","ring_mode","brazier","brazier_coals","bellows_lung","bellows_top","minion_board","key_1","key_2","key_3","key_4","key_5","key_6","key_7","key_8","nail_","letter_","coin_")
REAL=("arm_","leg_","body_","head_","eyes_","minion_1","minion_2","minion_3","minion_4","minion_5","minion_6","gem","bowl_water","mana_large","mana_small"); NONE=("flame_","letters","floor"); of=lambda n,l:any(n.startswith(p) if p.endswith("_") else n==p for p in l)
lamp_=[o for o in O if o.type=="MESH" and (o.name.startswith(("chain","lamp_iron")) or (o.name.startswith(("candle_wax","wick")) and sum(((o.matrix_world@V(b)).x for b in o.bound_box))/8 > -1.6 and sum(((o.matrix_world@V(b)).x for b in o.bound_box))/8 < -1.2))]
for o in O:
    n=o.name; k="back"
    if o in lamp_: k="hanging_lamp"
    elif part(n)=="valley": k="valley"
    elif o.type!="MESH": k="none"
    elif n.startswith(("key_rack","key_hook")): k="key_rack"
    elif of(n,REAL): k="real"
    elif of(n,NONE): k="none"
    else: k=next((s for s,l in SETS.items() if n in l),None) or (n if of(n,SOLO) else "back")
    o["layer"]=k
# ---- the ring dial, seen at each of its five notches
r=O["ring_mode"]; r["layer"]="ring_mode@0"
for i in range(1,5): q=r.copy(); q.name="ring_mode@%d"%i; q["layer"]=q.name; q.matrix_world=r.matrix_world@Matrix.Rotation(rad(72*i),4,"Z"); q.hide_render=True; col.objects.link(q)
# ---- the wax must not glow in its cut-out: the browser lets the glow follow the flame down
for n in bpy.data.materials["tallow"].node_tree.nodes:
    if n.type=="MAP_RANGE": n.inputs[1].default_value=10; n.inputs[2].default_value=11
bpy.context.view_layer.update()
from collections import Counter; print("LAYERS",dict(Counter(o["layer"] for o in O)))
# ---------------------------------------------------------------- the living valley, as numbers
B=lambda v:[round(float(q),3) for q in v]; dg=bpy.context.evaluated_depsgraph_get(); hide=[O[n] for n in("sky","smoke","mist","glow","window_1","window_2","window_3")]+[o for o in O if o["layer"]!="valley"]; was=[(o,o.hide_viewport) for o in hide]
for o in hide: o.hide_viewport=True
dg.update(); W=[]; tan=lambda p:(p.x/p.y,(p.z-EYE.z)/p.y); near=lambda t:abs(t[0])<.80 and -.27<t[1]<.55
for o in O:
    if o["layer"]!="valley" or o.type!="MESH" or not any(m and m.name=="windows" for m in o.data.materials): continue
    me=o.data; gi=[m.name for m in me.materials].index("windows"); a=me.attributes["win"].data; M=o.matrix_world; r=(zlib.crc32(o.name.encode())%997)/997
    for f in me.polygons:
        if f.material_index!=gi: continue
        P=[M@me.vertices[i].co for i in f.vertices]; c=sum(P,V())/4; n=(M.to_3x3()@f.normal).normalized()
        if n.dot(EYE-c)<=0 or not near(tan(c)): continue
        free=0
        for p in [c]+[c+(q-c)*.7 for q in P]: d=(p+n*.12)-EYE; hit=sc.ray_cast(dg,EYE,d.normalized(),distance=max(1,d.length-.25)); free+=not hit[0]
        if free>=3: W.append(B(P[0])+B(P[1])+B(P[2])+[round(a[f.index].value,3),round(r,3)])
def seen(p): d=V(p)-EYE; return near(tan(V(p))) and not sc.ray_cast(dg,EYE,d.normalized(),distance=d.length-1.5)[0]
level=valley.level; chim=[B((x,y,z+valley.KINDS[int(k)%12][2]*q+6.5*q)) for x,y,z,a,k,q in valley.HOUSES]; chim=[c for c in chim if seen(c)]
road=[B((x,y,level(x,y)+.2)) for x,y,_ in valley.MAIN]
B4=lambda v:[round(float(q),5) for q in v]; LEFT=desk.sheetover(-1,.0040,-.0004,.0013,4,.0165,.0032); FLASK=[(.020,.0010),(.036,.0040),(.0475,.0140),(.0525,.0300),(.0515,.0460),(.0440,.0620),(.0310,.0760),(.0190,.0860),(.0145,.0960),(.0138,.1130)]  # the glass, from desk.py
def way(pts,n=12): return [B((x,y,level(x,y)+.3)) for x,y,_ in valley.poly([(a,b,0) for a,b in pts],n)]
S=valley.S; march=way([(-330,1010),(-210,960),(-90,935),(-20,905),(60,930),(170,985),(300,1010),(420,1040)]); pass_=way([S(120,0,1010)[:2],S(200,0,1080)[:2],S(280,0,1130)[:2],S(350,0,1180)[:2]])
json.dump(dict(windows=W,glow=[B(c)+[r,s]+B(k) for c,r,s,k in valley.HALOS],chimneys=chim,road=road,march=march,ridge=pass_,towers=[B(t[:3]) for t in valley.TOWERS],
  tops=[B(O[n].matrix_world@V((0,0,max(v.co.z for v in O[n].data.vertices)))) for n in("far_tower_1","far_tower_2","far_tower_3","keep","temple")],
  eyes=[B(O["beast_eye_%d"%i].matrix_world.translation) for i in(1,2)],sessions=[B(O["window_%d"%i].matrix_world.translation)+[O["window_%d"%i].rotation_euler.z] for i in(1,2,3)],
  # a leaf of the book, by distance from the fold (across) and from the front (up): as it lies on the right, and on the left
  leaf=dict(nu=16,nv=10,right=[B4(desk.on_page(i/16,j/10)) for j in range(11) for i in range(17)],left=[B4(desk.BF@(LEFT(1-i/16,j/10)+V((0,0,.0004)))) for j in range(11) for i in range(17)]),
  flasks={t:dict(r=[[round(r*s,5),round(z*s,5)] for r,z in FLASK],at=[x,y,DESK_Z+.013*s],full=.092*s,rest=l,wobble=k) for t,x,y,s,l,k in(("large",.632,1.262,1.,.74,1),("small",.785,1.218,.76,.52,2))},
  lights={o.name:B(o.matrix_world.translation) for o in O if o.type=="LIGHT" and o["layer"]!="valley"}),open(OUT+"/world.json","w"),separators=(",",":"))
print("WORLD windows",len(W),"chimneys",len(chim),"glows",len(valley.HALOS))
for o,h in was: o.hide_viewport=h
for im in bpy.data.images:
    if im.has_data and not im.packed_file: im.pack()
bpy.ops.wm.save_as_mainfile(filepath=OUT+"/tower.blend")
