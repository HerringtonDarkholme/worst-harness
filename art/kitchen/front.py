# The sharp half of the kitchen: board, ticket rail, sign, worktop, range, rack, pass and what stands on it. Layer names: "front" lies in the picture; other names are
# cut out on their own (lid, bell) because they move; "live" things go to the browser as models.
from kit import *
random.seed(4)
OAK=wood("oak","#432819","#8f5c34",wear=.5); OAKZ=wood("oakz","#432819","#8f5c34",axis="Z",wear=.5); OAKY=wood("oaky","#5a3115","#b06c32",axis="Y",wear=.45); PASS=wood("passwood","#3a2114","#7d4b2a",rough=.34,wear=.35,scale=.8); WALNUT=wood("walnut","#2c160b","#6b3a1c",wear=.5)
STEEL=metal("steel","#c9ccca",.30,.25,brushed=(1.5,160,160)); STEELV=metal("steelv","#c9ccca",.28,.25,brushed=(160,160,1.5)); IRON=metal("iron","#3a3d40",.55,.4); BRASS=metal("brass","#d6a34a",.24,.4); COPPER=metal("copper","#d3794a",.22,.45)
CREAM=enamel("cream","#f0e5cd"); CREAMC=enamel("creamc","#efe2c8",chips="#2a2522"); TEAL=enamel("teal","#1f5a58",chips="#23201d"); RED=enamel("red","#a8261c",.14); BLACK=enamel("black","#17191b",.2); LABEL=plain("label","#f1e7d2",.55); [setattr(LABEL.node_tree.nodes["Principled BSDF"].inputs[k],"default_value",v) for k,v in(("Emission Color",(*lin("#f1e7d2"),1)),("Emission Strength",.10))]
# ---- the slate: nearly flat, a breath of old chalk
n=N("slate"); a=n.noise(1.6,6,.62,n.map((1,1,2.2)),.6); b=n.noise(7,5,.7,n.map((1,1,5),(0,.35,0))); c=n.mix(n.ramp(a,(.30,0),(.75,.30)),lin("#2c3f3e"),lin("#425653")); c=n.mix(n.ramp(b,(.45,0),(.8,.10)),c,lin("#66766f")); SLATE=n.done(c,.82,0,n.bump(n.noise(300,2),.05,.0004)); SLATE.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value=.12
B=(.045,.062,.68,.682); BY=3.3; p,q=at(B[0],B[1],BY),at(B[2],B[3],BY); W,H=q.x-p.x,p.z-q.z; mid=V(((p.x+q.x)/2,BY,(p.z+q.z)/2)); F=.036
obj("slate",box(W-F,.02,H-F),SLATE,at=mid+V((0,.012,0)))
def bar(name,a,b,w,d,m,y,bev=.008):  # a moulding: rounded, with a step inside
    o=obj(name,box(abs(b[0]-a[0]) or w,d,abs(b[1]-a[1]) or w),m,bev,4,at=(( a[0]+b[0])/2,y,(a[1]+b[1])/2)); return o
x0,x1,z0,z1=p.x,q.x,q.z,p.z; h=F/2
bar("f_top",(x0,z1-h),(x1,z1-h),F,.045,OAK,BY-.012); bar("f_bot",(x0,z0+h),(x1,z0+h),F,.045,OAK,BY-.012); bar("f_l",(x0+h,z0+F),(x0+h,z1-F),F,.042,OAKZ,BY-.010); bar("f_r",(x1-h,z0+F),(x1-h,z1-F),F,.042,OAKZ,BY-.010)
for (a,b,m) in (((x0+F,z1-F-.005),(x1-F,z1-F-.005),WALNUT),((x0+F,z0+F+.005),(x1-F,z0+F+.005),WALNUT)): bar("bead",a,b,.010,.03,m,BY-.004,.004)
for x in(x0+F+.005,x1-F-.005): bar("beadv",(x,z0+F),(x,z1-F),.010,.03,WALNUT,BY-.004,.004)
for x,z in((x0+h,z0+h),(x0+h,z1-h),(x1-h,z0+h),(x1-h,z1-h)):  # brass corner plates and screws
    obj("corner",box(F*.92,.004,F*.92),BRASS,.0015,2,at=(x,BY-.036,z))
    for s in(-1,1): obj("screw",lathe([(0,.003),(.0035,.0025),(.0045,0)],3,16),BRASS,at=(x+s*.013,BY-.038,z+s*.013),turn=(rad(90),0,0))
