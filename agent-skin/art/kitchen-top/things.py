# Everything on the wood except the hob: usage, tasks, board, jar, cloth, hat, order pad, bell, dish, the plate with the knob; and the arms that belong to them.
from kit import *
import os
BRASS=metal("brass","#dda347",.22,.30); COPPER=metal("copper","#dc7f4c",.24,.34); STEEL=metal("steel","#d6d2ca",.24,.2,brushed=(1.5,160,160)); IRON=metal("iron","#34302c",.55,.4); CREAM=enamel("cream","#f4e8cd",.15); GREEN=enamel("green","#0f5a33",.10,speck=.12); RED=enamel("red","#a01a1c",.10,speck=.22); BLACK=enamel("black","#15120f",.22); WALNUT=wood("walnut","#3a1b0c","#8a4a20",wear=.4); STONE=enamel("stone","#efe6d3",.30,speck=.55); TAG=parchment("tagcard","#fffaf0",.3,.6,1.10,.42); INKRED=plain("inkred","#a2301f",.7); INKDARK=plain("inkdark","#2e1a12",.7); STRING=plain("string","#d8c096",.95); IVORY=enamel("ivory","#fbf0d4",.22)
ball=lathe([(0,1),(.5,.87),(.87,.5),(1,0),(.87,-.5),(.5,-.87),(0,-1)],3,20)
def disc(name,prof,m,p,k=6,n=96,**kw): return obj(name,lathe(prof,k,n),m,at=p,**kw)
def again(name,me,at,scale,turn=None): o=bpy.data.objects.new(name,me); col.objects.link(o); o.location=at; o.scale=scale if isinstance(scale,tuple) else (scale,)*3; o.rotation_euler=turn or (0,0,0); return o   # one mesh many times
def rounded(w,h,z0,z1,r,k=8):  # a slab with round corners
    pts=[]
    for cx,cy,a0 in((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)): pts+=[(cx+r*math.cos(rad(a0+90*i/k)),cy+r*math.sin(rad(a0+90*i/k))) for i in range(k+1)]
    return loft([[V((u,v,z)) for u,v in pts] for z in(z0,z1)])
def high(shown,tilt): return shown/PPV*FORE/math.cos(rad(tilt-PL.LEAN))      # how high a leaning plate is that is seen `shown` points high
# the signs: small plates of enamel with round ends. The words come from the browser (letters.js)
def nameplate(name,p,w,shown,tilt=45,turn_=0,rot=0):  # p: its middle in space, w and shown: its size in the picture, in the end
    w_,h_=U(big(w)),high(big(shown),tilt); M=Matrix.Translation(p)@Matrix.Rotation(rad(turn_),4,"Z")@Matrix.Rotation(rad(tilt),4,"X")@Matrix.Rotation(rad(rot),4,"Z")
    add=lambda nm,me,m,b=0,at=(0,0,0):setattr(obj(name+nm,me,m,b,4),"matrix_world",M@Matrix.Translation(at)); add("face",rounded(w_,h_,-.0045,.0034,h_*.40,14),IVORY,.0022)
    for sg in(() if name in("allow","deny") else (-1,1)): o=obj(name+"nail",lathe([(0,.0026),(.0022,.0022),(.0036,.0008),(.0038,0)],3,20),BRASS); o.matrix_world=M@Matrix.Translation((sg*(w_/2-h_*.30),0,.0032))
    label(name,M@Matrix.Translation((0,0,.0034)),w_,h_); return M
def hangtag(name,p,w,shown,turn_,tilt,knot,end=-1):  # a paper card with an eyelet at one end (-1 left, 1 right) and a string from it to `knot`
    w_,h_=U(big(w)),high(big(shown),tilt); M=Matrix.Translation(p)@Matrix.Rotation(rad(turn_),4,"Z")@Matrix.Rotation(rad(tilt),4,"X"); nx,ny=70,20; q,v=np.meshgrid(np.linspace(-.5,.5,nx),np.linspace(-.5,.5,ny)); X=q*w_; c=np.maximum(end*X-(w_/2-h_*.30),0); Y=np.clip(v*h_,-(h_/2-c),h_/2-c); Z=.0050*(np.abs(q)*2)**3+.0010*np.sin(q*8+v*3); o=grid(name,X,Y,Z,TAG,.0014); o.matrix_world=M
    ex=end*(w_/2-h_*.24); o=obj(name+"eye",lathe([(.0036,.0020),(.0062,.0030),(.0078,.0012),(.0062,.0002),(.0036,.0004),(.0036,.0020)],3,24),BRASS); o.matrix_world=M@Matrix.Translation((ex,0,.0022)); o=obj(name+"hole",lathe([(0,.0022),(.0042,.0021)],1,20),plain("dark","#1c0e07",1)); o.matrix_world=M@Matrix.Translation((ex,0,.0012))
    e=M@V((ex,0,.006)); k=V(knot); mid=e.lerp(k,.5)-V((0,0,.012)); s_=V((k-e).to_2d().to_3d()).normalized(); n_=V((-s_.y,s_.x,0))
    for sgn in(-1,1): obj("string",tube([tuple(q_) for q_ in curve([e-V((0,0,.006))+n_*sgn*.0014,e+s_*.006+n_*sgn*.003+V((0,0,.003)),mid+n_*sgn*.0065,k+n_*sgn*.003,k+V((0,0,.004))],8)],.00125,7),STRING)
    label(name,M@Matrix.Translation((-ex*.16,0,.0024)),w_*.84,h_); return M
