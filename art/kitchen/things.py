# What stands on worktop and pass. Layers: "front" is painted into the picture; "lid", "bell", "potlid" are painted apart, because they move.
from front import *
have0=have()
# ---- stock pot: enamel, a copper band, a glass strip for the level
pb=json_live["pot"]; POTR=.098; h=.205
POTE=enamel("potenamel","#1f5c5a",.15,chips="#1b1b1a"); obj("pot",lathe([(0,0),(.080,0),(.092,.006),(POTR,.022),(POTR,h-.01),(POTR+.004,h-.004),(POTR+.005,h),(POTR,h+.002),(POTR-.005,h-.004),(POTR-.006,.02),(0,.014)],5,80),POTE,at=pb)
for z in(.030,h-.026): obj("band",lathe([(POTR-.002,-.005),(POTR+.0025,-.004),(POTR+.0025,.004),(POTR-.002,.005)],2,80),COPPER,at=pb+V((0,0,z)))
for k in(-1,1): obj("ear",tube([(k*(POTR-.002),0,h-.058),(k*(POTR+.020),0,h-.056),(k*(POTR+.026),0,h-.042),(k*(POTR+.020),0,h-.030),(k*(POTR-.002),0,h-.028)],.0062,14),COPPER,at=pb+V((0,-.02,0)),turn=(0,0,rad(k*0)))
g0=pb+V((0,-POTR-.001,h*.5)); obj("gframe",box(.052,.012,h*.80),COPPER,.006,4,at=g0); obj("gback",box(.036,.0135,h*.70),plain("gback","#0c1414",.12),.004,3,at=g0+V((0,-.0005,0)))
STRIP=dict(at=g0+V((0,-.0078,0)),w=.034,h=h*.67)
pl=obj("potlid",lathe([(0,.030),(.03,.029),(.07,.020),(POTR-.004,.006),(POTR+.006,.002),(POTR+.007,-.002),(POTR+.002,-.003),(0,-.003)],5,80),POTE,at=pb+V((0,0,h+.002))); pl["layer"]="potlid"; o=obj("potknob",lathe([(0,.036),(.010,.035),(.017,.028),(.015,.018),(.007,.010),(.008,0)],5,32),COPPER,at=pb+V((0,0,h+.030))); o["layer"]="potlid"
# ---- the lid (Deny) and the bell (Allow)
LP=V(((.236-.5)*WIDE*2.41,2.41,PZ)); LR=.108
o=obj("lid",lathe([(0,.034),(.03,.033),(.07,.025),(.095,.012),(LR-.004,.006),(LR,.004),(LR,.0008),(LR-.004,0),(0,.001)],6,96),RED,at=LP); o["layer"]="lid"; o=obj("lidrim",lathe([(LR-.003,.0055),(LR+.0012,.0045),(LR+.0012,.0008),(LR-.003,0)],3,96),STEEL,at=LP); o["layer"]="lid"
o=obj("lidknob",lathe([(0,.030),(.012,.029),(.020,.022),(.018,.013),(.008,.007),(.011,0)],6,48),BRASS,at=LP+V((0,0,.033))); o["layer"]="lid"
GREEN=enamel("green","#1f6b43",.13); BP=V(((.768-.5)*WIDE*2.41,2.41,PZ))
for name,prof,m,z in(("bellbase",[(0,.010),(.078,.010),(.086,.007),(.088,0),(0,0)],WALNUT,0),("bellring",[(.070,.0),(.079,.001),(.080,.004),(.076,.008),(.068,.008)],BRASS,.009),("belldome",[(0,.058),(.016,.0575),(.040,.050),(.060,.032),(.070,.010),(.0725,.002),(.070,0),(.0,.0)],GREEN,.018),("bellneck",[(0,.018),(.0055,.018),(.0055,.004),(.010,.002),(.012,0)],BRASS,.0755)):
    o=obj(name,lathe(prof,6,96),m,at=BP+V((0,0,z))); o["layer"]="bell"
