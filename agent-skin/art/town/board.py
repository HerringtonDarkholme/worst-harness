# The departure board (one flap for each line of text), and what hangs beside it: station clock, shelf with snow globes, timetable, water tower.
from kit import *
import houses as H, trains as T, casing as K
BX0,BY0,BX1,BY1=PL.BOARD; IX0,IY0,IX1,IY1=PL.WORDS[0]-20,PL.WORDS[1]-6,PL.WORDS[2]+20,PL.TOOL[3]+8; ROWS,ROWH=PL.LINES,PL.PITCH; STYLE="black"
DARK=plain("drum","#0c0c0d" if STYLE=="black" else "#5a4f3f",.7); STEELP=K.POST; RIM=enamel("rimcream","#e9ddc2",.32,chips="#6b5a48"); PLATE=enamel("plate","#f5efdf",.24); NAVY=K.GREEN; DARKE=livery("darkenamel","#0f1d26",.50); DARKE.node_tree.nodes["Principled BSDF"].inputs["Coat Weight"].default_value=0
def rr(w,h,r,z,n=8): return [V((sx*(w/2-r)+r*math.cos(a),sy*(h/2-r)+r*math.sin(a),z)) for q,(sx,sy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))) for a in [math.pi/2*(q+i/n) for i in range(n+1)]]
def ring(w,h,t,r,m,z0,z1,M,b=.03): M.mesh(m,loft([rr(w,h,r,z0),rr(w,h,r,z1-b),rr(w-b*.6,h-b*.6,r,z1-b*.3),rr(w-b*2,h-b*2,r,z1),rr(w-2*t+b,h-2*t+b,max(r-t,.02),z1),rr(w-2*t,h-2*t,max(r-t,.02),z1-b*.6),rr(w-2*t,h-2*t,max(r-t,.02),z0)],cap=False))
def hoop(pts,k=4,n=72): return loft([[V((max(p.x,1e-5)*math.cos(6.2832*i/n),max(p.x,1e-5)*math.sin(6.2832*i/n),p.y)) for i in range(n)] for p in curve(pts,k)],cap=False)
def plaque(name,rect,d=FAR-.10,m=None,edge=None):
    m=m or DARKE; edge=edge or T.BRASS  # an enamel sign whose face is seen exactly at rect (picture points) at the depth d
    x,y,w,h=rect; s=FPX/d; W,Hh=w/s,h/s; q=min(W,Hh); M=Mass("sign."+name,.0); e=edge; M.mesh(e,loft([rr(W-.02,Hh-.02,q*.14,-.075),rr(W,Hh,q*.16,-.060),rr(W,Hh,q*.16,-.016),rr(W-.008,Hh-.008,q*.15,-.006),rr(W-.020,Hh-.020,q*.14,-.002)])); u=q*.10; M.mesh(m or PLATE,loft([rr(W-u,Hh-u,q*.12,-.012),rr(W-u,Hh-u,q*.12,.000),rr(W-u-.010,Hh-u-.010,q*.11,.006),rr(W-u-.030,Hh-u-.030,q*.10,.009)])); [M.cyl(T.STEEL,(k*(W/2-q*.17),0,.004),(k*(W/2-q*.17),0,.016),.015,14,.012) for k in(-1,1)]; M.done(film(x+w/2,y+h/2,d)); SPOTS[name]=[x,y,w,h]; return M