# ---- 5 hours: a kitchen timer; 7 days: a round tin with seven spices
group("timer"); x,y,r=PL.TIMER; p=T(x,y); r=U(r); disc("timer",[(0,0),(r*.96,0),(r,.006),(r,.030),(r*.97,.040),(r*.90,.043),(r*.88,.040),(r*.88,.038),(0,.038)],BRASS,p); disc("timerface",[(0,.0405),(r*.86,.0405),(r*.875,.039)],CREAM,p,2)
for i in range(60): a=i*math.tau/60; l=.012 if i%5==0 else .006; o=obj("timertick",box(l,.0016 if i%5==0 else .0009,.0006),INKDARK,at=p+V((math.cos(a)*(r*.80-l/2),math.sin(a)*(r*.80-l/2),.0410)),turn=(0,0,a))
a=rad(90-360*.40); o=obj("timerhand",loft([[V((-.010,-.0035,h)),V((r*.70,-.0011,h)),V((r*.70,.0011,h)),V((-.010,.0035,h))] for h in(.0455,.0475)]),INKRED,at=p,turn=(0,0,a)); disc("timerhub",[(0,.050),(.006,.0495),(.009,.046),(.009,.041)],BRASS,p,3,32)
spot("timer",T(*PL.TIMER[:2])+V((0,0,.042)),U(PL.TIMER[2])*.86); nameplate("h5",T(PL.TIMER[0],PL.TIMER[1]+PL.TIMER[2]*FORE+36)+V((0,0,.018)),222,46,32)
group("dabba"); x,y,r=PL.DABBA; p=T(x,y); r=U(r); disc("dabba",[(0,.004),(r*.93,.004),(r*.965,.010),(r*.97,.036),(r*.985,.039),(r,.036),(r,.004),(r*.97,0),(0,0)],STEEL,p,5)
SP=["#c8881c","#8f2a14","#5d3a20","#b9a06a","#c65a1c","#6d6a34","#2f2420"]; left=[1]*7; rc=r*.295
for i in range(7):
    a=rad(90+60*i); q=p+(V((math.cos(a),math.sin(a),0))*r*.625 if i else V((0,0,0))); disc("cup",[(0,.007),(rc*.86,.007),(rc*.93,.011),(rc*.955,.033),(rc,.034),(rc,.030),(rc*.97,.006),(0,.005)],STEEL,q,5,64); spot("cup%d"%i,q+V((0,0,.026)),rc*.97)
    if left[i]>0:
        nn=30; pts=[]; me=bpy.data.meshes.new("spice"); R_=[];
        for j in range(12):
            f=j/11; R_.append([V((f*rc*.945*math.cos(t),f*rc*.945*math.sin(t),.012+.015*left[i]+.006*(1-f)**1.4+.0018*noise.noise(V((f*3*math.cos(t)+i*5,f*3*math.sin(t),1))))) for t in np.linspace(0,math.tau,nn,endpoint=False)])
        n=N("spice%d"%i); c0=lin(SP[i]); g=n.noise(420,3,.7); m=n.done(n.mix(n.ramp(g,(.3,.5),(.65,0)),c0,tuple(x*.45 for x in c0)),.95,0,n.bump(g,.8,.0015,n.bump(n.noise(90,3),.5,.003))); obj("spice",loft(R_[::-1],True,False),m,at=q)
nameplate("d7",T(PL.DABBA[0],PL.DABBA[1]+PL.DABBA[2]*FORE+30)+V((0,0,.018)),222,46,32)
# ---- the tasks: five small stone bowls. Done = empty and wiped, in work = being emptied, waiting = full
group("bowls")
def bowl(px,py,r): p=T(px,py); r=U(r); disc("bowl",[(0,.0075),(r*.35,.008),(r*.70,.018),(r*.90,.036),(r*.97,.046),(r,.0465),(r*1.01,.044),(r*.96,.030),(r*.72,.008),(r*.55,0),(0,0)],STONE,p,6,72); return p,r
B=[bowl(*b) for b in PL.BOWLS]
def pile(name,p,r,n,mk,h=.022,seed=3):  # things lying in a bowl
    Rn=random.Random(seed)
    for i in range(n): a=Rn.uniform(0,math.tau); q=Rn.random()**.5*r*.74; mk(p+V((q*math.cos(a),q*math.sin(a),h+.012*(1-(q/r)**2)+Rn.uniform(0,.004)-.004+.012*(q/r)**2)),Rn)
