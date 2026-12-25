# The front of the table: a panel of light ash, square to the eye, with the controls at their real size, and the brass ruler for the context.
from kit import *
import houses as H, trains as T, board as B, casing as K
S=FPD; Yp=PL.PANEL; Yb=2093; D0=FRONT
ASH=wood("ash","#4f220f","#8a4a26","X",.16,.36,1.0); [ASH.node_tree.nodes["Principled BSDF"].inputs[k].__setattr__("default_value",v) for k,v in(("Coat Weight",.6),("Coat Roughness",.10))]; OAK=wood("rim","#4a2a16","#7a4a2a","X",.3,.45,1.0); BAKE=plain("bakelite","#17130f",.22,**{"Coat Weight":.6,"Coat Roughness":.1}); BRASS=T.BRASS; STEEL=T.STEEL; HAMMER=N("hammer"); _v=HAMMER.noise(34,2,.4); HAMMER=HAMMER.done(lin("#1d3a31"),.30,.25,HAMMER.bump(_v,.35,.006)); PAPER=N("paper"); _p=PAPER.noise(40,5,.7); PAPER=PAPER.done(PAPER.mix(PAPER.ramp(_p,(.4,.10),(.7,0)),lin("#f7efdb"),lin("#d9c9a4")),.9,0,PAPER.bump(_p,.06,.002))
def P(name,px,py,out=0,bevel=.004): M=Mass(name,bevel); M.at=film(px,py,D0-out); M.px,M.py=px,py; return M
def label(name,z=0,m=None,e=None): B.plaque(name,PL.SPOT[name][2],D0-z-.035,m,e or BRASS)
def panel():
    M=P("panel",CX,(Yp+Yb)/2,0,.03); h=(Yb-Yp)/S; M.box(K.GREEN,(0,0,-.15),(38,h,.30)); M.box(K.CREAM,(0,-h/2-.022,.005),(38,.050,.09)); M.box(K.RED,(0,-h/2-.11,-.02),(38,.13,.12)); M.box(BRASS,(0,-h/2+.040,.002),(38,.013,.008)); M.done(M.at); M=P("panelrivets",CX,(Yp+Yb)/2,0,.0); K.rivets(M,V((-19,-h/2-.11,.045)),V((19,-h/2-.11,.045)),.20,.014,BRASS); [K.rivets(M,V((k*11.0,-h/2+.1,.002)),V((k*11.0,h/2-.32,.002)),.20,.014,BRASS) for k in(-1,1)]; [M.box(BRASS,(k*10.88,-.09,.002),(.013,h-.42,.008)) for k in(-1,1)]; M.done(M.at); M=P("skirt",CX,Yb+34,.10,.0); t=62/S; r=.10; O=[(0,-.4),(0,.0-r*.2)]+[(-r+r*math.cos(k*math.pi/16),-r+r*math.sin(k*math.pi/16)) for k in range(9)]+[(-t+r-r*math.sin(k*math.pi/16),-r+r*math.cos(k*math.pi/16)) for k in range(9)]+[(-t,-.4)]; M.mesh(TABLE,loft([[V((x,y,z)) for y,z in O] for x in(-19,19)])); M.done(M.at)   # the panel stands on a thick oak table; under its edge a painted apron with one gold line
    M=P("apron",CX,Yb+96,.02,.012); M.box(K.GREEN,(0,-1.2,-.10),(38,2.4,.20)); M.box(BRASS,(0,-.26,.002),(38,.013,.008)); M.done(M.at)
    M=P("screws",0,0,0,.0); [None and M.cyl(BRASS,((x)/S,-(y)/S,-.01),((x)/S,-(y)/S,.014),.030,16) for x in(46,1050,2410,3410) for y in(1922,2068)]; M.done(M.at)
def ruler(used=PL.USED):
    x0,y0,x1,y1=PL.RULER; y=(y0+y1)/2; D=D0-.10; s=FPX/D; M=Mass("ruler",.006); w,h=(x1-x0)/s,(y1-y0)/s; c=.030; O=[(h/2,-.16),(h/2,-c),(h/2-c,0),(-h/2+c,0),(-h/2,-c),(-h/2,-.16)]; M.mesh(RB,loft([[V((x,y,z)) for y,z in O] for x in(-w/2-.12,w/2+.12)]))   # a thick bar with broken edges
    for i in range(101): x=-w/2+w*i/100; b=i%10==0; l=h*(.50 if b else .36 if i%5==0 else .24); q=.014 if b else .008; M.box(INK_,(x,h/2-c-l/2,.0003),(q,l,.001)); M.box(CUT,(x+q/2+.0022,h/2-c-l/2,.0004),(.0032,l,.0012))   # engraved: a dark groove, its far wall in the light
    for x in(-w/2-.07,w/2+.07): M.cyl(STEEL,(x,0,0),(x,0,.016),.030,12); M.box(H.BLACK_,(x,0,.0165),(.045,.007,.002))
    M.done(film((x0+x1)/2,y,D)); SPOTS["ruler"]=[x0,y0,x1-x0,y1-y0]; px=x0+(x1-x0)*used; q=(px-116,y0-3,232,y1-y0+6); B.plaque("context",q,D-.07); M=Mass("pointer",.004); M.mesh(B.NAVY,loft([[V((-.075,0,k)),V((.075,0,k)),V((0,.15,k))] for k in(-.06,-.02)])); M.done(film(px,y0-1,D-.07))
