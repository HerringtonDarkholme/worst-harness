# The departure board as a machine: a deep case with a hood, one long card on an axle for every line, single letter drums below. The small timetable is built from the same parts.
# Everything is placed in picture points at the depth where it is seen: P(px, py, z), z towards you in dm from the plane of the cards. So the words fit exactly, however deep the case is.
from kit import *
import trains as T, houses as H
F0=film(CX,CY,FAR); P=lambda x,y,z=0:V(((x-CX)*(FAR-z)/FPX,-(y-CY)*(FAR-z)/FPX,z))
def satin(name,color,rough=.42,wear="#8a8272",amount=.35,way=(1.2,26,26)):  # calm paint: one colour, a breath of brush marks along the board, only the edges are a little worn
    n=N(name); c0=lin(color); f=n.noise(5,4,.6,n.map(way)); g=n.noise(26,4,.6); c=n.mix(n.ramp(f,(.35,.10),(.65,0)),c0,tuple(x*.72 for x in c0)); c=n.mix(n.math("MULTIPLY",n.edges(.004,.05,.3),n.ramp(g,(.48,0),(.66,amount))),c,lin(wear)); return n.done(c,n.ramp(f,(.3,rough-.03),(.7,rough+.05)),0,n.bump(f,.06,.001),**{"Coat Weight":.15,"Coat Roughness":.3})
def oak(name,a,b,worn):  # plain oak, straight fine grain along the board, the front edge worn light by hands
    n=N(name); f=n.noise(3,5,.62,n.map((.55,30,30))); g=n.noise(4,3,.5,n.map((.35,7,7))); c=n.mix(n.ramp(f,(.36,0),(.64,1)),lin(a),lin(b)); c=n.mix(n.ramp(g,(.4,.22),(.6,0)),c,tuple(x*.62 for x in lin(a))); c=n.mix(n.math("MULTIPLY",n.edges(.010,.05,.3),n.ramp(f,(.35,.35),(.65,.85))),c,lin(worn)); return n.done(c,n.ramp(f,(.3,.50),(.7,.60)),0,n.bump(f,.12,.0012))
LIV=next((x[4:] for x in sys.argv if x.startswith("liv=")),"green")   # red: the express. green: the station's bottle green. coach: cream above, red below
GREEN=livery("bottle","#12362a",.36,"#5a5138"); RED,CREAM=T.VERM,T.IVORY; SLATE=T.GRAPH; GOLD=T.BRASS; IRONR=livery("postred","#8e2018",.42,"#5a2a20")
CASE={"red":RED,"green":GREEN,"coach":CREAM}[LIV]; SILL={"red":RED,"green":GREEN,"coach":RED}[LIV]; POST=IRONR; WALL=livery("wellwall",{"red":"#3f110d","green":"#0d241c","coach":"#3f110d"}[LIV],.42,"#6b5a48")
DARK=plain("drum","#0a0807",.9)
n=N("satinbrass"); _f=n.noise(7,4,.6); BRASSY=n.done(n.mix(n.ramp(_f,(.35,0),(.65,1)),lin("#c08a2c"),lin("#d19c3a")),n.ramp(_f,(.3,.30),(.7,.36)),.72,n.bump(n.noise(60,3,.5),.02,.0006))
FLOOR=satin("slotfloor","#0f2a21",.55); TILE=satin("lettercard","#23272d",.54,"#4d5157",.22,(20,3,20))
def screw(M,p,r=.030,m=None,a=None): M.cyl(m or BRASSC,p,p+V((0,0,.012)),r,20,r*.86); a=random.uniform(0,3) if a is None else a; M.box(DARK,p+V((0,0,.0125)),(r*1.6,r*.28,.004),Euler((0,0,a)))
def slab(M,m,x0,y0,x1,y1,z1,z0):  # the front face is seen at that rectangle, it goes straight back to z0
    a,b=P(x0,y0,z1),P(x1,y1,z1); M.box(m,((a.x+b.x)/2,(a.y+b.y)/2,(z0+z1)/2),(abs(b.x-a.x),abs(b.y-a.y),z1-z0)); return a,b
def rivets(M,a,b,step=.17,r=.0125,m=None):  # a row of small round heads, as on the tender
    n=max(1,round((b-a).length/step)); [H.ball(M,m or GOLD,a+(b-a)*(i+.5)/n,r,8) for i in range(n)]
def strip(M,m,a,b,w,t=.008):  # a thin raised line between two points of the front
    d=b-a; M.box(m,(a+b)/2+V((0,0,t/2-.002)),(max(abs(d.x),w),max(abs(d.y),w),t))
