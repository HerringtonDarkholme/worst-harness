# Houses of card, balsa and plaster. Each one is a thing of its own (an empty with its parts), so that the town can grow one house at a time.
from kit import *
import land, plots
from land import height, plant, hedge, bush, fence, wall, ivy, CLEAR, POND
WALLS={k:paint("wall_"+k,c,.8,.10,.5,"#efe6d6",.16) for k,c in dict(cream="#e6d8b8",ochre="#d9a95a",rose="#cf9384",sage="#a3ad86",blue="#8ba3ad",white="#ece6da",brick="#a9583f",terra="#c67c55",butter="#e5c67a",grey="#b1aca2",barnred="#8f3a2b").items()}
WALLS.update(stone=masonry("w_stone","#d9c49a","#bfa679"),stone2=masonry("w_stone2","#cbb893","#a8987a","#7d705c",.11,.05),brick=masonry("w_brick","#a4553d","#bb6c4c","#b7a68c",.075,.030,.88,.4),plaster=paint("w_plaster","#e9dcc0",.85,.12,.4,"#cdbf9f",.22)); TIMBER=paint("timber","#5a4030",.8,.2); TRIM=paint("trim","#f1eadb",.7,.06); STONE=paint("plinth","#a69c8c",.9,.35); DOORS=[paint("door"+str(i),c,.6) for i,c in enumerate(("#3f6460","#8a3b2e","#3d516e","#6d5a33"))]; SHUT=[paint("shut"+str(i),c,.7) for i,c in enumerate(("#5e7a66","#7a5145","#54708a","#9a4b3a"))]
ROOFS=[tiles("roofred","#7d432a","#ad6a43"),tiles("roofbrown","#6b4a36","#94704f"),tiles("roofslate","#525d66","#7f8b90"),tiles("roofdark","#5e3b2f","#8a573d")]; RED=tiles("bricks","#a5553d","#bd6e4d"); IRON=metal("iron","#4a4a48",.5,.3); ZINC=metal("zinc","#9aa0a0",.45,.3)
g=N("pane"); PANE=g.done(g.mix(g.rnd(),lin("#1b2a33"),lin("#3a5160")),.06,0,None,**{"Specular IOR Level":.9}); LIT=emit("lit","#ffa928",1.9); CURTAIN=paint("curtain","#e9dfc8",.9)
def window(M,x,z,w,h,y,frame,shut=None,lit=False,boxes=False,face=1):  # on the wall y = const, looking along -y*face
    f=-face; o=lambda d:y+f*d; M.box(LIT if lit else PANE,(x,o(.001),z),(w,.004,h)); t=.0095
    if not lit and random.random()<.6: [M.box(CURTAIN,(x+k*w*.33,o(.0035),z+h*.06),(w*.24,.002,h*.80)) for k in(-1,1)]
    for k in(-1,1): M.box(frame,(x+k*w/2,o(.007),z),(t*1.3,.018,h+t*2)); M.box(frame,(x,o(.007),z+k*h/2),(w+t*2,.018,t*1.3))
    M.box(frame,(x,o(.006),z),(t*.75,.010,h)); M.box(frame,(x,o(.006),z+h*.14),(w,.010,t*.7)); M.box(STONE,(x,o(.018),z-h/2-.014),(w+.05,.042,.012))
    if shut: [M.box(shut,(x+k*(w*.78+.006),o(.008),z),(w*.48,.012,h*1.02),Euler((0,0,k*random.uniform(-.12,.06)))) for k in(-1,1)]
    if boxes:
        M.box(TIMBER,(x,o(.040),z-h/2+.004),(w+.03,.034,.028))
        for i in range(9): M.box(FLOWERS[random.randrange(3)],(x+random.uniform(-w/2,w/2),o(.042+random.uniform(-.012,.014)),z-h/2+.028+random.uniform(0,.014)),(.017,.017,.017),Euler((random.random()*3,random.random()*3,0)))
FLOWERS=[plain("fl0","#d2463c",.7),plain("fl1","#e58ca0",.7),plain("fl2","#6f8f3c",.8)]
def mossy(name,a,b,much=.5,moss=("#54602f","#77803f")):  # an old roof: moss in the joints and down from the ridge
    n=N(name); i=n.rnd(); f=n.noise(18,5,.7); g=n.noise(4.2,5,.68); c=n.mix(i,lin(a),lin(b)); c=n.mix(n.ramp(f,(.45,.35),(.66,0)),c,(.03,.028,.02)); k=n.ramp(n.math("ADD",n.math("MULTIPLY",g,.75),n.math("MULTIPLY",f,.25)),(.62-.26*much,0),(.70-.20*much,.95)); c=n.mix(k,c,n.mix(n.ramp(f,(.35,0),(.65,1)),lin(moss[0]),lin(moss[1]))); return n.done(n.mix(n.cavity(.03),(.02,.017,.012),c),.88,0,n.bump(n.noise(40,4,.7),n.math("MULTIPLY",k,.5) if False else .3,.004,n.bump(f,.3,.002)))
def straw(name,a,b): n=N(name); s=n.noise(3.5,4,.7,n.map((16,16,16))); f=n.noise(5,5,.65); i=n.rnd(); c=n.mix(n.ramp(s,(.32,0),(.68,1)),lin(a),lin(b)); c=n.mix(n.ramp(f,(.36,.50),(.64,0)),c,lin("#6a5f4a")); c=n.mix(n.cavity(.05),lin("#3a2f1f"),c); return n.done(c,.95,0,n.bump(s,.5,.004))
ROOFS+=[straw("thatch","#8f7a4e","#c2aa72"),tiles("roofplum","#4f2723","#7a453b"),tiles("roofterra","#96522f","#c47e52"),mossy("roofmossslate","#4d575c","#747f7f",.48),mossy("roofmossbrown","#66452f","#92694a",.42)]
def thatch(M,m,w,d,h,z,over=.075):  # a thick coat of reed with round edges, combed downwards, and a cut ridge
    n=12; T=.060; Y=d/2+over; f=lambda u: z+h+.050-(h*(Y/(d/2)))*abs(u)**1.10+.030*(1-min(1,abs(u)*4)**2); X=[-(w/2+over),-(w/2+over*.75),*[-(w/2)+w*i/10 for i in range(11)],w/2+over*.75,w/2+over]; ring=[]
    top=[(-1+2*i/(2*n)) for i in range(2*n+1)]; dn=lambda x: .018 if abs(x)>w/2+over*.9 else 0; R=[[V((x,u*(Y-dn(x)*.6),f(u)-dn(x)+.004*math.sin(x*23+u*9))) for u in top]+[V((x,-u*(Y-.030),f(u)-T-(.0 if abs(u)<.9 else .006))) if False else V((x,-u*(Y-.024),f(-u)-T+dn(x))) for u in top] for x in X]; M.mesh(m,loft(R))
    vs=[];fs=[]
    for _ in range(int(5200*w*d/.4)):
        x=random.uniform(-w/2-over*.95,w/2+over*.95); u=random.choice((-1,1))*random.uniform(.03,1)**.8; l=random.uniform(.035,.080); y=u*Y; s=1 if u>0 else -1; u2=min(1.06,abs(u)+l/Y); a=V((x,y,f(abs(u))+.002)); b=V((x+random.gauss(0,.004),s*u2*Y,f(u2)+random.uniform(.001,.007))); q=V((.0030,0,0)); j=len(vs); vs+=[a-q,a+q,b+q*.5,b-q*.5]; fs+=[(j,j+1,j+2,j+3)]
    me=bpy.data.meshes.new("t"); me.from_pydata([tuple(v) for v in vs],[],fs); M.mesh(m,me); bpy.data.meshes.remove(me); k=int((w+2*over)/.05)
    for s in(-1,1): M.mesh(ROOFS[3] if False else m,loft([[V((-(w/2+over)+(w+2*over)*i/(2*k),s*Y*u,f(u)+.013)) for i in range(2*k+1)]+[V((-(w/2+over)+(w+2*over)*i/(2*k),s*Y*u,f(u)-.004)) for i in range(2*k,-1,-1)] for u in(.0,.10,.20)]+[[V((-(w/2+over)+(w+2*over)*i/(2*k),s*Y*(.20+.045*(i%2)),f(.20+.045*(i%2))+q)) for i,q in [(i,.013) for i in range(2*k+1)]+[(i,-.004) for i in range(2*k,-1,-1)]]]))
    for s in(-1,1): limb_=[V((-(w/2+over)+(w+2*over)*i/24,s*Y*(.09+.025*(i%2)),f(.09+.025*(i%2))+.017)) for i in range(25)]; M.mesh(TIMBER,tube(limb_,.0032,5))