led=obj("ledge",box(W*.96,.062,.012),OAK,.004,3,at=(mid.x,BY-.055,z0+.002))  # chalk ledge
for i,(u,l,c) in enumerate(((.57,.05,"#f4efe2"),(.605,.034,"#f0c45a"),(.63,.042,"#e99a8a"))): xx=(u-.5)*WIDE*(BY-.055); obj("chalk",tube([(xx-l/2,BY-.062+.008*i,z0+.014),(xx+l/2,BY-.066,z0+.014)],.0062,14),plain("ch%d"%i,c,.95),.0015,2)
obj("duster",box(.075,.03,.022),WALNUT,.006,3,at=((.54-.5)*WIDE*BY-.03,BY-.058,z0+.024)); obj("felt",box(.078,.032,.010),plain("felt","#8d8577",1),.003,2,at=((.54-.5)*WIDE*BY-.03,BY-.058,z0+.012))
# ---- ticket rail above it, on brackets, and what it all hangs from
r0,r1=at(.040,.003,BY-.05),at(.685,.003,BY-.05); obj("rail",box(r1.x-r0.x,.018,.020),STEEL,.005,3,at=((r0.x+r1.x)/2,BY-.05,r0.z)); obj("raillip",tube([(r0.x,BY-.063,r0.z-.010),(r1.x,BY-.063,r0.z-.010)],.0055,12),BRASS)
for u in(.09,.36,.635): x=(u-.5)*WIDE*BY; obj("hang",box(.016,.008,.11),STEELV,.002,2,at=(x,BY-.03,z1+.035)); obj("bolt",lathe([(0,.006),(.007,.004),(.009,0)],3,20),BRASS,at=(x,BY-.036,z1+.004),turn=(rad(90),0,0))
for u in(.12,.605):  # chains up to the ceiling
    x=(u-.5)*WIDE*BY
    for i in range(16): obj("link",tube([V((.009*math.cos(t),0,.016*math.sin(t))) for t in [j*math.pi/8 for j in range(17)]],.0028,8,False),IRON,at=(x,BY-.02,z1+.10+i*.026),turn=(0,0,rad(90*(i%2))))
# ---- mode sign: an enamel plate beside the board
# ---- two enamel plates beside the board: the mode, and the model as the name of the house
for su_,sw_ in((.721,.060),(.826,.122)):
    s=at(su_,.037,BY); obj("sign",box(sw_*WIDE*BY,.006,.050*TALL*BY),CREAMC,.004,4,at=s); obj("signb",box((sw_+.006)*WIDE*BY,.008,.060*TALL*BY),WALNUT,.004,3,at=s+V((0,.008,0)))
    for k in(-1,1): sk=k*sw_*WIDE*BY*.42; obj("signw",tube([s+V((sk,.004,.04)),s+V((sk,.004,.30))],.0018,8),IRON); obj("signs",lathe([(0,.003),(.004,.002),(.005,0)],3,16),BRASS,at=s+V((k*sw_*WIDE*BY*.468,-.004,0)),turn=(rad(90),0,0))
# ---- worktop: butcher block on the left, range on the right. Its edge carries the tags
WZ=-.62; Y0,Y1=2.684,3.56; XS=(.655-.5)*WIDE*2.684; XL,XR=-1.95,2.05
for i in range(11):  # staves
    d=(Y1-Y0-.02)/11; x=XL
    while x<XS-.01:
        l=min(random.uniform(.5,1.1),XS-x); l=XS-x if XS-x-l<.25 else l; obj("stave",box(l-.0008,d-.0008,.05),OAKY if False else OAK,.0016,2,at=(x+l/2,Y0+.02+d*(i+.5),WZ-.025+random.uniform(-.0004,.0004))); x+=l
