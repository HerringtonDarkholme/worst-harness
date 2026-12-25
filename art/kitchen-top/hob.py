# The gas hob: green enamel stock pot = context, a small copper pan for each subagent, the third pan = the command. And the arm that stirs.
from kit import *
import things as TH
from things import BRASS,COPPER,STEEL,IRON,BLACK,STRING,disc,rounded,ball,again,nameplate,hangtag
Rn=random.Random(9); group("hob")
x0,y0,x1,y1=PL.HOB; w,h=U(x1-x0),D(y1-y0); p=T((x0+x1)/2,(y0+y1)/2); HZ=.034
HOBS=metal("hobsteel","#ddd6cc",.38,.25,brushed=(170,1.6,170)); WELL=enamel("hobwell","#2b2623",.30); CAST=metal("cast","#3b3633",.46,.35); CAST.node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value=.55
yw=y1-PL.STRIP; hw=D(yw-y0); pw=T((x0+x1)/2,(y0+yw)/2); obj("hob",rounded(w,h,0,HZ,.030),HOBS,.008,5,at=p+V((0,0,.004))); m_=.034; obj("hobwell",rounded(w-2*m_,hw-2*m_,0,.0012,.022),WELL,at=pw+V((0,0,HZ+.004)))
def frame(w,h,r,z,rr,m,name): pts=[]; [pts.append((sx*(w/2-r)+r*math.cos(rad(a0+90*i/8)),sy*(h/2-r)+r*math.sin(rad(a0+90*i/8)),z)) for sx,sy,a0 in((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)) for i in range(9)]; pts.append(pts[0]); return obj(name,tube(pts,rr,10,False),m,at=pw)
frame(w-2*m_,hw-2*m_,.022,HZ+.0045,.0040,HOBS,"hoblip"); HZ+=.005; GZ=HZ+.050
FL=emit("flame","#2468ff",5.5); FL2=emit("flametip","#9cc4ff",5)
def flame(c,d,l,wd,m,z=.022):  # a small tongue, blown outwards from the ring, its end up
    s=V((-d.y,d.x,0)); r=[]
    for t in np.linspace(0,1,9): k=wd*math.sin(math.pi*min(1,t*.86+.14))**.8*(1-t**3)+.0003; q=c+d*l*t+V((0,0,z*t*t)); r.append([q+s*k*math.cos(a)+V((0,0,1))*k*.8*math.sin(a) for a in np.linspace(0,math.tau,8,endpoint=False)])
    obj("flame",loft(r),m)
def burner(px,py,r,on=1,cap=.060):
    c=T(px,py,HZ); r=U(r); disc("burnerring",[(0,.022),(cap*.96,.022),(cap,.018),(cap*.98,.0)],BRASS,c,4,64); disc("burnercap",[(0,.030),(cap*.78,.029),(cap*.88,.025),(cap*.88,.020)],CAST,c,4,64)
    if on:
        n=int(cap*420)
        for i in range(n): a=math.tau*i/n+Rn.uniform(-.03,.03); d=V((math.cos(a),math.sin(a),0)); l=max(.02,(r*1.10-cap))*Rn.uniform(.94,1.10)*on; flame(c+d*cap*.97+V((0,0,.014)),d,l,.0066,FL); flame(c+d*(cap*.97+l*.55)+V((0,0,.021)),d,l*.36,.0030,FL2,.012)
        point("flamelight",c+V((0,0,.03)),.30*on,"#3b78ff",.05)
R_=.0112
def grate(ax,ay,bx,by,burners,fingers=1.0):  # cast iron: a frame on feet, four fingers over each flame
    a,b=T(ax,ay),T(bx,by); z=GZ-R_*.9; q=lambda u,v:V((u,v,z)); r_=.020; pts=[]
    for sx,sy,a0 in((1,1,0),(0,1,90),(0,0,180),(1,0,270)): pts+=[(((b.x-r_) if sx else (a.x+r_))+r_*math.cos(rad(a0+90*i/6)),((a.y-r_) if sy else (b.y+r_))+r_*math.sin(rad(a0+90*i/6)),z) for i in range(7)]
    pts.append(pts[0]); obj("grate",tube(pts,R_,14,False),CAST)
    for u in(a.x+.004,b.x-.004):
        for v in(a.y-.03,b.y+.03): obj("gratefoot",tube([q(u,v),q(u,v)-V((0,0,GZ-HZ-.004))],R_*.95,12),CAST)
    for px,py,rr in burners:
        c=T(px,py); rr=U(rr)
        for k,d in((0,V((1,0,0))),(1,V((0,1,0))),(2,V((-1,0,0))),(3,V((0,-1,0)))):
            lim=[b.x-c.x,a.y-c.y,c.x-a.x,c.y-b.y][k]; s=c+d*.030+V((0,0,z)); e=c+d*lim+V((0,0,z)); obj("grate",tube([s+V((0,0,.002)),s.lerp(e,.5)+V((0,0,.002)),e],lambda t:R_*(.74+.26*t),14),CAST)