def case(name,R,O,depth,inset=.05,slot=None,slim=False):  # painted boards with gold lines and rivets around a deep well; the inner edge is cream
    x0,y0,x1,y1=R; a0,b0,a1,b1=O; z=depth; back=-.42; M=Mass(name,.012);  slab(M,CASE,x0,y0,x1,b0,z,back); [slab(M,SILL,*q,z,back) for q in(((x0,b1,x1,slot[1]),(x0,slot[3],x1,y1),(x0,slot[1]-.5,slot[0],slot[3]+.5),(slot[2],slot[1]-.5,x1,slot[3]+.5)) if slot else ((x0,b1,x1,y1),))]; slab(M,CASE,x0,b0+.5,a0,b1-.5,z,back); slab(M,CASE,a1,b0+.5,x1,b1-.5,z,back); M.done(F0)
    if slot: M=Mass("boardslot",.0); slab(M,FLOOR,slot[0]-9,slot[1]-9,slot[2]+9,slot[3]+9,z-.20,z-.24); M.done(F0)   # the back of the slot lies deep, in the shade (room.py gives it no sun)
    M=Mass(name+"trim",.003); A,B=P(x0,y0,z),P(x1,y1,z); p,q=P(a0,b0,z),P(a1,b1,z); i=inset
    for (u,v) in(((A.x+i,A.y-i),(B.x-i,A.y-i)),((A.x+i,B.y+i),(B.x-i,B.y+i)),((A.x+i,A.y-i),(A.x+i,B.y+i)),((B.x-i,A.y-i),(B.x-i,B.y+i)))*(not slim): strip(M,GOLD,V((*u,z)),V((*v,z)),.013)
    j=.030+.034; [strip(M,GOLD,V((*u,z)),V((*v,z)),.009) for u,v in(((p.x-j,p.y+j),(q.x+j,p.y+j)),((p.x-j,p.y+j),(p.x-j,q.y-j)),((q.x+j,p.y+j),(q.x+j,q.y-j)))] if LIV!="coach" and not slim else None
    e=i*.42; [rivets(M,V((*u,z)),V((*v,z))) for u,v in(((A.x+.2,A.y-e),(B.x-.2,A.y-e)),((A.x+e,A.y-.2),(A.x+e,B.y+.2)),((B.x-e,A.y-.2),(B.x-e,B.y+.2)))*(not slim)]
    M.done(F0); M=Mass(name+"liner",.005); f=z+.020; w=.32 if slim else 1; E=RED if LIV=="coach" else CREAM   # w: how wide the bead is. the bead around the well, then its painted walls
    bead=[(-.030,-.02),(-.030,.014),(-.018,.020),(.004,.020),(.018,.006),(.020,-.05),(.020,-.06)]; bead=[(u*w,v*w) for u,v in bead]
    for s_,x in((1,p.x),(-1,q.x)): M.mesh(E,loft([[V((x+s_*u,yy,z+v)) for u,v in bead] for yy in(q.y-.030*w,p.y+.030*w)])); M.box(CREAM if slim else WALL,(x+s_*.005,(p.y+q.y)/2,(back+z-.05*w)/2),(.028*w,p.y-q.y+.04,z-.05*w-back))
    M.mesh(E,loft([[V((xx,p.y-u,z+v)) for u,v in bead] for xx in(p.x-.030*w,q.x+.030*w)])); M.box(CREAM if slim else WALL,((p.x+q.x)/2,p.y+.005,(back+z-.05*w)/2),(q.x-p.x+.04,.028*w,z-.05*w-back))   # below lies the ledge
    e_=P(a1,b1,z); M.box(DARK,((p.x+q.x)/2,(p.y+e_.y)/2,back+.02),(q.x-p.x+.2,p.y-e_.y+.2,.02)); M.done(F0); return p,q,f
def corners(name,R,z,s=.34,w=.095,t=.020):  # brass straps, screwed on like the ones of the engine
    M=Mass(name,.005); x0,y0,x1,y1=R
    for sx,x in((-1,x0),(1,x1)):
        for sy,y in((1,y0),(-1,y1)):
            c=P(x,y,z)+V((sx*.004,sy*.004,0)); L=[(0,0),(s-w*.4,0),(s,w*.35),(s,w*.65),(s-w*.4,w)]; r=w*1.1; L+=[(w+r-r*math.sin(u),w+r-r*math.cos(u)) for u in[math.pi/2*k/8 for k in range(9)]]; L+=[(w,s-w*.4),(w*.65,s),(w*.35,s),(0,s-w*.4)]
            b=M.bm(BRASSY); f0=[b.verts.new(c+V((-sx*u,-sy*v,t))) for u,v in L]; f1=[b.verts.new(c+V((-sx*u,-sy*v,-.004))) for u,v in L]; n=len(L); F=[b.faces.new(f0),b.faces.new(f1[::-1])]+[b.faces.new((f0[k],f1[k],f1[(k+1)%n],f0[(k+1)%n])) for k in range(n)]; bmesh.ops.recalc_face_normals(b,faces=F)
            [H.ball(M,T.STEEL,c+V((-sx*u,-sy*v,t)),.013,10) for u,v in((w*.5,w*.5),(s-w*.75,w*.5),(w*.5,s-w*.75))]
    M.done(F0)