def clock(left=0):   # the green arc and the hand of the 5 hours are drawn in the browser (stage.js); left>0 shows them here
    (px,py),r,lab=PL.SPOT["clock"]; r=r*.99/1.14
    d=FAR-.35; s=FPX/d; M=Mass("clock",.0); R=r/s; M.mesh(STEELP,hoop([(0,-.22),(R*.9,-.22),(R*1.12,-.16),(R*1.14,.02),(R*1.10,.07),(R*1.02,.075),(R*1.0,.0)])); M.mesh(T.BRASS,hoop([(R*1.045,.060),(R*1.03,.088),(R*1.0,.080),(R*.985,.0)])); M.cyl(PLATE,(0,0,-.02),(0,0,.022),R,72)
    for i in range(50): a=math.pi/2-6.283*i/50; big=i%10==0; q=R*(.80 if big else .87); M.box(NAVY,(math.cos(a)*(q+R*.94)/2,math.sin(a)*(q+R*.94)/2,.0235),(R*.94-q,.030 if big else .010,.004),Euler((0,0,a)))
    if left:
        g=enamel("okgreen","#4c8a5c",.4); n=60; vs=[]; 
        b=M.bm(g); ra,rb=R*.60,R*.70; P=[[b.verts.new((math.cos(math.pi/2-6.283*left*i/n)*q,math.sin(math.pi/2-6.283*left*i/n)*q,.0245)) for q in(ra,rb)] for i in range(n+1)]; [b.faces.new((P[i][0],P[i][1],P[i+1][1],P[i+1][0])) for i in range(n)]
        a=math.pi/2-6.283*left; M.box(H.BLACK_,(math.cos(a)*R*.30,math.sin(a)*R*.30,.045),(R*.98,.040,.010),Euler((0,0,a))); M.cyl(T.BRASS,(0,0,.03),(0,0,.062),.055,24)
    M.cyl(T.BRASS,(0,0,.02),(0,0,.030),.055,24)
    e=(BX0-px)/s; M.box(STEELP,((R*1.1+e)/2+.02,0,-.10),(e-R*1.02,.060,.070)); M.box(STEELP,(e+.02,0,-.08),(.07,.55,.16)); M.mesh(STEELP,tube([(R*1.05,-.10,-.10),(R*1.05+.2,-.42,-.10),(e,-.60,-.10)] if False else [(e,-.24,-.10),(e-.18,-.20,-.10),(R*1.12,-.02,-.10)],.022,10))
    [M.cyl(T.STEEL,(k*.5,-R*.98,-.03),(k*.5,-(lab[1]-py+8)/s,-.03),.008,8) for k in(-1,1)]; M.done(film(px,py,d)); plaque("clock",lab,d)