def cross(px,ay,by): z=GZ-R_*.9; obj("grate",tube([T(px,ay,z),T(px,by,z)],R_,14),CAST)
gx0,gx1=x0+58,x1-58; g1=(PL.POT[1]+PL.SAUCE[0][1])/2-10; g2=(PL.SAUCE[0][1]+PL.PAN[1])/2+4
grate(gx0,y0+58,gx1,g1-16,[PL.POT]); burner(*PL.POT,cap=.090); grate(gx0,g1+16,gx1,g2-16,PL.SAUCE); cross((PL.SAUCE[0][0]+PL.SAUCE[1][0])/2,g1+16,g2-16); grate(gx0,g2+16,gx1,yw-58,[PL.PAN]); burner(*PL.PAN,cap=.056)
for s in PL.SAUCE: burner(*s,cap=.044)
def ring(name,prof,m,c): return obj(name,loft([[V((max(q.x,1e-5)*math.cos(2*math.pi*i/160),max(q.x,1e-5)*math.sin(2*math.pi*i/160),q.y)) for i in range(160)] for q in curve(prof,6)],True,False),m,at=c)
def pot(name,px,py,r,h,m,inner,rim=None,belly=0): c=T(px,py,GZ); r=U(r); ring(name,[(0,0),(r*.86,0),(r*.93,.004),(r*.965,.018),(r*(.985+belly),h*.45),(r*.99,h-.006),(r*1.005,h)],m,c); ring(name+"rim",[(r*1.0,h-.004),(r*1.022,h-.002),(r*1.026,h+.003),(r*1.010,h+.007),(r*.985,h+.005),(r*.975,h-.004)],rim or m,c); ring(name+"in",[(r*.980,h+.002),(r*.965,h-.010),(r*.955,h*.5),(r*.93,.026),(r*.86,.009),(0,.008)],inner,c); return c,r
TIN=metal("tin","#d8d0c0",.30,.30,brushed=(3,3,160)); INNER=enamel("potcream","#eadfc6",.16)
# ---- stock pot. The ladder of marks goes down the far wall inside; the broth stands at 63
PHI=.250; c,r=pot("pot",*PL.POT,PHI,TH.GREEN,INNER,STEEL,.012); lev=.030+(PHI-.040)*.63
def ear(c,r,a,z_,m,wide=.058,out=.046,th=.0098):
    d=V((math.cos(a),math.sin(a),0)); s=V((-d.y,d.x,0)); z=V((0,0,z_)); obj("potear",tube([tuple(q) for q in curve([c+d*r*.97+s*wide+z,c+d*(r+out*.55)+s*wide*.95+z+V((0,0,.006)),c+d*(r+out)+s*wide*.42+z+V((0,0,.010)),c+d*(r+out)-s*wide*.42+z+V((0,0,.010)),c+d*(r+out*.55)-s*wide*.95+z+V((0,0,.006)),c+d*r*.97-s*wide+z],9)],th,16),m)
    for j in(-1,1): disc("potfoot",[(0,.012),(.010,.011),(.0165,.004),(.017,-.004)],m,c+d*r*.985+s*wide*j+z,3,28).rotation_euler=d.to_track_quat("Z","Y").to_euler()
ear(c,r,rad(178),PHI-.052,BRASS); ear(c,r,rad(2),PHI-.052,BRASS)
for i in range(1,11):  # ten marks in the enamel
    zz=.030+(PHI-.040)*i/10; wd=rad(9 if i%5==0 else 5); obj("potmark",tube([c+V((r*.957*math.cos(rad(90)+t_),r*.957*math.sin(rad(90)+t_),zz)) for t_ in np.linspace(-wd,wd,9)],.0013,6),TH.INKDARK)