PEP=[plain("pep%d"%i,c,.75) for i,c in enumerate(("#221510","#3a2318","#7a5a3a","#1b1210"))];
def pepper(q,Rn): o=obj("pepper",ball.copy(),Rn.choice(PEP),at=q); o.scale=(Rn.uniform(.0042,.0055),)*3
def pea(q,Rn): o=obj("pea",ball.copy(),PEA,at=q); o.scale=(Rn.uniform(.0060,.0070),)*3
PEA=N("pea"); PEA=PEA.done(PEA.mix(PEA.rnd(),lin("#55752a"),lin("#7c9a42")),.45,0,None,**{"Subsurface Weight":.2,"Subsurface Radius":(.01,.01,.004)}); disc("bed",[(0,.030),(B[2][1]*.6,.029),(B[2][1]*.86,.026)],plain("bed","#1a100b",.9),B[2][0],3,40); disc("bed",[(0,.024),(B[3][1]*.6,.023),(B[3][1]*.82,.022)],plain("bed2","#4e6828",.8),B[3][0],3,40)
CHILI=N("chili"); CHILI=CHILI.done(CHILI.mix(CHILI.rnd(),lin("#a8200f"),lin("#d9481a")),.30,0,None,**{"Coat Weight":.3,"Subsurface Weight":.15,"Subsurface Radius":(.01,.004,.002)}); LENT=N("lentil"); LENT=LENT.done(LENT.mix(LENT.rnd(),lin("#c9862a"),lin("#e2ad50")),.55,0,None)
cubem=box(1,1,1)
chm=lathe([(.0095,.0030),(.0100,0),(.0095,-.0030),(.0062,-.0030),(.0058,0),(.0062,.0030),(.0095,.0030)],1,18); chm.materials.append(CHILI); [setattr(p_,"use_smooth",True) for p_ in chm.polygons]
def dice(q,Rn): k=Rn.uniform(.8,1.1); again("dice",chm,q,(k,k*Rn.uniform(.85,1),k),(Rn.uniform(-.7,.7),Rn.uniform(-.7,.7),Rn.uniform(0,3)))
def lentil(q,Rn): o=obj("lentil",ball.copy(),LENT,at=q,turn=(Rn.uniform(-.7,.7),Rn.uniform(-.7,.7),0)); o.scale=(.0052,.0052,.0026)
disc("bed",[(0,.028),(B[0][1]*.6,.027),(B[0][1]*.84,.025)],plain("bed3","#6a1a0c",.9),B[0][0],3,40); disc("bed",[(0,.029),(B[1][1]*.6,.028),(B[1][1]*.86,.026)],plain("bed4","#a86f24",.9),B[1][0],3,40)
pile("d",B[0][0],B[0][1],95,dice,.027,8); pile("l",B[1][0],B[1][1],230,lentil,.027,9)
pile("p",B[2][0],B[2][1],120,pepper,.028); pile("q",B[3][0],B[3][1],78,pea,.026,5)
oi=N("oil"); os_=oi.sep(); OIL=oi.done(oi.mix(oi.ramp(oi.math("DIVIDE",oi.math("SQRT",oi.math("ADD",oi.math("POWER",os_[0],2),oi.math("POWER",os_[1],2))),B[4][1]),(.45,0),(.90,1)),lin("#a8860c"),lin("#5a4304")),.40,0,None,**{"Specular IOR Level":.02}); disc("oil",[(0,.034),(B[4][1]*.90,.0342),(B[4][1]*.88,.030),(B[4][1]*.60,.0125),(0,.0085)],OIL,B[4][0],3,64)
# ---- the board with chives, half of them cut
group("board"); x,y,w,h,t=PL.BOARD; BP=T(x,y); BT=rad(t); MAPLE=oak("maple","X","#301408","#6e3515","#985322",.50,1,1.7); BZ=.026
BZ=.038; obj("board",rounded(U(w),D(h),0,BZ,.030),MAPLE,.0055,5,at=BP+V((0,0,.001)),turn=(0,0,BT)); disc("boardhole",[(0,.0006),(.015,.0006),(.017,.0)],plain("hole","#1c0e07",1),BP+V((U(w)*.40,-D(h)*.42,BZ+.0012)),2,32)
CH=N("chive"); CHIVE=CH.done(CH.mix(CH.rnd(),lin("#2f5c1c"),lin("#4d8028")),.42,0,None,**{"Subsurface Weight":.15,"Subsurface Radius":(.006,.008,.003)}); CHIN=plain("chivein","#b9cf86",.6); Rn=random.Random(4);
BK=PL.BOARD[3]/500
def onboard(dx,dy): return T(PL.BOARD[0]+dx,PL.BOARD[1]+dy*BK)+V((0,0,BZ+.0012))
for i in range(44):  # the bunch, its cut ends at the edge of the knife
    c=onboard(20+Rn.uniform(-46,46),-126+Rn.uniform(-14,14)); d=V((math.cos(rad(128)+Rn.gauss(0,.07)),math.sin(rad(128)+Rn.gauss(0,.07)),0)); l=Rn.uniform(.170,.240)*(.35+.65*BK); s=V((-d.y,d.x,0)); z=Rn.choice((.004,.004,.010,.016)); bend=Rn.uniform(-.020,.020); obj("chive",tube([c+d*(u-.35)*l+s*bend*(u-.35)**2*4+V((0,0,z+.004*math.sin(u*3))) for u in np.linspace(0,1,9)],lambda u:.0046-.0018*u,8),CHIVE)
