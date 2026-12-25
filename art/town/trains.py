# Trains. Every wagon is a thing of its own on its line; own designs, no real railway.
from kit import *
from land import MAIN,MID,INNER,TS
import houses as H
LIGHT=any(q.endswith("rail.py") for q in sys.argv)   # for the browser: the same wagons with fewer corners, fewer rivets and lumps of coal, no glass (a dark shiny pane behind the people instead)
def gloss(name,color,rough=.26,grime=1.0):  # the paint of the express: many thin coats and varnish. Soot lies on top, oil and dust hang low
    bpy.data.materials.remove(livery(name,color,rough)); n=N(name); c0=lin(color); a=n.noise(4,5,.6); f=n.noise(34,5,.7); g=n.noise(9,6,.7,n.map((.6,2.2,2.2))); up=n.sep(n.add("NewGeometry").outputs["Normal"])[2]; z=n.sep()[2]; mt=n.math
    c=n.mix(n.ramp(a,(.32,.22),(.68,0)),c0,tuple(x*.55 for x in c0)); c=n.mix(mt("MULTIPLY",n.ramp(up,(.55,0),(1,.50*grime)),n.ramp(g,(.42,0),(.72,1))),c,lin("#1b1613")); c=n.mix(mt("MULTIPLY",n.ramp(up,(.80,0),(1,.10)),n.ramp(f,(.4,.3),(.7,1))),c,lin("#9d8a70")); c=n.mix(mt("MULTIPLY",n.ramp(z,(.120,.70*grime),(.172,0)),n.ramp(g,(.30,.2),(.62,1))),c,lin("#1c1110")); c=n.mix(n.cavity(.028),tuple(x*.22 for x in c0),c)
    c=n.mix(mt("MULTIPLY",n.edges(.0025,.05,.3),n.ramp(f,(.56,0),(.66,.6))),c,lin("#a8482f")); return n.done(c,n.ramp(f,(.3,rough-.06),(.7,rough+.12)),0,n.bump(n.noise(5,3,.6,n.map((3,30,30))),.05,.001),**{"Coat Weight":.55,"Coat Roughness":.09})
RT=.0765; VERM=gloss("vermilion","#650d14",.30); IVORY=livery("ivory","#e2ca98",.36); GRAPH=paint("graphite","#4b4a4c",.6,.08,.25,"#8a8580"); FRAMEB=paint("underframe","#26241f",.7,.1,.3,"#7a6a55"); BRASS=metal("brass","#d8a64c",.20,.25); STEEL=metal("steel","#c4c4c6",.24,.20); BOILER=gloss("boiler","#680e15",.24); REDW=enamel("wheelred","#a3352a",.35); CREAMW=livery("wheelcream","#7a1518",.36,"#5a4c3c"); IRONB=metal("ironb","#3a3835",.45,.3); LAMPG=emit("lampglass","#fff1cf",3)
BRIGHT=metal("bright","#b4b4b8",.30,.3); COPPER=metal("copper","#b4683c",.30,.35); SMOKEB=paint("smokebox","#262422",.52,.10,.25,"#5d5751",.05); GOLDL=livery("goldline","#e3bf6a",.35,"#a08040"); BLACKL=livery("blackline","#17110f",.35,"#3a2a24"); COAL=paint("coal","#1b1917",.50,.25,.25,"#4a4744",.0); FIRE=emit("firedoor","#ff7a2a",1.6); SHADE=emit("tablelamp","#ff9e3a",1.3); INSIDE=plain("saloon","#5a3820",.6,.35); LINEN=paint("linen","#e8dcc0",.8,.05,.0); MAHOG=livery("mahogany","#5b2a17",.34,"#9a6a45")
SK=[paint("face%d"%i,c,.65,.04,.0) for i,c in enumerate(("#dca680","#a8724e","#7a4e34"))]; COATS=[paint("coat%d"%i,c,.8,.08,.0) for i,c in enumerate(("#2f4566","#6f7f4a","#a85a3c","#d8c9a4","#5d4058","#4d4a48"))]; OVERALL=paint("overall","#38506e",.85,.12,.1)
PANE=H.PANE
def _air():  # window glass of the still: nearly nothing, but the room lies on it
    n=N("coachglass"); nd=n.t.nodes; out=next(q for q in nd if q.type=="OUTPUT_MATERIAL"); g=nd.new("ShaderNodeBsdfGlossy"); g.inputs["Roughness"].default_value=.04; tr=nd.new("ShaderNodeBsdfTransparent"); tr.inputs[0].default_value=(.90,.95,.93,1); fr=nd.new("ShaderNodeFresnel"); mx=nd.new("ShaderNodeMixShader"); n.t.links.new(n.math("ADD",n.math("MULTIPLY",fr.outputs[0],.6),.025),mx.inputs[0]); n.t.links.new(tr.outputs[0],mx.inputs[1]); n.t.links.new(g.outputs[0],mx.inputs[2]); n.t.links.new(mx.outputs[0],out.inputs["Surface"]); return n.m
AIR=None if LIGHT else _air()
def facing(M,m,vs,fs,s):  # flat pieces that look along s*y
    me=bpy.data.meshes.new("f"); me.from_pydata([tuple(v) for v in vs],[],fs); me.update()
    if sum(p.normal.y*p.area for p in me.polygons)*s<0: me.flip_normals()
    M.mesh(m,me); bpy.data.meshes.remove(me)
def strip(M,m,pts,y,s,t,closed=True):  # a painted line of width t through points (x,z) on a side of a wagon: two triangles a piece, no thickness. For the browser at least as wide as a point of the screen, else it breaks into dots
    t=max(t,.0052) if LIGHT else t
    n=len(pts); P=[V((x,0,z)) for x,z in pts]; vs=[]
    for i,p in enumerate(P):
        a=P[(i-1)%n] if closed or i else p; b=P[(i+1)%n] if closed or i<n-1 else p; d1=(p-a).normalized() if p!=a else (b-p).normalized(); d2=(b-p).normalized() if p!=b else d1; q=(d1+d2).normalized(); w=V((-q.z,0,q.x))*(t/2/max(.5,q.dot(d1))); vs+=[p+w+V((0,s*y,0)),p-w+V((0,s*y,0))]
    facing(M,m,vs,[(2*i,2*i+1,2*((i+1)%n)+1,2*((i+1)%n)) for i in range(n if closed else n-1)],s)
def rounded(x0,x1,z0,z1,r,scoop=False):  # a panel with round corners, or with corners cut in as a sign painter does it
    k=1 if LIGHT else 4; L=[]
    for cx,cz,a in((x1,z1,0),(x0,z1,1),(x0,z0,2),(x1,z0,3)):
        sx,sz=(1,1,-1,-1)[(a+3)%4 if False else 0],0
        dx=-1 if cx==x1 else 1; dz=-1 if cz==z1 else 1
        for i in range(k+1):
            u=i/k*math.pi/2; u=u if a%2==0 else math.pi/2-u
            L.append((cx+dx*r*math.sin(u),cz+dz*r*math.cos(u)) if scoop else (cx+dx*r*(1-math.cos(u)),cz+dz*r*(1-math.sin(u))))
    return L
def lined(M,x0,x1,z0,z1,y,s,r=.016,gap=.0082,t=.0034,scoop=True,inner=True):  # gold, black, gold
    k=gap; r2=r+k if scoop else max(.002,r-k); strip(M,BLACKL,rounded(x0+k/2,x1-k/2,z0+k/2,z1-k/2,(r+r2)/2,scoop),y,s,k); strip(M,GOLDL,rounded(x0,x1,z0,z1,r,scoop),y+.0012,s,t)
    if inner: strip(M,GOLDL,rounded(x0+k,x1-k,z0+k,z1-k,r2,scoop),y+.0012,s,t*.8)
def rivets(M,m,P,n_,r=.0030):  # flat cones on a plate that looks along n_
    n_=V(n_).normalized(); a=n_.cross(V((1,0,0)) if abs(n_.x)<.9 else V((0,1,0))).normalized(); b=n_.cross(a); P=P[::2] if LIGHT else P; k=4 if LIGHT else 6
    if not P: return
    vs=[];fs=[]
    for p in P: p=V(p); j=len(vs); vs+=[p+(a*math.cos(6.283*i/k)+b*math.sin(6.283*i/k))*r for i in range(k)]+[p+n_*r*.7]; fs+=[(j+i,j+(i+1)%k,j+k) for i in range(k)]
    me=bpy.data.meshes.new("r"); me.from_pydata([tuple(v) for v in vs],[],fs); me.update(); 
    if me.polygons[0].normal.dot(n_)<0: me.flip_normals()
    M.mesh(m,me); bpy.data.meshes.remove(me)