top=c+V((0,0,lev)); LEAFM=N("leaf"); LEAFM=LEAFM.done(LEAFM.mix(LEAFM.rnd(),lin("#3f6a20"),lin("#6d9432")),.42,0,None,**{"Coat Weight":.4,"Coat Roughness":.15})
def surface(name,c,r,lv,m,rise=.0035,k=5):  # food in a pot: a wavy skin that climbs a little at the wall
    f=np.linspace(.001,1,70); obj(name,loft([[V((q*r*.966*math.cos(t),q*r*.966*math.sin(t),lv+.0022*noise.noise(V((q*k*math.cos(t),q*k*math.sin(t),2.2)))+rise*q**14)) for t in np.linspace(0,math.tau,120,endpoint=False)] for q in f],True,False),m,at=c)
surface("broth",c,r,lev,broth("broth","soup",r*2.55,14,(.03,-.06),1.08,1.04,.494,r))
CAR=N("carrot"); q_=CAR.sep(); rr_=CAR.math("SQRT",CAR.math("ADD",CAR.math("POWER",q_[0],2),CAR.math("POWER",q_[1],2))); CARM=CAR.done(CAR.mix(CAR.ramp(CAR.math("DIVIDE",rr_,.030),(.30,1),(.46,0)),CAR.mix(CAR.ramp(CAR.noise(90,4),(.4,.5),(.62,0)),lin("#ee7a1c"),lin("#c9540e")),lin("#f59a3c")),.28,0,CAR.bump(CAR.noise(120,3),.25,.002),**{"Subsurface Weight":.3,"Subsurface Radius":(.02,.008,.003),"Coat Weight":.7,"Coat Roughness":.06})
def leaf(p_,a,l,w_,m,arch=.12):
    d=V((math.cos(a),math.sin(a),0)); s=V((-d.y,d.x,0)); q=np.linspace(0,1,14); f=lambda t,k,i:p_[i]+d[i]*(t-.5)*l+s[i]*k*w_*math.sin(math.pi*t**.8)**.9; K=np.linspace(-1,1,9); X=np.array([[f(t,k,0) for k in K] for t in q]); Y=np.array([[f(t,k,1) for k in K] for t in q]); Z=np.array([[p_.z+arch*l*math.sin(math.pi*t)+abs(k)*w_*.22+.0010*math.sin(t*26+abs(k)*4) for k in K] for t in q]); return grid("leaf",X,Y,Z,m,.0007)
for a,q,rr in((.75,.60,.030),(2.6,.34,.031),(4.3,.66,.027),(5.5,.30,.028)): obj("carrotslice",lathe([(0,.0045),(rr*.60,.0050),(rr*.92,.0040),(rr,.0),(rr*.96,-.008),(0,-.009)],4,44),CARM,at=top+V((math.cos(a)*q*r,math.sin(a)*q*r,.0035)),turn=(Rn.uniform(-.10,.10),Rn.uniform(-.10,.10),a))   # a few pieces stand out of the broth
leaf(top+V((.05,-.035,.006)),rad(38),.105,.021,LEAFM,.05)
for i in range(46): a=Rn.uniform(0,math.tau); q=Rn.random()**.5*.88; leaf(top+V((math.cos(a)*q*r,math.sin(a)*q*r,.004)),Rn.uniform(0,6),Rn.uniform(.008,.016),Rn.uniform(.0028,.0050),LEAFM,.06)
def stock(k):  # how full the pot is, 0..1: the food goes up and down, and is a little narrower at the bottom
    for o in col.objects:
        if o.name.startswith(("broth","carrotslice","leaf")) and not o.name.startswith("leafline"):
            if "home" not in o: o["home"]=list(o.location)
            h=V(o["home"]); q=.925+.075*min(1,k/.35); o.location=(c0_.x+(h.x-c0_.x)*q,c0_.y+(h.y-c0_.y)*q,h.z+(PHI-.040)*(k-.63)); o.scale=(q,q,1)
