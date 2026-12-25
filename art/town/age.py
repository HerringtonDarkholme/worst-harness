# Many years of use, laid over the finished desk: old but polished and cared for. Nothing changes its shape or place, only its surface: paint is thin at the edges and shines where hands go, metal is a little dull, paper a little warm.
# No scratches, chips, stains or holes: the user found those too old. The measure is concepts/town/plates-old-lighter.png, lower row.
# apply(names) gives every object of the front its older copy of each material; poses.py calls it again for the controls that it puts there.
from kit import *
import front
W0=front.D0
def spot(px,py): return film(px,py,W0).translation
class Old(N):   # an existing material, copied, with more layers on top
    def __init__(s,m,name):
        s.m=m.copy(); s.m.name=name; s.t=s.m.node_tree; s.p=s.t.nodes["Principled BSDF"]; g=s.add("NewGeometry"); s.pos=g.outputs["Position"]; c=s.add("CombineXYZ"); s.co=c.outputs[0]   # one space for the whole desk, square to the eye: x right, y up, so that marks run on from part to part
        for i,a in enumerate((RIGHT,UP,-LOOK)): d=s.add("VectorMath",operation="DOT_PRODUCT"); s.link(s.pos,d.inputs[0]); d.inputs[1].default_value=a; s.link(d.outputs["Value"],c.inputs[i])
    def now(s,name): i=s.p.inputs[name]; return i.links[0].from_socket if i.links else (tuple(i.default_value)[:3] if i.type=="RGBA" else i.default_value)
    def lay(s,f,color=None,rough=None,metal=None,coat=None):   # what lies on top where f is 1
        for k,v in {"Base Color":color,"Roughness":rough,"Metallic":metal,"Coat Weight":coat}.items():
            if v is None: continue
            a=s.now(k)
            if k=="Base Color": o=s.mix(f,a,v)
            else: q=s.math("SUBTRACT",v,a); o=s.math("ADD",a,s.math("MULTIPLY",q,f))
            s.link(o,s.p.inputs[k])
    def near(s,points):   # 1 at the middle of each point, 0 at its radius. points: [(px,py,radius in dm, y stretch)]
        o=0
        for px,py,r,k in points: p=spot(px,py); d=s.add("VectorMath",operation="SUBTRACT"); s.link(s.co,d.inputs[0]); d.inputs[1].default_value=(p.dot(RIGHT),p.dot(UP),p.dot(-LOOK)); m=s.add("VectorMath",operation="MULTIPLY"); s.link(d.outputs[0],m.inputs[0]); m.inputs[1].default_value=(1,k,0); l=s.add("VectorMath",operation="LENGTH"); s.link(m.outputs[0],l.inputs[0]); o=s.math("MAXIMUM",o,s.math("SUBTRACT",1,s.math("DIVIDE",l.outputs["Value"],r)))
        return o
    def bumped(s,src,strength,dist): i=s.p.inputs["Normal"]; under=i.links[0].from_socket if i.links else None; s.link(s.bump(src,strength,dist,under),i)
SP={k:v[0] for k,v in PL.SPOT.items()}
HANDS=[(*SP["knob"],.68,1),(*SP["stop"],.66,1),(*SP["mode"],.50,1),(SP["fast"][0],SP["fast"][1]+8,.40,.9),(SP["deny"][0],SP["deny"][1]+6,.30,.9),(SP["allow"][0],SP["allow"][1]+6,.30,.9)]
def paint_(n,hands=True):   # the accepted green, a breath uneven; polished by sleeves round the controls, thin only along the edges
    n.lay(n.ramp(n.noise(.9,4,.6),(.38,0),(.70,.20)),lin("#355443"),.46,None,.10); n.lay(n.ramp(n.noise(1.1,5,.65,n.map((2.2,.6,1),loc=(3,8,0))),(.52,0),(.74,.16)),(.012,.016,.012),.55)
    if hands: n.lay(n.math("MULTIPLY",n.ramp(n.near(HANDS),(.02,0),(.45,1)),n.ramp(n.noise(13,6,.7,n.map((1,.45,1))),(.40,.0),(.66,.24))),lin("#4b6850"),.25,None,.15)
    n.lay(n.math("MULTIPLY",n.edges(.014,.03,.30),n.ramp(n.noise(18,5,.7),(.44,0),(.62,.60))),lin("#7b7357"),.5,0,0)
def brass_(n,much=1.0,rough=.34):   # the same metal as the plates that are drawn in code (plates.js): pale yellow, not orange, a little dull, brown only where a cloth does not reach
    k=n.math("SUBTRACT",1,n.cavity(.04)); n.lay(.88,lin("#c3a565")); n.lay(1.0,None,rough); n.lay(n.ramp(n.noise(2.2,4,.6),(.40,.05),(.70,.36*much)),lin("#7d5c33"),.42); n.lay(n.math("MULTIPLY",k,.60),lin("#3a2811"),.6,.6); n.lay(n.math("MULTIPLY",n.edges(.008,.04,.3),.45),lin("#d9c088"),.24,1)