def hood(name,R,z,out,h,ends=.16,slats=.118,drop=.115):  # the roof of a coach with its ribs and vents, and the station's red and white boards under its edge
    x0,y0,x1,y1=R; a,b=P(x0,y0,z),P(x1,y0,z); xa,xb=a.x-ends,b.x+ends; y=a.y; f=z+out; n=16; M=Mass(name,.004); arc=lambda o:[(y+.075+(h+o)*math.sin(math.pi*k/n)**.75,(f+-.45)/2+((f+.45)/2+.02+o)*math.cos(math.pi*k/n)) for k in range(n+1)]
    M.prism(SLATE,arc(0),xa,xb,"x"); m=round((xb-xa)/.40); [M.mesh(SLATE,loft([[V((xa+(xb-xa)*i/m+k,u,w)) for u,w in arc(o)] for k,o in((-.006,-.004),(-.006,.007),(.006,.007),(.006,-.004))],cap=False)) for i in range(m+1)]; c_=round((xb-xa)/2.4); [M.box(SLATE,(xa+(xb-xa)*(i+.5)/c_,y+.075+h+.008,(f-.45)/2),(.20,.050,.16)) for i in range(c_)]
    M.box(H.CANOPY,((xa+xb)/2,y+.070,f+.004),(xb-xa,.030,.030)); [M.cyl(SLATE,(xa,y+.086,w),(xb,y+.086,w),.013,8) for w in(f+.016,)]; k=round((xb-xa)/slats); d=(xb-xa)/k
    for i in range(k): m_=H.CANOPY if i%2 else H.REDP; x=xa+d*(i+.5); M.box(m_,(x,y+.055-drop*.34,f-.002),(d-.008,drop*.68,.014)); M.cyl(m_,(x,y+.055-drop*.66,f-.009),(x,y+.055-drop*.66,f+.005),(d-.008)/2,16)
    M.done(F0)
def post(M,x,ytop,z,r=.040,foot=True):  # a cast column like the ones of the canopy, down to its stone in the grass
    from land import height
    y=ytop
    while (F0@V((x,y,z))).z>height(*(F0@V((x,y,z))).xy)+.02 and y>-14: y-=.02
    M.cyl(POST,(x,y,z),(x,ytop,z),r,20,r*.86); [M.cyl(POST,(x,yy-.022,z),(x,yy+.022,z),r*1.45,20) for yy in(y+.42,ytop-.42,ytop-.10)]; [M.cyl(GOLD,(x,yy-.006,z),(x,yy+.006,z),r*1.54,20) for yy in(y+.42,ytop-.42)]; M.cyl(POST,(x,y+.10,z),(x,y+.26,z),r*2.1,20,r*1.2); M.box(H.STONE,(x,y+.02,z),(.30,.20,.30)); M.box(H.STONE,(x,y+.13,z),(.22,.05,.22)); return y
def bracket(M,x,y,z,s,r,w=.020):  # a cast quarter ring with a small ring in its corner
    n=14; c=V((x+s*r,y-r,z)); M.mesh(POST,lathe_arc([(c+V((-s*math.cos(math.pi/2*k/n)*r,math.sin(math.pi/2*k/n)*r,0))) for k in range(n+1)],w)); q=V((x+s*r*.27,y-r*.27,z)); M.mesh(POST,lathe_arc([q+V((math.cos(6.2832*k/18)*r*.15,math.sin(6.2832*k/18)*r*.15,0)) for k in range(19)],w*.7))