RB=K.BRASSY; INK_=plain("scale","#2a1c0c",.6); CUT=plain("scalewall","#fff0c0",.35); TABLE=K.oak("tableoak","#5c412b","#75573c","#a88c66")
def form():  # a pad of real sheets in a wooden tray, held by a spring clip; the top sheet bends up at one corner
    x0,y0,x1,y1=PL.PAPER; M=P("form",(x0+x1)/2,(y0+y1)/2,0,.006); w,h=(x1-x0)/S,(y1-y0)/S; M.box(OAK,(0,0,.0),(w+.30,h+.13,.05)); [M.box(OAK,(0,sy*(h/2+.045),.035),(w+.30,.045,.07)) for sy in(-1,1)]; [M.box(OAK,(sx*(w/2+.10),0,.035),(.10,h+.13,.07)) for sx in(-1,1)]; [M.box(BRASS,(sx*(w/2+.09),sy*(h/2-.02),.074),(.13,.14,.012)) for sx in(-1,1) for sy in(-1,1)]; M.done(M.at)
    M=P("pad",(x0+x1)/2,(y0+y1)/2,0,.0); n=72; m=14; E_=paint("paperedge","#cfc3a6",.95,.12)
    for k in range(7):
        b=M.bm(PAPER if k==0 else E_); g=[]; ox,oy=random.uniform(-.010,.010),random.uniform(-.012,.004)*(k>0); lo=-.010
        for j in range(m+1):
            row=[]
            for i in range(n+1):
                u,v=i/n,j/m; e=max(0,(u-.93)/.07)*max(0,1-v*1.5); lift_=(.16*e*e if k==0 else .05*e*e if k==1 else 0)+.006*(1+math.sin(u*5+1))*(1-v)*(k==0)+.010*(1-v)**2*(k<2)-.018*math.exp(-((u-.5)/.055)**2)*(v>.86)*(k<4); row.append(b.verts.new(((u-.5)*w+ox-.05*e*e*(k==0),(v-.5)*h+oy-.004*k*(1-v)+(.03*e*e if k==0 else 0),.092-.0075*k+lift_)))
            g.append(row)
        [b.faces.new((g[j][i],g[j][i+1],g[j+1][i+1],g[j+1][i])) for j in range(m) for i in range(n)]
    M.done(M.at); M=P("clip",(x0+x1)/2,y0,0,.010); M.box(BRASS,(0,.030,.118),(.98,.12,.030),Euler((-.10,0,0))); M.cyl(STEEL,(-.47,.085,.105),(.47,.085,.105),.030,18); [M.cyl(BRASS,(x-.05,.085,.105),(x+.05,.085,.105),.044,20) for x in(-.40,0,.40)]; [screw_(M,(x,.020,.133)) for x in(-.25,.25)]; M.done(M.at); SPOTS["prompt"]=[x0,y0,x1-x0,y1-y0]
def screw_(M,p): p=V(p); M.cyl(STEEL,p,p+V((0,0,.012)),.026,18,.021); M.box(H.BLACK_,p+V((0,0,.0125)),(.040,.007,.003),Euler((0,0,.6)))
def knob(px,py,r,turnto):  # one turned knob: a skirt with a fluted grip out of the same piece, and one white line from the middle to the edge
    M=P("knobring",px,py,0,.0); R=r/S; M.mesh(BRASS,lathe([(R*1.30,.0),(R*1.30,.016),(R*1.24,.024),(0,.024)],3,72)); M.done(M.at); M=P("knob",px,py,0,.0); n=64
    pr=[(R*1.16,.024),(R*1.16,.045),(R*1.10,.062),(R*.88,.080),(R*.80,.10),(R*.77,.165),(R*.70,.182),(0,.176)]; me=loft([[V((x*(1-.045*(1-math.cos(18*6.2832*i/144))/2*(1 if 0<x<=R*.80 and z>.09 else 0))*math.cos(6.2832*i/144),x*(1-.045*(1-math.cos(18*6.2832*i/144))/2*(1 if 0<x<=R*.80 and z>.09 else 0))*math.sin(6.2832*i/144),z)) for i in range(144)] for x,z in((max(a,1e-4),b) for a,b in((q.x,q.y) for q in curve(pr,5)))],cap=False); M.mesh(BAKE,me)
    c,s_=math.cos(turnto),math.sin(turnto); M.box(H.TRIM,(c*R*.42,s_*R*.42,.179),(R*.56,.026,.010),Euler((0,0,turnto))); M.box(H.TRIM,(c*R*.99,s_*R*.99,.068),(R*.24,.026,.014),Euler((0,.28,turnto))); M.done(M.at)