obj("lip",box(XR-XL,.022,.052),STEEL,.006,4,at=((XL+XR)/2,Y0+.006,WZ-.024)); obj("under",box(XR-XL,.5,.05),plain("dark","#15110e",.9),at=((XL+XR)/2,Y0+.28,WZ-.075))
def tag(u0,u1,v0=.8225,v1=.8495):  # enamel price tag clipped to the edge
    a,b=at(u0,v0,Y0-.010),at(u1,v1,Y0-.010); obj("tag",box(b.x-a.x,.004,a.z-b.z),LABEL,.0018,3,at=((a.x+b.x)/2,Y0-.0085,(a.z+b.z)/2))
obj("tagrail",box((.642-.03)*WIDE*Y0,.006,.047),IRON,.002,2,at=((.336-.5)*WIDE*Y0,Y0-.006,WZ-.0225)); # the rail stays bare: a tag is put on it only for a subagent, by the browser
# ---- the range
RX=(XS+XR)/2; obj("range",box(XR-XS,Y1-Y0-.02,.05),BLACK,.004,3,at=(RX,(Y0+Y1)/2+.01,WZ-.027)); 
for x in(XS+.006,): obj("seam",box(.012,Y1-Y0-.02,.054),STEEL,.003,2,at=(x,(Y0+Y1)/2+.01,WZ-.026))
BURN=[((.800-.5)*WIDE*2.98,2.98),((.932-.5)*WIDE*3.04,3.04)]
for bx,by in BURN:
    obj("well",lathe([(.0,.001),(.10,.001),(.125,.004),(.128,0)],4,48),STEEL,at=(bx,by,WZ-.001)); obj("burner",lathe([(0,.020),(.030,.020),(.036,.016),(.042,.012),(.044,.002)],4,40),BRASS,at=(bx,by,WZ)); obj("cap",lathe([(0,.027),(.028,.026),(.034,.021),(.033,.018)],4,40),IRON,at=(bx,by,WZ))
    for k in range(4): a=rad(45+90*k); d=V((math.cos(a),math.sin(a),0)); obj("grate",tube([V((bx,by,WZ+.004))+d*.155,V((bx,by,WZ+.034))+d*.150,V((bx,by,WZ+.038))+d*.09,V((bx,by,WZ+.038))+d*.030],.0065,10),IRON)
    obj("gring",tube([V((bx+.153*math.cos(t),by+.153*math.sin(t),WZ+.010)) for t in [j*math.pi/24 for j in range(49)]],.0060,10,False),IRON)