o=obj("bellbutton",lathe([(0,.010),(.009,.009),(.0145,.004),(.0145,.001),(0,0)],5,40),BRASS,at=BP+V((0,0,.092))); o["layer"]="bellbutton"
# ---- week jars: glass with a cork; what is in them is drawn by the browser
JAR=glass("jarglass","#eef6f2",.05); CORK=plain("cork","#b98a58",.9)
for p in json_live["jars"]: obj("jar",lathe([(0,.0005),(.012,.0005),(.0135,.003),(.0135,.028),(.0115,.032),(.0118,.036),(.0108,.036),(.0105,.032),(.0123,.028),(.0123,.004),(0,.003)],4,32),JAR,at=p); obj("cork",lathe([(0,.012),(.0105,.012),(.0108,.004),(.0095,0)],3,24),CORK,at=p+V((0,0,.031)))
# ---- a kitchen that is used: folded cloth over the brass rail, a little oil bottle, pepper mill, herbs by the range
LINEN=N("linen"); w=LINEN.sep(LINEN.map((1,1,1))); st=LINEN.ramp(LINEN.math("PINGPONG",LINEN.math("MULTIPLY",w[0],1),.016),(.0,0),(.010,0),(.0105,1)); lm=LINEN.done(LINEN.mix(st,lin("#efe6d4"),lin("#a63a2c")),.95,0,LINEN.bump(LINEN.noise(420,2),.15,.0006),**{"Sheen Weight":.3})
def cloth(cx,w,l0,l1,y,z):  # hangs over a bar
    rows=[]; n=36
    for j in range(23):
        t=j/22; row=[]
        for i in range(n+1):
            q=i/n; fold=math.sin(q*19+.6)*.5+math.sin(q*8.3)*.5
            if t<.42: s=(1-t/.42); p=(-.013-.006*fold*s-.004*s,z-l0*s)
            elif t>.58: s=(t-.58)/.42; p=(.013+.003*fold*s,z-l1*s)
            else: a=(t-.42)/.16*math.pi; p=(-.013*math.cos(a),z+.012*math.sin(a))
            row.append(V((cx+(q-.5)*w*(1+.03*fold*(1-t))+.004*math.sin(t*5+q*3),y+p[0],p[1]+.003*math.sin(q*7)*(1 if t<.1 else 0))))
        rows.append(row)
    o=obj("cloth",loft(rows,False,False),lm,sub=1); s=o.modifiers.new("t","SOLIDIFY"); s.thickness=.0025; return o
cloth((1.045-.5)*WIDE*2.654,.12,.10,.05,2.654,WZ-.001)
mill=V(((1.045-.5)*WIDE*3.2,3.2,WZ)); obj("mill",lathe([(0,.135),(.008,.134),(.013,.126),(.008,.117),(.017,.112),(.022,.100),(.017,.088),(.013,.078),(.017,.050),(.024,.020),(.026,0),(0,0)],6,48),WALNUT,at=mill)
HERB=plain("herb","#3f6b2c",.6); HERB.node_tree.nodes["Principled BSDF"].inputs["Transmission Weight"].default_value=.15; TERRA=plain("terra","#a8552f",.85)
def herbs(at_,r=.045,n=90,seed=1,name="herb",high=.10):
    R=random.Random(seed); obj("tpot",lathe([(0,.006),(r*.72,0),(r*.80,.004),(r*.98,.060),(r*1.08,.062),(r*1.08,.078),(r*.98,.078),(r*.95,.066),(0,.064)],4,40),TERRA,at=at_); bm=bmesh.new()
    for i in range(n):
        a=R.uniform(0,6.28); q=R.random()**.5*r*1.5; z=.085+R.random()*high*(1-.35*q/r/1.5); c=V((math.cos(a)*q,math.sin(a)*q,z)); d=(c-V((0,0,.05))).normalized(); s=d.cross(V((R.uniform(-1,1),R.uniform(-1,1),R.uniform(0,1)))).normalized(); l=R.uniform(.014,.024); w=l*.36; up=d.cross(s)
        pts=[c-d*l*.5,c+s*w-d*l*.1+up*.002,c+s*w*.7+d*l*.3,c+d*l*.6-up*.003,c-s*w*.7+d*l*.3,c-s*w-d*l*.1+up*.002]; mid_=bm.verts.new(c-up*.003); v=[bm.verts.new(p) for p in pts]; [bm.faces.new((mid_,v[k],v[(k+1)%6])) for k in range(6)]
    me=bpy.data.meshes.new("h"); bm.to_mesh(me); bm.free(); return obj(name,me,HERB,at=at_)
