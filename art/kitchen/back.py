# The soft half: wall, window with an evening street, copper, shelves, ovens, lamps. It lies out of focus, so shapes and lights matter here, not detail.
from kit import *
b0=have(); random.seed(11)
WALL=6.0
def grout(name):  # glazed tiles with real joints: each tile its own shade
    pass
TILE=N("tile"); isl=TILE.rnd(); tc=TILE.ramp(isl,(0,lin("#1d4f4c")),(.45,lin("#2f7069")),(.8,lin("#3f8278")),(1,lin("#255a58"))); a=TILE.noise(9,4,.6); tilem=TILE.done(TILE.mix(TILE.ramp(a,(.3,.3),(.7,0)),tc,lin("#173f3e")),.10,0,TILE.bump(a,.35,.004),**{"Coat Weight":.5,"Coat Roughness":.05})
PLASTER=N("plaster"); a=PLASTER.noise(1.3,6,.6); plaster=PLASTER.done(PLASTER.mix(PLASTER.ramp(a,(.3,0),(.7,1)),lin("#7d8a78"),lin("#a3ac94")),.9,0,PLASTER.bump(a,.3,.01)); BEAM=wood("beam","#2a150a","#5e3519"); BWOOD=wood("bwood","#4a2712","#a2632c"); COP=metal("bcopper","#dc7f4c",.18,.35); BIR=metal("biron","#33363a",.5,.3); BBR=metal("bbrass","#d9a850",.22); BCR=enamel("bcream","#efe2c6"); BTE=enamel("bteal","#1b4f4d")
X=lambda u,d=WALL:(u-.5)*WIDE*d
Z=lambda v,d=WALL:(HOR-v)*TALL*d
WX0,WX1,WZ0,WZ1=X(.728),X(.908),Z(.60),Z(.075)   # the window behind the chef
def wallbox(x0,x1,z0,z1,m=plaster,y=WALL): obj("wall",box(x1-x0,.2,z1-z0),m,at=((x0+x1)/2,y+.1,(z0+z1)/2))
TOP,BOT=2.6,-2.4; wallbox(-4.6,WX0,BOT,TOP); wallbox(WX1,4.6,BOT,TOP); wallbox(WX0,WX1,WZ1,TOP); wallbox(WX0,WX1,BOT,WZ0)
bm=bmesh.new(); tw,th,gp=.165,.083,.007   # tiles in brick bond, up to a moulding above the window
for r in range(int((WZ1+.14-BOT)/th)):
    z=BOT+r*th+th/2
    for c in range(-29,30):
        x=(c+.5*(r%2))*tw
        if WX0-.10<x+tw*.4 and x-tw*.4<WX1+.10 and WZ0-.02<z: continue
        k=.006; w,h=(tw-gp)/2,(th-gp)/2; y0,y1=WALL-.003,WALL-.014; o=[bm.verts.new((x+sx*w,y0,z+sz*h)) for sx,sz in((-1,-1),(1,-1),(1,1),(-1,1))]; i=[bm.verts.new((x+sx*(w-k),y1,z+sz*(h-k))) for sx,sz in((-1,-1),(1,-1),(1,1),(-1,1))]; bm.faces.new(i); [bm.faces.new((o[j],o[(j+1)%4],i[(j+1)%4],i[j])) for j in range(4)]
bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new("tiles"); bm.to_mesh(me); bm.free(); obj("tiles",me,tilem,smooth=False)
obj("mould",box(9.2,.06,.05),BCR,.015,3,at=(0,WALL-.02,WZ1+.17))
# window frame, bars, sill with pots
for x in(WX0,WX1): obj("wf",box(.075,.16,WZ1-WZ0+.12),BCR,.012,3,at=(x,WALL-.02,(WZ0+WZ1)/2))
for z in(WZ0,WZ1): obj("wf",box(WX1-WX0+.15,.18,.075),BCR,.012,3,at=((WX0+WX1)/2,WALL-.03,z))
obj("wm",box(.028,.05,WZ1-WZ0),BCR,.006,2,at=((WX0+WX1)/2,WALL+.03,(WZ0+WZ1)/2)); 
for k in(.34,.68): obj("wm",box(WX1-WX0,.05,.026),BCR,.006,2,at=((WX0+WX1)/2,WALL+.03,WZ0+(WZ1-WZ0)*k))
# the street: dusk, houses with lit windows
SKY=N("sky"); g=SKY.sep(); sk=SKY.ramp(SKY.math("ADD",SKY.math("MULTIPLY",g[2],.16),.42),(.0,lin("#e8a06e")),(.30,lin("#b58aa0")),(.55,lin("#5f78b0")),(1,lin("#2a4a86"))); e=SKY.add("Emission"); SKY.link(sk,e.inputs[0]); e.inputs[1].default_value=3.4; SKY.link(e.outputs[0],SKY.t.nodes["Material Output"].inputs[0]); obj("sky",loft([[V((-4,18,-4)),V((14,18,-4))],[V((-4,18,7)),V((14,18,7))]],False,False),SKY.m)
HOUSE=[plain("house%d"%i,c,.9,.10) for i,c in enumerate(("#3a4470","#4a3f62","#2c3a5e"))]; GLOW=emit("housewin","#ffb45c",5)
for i,(x,w,hh,y) in enumerate(((2.0,1.5,.5,12),(3.5,1.7,1.15,13),(5.2,1.6,.35,12.5),(6.6,1.6,.9,13.5),(.4,1.4,.9,13))):
    m=HOUSE[i%3]; z1=hh; obj("house",loft([[V((x-w/2,y,-6)),V((x+w/2,y,-6)),V((x+w/2,y+2,-6)),V((x-w/2,y+2,-6))],[V((x-w/2,y,z1)),V((x+w/2,y,z1)),V((x+w/2,y+2,z1)),V((x-w/2,y+2,z1))],[V((x-.05,y+.3,z1+.7)),V((x+.05,y+.3,z1+.7)),V((x+.05,y+1.7,z1+.7)),V((x-.05,y+1.7,z1+.7))]]),m,smooth=False)
    for r in range(5):
        for c in range(3):
            if random.random()<.55: obj("hw",box(.17,.02,.26),GLOW,at=(x+(c-1)*w*.29,y-.02,z1-.35-r*.62))
# copper on a rail, left and right of the window
def pan(x,z,r,y=WALL-.16,deep=.35,m=COP):
    obj("cpan",lathe([(0,0),(r*.86,0),(r*.95,r*.05),(r,r*deep),(r*1.03,r*deep+.003),(r*.98,r*deep),(r*.92,r*.08),(0,r*.04)],4,48),m,at=(x,y,z),turn=(rad(90),0,0)); obj("chandle",tube([(x,y-r*deep*.8,z+r*.95),(x,y-r*deep*.8,z+r*2.0)],lambda t:.013-.004*t,10),m); obj("chook",tube([(x,y-r*deep*.8,z+r*2.0),(x,y,z+r*2.12)],.006,8),BIR)
for x0,x1,z,L in((X(.908)+.10,X(1.19),Z(.115),((.085,.10),(.33,.13),(.60,.105),(.84,.14),(1.1,.10))),(X(.665),X(.700),Z(.24),((.06,.095),(.22,.07)))):
    obj("prail",tube([(x0-.03,WALL-.14,z),(x1+.05,WALL-.14,z)],.011,12),BBR)
    for dx,r in L: pan(x0+dx,z-r*2.1,r)