REST=dict(knob=.75,fast=1,stop=1,mode=.5,deny=0,allow=0)   # how they stand in the picture; poses.py makes all that lies between
def pose(name,t):  # knob: 0 low .. 1 max. fast: 0 off, 1 on. stop: 0 closed, 1 free. mode: the first .. the last. deny, allow: 0 up, 1 pulled
    x,y=PL.SPOT[name][0]
    if name=="knob": knob_at(x,y,45,rad(210-240*t))
    elif name=="fast": toggle(x,y,t)
    elif name=="stop":
        M=P("stop",x,y,0,.004); M.mesh(H.IRON,lathe([(.36,0),(.36,.05),(.31,.07),(.10,.09),(0,.09)],4,56)); [M.cyl(BRASS,(math.cos(a)*.28,math.sin(a)*.28,.06),(math.cos(a)*.28,math.sin(a)*.28,.082),.020,10) for a in np.arange(.5,6.7,6.283/6)]; M.cyl(BRASS,(0,0,.06),(0,0,.28),.070,24); a=rad(4+56*t); u,w=math.cos(a),math.sin(a); M.mesh(BRASS,tube([(0,0,.22),(.19*u,.19*w,.24),(.405*u,.405*w,.28)],lambda t:.046-.012*t,16)); M.mesh(T.REDW,lathe([(0,0),(.036,.0),(.056,.05),(.063,.14),(.048,.22),(0,.24)],5,28),film_turn((.405*u,.405*w,.25))); M.done(M.at)
    elif name=="mode":
        M=P("mode",x,y,0,.003); M.mesh(BRASS,lathe([(.27,0),(.27,.03),(.235,.055),(.20,.06),(.19,.035),(0,.035)],4,56)); M.cyl(STEEL,(0,0,.03),(0,0,.075),.13,36); M.box(H.BLACK_,(0,0,.077),(.03,.13,.004)); a=rad(150-120*t); u=V((math.cos(a),math.sin(a),0)); M.box(STEEL,(0,0,.15),(.022,.10,.16),Euler((0,0,a+1.57))); M.mesh(BRASS,tube([V((0,0,.29))+u*(.105*math.cos(t))+V((0,0,1))*.085*math.sin(t) for t in np.arange(0,6.5,.25)],.020,10)); [M.cyl(H.BLACK_,(math.cos(q)*.33,math.sin(q)*.33,0),(math.cos(q)*.33,math.sin(q)*.33,.012),.018,10) for q in(rad(150),rad(110),rad(70),rad(30))]; M.done(M.at)
    else: toggle(x,y,1-t,name,T.REDW if name=="deny" else GREENL)   # rare, so small: the same switch as "Fast" with a coloured cap; pulled = down
GREENL=enamel("levergreen","#2f7a4d",.3)
def controls():
    C={k:v[0] for k,v in PL.SPOT.items()}; kx,ky=C["knob"]; M=P("transformer",567,1996,0,.03); w_,h_=490/S,178/S; M.box(K.GREEN,(0,0,.06),(w_,h_,.16)); [(M.box(BRASS,(0,k*(h_/2-.045),.141),(w_-.09,.011,.006)),M.box(BRASS,(k*(w_/2-.045),0,.141),(.011,h_-.09,.006))) for k in(-1,1)]; [H.ball(M,STEEL,(k*(w_/2-.022),j*(h_/2-.022),.140),.012,10) for k in(-1,1) for j in(-1,1)]; M.done(M.at); M=P("marks",kx,ky,.14,.0); q=68
    for i in range(5): a=rad(210-i*60); M.cyl(H.TRIM,(math.cos(a)*q/S,math.sin(a)*q/S,0),(math.cos(a)*q/S,math.sin(a)*q/S,.006),.024,12)
    M.done(M.at); [pose(n,t) for n,t in REST.items()]; [label(n,.14 if n in("knob","fast") else 0) for n in("knob","fast","stop","mode","deny","allow")]
    x,y,w,h=PL.SPOT["model"][2]; B.plaque("model",(x,y,w,h),D0-.05,livery("modelgreen","#14312a",.45),BRASS)
def film_turn(p): return Matrix.Translation(V(p))@Matrix.Rotation(0,4,"X")
def knob_at(px,py,r,a): M0=globals()["D0"]; globals()["D0"]=M0-.14; knob(px,py,r,a); globals()["D0"]=M0
def toggle(px,py,t,name="fast",cap=None):
    q=.13*(2*t-1); out=.14 if name=="fast" else 0; M=P(name,px,py,out,.002); M.cyl(STEEL,(0,0,0),(0,0,.03),.13,6); M.cyl(BRASS,(0,0,.03),(0,0,.06),.085,28); a,b=V((0,0,.05)),V((0,q,.27)); M.cyl(STEEL,a,b,.030,14,.040)
    if cap: M.cyl(cap,a.lerp(b,.42),b,.044,18,.058); H.ball(M,cap,b,.058,16)
    else: H.ball(M,STEEL,b,.044,14)
    M.done(M.at)
def build(): panel(); ruler(); form(); controls()
