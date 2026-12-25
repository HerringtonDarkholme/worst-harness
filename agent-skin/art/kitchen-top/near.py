# A thing with the pointer on it, or chosen with the keys: the warm lamp comes nearer to it, and it has come a few millimetres off the wood. Every thing is taken twice, as it is and so; near-sheet.py keeps only the
# difference of the light, and the browser lays that over whatever the picture shows there (near.js). The lamp lights this one thing and nothing else, so nothing beside it changes but its own shadow.
# The light comes from where the lamp hangs in the picture, at the upper left: then the folds throw the same shadows as before, only deeper.
# It comes up along the line of sight: so it stays where it is in the picture, and only its shadow moves.
from kit import *
import json, things
def of(name): return lambda o: o.get("group","")==name
def named(*p): return lambda o: o.name.startswith(p)
def beside(i):  # what belongs to the pan of a subagent: the same names twice, so the place tells
    x,y,r=PL.SAUCE[i]; mid=T((PL.SAUCE[0][0]+PL.SAUCE[1][0])/2,0).x; a,b=T(0,y-r-120).y,T(0,y+r+130).y; own=("sauce%d"%i,"tagpan%d"%i)
    def f(o):
        if o.name.startswith(own): return True
        if not o.name.startswith(("food","panhandle","handlehole","handleplate","string")): return False
        q=[o.matrix_basis@V(c) for c in o.bound_box]; m=sum(q,V((0,0,0)))/8; return b<m.y<a and (m.x<mid)==(i==0)
    return f
# name: what belongs to it, how far it comes up (units; 0: it is heavy or screwed down)
THINGS={"hat":(of("hat"),.024),"cloth":(of("cloth"),.022),"book":(of("book"),.014),"jar":(of("jar"),0),"bowls":(of("bowls"),0),"board":(of("board"),.005),"h5":(of("timer"),.010),"d7":(of("dabba"),.010),"back":(of("cover"),0),
    "allow":(of("bell"),.010),"deny":(of("lid"),.010),"pot":(named("pot","broth","carrotslice","leaf","context","platehook"),0),"pan0":(beside(0),0),"pan1":(beside(1),0),"knob":(named("dial","knob","effort"),0),"fast":(named("switch","fast"),0),"stop":(named("tap","pilot","stop"),0),
    "wait0":(named("wait0"),.012),"wait1":(named("wait1"),.012)}
LAMP={"hat":(.42,1.9,1.8),"cloth":(.26,2.6,1.3),"h5":(.42,1.7),"d7":(.42,1.5),"book":(.34,1.8),"wait0":(.34,2.2),"wait1":(.34,2.2),"pan0":(.50,1.3),"pan1":(.50,1.3),"jar":(.50,3.2),"bowls":(.50,4.5)}   # how low the lamp stands (a low one draws the folds), how strong it is: light things need more before one sees it
NOT={"pot":("potrimless","leafline"),"board":()}
FULL=("d7","wait0","wait1")
MOVES=("broth","carrotslice","leaf","knobbar","knobline","switchlever","switchknob","tapwing","chive","ring","timerhand")   # these stand differently every time: the browser's light is that of the place under them
def far(n,o): return n=="pot" and o.name.startswith(("potear","potfoot")) and seen(o.matrix_world@V(o.bound_box[0]))[1]>(PL.POT[1]+PL.SAUCE[0][1])/2+40   # the ears of the pan below have the same name
def members(n): return [o for o in col.objects if o.type=="MESH" and THINGS[n][0](o) and not far(n,o) and not o.name.startswith(NOT.get(n,("\0",)))]
def openings(n):  # what lies in a pot or a bowl is another thing every time, so it gets one even light and not the glint of the empty bottom: middle and half axes
    if n=="pot": x,y,a,b=LABELS["potrim"]; return [(x,y,a*.97,b*.97)]
    if n in("pan0","pan1"): x,y,a,b=LABELS["food"+n[3]]; return [(x,y,a,b)]
    if n=="bowls": return [(*seen(T(x,y)+V((0,0,.044))),r*.93,r*.93*FORE) for x,y,r in PL.NOW["BOWLS"]]
    return []