def roof(M,m,w,d,h,z,over=.055,axis="x",rows=9):  # tiles one by one; the ridge runs along x
    if m is ROOFS[4] and w>.30: return thatch(M,m,w,d,h,z)
    L=math.hypot(d/2+over,h*(d/2+over)/(d/2)); a=math.atan2(h,d/2)
    for s in(-1,1):
        R=Euler((-s*a if s>0 else a,0,0)); R=Matrix.Rotation(a*(-s),3,"X"); rowh=L/rows
        for r in range(rows):
            u=(r+.5)*rowh; y=s*(d/2+over-u*math.cos(a)); zz=z-over*h/(d/2)+u*math.sin(a); n=max(6,int((w+2*over)/.066)); tw=(w+2*over)/n
            for i in range(n+(r%2)):
                x=-(w/2+over)+(i+.5-.5*(r%2))*tw; ww=tw
                if r%2 and i in(0,n): ww=tw/2; x+= tw*.25*(1 if i==0 else -1)
                M.box(m,(x+random.uniform(-.0015,.0015),y,zz+.012+random.uniform(0,.002)),(ww*.955,rowh*1.22,.011),Matrix.Rotation(a*(-s)+(.07*s)+random.uniform(-.012,.012),3,"X"))
        M.box(TRIM,(0,s*(d/2+over-.004),z-over*h/(d/2)-.004),(w+2*over,.012,.026)); M.cyl(ZINC,(-(w/2+over),s*(d/2+over+.012),z-over*h/(d/2)+.004),((w/2+over),s*(d/2+over+.012),z-over*h/(d/2)+.004),.0125,8)
    for i in range(int((w+2*over)/.075)): M.cyl(m,(-(w/2+over)+i*.075,0,z+h+.012),(-(w/2+over)+i*.075+.082,0,z+h+.015),.020,8,.017)
def chimney(M,x,y,z,h,pots=1,s=.095):
    n=int(h/.030)
    for i in range(n):
        for k in range(2): off=.25 if i%2 else -.25; M.box(RED,(x+(off*.0+(k-.5)*s*.5),y,z+i*.030),(s*.49,s*.9,.027))
    M.box(STONE,(x,y,z+n*.030),(s*1.25,s*1.2,.020)); [M.cyl(ROOFS[0],(x+(i-(pots-1)/2)*.045,y,z+n*.03),(x+(i-(pots-1)/2)*.045,y,z+n*.03+.062),.017,10,.014) for i in range(pots)]
def person(M,x,y,z=0,k=None):
    N_=Mass("p",.0); _person(N_,0,0,0)
    for b,mm in N_.b.values(): t=bpy.data.meshes.new("t"); b.to_mesh(t); b.free(); M.mesh(mm,t,Matrix.Translation((x,y,z))@Matrix.Scale(1.32,4)); bpy.data.meshes.remove(t)
    bpy.data.objects.remove(N_.root)
def _person(M,x,y,z=0):
    c=[plain("coat%d"%i,q,.8) for i,q in enumerate(("#8c3f35","#35506b","#c79a3f","#5d6e4c","#3a3432"))] if not PEOPLE else PEOPLE; PEOPLE or PEOPLE.extend(c); a=random.uniform(0,6.3); h=random.uniform(.92,1.05); C=random.choice(PEOPLE); D=random.choice(PEOPLE)
    for k in(-1,1): M.cyl(D,(x+k*.011*math.cos(a),y+k*.011*math.sin(a),z),(x+k*.010*math.cos(a),y+k*.010*math.sin(a),z+.085*h),.0095,8)
    M.cyl(C,(x,y,z+.078*h),(x,y,z+.148*h),.021,10,.024); [M.cyl(C,(x+k*.026*math.cos(a),y+k*.026*math.sin(a),z+.145*h),(x+k*.031*math.cos(a)+.01*math.sin(a),y+k*.031*math.sin(a),z+.082*h),.0075,6) for k in(-1,1)]; ball(M,SKIN,(x,y,z+.172*h),.0165); random.random()<.5 and M.cyl(D,(x,y,z+.180*h),(x,y,z+.196*h),.018,10,.013)