import kit as KIT; _m=onboard(20,-126); _d=V((math.cos(rad(128)),math.sin(rad(128)),0)); _l=.205*(.35+.65*BK); LABELS["bunch"]=[round(q,1) for e in(-.36,.72) for q in seen(KIT._g[1]@(_m+_d*(e*_l)+V((0,0,.008))))]; LABELS["pile"]=[round(q,1) for q in seen(KIT._g[1]@(onboard(62,118)+V((0,0,.008))))]   # from the cut end to the tips; the middle of what is cut
ringm=lathe([(.0050,.0034),(.0053,-.0034),(.0034,-.0036),(.0031,.0036),(.0050,.0034)],1,12); ra,rb=ringm.copy(),ringm.copy(); ra.materials.append(CHIVE); rb.materials.append(CHIN); [setattr(p_,"use_smooth",True) for m_ in(ra,rb) for p_ in m_.polygons]
for i in range(210):
    a=Rn.gauss(0,1); b_=Rn.gauss(0,1); c=onboard(62+a*40,118+b_*30-a*8); hgt=.007*(2.3-min(2.3,math.hypot(a,b_))); o=again("ring",ra if Rn.random()<.72 else rb,c+V((0,0,.004+max(0,hgt)*Rn.random())),(1,Rn.uniform(.85,1.1),Rn.uniform(.7,1.4)),(Rn.uniform(-.9,.9),Rn.uniform(-.9,.9),Rn.uniform(0,3)))
# ---- the cloth of the mode, folded in four, and the hat of the model
group("cloth"); x,y,w,h,t=PL.CLOTH; p=T(x,y); w_,h_=U(w),D(h)
def band(n,v,at_): a=n.math("ABSOLUTE",n.math("ADD",v,-at_)); return n.math("MAXIMUM",n.ramp(n.math("ABSOLUTE",n.math("ADD",a,-.0125)),(.0032,1),(.0040,0)),n.ramp(a,(.0030,1),(.0038,0)))
def stripes(n,s): return n.math("MAXIMUM",band(n,s[0],w_*.5-.050),band(n,s[1],-h_*.5+.044))
LIN_=cloth("linen","#f6ead3",stripes)
for i,(dx,dy,dw,z0,z1) in enumerate(((.005,-.005,.006,0,.015),(-.004,.002,.0,.0140,.029),(.0,.0,-.006,.0275,.046))):  # each layer is a soft, closed bag: a box pressed round at its folded sides
    nu,nv=150,86; u=np.linspace(-1,1,nu); v=np.linspace(-1,1,nv); U_,V_=np.meshgrid(u,v); W2,H2=(w_+dw)/2,(h_+dw)/2; wob=.0035*field(V_*2,V_*0,1.,i)+.0; X=U_*W2+dx+np.sign(U_)*np.abs(U_)**6*.004*field(U_*0+np.sign(U_)*3,V_*1.6,1.,i+3); Y=V_*H2+dy+np.sign(V_)*np.abs(V_)**6*.004*field(U_*2.2,np.sign(V_)*3,1.,i+7)
    ed=np.minimum((1-np.abs(U_))*W2,(1-np.abs(V_))*H2); th=z1-z0; rd=.016; prof=np.sqrt(np.clip(1-(1-np.clip(ed/rd,0,1))**2,0,1)); wr=.0075*field(X,Y,7,i)+.0040*field(X,Y,17,i+4)+.0062*np.sin((X*.8+Y)*42+3*field(X,Y,5,i+9))*field(X,Y,4,i+2); Zt=z0+th*.5+th*.5*prof+wr*smoothstep(0,.02,ed)*(1 if i==2 else .5); Zb=z0+th*.5-th*.5*prof*.98
    for Z in(Zt,Zb): o=grid("cloth",X,Y,Z,LIN_); o.location=p; o.rotation_euler=(0,0,rad(t))
label("cloth",Matrix.Translation(p+V((0,0,.044)))@Matrix.Rotation(rad(t),4,"Z")@Matrix.Translation((-w_*.095,h_*.10,0)),w_*.78,h_*.5)
def hat():
    c=T(*PL.HAT); M=Matrix.Translation(c)@Matrix.Rotation(rad(8),4,"Z")@Matrix.Scale(1.28,4); LINH=cloth("hatcloth","#fbf1de",None,.0019); n=220; rows=[]
    prof=[(-.128,.106,0),(-.126,.110,0),(-.060,.112,0),(.000,.113,0),(.004,.110,.25),(.012,.116,.8),(.030,.138,1),(.060,.156,1),(.095,.160,.9),(.125,.146,.75),(.148,.118,.6),(.160,.080,.5),(.165,.040,.4),(.166,.004,.2)]; Q=np.array(prof); s=np.linspace(0,len(prof)-1,130); P_=np.stack([np.interp(s,range(len(prof)),Q[:,i]) for i in range(3)],1); k=np.exp(-.5*(np.arange(-6,7)/2.6)**2); k/=k.sum(); P_=np.stack([np.convolve(np.pad(P_[:,i],6,mode="edge"),k,"valid") for i in range(3)],1); an=np.linspace(0,math.tau,n,endpoint=False)
    for j,(yy,rr,pl) in enumerate(P_):
        pleat=np.cos(an*13+.9*np.sin(an*2)+yy*5)+.35*np.cos(an*29+2); lump=np.array([noise.noise(V((math.cos(a_)*1.6,math.sin(a_)*1.6,yy*14))) for a_ in an]); r_=rr*(1+pl*(.060*pleat*np.exp(-((yy-.02)/.055)**2)+.022*pleat+.11*lump)); fl=.62-.10*pl; z=np.sin(an)*r_*fl; x_=np.cos(an)*r_*(1.0+.06*(1-fl)); sag=.018*pl*np.sin(yy*18); base=.112*fl
        zz=z+base+.010*pl; zz=np.where(zz<.004,.004+(zz-.004)*.12,zz); rows.append([V((x_[i]+sag*.4,yy,zz[i])) for i in range(n)])
    o=obj("hat",loft(rows),LINH); o.matrix_world=M; label("hat",M@Matrix.Translation((0,-.062,.139)),.206,.10)
    o=obj("hatrim",tube([V((math.cos(a_)*.1085,-.127,max(.004,math.sin(a_)*.1085*.62+.0694))) for a_ in np.linspace(0,math.tau,97)],.0035,10,False),LINH); o.matrix_world=M
    o=obj("hathem",tube([V((math.cos(a_)*.1138,-.001,max(.004,math.sin(a_)*.1138*.62+.0694))) for a_ in np.linspace(0,math.tau,97)],.0026,8,False),LINH); o.matrix_world=M