def lathe_arc(pts,w): return loft([[p+V((0,0,w)),p+((pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized().cross(V((0,0,1))))*w*.6,p-V((0,0,w)),p-((pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized().cross(V((0,0,1))))*w*.6] for i,p in enumerate(pts)])
def plate_(M,m,x0,y0,x1,y1,z,t,r,c=.007):  # a card: its front is seen at that rectangle of the picture. r: the round corners in points (top left, top right, bottom right, bottom left), c: the broken edge that catches the light
    a,b=P(x0,y0,z),P(x1,y1,z); n=8; r=[k/PPD for k in r]; L=[]
    for cx,cy,q,k in((b.x-r[1],a.y-r[1],0,r[1]),(a.x+r[0],a.y-r[0],math.pi/2,r[0]),(a.x+r[3],b.y+r[3],math.pi,r[3]),(b.x-r[2],b.y+r[2],math.pi*1.5,r[2])): L+=[(cx+k*math.cos(i*math.pi/2/n+q),cy+k*math.sin(i*math.pi/2/n+q)) for i in range(n+1)]
    mx,my=(a.x+b.x)/2,(a.y+b.y)/2; W,Hh=(b.x-a.x)/2,(a.y-b.y)/2; R=[(1-c*u/W,1-c*u/Hh,z-c*v) for u,v in((1,0),(.55,.12),(.12,.55),(0,1))]+[(1,1,z-t)]; M.mesh(m,loft([[V((mx+(x-mx)*u,my+(y-my)*v,w)) for x,y in L] for u,v,w in R]))
SLOT=(501,1240,2955,1343)
def sign(D):  # the tool call: 56 places, and in every one a card for all time, in two halves that meet at a fine joint; small pins hold them at the sides. The browser prints the letters on them and turns the leaves
    x0,y0,x1,y1=SLOT; m=(PL.TOOL[1]+PL.TOOL[3])/2; w=(PL.TOOL[2]-PL.TOOL[0])/PL.CELLS; M=Mass("boardtiles",.0); random.seed(3)
    for i in range(PL.CELLS):
        x=PL.TOOL[0]+i*w; z=D-.016+random.uniform(-.004,.004)
        for a,b,r in((y0+5,m-.95,(5.5,5.5,.8,.8)),(m+.95,y1-5,(.8,.8,5.5,5.5))): u,v=random.uniform(-.35,.35),random.uniform(-.25,.25); plate_(M,TILE,x+1.7+u,a,x+w-1.7+u,b,z+v*.01,.034,r,.0055)
        for k in(1,2): plate_(M,TILE,x+2.2,m+4,x+w-2.2,y1-5+1.6*k,z-.030*k,.020,(1,1,5,5))   # the next cards wait behind it: their lower edges
        [M.cyl(BRASSY,P(x+w/2+s_*(w/2-.8),m,z-.03),P(x+w/2+s_*(w/2-.8),m,z-.010),.005,10) for s_ in(-1,1)]
    M.done(F0)
def board():
    import slate as S
    R=PL.BOARD; TR=PL.TOOL; D=.52; case("board",R,(450,221,3006,1229),D,slot=SLOT); hood("boardhood",R,D,.42,.20); corners("boardcorner",R,D); S.slate("slate",(440,200,3016,1212),11,15); S.ledge("boardledge",441,3015,1202,D+.025,.068); sign(D)
    M=Mass("boardposts",.004); z=.36; t=P(0,R[1],D).y
    for s,x in((-1,P(R[0],0,z).x-.062),(1,P(R[2],0,z).x+.062)): post(M,x,t+.10,z); bracket(M,x-s*.0,t+.06,z+.05,-s,.30); [M.box(POST,(x-s*.05,P(0,yy,z).y,z-.05),(.12,.05,.05)) for yy in(330,760,1190)]
    M.done(F0); W=PL.WORDS; SPOTS["reply"]=[W[0],W[1],W[2]-W[0],PL.LINES*PL.PITCH]; SPOTS["tool"]=[TR[0],TR[1],TR[2]-TR[0],TR[3]-TR[1]]; SPOTS["cells"]=[PL.CELLS,(TR[2]-TR[0])/PL.CELLS,0,0]
def timetable():  # the little sister: the same paint and slate, one slim rim, a shallow well, a ledge with one piece of chalk
    import slate as S
    x0,y0,x1,y1=PL.TASKS; R=(x0,y0,x1,y1+14); D=.07; O=(x0+12,y0+11,x1-11,y1+1); case("timetable",R,O,D,.030,slim=True); hood("timetablehood",R,D,.26,.13,.06,.100,.085); S.slate("slatesmall",(O[0]-6,O[1]-8,O[2]+8,O[3]+4),4,7); S.ledge("timetableledge",O[0]-9,O[2]+9,O[3]-9,D+.13,.058,small=True)
    M=Mass("timetablearm",.004); a,b=P(PL.BOARD[2]-6,0,.1).x,P(R[0]+6,0,.1).x; [(M.box(POST,((a+b)/2,P(0,yy,.1).y,.02),(b-a,.07,.10)),H.ball(M,GOLD,((a+b)/2,P(0,yy,.1).y,.075),.020,10)) for yy in(320,600)]; M.done(F0)
    SPOTS["tasks"]=[PL.TX[0],PL.TX[1],PL.TX[2]-PL.TX[0],PL.TROWS*PL.TPITCH]; SPOTS["taskrows"]=[PL.TROWS,PL.TPITCH,0,0]