herbs(V(((1.105-.5)*WIDE*3.25,3.25,WZ)),seed=3); herbs(V(((-.03-.5)*WIDE*3.3,3.3,WZ)),.05,110,5)
# left end of the worktop: crate with lemons, wooden spoons in a jar
LEMON=N("lemon"); lm2=LEMON.done(lin("#eeb52c"),.42,0,LEMON.bump(LEMON.noise(120,3),.35,.0012),**{"Subsurface Weight":.15,"Subsurface Radius":(.01,.006,.002)})
bowl=V(((-.105-.5)*WIDE*3.1,3.1,WZ)); obj("fruitbowl",lathe([(0,.008),(.045,.004),(.05,0),(.055,.004),(.09,.03),(.115,.062),(.118,.064),(.112,.062),(.086,.034),(.05,.012),(0,.010)],6,64),CREAM,at=bowl)
R=random.Random(2)
for i,(x,y,z) in enumerate(((-.05,-.03,.05),(.04,-.04,.05),(0,.045,.052),(.06,.03,.055),(-.055,.04,.055),(.0,.0,.092),(.045,-.005,.09))): o=obj("lemon",lathe([(0,.046),(.006,.043),(.020,.034),(.031,.012),(.032,-.006),(.022,-.030),(.006,-.040),(0,-.042)],5,32),lm2,at=bowl+V((x,y,z)),turn=(R.uniform(0,6),R.uniform(0,6),R.uniform(0,6)))
# right end of the pass (only seen in wide windows) and left end
herbs(V(((-.075-.5)*WIDE*2.5,2.5,PZ)),.06,150,8,high=.13)
stack=V(((1.075-.5)*WIDE*2.5,2.5,PZ))
for i in range(5): obj("dish",lathe([(0,.004),(.06,.003),(.065,0),(.07,.003),(.108,.014),(.112,.016),(.108,.017),(.07,.007),(0,.007)],4,72),CREAM,at=stack+V((random.uniform(-.002,.002),0,i*.0085)))
# ---- what lies about on the worktop when there is room: put away (plate.py "clear") when many subagents need the place
room=have()
def bowl(x,y,r,m,z=WZ): return obj("bowl",lathe([(0,r*.12),(r*.45,r*.08),(r*.50,0),(r*.56,.0),(r*.62,r*.10),(r*.95,r*.48),(r*1.0,r*.66),(r*.96,r*.67),(r*.88,r*.48),(r*.5,r*.16),(0,r*.14)],5,56),m,at=(x,y,z))
TOM=plain("tomato","#c2301c",.18,**{"Coat Weight":.6}); LEAF=plain("leaf","#4c7a2e",.55); GARL=plain("garlic","#eadfc8",.55); ONI=plain("onion","#c98a45",.35); EGG=plain("egg","#e2b68e",.55); CARR=plain("carrot","#e0752a",.5); R=random.Random(7); P=lambda u,y:(u-.5)*WIDE*y
def tomato(x,y,r,z=WZ):
    obj("tomato",lathe([(0,r*1.45),(r*.25,r*1.55),(r*.7,r*1.45),(r,r*.85),(r*.8,r*.2),(r*.3,0),(0,0)],6,40),TOM,at=(x,y,z),turn=(R.uniform(-.2,.2),R.uniform(-.2,.2),0))
    for i in range(5): a=i*1.256+R.random(); d=V((math.cos(a),math.sin(a),0)); s_=V((-d.y,d.x,0)); c=V((x,y,z+r*1.50)); me=bpy.data.meshes.new("l"); me.from_pydata([c,c+d*r*.3+s_*r*.12+V((0,0,r*.10)),c+d*r*.75-V((0,0,r*.02)),c+d*r*.3-s_*r*.12+V((0,0,r*.10))],[],[(0,1,2,3)]); obj("tl",me,LEAF)