# shelves with jars and bowls, right and left
def jar(x,y,z,r,h,c): obj("bjar",lathe([(0,0),(r*.9,0),(r,.01),(r,h*.8),(r*.8,h*.9),(r*.8,h),(0,h)],4,28),c,at=(x,y,z)); obj("bjl",lathe([(0,.022),(r*.8,.02),(r*.86,.004),(r*.86,0)],3,28),BWOOD,at=(x,y,z+h))
SPICE=[enamel("sp%d"%i,c,.15) for i,c in enumerate(("#c9572b","#d99a34","#6d8b3a","#e8dcc0","#8a2f2a","#2f6f78"))]
def shelf(x0,x1,z,y=WALL-.13,seed=1,big=1):
    R=random.Random(seed); obj("bshelf",box(x1-x0,.24,.03),BWOOD,.006,2,at=((x0+x1)/2,y,z)); x=x0+.07
    while x<x1-.06:
        r=R.uniform(.035,.055)*big
        if R.random()<.2: obj("bbowl",lathe([(0,0),(r*.8,0),(r*1.5,r*1.1),(r*1.45,r*1.1),(0,.02)],5,32),R.choice((BCR,BTE)),at=(x+r*.5,y,z+.015)); x+=r*3.1
        else: jar(x,y,z+.015,r,R.uniform(.10,.19)*big,R.choice(SPICE)); x+=r*2.35