obj("rrail",tube([((.668-.5)*WIDE*2.667,Y0-.030,WZ-.004),((1.16-.5)*WIDE*2.667,Y0-.030,WZ-.004)],.0085,16),BRASS)
for u in(.69,.86,1.02,1.12): x=(u-.5)*WIDE*2.667; obj("rpost",tube([(x,Y0,WZ-.012),(x,Y0-.030,WZ-.004)],.005,10),BRASS); obj("rknob",lathe([(0,.012),(.009,.009),(.012,0),(.009,-.009),(0,-.012)],4,20),BRASS,at=(x,Y0-.030,WZ-.004),turn=(0,rad(90),0))
l=at(.932,.836,Y0-.04); obj("plabel",box(.088*WIDE*2.644,.004,.028*TALL*2.644),LABEL,.002,3,at=l)
# ---- chopping board with a groove; bowl beside it
CB=V(((.700-.5)*WIDE*2.87,2.87,WZ+.014)); obj("choprim",box(.235,.205,.028),wood("maple","#8a5a2c","#d39a5a",axis="X",wear=.3,rough=.5,scale=1.4),.007,4,at=CB,turn=(0,0,rad(-4)))
# ---- rack at the right: pipe with the gas dial, shelf with seven jars
RY=3.2; px=(.9885-.5)*WIDE*RY; obj("post",tube([(px,RY+.03,WZ),(px,RY+.03,.62)],.011,18),STEELV); obj("pfoot",lathe([(.011,.03),(.020,.02),(.028,.004),(.028,0)],4,28),STEEL,at=(px,RY+.03,WZ))
sz=(HOR-.248)*TALL*RY; sx=(.940-.5)*WIDE*RY; obj("shelf",box(.262,.075,.012),OAK,.003,3,at=(sx,RY+.005,sz-.006)); obj("shelfr",tube([(sx-.128,RY-.036,sz+.012),(sx+.128,RY-.036,sz+.012)],.0032,10),BRASS)
for k in(-1,1): obj("shelfp",tube([(sx+k*.126,RY-.036,sz-.004),(sx+k*.126,RY-.036,sz+.014)],.0035,10),BRASS); obj("bracket",tube([(sx+k*.10,RY+.03,sz-.012),(sx+k*.10,RY+.03,sz-.05),(sx+k*.10,RY+.0,sz-.012)],.004,8),IRON)
obj("bpipe",tube([(px,RY+.03,sz-.045),(sx-.12,RY+.03,sz-.045)],.006,12),STEELV)
def plate(u,v,w,h=.030,y=RY-.042,name="splate"): c=at(u,v,y); obj(name,box(w*WIDE*y,.0035,h*TALL*y),LABEL,.0016,3,at=c)
plate(.940,.268,.072)
g=at(.940,.100,RY); obj("gpipe",tube([(px,RY+.03,g.z),(g.x,RY+.03,g.z),(g.x,RY+.0,g.z)],.008,14),BRASS); obj("gcase",lathe([(0,-.028),(.075,-.026),(.084,-.012),(.085,.004),(.080,.008),(.074,.006),(.0735,.0),(0,-.001)],4,64),BRASS,at=g,turn=(rad(90),0,0)); obj("gface",lathe([(0,.0005),(.073,.0005),(.073,-.002)],2,64),LABEL,at=g,turn=(rad(90),0,0))
for i in range(25):  # marks on the dial: a third red, then amber, then green
    t=rad(220-260*i/24); big=i%6==0; r=.062; c="#b3261c" if i<5 else "#d99a1f" if i<10 else "#2f7a4a"; o=obj("gmark",box(.0125 if big else .008,.0012,.0032 if big else .0018),bpy.data.materials.get("gm"+c) or plain("gm"+c,c,.5),at=g+V((math.cos(t)*r,-.0015,math.sin(t)*r)),turn=(0,-t,0))
plate(.940,.166,.072,y=RY-.03); obj("gstrap",box(.012,.004,.03),BRASS,.001,2,at=at(.940,.150,RY-.024))
# ---- the pass
PZ=-.675; P0,P1=2.150,2.75; d=(P1-P0)/4
for i in range(4): obj("plank",box(4.6,d-.0022,.05),PASS,.0035,3,at=(0,P0+d*(i+.5),PZ-.025))
obj("nose",tube([(-2.3,P0-.004,PZ-.012),(2.3,P0-.004,PZ-.012)],.0165,20),STEEL); obj("nosef",box(4.6,.012,.20),STEEL,.003,2,at=(0,P0+.004,PZ-.12))
# easel with the order pad: paper stays blank
E=(.31,.856,.69,.988); EY=2.17; a,b=at(E[0],E[1],EY),at(E[2],E[3],EY); em=(a+b)/2; obj("easel",box(b.x-a.x,.016,a.z-b.z),OAK,.006,4,at=em+V((0,.012,0))); obj("easelfoot",box((b.x-a.x)*.98,.05,.014),WALNUT,.004,3,at=(em.x,EY+.012,PZ+.006))
def sheet(i): 
    u0,v0,u1,v1=.317,.866,.683,.979; a,b=at(u0,v0,EY),at(u1,v1,EY); n=24; k=.0022*i; f=random.uniform(-.0012,.0012)
    return loft([[V((a.x+(b.x-a.x)*j/n+f,EY+.002-.0011*i-.004*(max(0,abs(j/n-.5)*2-.9)*8)**2*(.3 if z else 1),(a.z if z else b.z)+(f if z else -.0006*i))) for j in range(n+1)] for z in(1,0)],False,False)