def garlic(x,y,r):
    n=40; obj("garlic",loft([[V((q*r*(1+.09*abs(math.sin(4*2*math.pi*i/n))*b)*math.cos(2*math.pi*i/n),q*r*(1+.09*abs(math.sin(4*2*math.pi*i/n))*b)*math.sin(2*math.pi*i/n),z*r)) for i in range(n)] for q,z,b in((.05,0,0),(.6,.02,1),(.95,.35,1.6),(1,.7,1.8),(.7,1.15,1.4),(.3,1.5,.6),(.16,1.9,0),(.13,2.3,0),(.02,2.35,0))]),GARL,at=(x,y,WZ),turn=(rad(8),rad(6),R.random()*3))
bowl(P(.250,3.08),3.08,.075,TEAL)
for x,y,z in((-.025,-.015,.03),(.028,-.012,.032),(.0,.03,.034),(.004,-.004,.062)): tomato(P(.250,3.08)+x,3.08+y,.026,WZ+z)
garlic(P(.225,2.86),2.86,.021); garlic(P(.268,2.90),2.90,.024); garlic(P(.278,2.96),2.96,.020)
bowl(P(.462,3.08),3.08,.070,CREAM)
for x,y,z in((-.024,-.01,.028),(.024,-.016,.028),(.006,.026,.03),(.0,.0,.052)): obj("egg",lathe([(0,.034),(.010,.032),(.020,.020),(.024,.002),(.019,-.014),(.008,-.023),(0,-.024)],5,32),EGG,at=(P(.462,3.08)+x,3.08+y,WZ+z+.012),turn=(R.uniform(.6,1.5),R.uniform(0,3),R.uniform(0,3)))
for u,y,a in((.437,2.84,.35),(.449,2.865,.18),(.457,2.825,.5)):  # carrots with tops
    c=V((P(u,y),y,WZ+.011)); d=V((math.cos(a),-math.sin(a)*.6,0)); obj("carrot",tube([c+d*t*.13 for t in [i/12 for i in range(13)]],lambda t:.0125*(1-t)**.45+.0012,16),CARR); [obj("ctop",tube([c,c-d*.03+V((0,0,.012)),c-d*.07+V((R.uniform(-.01,.01),R.uniform(-.02,.02),R.uniform(.0,.03)))],lambda t:.0022-.001*t,6),LEAF) for i in range(6)]
obj("onion",lathe([(0,.062),(.004,.055),(.012,.047),(.030,.034),(.033,.020),(.020,.004),(.006,0),(0,0)],6,40),ONI,at=(P(.632,3.02),3.02,WZ)); obj("onion",lathe([(0,.055),(.004,.049),(.011,.042),(.027,.030),(.030,.018),(.018,.004),(.006,0),(0,0)],6,40),ONI,at=(P(.644,2.92),2.92,WZ),turn=(rad(14),rad(-20),0))
o=obj("spoonw",tube([(P(.018,2.83),2.83,WZ+.008),(P(.065,2.92),2.92,WZ+.010)],.006,12),WALNUT); obj("spoonb",lathe([(0,.010),(.012,.009),(.022,.004),(.023,0),(.012,-.006),(0,-.007)],4,24),WALNUT,at=(P(.012,2.82),2.82,WZ+.009)).scale=(1.0,1.5,1)
for o in sc.objects:
    if o not in room and o.type=="MESH": o["loose"]=True
mark("front",set())