def light(O,n,box):  # near-<n>.png: how many times as bright every spot becomes, in the numbers of the screen. 128 as it was, 255 twice, 0 half. What changes by less than a hundredth and a half is the grain of the two pictures, not light
    def read(k): i=bpy.data.images.load(O+"/near-%s-%d.png"%(n,k)); i.colorspace_settings.name="Non-Color"; w,h=i.size; a=np.empty(w*h*i.channels,np.float32); i.pixels.foreach_get(a); a=a.reshape(h,w,i.channels)[:,:,:3].copy(); bpy.data.images.remove(i); return a
    a,b=read(0),read(1); x=np.log2((b+.02)/(a+.02)); x=np.sign(x)*np.maximum(0,np.abs(x)-.015); h,w=x.shape[:2]; e=np.minimum(np.minimum(np.arange(w),np.arange(w)[::-1])[None,:],np.minimum(np.arange(h),np.arange(h)[::-1])[:,None]); x*=np.clip(e/12,0,1)[:,:,None]   # it runs out before the edge of the cut
    X,Y_=np.meshgrid(box[0]+(np.arange(w)+.5)*(box[2]-box[0])/w,box[3]-(np.arange(h)+.5)*(box[3]-box[1])/h)
    for cx,cy,ra,rb in openings(n): d=np.hypot((X-cx)/ra,(Y_-cy)/rb); k=np.clip((1.0-d)/.08,0,1)[:,:,None]; x=x*(1-k)+k*np.clip(x[d<.9].mean(0),.10,.30)
    o=np.ones((h,w,4),np.float32); o[:,:,:3]=(128+127*np.clip(x,-1,1))/255; i=bpy.data.images.new("near",w,h); i.colorspace_settings.name="Non-Color"; i.pixels.foreach_set(o.ravel()); i.filepath_raw=O+"/near-%s.png"%n; i.file_format="PNG"; i.save(); bpy.data.images.remove(i)
def shoot(shot,O,which,state):
    old=O+"/near.json"; boxes={}
    if os.environ.get("AGAIN"):   # only the lights once more, from pictures that are there
        for n,b in json.load(open(old)).items(): light(O,n,b)
        return {}
    for n in which or THINGS:
        state(n in FULL)   # pots, pans and bowls without what is in them: that is another thing every time
        for o in col.objects:
            if o.name.startswith(MOVES) and not o.name.startswith("leafline"): o.hide_render=True
        obs=[o for o in members(n) if not o.hide_render]; assert obs,n; dg=bpy.context.evaluated_depsgraph_get(); q=[o.matrix_world@V(c) for o in obs for c in o.bound_box]; s=[seen(p) for p in q]
        x0,x1,y0,y1=min(p[0] for p in s),max(p[0] for p in s),min(p[1] for p in s),max(p[1] for p in s); m=sum(q,V((0,0,0)))/len(q); size=max(x1-x0,y1-y0)/PPU; top=max(p.z for p in q); up=THINGS[n][1]
        e=(26,26,70,60) if up else (14,14,14,14); box=[math.floor(x0-e[0]),math.floor(y0-e[1]),math.ceil(x1+e[2]),math.ceil(y1+e[3])]; box=[max(-PL.BX,box[0]),max(-PL.BY,box[1]),min(PL.PW+PL.BX,box[2]),min(PL.PH+PL.BY,box[3])]; boxes[n]=box
        shot(O+"/near-%s-0"%n,box)
        far=max(.34,size*1.05); low,much,off=(*LAMP.get(n,(.50,1)),1)[:3]; far*=off; d=T(*PL.NOW["LAMP"])-m; d.z=0; d.normalize(); at=V((m.x,m.y,top*.6))+d*far*1.05+V((0,0,far*low)); l=area("nearlamp",at,far*.22,POWER*much*far*far,"#ffd89c",(m.x,m.y,top*.5),"DISK"); c=bpy.data.collections.new("near-"+n); l.light_linking.receiver_collection=c
        for o in obs: c.objects.link(o)
        home={}
        if up:
            roots={o.parent or o for o in obs} if all(o.parent for o in obs) else set(obs); k=up/EYE.z; go=Matrix.Translation(V(((EYE.x-m.x)*k,(EYE.y-m.y)*k,up)))@Matrix.Translation(m)@Matrix.Scale(1-k,4)@Matrix.Translation(-m)   # nearer to the eye it would also look larger by a hair, and a line would be left all round it
            for o in roots: home[o]=o.matrix_world.copy(); o.matrix_world=go@home[o]
        bpy.context.view_layer.update(); shot(O+"/near-%s-1"%n,box)
        for o,p in home.items(): o.matrix_world=p
        light(O,n,box); bpy.data.objects.remove(l); bpy.context.view_layer.update()
    return boxes
POWER=float(os.environ.get("NEAR","26"))
