# Evening: a brass lamp hangs over the upper left corner. Its pool is warm and strong there and runs out over the paper; the room gives a soft cream light back; a last trace of blue comes from the right.
from kit import *
def lamp(name,p,to,size,power,color,sy=None): o=area(name,p,size,power,color,to,"DISK",sy); return o
X0=T(0,0)
KEY=lamp("key",(X0.x-.35,X0.y+.55,2.9),(.05,-.10,0),.75,142,"#ffe9cc")
WIDE_=lamp("wide",(-.7,-2.6,3.9),(0,-.1,0),2.6,96,"#fff0de"); WIDE_.visible_glossy=False   # from behind the cook: it lights the fronts
LX,LY=PL.NOW["LAMP"]
def pool():  # the lamp that is seen: a cone of light under its shade
    l=bpy.data.lights.new("pool","SPOT"); l.energy=26; l.color=lin("#ffc472"); l.spot_size=rad(150); l.spot_blend=1; l.shadow_soft_size=.05; o=bpy.data.objects.new("pool",l); p=S(LX+30,LY+52,.46); o.location=p; o.rotation_euler=(V((p.x+.35,p.y-.45,0))-p).to_track_quat("-Z","Y").to_euler(); col.objects.link(o); return o
POOL=pool()
GLOW=point("glow",T(LX+110,LY+100,.32),11,"#fff04a",.10); GLOW.visible_glossy=False   # golden and near: the wood beside the lamp, soon lost
DUSK=lamp("dusk",(3.4,-1.6,2.3),(.6,0,0),1.5,9,"#9ab0ff"); DUSK.visible_glossy=False
FAR=lamp("right",(1.75,.9,3.4),(1.45,-.1,0),1.5,46,"#ffe2be"); FAR.visible_glossy=False   # the far side of the worktop, or it sinks into the dark
CARD=lamp("card",(.3,3.6,4.2),(.2,.2,0),4.4,42,"#ffe9cf"); CARD.visible_diffuse=False   # the cream ceiling, only as a reflection in metal and enamel
lamp("strip",(.9,3.4,1.3),(.6,.2,0),1.8,16,"#ffd9b0",.35)   # a long, low light at the back: it draws edges on enamel, copper and skin
w=sc.world=bpy.data.worlds.new("w"); w.use_nodes=True; b=w.node_tree.nodes["Background"]; b.inputs[0].default_value=(*lin("#8a6a50"),1); b.inputs[1].default_value=.30
def link():  # after everything is built: the lamp in view is so near to these that it would burn them out
    c=bpy.data.collections.new("withoutpool"); POOL.light_linking.receiver_collection=c; GLOW.light_linking.receiver_collection=c; q=[o for o in col.objects if o.name.startswith(("thyme","lamp"))]; assert q; [c.objects.link(o) for o in q]
    for k in c.collection_objects: k.light_linking.link_state="EXCLUDE"