def nickel_(n): n.lay(1.0,lin("#a39b89"),.42,.95); n.lay(n.ramp(n.noise(7,4,.6),(.44,0),(.68,.35)),lin("#837d70"),.48); n.lay(n.math("MULTIPLY",n.edges(.014,.03,.24),n.ramp(n.noise(30,4,.7),(.42,0),(.60,.70))),lin("#c49645"),.32,1); n.lay(n.math("MULTIPLY",n.math("SUBTRACT",1,n.cavity(.03)),.6),(.03,.025,.02),.6,.4)
def bakelite_(n): n.lay(1.0,lin("#24170e"),.38,None,.28); n.lay(n.ramp(n.noise(2.4,4,.6),(.42,0),(.68,.55)),lin("#3c2817"),.42,None,.15); n.lay(n.math("MULTIPLY",n.edges(.014,.03,.3),.75),lin("#6a4929"),.20,None,.5)
def white_(n): n.lay(1.0,lin("#e6d9b4"),.7); n.lay(n.ramp(n.noise(26,4,.7),(.52,0),(.70,.25)),lin("#bfa977"),.8)
def grip_(n,under="#4a2a1a"): n.lay(1.0,None,.42,None,.25); n.lay(n.ramp(n.noise(8,4,.6),(.44,0),(.70,.30)),lin("#7a2418"),.5); n.lay(n.math("MULTIPLY",n.edges(.03,.02,.3),n.ramp(n.noise(30,4,.7),(.46,0),(.62,.55))),lin(under),.4)
def iron_(n): n.lay(n.ramp(n.noise(7,4,.6),(.42,0),(.70,.28)),lin("#51463b"),.6,.6); n.lay(n.math("MULTIPLY",n.edges(.012,.03,.3),.45),lin("#8b8375"),.36,1)
def wood_(n): n.lay(1.0,None,.52,None,.12); n.lay(n.ramp(n.noise(1.8,4,.6),(.44,0),(.70,.22)),lin("#33200f"),.6); n.lay(n.math("MULTIPLY",n.edges(.016,.03,.3),n.ramp(n.noise(7,5,.65),(.40,.10),(.62,.50))),lin("#a47b50"),.45)
def paper_(n):   # good paper that has lain in the light: warm, a little darker at its rim, with the printed lines of the form, one for each row of the browser
    x0,y0,x1,y1=PL.PAPER; u=n.sep(); at=lambda px,py,a:spot(px,py).dot(a); n.lay(1.0,n.mix(n.noise(1.2,4,.6),lin("#efdfb6"),lin("#e8d4a2")),.92)
    side=lambda q,a,b:n.math("MINIMUM",n.math("SUBTRACT",q,min(a,b)),n.math("SUBTRACT",max(a,b),q)); rim=n.math("MINIMUM",side(u[0],at(x0,0,RIGHT),at(x1,0,RIGHT)),side(u[1],at(0,y0,UP),at(0,y1,UP))); n.lay(n.math("MULTIPLY",n.ramp(rim,(0,1),(.14,0)),n.ramp(n.noise(4,5,.65),(.3,.20),(.7,.55))),lin("#c9a56a"))
    for i in range(ROWS): d=n.math("ABSOLUTE",n.math("SUBTRACT",u[1],at(0,TOP+(i+.985)*(LOW-TOP)/ROWS,UP))); n.lay(n.math("MULTIPLY",n.ramp(d,(.0045,1),(.0075,0)),n.ramp(n.noise(9,4,.7),(.30,.20),(.60,.42))),lin("#7c5a3c"))
ROWS=3; TOP,LOW=[145+1944*v for v in(.9218,.9877)]
def ink_(n): n.lay(n.ramp(n.noise(5,5,.7),(.46,0),(.68,.30)),lin("#8a6430"),.5)
def line_(n): n.lay(.35,lin("#9a7430"),.45); n.lay(n.ramp(n.math("ADD",n.math("MULTIPLY",n.noise(3,5,.65),.6),n.math("MULTIPLY",n.noise(30,4,.7),.4)),(.54,0),(.62,.45)),lin("#1d3a2c"),.55,0)
def cream_(n): n.lay(1.0,None,.48,None,.10); n.lay(n.ramp(n.noise(1.4,5,.65,n.map((1,2.5,1))),(.38,.05),(.70,.35)),lin("#cdb27e"),.55)
def red_(n): n.lay(1.0,None,.42,None,.12); n.lay(n.ramp(n.noise(1.6,5,.65),(.44,0),(.70,.25)),lin("#4d1710"),.5); n.lay(n.math("MULTIPLY",n.edges(.012,.03,.3),n.ramp(n.noise(20,5,.7),(.46,0),(.62,.5))),lin("#7a5a44"),.55)
RULES={("panel","bottle"):paint_,("transformer","bottle"):paint_,("apron","bottle"):lambda n:paint_(n,False),("panel","ivory"):cream_,("panel","vermilion"):red_,("panel","brass"):line_,("transformer","brass"):line_,("apron","brass"):line_,("ruler","satinbrass"):lambda n:brass_(n,.8,.38),("ruler","scale"):ink_,("knob","bakelite"):bakelite_,("form","rim"):wood_,("pad","paper"):paper_,("skirt","tableoak"):wood_,("stop","wheelred"):grip_,("deny","wheelred"):lambda n:grip_(n,"#b0843a"),("allow","levergreen"):lambda n:n.lay(1.0,None,.42)}
ANY={"brass":brass_,"satinbrass":brass_,"steel":nickel_,"iron":iron_,"trim":white_}; FRONT_=("panel","panelrivets","transformer","apron","skirt","ruler","form","pad","clip","knob","knobring","marks","stop","fast","mode","deny","allow")
DONE={}
def apply(objects=None):
    k=0
    for o in list(objects or col.objects):
        if o.type!="MESH": continue
        name=o.name.split(".")[0]
        if name not in FRONT_: continue
        for q in o.material_slots:
            m=q.material; mat=m.name.split(".")[0] if m else ""; rule=RULES.get((name,mat)) or ANY.get(mat)
            if not rule or mat.startswith("old"): continue
            key=(name if (name,mat) in RULES else "",mat)
            if key not in DONE: n=Old(m,"old-"+"-".join(key)); rule(n); DONE[key]=n.m
            q.material=DONE[key]; k+=1
    print("INFO aged",k,"parts",len(DONE),"materials",flush=True)