VOL={}; PEOPLE=[]; SKIN=plain("skin","#d9a27e",.7)
def ball(M,m,c,r,seg=10): b=bmesh.new(); bmesh.ops.create_uvsphere(b,u_segments=seg,v_segments=seg//2+2,radius=r); me=bpy.data.meshes.new("b"); b.to_mesh(me); M.mesh(m,me,Matrix.Translation(V(c)))
def lean(M,G,T=None):  # the parts of one mass go into another
    for b,m in G.b.values(): me=bpy.data.meshes.new("t"); b.to_mesh(me); b.free(); M.mesh(m,me,T); bpy.data.meshes.remove(me)
    bpy.data.objects.remove(G.root)
def house(x,y,a=0,w=.9,d=.72,fl=2,wall="cream",rf=0,kind="plain",lit=0,shop=None,s=1.0,seed=None,z=None,dormer=0,gable=False,name=None,chim=1,rafters=False,doorx=None,wing=0,porch=0,ivy=0,site=0):
    random.seed(seed if seed is not None else int(x*131+y*77)); X_,Y_=x,y; M=Mass(name or "house",.0035); m=WALLS[wall]; F=.335; h=.06+fl*F; H=d*random.uniform(.50,.62) if not gable else w*.55; tim=kind=="timber"
    M.box(STONE,(0,0,-.10),(w+.03,d+.03,.30)); M.prism(m,[(-d/2,.04),(d/2,.04),(d/2,h),(0,h+H),(-d/2,h)] if not gable and not rafters else [(-d/2,.04),(d/2,.04),(d/2,h),(-d/2,h)],-w/2,w/2,"x")
    if gable:  # the roof runs from front to back
        G=Mass("g",.0035); roof(G,ROOFS[rf],d,w,H,h); 
        for b,mm in G.b.values(): bmesh.ops.rotate(b,verts=b.verts,cent=(0,0,0),matrix=Matrix.Rotation(rad(90),3,"Z")); t=bpy.data.meshes.new("t"); b.to_mesh(t); M.mesh(mm,t)
        bpy.data.objects.remove(G.root); M.prism(m,[(-w/2,h),(w/2,h),(0,h+H)],-d/2,d/2,"y")
    elif rafters:
        P=paint("newwood","#d9b27a",.75,.15,.2); a=math.atan2(H,d/2); L=math.hypot(H,d/2)+.05; q=9
        for i in range(q): x=-w/2+.02+(w-.04)*i/(q-1); [M.box(P,(x,sg*(d/4+.018),h+H/2-.012),(.022,L,.030),Matrix.Rotation(-sg*a,3,"X")) for sg in(-1,1)]; M.box(P,(x,0,h+H*.45),(.014,d*.5,.022))
        M.box(P,(0,0,h+H),(w+.06,.024,.034)); [M.box(P,(0,sg*d*.27,h+H*.46),(w+.02,.018,.018)) for sg in(-1,1)]; [M.box(P,(0,-d/2*(1-u)-.030,h+H*u+.018),(w+.03,.012,.016)) for u in(.12,.30)]
    else: roof(M,ROOFS[rf],w,d,H,h)
    n=max(2,round(w/.28)); step=w/n; ww,wh=min(.115,step*.42),.185; sh=random.choice(SHUT) if kind!="timber" and random.random()<.65 and step>.27 else None; door=random.randrange(n) if doorx is None else min(range(n),key=lambda i:abs(-w/2+step*(i+.5)-doorx)); xd=-w/2+step*(door+.5)
    for f in range(fl):
        zc=.06+F*f+F*.53
        for i in range(n if kind!="barn" else 0):
            xc=-w/2+step*(i+.5)
            if f==0 and shop: continue
            if f==0 and i==door: M.box(random.choice(DOORS),(xc,-d/2-.004,.06+.13),(.115,.014,.26)); [M.box(TRIM,(xc+k*.064,-d/2-.008,.06+.135),(.014,.020,.28)) for k in(-1,1)]; M.box(TRIM,(xc,-d/2-.012,.345),(.165,.032,.018)); M.box(STONE,(xc,-d/2-.045,.045),(.17,.09,.035)); M.box(PANE,(xc,-d/2-.0125,.265),(.06,.002,.05)); continue
            window(M,xc,zc,ww,wh,-d/2,TRIM,sh,lit=bool(lit) and (i+f*2)%3!=1,boxes=f>0 and random.random()<.45)
        for k in((-1,1) if kind!="barn" and not wing else (-1,) if kind!="barn" else ()):   # the short sides
            t=Mass("t",.003); q=max(1,round(d/.36))
            for i in range(q): window(t,-d/2+d*(i+.5)/q,zc,ww,wh,-w/2,TRIM,None,lit=bool(lit) and k>0)
            for b,mm in t.b.values(): bmesh.ops.rotate(b,verts=b.verts,cent=(0,0,0),matrix=Matrix.Rotation(rad(90*k),3,"Z")); e=bpy.data.meshes.new("t"); b.to_mesh(e); M.mesh(mm,e)
            bpy.data.objects.remove(t.root)
    if gable: window(M,0,h+H*.36,ww*.9,wh*.8,-d/2,TRIM,None,lit=False)
    if tim:
        T=TIMBER; y=-d/2-.005; z0=.06+F if fl>1 else .06
        for f in range(1 if fl>1 else 0,fl+1): M.box(T,(0,y,.06+F*f-.006),(w+.02,.022,.034))
        for i in range(n+1): M.box(T,(-w/2+step*i*(1-.0) if 0<i<n else (-w/2+.014 if i==0 else w/2-.014),y,(z0+h)/2),(.026,.020,h-z0))
        for f in range(1 if fl>1 else 0,fl): [M.box(T,(-w/2+step*(i+.5)+k*step*.37,y,.06+F*f+.10),(.020,.018,.21),Euler((0,k*.55,0))) for i in range(n) for k in(-1,1) if (i+f)%2==0]; M.box(T,(0,y,.06+F*f+F*.20),(w,.016,.020))
        if gable: M.box(T,(0,y,h+H*.10),(w*.86,.018,.024)); M.box(T,(0,y,h+H*.62),(w*.36,.018,.022)); [M.box(T,(k*w*.27,y,h+H*.24),(.022,.018,H*.52),Euler((0,-k*.35,0))) for k in(-1,1)]
    elif kind=="quoin":
        for i in range(int((h-.08)/.062)): [M.box(TRIM,(k*(w/2-.016),-d/2-.001,.10+i*.062),((.062 if i%2 else .042),.022,.052)) for k in(-1,1)]
        M.box(TRIM,(0,-d/2-.006,.06+F),(w+.03,.024,.024)); M.box(TRIM,(0,-d/2-.01,h-.012),(w+.05,.034,.032))
    if shop:
        c=paint("awn"+shop,shop,.75); M.box(TIMBER,(0,-d/2-.006,.21),(w*.92,.022,.30)); [M.box(LIT if lit else PANE,(k*w*.235,-d/2-.018,.205),(w*.32,.006,.21)) for k in(-1,1)]; M.box(DOORS[0],(0,-d/2-.018,.185),(.10,.010,.25)); M.box(c,(0,-d/2-.014,.375),(w*.94,.020,.060)); q=12
        for i in range(q): M.box(c if i%2 else CURTAIN,(-w*.46+w*.92*(i+.5)/q,-d/2-.075,.335),(w*.92/q,.155,.008),Matrix.Rotation(.42,3,"X"))
    for i in range(chim): chimney(M,(-1 if i==0 else 1)*w*.30,d*.10,h+H*.45,.30,random.choice((1,2)))
    for i in range(dormer):
        xc=(i-(dormer-1)/2)*w/max(dormer,1)*.8; y=-d*.27; zz=h+H*.40; M.box(m,(xc,y+.05,zz),(.15,.20,.17)); window(M,xc,zz+.005,.085,.105,y-.05,TRIM); [M.box(ROOFS[rf],(xc+k*.045,y+.03,zz+.115),(.125,.27,.012),Euler((0,k*.62,0))) for k in(-1,1)]
    if porch:  # a small roof on two posts over the door
        q=.115; [M.box(TRIM,(xd+k*q,-d/2-.125,.19),(.016,.016,.30)) for k in(-1,1)]; [M.box(TRIM,(xd+k*q*.80,-d/2-.125,.315),(.055,.012,.012),Euler((0,k*.8,0))) for k in(-1,1)]; M.box(STONE,(xd,-d/2-.075,.028),(.27,.16,.040)); G=Mass("g",.003); roof(G,ROOFS[rf],.15,2*q+.02,.085,0,over=.022,rows=4); lean(M,G,Matrix.Translation((xd,-d/2-.075,.335))@Matrix.Rotation(rad(90),4,"Z"))
    if wing:  # a lower part at the right side
        W,D,h2=.34,d*.74,.29; ox=w/2+W/2; M.box(STONE,(ox,.02,-.10),(W+.02,D+.02,.30)); M.prism(m,[(-D/2+.02,.04),(D/2+.02,.04),(D/2+.02,h2),(.02,h2+D*.40),(-D/2+.02,h2)],ox-W/2,ox+W/2,"x"); G=Mass("g",.0035); roof(G,ROOFS[rf],W,D,D*.40,h2,over=.045,rows=7); lean(M,G,Matrix.Translation((ox,.02,0))); window(M,ox,.185,.115,.150,-D/2+.02,TRIM,None,bool(lit)); chimney(M,ox+W*.30,.02,h2+D*.40-.09,.20,1,.075)
    if kind=="barn":  # boards, a double door with a cross, a hatch for the hay
        for i in range(int(w/.045)): M.box(m,(-w/2+.022+i*.045,-d/2-.004,.04+(h-.04)/2),(.038,.010,h-.05))
        for k in(-1,1): M.box(DOORS[3],(k*.085,-d/2-.014,.185),(.160,.012,.27)); [M.box(TRIM,(k*.085,-d/2-.023,zq),(.160,.008,.018)) for zq in(.06,.31)]; [M.box(TRIM,(k*.085+j*.071,-d/2-.023,.185),(.018,.008,.27)) for j in(-1,1)]; M.box(TRIM,(k*.085,-d/2-.022,.185),(.290,.007,.016),Euler((0,k*1.03,0)))
        [M.box(TRIM,(k*(w/2-.010),-d/2-.008,.04+(h-.04)/2),(.022,.020,h-.04)) for k in(-1,1)]; [(M.box(DOORS[3],(k*w*.36,-d/2-.012,.24),(.11,.012,.10)),[M.box(TRIM,(k*w*.36,-d/2-.018,.24+j*.052),(.13,.012,.014)) for j in(-1,1)],[M.box(TRIM,(k*w*.36+j*.058,-d/2-.018,.24),(.014,.012,.115)) for j in(-1,1)]) for k in(-1,1)]
    if not shop and kind!="barn": M.cyl(ZINC,(-w/2+.055,-d/2-.055,.04),(-w/2+.055,-d/2-.055,.125),.036,14,.034); M.cyl(PANE,(-w/2+.055,-d/2-.055,.120),(-w/2+.055,-d/2-.055,.127),.030,14)   # rain water
    if ivy: T=Matrix.LocRotScale(V((x,y,float(height(x,y)) if z is None else z)),Euler((0,0,a)),V((s,)*3)); sg=-1 if xd>0 else 1; way=T.to_3x3()@V((0,-1,0)); land.ivy("ivy",[(T@V((sg*(w/2-.02-random.random()**1.7*.30),-d/2-.004,.06+(h-.05)*random.random()**.8)),way,.065) for _ in range(34)],1,.0125)
    M.cyl(ZINC,(w/2-.02,-d/2-.02,.03),(w/2-.02,-d/2-.02,h-.02),.008,6); zz=float(height(X_,Y_)) if z is None else z; VOL[M.root.name]=(w,d,h,H,gable); return M.done((V((X_,Y_,zz)),a,s))
def lamp(M,x,y,z=0): M.cyl(IRON,(x,y,z),(x,y,z+.56),.011,8,.007); M.cyl(IRON,(x,y,z),(x,y,z+.07),.024,8,.014); M.cyl(IRON,(x,y,z+.30),(x,y,z+.32),.016,8); M.cyl(LAMPW,(x,y,z+.565),(x,y,z+.64),.022,8,.034); M.cyl(IRON,(x,y,z+.64),(x,y,z+.675),.042,8,.008); M.cyl(IRON,(x,y,z+.555),(x,y,z+.568),.026,8)
LAMPW=paint("lampwhite","#f4ead2",.4,.02)
def car(x,y,a,c,z=0): M=Mass("car",.010); m=enamel("car"+c,c,.25); M.box(m,(0,0,.060),(.34,.145,.062)); M.box(PANE,(-.01,0,.108),(.19,.128,.05)); M.box(m,(-.015,0,.137),(.165,.125,.012)); [M.cyl(IRON,(i*.105,k*.078,.034),(i*.105,k*.060,.034),.034,14) for i in(-1,1) for k in(-1,1)]; [M.box(TRIM,(.171,k*.05,.066),(.006,.024,.018)) for k in(-1,1)]; M.done((V((x,y,z+.012)),a))
def scaffold(x,y,w,d,h,a=0):  # the edit: poles, planks, ladder, half a wall
    M=Mass("scaffold",.002); P=paint("pole","#c49a62",.75,.2); K=paint("plank","#d8b57e",.8,.2); W=w/2+.10; D=d/2+.13
    for i in range(5):
        for yy in(-D,-D+.13): px=-W+2*W*i/4; M.cyl(P,(px,yy,0),(px+random.uniform(-.006,.006),yy,h+.12+random.uniform(0,.06)),.0085,8)
    for f in range(3):
        zz=.06+(f+1)*h/3.15; [M.cyl(P,(-W-.04,yy,zz),(W+.04,yy,zz+random.uniform(-.006,.006)),.0075,8) for yy in(-D-.01,-D+.14)]; M.cyl(P,(-W-.04,-D-.012,zz+.11),(W+.04,-D-.012,zz+.11),.006,8); [M.box(K,(-W+2*W*(i+.5)/3+random.uniform(-.02,.02),-D+.035+j*.055,zz+.014),(2*W/3+.03,.047,.010),Euler((0,0,random.uniform(-.02,.02)))) for i in range(3) for j in range(2)]
    M.cyl(P,(-W,-D-.02,.05),(-W+W*.95,-D-.02,h*.98),.006,8); M.cyl(P,(W,-D-.02,.05),(W-W*.95,-D-.02,h*.98),.006,8)
    for k in(-.028,.028): M.cyl(P,(W*.55+k,-D-.14,0),(W*.55+k,-D-.02,h*.45),.006,6)
    for i in range(9): q=(i+.7)/9.5; M.cyl(P,(W*.55-.028,-D-.14+.12*q,h*.45*q),(W*.55+.028,-D-.14+.12*q,h*.45*q),.004,6)
    import details as D_; [D_.figure(M,px,-D+.075,.06+(f+1)*h/3.15+.02,b,"man",c,"navy",l,r_,hat="mustard") for px,f,b,c,l,r_ in((-.2,1,2.8,"red","reach","down"),(.25,2,.4,"sky","wave","down"))]; M.done((V((x,y,float(height(x,y)))),a))
def crane(x,y,a=0,up=.82,reach=1.45):  # a little crane on tracks; the arm is a thing of its own
    Y=enamel("craneyellow","#cc8a0c",.38,chips="#6a5a40"); z=float(height(x,y)); M=Mass("crane",.007)
    for k in(-1,1):
        M.box(BLACK_,(0,k*.125,.055),(.42,.080,.095)); [M.cyl(IRON,(i*.085-.17,k*.165,.052),(i*.085-.17,k*.170,.052),.033,12) for i in range(5)]
        for i in range(12): M.box(IRON,(-.19+i*.0345,k*.125,.104),(.018,.088,.010))
    M.box(IRON,(0,0,.115),(.26,.17,.05)); M.done((V((x,y,z)),a)); M=Mass("cranearm",.006); M.cyl(IRON,(0,0,.135),(0,0,.16),.085,20); M.box(Y,(-.07,0,.225),(.36,.25,.125)); M.box(Y,(-.235,0,.215),(.06,.24,.15)); M.box(Y,(.045,-.062,.33),(.16,.125,.15)); M.box(PANE,(.127,-.062,.345),(.004,.10,.09)); M.box(PANE,(.045,-.1255,.345),(.11,.004,.09)); M.box(Y,(.045,-.062,.412),(.18,.14,.014)); [M.box(IRON,(-.10+i*.03,-.1265,.225),(.012,.003,.06)) for i in range(4)]
    d=V((math.cos(up),0,math.sin(up))); s_=V((-math.sin(up),0,math.cos(up))); o=V((.08,.05,.24)); n=int(reach/.095); w=lambda t:.040*(1-.55*t)
    for i in range(n):
        t0,t1=i/n,(i+1)/n; P=[[o+d*(reach*t)+s_*(w(t)*u)+V((0,w(t)*v,0)) for u,v in((-1,-1),(1,-1),(1,1),(-1,1))] for t in(t0,t1)]
        for q in range(4): M.cyl(Y,P[0][q],P[1][q],.0068,6); M.cyl(Y,P[0][q],P[1][(q+1)%4],.0042,5); M.cyl(Y,P[1][q],P[1][(q+1)%4],.0042,5)
    tip=o+d*reach; [M.cyl(IRON,V((-.20,.05+k*.03,.30)),tip+V((0,k*.012,0)),.0035,5) for k in(-1,1)]; M.cyl(IRON,tip+V((0,-.02,0)),tip+V((0,.02,0)),.024,14); q=tip+V((.015,0,0)); h=.40; [M.cyl(IRON,q+V((0,k*.008,0)),q+V((0,k*.008,-h)),.0028,5) for k in(-1,1)]; M.box(Y,q+V((0,0,-h-.02)),(.03,.03,.06)); [M.box(paint("newwood","#d9b27a",.75,.15,.2),q+V((0,-.03+i*.03,-h-.15)),(.36,.022,.030)) for i in range(3)]; [M.cyl(IRON,q+V((0,0,-h-.04)),q+V((k*.13,0,-h-.135)),.0028,5) for k in(-1,1)]; M.done((V((x,y,z)),a))
def workshop(x,y,a=0,s=1):
    M=Mass("workshop",.004); w,d,h=1.25,.72,.50; m=WALLS["brick"]; M.box(STONE,(0,0,-.08),(w+.03,d+.03,.24)); M.box(m,(0,0,.04+h/2),(w,d,h)); n=4
    for i in range(n):  # saw-tooth roof
        x0=-w/2+w*i/n; q=w/n; M.prism(m,[(x0,.04+h),(x0+q,.04+h),(x0,.04+h+.20)],-d/2,d/2,"y"); L=math.hypot(q,.20); A=math.atan2(.20,q); [M.box(ROOFS[2],(x0+q/2,-d/2+d*(j+.5)/9,.04+h+.108),(L+.02,d/9*.96,.012),Euler((0,A,0))) for j in range(9)]; M.box(PANE,(x0-.004,0,.04+h+.10),(.006,d*.86,.13)); [M.box(TRIM,(x0-.008,-d*.43+d*.86*j/5,.04+h+.10),(.008,.010,.14)) for j in range(6)]
    for i in range(4): window(M,-w/2+w*(i+.5)/4,.31,.17,.24,-d/2,TRIM) if i!=1 else (M.box(DOORS[1],(-w/2+w*1.5/4,-d/2-.006,.21),(.22,.016,.34)),M.box(TRIM,(-w/2+w*1.5/4,-d/2-.01,.395),(.27,.03,.022)))
    M.box(TRIM,(0,-d/2-.008,.04+h-.02),(w+.02,.024,.026)); H=1.55
    for i in range(int(H/.045)):
        r=.085-.030*i*.045/H
        for k in range(8): b=6.283*(k+.5*(i%2))/8; M.box(RED,(w/2+.17+math.cos(b)*r,.06+math.sin(b)*r,.03+i*.045),(.034,2*r*.41,.041),Euler((0,0,b)))
    M.cyl(BLACK_,(w/2+.17,.06,0),(w/2+.17,.06,H-.01),.055,12,.03); M.cyl(STONE,(w/2+.17,.06,H-.05),(w/2+.17,.06,H+.02),.078,16); W=(-w/2-.02,-.05,.30)   # the wheel at the side
    for k in range(24): b=6.283*k/24; M.box(IRON,(W[0]-.05,W[1]+math.cos(b)*.24,W[2]+math.sin(b)*.24),(.045,.066,.018),Euler((b+1.571,0,0)))
    for k in range(6): b=6.283*k/6; M.cyl(IRON,(W[0]-.05,W[1],W[2]),(W[0]-.05,W[1]+math.cos(b)*.24,W[2]+math.sin(b)*.24),.009,6)
    M.cyl(IRON,(W[0]-.09,W[1],W[2]),(W[0]+.03,W[1],W[2]),.028,12); z=float(height(x,y)); M.done((V((x,y,z)),a,s)); return V((x,y,z))+Matrix.Rotation(a,3,"Z")@V((w/2+.17,.06,H+.03))*s
BLACK_=plain("soot","#0a0908",1)
def church(x,y,a=0,s=1):
    M=Mass("church",.004); m=WALLS["stone2"]; w,d,h=.62,1.05,.62; M.box(STONE,(0,0,-.1),(w+.04,d+.04,.30)); G=Mass("g",.003); roof(G,ROOFS[2],d,w,.50,h)
    for b,mm in G.b.values(): bmesh.ops.rotate(b,verts=b.verts,cent=(0,0,0),matrix=Matrix.Rotation(rad(90),3,"Z")); t=bpy.data.meshes.new("t"); b.to_mesh(t); M.mesh(mm,t)
    bpy.data.objects.remove(G.root); M.prism(m,[(-w/2,.04),(w/2,.04),(w/2,h),(0,h+.5),(-w/2,h)],-d/2,d/2,"y"); T=(0,-d/2-.12); M.box(m,(T[0],T[1],.72),(.36,.36,1.40)); M.box(TRIM,(T[0],T[1],1.02),(.39,.39,.025)); M.box(TRIM,(T[0],T[1],1.42),(.41,.41,.03)); [M.box(PANE,(T[0],T[1]-.182,1.21),(.10,.006,.22)),M.box(DOORS[1],(T[0],T[1]-.184,.20),(.15,.012,.30)),M.cyl(TRIM,(T[0],T[1]-.176,.74),(T[0],T[1]-.190,.74),.098,28),M.cyl(CLOCKF,(T[0],T[1]-.180,.74),(T[0],T[1]-.194,.74),.084,28),M.box(BLACK_,(T[0]+.014,T[1]-.196,.755),(.009,.003,.050),Euler((0,.8,0))),M.box(BLACK_,(T[0]-.008,T[1]-.197,.770),(.006,.003,.068),Euler((0,-.25,0))),[M.box(BLACK_,(T[0]+math.sin(i*math.pi/6)*.070,T[1]-.1955,.74+math.cos(i*math.pi/6)*.070),(.005,.002,.014),Euler((0,i*math.pi/6,0))) for i in range(12)],M.box(STONE,(T[0],T[1]-.24,.02),(.24,.14,.05)),M.box(STONE,(T[0],T[1]-.32,-.02),(.32,.14,.05)),M.box(PANE,(T[0]+.182,T[1],1.21),(.006,.10,.22)),M.box(PANE,(T[0]-.182,T[1],1.21),(.006,.10,.22))]
    for r in range(11):
        z0=1.44+r*.085; k=.225*(1-r/11); 
        for q in range(4):
            b=q*math.pi/2
            for i in range(max(1,int(6*(1-r/11)))): n=max(1,int(6*(1-r/11))); u=(-1+(2*i+1)/n)*k; M.box(ROOFS[2],(T[0]+math.cos(b)*(k-.012)-math.sin(b)*u,T[1]+math.sin(b)*(k-.012)+math.cos(b)*u,z0+.03),(.010,2*k/n*.95,.095),Euler((0,-.235,b),"XYZ"))
    M.cyl(BR,(T[0],T[1],2.34),(T[0],T[1],2.52),.006,6); ball(M,BR,(T[0],T[1],2.40),.020); [window(M2,0,.36,.09,.30,0,TRIM) for M2 in ()]
    for k in(-1,1): [M.box(PANE,(k*(w/2+.002),-d/2+d*(i+.6)/3.4,.36),(.006,.085,.27)) for i in range(3)]
    M.done((V((x,y,float(height(x,y)))),a,s))
BR=metal("brassfine","#d6a54a",.25,.2)
REDP=enamel("stationred","#8f2f25",.42,chips="#3a2a22"); CANOPY=paint("canopy","#f0e4c6",.6,.06,.2,"#b9a27a"); CLOCKF=enamel("clockface","#f6f0de",.3)
def station(x,y,z=.0):  # stone, slate, a clock gable, a canopy on red posts
    M=Mass("station",.0035); m=WALLS["stone"]; w,d,h=4.25,.62,.60; pw,pd,ph=1.30,.86,.86; T=TRIM; SL=ROOFS[2]
    M.box(STONE,(0,0,-.05),(w+.05,d+.05,.26)); M.box(STONE,(0,0,-.05),(pw+.05,pd+.05,.26)); M.prism(m,[(-d/2,.06),(d/2,.06),(d/2,h),(0,h+.30),(-d/2,h)],-w/2,w/2,"x")
    roof(M,SL,w,d,.30,h,rows=7); G=Mass("g",.0035); roof(G,SL,pd,pw,.46,ph,rows=9,over=.07)
    for b,mm in G.b.values(): bmesh.ops.rotate(b,verts=b.verts,cent=(0,0,0),matrix=Matrix.Rotation(rad(90),3,"Z")); t=bpy.data.meshes.new("t"); b.to_mesh(t); M.mesh(mm,t)
    bpy.data.objects.remove(G.root); M.prism(m,[(-pw/2,.06),(pw/2,.06),(pw/2,ph),(0,ph+.46),(-pw/2,ph)],-pd/2,pd/2,"y"); y0=-pd/2
    M.cyl(T,(0,y0+.004,ph+.13),(0,y0-.022,ph+.13),.152,40); M.cyl(CLOCKF,(0,y0,ph+.13),(0,y0-.028,ph+.13),.130,40); [M.box(BLACK_,(math.sin(i*math.pi/6)*.108,y0-.030,ph+.13+math.cos(i*math.pi/6)*.108),(.007,.003,.022 if i%3 else .034),Euler((0,i*math.pi/6,0))) for i in range(12)]; M.box(BLACK_,(.022,y0-.032,ph+.15),(.010,.003,.075),Euler((0,.85,0))); M.box(BLACK_,(-.018,y0-.033,ph+.17),(.007,.003,.10),Euler((0,-.42,0)))
    M.box(T,(0,y0-.006,ph-.03),(pw+.03,.024,.030)); [window(M,k*.36,.70,.16,.21,y0,T) for k in(-1,0,1)]
    for i in range(15): [M.box(T,(k*(pw/2-.012),y0-.002,.10+i*.052),((.075 if i%2 else .050),.018,.044)) for k in(-1,1)]
    M.box(DOORS[1],(0,y0-.006,.22),(.26,.016,.34)); M.box(PANE,(0,y0-.015,.29),(.20,.004,.15)); M.box(T,(0,y0-.014,.22),(.012,.012,.34)); [window(M,k*.40,.28,.20,.27,y0,T) for k in(-1,1)]; yw=-d/2
    for k in(-1,1):
        for i in range(3): xx=k*(pw/2+.27+i*.46); (window(M,xx,.29,.19,.26,yw,T,boxes=False) if i!=1 else (M.box(DOORS[0],(xx,yw-.006,.22),(.17,.016,.33)),M.box(PANE,(xx,yw-.015,.30),(.11,.004,.11)),M.box(T,(xx,yw-.012,.40),(.24,.03,.022))))
        chimney(M,k*1.62,.05,h+.16,.34,2,.12)
    chimney(M,.42,.18,ph+.18,.42,2,.13); yc=y0-.03; dc=.40   # the canopy
    for i in range(38): x_=-w/2-.05+(w+.10)*(i+.5)/38; M.box(CANOPY if i%6 else REDP,(x_,yc-dc/2,.535),((w+.10)/38-.006,dc,.012),Matrix.Rotation(.13,3,"X")); M.box(CANOPY if i%2 else REDP,(x_,yc-dc-.004,.468),((w+.10)/38-.010,.012,.062)); M.cyl(CANOPY if i%2 else REDP,(x_,yc-dc-.010,.438),(x_,yc-dc+.002,.438),.050,12) if False else None
    M.box(CANOPY,(0,yc-dc-.006,.506),(w+.14,.026,.026)); M.box(REDP,(0,yc-dc+.05,.487),(w+.06,.022,.030))
    for i in range(8):
        x_=-w/2+.10+(w-.20)*i/7; M.cyl(REDP,(x_,yc-dc+.05,.10),(x_,yc-dc+.05,.49),.016,12); M.cyl(REDP,(x_,yc-dc+.05,.08),(x_,yc-dc+.05,.15),.026,12); M.cyl(REDP,(x_,yc-dc+.05,.40),(x_,yc-dc+.05,.42),.026,12); [M.box(REDP,(x_+k*.045,yc-dc+.05,.445),(.012,.014,.12),Euler((0,k*.80,0))) for k in(-1,1)]
        if i%2: B_=V((x_-.15,yc-dc+.05,.405)); [M.box(FLOWERS[random.randrange(3)],B_+V((random.gauss(0,.022),random.gauss(0,.022),random.gauss(0,.016))),(.020,.020,.020),Euler((random.random()*3,random.random()*3,0))) for _ in range(22)]; M.cyl(IRON,B_,B_+V((0,0,.08)),.003,5)
    M.done((V((x,y,z)),0)); CLEAR.append((x,y,w/2+.1,.6))
def paving(name,a,b,w=.16,h=.115,joint="#6f6656"):  # slabs, each a little different, walked on and stained
    n=N(name); t=n.add("TexBrick",offset=.5); n.link(n.co,t.inputs["Vector"]); [setattr(t.inputs[k],"default_value",(*lin(c),1)) for k,c in(("Color1",a),("Color2",b),("Mortar",joint))]; t.inputs["Scale"].default_value=1; t.inputs["Mortar Size"].default_value=.0032; t.inputs["Mortar Smooth"].default_value=.35; t.inputs["Brick Width"].default_value=w; t.inputs["Row Height"].default_value=h; f=n.noise(16,6,.7); q=n.noise(1.6,5,.62)
    c=n.mix(n.ramp(q,(.36,.42),(.66,0)),t.outputs["Color"],lin("#7f745f")); c=n.mix(n.ramp(f,(.36,.30),(.62,0)),c,lin("#5f5646")); c=n.mix(n.ramp(q,(.60,0),(.78,.35)),c,lin("#d6ccb6")); c=n.mix(n.cavity(.07),lin("#4a4234"),c); return n.done(c,.88,0,n.bump(f,.25,.003,n.bump(n.math("SUBTRACT",1,t.outputs["Fac"]),.6,.004)))
def platform(x0=-3.15,x1=3.15):  # follows the inner line
    import land; M=Mass("platform",.004); S=masonry("platstone","#b9ad98","#a39781","#6f6656",.17,.05); TOP=paving("plattop","#b3a78f","#978b76"); P=land.INNER; t0,t1=P.near(x0),P.near(x1); n=40; F=[]
    for i in range(n+1): p,d=P.pos(t0+(t1-t0)*i/n); F.append(V((p.x-d.y*.275,p.y+d.x*.275,0)))
    B_=[V((x0+.05+(x1-x0-.1)*i/n,-1.28,0)) for i in range(n+1)]; b=M.bm(TOP); f=M.bm(S); z=.125
    for i in range(n): b.faces.new([b.verts.new(v+V((0,0,z))) for v in(F[i],F[i+1],B_[i+1],B_[i])]); f.faces.new([f.verts.new(v) for v in(F[i]+V((0,0,-.05)),F[i+1]+V((0,0,-.05)),F[i+1]+V((0,0,z)),F[i]+V((0,0,z)))])
    [f.faces.new([f.verts.new(v) for v in(F[i]+V((0,0,z)),F[i]+V((0,0,-.05)),B_[i]+V((0,0,-.05)),B_[i]+V((0,0,z)))]) for i in(0,n)]
    for i in range(n): c=(F[i]+F[i+1])/2; e=F[i+1]-F[i]; M.box(TRIM,c+V((0,.02,z+.008)),(e.length-.006,.060,.020),Euler((0,0,math.atan2(e.y,e.x)))); M.box(CANOPY,c+V((0,.095,z+.0015)),(e.length+.002,.016,.003),Euler((0,0,math.atan2(e.y,e.x))))
    M.done(); import details as D; M=Mass("platlife",.0); z=.127; [lamp(M,x,-2.20,z) for x in(-2.75,-1.2,1.35,2.75)]
    [D.bench(M,x,y,z,0) for x,y in((-1.98,-1.62),(1.08,-1.62),(-.62,-1.86))]; D.trolley(M,1.92,-1.92,z,.25); D.clockpost(M,-2.28,-2.08,z); D.kiosk(M,2.62,-1.70,z,-.12); [D.tub(M,x,y,z,c,r) for x,y,c,r in((-2.98,-1.92,(0,2),.055),(.40,-1.80,(1,2),.048),(-.36,-1.80,(1,2),.048),(2.98,-1.98,(3,0),.055),(-1.55,-1.60,(5,3),.045))]
    F=lambda x,y,*k,**q: D.figure(M,x,y,z,*k,**q)
    F(-1.94,-1.655,.1,"woman","plum","plum","hold","down",sit=True,hat="cream"); D.dog(M,-1.76,-1.76,z,-.5); D.case(M,-2.14,-1.72,z,.2,2)                                       # somebody and a dog wait
    F(-2.52,-1.86,.5,"man","grey","brown","down","fold",hat="brown"); F(-2.43,-1.95,-2.0,"woman","red","navy","fold","down"); F(-1.30,-1.95,.2,"man","navy","black","down","down",hat="black",bag=0); F(-.84,-1.96,.9,"woman","mustard","moss","down","down",bag=1); F(-.78,-2.03,-1.9,"child","sky","navy","reach","down")
    F(.02,-1.78,0,"man","navy","navy","down","hip",hat="red"); F(.62,-2.02,-.3,"woman","rose","cream","down","down",hat="mustard"); F(.71,-2.00,.2,"man","moss","brown","fold","down"); F(1.70,-1.90,1.2,"man","navy","navy","reach","reach",hat="black"); F(2.24,-2.06,-.2,"child","red","navy","wave","down"); F(2.33,-2.04,.1,"woman","sky","navy","down","down",bag=2); F(2.62,-1.92,3.0,"man","brown","grey","fold","down",hat="grey")
    D.case(M,.84,-1.97,z,-.3,1); D.case(M,.90,-2.03,z,.4,3,.8); M.done()
# ---------------------------------------------------------------- the 24 plots: a house, its garden, its fence, and what somebody left standing there
def garden(i,x,y,a,h,g,D):
    gw,gd,gate,fen,what=g; w,d=h["w"]/2,h["d"]/2; T=Matrix.LocRotScale(V((x,y,0)),Euler((0,0,a)),V((1,1,1))); at_=lambda u,v:(lambda p:(p.x,p.y))(T@V((u,v,0))); z0=float(height(x,y)); g3=lambda u,v:(*at_(u,v),z0+.012); yf=-d-gd; L=gw/2; back=-d+.10
    runs=[[(-L,back),(-L,yf),(gate-.075,yf)],[(gate+.075,yf),(L,yf),(L,back)]]
    if fen: [dict(picket=lambda q:fence(q,"picket"),rail=lambda q:fence(q,"rail"),wall=lambda q:wall(q,.095),hedge=lambda q:hedge(q,.095,1))[fen]([at_(*p) for p in q]) for q in runs]
    if fen in("wall","hedge"): M=Mass("gateposts",.004); [M.box(land.MASON if fen=="wall" else TRIM,(gate+k*.085,yf,.075),(.034,.034,.17)) for k in(-1,1)]; [ball(M,land.MASON if fen=="wall" else TRIM,(gate+k*.085,yf,.172),.020) for k in(-1,1)]; M.done((V((x,y,z0)),a))
    M=Mass("yard",.0); cols=random.sample(range(7),3); n=max(2,int(w*2/.05)); step=max(2,int(gd/.085))
    for j in range(step): M.box(STONE,(gate+random.gauss(0,.005),-d-.05-j*(gd-.03)/step,.010),(.080,.062,.014),Euler((0,0,random.gauss(0,.10))))
    if what in("flowers","wash","orchard","kitchen"): D.blooms("bed",[g3(-w+.03+k*.045,-d-.038) for k in range(int(2*w/.045)) if abs(-w+.03+k*.045-gate)>.10],cols,.022,.034)
    if what in("flowers","wash"): D.blooms("bed",[g3(-L+.05+k*.045,yf+.045) for k in range(int((gw-.08)/.045)) if abs(-L+.05+k*.045-gate)>.10],cols[::-1],.022,.030); [bush(*at_(k*(L-.07),-d-gd*.40),random.choice((0,1,3,4,7)),random.uniform(.40,.58)) for k in(-1,1)]
    if what=="flowers" and gd>.26: D.bench(M,-.02 if gate>0 else .10,-d-gd*.42,.0,0,WOOD_()) if abs(gate)<.1 else D.tub(M,-gate*.8,-d-gd*.5,.0,cols[:2],.040,Matrix.LocRotScale(V((x,y,z0)),Euler((0,0,a)),V((1,1,1))))
    if what=="kitchen":
        for k in range(4):
            for u,l in((-L+.06,gate+L-.15),(gate+.11,L-gate-.16)):
                if l>.10: D.veg("veg",0,0,l,0,(0,1,2,0)[k]).matrix_world=Matrix.LocRotScale(V(g3(u,-d-.115-k*(gd-.13)/3.2)),Euler((0,0,a)),V((1,1,1)))
        D.barrow(M,L-.16,-d-.10,0,2.6); D.figure(M,gate+.17,-d-gd*.55,0,.4,"woman","sky","cream","reach","down",hat="mustard",lean=.35)
    if what=="orchard": [plant(*at_(u,-d-gd*.52),9,random.uniform(.52,.62)) for u in(-L+.15,L-.16)]; D.hive(M,-L+.34,-d-gd*.40,0); D.hive(M,-L+.44,-d-gd*.44,0,"white")
    if what=="wash": D.washing(M,w-.02,-d+.10,w+.40,-d+.02,0)
    if what=="hay": D.bale(M,.36,-d-.09,0,.3); D.bale(M,.36,-d-.09,.095,.9) if False else None; D.bale(M,.47,-d-.06,0,-.2); D.bale(M,.41,-d-.07,.082,.1); D.cart(M,-.38,-d-.10,0,.12); [D.hen(M,u,v,0,b,c) for u,v,b,c in((.12,-d-.13,.5,"white"),(.19,-d-.10,2.2,"white"),(.05,-d-.16,4,"brown"))]
    if what=="shop": D.crates(M,-w+.06,-d-.075,0,0,3); D.parasol(M,w-.08,-d-.10,0,"red" if i%2 else "sky"); D.figure(M,-.02,-d-.13,0,.3,"woman","cream","navy","down","hip"); D.tub(M,.05+.12,-d-.05,0,cols[:2],.036,Matrix.LocRotScale(V((x,y,z0)),Euler((0,0,a)),V((1,1,1))))
    if what=="site": D.bricks(M,-.50,-d-.16,0,.15); D.barrow(M,.42,-d-.22,0,.5); D.logs(M,.56,-d+.10,0,1.45,3,.26,D.PALE); D.barrel(M,-.55,-d+.02,0); D.figure(M,-.33,-d-.22,0,-.5,"man","moss","navy","wave","down",hat="mustard")
    M.done((V((x,y,z0)),a))
def WOOD_(): return TIMBER
def plot(i):
    import details as D; x,y,a,h,g=plots.PLOTS[i]; a=rad(a); h=dict(h); random.seed(400+i); keep=RNG.bit_generator.state; have_=set(bpy.data.objects); h["kind"]="plain" if h.get("kind")=="shop" else h.get("kind","plain")
    if h.get("site"): house(x,y,a,**{k:v for k,v in h.items()},seed=77,name="edited",chim=0,rafters=True,doorx=g[2]); scaffold(x,y,h["w"]*.90,h["d"]*.90,.80,a)
    else: house(x,y,a,**h,seed=60+i,doorx=g[2],lit=1 if i==9 else 0)
    if i==3: hh,HH=list(VOL.values())[-1][2:4]; M=Mass("cat",.0); D.cat(M,.20,0,hh+HH+.022,.5,"#4a433f",1.15); M.done((V((x,y,float(height(x,y)))),a))   # she likes the warm ridge
    random.seed(800+i); garden(i,x,y,a,h,g,D); RNG.bit_generator.state=keep
    for o in set(bpy.data.objects)-have_: o["plot"]=i; o.name="plot%02d.%s"%(i,o.name)   # hide=plot07 leaves the eighth house out, with everything that belongs to it
def town():
    import details as D; R=rad
    smoke=workshop(-12.85,2.35,R(8),.80); CLEAR.append((-12.85,2.35,.62,.40)); steam("smoke",smoke+V((0,0,-.02)),V((-.55,.10,.62)),.036,.15,14); M=Mass("yard",.0); z=float(height(-12.6,1.92)); D.barrel(M,-12.30,1.98,z); D.barrel(M,-12.21,2.02,z); D.logs(M,-12.95,1.90,float(height(-12.95,1.9)),.15,4,.16); D.figure(M,-12.55,1.86,z,.3,"man","grey","navy","hip","down",hat="grey"); M.done()
    station(0,-1.30,.09); platform(); church(-11.55,4.4,R(-14),1.05)
    for i in range(plots.BUILT): plot(i)
    random.seed(33); cx,cy=plots.CRANE; crane(cx,cy,R(214),.80,1.42); M=Mass("street",.0); G=lambda x,y:float(height(x,y))
    [lamp(M,x,y,G(x,y)) for x,y in((-5.30,-.86),(-3.10,-.46),(3.18,-.86),(-6.62,-1.78),(-9.30,-4.42),(5.42,-.92))]
    D.figure(M,-4.05,-.70,G(-4.05,-.7),1.4,"woman","rose","navy","down","down",bag=1); D.figure(M,-2.42,-.62,G(-2.42,-.62),-1.2,"man","moss","brown","down","down",hat="brown"); D.dog(M,-2.30,-.66,G(-2.3,-.66),-1.3,"#cbb28a",False)
    D.figure(M,-7.62,-3.62,G(-7.62,-3.62),2.6,"child","red","navy","wave","down"); D.figure(M,-7.72,-3.70,G(-7.72,-3.70),2.8,"woman","sky","cream","down","down",hat="cream")      # they wave to the train
    D.figure(M,-9.62,-4.18,G(-9.62,-4.18),1.2,"man","mustard","brown","down","down",hat="moss"); M.done()
def green():  # trees, hedges, walls and animals of the table itself: they stand there with and without the houses
    random.seed(21)
    for x,y,k,s in((-6.35,-.75,0,.62),(-6.50,.35,7,.62),(-5.05,-.32,1,.44),(-4.05,-.30,4,.50),(-3.18,-.98,0,.50),(-2.28,-.28,2,.46),(-1.75,.35,7,.60),(-1.05,.25,1,.62),(-.35,.45,0,.66),(1.0,.30,2,.60),(1.65,.15,7,.58),(2.22,-.22,0,.50),(2.48,-.98,4,.48),(-5.05,.75,0,.70),(-4.1,.80,1,.72),(-3.15,.70,3,.60),(-6.05,1.1,1,.80),(-2.2,.85,0,.75),(3.2,.75,1,.7),
      (-10.02,-.45,1,.58),(-8.98,.45,8,.66),(-7.75,-.62,4,.52),(-8.20,-1.62,0,.50),(-7.72,.45,0,.66),(-6.62,-2.10,2,.42),(-9.9,.62,0,.62),(-7.95,1.2,1,.8),(-9.3,1.3,0,.85),
      (-10.62,-3.30,0,.56),(-10.72,-2.45,1,.72),(-9.42,-3.20,5,.52),(-11.95,-2.75,0,.82),(-12.0,-3.45,7,.72),(-9.35,-4.92,2,.40),(-11.05,-4.62,1,.62),(-7.9,-4.62,0,.52),(-6.7,-4.62,4,.50),(-12.6,-1.9,1,.95),(-12.2,-1.2,6,.0),(-12.9,-4.45,0,.75),(-13.6,-2.9,2,.85),(-11.9,-1.6,3,.75),(-12.7,-.5,3,.95),
      (5.55,.95,0,.66),(8.92,-.62,6,.60),(7.05,.95,1,.8),(9.32,-.72,8,.52),(8.05,.75,0,.7),(7.35,-.35,1,.46),(10.12,-.10,0,.55),(9.95,.75,1,.8),(5.35,-1.42,2,.40),(4.15,.55,1,.60),(9.0,1.3,0,.8),(6.3,1.2,2,.7),
      (7.35,-3.88,0,.46),(11.15,-2.55,1,.86),(11.75,-2.95,0,.72),(10.95,-3.35,2,.50),(12.0,-1.75,8,.90),(12.6,-2.45,0,.95),(12.75,-1.2,1,1.0),(12.35,-3.65,4,.66),(13.0,-4.45,0,.72),(9.0,-4.78,5,.38),(5.0,-4.72,1,.36),(3.6,-4.80,0,.30),
      (-13.2,.9,3,1.0),(-12.05,3.15,0,.62),(-10.95,3.75,5,.50),(-12.55,3.55,7,.72),(-13.15,3.05,1,.80),(-11.55,2.55,4,.52),(-10.7,2.75,0,.66),(-13.55,2.1,2,.6),(-12.35,1.35,0,.55),(-14.1,1.0,0,.85),(-12.95,5.2,0,.9),(-13.7,4.5,1,.95),(12.15,3.1,1,.80),(11.55,2.55,5,.52),(12.95,2.75,0,.85),(12.35,1.15,2,.60),(13.55,.35,0,.85),(13.05,-.35,7,.72),(12.35,3.75,0,.85),(13.35,2.15,4,.62),(11.2,3.9,0,.8),(12.6,.45,5,.5),(-14.3,2.6,0,1.05),(-10.25,2.55,0,.9),(-9.7,3.6,1,1.0),(-10.6,3.05,7,.8),(-12.9,4.3,3,1.0),(-10.6,5.1,3,1.0),(-13.6,5.4,3,1.1),(-12.3,6.4,3,1.1),(-9.4,6.6,1,1.05),(-11.2,6.6,0,1.05),(-13.4,7.6,3,1.2),(-10.2,8.0,3,1.2),(-8.9,5.0,0,1.0),(-10.75,1.95,1,.75),(-13.75,1.45,4,.75),(-12.25,3.15,5,.6),(-12.35,4.95,1,.9),(-13.9,3.7,3,1.0),
      (13.2,.8,3,1.0),(12.55,1.95,0,.8),(10.0,2.6,1,1),(9.6,3.8,0,1.05),(13.6,3.1,3,1.05),(10.4,5.6,3,1.0),(11.8,6.6,3,1.1),(13.5,6.8,3,1.2),(9.2,6.2,1,1.05),(10.75,1.75,0,.8),(10.95,3.2,1,.95),(12.75,4.6,3,.95),(13.75,1.75,1,.9),(-17.5,4.6,0,1.15),(-19,6.8,3,1.3),(-16.6,1.6,1,1.0),(-17.2,-.8,0,1.05),(-15.2,-2.0,2,.9),(-18.4,-3.0,1,1.0),(-15.0,-4.2,0,.85),(-20.5,2.2,3,1.2),(-20.8,5,1,1.2),(-18.0,9,3,1.3),(-21,9,0,1.3),(-15.5,-.6,3,1.0),(17.5,4.6,1,1.15),(19,6.8,3,1.3),(16.6,1.6,0,1.0),(17.2,-.8,1,1.05),(15.2,-2.0,0,.9),(18.4,-3.0,2,1.0),(15.0,-4.2,1,.85),(20.5,2.2,3,1.2),(20.8,5,0,1.2),(18.0,9,3,1.3),(21,9,1,1.3),(16.2,3.2,3,1.1),(-15.2,6.5,0,1.2),(-16,8.5,1,1.3),(-14.4,8.8,3,1.3),(-15.0,4.2,1,1.1),(15.2,5.5,0,1.2),(15.8,8,1,1.3),(14.6,9,3,1.3),(12.4,8.2,3,1.2),(10.2,8.2,3,1.2),(8.9,4.9,2,.95),(14.6,-.2,3,1.0),(14.2,-3.0,1,.85)): s and plant(x,y,k,s)
    random.seed(31); x=-6.9   # the belt behind the houses: small trees and bushes, two and three deep, up to the board
    while x<8.6:
        for y,s0 in((random.uniform(1.0,1.30),1.0),(random.uniform(.70,1.0),.85)):
            u=x+random.uniform(-.14,.14); X,Y=np.array([u]),np.array([y])
            if land.road(X,Y)[0]>.01 or land.brook(X,Y)[0]>.01 or land.away(land.INNER,X,Y)[0]<.62 or land.away(land.MID,X,Y)[0]<.62 or any(abs(u-a)<c+.22 and abs(y-b)<e+.16 for a,b,c,e in CLEAR+[(q[0],q[1],q[3]["w"]/2,q[3]["d"]/2) for q in plots.PLOTS]): continue
            if random.random()<.60: plant(u,y,random.choice((0,1,1,2,0,8,4,5,7)),s0*random.uniform(.40,.60))
            else: bush(u,y,random.choice((0,1,2,5,6,3,4)),random.uniform(.75,1.25))
        x+=random.uniform(.20,.38)
    random.seed(77); n_=0   # groups: small trees keep company with the big ones on the hills
    for _ in range(900):
        x=random.choice((-1,1))*random.uniform(10.4,21); y=random.uniform(-3.9,8.5); X,Y=np.array([x]),np.array([y]); k=random.choice((0,0,1,1,1,2,3,3,7,8,4))
        if n_>70 or land.wave(X,Y,.62,4)[0]<.16 or land.road(X,Y)[0]>.01 or land.inside(X,Y)[0]>.02 or min(land.away(q,X,Y)[0] for q in(land.MAIN,land.MID,land.INNER))<.75 or any(abs(x-a)<c+.55 and abs(y-b)<e+.55 for a,b,c,e in CLEAR+[(q[0],q[1],1.1,1.1) for q in plots.PLOTS]) or (x>0 and abs(x-11.6)<1.3 and abs(y+3.4)<.9): continue
        n_+=1; plant(x,y,k,random.uniform(.45,.85)*(1.15 if y>3 else 1))
    random.seed(5); full=[(x,y,h["w"]/2+.45,h["d"]/2+.32) for x,y,a,h,g in plots.PLOTS]
    for _ in range(420):
        x=random.uniform(-14,14); y=random.uniform(-4.95,3.8); k=random.choice((0,1,1,2,5,6,3,0,4)); s=random.uniform(.38,.85); X,Y=np.array([x]),np.array([y])
        if land.road(X,Y)[0]>.02 or land.bed(X,Y)[0]>.01 or land.pond(X,Y)[0]<.22 or land.brook(X,Y)[0]>.01 or land.inside(X,Y)[0]>.02 or any(abs(x-a)<c+.05 and abs(y-b)<e+.05 for a,b,c,e in CLEAR+full) or (abs(x)<9 and y>1.2) or (abs(x)<3.4 and -2.7<y<-.9) or land.wave(X,Y,1.3,2)[0]<(.08 if x<3 else .30): continue
        bush(x,y,k,s)
    # fields: walls, rails and hedges run with the land, no two alike
    wall([(-8.45,-4.92),(-7.70,-4.78),(-6.9,-4.74),(-5.7,-4.86),(-4.4,-4.96)],.10); fence([(-13.6,-4.75),(-12.2,-4.66),(-11.35,-4.72)]); [bush(x,y,k,q) for x,y,k,q in((-2.95,-4.86,0,.42),(-2.70,-4.93,4,.34),(-1.55,-4.90,1,.40),(-1.36,-4.95,3,.30),(-.35,-4.92,5,.36),(.62,-4.95,0,.34),(.80,-4.92,4,.28))]; fence([(1.6,-4.98),(3.0,-4.90),(4.6,-4.70),(5.9,-4.42)]); wall([(7.75,-4.95),(8.9,-4.93),(10.4,-4.84),(12.3,-4.55)],.095); fence([(9.05,-2.98),(10.25,-2.72),(11.05,-2.05),(11.45,-1.25)]); hedge([(6.55,-3.98),(6.95,-3.72)],.08,0); hedge([(-5.95,-1.02),(-6.08,-1.02)],.09)
    import details as D; [sheep_(D,*q) for q in((10.42,-3.60,.25,1.0,False),(10.80,-3.92,2.7,1.0,True),(10.38,-4.06,-.3,.96,True),(10.92,-3.46,3.5,.98,False),(10.66,-3.38,.5,.60,False),(12.55,1.95,.3,1.0,True),(12.86,1.62,2.2,1.0,False),(12.42,1.45,-.2,.95,True),(-11.60,-3.36,.2,1.0,False),(-12.42,-3.50,2.9,1.0,True),(-11.98,-3.56,-.4,.95,True))]
    M=Mass("free",.0); G=lambda x,y:float(height(x,y)); D.bench(M,6.62,-2.28,G(6.62,-2.28),-.35); D.figure(M,6.58,-2.25,G(6.58,-2.25)-.0,-.35,"woman","red","cream","hold","hold",hat="cream",sit=True); D.cat(M,6.72,-2.31,G(6.72,-2.31)+.070,-.3,"#4a4542",.9)
    px,py=POND[0],POND[1]; zw=G(px,py)+.158; [D.duck(M,px+u,py+v,zw-.004,b,k,s) for u,v,b,k,s in((-.10,-.22,1.9,"drake",1),(-.27,-.30,1.7,"hen",1),(-.38,-.27,1.6,"young",.55),(-.45,-.33,1.8,"young",.55),(-.50,-.27,1.5,"young",.55),(.30,.10,-1.2,"white",1.1),(.44,.22,-1.5,"white",1.05))]; M.done(); D.footbridge(); jx,jy=land.shore(3.35,1.10); D.jetty(jx,jy,zw-.008,.42); D.boat(px+.02,py+.10,zw-.010,.35)
    M=Mass("milestones",.004); [M.box(STONE,(x,y,G(x,y)+.05),(.045,.030,.13)) for x,y in((-8.35,-4.40),(6.85,-4.48))]; M.done()
def sheep_(D,x,y,a,s,g): D.sheep(x,y,a,s,g)
# (the glow follows the density: a volume shines with its whole box otherwise)
def steam(name,p,way,r0,r1,dens=9,seed=1.0,curl=1.0):  # teased cotton: a small tight start, then wide, torn and thin. One box that holds a density
    way=V(way); L=way.length; x=way.normalized(); y=V((0,0,1)).cross(x).normalized(); T=Matrix((x,y,x.cross(y))).transposed().to_4x4(); T.translation=V(p); pad=r1*1.75+L*.12
    me=bpy.data.meshes.new(name); b=bmesh.new(); bmesh.ops.create_cube(b,size=1); b.to_mesh(me); b.free(); o=bpy.data.objects.new(name,me); col.objects.link(o)
    for v in me.vertices: v.co=V((-r0*2 if v.co.x<0 else L*1.12,v.co.y*2*pad,v.co.z*2*pad))
    o.matrix_world=T; n=N(name); t=n.t; nd=t.nodes; out=next(q for q in nd if q.type=="OUTPUT_MATERIAL"); [t.links.remove(l) for l in list(out.inputs["Surface"].links)]; mt=n.math; s=n.sep(); u=mt("DIVIDE",s[0],L); uc=mt("MINIMUM",mt("MAXIMUM",u,0),1.2)
    w1=n.add("TexNoise"); w1.inputs["Scale"].default_value=.55/r1; w1.inputs["Detail"].default_value=2; t.links.new(n.map((1,1,1),loc=(seed*3.1,seed,0)),w1.inputs["Vector"]); c=n.sep(w1.outputs["Color"]); amp=mt("MULTIPLY",uc,r1*2.6*curl)
    yy=mt("ADD",s[1],mt("MULTIPLY",mt("SUBTRACT",c[0],.5),amp)); zz=mt("ADD",s[2],mt("MULTIPLY",mt("SUBTRACT",c[1],.5),amp)); zz=mt("SUBTRACT",zz,mt("MULTIPLY",mt("MULTIPLY",uc,mt("SUBTRACT",1.0,uc)),L*.34)); rho=mt("SQRT",mt("ADD",mt("MULTIPLY",yy,yy),mt("MULTIPLY",zz,zz)))
    q=mt("SUBTRACT",1,mt("DIVIDE",rho,mt("ADD",r0,mt("MULTIPLY",mt("POWER",uc,.8),r1-r0)))); f=n.noise(1.05/r1,7,.62,n.map((.62,1.3,1.3),loc=(seed,0,seed*2)),.6); f2=n.noise(4.6/r1,4,.7,n.map((.4,1.6,1.6),loc=(0,seed,0)),.8)
    e=mt("ADD",mt("ADD",q,mt("MULTIPLY",mt("SUBTRACT",f,.55),mt("ADD",.7,mt("MULTIPLY",uc,1.9)))),mt("MULTIPLY",mt("SUBTRACT",f2,.5),mt("ADD",.25,mt("MULTIPLY",uc,.7)))); e=mt("MULTIPLY",n.ramp(e,(.12,0),(.95,1)),n.ramp(mt("ADD",q,1),(.52,0),(1.0,1))); fade=mt("MULTIPLY",n.ramp(u,(.12,1),(.98,0)),n.ramp(s[0],(0,0),(.012,1)))
    v=nd.new("ShaderNodeVolumePrincipled"); v.inputs["Color"].default_value=(.995,.99,.98,1); v.inputs["Anisotropy"].default_value=.30; v.inputs["Emission Color"].default_value=(1,.98,.95,1); D_=mt("MULTIPLY",mt("MULTIPLY",e,fade),mt("DIVIDE",dens*2.9,mt("ADD",1,mt("MULTIPLY",uc,2.6)))); n.link(D_,v.inputs["Density"]); n.link(mt("MULTIPLY",D_,.24),v.inputs["Emission Strength"]); t.links.new(v.outputs[0],out.inputs["Volume"]); me.materials.append(n.m); return o