group("hat"); hat(); group()
# ---- order pad with a pencil
x0,y0,x1,y1=PL.PAD; w,h=U(x1-x0),D(y1-y0); p=T((x0+x1)/2,(y0+y1)/2); obj("padback",rounded(w+.014,h+.012,0,.006,.010),plain("padback","#7a4a26",.85),.0015,2,at=p)
for i in range(9): obj("padsheet",rounded(w-random.uniform(0,.002),h-random.uniform(0,.002),0,.0036,.004,4),TAG,.0004,1,at=p+V((random.uniform(-.0012,.0012),random.uniform(-.0012,.0012),.006+i*.0038)),turn=(0,0,rad(random.uniform(-.12,.12))))
PADM=parchment("padpaper","#fffbf0",.3,.9,1.16,.45); PZ_=.006+9*.0038
X,Y=np.meshgrid(np.linspace(-w/2,w/2,240),np.linspace(-h/2,h/2,60)); Z=PZ_+.0010+.012*smoothstep(.86,1.0,X/w+.5)*smoothstep(.35,-.05,Y/h+.5)**2+.0006*np.sin(X*5); o=grid("padtop",X,Y,Z,PADM,.0006); o.location=p
for i in range(3):
    q=p+V((-w/2+.020,(i-1)*h*.32,0)); obj("padhole",lathe([(0,.0),(.0075,.0),(.008,-.0004)],2,24),plain("ph","#3a2417",.9),at=q+V((0,0,PZ_+.0016))); obj("padring",tube([q+V((-.0245+.0265*math.cos(a),0,PZ_-.004+.0250*math.sin(a))) for a in np.linspace(0,math.tau,41)],.0030,12,False),BRASS)
def pencil(a,b,z):
    a,b=T(*a)+V((0,0,z)),T(*b)+V((0,0,z)); d=(b-a); L=d.length; M=Matrix.Translation(a)@d.to_track_quat("X","Z").to_matrix().to_4x4(); r=.0112; hexa=lambda x_,k,n_=6:[V((x_,k*math.cos(rad(60*i+30)),k*math.sin(rad(60*i+30)))) for i in range(6)]
    for nm,me,m in(("pencil",loft([hexa(.040,r),hexa(L-.030,r)]),PENCIL),("pencilferrule",lathe([(r*1.03,0),(r*1.05,.004),(r*.99,.008),(r*1.05,.012),(r*1.03,.018),(0,.018),(0,0)],2,28),BRASS),("pencileraser",lathe([(r*.95,0),(r*.95,.010),(r*.80,.0145),(0,.0150)],3,28),plain("eraser","#b5705c",.9))):
        o=obj(nm,me,m,.0006 if nm=="pencil" else 0,2); o.matrix_world=M@(Matrix.Identity(4) if nm=="pencil" else Matrix.Translation((L-.030+(.018 if nm=="pencileraser" else 0),0,0))@Matrix.Rotation(rad(90),4,"Y"))
    o=obj("pencilwood",lathe([(.0002,0),(.0024,.010),(r*.98,.0405)],1,28),plain("pw","#d9ab74",.8)); o.matrix_world=M@Matrix.Rotation(rad(90),4,"Y"); o=obj("pencillead",lathe([(.0002,-.0002),(.0027,.0100)],1,16),plain("lead","#1d1a1a",.4)); o.matrix_world=M@Matrix.Rotation(rad(90),4,"Y")
PENCIL=livery_=None
n=N("pencilpaint"); PENCIL=n.done(n.mix(n.edges(.002),lin("#e09a1c"),lin("#f0bc4a")),.32,0,None,**{"Coat Weight":.5,"Coat Roughness":.12}); pencil((x1-900,y1-30),(x1-120,y1-42),PZ_+.0125)
# ---- two counter bells: allow is green, deny is red. A small sign with the word lies before each
def bell(name,at_,m,plate):
    x,y,r=at_; k=U(r); p=T(x,y)
    for nme,prof,mm,z in(("base",[(0,.30),(.82,.30),(.90,.28),(.93,.22),(.92,.17),(.98,.13),(1.0,.08),(.99,.0),(0,0)],WALNUT,0),("ring",[(.70,.0),(.86,.0),(.88,.025),(.86,.055),(.80,.06),(.70,.06)],BRASS,.29),("dome",[(0,.66),(.16,.652),(.40,.58),(.60,.43),(.71,.22),(.745,.06),(.77,.02),(.76,0),(.0,.0)],m,.35),("neck",[(0,.20),(.05,.20),(.055,.08),(.10,.03),(.13,0)],BRASS,1.0),("button",[(0,.17),(.08,.155),(.125,.09),(.115,.03),(.05,.0),(0,0)],BRASS,1.15)): disc(name+nme,[(a*k,b*k) for a,b in prof],mm,p+V((0,0,z*k)),6,128)
    nameplate(plate,T(x,y+r*FORE+40)+V((0,0,.014)),106,42,32); q=Matrix.Translation(p+V((0,0,.62*k))); label(plate+"dome",q,1.52*k,1.52*k)