PAPER=plain("paper","#f4ecdb",.85); PAPER.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value=.15
[setattr(PAPER.node_tree.nodes["Principled BSDF"].inputs[k],"default_value",v) for k,v in(("Emission Color",(*lin("#f4ecdb"),1)),("Emission Strength",.14))]
for i in range(5): o=obj("sheet",sheet(i),PAPER); s=o.modifiers.new("t","SOLIDIFY"); s.thickness=.0004
cz=at(.5,.863,EY).z; obj("clip",box(.20,.012,.016),BRASS,.005,4,at=(0,EY-.010,cz)); obj("clipb",tube([(-.07,EY-.012,cz+.008),(-.05,EY-.016,cz+.017),(.05,EY-.016,cz+.017),(.07,EY-.012,cz+.008)],.0032,10),STEEL)
for x in(-.62,.62): pass
# enamel labels on little steel feet along the front edge
def stand(u,w,v=.971,h=.026): c=at(u,v,EY); obj("stand",box(w*WIDE*EY,.004,h*TALL*EY),LABEL,.0022,4,at=c); obj("standb",box(w*WIDE*EY+.006,.005,h*TALL*EY+.006),BRASS,.0028,3,at=c+V((0,.0045,0))); [obj("foot",box(.010,.03,.05),BRASS,.002,2,at=(c.x+k*w*WIDE*EY*.36,EY+.018,PZ+.012)) for k in(-1,1)]
stand(.079,.088); stand(.147,.038); stand(.236,.088); stand(.768,.088)
# control panel: a sloped enamel wedge, cut from an old range
a=.034;b=.165; y0,y1=2.27,2.44; za,zb=PZ+.012,PZ+.077; xa,xb=(a-.5)*WIDE*2.355,(b-.5)*WIDE*2.355
obj("panel",loft([[V((x,y0,PZ)),V((x,y1+.02,PZ)),V((x,y1+.02,zb)),V((x,y1,zb)),V((x,y0,za))] for x in(xa,xb)]),CREAMC,.007,4)
SL=math.atan2(zb-za,y1-y0); up=V((0,math.cos(SL),math.sin(SL))); nrm=V((0,-math.sin(SL),math.cos(SL)))
def onpanel(u,t,lift=0): x=(u-.5)*WIDE*2.355; return V((x,y0,za))+up*((y1-y0)/math.cos(SL)*t)+nrm*lift
def put(o,p): o.location=p; o.rotation_euler=(SL,0,0); return o
K=onpanel(.079,.47); put(obj("kring",lathe([(.0,.0005),(.077,.0005),(.080,.003),(.083,.003),(.086,0)],4,72),BRASS),K); put(obj("kwell",lathe([(0,.001),(.077,.001)],2,64),LABEL),K)
for k in range(2): 
    T=onpanel(.143,.47)
put(obj("tplate",lathe([(0,.002),(.020,.002),(.023,0)],3,40),BRASS),T)
for x in(xa+.012,xb-.012):
    for t in(.08,.92): u=.5+x/(WIDE*2.355); put(obj("pscrew",lathe([(0,.003),(.0045,.002),(.0055,0)],3,18),STEEL),onpanel(u,t))
json_live=dict(knob=(K,SL),fast=(T,SL),pot=V((*BURN[1],WZ+.044)),pan=V((*BURN[0],WZ+.044)),chop=CB+V((0,0,.014)),gas=g,jars=[V((sx+(i-3)*.0345,RY,sz)) for i in range(7)])