def spun(M,m,prof,o,axis="z",n=28,cap=False):  # turned on the lathe: prof = (radius, place on the axis)
    n=max(8,n*5//9) if LIGHT else n; o=V(o); f=(lambda r,h,a:V((r*math.cos(a),r*math.sin(a),h))) if axis=="z" else (lambda r,h,a:V((h,r*math.cos(a),r*math.sin(a)))); M.mesh(m,loft([[o+f(max(r,1e-4),h,6.2832*i/n) for i in range(n)] for r,h in prof],cap=cap))
def rod(M,m,a,b,ra,rb,h,y,t):  # a forged rod with an eye at each end, in one piece; a, b = (x,z)
    a,b=V((a[0],a[1])),V((b[0],b[1])); d=(b-a).normalized(); w=V((-d.y,d.x)); k=4 if LIGHT else 9; pt=lambda c,r,u:c+d*(r*math.cos(u))+w*(r*math.sin(u)); ea=math.asin(min(.99,h/2/ra)); eb=math.asin(min(.99,h/2/rb))
    L=[pt(a,ra,ea+(6.2832-2*ea)*i/(k+2)) for i in range(k+3)]+[pt(b,rb,math.pi+eb+(6.2832-2*eb)*i/(k+2)) for i in range(k+3)]; M.prism(m,[(q.x,q.y) for q in L],y-t/2,y+t/2,"y")
def wire(M,m,pts,r,n=8): M.mesh(m,tube(pts,r,5 if LIGHT else n))
def man(M,x,y,z,a=0,s=1.0,coat=None,arms=None,cap=True,face=0):  # one of the crew, from the knees up
    T=Matrix.Translation((x,y,z))@Matrix.Rotation(a,4,"Z")@Matrix.Scale(s,4); n=8 if LIGHT else 14; coat=coat or OVERALL; R=lambda m,L: M.mesh(m,loft([[T@V((math.cos(6.283*i/n)*rx,math.sin(6.283*i/n)*ry+oy,h)) for i in range(n)] for rx,ry,h,oy in L])); R(coat,[(.015,.012,0,0),(.019,.0145,.045,0),(.0215,.015,.085,0),(.024,.014,.112,0),(.014,.010,.124,0),(.007,.007,.128,0)])
    R(SK[face],[(.0065,.0065,.124,-.001),(.0105,.0115,.133,-.002),(.0135,.0145,.145,-.003),(.0128,.0135,.156,-.002),(.007,.007,.164,-.001)]); R(COATS[5],[(.0136,.0145,.151,0),(.0148,.0155,.156,0),(.0150,.0160,.163,0),(.008,.009,.167,0)]) if cap else None
    if cap: M.box(COATS[5],T@V((0,-.018,.153)),(.022*s,.016*s,.003*s),Matrix.Rotation(a,3,"Z"))
    for sh,el,ha in(arms or [((k*.023,0,.106),(k*.032,-.006,.080),(k*.026,-.022,.062)) for k in(-1,1)]): wire(M,coat,[T@V(sh),T@V(el),T@(V(el)*.2+V(ha)*.8)],lambda q:(.0085-.002*q)*s,8); H.ball(M,SK[face],T@V(ha),.0062*s,6)
def wheel(M,x,y,r,m=None,spokes=0):
    z=RT+r; s=1 if y>0 else -1; n=20 if LIGHT else 40
    if not spokes: M.cyl(STEEL,(x,y-.012,z),(x,y+.012,z),r,n); M.cyl(FRAMEB,(x,y+s*.008,z),(x,y+s*.017,z),r*.62,n//2); return
    M.cyl(STEEL,(x,y-s*.014,z),(x,y+s*.006,z),r,n); [M.mesh(q,loft([[V((x+math.cos(6.2832*i/n)*r*k,y+s*h,z+math.sin(6.2832*i/n)*r*k)) for i in range(n)] for k,h in P],cap=False)) for q,P in((STEEL,((1,.004),(.985,.018),(.90,.018),(.885,.010))),(m,((.90,.014),(.895,.0165),(.80,.0165),(.785,.004))))]   # a bright tyre round a painted rim
    M.cyl(BLACKL,(x,y+s*.001,z),(x,y+s*.005,z),r*.80,n//2)
    for i in range(spokes): a=6.283*i/spokes; M.box(m,(x+math.cos(a)*r*.48,y+s*.010,z+math.sin(a)*r*.48),(r*.70,.010,r*.066),Euler((0,-a,0)))
    M.cyl(m,(x,y+s*.002,z),(x,y+s*.022,z),r*.22,16); M.cyl(STEEL,(x,y+s*.020,z),(x,y+s*.026,z),r*.10,10)
    if r>.09: L=[(x+math.cos(u)*r*k,z+math.sin(u)*r*k) for k,q in((.80,1),(.50,-1)) for u in[2.29+q*(-.62+1.24*i/6) for i in range(7)]]; M.prism(m,L,min(y+s*.006,y+s*.0175),max(y+s*.006,y+s*.0175),"y")   # balance weight, opposite the crank
def bogie(M,x):
    for k in(-.14,.14):
        for y in(-.083,.083): wheel(M,x+k,y,.050)
    for s in(-1,1):
        y=s*.115; M.prism(FRAMEB,[(x-.205,RT+.052),(x-.205,RT+.076),(x-.085,RT+.082),(x-.055,RT+.074),(x+.055,RT+.074),(x+.085,RT+.082),(x+.205,RT+.076),(x+.205,RT+.052),(x+.095,RT+.052),(x+.060,RT+.030),(x-.060,RT+.030),(x-.095,RT+.052)],y-.008,y+.008,"y")
        for k in(-.14,.14): M.box(FRAMEB,(x+k,s*.124,RT+.050),(.046,.022,.050)); M.cyl(IRONB,(x+k,s*.134,RT+.050),(x+k,s*.139,RT+.050),.013,10); [M.box(IRONB,(x+k,s*.126,RT+.078+.0055*i),(.120-.028*i,.014,.0042)) for i in range(3)]
        [M.cyl(IRONB,(x+q,s*.126,RT+.034),(x+q,s*.126,RT+.072),.011,8) for q in(-.026,.026)]; M.box(FRAMEB,(x,s*.126,RT+.030),(.085,.020,.008))
def roofed(M,m,L,w,z,h,x0=0,over=.012,n=12):  # a round roof
    pts=[((w/2+over)*math.cos(math.pi*i/n),z+h*math.sin(math.pi*i/n)**.75) for i in range(n+1)]; M.prism(m,pts,x0-L/2,x0+L/2,"x")
def coach(L=2.0,name="coach",last=False):
    M=Mass(name,.0028); w=.335; h=w/2; z0,z1,z2=.135,.275,.425; n=9; q=(L-.42)/n; e=L/2; o=q*.35; zb,zt=.302,.402; roof_=lambda y: z2+.018+.085*max(0,1-(y/(h+.012))**2)**.375
    M.box(FRAMEB,(0,0,.128),(L-.02,.300,.026)); M.box(VERM,(0,0,(z0+z1)/2),(L,w,z1-z0)); M.box(INSIDE if not LIGHT else PANE,(0,0,(z1+z2)/2),(L-.05,w-.050,z2-z1)); M.box(VERM,(0,0,z2+.008),(L,w+.002,.022)); M.box(IVORY,(0,0,(z1+zb)/2),(L,w-.002,zb-z1)); M.box(IVORY,(0,0,(zt+z2)/2),(L,w-.002,z2-zt)); roofed(M,GRAPH,L+.02,w,z2+.018,.085,n=12 if LIGHT else 28)
    X=[-e+.21+q*(i+.5) for i in range(n)]; [M.box(IVORY,(k*(e-.105-.0133),0,(zb+zt)/2),(.2366,w-.002,zt-zb)) for k in(-1,1)]; [M.box(IVORY,(X[i]+q/2,s*(h-.013),(zb+zt)/2),(q-2*o,.024,zt-zb)) for i in range(n-1) for s in(-1,1)]
    seats=random.sample(range(n),6)
    for s in(-1,1):
        for i,x in enumerate(X):
            strip(M,MAHOG,rounded(x-o-.001,x+o+.001,zb-.001,zt+.001,.007),h+.0004,s,.0090); strip(M,GOLDL,rounded(x-o-.0065,x+o+.0065,zb-.0065,zt+.0065,.011),h+.0012,s,.0026); M.box(MAHOG,(x,s*(h-.004),zt-.020),(2*o,.006,.0055)); M.box(MAHOG,(x,s*(h-.012),zb+.004),(2*o,.024,.008))
            [M.box(H.CURTAIN,(x+k*(o-.008),s*(h-.014),(zb+zt)/2),(.018,.008,zt-zb-.004)) for k in(-1,1)]
            if AIR: M.box(AIR,(x,s*(h-.006),(zb+zt)/2),(2*o,.0016,zt-zb))
            lined(M,x-q*.44,x+q*.44,.166,.252,h+.0008,s,.012,.0070,.0030,inner=False)
            M.box(LINEN,(x,s*(h-.016),zb+.0105),(.042,.014,.005)); M.cyl(BRASS,(x,s*(h-.017),zb+.012),(x,s*(h-.017),zb+.030),.0022,6); M.cyl(SHADE,(x,s*(h-.017),zb+.026),(x,s*(h-.017),zb+.039),.0090,10,.0048)   # a little lamp on every table
            for k in((-1,1) if i in seats[:2] else (random.choice((-1,1)),) if i in seats else ()):   # somebody travels
                u=x+k*.031; y=s*(h-.0150); c=COATS[(i*3+k+s)%5]; M.mesh(c,loft([[V((u+math.cos(6.283*j/8)*rx,y+math.sin(6.283*j/8)*.0075,z)) for j in range(8)] for rx,z in((.023,zb+.004),(.025,zb+.024),(.020,zb+.034),(.007,zb+.039))])); H.ball(M,SK[(i+k)%3],(u-k*.002,y,zb+.051),.0145,6 if LIGHT else 10)
                if (i+k)%2: H.ball(M,COATS[(i+2)%6],(u+k*.002,y+s*-.002,zb+.0575),.0148,6 if LIGHT else 10)
        for z,t in((z1-.0068,.0032),(z1+.0068,.0032)): strip(M,GOLDL,[(-e,z),(e,z)],h+.0014,s,t,False)
        strip(M,BLACKL,[(-e,z1),(e,z1)],h+.0010,s,.0105,False); strip(M,GOLDL,[(-e,z2-.006),(e,z2-.006)],h+.0006,s,.0028,False); strip(M,GOLDL,[(-e,.146),(e,.146)],h+.0008,s,.0028,False)
        for k in(-1,1):   # doors: hinges, handle, rails to hold on, two steps
            x=k*(e-.105); M.box(VERM,(x,s*(h+.002),.282),(.100,.006,.272)); [strip(M,BLACKL,[(x+j*.0505,.147),(x+j*.0505,.418)],h+.0012,s,.0028,False) for j in(-1,1)]; M.box(PANE,(x,s*(h+.0045),.352),(.056,.003,.096)); strip(M,GOLDL,rounded(x-.031,x+.031,.301,.403,.008),h+.0062,s,.0038); lined(M,x-.036,x+.036,.166,.252,h+.0052,s,.010,.0070,.0030,inner=False); M.box(BRASS,(x-k*.036,s*(h+.009),.262),(.020,.005,.0055)); M.cyl(BRASS,(x-k*.040,s*(h+.004),.276),(x-k*.040,s*(h+.010),.276),.0055,8)
            [M.box(IRONB,(x+k*.048,s*(h+.005),z),(.012,.004,.010)) for z in(.175,.282,.395)]; [wire(M,BRASS,[(x+j*.062,s*(h+.001),.215),(x+j*.062,s*(h+.012),.222),(x+j*.062,s*(h+.012),.330),(x+j*.062,s*(h+.001),.337)],.0028,6) for j in(-1,1)]; [M.box(FRAMEB,(x,s*(h+a_),z),(.115,b_,.008)) for a_,b_,z in((.006,.040,.116),(.018,.044,.078))]; [M.box(FRAMEB,(x+j*.052,s*(h+.004),.100),(.006,.010,.052)) for j in(-1,1)]
        M.box(FRAMEB,(0,s*(h-.006),.128),(L-.32,.010,.022)); rivets(M,FRAMEB,[(-e+.24+i*.052,s*(h-.001),.128) for i in range(30)],(0,s,0),.0032); wire(M,IRONB,[(-.56,s*.125,.116),(-.24,s*.125,.074),(.24,s*.125,.074),(.56,s*.125,.116)],.0055,6); [M.cyl(IRONB,(k*.24,s*.125,.074),(k*.24,s*.125,.118),.0065,8) for k in(-1,1)]
        M.box(FRAMEB,(-.10,s*.122,.090),(.200,.050,.056)); [M.box(IRONB,(-.10+k*.050,s*.1475,.090),(.088,.003,.044)) for k in(-1,1)]; [M.box(BRIGHT,(-.10+k*.050,s*.150,.100),(.012,.003,.005)) for k in(-1,1)]; [M.cyl(FRAMEB,(.050,s*(.128-i*.050),.094),(.205,s*(.128-i*.050),.094),.022,14) for i in(0,1)]; [M.cyl(IRONB,(x,s*.128,.094),(x+.006,s*.128,.094),.0232,14) for x in(.080,.168)]
        [M.cyl(GRAPH,(-e,s*(h+.013),z2+.022),(e,s*(h+.013),z2+.022),.0055,6) for _ in(0,)]; [wire(M,GRAPH,[(k*(e-.105)+j,s*y,roof_(y)+.004) for j,y in((-.090,h-.004),(-.050,h-.018),(0,h-.022),(.050,h-.018),(.090,h-.004))],.0038,5) for k in(-1,1)]
    for i in range(1,12): x=-e+L*i/12; m=8 if LIGHT else 18; M.mesh(GRAPH,loft([[V((x+k*.0035,math.cos(math.pi*j/m)*(h+.0125+o_),z2+.018+math.sin(math.pi*j/m)**.75*(.085+o_))) for j in range(m+1)] for k,o_ in((-1,.0),(-1,.0032),(1,.0032),(1,.0))],cap=False))
    for i in range(n):   # torpedo ventilators, now on this side of the roof, now on that
        for y in((-.072,) if i%2 else (.072,-.072) if i in(0,4,8) else (.072,)): z=roof_(y); x=X[i]; M.cyl(GRAPH,(x,y,z-.004),(x,y,z+.014),.007,8); spun(M,GRAPH,[(.004,-.028),(.0115,-.013),(.0115,.013),(.004,.028)],(x,y,z+.019),"x",12,True)
    for k in(-1,1):
        for i in range(4): u=i%2; M.box(BLACKL if u else H.BLACK_,(k*(e+.005+.0105*i),0,.284-.004*u),(.0100,.176-.018*u,.292-.018*u))   # bellows to the next coach
        M.box(FRAMEB,(k*(e+.022),0,.135),(.044,.150,.008)); bogie(M,k*(e-.34)); [(M.cyl(FRAMEB,(k*e,y,.145),(k*(e+.024),y,.145),.0165,12,.013),M.cyl(STEEL,(k*(e+.020),y,.145),(k*(e+.038),y,.145),.0085,10),M.cyl(STEEL,(k*(e+.037),y,.145),(k*(e+.044),y,.145),.0225,16)) for y in(-.115,.115)]
        [strip(M,GOLDL,[(k*(e-.012),.150),(k*(e-.012),.268)],h+.0010,s,.0030,False) for s in(-1,1)]; [wire(M,IRONB,[(k*(e+.002),s*.135,.20),(k*(e+.012),s*.135,.205),(k*(e+.012),s*.135,.40),(k*(e+.002),s*.135,.405)],.0032,6) for s in(-1,1)]
    return M
def ring(M,m,x,r,zc,w,n=48): n=26 if LIGHT else n; M.mesh(m,loft([[V((u,math.cos(6.2832*i/n)*k,zc+math.sin(6.2832*i/n)*k)) for i in range(n)] for u,k in((x-w/2,r-.003),(x-w/2,r),(x+w/2,r),(x+w/2,r-.003))],cap=False))
def express():  # Opus: the big express, seen from its right side
    M=Mass("engine",.0028); r=.135; zc=.335; n=28 if LIGHT else 56; M.cyl(BOILER,(-.44,0,zc),(.62,0,zc),r,n); M.cyl(SMOKEB,(.615,0,zc),(.862,0,zc),r+.004,n)
    for x in(-.385,-.10,.18,.455): ring(M,BLACKL,x,r+.0022,zc,.0125); [ring(M,GOLDL,x+k*.0082,r+.0026,zc,.0036) for k in(-1,1)]
    ring(M,BRASS,.612,r+.0072,zc,.013); ring(M,SMOKEB,.856,r+.0075,zc,.012); rivets(M,SMOKEB,[],(1,0,0)); m=18
    for x in(.632,.842): [rivets(M,SMOKEB,[(x,math.cos(a)*(r+.004),zc+math.sin(a)*(r+.004))],(0,math.cos(a),math.sin(a)),.0034) for a in[math.pi*(-.18+1.36*i/m) for i in range(0,m+1,2 if LIGHT else 1)]]
    spun(M,SMOKEB,[(.122,.862),(.120,.872),(.104,.884),(.060,.893),(.001,.896)],(0,0,zc),"x",40); spun(M,BRIGHT,[(.127,.862),(.127,.869),(.121,.869)],(0,0,zc),"x",40); [M.box(SMOKEB,(.889,.052,zc+k*.050),(.008,.120,.013)) for k in(-1,1)]; M.cyl(BRIGHT,(.893,0,zc),(.914,0,zc),.0105,12); [M.box(BRIGHT,(.905+.005*i,0,zc),(.005,.066,.0065),Euler((.5+1.3*i,0,0))) for i in(0,1)]; M.box(BRASS,(.8965,0,zc+.072),(.004,.070,.022))
    # chimney, dome, sand dome, safety valves, whistle
    spun(M,SMOKEB,[(.074,.455),(.056,.468),(.044,.484),(.039,.505),(.041,.546)],(.74,0,0)); spun(M,COPPER,[(.041,.543),(.049,.548),(.054,.556),(.0535,.564),(.046,.569),(.037,.569),(.034,.556)],(.74,0,0)); M.cyl(H.BLACK_,(.74,0,.50),(.74,0,.553),.035,18)
    spun(M,BRASS,[(.080,.448),(.066,.460),(.056,.474),(.0525,.492),(.052,.510),(.047,.531),(.036,.547),(.018,.557),(.001,.559)],(.28,0,0),n=40); spun(M,BOILER,[(.062,.452),(.050,.463),(.0435,.476),(.042,.505)],(-.06,0,0)); spun(M,BRASS,[(.042,.503),(.0455,.506),(.0455,.511),(.042,.514)],(-.06,0,0)); spun(M,BOILER,[(.042,.512),(.036,.523),(.020,.531),(.001,.533)],(-.06,0,0)); M.cyl(BRASS,(-.06,0,.530),(-.06,0,.540),.007,8)
    M.box(BRASS,(-.285,0,zc+r+.004),(.082,.052,.016)); [spun(M,BRASS,[(.0135,.470),(.0115,.480),(.0115,.505),(.0150,.509),(.0150,.516),(.0090,.518)],(-.285+q,0,0),n=16) for q in(-.020,.020)]; wire(M,BRIGHT,[(-.320,0,.522),(-.245,0,.522)],.0034); spun(M,BRASS,[(.005,.455),(.005,.484),(.0095,.486),(.0095,.508),(.004,.514)],(-.395,.050,0),n=12)
    # frames, buffer beam
    M.box(FRAMEB,(.10,0,.150),(1.72,.17,.060)); M.box(VERM,(.955,0,.165),(.030,.335,.085)); [M.box(GOLDL,(.9712,0,z),(.002,.316,.0034)) for z in(.131,.199)]; [M.box(GOLDL,(.9712,y,.165),(.002,.0034,.068)) for y in(-.157,.157)]; [(M.cyl(VERM,(.968,y,.165),(1.000,y,.165),.024,16,.0165),M.cyl(BRIGHT,(.998,y,.165),(1.032,y,.165),.0105,12),spun(M,BRIGHT,[(.0105,1.030),(.031,1.032),(.031,1.038),(.001,1.043)],(0,y,.165),"x",22)) for y in(-.112,.112)]; M.box(BRIGHT,(.985,0,.165),(.030,.012,.020)); wire(M,IRONB,[(.990,.010,.158),(.996,.012,.130),(.986,.014,.105),(.976,.016,.128)],.0052); wire(M,H.BLACK_,[(.975,-.040,.150),(.992,-.042,.205),(1.000,-.042,.190),(1.000,-.042,.130)],.0062)
    for s in(-1,1):
        M.box(FRAMEB,(.18,s*.146,.235),(1.42,.070,.009)); M.box(VERM,(.18,s*.1785,.228),(1.42,.006,.026)); [strip(M,GOLDL,[(-.527,z),(.887,z)],.1822,s,.0032,False) for z in(.2185,.2375)]; rivets(M,VERM,[(-.51+i*.0405,s*.1815,.228) for i in range(35)],(0,s,0),.0026)
        M.mesh(FRAMEB,loft([[V((x,s*y,z)) for y,z in((.111,z_),(.181,z_),(.181,z_-.009),(.111,z_-.009))] for x,z_ in((.888,.2395),(.910,.2375),(.928,.228),(.944,.214),(.968,.2095))]))
        # handrail, ejector pipe, feed pipe with its valve, sand pipes
        y=r+.022; z=zc+.064; wire(M,BRASS,[(-.435,s*y,z),(.815,s*y,z)],.0048); [(M.cyl(BRASS,(x,s*(r-.016),z-.012),(x,s*(y-.003),z),.0042,6),H.ball(M,BRASS,(x,s*y,z),.0085,8)) for x in(-.40,-.10,.18,.455,.70,.81)]; a=-.12; Y=lambda a,o_:s*math.cos(a)*(r+o_); Z=lambda a,o_:zc+math.sin(a)*(r+o_); wire(M,COPPER,[(-.44,Y(a,.012),Z(a,.012)),(.60,Y(a,.012),Z(a,.012)),(.655,Y(a,.013),Z(a,.013)),(.690,Y(a-.10,.008),Z(a-.10,.008)),(.700,Y(a-.3,-.004),Z(a-.3,-.004))],.0085,10); [ring_(M,x,Y(a,.012),Z(a,.012)) for x in(-.25,.04,.32,.56)]
        M.cyl(BRASS,(.375,Y(.32,-.004),Z(.32,-.004)),(.375,Y(.32,.026),Z(.32,.026)),.0135,12); M.cyl(BRASS,(.375,Y(.32,.022),Z(.32,.022)-.012),(.375,Y(.32,.022),Z(.32,.022)+.018),.0085,10); wire(M,COPPER,[(.375,Y(.32,.022),Z(.32,.022)-.008),(.375,s*(r+.026),.330),(.382,s*(r+.024),.285),(.400,s*(r+.018),.240)],.0062)
        # splashers with brass beading; the middle one carries a plate
        for i,x in enumerate((-.30,-.02,.26)):
            wheel(M,x,s*.083,.112,CREAMW,14); R=.1285; c=RT+.112; a0=math.asin((.2395-c)/R); m=8 if LIGHT else 20; arc=lambda R,k0=0: [(x+R*math.cos(a0+k0+(math.pi-2*(a0+k0))*j/m),c+R*math.sin(a0+k0+(math.pi-2*(a0+k0))*j/m)) for j in range(m+1)]; M.prism(VERM,arc(R),min(s*.100,s*.158),max(s*.100,s*.158),"y"); strip(M,BRASS,arc(R-.0030),.1592,s,.0068,False); strip(M,GOLDL,arc(R-.0150,.16),.1590,s,.0030,False); strip(M,BLACKL,arc(R-.0110,.12),.1586,s,.0060,False); strip(M,GOLDL,[(x-.092,.2465),(x+.092,.2465)],.1590,s,.0030,False)
            if i==1: strip(M,BRASS,arc(R-.034,.42),.1602,s,.0230,False); strip(M,VERM,arc(R-.034,.46),.1614,s,.0150,False)
        for x in(.56,.80): wheel(M,x,s*.083,.056,CREAMW,10)
        wheel(M,-.56,s*.083,.066,CREAMW,10); M.box(FRAMEB,(-.56,s*.116,RT+.066),(.070,.020,.060)); [M.box(IRONB,(-.56,s*.120,RT+.100+.0055*i),(.170-.036*i,.014,.0042)) for i in range(4)]
        # cylinder with its valve chest, slide bars
        c=.168; yc=s*.148; M.cyl(BOILER,(.572,yc,c),(.788,yc,c),.0455,14 if LIGHT else 32); M.box(BOILER,(.68,s*.140,.212),(.190,.076,.046)); [ring2(M,GOLDL,x,yc,c,.0466,.0030) for x in(.594,.766)]; [ring2(M,BLACKL,x,yc,c,.0462,.0070) for x in(.600,.760)]; [spun(M,BRIGHT,[(.047,0),(.047,k*.010),(.038,k*.014),(.016,k*.018),(.016,k*.026),(.001,k*.027)],(x,yc,c),"x",28) for x,k in((.786,1),(.574,-1))]; [M.cyl(BRIGHT,(.796,yc+math.cos(a)*.040,c+math.sin(a)*.040),(.803,yc+math.cos(a)*.040,c+math.sin(a)*.040),.0040,6) for a in[i*math.pi/4 for i in range(8)]]
        M.cyl(BOILER,(.590,s*.158,.216),(.772,s*.158,.216),.0205,14); [M.cyl(BRIGHT,(x,s*.158,.216),(x+k*.012,s*.158,.216),.0180,12,.012) for x,k in((.772,1),(.590,-1))]; [M.cyl(COPPER,(x,yc,c-.044),(x,yc+s*.004,c-.066),.0042,6) for x in(.602,.680,.758)]; M.cyl(BRASS,(.640,s*.170,.232),(.640,s*.170,.250),.0075,8)
        [M.box(BRIGHT,(.440,s*.150,c+k*.0235),(.232,.012,.0075)) for k in(-1,1)]; M.box(FRAMEB,(.330,s*.143,.196),(.016,.040,.090))
        # the rods. Bright ones that move are of STEEL: rail.py finds them by that name, by place and by length
        pz=RT+.078; rod(M,STEEL,(-.27,pz),(.29,pz),.0225,.0225,.0190,s*.1240,.0100); [M.cyl(STEEL,(x,s*.112,pz),(x,s*.1335,pz),.0125,12) for x in(-.27,.29)]; M.cyl(STEEL,(.01,s*.112,pz),(.01,s*.1480,pz),.0125,12); rod(M,STEEL,(.01,pz),(.362,c),.0235,.0150,.0200,s*.1385,.0105); M.prism(STEEL,[(.336,c-.0185),(.336,c+.0185),(.392,c+.0185),(.398,c+.0075),(.560,c+.0075),(.560,c-.0075),(.398,c-.0075),(.392,c-.0185)],s*.150-.009,s*.150+.009,"y")
        rod(M,STEEL,(.01,pz),(-.008,pz+.020),.0130,.0095,.0130,s*.1510,.0070); rod(M,STEEL,(-.008,pz+.020),(.408,.190),.0095,.0085,.0090,s*.1580,.0060)
        L_=[(.408+.10-.10*math.cos(a)-.005*k,.205+.075*math.sin(a)) for k,A in((-1,(-.45,-.15,.15,.45)),(1,(.45,.15,-.15,-.45))) for a in A]; M.prism(BRIGHT,L_,s*.150-.006,s*.150+.006,"y"); M.box(BRIGHT,(.500,s*.158,.214),(.180,.006,.0085)); rod(M,BRIGHT,(.548,.216),(.548,.178),.0080,.0070,.0070,s*.164,.0050)
        # lamps on the beam, steps
        lamp(M,.945,s*.105,.232); [M.box(FRAMEB,(.905,s*.165,z),(.060,.030,.006)) for z in(.150,.105)]; [M.box(FRAMEB,(.905+k*.028,s*.165,.160),(.005,.008,.115)) for k in(-1,1)]
    lamp(M,.835,0,zc+r+.006)
    # the cab: sheets with real openings, and two people in it
    x0,x1=-.80,-.44; h=.1675; M.box(FRAMEB,(-.63,0,.215),(.38,.300,.024)); M.box(FRAMEB,(-.855,0,.224),(.11,.17,.006)); M.box(BOILER,(x1-.004,0,.268),(.008,2*h,.090)); M.box(BOILER,(x1-.004,0,.4665),(.008,2*h,.023)); [M.box(BOILER,(x1-.004,s*.150,.384),(.008,.035,.145)) for s in(-1,1)]; M.box(BOILER,(x1-.004,0,.384),(.008,.150,.145)); [M.box(BOILER,(x1-.004,s*.104,.3275),(.008,.058,.032)) for s in(-1,1)]; [ring2(M,BRASS,x1+.004,s*.104,.402,.034,.006) for s in(-1,1)]
    M.cyl(SMOKEB,(-.470,0,.330),(-.448,0,.330),.120,28); M.cyl(FIRE,(-.4725,0,.285),(-.4705,0,.285),.026,14); [(M.cyl(BRASS,(-.480,y,z),(-.470,y,z),q,12),M.cyl(LINEN,(-.4815,y,z),(-.4798,y,z),q*.78,12)) for y,z,q in((-.050,.405,.017),(.0,.418,.020),(.052,.402,.016))]; [wire(M,COPPER,[(-.474,y,.300),(-.480,y,.345),(-.474,y*.8,.385)],.0042) for y in(-.075,-.030,.035,.078)]; wire(M,BRIGHT,[(-.485,-.030,.372),(-.492,-.075,.352)],.0040)
    for s in(-1,1):
        y=s*(h-.004); [M.box(BOILER,((a+b)/2,y,(c+d)/2),(b-a,.008,d-c)) for a,b,c,d in((-.735,x1,.216,.343),(-.500,x1,.343,.450),(-.735,-.668,.343,.450),(x0,x1,.450,.480))]; lined(M,-.722,x1-.012,.232,.330,h+.0008,s,.016); strip(M,GOLDL,[(-.735,.4640),(x1,.4640)],h+.0010,s,.0032,False); strip(M,BRASS,rounded(-.671,-.497,.340,.453,.012),h+.0014,s,.0075); M.box(MAHOG,(-.584,s*(h+.004),.3435),(.172,.022,.008))   # the arm rest
        wire(M,BRASS,[(x0+.006,s*(h-.002),.222),(x0+.006,s*(h+.002),.455)],.0046); wire(M,BRASS,[(-.745,s*(h+.002),.250),(-.745,s*(h+.012),.258),(-.745,s*(h+.012),.352),(-.745,s*(h+.002),.360)],.0040); rivets(M,BOILER,[(x1-.006,s*h,.235+.024*i) for i in range(10)],(0,s,0),.0026); [M.box(FRAMEB,(-.768,s*.160,z),(.070,.044,.007)) for z in(.158,.105)]; [M.box(FRAMEB,(-.768+k*.033,s*.158,.160),(.006,.010,.118)) for k in(-1,1)]; M.box(GRAPH,(-.635,s*(h+.0165),.4850),(.450,.008,.008)); spun(M,BRASS,[(.030,0),(.030,s*.003),(.026,s*.0042)],(0,0,0),"x",4) if False else None
    roofed(M,GRAPH,.46,.335,.478,.060,-.640,.02,12 if LIGHT else 28); [M.mesh(GRAPH,loft([[V((x+k*.0035,math.cos(math.pi*j/12)*(h+.0205+o_),.478+math.sin(math.pi*j/12)**.75*(.060+o_))) for j in range(13)] for k,o_ in((-1,0),(-1,.0035),(1,.0035),(1,0))],cap=False)) for x in(-.866,-.725,-.555,-.413)]; M.box(GRAPH,(-.640,0,.5405),(.120,.110,.010)); M.box(GRAPH,(-.640,0,.5490),(.132,.122,.006))
    man(M,-.578,-.128,.262,-.25,1.12,arms=[((-.023,0,.106),(-.040,-.030,.080),(-.002,-.046,.0795)),((.023,0,.106),(.034,-.010,.084),(.044,-.004,.100))]); man(M,-.752,-.045,.225,1.35,1.12,COATS[3],[((-.023,0,.106),(-.030,-.020,.080),(-.012,-.040,.066)),((.023,0,.106),(.034,-.012,.082),(.022,-.036,.080))],face=1); wire(M,MAHOG,[(-.735,-.075,.345),(-.800,-.030,.262)],.0036); M.box(BRIGHT,(-.815,-.020,.245),(.034,.030,.005),Euler((0,-.7,0)))
    return M
def ring_(M,x,y,z): M.cyl(BRASS,(x-.006,y,z),(x+.006,y,z),.0115,8)
def ring2(M,m,x,y,z,r,w): n=16 if LIGHT else 32; M.mesh(m,loft([[V((u,y+math.cos(6.2832*i/n)*k,z+math.sin(6.2832*i/n)*k)) for i in range(n)] for u,k in((x-w/2,r-.004),(x-w/2,r),(x+w/2,r),(x+w/2,r-.004))],cap=False))
def lamp(M,x,y,z): M.box(SMOKEB,(x,y,z+.026),(.038,.036,.040)); M.cyl(SMOKEB,(x,y,z+.045),(x,y,z+.058),.015,10,.009); wire(M,BRASS,[(x,y-.012,z+.052),(x,y-.009,z+.070),(x,y+.009,z+.070),(x,y+.012,z+.052)],.0022,5); M.cyl(BRASS,(x+.018,y,z+.027),(x+.026,y,z+.027),.0165,14); M.cyl(LAMPG,(x+.025,y,z+.027),(x+.029,y,z+.027),.0135,14)
def tender():
    M=Mass("tender",.003); h=.1625; e=.46; M.box(FRAMEB,(0,0,.147),(.92,.290,.034)); M.box(BOILER,(0,0,.268),(.92,2*h,.212)); M.box(H.BLACK_,(.06,0,.372),(.74,2*h-.02,.006)); M.box(BOILER,(-.385,0,.380),(.15,2*h,.020))
    for s in(-1,1):
        M.box(BOILER,(0,s*(h-.005),.388),(.92,.010,.034)); wire(M,BRASS,[(-e,s*(h-.004),.406),(e-.02,s*(h-.004),.406),(e-.002,s*(h-.004),.392)],.0062); lined(M,-e+.022,e-.022,.196,.372,h+.0008,s,.022,.0100,.0040); lined(M,-e+.052,e-.052,.226,.342,h+.0008,s,.014,.0060,.0024,inner=False); strip(M,BRASS,[(-e,.172),(e,.172)],h+.0012,s,.0062,False); rivets(M,BOILER,[(-e+.012+i*.0236,s*h,.184) for i in range(39)]+[(-e+.012+i*.0236,s*h,.384) for i in range(39)]+[(k*(e-.010),s*h,.205+.024*i) for k in(-1,1) for i in range(8)],(0,s,0),.0027)
        for z in(.424,.441): wire(M,IRONB,[(-.300,s*(h-.010),z),(.440,s*(h-.010),z)],.0040,6)
        [M.cyl(IRONB,(x,s*(h-.010),.400),(x,s*(h-.010),.444),.0045,6) for x in(-.30,-.115,.07,.255,.44)]; wire(M,BRASS,[(e-.010,s*(h+.002),.215),(e-.010,s*(h+.012),.224),(e-.010,s*(h+.012),.360),(e-.010,s*(h+.002),.370)],.0040); M.box(FRAMEB,(0,s*.150,.143),(.90,.010,.036)); [M.box(FRAMEB,(k*.415,s*.158,z),(.070,.036,.007)) for k in(-1,1) for z in(.080,.122)]; [M.box(FRAMEB,(k*.415+j*.032,s*.152,.108),(.006,.008,.064)) for k in(-1,1) for j in(-1,1)]; rivets(M,FRAMEB,[(-.40+i*.050,s*.155,.146) for i in range(17)],(0,s,0),.0030)
    bogie(M,-.24); bogie(M,.24); [M.cyl(BRIGHT,(-e,y,.150),(-e-.040,y,.150),.009,10) for y in(-.115,.115)]; [M.cyl(BRIGHT,(-e-.038,y,.150),(-e-.044,y,.150),.0225,16) for y in(-.115,.115)]; spun(M,BRASS,[(.034,.390),(.034,.402),(.030,.408),(.008,.412),(.001,.412)],(-.385,-.040,0),n=20); M.box(BRIGHT,(-.385,-.040,.415),(.060,.008,.005)); M.box(MAHOG,(-.385,.080,.405),(.110,.085,.032)); wire(M,IRONB,[(-.33,.125,.452),(.36,.125,.462)],.0050); wire(M,IRONB,[(-.33,.108,.456),(.30,.112,.452)],.0045)
    hz=lambda x,y: .372+.092*(1-(abs(x-.02)/.36)**2.6)*(1-(abs(y)/.150)**2.4)*(1 if x<.10 else 1-.55*(x-.10)/.28); k=random.Random(4); J=[-.30+.68*i/14 for i in range(15)]; M.mesh(H.BLACK_,loft([[V((x,-.145+.29*j/10,max(.372,hz(x,-.145+.29*j/10)-.012))) for j in range(11)] for x in J],closed_ring=False,cap=False))   # the heap below the lumps
    b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=1,radius=1); I=[v.co.copy() for v in b.verts]; F=[[v.index for v in f.verts] for f in b.faces]; b.free(); I0=[V(p) for p in((-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1))]; F0=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]; vs=[];fs=[]
    for i in range(210 if LIGHT else 520):
        x=k.uniform(-.30,.39); y=k.uniform(-.143,.143); u=k.random(); q=(.014+.022*u**2.0)*(1.15 if LIGHT else 1); R=Euler((k.random()*6,k.random()*6,k.random()*6)).to_matrix(); S=(k.uniform(.75,1.2),k.uniform(.65,1.0),k.uniform(.6,.95)); c=V((x,y,max(.378,hz(x,y))+k.uniform(-.004,.006))); P_,Q_=I0,F0; g=.64; j=len(vs); vs+=[c+R@V((v.x*S[0]*k.uniform(.78,1.15),v.y*S[1]*k.uniform(.78,1.15),v.z*S[2]*k.uniform(.78,1.15)))*q*g for v in P_]; fs+=[tuple(j+a for a in f) for f in Q_]
    me=bpy.data.meshes.new("coal"); me.from_pydata([tuple(v) for v in vs],[],fs); M.mesh(COAL,me); bpy.data.meshes.remove(me); return M
def put(M,p,t,L=1.4,turned=False):  # stands on its two bogies: its middle lies a little inside the curve
    a,_=p.pos(t-L*TS/2*.7); b,_=p.pos(t+L*TS/2*.7); return M.done(frame((a+b)/2,(b-a).normalized()*(-1 if turned else 1))@Matrix.Scale(TS,4))
KINDS=("bus","diesel","tank")   # three small trains for the subagents; seen from afar they differ in shape as well as in colour
SMALL=(("Explore","#c99c00",INNER,-6.72),("Review","#2f8a52",MID,9.95),("Tests","#2a68ad",INNER,6.72))   # name, colour, track, x of the place where it rests in the still
def railcar(c,name,L=1.12,kind=None):  # [front, rear]: two units that drive along +x, each at most 1.12 long
    kind=kind or dict(Explore="bus",Tests="diesel",Review="tank").get(name) or KINDS[sum(map(ord,name))%3]; return dict(bus=railbus,diesel=diesel,tank=tankengine)[kind](c,name)
def _paints(c,name): c0=tuple(int(c.lstrip("#")[i:i+2],16) for i in(0,2,4)); dark="#%02x%02x%02x"%tuple(int(q*.42) for q in c0); return livery("car_"+name,c,.40,"#6b5a48"),livery("cardark_"+name,dark,.42)
SKIRT=livery("skirt","#2b2926",.55); LINE=enamel("lining","#efe2bd",.42); TIN=livery("tinroof","#8f8d86",.55,"#5a5752"); CREAMR=livery("creamroof","#dccfae",.5,"#8a7a5c"); BEAM=livery("beamred","#a02c22",.42)
def _frame(M,m,x0,x1,z0,z1,y,t=.0035):  # a thin painted line around a panel, on both sides
    for s in(-1,1): [M.box(m,((x0+x1)/2,s*y,z),(x1-x0,.0022,t)) for z in(z0,z1)]; [M.box(m,(x,s*y,(z0+z1)/2),(t,.0022,z1-z0)) for x in(x0,x1)]
def _lamp(M,x,y,z,k=1,r=.017): M.cyl(H.BLACK_,(x-k*.020,y,z),(x+k*.010,y,z),r*1.22,16); M.cyl(BRASS,(x+k*.008,y,z),(x+k*.012,y,z),r*1.26,16); M.cyl(LAMPG,(x+k*.010,y,z),(x+k*.015,y,z),r,14)
def _ends(M,x,k,w=.30,m=None):  # beam, buffers, hook, pipe
    M.box(m or BEAM,(x,0,.145),(.022,w*.94,.052)); [(M.cyl(H.BLACK_,(x,y,.147),(x+k*.026,y,.147),.0125,12),M.cyl(STEEL,(x+k*.026,y,.147),(x+k*.042,y,.147),.0075,10),M.cyl(STEEL,(x+k*.040,y,.147),(x+k*.048,y,.147),.021,18)) for y in(-.088,.088)]; M.box(IRONB,(x+k*.018,0,.142),(.040,.012,.018)); M.mesh(H.BLACK_,tube([(x+k*.012,.034,.135),(x+k*.026,.036,.112),(x+k*.016,.040,.090)],.0055,6))
def _axle(M,x,r=.056,m=None,spokes=0):
    for s in(-1,1): wheel(M,x,s*.083,r,m,spokes); M.box(FRAMEB,(x,s*.118,RT+r),(.052,.020,.040)); M.box(FRAMEB,(x,s*.118,RT+r+.030),(.150,.014,.008)); M.box(FRAMEB,(x,s*.118,RT+r+.021),(.105,.014,.007))
def _roofed(M,m,L,w,z,h,x0,over=.012,ribs=0): roofed(M,m,L,w,z,h,x0,over,14); [M.mesh(m,loft([[V((x0-L/2+L*(i+.5)/ribs+k*.0035,math.cos(math.pi*j/14)*(w/2+over+o_),z+math.sin(math.pi*j/14)**.75*(h+o_))) for j in range(15)] for k,o_ in((-1,-.003),(-1,.0028),(1,.0028),(1,-.003))],cap=False)) for i in range(ribs)]
def _glazing(M,xs,w,z,q,h,y,frame,curtain=True):
    for s in(-1,1):
        for x in xs:
            M.box(PANE,(x,s*(y+.0004),z),(q,.004,h)); [M.box(frame,(x,s*(y+.0018),z+k*h/2),(q+.010,.006,.0060)) for k in(-1,1)]; [M.box(frame,(x+k*q/2,s*(y+.0018),z),(.0060,.006,h)) for k in(-1,1)]; M.box(frame,(x,s*(y+.0014),z+h*.18),(q,.0045,.0045))
            if curtain: M.box(H.CURTAIN,(x-q*.34,s*(y+.0022),z),(q*.20,.002,h*.94))
def railbus(c,name):  # a little bus on four wheels, with a trailer for bags and bicycles
    m,dk=_paints(c,name); out=[]
    for k,L,x0 in((1,.90,-.105),(-1,.66,.225)):
        M=Mass(name,.0045); w=.292; z0,zb,z1=.145,.292,.432; a,b=x0-L/2,x0+L/2; n=10
        prof=lambda x,ins: [V((x,s*(w/2-ins),z)) for s,z in((-1,z0),(-1,zb),(-1,z1),(1,z1),(1,zb),(1,z0))]
        M.box(FRAMEB,(x0,0,.130),(L-.08,.22,.030)); M.box(m,(x0,0,(z0+zb)/2),(L-.05,w,zb-z0)); M.box(m,(x0,0,(zb+z1)/2),(L-.07,w-.004,z1-zb)); M.box(LINE,(x0,0,z1-.006),(L-.045,w+.002,.022)); M.box(dk,(x0,0,z0+.010),(L-.045,w+.004,.022)); M.box(dk,(x0,0,zb),(L-.045,w+.006,.009))
        for e,sgn in((b,1),(a,-1)): M.mesh(m,loft([[V((e-sgn*.030+sgn*d*(1-.22*(abs(y)/(w/2))**2.5),y,z)) for y in[w/2*q/6 for q in range(-6,7)]] +[V((e-sgn*.040,y,z)) for y in[w/2*q/6 for q in range(6,-7,-1)]] for z,d in((z0,.026),(zb-.03,.030),(zb,.030))])); M.mesh(m,loft([[V((e-sgn*.030+sgn*d*(1-.22*(abs(y)/(w/2))**2.5),y,z)) for y in[w/2*.985*q/6 for q in range(-6,7)]]+[V((e-sgn*.040,y,z)) for y in[w/2*.985*q/6 for q in range(6,-7,-1)]] for z,d in((zb,.029),(z1,.022))])); [M.box(PANE,(e-sgn*.002-sgn*(.004 if y else 0),y,.368),(.006,.076,.092),Euler((0,sgn*-.06,-sgn*(y/.1)*.16))) for y in(-.092,0,.092)]
        _roofed(M,CREAMR,L-.005,w-.006,z1+.004,.062,x0,.012,5); door=x0+k*L*.5-k*.150 if k>0 else x0; xs=[a+.075+.108*(i+.5) for i in range(int((L-.13)/.108))]; xs=[x for x in xs if abs(x-door)>.085]; _glazing(M,xs,w,.362,.082,.092,w/2-.002,dk)
        for s in(-1,1): M.box(m,(door,s*(w/2+.001),.292),(.092,.007,.268)); [M.box(PANE,(door+o_*.022,s*(w/2+.005),.352),(.034,.003,.110)) for o_ in(-1,1)]; M.box(BRASS,(door+.040,s*(w/2+.008),.262),(.005,.006,.050)); M.box(FRAMEB,(door,s*(w/2+.018),.118),(.110,.044,.010)); [M.box(LINE,(x0,s*(w/2+.0008),z),(L-.09,.0025,.0034)) for z in(.186,.270)]
        [_axle(M,x0+q*L*.27,.056) for q in(-1,1)]; M.box(FRAMEB,(x0,0,.095),(L*.24,.17,.050)); _ends(M,b-.002,1); _ends(M,a+.002,-1)
        if k>0:   # radiator, one big lamp, horn, a rack with bags on the roof
            M.box(dk,(b+.001,0,.222),(.010,.115,.082)); [M.box(STEEL,(b+.007,0,.190+i*.0105),(.004,.100,.0035)) for i in range(7)]; _lamp(M,b+.008,0,.286,1,.021); [_lamp(M,b+.002,y,.196,1,.0125) for y in(-.108,.108)]; M.cyl(BRASS,(b-.10,.06,.512),(b-.03,.06,.512),.0065,10,.0125)
            for y in(-.075,.075): M.cyl(BRASS,(a+.10,y,.522),(x0+.12,y,.522),.0042,6); [M.cyl(BRASS,(x,y,.485),(x,y,.522),.0035,6) for x in(a+.10,x0-.10,x0+.12)]
            for x,y,sx,sy,sz,q in((a+.18,-.02,.10,.07,.045,0),(a+.30,.020,.080,.09,.055,2),(a+.20,.045,.06,.045,.035,3)): M.box(H.DOORS[q],(x,y,.498+sz/2),(sx,sy,sz))
        else: [M.box(GRAPH,(x0+q*.18,0,.500),(.080,.085,.018)) for q in(-1,1)]
        out.append(M)
    return out
def diesel(c,name):  # two rounded coaches with a driver at the front, a silver roof and a cream band
    m,dk=_paints(c,name); out=[]; L=1.12
    for k in(1,-1):
        M=Mass(name,.0035); w=.300; z0,zb,z1=.138,.290,.428; ez=lambda x: max(0,((k*x)/(L/2)-.62)/.38)
        def ring(x,z0_,z1_,g=0): e=ez(x); s=w/2+g-.052*e**2.4; return [V((x,-s,z0_)),V((x,-s,z1_)),V((x,s,z1_)),V((x,s,z0_))]
        X=[-L/2+L*i/22 for i in range(23)]; Z=lambda x,z: z; nose=lambda x,z: x-k*.075*ez(x)*max(0,(z-zb)/(z1-zb)) if k*x>0 else x
        for mm,a_,b_,g in((m,z0,zb,0),(LINE,zb,z1-.022,-.002),(m,z1-.024,z1+.004,.001)):
            R=[]
            for x in X: q=ring(x,a_,b_,g); R.append([V((nose(v.x,v.z),v.y,v.z)) for v in q])
            M.mesh(mm,loft(R))
        R=[]
        for x in X: e=ez(x); s=w/2+.010-.052*e**2.4; h=.074-.030*e**2; R.append([V((nose(x,z1),math.cos(math.pi*j/14)*s,z1+.002+math.sin(math.pi*j/14)**.72*h)) for j in range(15)])
        M.mesh(TIN,loft(R)); [M.mesh(TIN,loft([[V((x+q*.0035,math.cos(math.pi*j/14)*(w/2+.010+o_),z1+.002+math.sin(math.pi*j/14)**.72*(.074+o_))) for j in range(15)] for q,o_ in((-1,-.003),(-1,.0028),(1,.0028),(1,-.003))],cap=False)) for x in[k*(-.50+.135*i) for i in range(6)]]
        xs=[-k*.41+k*(.112*(i+.5)) for i in range(6)]; _glazing(M,xs,w,.356,.086,.086,w/2-.002,dk); xd=-k*.470; xc=k*.350
        for s in(-1,1):
            for x,big in((xd,.080),(xc,.062)): M.box(m,(x,s*(w/2+.001),.288),(big,.007,.272)); M.box(PANE,(x,s*(w/2+.005),.352),(big*.62,.003,.092)); M.box(BRASS,(x+k*big*.38,s*(w/2+.008),.262),(.005,.006,.048)); [M.box(dk,(x+q*big*.54,s*(w/2+.0012),.288),(.0032,.006,.272)) for q in(-1,1)]; M.box(FRAMEB,(x,s*(w/2+.012),.112),(big+.02,.036,.009))
            M.box(dk,(-k*.02,s*(w/2+.0014),zb),(L*.93,.005,.0085)); [M.box(LINE,(-k*.03,s*(w/2+.0008),z),(L*.86,.0025,.0036)) for z in(.182,.262)]; M.box(SKIRT,(-k*.03,s*(w/2-.010),.128),(L*.86,.014,.030)); [M.box(SKIRT,(x,s*.118,.100),(.150,.034,.050)) for x in(-.05,.12)]; [M.box(STEEL,(x+q*.022,s*(w/2+.001),.222),(.0035,.003,.040)) for x in(-k*.20,k*.16) for q in(-1.5,-.5,.5,1.5)]
        [bogie(M,q*L*.29) for q in(-1,1)]; [(M.box(GRAPH,(x,0,.508),(.105,.100,.024)),[M.box(FRAMEB,(x+q*.030,0,.521),(.010,.090,.003)) for q in(-1,0,1)]) for x in(-k*.33,-k*.02)]; M.cyl(IRONB,(k*.16,.050,.495),(k*.16,.050,.545),.014,12); M.cyl(IRONB,(k*.16,-.050,.495),(k*.16,-.050,.545),.014,12)
        e=k*L/2; slope=-k*math.atan2(.075,.138)
        for y,ww in((-.056,.094),(.056,.094)): M.box(PANE,(e-k*.034,y,.366),(.006,ww,.088),Euler((0,slope,0))); [M.box(dk,(e-k*(.034+(z-.366)*.54)+k*.002,y,z),(.006,ww+.008,.006)) for z in(.322,.410)]
        M.box(dk,(e-k*.033,0,.366),(.008,.012,.094),Euler((0,slope,0))); [_lamp(M,e+k*.003,y,.232,k,.0165) for y in(-.074,.074)]; M.box(LINE,(e+k*.001,0,.262),(.004,.180,.0040)); M.box(LINE,(e+k*.001,0,.182),(.004,.180,.0040)); M.box(H.BLACK_,(e-k*.070,0,.452),(.050,.110,.026)); M.box(LINE,(e-k*.044,0,.452),(.004,.092,.016)); _ends(M,e-k*.004,k,.25); M.box(SKIRT,(-e,0,.290),(.05,.19,.27)); out.append(M)
    return out
def tankengine(c,name):  # a small tank engine with six wheels, and a coach of its own
    m,dk=_paints(c,name); M=Mass(name,.004); x0=.02; zc=.318; r=.094
    M.box(FRAMEB,(x0,0,.142),(1.00,.20,.048)); M.box(H.BLACK_,(x0,0,.178),(1.02,.300,.014)); M.cyl(m,(-.12,0,zc),(.40,0,zc),r,32); M.cyl(H.BLACK_,(.39,0,zc),(.515,0,zc),r+.004,32); M.cyl(STEEL,(.510,0,zc),(.522,0,zc),r*.84,28); M.cyl(H.BLACK_,(.520,0,zc),(.528,0,zc),r*.70,24); M.cyl(BRASS,(.526,0,zc),(.536,0,zc),r*.18,14); [M.cyl(BRASS,(x-.004,0,zc),(x+.004,0,zc),r+.0035,32) for x in(.10,.27,.385)]
    M.cyl(H.BLACK_,(.445,0,zc+r-.015),(.445,0,zc+r+.075),.028,18,.033); M.cyl(BRASS,(.445,0,zc+r+.070),(.445,0,zc+r+.084),.039,18); M.cyl(BRASS,(.185,0,zc+r-.015),(.185,0,zc+r+.030),.040,18,.037); H.ball(M,BRASS,(.185,0,zc+r+.030),.037,16); [M.cyl(BRASS,(-.045,y,zc+r-.01),(-.045,y,zc+r+.040),.008,8) for y in(-.014,.014)]; M.cyl(H.BLACK_,(.325,0,zc+r-.01),(.325,0,zc+r+.024),.024,14,.020)
    for s in(-1,1):   # side tanks with lining, steps, rods
        M.box(m,(.110,s*.121,.276),(.46,.056,.182)); M.box(m,(.110,s*.121,.370),(.45,.050,.010)); M.cyl(BRASS,(.22,s*.121,.372),(.22,s*.121,.386),.016,14); M.box(BRASS,(.10,s*.151,.285),(.150,.004,.034)); M.box(dk,(.10,s*.1535,.285),(.136,.003,.022))
        [wheel(M,x,s*.083,.074,m,10) for x in(-.27,0,.27)]; M.box(STEEL,(0,s*.128,RT+.055),(.60,.009,.018)); M.box(STEEL,(.17,s*.139,RT+.066),(.36,.009,.017),Euler((0,-.03,0))); [M.cyl(STEEL,(x,s*.10,RT+.055),(x,s*.146,RT+.055),.012,10) for x in(-.27,0,.27)]; M.box(m,(.430,s*.130,.160),(.150,.060,.070)); M.cyl(STEEL,(.350,s*.130,.160),(.512,s*.130,.160),.026,16); M.cyl(BRASS,(-.10,s*(r+.016),zc+.070),(.48,s*(r+.016),zc+.070),.0038,6); M.box(FRAMEB,(-.36,s*.158,.105),(.080,.030,.008)); M.box(FRAMEB,(-.36,s*.158,.140),(.080,.030,.008)); M.box(FRAMEB,(-.36,s*.170,.122),(.008,.008,.050))
    _frame(M,LINE,-.100,.320,.205,.348,.1502,.0042); M.box(m,(-.225,0,.262),(.215,.302,.156)); [M.box(m,(-.225+q*.100,s*.147,.395),(.020,.010,.120)) for q in(-1,1) for s in(-1,1)]; [M.box(H.BLACK_,(-.225,s*.120,.395),(.180,.004,.110)) for s in(-1,1)]; [M.box(m,(-.225+q*.103,0,.395),(.012,.290,.120)) for q in(-1,1)]; [M.cyl(PANE,(-.225+q*.110,y,.402),(-.225+q*.112,y,.402),.026,18) for q in(-1,1) for y in(-.075,.075)]; [M.cyl(BRASS,(-.225+q*.108,y,.402),(-.225+q*.1105,y,.402),.031,18) for q in(-1,1) for y in(-.075,.075)]; roofed(M,GRAPH,.27,.300,.452,.044,-.225,.016); M.box(GRAPH,(-.225,0,.498),(.080,.090,.010)); _frame(M,LINE,-.320,-.132,.205,.330,.1524,.0042)
    M.box(m,(-.405,0,.258),(.150,.296,.150)); _frame(M,LINE,-.468,-.342,.205,.316,.1494,.0042); [M.box(H.BLACK_,(random.uniform(-.455,-.36),random.uniform(-.10,.10),.336+random.uniform(0,.022)),(.034,.032,.028),Euler((random.random()*3,random.random()*3,0))) for _ in range(46)]; _ends(M,.535,1); _ends(M,-.490,-1); [_lamp(M,.545,y,.196,1,.0145) for y in(-.112,.112)]; _lamp(M,.500,0,zc+r+.022,1,.016)
    [H.ball(M,H.FLOWERS[0] if False else BRASS,(-.02,0,zc+r+.012),.010,10)]; C=Mass(name,.0045); L=.94; w=.292; z0,zb,z1=.150,.286,.424; x1=.09
    C.box(FRAMEB,(x1,0,.132),(L-.03,.22,.032)); C.box(m,(x1,0,(z0+zb)/2),(L,w,zb-z0)); C.box(LINE,(x1,0,(zb+z1)/2),(L,w-.002,z1-zb)); C.box(m,(x1,0,z1+.004),(L,w+.002,.018)); C.box(BRASS,(x1,0,zb),(L+.001,w+.005,.0060)); _roofed(C,GRAPH,L+.024,w,z1+.010,.064,x1,.014,6); [C.cyl(GRAPH,(x1+q*L*.27,0,z1+.066),(x1+q*L*.27,0,z1+.096),.017,12,.022) for q in(-1,0,1)]; n=4
    for i in range(n):   # compartments: a door between two windows each
        xm=x1-L/2+L*(i+.5)/n; _glazing(C,[xm-.066,xm+.066],w,.352,.046,.090,w/2-.001,m)
        for s in(-1,1): C.box(PANE,(xm,s*(w/2+.0004),.352),(.046,.004,.092)); [C.box(dk,(xm+q*.035,s*(w/2+.0008),.288),(.0030,.004,.262)) for q in(-1,1)]; C.box(BRASS,(xm+.026,s*(w/2+.006),.272),(.014,.006,.005)); C.box(LINE,(xm,s*(w/2+.0008),.176),(.200,.0024,.0032)); C.box(LINE,(xm,s*(w/2+.0008),.262),(.200,.0024,.0032))
    [C.box(FRAMEB,(x1,s*(w/2+.014),.118),(L*.94,.030,.009)) for s in(-1,1)]; [_axle(C,x1+q*L*.30,.056) for q in(-1,1)]; [C.box(m,(x1+q*(L/2+.001),0,(z0+zb)/2),(.004,w*.96,zb-z0-.01)) for q in(-1,1)]; _ends(C,x1+L/2+.004,1); _ends(C,x1-L/2-.004,-1); return [M,C]
def flag(name,q,w=184,h=46):  # its name: an enamel board on two brass pins on the roof, turned to the eye; it rides with the train
    import board as B; x,y,d=pix(q); s_=FPX/d; y-=.10*s_+h/2; B.plaque(name,(x-w/2,y-h/2,w,h),d-.02,B.PLATE,B.NAVY); W=Mass("pins",.0); [W.cyl(BRASS,q+RIGHT*k*w*.30/s_+V((0,.02,-.06)),q+RIGHT*k*w*.30/s_+UP*.16+V((0,.02,0)),.011,8) for k in(-1,1)]; W.done()
def trains(at=4.1):   # at: x of the engine; 4.1 is the platform
    t=MAIN.near(at); put(express(),MAIN,t,1.5); put(tender(),MAIN,t-1.375*TS,.7); x=t-1.375*TS-.50*TS
    for i in range(4): x-=1.045*TS; put(coach(),MAIN,x); x-=1.035*TS
    q,d=MAIN.pos(t); c=q+d*(.74*TS)+V((0,0,.60*TS)); H.steam("steam",c,V((-1.55,.22,.66)),.046,.20,16,2.0)
    for name,c,p,x in SMALL:
        a,b=railcar(c,name); t=p.near(x) if p is not INNER else next(u for u in np.arange(0,p.len,.02) if p.pos(u)[0].x>=x and (x<0 or u>p.len*.5) and (x>0 or p.pos(u)[0].y<1.2)); k=-1 if name=="Review" else 1; put(a,p,t+k*.585*TS,.6,k<0); put(b,p,t-k*.585*TS,.6,k<0); q,_=p.pos(t+k*.585*TS)   # the green one comes home, so it looks at you
        flag(name,q+V((0,0,.468*TS)))
def signal(x=9.75,y=-2.95,go=True):
    M=Mass("signal",.002); z=1.16; k0=1.25; M.box(H.STONE,(0,0,.03),(.17,.17,.10)); M.cyl(STEEL,(0,0,0),(0,0,z),.024,12,.018); [M.cyl(STEEL,(.055,k,.05),(.055,k,z-.32),.005,6) for k in(-.035,.035)]; [M.cyl(STEEL,(.055,-.035,.08+i*.055),(.055,.035,.08+i*.055),.004,5) for i in range(13)]
    for a in range(8): M.cyl(H.TRIM if a%2 else VERM,(0,0,.10+a*.07),(0,0,.17+a*.07),.0265,12)
    import land; g=float(land.height(x,y)); M.done((V((x,y,g)),0)); p=pix((x,y,g+z+.02)); Q=Mass("signalhead",.006); Q.box(H.BLACK_,(0,0,0),(.21,.40,.06)); Q.box(IVORY,(0,0,-.022),(.235,.425,.02))
    for yy,on,m in((.095,not go,"#ff2412"),(-.095,go,"#00c24a")):
        Q.cyl(emit("sig"+m,m,2.4) if on else plain("dead"+m,"#3a1210" if yy>0 else "#0f2a1a",.15),(0,yy,.02),(0,yy,.036),.062,28); [Q.box(H.BLACK_,(math.cos(a)*.074,yy+math.sin(a)*.074,.055),(.022,.012,.07),Euler((0,0,a+1.57))) for a in [math.pi*i/11 for i in range(12)]]
    Q.done(film(p[0],p[1],p[2]-.05)); SPOTS["signal"]=[p[0]-15,p[1]-30,30,60]