group("bell"); bell("bell",PL.BELL,GREEN,"allow"); group("lid"); bell("lid",PL.LID,RED,"deny"); group()
def torn(name,px,py,w,shown,turn_,lift=.004,seed=0,up=1):  # a strip torn off the pad: rough at its upper edge
    w_,h_=U(w),D(shown); q,v=np.meshgrid(np.linspace(-.5,.5,150),np.linspace(-.5,.5,24)); X=q*w_; Y=v*h_+smoothstep(.2,.5,v)*(.0030*field(X,X*0,16,seed)+.0018*field(X,X*0,70,seed+2)); Z=lift+.0070*smoothstep(-.1,.5,v)**2+.0030*np.sin(q*4+seed)+.006*np.abs(2*q)**6; M=Matrix.Translation(T(px,py))@Matrix.Rotation(rad(turn_),4,"Z"); o=grid(name,X,Y,Z,TAG,.0008); o.matrix_world=M; return M,w_,h_
for i,(px,py,w,t_) in enumerate(PL.WAIT): M,w_,h_=torn("wait%d"%i,px,py+30,w,136,t_,.0060+.0015*i,i*3+1); label("wait%d"%i,M@Matrix.Translation((0,h_*.262,.009)),w_,h_*.44)
def cover():  # what goes on in the background: a small pot with its lid on
    x,y,r=PL.COVER; p=T(x,y); r=U(r); BL=enamel("blue","#2c4a55",.12,speck=.18); h=.078
    disc("coverpot",[(0,0),(r*.84,0),(r*.93,.006),(r*.985,h*.5),(r,h-.004),(r,h)],BL,p); disc("coverrim",[(r*.96,h),(r*1.03,h),(r*1.035,h+.005),(r*.99,h+.008)],STEEL,p,4); disc("coverlid",[(0,.034),(r*.30,.032),(r*.70,.022),(r*.92,.010),(r*.985,.004),(r*.985,0)],BL,p+V((0,0,h+.005))); disc("coverknob",[(0,.030),(.010,.029),(.0165,.021),(.0145,.013),(.007,.008),(.010,0)],BRASS,p+V((0,0,h+.038)),4,48)
    for s_ in(-1,1): obj("coverear",tube([tuple(q) for q in curve([p+V((s_*r*.97,.030,h-.016)),p+V((s_*(r+.020),.024,h-.012)),p+V((s_*(r+.026),0,h-.011)),p+V((s_*(r+.020),-.024,h-.012)),p+V((s_*r*.97,-.030,h-.016))],8)],.0058,12),BL)
    nameplate("back",T(x,y+PL.COVER[2]*FORE+36)+V((0,0,.018)),222,46,32)
group("cover"); cover()
def book():  # the book of sessions: leather, a paper label, a ribbon
    x,y,w,h_,t_=PL.BOOK; w_,d_=U(w),D(h_); M=Matrix.Translation(T(x,y))@Matrix.Rotation(rad(t_),4,"Z"); n=N("leather"); g=n.noise(90,5,.7); LEA=n.done(n.mix(n.ramp(g,(.35,.6),(.65,0)),lin("#5e1f10"),lin("#37100a")),.50,0,n.bump(g,.5,.0016),**{"Specular IOR Level":.2}); PG=plain("pages","#ecdcb8",.9)
    for nm,me,m,b,q in(("bookback",rounded(w_,d_,0,.0045,.010),LEA,.0012,0),("bookpages",rounded(w_-.012,d_-.014,.0045,.0350,.004),PG,.0,1),("bookfront",rounded(w_,d_,.0350,.0405,.010),LEA,.0018,0),("bookspine",rounded(.016,d_,.001,.0400,.006),LEA,.003,2)): o=obj(nm,me,m,b,3); o.matrix_world=M@Matrix.Translation((.003 if q==1 else -w_/2+.007 if q==2 else 0,0,0))
    for k_ in(.0060,.0120,.0180,.0240,.0300): o=obj("leafline",tube([(-w_/2+.012,-d_/2+.0066,k_),(w_/2-.006,-d_/2+.0066,k_)],.0007,6),plain("leafline","#b99a6a",.9)); o.matrix_world=M
    q,v=np.meshgrid(np.linspace(-.5,.5,30),np.linspace(-.5,.5,12)); lw,lh=w_*.88,d_*.36; o=grid("booklabel",q*lw,v*lh,q*0+.0418,TAG,.0008); L_=M@Matrix.Translation((.006,d_*.10,0)); o.matrix_world=L_; label("book",L_@Matrix.Translation((0,0,.0425)),lw,lh)
    o=obj("ribbon",loft([[V((w_*.24+.006*math.sin(a_*2)+k_,-d_/2+.02-a_*.050,.0375*math.exp(-max(0,a_-.35)*3.5)+.002)) for k_ in(-.0045,.0045)] for a_ in np.linspace(0,1.1,16)],False,False),plain("ribbon","#c8942e",.6)); o.matrix_world=M