c0_=c
nameplate("context",c+V((0,-r*1.0-.026,PHI*.54)),276,56,50,0,0)
for k in(-1,1): q=c+V((k*.075,0,0)); y_=-math.sqrt((r*.995)**2-.075**2); obj("platehook",tube([q+V((0,y_+.004,PHI*.56+.040)),q+V((0,y_-.016,PHI*.56+.038))],.0048,10),BRASS)
# ---- copper pans with a long handle of brass
def handle(c,r,a,h,l,m,name="panhandle"):
    d=V((math.cos(a),math.sin(a),0)); s=V((-d.y,d.x,0)); z=V((0,0,1)); rg=[]
    for t in np.linspace(0,1,30): ce=c+d*(r*.99+l*t)+z*(h-.014+.050*t**.9); w_=.0095+.0085*float(smoothstep(.55,.92,np.array(t))); w_*=math.sqrt(max(.02,1-max(0,(t-.90)/.10)**2)); th=.0052; rg.append([ce+s*w_*math.cos(an)+z*th*math.sin(an) for an in np.linspace(0,math.tau,18,endpoint=False)])
    obj(name,loft(rg),m); e=c+d*(r*.99+l*.88)+z*(h-.014+.050*.89+.0045); o=obj("handlehole",lathe([(0,.0012),(.0055,.0010),(.0068,.0)],2,22),TH.INKDARK,at=e)
    obj("handleplate",tube([c+d*r*.985+s*.022+z*(h-.018),c+d*r*1.012+z*(h-.018),c+d*r*.985-s*.022+z*(h-.018)],.0065,12),m)
    return e
FOOD=[broth("onions","onions",.34,20,(0,0),1.0,1.05,.495,U(PL.SAUCE[0][2])),broth("tomato","tomato",.40,-15,(.02,.03),1.05,1.05,.5,U(PL.SAUCE[1][2]))]
spot("potrim",c+V((0,0,PHI)),r*.972); spot("stock0",c+V((0,0,.030)),r*.90); spot("stock1",c+V((0,0,.030+PHI-.040)),r*.955)
for i,(s,an) in enumerate(zip(PL.SAUCE,(rad(150),rad(28)))):
    H=.118; c2,r2=pot("sauce%d"%i,*s,H,COPPER,TIN,COPPER,.0); e=handle(c2,r2,an,H,.120,BRASS); surface("food",c2,r2,.082,FOOD[i],.002,7); spot("food%d"%i,c2+V((0,0,.082)),r2*.95)
    hangtag("tagpan%d"%i,T(s[0]+(-22 if i==0 else 22),s[1]+s[2]*FORE+48,HZ+.062),182,50,-5 if i==0 else 5,18,c2+V(((-1 if i==0 else 1)*r2*.80,-r2*.62,H+.004)),-1 if i==0 else 1)
H=.105; c3,r3=pot("pan",*PL.PAN,H,COPPER,TIN,COPPER,.0); surface("soup",c3,r3,.074,broth("creamsoup","cream",.42,30,(.05,.02),.94,1.15,.497,U(PL.PAN[2])),.002,4); ear(c3,r3,rad(180),H-.026,BRASS,.030,.028,.0062)
spot("soup",c3+V((0,0,.074)),r3*.95)
# ---- the tap of the gas: Stop. Its lamp is dark here, the browser lights it while something runs
x,y,r=PL.TAP; k=T(x,y,.038); r=U(r); disc("taprose",[(0,.004),(r*.92,.004),(r*1.0,.002),(r*1.02,0)],BRASS,k,4,64); disc("tapneck",[(0,.024),(r*.42,.024),(r*.50,.004),(r*.60,.002)],BRASS,k,4,48)
wing=[V((r*1.12*math.cos(q)*(1 if abs(math.cos(q))>.0 else 0),r*(.30+.10*math.cos(2*q))*math.sin(q),0)) for q in np.linspace(0,math.tau,56,endpoint=False)]; o=obj("tapwing",loft([[q_*g_+V((0,0,z_)) for q_ in wing] for g_,z_ in((.86,.022),(1.,.027),(1.,.038),(.86,.043))]),TH.RED,.0015,3,at=k,turn=(0,0,rad(90)))
nameplate("stop",T(x+168,y,.041),146,50,0); q=T(x+330,y,.038); disc("pilotring",[(0,.003),(.0150,.003),(.0170,.005),(.0190,.003),(.0195,0)],BRASS,q,4,48); disc("pilot",[(0,.0125),(.007,.0110),(.0125,.006),(.0140,.003)],enamel("jewel","#5a1208",.06),q,5,48); label("pilot",Matrix.Translation(q+V((0,0,.006))),.03,.03)
group()
