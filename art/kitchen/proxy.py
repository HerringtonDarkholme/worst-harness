# Rough stand-ins for what the browser draws alive: only to judge the composition and the light.
from kit import *
import things
SK=plain("sk","#cf5f4c",.4,**{"Subsurface Weight":.3,"Subsurface Radius":(.05,.02,.01)}); BL=plain("bl","#1a1512",.05); WH=plain("wh","#f7f1e6",.1); HAT=plain("hatp","#f3ede0",.9)
def octo(p,s,m,arms,hat=1):
    obj("ph",lathe([(0,.50),(.10,.485),(.19,.40),(.215,.28),(.20,.17),(.165,.08),(.15,0),(.19,-.10),(.24,-.2),(0,-.2)],6,48),m,at=p,turn=(0,0,0)).scale=(s,s,s)
    for k in(-1,1): obj("pe",lathe([(0,.062),(.03,.054),(.055,.028),(.062,0),(.055,-.028),(.03,-.054),(0,-.062)],5,32),WH,at=p+V((k*.10,-.165,.24))*s).scale=(s,s,s); obj("pp",lathe([(0,.036),(.018,.031),(.033,.014),(.036,0),(.033,-.014),(.018,-.031),(0,-.036)],5,24),BL,at=p+V((k*.098,-.202,.24))*s).scale=(s,s,s)
    if hat: obj("pt",lathe([(0,.36),(.13,.35),(.18,.28),(.165,.20),(.135,.17),(.125,.10),(.13,0),(0,0)],6,48),HAT,at=p+V((0,0,.44))*s).scale=(s,s,s)
    for path in arms: obj("pa",tube([(q.x,q.y,0) and q for q in curve([V(a) for a in path],8)],lambda t:(.062-.042*t)*s,14),m)
C=at(.818,.52,3.72); W=-.62
J=things.json_live; x,y,z=C
octo(C-V((0,0,.07)),1.12,SK,[[(x-.10,y-.1,z-.05),(x-.30,y-.2,z-.05),(x-.42,y-.5,z-.02),(x-.36,y-.78,z-.10)],[(x-.12,y-.1,z-.1),(x-.4,y-.1,z-.2),(x-.55,y-.45,z-.17),(x-.50,y-.74,z-.20)],[(x+.05,y-.15,z-.1),(x+.1,y-.35,z-.05),(x+.06,y-.55,z-.05),(x-.02,y-.62,z-.18)],[(x+.1,y-.1,z-.05),(x+.33,y-.2,z-.05),(x+.40,y-.25,z+.2),(x+.27,y-.3,z+.33)],[(x+.1,y,z-.1),(x+.35,y-.1,z-.2),(x+.5,y-.3,z-.12),(x+.42,y-.5,z-.02)]])
for i,(u,c) in enumerate(((.147,"#5b7fb8"),(.352,"#d79a35"))): 
    q=at(u,.76,3.05); octo(q,.30,plain("mini%d"%i,c,.4),[[(q.x-.02,q.y,q.z-.02),(q.x-.08,q.y-.05,q.z),(q.x-.09,q.y-.1,q.z-.02)],[(q.x+.02,q.y,q.z-.02),(q.x+.08,q.y-.05,q.z+.01),(q.x+.09,q.y-.1,q.z-.0)]])
p=J["pan"]; obj("ppan",lathe([(0,0),(.09,0),(.115,.035),(.118,.036),(.110,.034),(.088,.005),(0,.004)],5,48),things.IRON,at=p); obj("phand",tube([p+V((-.10,-.03,.034)),p+V((-.24,-.12,.06))],.011,12),things.WALNUT)
obj("pdial",lathe([(0,.030),(.045,.030),(.052,.024),(.056,0),(0,0)],5,48),things.BLACK,at=J["knob"][0],turn=(J["knob"][1],0,0))