group("book"); book()
# ---- enamel plate: knob and switch
group("plate"); x,y,w,h=PL.PLATE; p=T(x,y); w_,h_=U(w),D(h); PH_=.050; obj("plate",rounded(w_,h_,0,PH_,.022),CREAMP,.009,6,at=p) if (CREAMP:=enamel("plateenamel","#f3e4c2",.17,chips="#2a2420",speck=.0)) else 0
for sx in(-1,1):
    for sy in(-1,1): q=p+V((sx*(w_/2-.022),sy*(h_/2-.022),PH_)); disc("screw",[(0,.0022),(.0050,.0020),(.0072,.0004),(.0074,0)],BRASS,q,3,28); a=random.uniform(0,3); obj("slot",box(.0120,.0014,.0006),INKDARK,at=q+V((0,0,.0023)),turn=(0,0,a))
x,y,r=PL.KNOB; k=S(x,y,PH_); r=U(r); disc("dial",[(0,.0010),(r*1.0,.0010),(r*1.06,.0040),(r*1.12,.0040),(r*1.15,.0002)],BRASS,k,3); disc("dialface",[(0,.0024),(r*1.0,.0024),(r*1.03,.0012)],CREAM,k,2)
spot("knob",k+V((0,0,.030)),r*1.02)
for i in range(5): a=rad(210-60*i); [obj("dialtick",box(.014 if j==0 else .007,.0026 if j==0 else .0012,.0006),INKDARK if j or i<4 else INKRED,at=k+V((math.cos(b)*r*.88,math.sin(b)*r*.88,.0028)),turn=(0,0,b)) for j,b in enumerate([a]+([a-rad(12*q) for q in(1,2,3,4)] if i<4 else []))]
KNOBM=enamel("bakelite","#1a130f",.18); disc("knobskirt",[(0,.030),(r*.52,.030),(r*.58,.026),(r*.62,.010),(r*.62,.002),(0,.002)],KNOBM,k,5); a=rad(210-60*3)
Kb=Matrix.Translation(k)@Matrix.Rotation(a,4,"Z"); shape=lambda gr:[V((r*(.94*gr+.02),0,0)),V((r*.40*gr,r*.17*gr,0)),V((-r*.30*gr,r*.24*gr,0)),V((-r*.56*gr,r*.17*gr,0)),V((-r*.60*gr,0,0)),V((-r*.56*gr,-r*.17*gr,0)),V((-r*.30*gr,-r*.24*gr,0)),V((r*.40*gr,-r*.17*gr,0))]; o=obj("knobbar",loft([[q_+V((0,0,hh)) for q_ in shape(gr)] for gr,hh in((1.,.024),(1.,.050),(.90,.062))]),KNOBM,.004,4); o.matrix_world=Kb
o=obj("knobline",box(r*.62,.0056,.0012),BRASS); o.matrix_world=Kb@Matrix.Translation((r*.42,0,.0632))
x,y=PL.SWITCH; k=S(x,y,PH_); disc("switchplate",[(0,.003),(.034,.003),(.040,.0015),(.041,0)],BRASS,k,3,64); disc("switchnut",[(0,.012),(.015,.012),(.0185,.009),(.019,.002)],BRASS,k,3,6); obj("switchlever",tube([k+V((0,0,.006)),k+V((0,.004,.040)),k+V((0,.008,.078))],lambda t:.0070+.0045*t,16),STEEL); o=obj("switchknob",ball.copy(),STEEL,at=k+V((0,.0084,.0805))); o.scale=(.0128,)*3
px_,py_,pw_,ph_=PL.PLATE; nameplate("effort",S(PL.KNOB[0]+13,PL.KNOB[1]+PL.KNOB[2]*FORE+56,PH_+.004),236,50,0); nameplate("fast",S(PL.SWITCH[0]+13,PL.KNOB[1]+PL.KNOB[2]*FORE+56,PH_+.004),132,50,0)
# ---- the lamp in the corner; it is only there to be seen, the light of the room is in light.py
def lamp_():
    x,y=PL.LAMP; c=S(x,y,.66); M=Matrix.Translation(c)@Matrix.Rotation(rad(-14),4,"X")@Matrix.Rotation(rad(12),4,"Y")@Matrix.Scale(.84,4); LB=metal("lampbrass","#d99a35",.20,.22)
    for nme,prof,z in(("lampshade",[(.176,-.080),(.180,-.076),(.178,-.066),(.166,-.030),(.142,.020),(.104,.064),(.066,.092),(.050,.108),(.047,.150),(.036,.160),(0,.161)],0),("lampinner",[(.174,-.079),(.160,-.032),(.136,.014),(.098,.056),(0,.080)],0),("lampring",[(.050,.0),(.058,.004),(.058,.012),(.050,.016)],.100)):
        o=obj(nme,lathe(prof,6,128),LB if nme!="lampinner" else emit("lampwhite","#ffcf86",2.2)); o.matrix_world=M@Matrix.Translation((0,0,z)); o.visible_shadow=False; o.visible_diffuse=False
    o=obj("lamparm",tube([M@V((0,0,.15)),M@V((-.02,.03,.24)),M@V((-.16,.16,.33)),M@V((-.6,.5,.40))],.016,18),LB); o.visible_shadow=False