shelf(X(.915),X(1.19),Z(.40),seed=4); shelf(X(.915),X(1.19),Z(.52),seed=9); shelf(X(-.18),X(.04),Z(.24),seed=5,big=1.15); shelf(X(-.18),X(.04),Z(.40),seed=6,big=1.15); shelf(X(.66),X(.716),Z(.45),seed=12); shelf(X(.66),X(.716),Z(.56),seed=13)
# back counter with ovens; their glow is what one sees below the board
CZ=Z(.70,5.55); obj("bcount",box(9.2,.62,.05),BWOOD,.008,3,at=(0,WALL-.33,CZ)); obj("bunit",box(9.2,.56,1.4),BTE,.01,2,at=(0,WALL-.30,CZ-.73))
FIRE=N("fire"); q=FIRE.sep(FIRE.add("TexCoord").outputs["Generated"]); e=FIRE.add("Emission"); FIRE.link(FIRE.ramp(q[2],(0,lin("#ffb04a")),(.5,lin("#f2701c")),(1,lin("#5a1605"))),e.inputs[0]); e.inputs[1].default_value=5; FIRE.link(e.outputs[0],FIRE.t.nodes["Material Output"].inputs[0])
BRICK=N("brick"); br=BRICK.done(BRICK.mix(BRICK.ramp(BRICK.rnd(),(0,0),(1,1)),lin("#5a3a30"),lin("#85584a")),.9,0,BRICK.bump(BRICK.noise(30),.3,.004))
FL=N("ovenfire"); e=FL.add("Emission"); q=FL.sep(); hgt=FL.math("ADD",FL.math("MULTIPLY",q[2],-2.6),FL.math("MULTIPLY",FL.noise(5,4,.6,FL.map((1,1,.45)),1.2),1.5)); FL.link(FL.ramp(hgt,(.05,lin("#1a0602")),(.42,lin("#a83208")),(.72,lin("#ff8a24")),(1,lin("#ffd98a"))),e.inputs[0]); FL.link(FL.math("MULTIPLY",FL.ramp(hgt,(.1,.02),(1,1)),4.5),e.inputs[1]); FL.link(e.outputs[0],FL.t.nodes["Material Output"].inputs[0])
EMB=emit("embers","#ff7a28",3.0)
def oven(cx,cz,r,y=5.15):  # a brick arch with a wood fire in it
    for i in range(15): t=math.pi*i/14; obj("brick",box(r*.21,.20,r*.36),br,.012,2,at=(cx+r*1.18*math.cos(t),y,cz+r*1.18*math.sin(t)),turn=(0,rad(90)-t,0))
    for k in(-1,1):
        for j in range(4): obj("brick",box(r*.36,.20,r*.20),br,.012,2,at=(cx+k*r*1.18,y,cz-r*(.13+.22*j)))
    pts=[V((cx+r*math.cos(t),y+.05,cz+r*math.sin(t))) for t in [math.pi*j/24 for j in range(25)]]+[V((cx-r,y+.05,cz-r*.9)),V((cx+r,y+.05,cz-r*.9))]; bm=bmesh.new(); bm.faces.new([bm.verts.new(p-V((cx,y,cz))) for p in pts]); me=bpy.data.meshes.new("of"); bm.to_mesh(me); bm.free(); obj("ovenfire",me,FL.m,at=(cx,y,cz),smooth=False)
    for i in range(4): obj("log",tube([(cx-r*.6,y+.0,cz-r*.72+i%2*r*.16),(cx+r*.6,y-.0,cz-r*.66+(i//2)*r*.16)],r*.08,10),BEAM)
    obj("ovenbody",box(r*3.4,.5,3.4),br,.03,2,at=(cx,y+.36,cz-.3)); obj("ovensill",box(r*3,.30,.05),br,.01,2,at=(cx,y-.03,cz-r*.95))
oven(X(-.005,5.15),Z(.585,5.15),.36)
obj("ovendoor",box(.70,.03,.66),BIR,.02,3,at=(X(-.005,5.15),5.03,Z(.60,5.15)))
for i in range(5): obj("ovenslot",box(.045,.02,.16),EMB,.006,2,at=(X(-.005,5.15)+(i-2)*.10,5.012,Z(.60,5.15)))
obj("ovenbar",tube([(X(-.005,5.15)-.24,4.985,Z(.50,5.15)),(X(-.005,5.15)+.24,4.985,Z(.50,5.15))],.014,12),BBR)
for i,(u,k) in enumerate(((.07,.8),(.30,1),(.42,.7),(.60,1))): jar(X(u,5.6),WALL-.35,CZ+.025,.055*k,.13*k,SPICE[(i*2+1)%6])
obj("bpot",lathe([(0,0),(.13,0),(.14,.02),(.14,.17),(0,.17)],4,40),COP,at=(X(.24,5.6),WALL-.35,CZ+.025)); obj("bpot",lathe([(0,0),(.10,0),(.11,.02),(.11,.13),(0,.13)],4,40),COP,at=(X(.51,5.6),WALL-.35,CZ+.025))
# ceiling beams and lamps in the depth
for y in(3.9,4.8,5.6): obj("beam",box(9,.16,.18),BEAM,.015,2,at=(0,y,Z(-.03,y)+.10+(.1 if y<4 else 0)))
obj("ceil",box(9.4,3.2,.05),plain("ceil","#4a4238",.95),at=(0,5.2,1.55))
BULB=emit("bulb","#ffc47a",38); BULBR=emit("bulb_r","#ffc47a",38);  # the lamps on the right, so that they can be lit apart
SHADE=enamel("shade","#1c5553",.18); SHIN=plain("shadein","#fff0d0",.6)
def pendant(u,v,d,r=.12):
    p=at(u,v,d); obj("shade",lathe([(.012,r*.95),(.02,r*.85),(r*.35,r*.72),(r*.8,r*.35),(r,0),(r*.985,0),(r*.78,r*.32),(r*.33,r*.68),(0,r*.75)],5,48),SHADE,at=p); obj("bulb",lathe([(0,.0),(.02,.004),(.028,.022),(.022,.045),(0,.06)],4,24),BULB if u<.5 else BULBR,at=p+V((0,0,.005))); obj("wire",tube([p+V((0,0,r*.9)),p+V((0,0,1.5))],.004,8),BIR); q=point("pend_l" if u<.5 else "pend_r",p+V((0,0,-.03)),5,"#ffb468",.035); return q
P=[pendant(.028,.085,4.6),pendant(-.10,.05,4.9),pendant(.700,.150,5.0,.115),pendant(1.035,.06,4.9,.12),pendant(1.15,.12,4.6)]
mark("back",b0)
