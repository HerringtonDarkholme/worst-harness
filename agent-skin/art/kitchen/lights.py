# Light in three kinds, painted apart so that the browser can turn them: "warm" lamps, "cool" evening from the window, "fire" of ovens (burners are live).
from kit import *
WARM=[area("key_l",(-.75,2.05,1.15),.34,17,"#ffe2c2",(-.35,2.9,-.62)),area("key_r",(.95,2.0,1.15),.30,15,"#ffe0be",(.85,3.0,-.5)),area("room",(0,-.9,.9),2.6,13,"#fff0e0",(0,3,-.2)),area("ceil_w",(0,4.4,1.30),2.0,8,"#ffe0bc",(0,5.2,-1),"RECTANGLE",.5)]
COOL=[area("win",(1.70,5.75,.36),.9,70,"#7fa8ff",(.7,2.6,-.35),"RECTANGLE",1.3),area("sky_l",(-2.6,1.4,1.2),1.6,9,"#9ab8ff",(-.4,3.2,-.3))]
FIREL=[point("oven_l",((.0-.5)*WIDE*4.7,4.75,-.50),2.5,"#ff8a30",.1)]
sc.world=bpy.data.worlds.new("w"); sc.world.use_nodes=True; sc.world.node_tree.nodes["Background"].inputs[0].default_value=(*lin("#5a6478"),1); sc.world.node_tree.nodes["Background"].inputs[1].default_value=.10
import things  # the light of the two gas rings and the lamps by themselves: only the loading picture needs them (art/kitchen/loading.py)
for n in("pan","pot"): c=things.json_live[n]; [point("ring",(c[0]+.082*math.cos(a),c[1]+.082*math.sin(a),c[2]-.022),.16,"#4a86ff",.012) for a in[i*math.pi/4 for i in range(8)]]
KIND={"lampl":["key_l","pend_l"],"lampr":["key_r","pend_r"],"lampm":["room","ceil_w"],"ring":["ring"],"warm":["key_l","key_r","room","ceil_w","pend"],"cool":["win","sky_l"],"fire":["oven_l"]}; GLOWS={"lampl":["bulb"],"lampr":["bulb_r"],"warm":["bulb","bulb_r"],"cool":["sky"]+["house%d"%i for i in range(3)],"fire":["ovenfire","embers","housewin"]}