group("lamp"); lamp_()
# ---- jar of coarse salt with its lid off, thyme in a glass
CLEAR=clear()
def vessel(name,p,r,h,wall=.0055,neck=1): 
    out=[(r*.55,.0),(r*.90,.003),(r*.985,.016),(r,.040),(r,h*.74),(r*(.985 if neck<1 else 1),h*.82),(r*neck,h*.90),(r*neck,h*.985),(r*neck-.002,h)]; inn=[(q-wall if q>wall else 0,z_) for q,z_ in reversed(out[2:])]; inn=[(q,max(z_,.012)) for q,z_ in inn]; o=obj(name,lathe([(0,.004)]+out+inn+[(0,.012)],5,96),CLEAR,at=p); o.visible_shadow=False; return o
SAL=N("salt"); SALT=SAL.done(lin("#fffaf0"),.35,0,SAL.bump(SAL.noise(260,3,.7),.5,.003),**{"Subsurface Weight":.35,"Subsurface Radius":(.02,.018,.015),"Emission Color":lin("#fff2dc"),"Emission Strength":.10})
def jar():
    x,y,r=PL.JAR; p=T(x,y); r=U(r); h=.245; vessel("jar",p,r,h,.0060,.90); lv=.150
    for z_,q in((h*.885,.905),(h*.80,.995)): o=obj("jarwire",tube([p+V((r*q*math.cos(t),r*q*math.sin(t),z_)) for t in np.linspace(0,math.tau,73)],.0026,8,False),STEEL)
    g=lambda f,t:lv+.022*(1-f*f)+.008*noise.noise(V((f*3*math.cos(t),f*3*math.sin(t),4))); R_=[[V((f*r*.925*math.cos(t),f*r*.925*math.sin(t),g(f,t))) for t in np.linspace(0,math.tau,72,endpoint=False)] for f in np.linspace(.001,1,26)]; body=[[V((q.x,q.y,z_)) for q in R_[-1]] for z_ in(.10,.05,.018)]; obj("salt",loft(R_+body),SALT,at=p)
    cr=box(1,1,1); cr.materials.append(SALT)
    for i in range(620): f=RND.random()**.5*.97; t=RND.uniform(0,math.tau); s_=RND.uniform(.0050,.0110); again("crystal",cr,p+V((f*r*.90*math.cos(t),f*r*.90*math.sin(t),g(f,t)+.001)),(s_,s_*RND.uniform(.7,1),s_*RND.uniform(.6,1)),(RND.uniform(0,3),RND.uniform(0,3),RND.uniform(0,3)))
    for i in range(16): t=RND.uniform(0,math.tau); s_=RND.uniform(.004,.007); q=p+V((r*RND.uniform(1.15,1.7)*math.cos(t),r*RND.uniform(1.15,1.6)*math.sin(t)-.02,.0035)); again("crystal",cr,q,s_,(RND.uniform(0,3),0,RND.uniform(0,3)))
RND=random.Random(21); group("jar"); jar()
def thyme():
    x,y,r=PL.THYME; p=T(x,y); r=U(r); h=.100; vessel("thymeglass",p,r,h,.0040,1.0); o=obj("water",lathe([(0,.062),(r*.86,.062),(r*.90,.064),(r*.90,.014),(0,.012)],2,64),CLEAR,at=p); TH_=N("thyme"); G1=TH_.done(TH_.mix(TH_.rnd(),lin("#3f5a22"),lin("#71853c")),.6,0,None,**{"Subsurface Weight":.1,"Subsurface Radius":(.006,.008,.003)}); G1b=plain("thyme2","#54702e",.6); STEM=plain("thymestem","#7a5a34",.8)
    lf=lathe([(0,1),(.55,.72),(.62,.0),(.40,-.7),(0,-1)],2,8); la,lb=lf.copy(),lf.copy(); la.materials.append(G1); lb.materials.append(G1b)
    for i in range(17):
        t=RND.uniform(0,math.tau); out=RND.uniform(.015,.058); l=RND.uniform(.13,.21); d=V((math.cos(t),math.sin(t),0)); wob=RND.uniform(-.03,.03); sd=V((-d.y,d.x,0)); P_=[p+d*(-.35*r)+V((0,0,.014)),p+d*r*.55+V((0,0,.090)),p+d*(r*.55+out*.6)+sd*wob+V((0,0,.09+l*.55)),p+d*(r*.55+out*1.25)+sd*wob*2.2+V((0,0,.09+l*.86))]; q=curve(P_,14); obj("thymestem",tube([tuple(v_) for v_ in q],lambda u:.0024-.0014*u,7),STEM)
        for j,v_ in enumerate(q):
            if v_.z<p.z+.085 or j%2: continue
            for k in range(4): a=RND.uniform(0,math.tau); e_=V((math.cos(a),math.sin(a),RND.uniform(.1,.8))).normalized(); s_=RND.uniform(.0046,.0076); o=again("thymeleaf",la if RND.random()<.6 else lb,v_+e_*s_*1.05,1.0); o.rotation_euler=e_.to_track_quat("Z","Y").to_euler(); o.scale=(s_*.62,s_*.40,s_)
group("thyme"); thyme(); group()