def shelf():
    (gx,gy),_,lab=PL.SPOT["globes"]; x0,x1,py=30,384,792
    d=FAR-.3; s=FPX/d; cx=(x0+x1)/2; w=(x1-x0)/s; M=Mass("shelf",.012); W=wood("oakshelf","#8a5a32","#c8955c","X",.4,.5); base=at(cx,py,d); M.box(W,(0,0,-.05),(w,.92,.10)); [M.box(STEELP,(w*.5*k,.20,-.18),(.05,.5,.16)) for k in(-.6,.8)]; M.box(STEELP,(w/2+.10,.2,-.05),(.28,.10,.07)); M.done(Matrix.Translation(base+V((0,.45,0))))
    plaque("sessions",lab,d-.45); G=glass("globeglass","#ffffff",.0); SN=paint("snow","#f7f7f5",.9,.02)
    for k,(px,r) in enumerate(tuple((g[0],.475) for g in PL.GLOBES)):
        p=at(px,py,d)+V((0,.40,0)); M=Mass("globe%d"%k,.0); M.mesh(W,lathe([(0,0),(.40,0),(.42,.05),(.35,.11),(.32,.17),(.34,.20),(0,.20)],4,56)); M.cyl(T.BRASS,(0,0,.175),(0,0,.205),.345,48); c=(0,0,.20+r*.80); M.mesh(SN,lathe([(0,.36),(.16,.345),(.30,.29),(.38,.225),(0,.22)],4,40)); M.done(Matrix.Translation(p))
        me=bpy.data.meshes.new("gl"); b=bmesh.new(); bmesh.ops.create_uvsphere(b,u_segments=64,v_segments=40,radius=r); b.to_mesh(me); g=obj("globe",me,G,at=p+V(c)); b=bmesh.new(); bmesh.ops.create_uvsphere(b,u_segments=64,v_segments=40,radius=r*.965); bmesh.ops.reverse_faces(b,faces=b.faces); me=bpy.data.meshes.new("gi"); b.to_mesh(me); obj("globein",me,G,at=p+V(c)); g.visible_shadow=False; [setattr(o_,"visible_shadow",False) for o_ in col.objects if o_.name.startswith("globe")]
        H.house(p.x-.10,p.y+.02,.3 if k else -.25,.95,.7,2,("rose","butter")[k],(0,2)[k],"timber" if k else "plain",0,None,.32,seed=90+k,z=p.z+.31); 
        for q in range(3): t=bpy.data.objects.new("mini",LANDT[3][q%2]); col.objects.link(t); t.location=p+V((.20+.07*q,-.05+.10*q,.30)); t.scale=(.27,)*3
        for q in range(46): v=V((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized()*r*.88*random.random()**.4; v.z=abs(v.z)*.9; S=Mass("flake",.0); H.ball(S,SN,p+V(c)+v,.0085,5); S.done()
LANDT=None
def tower(y=2.2,left=.80):  # the week: how full the tank is
    import land; tx,ty=PL.SPOT["week"][0]; x=(tx-CX)/FPX*33.9; z=float(land.height(x,y))-.05; M=Mass("tower",.003); P=wood("tankwood","#7b4a2a","#b77c49","Z",.4,.6,1.4); S=T.STEEL; r=.55; th=.84; zt=max(.8,at(tx,ty,(V((x,y,3.2))-EYE).dot(LOOK)).z-z-.07-th/2); I=paint("towerleg","#39535a",.6,.05,.4,"#a99c86")
    for k in range(6): a=6.283*k/6+.26; b=6.283*(k+1)/6+.26; p,q=V((math.cos(a)*r*1.05,math.sin(a)*r*1.05,-.3)),V((math.cos(a)*r*.80,math.sin(a)*r*.80,zt)); p2,q2=V((math.cos(b)*r*1.05,math.sin(b)*r*1.05,-.3)),V((math.cos(b)*r*.80,math.sin(b)*r*.80,zt)); M.cyl(I,p,q,.036,8); [M.cyl(I,p.lerp(q,t0),p2.lerp(q2,t1),.013,6) for t0,t1 in((.2,.6),(.6,.2),(.6,.98),(.98,.6))]; [M.cyl(I,p.lerp(q,t0),p2.lerp(q2,t0),.018,6) for t0 in(.2,.6)]
    M.cyl(I,(0,0,zt),(0,0,zt+.07),r*1.10,32); n=30
    for k in range(n): a=6.283*k/n; M.box(P,(math.cos(a)*r,math.sin(a)*r,zt+.07+th/2),(.035,6.283*r/n*.97,th),Euler((0,0,a)))
    for zz in(.12,.42,.72,1.0): M.cyl(S,(0,0,zt+zz),(0,0,zt+zz+.030),r+.025,48)
    for rr_ in range(8): 
        q=r*1.18*(1-rr_/8.5); m=max(6,int(30*(1-rr_/8.5))); [M.box(H.ROOFS[2],(math.cos(6.283*(k+.5*(rr_%2))/m)*(q-.05),math.sin(6.283*(k+.5*(rr_%2))/m)*(q-.05),zt+.07+th+.03+rr_*.052),(.125,6.283*q/m*.96,.014),Euler((0,.62,6.283*(k+.5*(rr_%2))/m),"XYZ")) for k in range(m)]
    M.cyl(T.BRASS,(0,0,zt+th+.45),(0,0,zt+th+.62),.014,8); H.ball(M,T.BRASS,(0,0,zt+th+.63),.032); M.done((V((x,y,z)),0)); p=V((x,y-r-.05,z+zt+.07+th/2)); px,py,d=pix(p); s=d/FPX; Q=Mass("gauge",.003); W=.15; Q.box(STEELP,(0,0,0),(W+.05,th*.92,.03)); Q.box(PLATE,(0,0,.012),(W,th*.86,.02)); Q.box(enamel("water","#3f86b0",.15),(0,-th*.86*(1-left)/2,.020),(W*.8,th*.86*left,.02)); [Q.box(NAVY,(W*.28,-th*.43+th*.86*i/7,.031),(W*.42,.010,.003)) for i in range(8)]; Q.done(film(px,py,d-.10)); plaque("week",PL.SPOT["week"][2],d-.12); print("INFO tower",round(px),round(py),round(z,2),round(zt,2))
def build(leaf): 
    global LANDT; LANDT=leaf; K.board(); [plaque(k,q,FAR-.52-.055) for k,q in PL.SIGNS.items()]; clock(); shelf(); K.timetable(); tower()
