# Desk, bank, instrument panels with real controls, one display, the sonar.
# Plan: every sweep turns about C on the deck; sections are (radius from C, height). Panels are placed by where they land in the player's picture,
# in pixels of 1440x810 from the lower left corner. Moving parts rest square to their panel; "pose" on the command line tips them for a preview, "words" writes stand-in labels.
from kit import *
POSE="pose" in sys.argv; WORDS="words" in sys.argv
C=V((0,.094,0)); CAM=EYE+V((0,-.10,.02)); PITCH=rad(-3); TX=math.tan(rad(43)); TY=TX*9/16; DZ=.712
SH=mat("shell",(.070,.100,.125),.30,.40,.16,520,coat=.25); AP=mat("apron",(.045,.066,.084),.40,.38,.18,520,coat=.3); WORK=mat("worktop",(.060,.105,.140),.25,.36,.10,700,coat=.35,var=.09); PAD=mat("pad",(.014,.020,.026),0,.56,.55,900,var=.08); ST=mat("machined",(.34,.40,.45),1,.27,.05,300,aniso=.5,var=.08)
FACE=mat("face",(.030,.046,.060),.30,.46,.16,800,coat=.15); PALE=mat("engraving",(.42,.60,.68),0,.5); GL=mat("glassedge",(.004,.010,.014),0,.07,coat=1,var=.03); CAP=mat("cap",(.018,.024,.030),0,.34,.06,600,coat=.4); SUB=mat("sub",(.052,.078,.098),.35,.38,.12,700,coat=.25); SUB2=mat("sub_dark",(.016,.024,.031),.35,.44,.16,700,coat=.2); PLATE=mat("plate",(.014,.022,.030),.2,.42,.05,600)
def glow(name,color,base,power): m=mat(name,base,0,.28,coat=.6,var=.05); p=m.node_tree.nodes["Principled BSDF"]; p.inputs["Emission Color"].default_value=(*color,1); p.inputs["Emission Strength"].default_value=power; return m
LIT=glow("lit_command",(1,.40,.08),(.55,.14,.015),0.168); LITB=glow("lit_allow",(.05,.68,1),(.02,.28,.40),0.18); LITD=glow("lit_deny",(1,.26,.06),(.52,.10,.03),0.152); RED=glow("lit_stop",(1,.035,.015),(.50,.016,.010),.16); DIM=glow("lens_off",(.10,.62,1),(.02,.07,.09),.10); DIMA=glow("lens_amber",(1,.42,.10),(.20,.06,.01),.55)
def clear(name,ior,tint=(1,1,1)): # reflections over what lies behind, nothing refracts
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; n.clear(); a=n.new("ShaderNodeBsdfTransparent"); a.inputs["Color"].default_value=(*tint,1); b=n.new("ShaderNodeBsdfGlossy"); b.inputs["Roughness"].default_value=.03; b.inputs["Color"].default_value=(.7,.9,1,1); f=n.new("ShaderNodeFresnel"); f.inputs["IOR"].default_value=ior; x=n.new("ShaderNodeMixShader"); o=n.new("ShaderNodeOutputMaterial"); [l.new(p,q) for p,q in ((f.outputs[0],x.inputs[0]),(a.outputs[0],x.inputs[1]),(b.outputs[0],x.inputs[2]),(x.outputs[0],o.inputs[0]))]; return m
HALO=emit("halo",(.06,.50,.95),.9)
LENS=clear("lens",1.33); EDGE=mat("guardedge",(.20,.11,.10),0,.25,coat=1,var=.04); GUARD=clear("guard",1.5,(1,.86,.82))
# ---------------------------------------------------------------- helpers
I4=Matrix.Identity(4)
def polar(r,a,z): return C+V((r*math.sin(a),r*math.cos(a),z))
def unproject(px,py,d): x=(px/720-1)*TX; y=(py/405-1)*TY; return CAM+V((x*d,d*(math.cos(PITCH)-y*math.sin(PITCH)),d*(math.sin(PITCH)+y*math.cos(PITCH))))
def project(p): q=p-CAM; d=q.y*math.cos(PITCH)+q.z*math.sin(PITCH); z=q.z*math.cos(PITCH)-q.y*math.sin(PITCH); return (q.x/d/TX+1)*720,(z/d/TY+1)*405
def frame(c,d,side=None): d=d.normalized(); side=side or V((0,0,1)).cross(d); up=d.cross(side).normalized(); side=up.cross(d).normalized(); M=Matrix((side,up,d)).transposed().to_4x4(); M.translation=c; return M
def put(o,M): o.matrix_world=M; return o
def tr(x=0,y=0,z=0): return Matrix.Translation((x,y,z))
def back(a): t=min(1,max(0,(abs(math.degrees(a))-22)/20)); return .150*t*t*(3-2*t)
def lift(a): t=min(1,max(0,(abs(math.degrees(a))-34)/10)); return .060*t*t*(3-2*t)
def sweep(name,prof,a0,a1,m,bevel=.003,seg=2,step=1.0): # prof: (radius, height, share of the lift, share of the step back)
    n=max(2,int(abs(a1-a0)/step)); return obj(name,loft([[polar(p[0]+(p[3]*back(a) if len(p)>3 else 0),a,p[1]+(p[2]*lift(a) if len(p)>2 else 0)) for p in prof] for a in [rad(a0+(a1-a0)*i/n) for i in range(n+1)]]),m,bevel,seg)
def on(prof,i,t,a): # frame on a sweep's surface: x along the sweep, y up the slope, z outwards
    a=rad(a); f=lambda q:polar(q[0]+(q[3]*back(a) if len(q)>3 else 0),a,q[1]+q[2]*lift(a)); p0,p1=f(prof[i]),f(prof[i+1]); s=V((math.cos(a),-math.sin(a),0)); y=(p1-p0).normalized(); return frame(p0.lerp(p1,t),s.cross(y),s)
def rings(name,rs,m,bevel=0,seg=2,cap=False): return obj(name,loft(rs,cap=cap),m,bevel,seg)
def circ(r,z,n): return [V((r*math.cos(2*math.pi*i/n),r*math.sin(2*math.pi*i/n),z)) for i in range(n)]
def lathe(prof,m,M,bv=.001,n=128,name="drum",seg=2,cap=False): return put(rings(name,[circ(r,z,n) for r,z in prof],m,bv,seg,cap),M)
def join(name,parts): # several meshes, each with its own material, as one object that keeps the first one's origin
    dg=bpy.context.evaluated_depsgraph_get(); bm=bmesh.new(); ms=[]
    for o,M in parts:
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(M); k=len(bm.faces); bm.from_mesh(me); bm.faces.ensure_lookup_table(); m=me.materials[0]
        if m not in ms: ms.append(m)
        for f in bm.faces[k:]: f.material_index=ms.index(m)
        bpy.data.objects.remove(o)
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); [me.materials.append(m) for m in ms]; return me
def inst(name,me,M): o=bpy.data.objects.new(name,me); col.objects.link(o); o.matrix_world=M; return o
def wash(M,w,h,p,color=(.22,.72,1),shine=True): L=bpy.data.lights.new("wash","AREA"); L.shape="RECTANGLE"; L.size=w; L.size_y=h; L.color=color; L.energy=p; o=inst("wash",L,M); o.visible_camera=False; o.visible_glossy=shine; return o
# fasteners: one shared mesh, a socket cap in a counterbore
def boltmesh(n,P):
    bm=bmesh.new(); vs=[[bm.verts.new((r*math.cos(2*math.pi*i/n),r*math.sin(2*math.pi*i/n),z)) for i in range(n)] for r,z in P]
    for a,b in zip(vs,vs[1:]):
        for i in range(n): bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
    bm.faces.new(vs[-1]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new("bolt"); bm.to_mesh(me); bm.free(); me.materials.append(ST); return me
BOLT=boltmesh(12,[(1.3,.10),(1.0,.10),(1.0,.42),(.86,.55),(.50,.55),(.46,.15)]); PIN=boltmesh(6,[(1.0,0),(.92,.46),(.46,.50),(.42,.15)])
def bolt(M,r=.0028): inst("bolt",BOLT if r>=.0018 else PIN,M@Matrix.Scale(r,4))
def plate(M,w,h,r,m,lip=.0014,wide=.003): put(rings("frame",[[V((x,y,z)) for x,y in rrect(w+2*o,h+2*o,r+o)] for o,z in ((wide,-.002),(wide,lip),(0,lip),(0,-.002))],m,min(.0005,wide*.3),1),M)
def vent(M,w,h,n,m=DK): # dark well, raked fins
    plate(M,w,h,.0035,m); put(obj("well",slab(w,h,.0006,.0035),RB),M)
    for i in range(n): put(obj("fin",box(.0016,h-.002,.0050),AP,.0004,1),M@tr(-w/2+w*(i+.5)/n,0,.0005)@Matrix.Rotation(rad(34),4,"Y"))
# ---------------------------------------------------------------- desk
ENDS=62
sweep("desk_core",[(.835,DZ-.05),(.835,DZ-.004),(1.13,DZ-.004),(1.13,DZ-.06)],-ENDS,ENDS,RB,0,2,2)
sweep("desk_edge",[(.846,DZ-.052),(.838,DZ-.040),(.838,DZ-.010),(.846,DZ-.002),(.872,DZ-.002),(.872,DZ-.052)],-ENDS,ENDS,DK,.003,1,2)
sweep("desk_apron",[(.86,DZ-.05),(.90,.10),(.94,.10),(.94,DZ-.05)],-ENDS,ENDS,DK,.004,step=3)
roll=[(.842+x,DZ+z) for x,z in [(-.036,-.030),(-.040,-.016),(-.034,-.001),(-.020,.008),(.000,.011),(.018,.008),(.027,.001),(.028,-.012)]]
CUT=[-ENDS,-36.6,-10.5,10.5,36.6,ENDS]
for a,b in zip(CUT,CUT[1:]):
    sweep("palm",roll,a+.18,b-.18,PAD,.0025,1,1.5); sweep("worktop",[(.8745,DZ-.004),(.8745,DZ),(1.052,DZ),(1.052,DZ-.004)],a+.07,b-.07,WORK,.0010,1,1.5); sweep("worktop",[(1.058,DZ-.004),(1.058,DZ),(1.104,DZ),(1.104,DZ-.004)],a+.07,b-.07,AP,.0010,1,1.5)
sweep("inlay",[(1.0535,DZ-.004),(1.0535,DZ+.0004),(1.0565,DZ+.0004),(1.0565,DZ-.004)],-ENDS,ENDS,ST,.0004,1)
# ---------------------------------------------------------------- bank: an apron with a rounded leading edge, then a riser that carries the panels
APR=[(1.118,DZ-.02,0),(1.112,DZ+.006,0),(1.112,DZ+.026,0),(1.122,DZ+.036,0),(1.200,DZ+.054,.2,.35),(1.214,DZ+.056,.2,.35),(1.214,DZ-.02,0,.35)]
WASH=1.0; RIS=[(1.219,DZ-.02,0),(1.219,DZ+.060,.2),(1.226,DZ+.074,.3),(1.288,DZ+.196,1),(1.302,DZ+.212,1),(1.322,DZ+.217,1),(1.395,DZ+.206,1),(1.408,DZ+.192,1),(1.408,.45,0)]
low=lambda p,k:[(r+k,z-k,*q) for r,z,*q in p]; SB=lambda p:[(*q,1.0 if q[0]>1.23 else .35) for q in p]; RIS=SB(RIS)
sweep("bank_core",low(APR,.004),-ENDS,ENDS,RB,0,2,2); sweep("bank_core",low(RIS,.004),-ENDS,ENDS,RB,0,2,2)
BR=[-ENDS,-52.5,-34,-15,15,34,52.5,ENDS]
for a,b in zip(BR,BR[1:]): sweep("apron",APR,a+.09,b-.09,AP,.004,1); sweep("riser",RIS,a+.09,b-.09,DK,.005,1)
for s in (-1,1):
    for a in (15.7,33.3,34.7,51.8):
        for t in (.30,.58): bolt(on(APR,3,t,s*a),.0021)
for a,p in ((0,1.3),(-17,.8),(17,.8),(-27,.8),(27,.8),(-44,.9),(44,.9)): r=.945 if abs(a)<36 else 1.085; c=polar(r-.02,rad(a),DZ+(.075 if a else .05)); wash(frame(c,V((-math.sin(rad(a))*.5,-math.cos(rad(a))*.5,-1))),.16,.02,WASH*p*2.3,(.07,.50,1),False) # sea-coloured light along the desk
# the crest: a steel trim let into its front corner, a rubber line behind it
sweep("trim",SB([(1.3055,DZ+.2125,1),(1.3065,DZ+.2165,1),(1.3105,DZ+.2175,1),(1.3110,DZ+.2130,1)]),-ENDS,ENDS,ST,.0006,1); sweep("trim",SB([(1.350,DZ+.2100,1),(1.350,DZ+.2140,1),(1.353,DZ+.2135,1),(1.353,DZ+.2095,1)]),-ENDS,ENDS,RB,0)
# the tier: a raised, angled step either side of the drum that carries the hand controls
TIER=[(.966,DZ-.006),(.966,DZ+.0035),(.974,DZ+.009),(1.082,DZ+.066),(1.096,DZ+.069),(1.200,DZ+.063),(1.200,DZ-.006)]; T0,T1=10.6,36.5
for s in (-1,1):
    n=30; rg=[]
    for i in range(n+1):
        t=i/n; a=T0+(T1-T0)*t; e=min(1,(T1-a)/1.9)*1.0; e=.02+.98*math.sin(e*math.pi/2); e0=min(1,.55+.45*(a-T0)/1.4); rg.append([polar(r+(1-min(e,e0))*.02*(i in(0,n)),rad(s*a),DZ-.006 if z<DZ else DZ+(z-DZ)*min(e,e0)) for r,z in TIER])
    obj("tier",loft(rg),SH,.0035,3)
# ---------------------------------------------------------------- moulded housings
def hood(w,h,layers): # layers: (side, top, bottom, z at the top, z at the bottom, corner radius)
    out=[]
    for s,t,b,zt,zb,r in layers: W_,H_=w+2*s,h+t+b; out.append([V((x,y+(t-b)/2,zb+(zt-zb)*min(1,max(0,(y+H_/2)/H_)))) for x,y in rrect(W_,H_,r)])
    return out
def aim(px,py,d,turn,back): # a frame at a place in the picture, turned part of the way to the eye and leaning back further than the eye needs; and metres per pixel there
    c=unproject(px,py,d); e=CAM-c; el=math.atan2(e.z,math.hypot(e.x,e.y))+rad(back); az=math.atan2(e.x,-e.y)*turn; M=frame(c,V((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))); a,b=[project(M@V((0,y,0)))[1] for y in (-.04,.04)]; return M,.08/(b-a)
PODS=[]
def housing(ps): # one shared shell round a pair of pods: a hood over the row, thick cheeks between and beside them that run down to the desk
    up=V((0,0,1)); rg=[]
    for M,w,h in ps:
        for t in (-1,-.5,0,.5,1):
            T=M@V((t*(w/2+.016)+(math.copysign(.022,t) if abs(t)==1 and t*M.translation.x>.4 else 0),h/2+.0135,.002)); e=(EYE-T).normalized(); q=lambda f,z:T+e*f+up*z; rg.append([q(-.004,-.004),q(.056,.0015),q(.060,.0050),q(.057,.0105),q(.046,.0150),q(-.035,.0185),q(-.100,.0160),q(-.110,.0100),q(-.110,-.030),q(-.010,-.030)])
    put(obj("brow",loft(rg),SH,.0022,3),I4)
    for i in range(0,len(rg)): # a gasket line under the lip and a pair of screws at every bay
        if i%5 in (1,3): c=rg[i][4].lerp(rg[i][5],.35); n=(rg[i][5]-rg[i][4]).cross(rg[i+1][4]-rg[i-1][4]).normalized(); n=n if n.z>0 else -n; bolt(frame(c,n),.0020)
    ends=[(ps[0],-1)]+[None]*(len(ps)-1)+[(ps[-1],1)]
    for i in range(len(ps)+1):
        inner=0<i<len(ps); P_=[ps[i-1][0]@V((ps[i-1][1]/2+.017,y*ps[i-1][2]/2,0)) for y in (1,-1)] if i else None; Q_=[ps[i][0]@V((-ps[i][1]/2-.017,y*ps[i][2]/2,0)) for y in (1,-1)] if i<len(ps) else None
        a,b=[(p+q)/2 for p,q in zip(P_,Q_)] if inner else (P_ or Q_)
        if inner: k=max(-0.0,(Q_[1]-P_[1]).length*.5)
        F=EYE-a if inner or abs(a.x)<.4 else ps[0 if i==0 else -1][0].to_3x3()@V((0,0,1)); F.z=0; F.normalize(); X=V((-F.y,F.x,0)); far=not inner and abs(a.x)>.4; wd=.0165 if far else .0110; o=0 if inner else (.016 if far else .007)*(-1 if i==0 else 1); a=a+X*o*(1 if X.x>0 else -1); r=math.hypot(b.x,b.y-C.y); zb=DZ+(.050 if r<1.30 and abs(math.degrees(math.atan2(b.x,b.y-C.y)))<36 else .030); f1=(b-a).dot(F); hz=a.z-b.z
        prof=[(-.10,.012),(.046,.0145),(.056,.0100),(.060,.001),(f1*.5+.048,-hz*.5),(f1+.040,-hz),(f1+.050,-hz-.030),(f1+.050,zb-a.z),(-.10,zb-a.z)]
        put(obj("cheek",loft([[a+F*f+X*(k*(1 if f<.055 else 1.0))+V((0,0,z)) for f,z in prof] for k in (-wd,wd)]),SH,.0034,3),I4)
        c1,c2=a+F*(.054)+V((0,0,.0)),a+F*(f1+.040)+V((0,0,-hz)); u=(c1-c2).normalized(); N=X.cross(u); N=N if N.dot(F)>0 else -N
        g=a+F*((.060+f1*.5+.048)/2)+V((0,0,(.004-hz*.5)/2)); [bolt(frame(p_+N*.0004,N,X if X.x>0 else -X),.0022) for p_ in (a+F*(.060+(f1*.5-.012)*.25)+V((0,0,.004+(-hz*.5-.004)*.25)),a+F*(f1+.040-(f1*.5-.008)*.25)+V((0,0,-hz*.875)))]
def pod(M,w,h,neck=False):
    c=M@V((0,-h/2-.062,.020)); wash(frame(c,V((c.x*-.35,-.5,-1))),w*.85,.03,WASH*(.20 if neck else .8),(.10,.55,1),False) # socket let into the bank, then the hooded shell
    put(rings("socket",hood(w,h,[(.004 if neck else .016,.008,.036,*((-.062,-.052) if neck else (-.12,-.10)),.010),(.024,.010,.040,-.040,-.030,.010),(.024,.010,.040,-.022,-.012,.010),(.019,.008,.036,-.018,-.008,.009),(.010,.006,.030,-.022,-.012,.008)]),DK,.0022),M)
    put(rings("pod",hood(w,h,[(.004 if neck else .012,.010,.012,*((-.060,-.050) if neck else (-.115,-.10)),.006),(.0195,.016,.030,-.030,-.026,.008),(.0195,.016,.032,.016,.000,.008),(.0165,.0135,.029,.025,.007,.007),(.0140,.0120,.0225,.026,.009,.006),(.0120,.0112,.0125,.016,.0015,.005),(.0105,.0105,.0105,.0015,.0015,.004),(.0105,.0105,.0105,-.006,-.006,.004)]),AP,.0012,2),M); PODS.append((M,w,h))
    chin=M@tr(0,-h/2-.0262,.0098)
    for x in (-1,1): bolt(chin@tr(x*(w/2+.004),.0005,-.0016),.0019)
    if neck: # moulded neck that carries an outer pod down on to the apron, with a vent in its face
        X=(M.to_3x3()@V((1,0,0))); X.z=0; X.normalize(); F=V((X.y,-X.x,0)); t0=M@V((0,-h/2-.020,-.014)); prof=[(0,0),(.004,-.016),(.022,-.052),(.050,-.088),(.056,-.135)]; back_=.10; rg=[]
        for i,(f,z) in enumerate(prof): k=w*(.40+.085*(i/4)**1.6); c=.010; q=t0+F*f+V((0,0,z)); rg.append([q-X*k-F*back_,q-X*k-F*c,q-X*(k-c),q+X*(k-c),q+X*k-F*c,q+X*k-F*back_])
        put(obj("neck",loft(rg),SH,.0035,3),I4); a,b=t0+F*.022+V((0,0,-.052)),t0+F*.004+V((0,0,-.016)); u=(b-a).normalized(); N=X.cross(u).normalized(); vent(frame(a.lerp(b,.48)+N*.0006,N,X),w*.42,.017,30); [bolt(frame(a.lerp(b,.48)+N*.0002+X*e*w*g,N,X),.0021) for e in (-1,1) for g in (.27,.31)]
    return chin
def label(name,A,hi=12.5,text=None): # A: frame at the plate's centre, already in metres; q: metres per pixel
    M,q=A; h=hi*q; w=5*h; put(obj("label_back",slab(w+.0030,h+.0026,.0011,.0014),CAP,.0004,1),M); me=bpy.data.meshes.new("label"); me.from_pydata([(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)],[],[(0,1,2,3)]); uv=me.uv_layers.new(); [setattr(uv.data[i],"uv",p) for i,p in enumerate(((0,0),(1,0),(1,1),(0,1)))]; put(obj("label_"+name,me,PLATE),M@tr(0,0,.0014))
    if WORDS: t=bpy.data.curves.new("t","FONT"); t.body=(text or name).upper(); t.size=h*.86; t.align_x="CENTER"; t.align_y="CENTER"; t.materials.append(TXT); inst("t",t,M@tr(0,0,.0018))
TXT=emit("txt",(.62,.86,.95),1.0) if WORDS else None
class Panel:
    def __init__(s,px,py,d,w,h,turn=.5,back=16,box=pod): s.M,s.q=aim(px,py,d,turn,back); s.w,s.h=w*s.q,h*s.q; s.chin=box(s.M,s.w,s.h,abs(px-720)>400); box is pod and wash(s.M@tr(0,s.h/2+.030,.075)@Matrix.Rotation(rad(-58),4,"X"),s.w*.85,.02,WASH*.5) and put(obj("face",slab(s.w+.019,s.h+.019,.006,.006),FACE,.0008,2),s.M@tr(0,0,-.006)); print("PANEL",px,"mm/px",round(s.q*1000,3),"z",round(s.M.translation.z,3),"corners",[tuple(round(v) for v in project(s.M@V((x*s.w/2,y*s.h/2,0)))) for x,y in ((-1,-1),(1,-1),(1,1),(-1,1))])
    def at(s,x,y,z=0): return s.M@tr(x*s.q,y*s.q,z+s.z)
    z=0
    def sub(s,x,y,w,h,z=.002,m=None,r=.0030,screws=True): # a separate plate screwed on to the face; what is placed next stands on it
        put(obj("sub",slab(w*s.q,h*s.q,z+.0008,r),m or SUB,.0007,2),s.M@tr(x*s.q,y*s.q,-.0008)); s.z=z
        for a in (-1,1) if screws else ():
            for b in (-1,1): bolt(s.M@tr((x+a*(w/2-4.2))*s.q,(y+b*(h/2-4.2))*s.q,z-.0002),.00155)
    def label(s,name,x,y,hi=12.5): label(name,(s.at(x,y),s.q),hi)
    def groove(s,x,y,w,h=None): put(obj("groove",slab(w*s.q,.0009 if h is None else h*s.q,.0003,.0004),RB,smooth=False),s.at(x,y))
class Tier(Panel):
    def __init__(s,a,w,h,t=.5): s.M=on([(r,z,0) for r,z in TIER],2,t,a); p=[project(s.M@V((0,y,0)))[1] for y in (-.03,.03)]; s.q=.06/(p[1]-p[0]); s.w,s.h=w*s.q,h*s.q; put(obj("face",slab(s.w,s.h,.006,.0045),FACE,.0008,2),s.M@tr(0,0,-.0046)); plate(s.M,s.w+.0016,s.h+.0016,.005,DK,.0026,.0030); c=project(s.M.translation); print("TIER",a,"px",tuple(round(v) for v in c),"mm/px",round(s.q*1000,3),"corners",[tuple(round(v) for v in project(s.M@V((x*s.w/2,y*s.h/2,0)))) for x,y in ((-1,-1),(1,1))])
# ---------------------------------------------------------------- controls
def glowcap(name,color,base,edge,peak): # translucent cap: the lamp behind it is strongest in the middle
    N=64; g=np.mgrid[0:N,0:N]/(N-1)*2-1; d=np.hypot(g[1]*.95,(g[0]+.10)*1.05); v=edge+(1-edge)*np.exp(-(d/.55)**2); im=np.ones((N,N,4),dtype=np.float32)
    for k in range(3): im[...,k]=np.clip(color[k]*v+(.18*np.exp(-(d/.28)**2) if k else 0),0,1)
    I=bpy.data.images.new(name,N,N,float_buffer=True); I.pixels.foreach_set(im.ravel()); I.pack(); m=mat(name,base,0,.20,coat=1,var=.05); n=m.node_tree.nodes; p=n["Principled BSDF"]; t=n.new("ShaderNodeTexImage"); t.image=I; t.extension="EXTEND"; m.node_tree.links.new(t.outputs[0],p.inputs["Emission Color"]); p.inputs["Emission Strength"].default_value=peak; return m
LIT=glowcap("lit_command",(1,.36,.05),(.16,.045,.008),.10,.62); LITB=glowcap("lit_allow",(.03,.62,1),(.010,.07,.11),.10,.70); LITD=glowcap("lit_deny",(1,.17,.03),(.15,.025,.008),.10,.62)
def capmesh(name,w,h,r,lit,z=.0062): # a chamfered translucent cap in a thin dark skirt
    R=lambda o,zz:[V((x,y,zz)) for x,y in rrect(w-2*o,h-2*o,max(.0006,r-o))]
    a=rings("a",[R(0,.0004),R(0,z-.0022),R(.0008,z-.0014),R(.0016,z-.0014),R(.0018,z-.0026)],CAP,.0003,1); b=rings("b",[R(.0018,z-.0028),R(.0020,z-.0010),R(.0046,z+.0008),R(.0090,z+.0013),R(.0130,z+.0014)],lit,0,cap=True); bpy.context.view_layer.update(); me=join(name,[(a,I4),(b,I4)]); uv=me.uv_layers.new(name="UVMap")
    for lp in me.loops: v=me.vertices[lp.vertex_index].co; uv.data[lp.index].uv=(v.x/w+.5,v.y/h+.5)
    return me
def well(P,x,y,w,h,r=.0035): # deep dark pocket: a tall chamfered collar that stands above the cap
    M=P.at(x,y); put(obj("well",slab(w+.005,h+.005,.0005,r),BK,smooth=False),M); R=lambda o,z:[V((x,y,z)) for x,y in rrect(w+2*o,h+2*o,r+o)]; put(rings("collar",[R(.0070,0),R(.0070,.0022),R(.0052,.0050),R(.0040,.0074),R(.0030,.0078),R(.0020,.0072),R(.0012,.0004)],DK,0),M); put(rings("rim",[R(.0074,0),R(.0074,.0012),R(.0068,.0014),R(.0068,0)],ST,0),M)
def disc(name,r,m,n=96): # flat round face with a square UV
    me=bpy.data.meshes.new(name); me.from_pydata([(r*math.cos(2*math.pi*i/n),r*math.sin(2*math.pi*i/n),0) for i in range(n)],[],[tuple(range(n))]); uv=me.uv_layers.new()
    for lp in me.loops: v=me.vertices[lp.vertex_index].co; uv.data[lp.index].uv=(v.x/r/2+.5,v.y/r/2+.5)
    return obj(name,me,m)
def dialface(N,major,amber): # stand-in face: a 270 degree scale
    g=np.mgrid[0:N,0:N].astype(float); X=(g[1]+.5)/N*2-1; Y=(g[0]+.5)/N*2-1; R=np.hypot(X,Y); t=(np.degrees(np.arctan2(X,Y))+135)/270; e=lambda d,w:np.clip((w-np.abs(d))/(2/N)+.5,0,1); ins=(t>-.004)*(t<1.004); dv=lambda k:(np.abs((t*k+.5)%1-.5)/k)*math.radians(270)*R
    v=e(dv(major),.016)*(R>.68)*(R<.90)*ins+e(dv(major*5),.007)*(R>.80)*(R<.90)*ins*.7+e(R-.915,.006)*ins*.6; im=np.zeros((N,N,4),dtype=np.float32); lo=(t<.2) if amber else (t>.85); im[...,0]=np.where(lo,1.0,.45)*v+.010; im[...,1]=np.where(lo,.42,.85)*v+.022; im[...,2]=np.where(lo,.10,1.0)*v+.034; im[...,3]=1
    I=bpy.data.images.new("dialface",N,N,float_buffer=True); I.pixels.foreach_set(np.clip(im,0,1).ravel()); I.pack(); return screen("dial",I,.75)
FA,FB=dialface(512,10,True),dialface(512,5,True)
def gauge(P,name,x,y,dia,m,turn):
    M=P.at(x,y); r=dia*P.q/2; f=r*.80; k=1 if dia>60 else .66; Z=lambda p:[(a,b*k) for a,b in p]
    lathe(Z([(r+.0030,0),(r+.0030,.0018),(r+.0016,.0030),(r-.0002,.0030)]),DK,M,0,64,"flange"); lathe(Z([(r,.001),(r,.0082),(r-.0016,.0104),(r-.0040,.0108),(f+.0016,.0072),(f+.0006,.0066),(f+.0004,.0010)]),ST,M,.0005,64,"bezel",1); lathe(Z([(f+.0004,.0064),(f-.0002,.0060),(f-.0006,.0016)]),BK,M,0,64,"rehaut")
    put(disc("gauge_"+name,f,m),M@tr(0,0,.0012))
    kk=f*.86; nd=obj("needle_"+name,loft([[V((-.026*f*2,-.24*f,z)),V((.026*f*2,-.24*f,z)),V((.030*f*2,0,z)),V((.006*f,kk,z)),V((-.006*f,kk,z)),V((-.030*f*2,0,z))] for z in (.0030,.0038)]),NEED,.0002,1); put(nd,M@Matrix.Rotation(rad(turn if POSE else 0),4,"Z")); lathe([(.105*f,.0030),(.105*f,.0046),(.075*f,.0052),(.0002,.0054)],CAP,M,.0003,32,"hub")
    lathe([(f*q,.0088*k+.0004-.0024*k*q*q) for q in (1.0,.85,.65,.45,.25,.01)],LENS,M,0,64,"glass")
    for i in range(3): bolt(M@Matrix.Rotation(rad(90+120*i),4,"Z")@tr(r-.0026,0,.0098*k),.0010)
NEED=glow("needle",(1,.38,.08),(.5,.14,.03),1.6)
def lens(M,r,m): lathe([(r+.0016,0),(r+.0016,.0022),(r+.0004,.0028),(r,.0010)],ST,M,0,20,"bezel"); lathe([(r,.0012),(r*.85,.0030),(r*.5,.0040),(.0002,.0044)],m,M,0,20,"pilot")
def knurled(r0,z0,r1,z1,n,rows,m,depth): # a cone frustum cut with a diamond knurl
    c=[]
    for j in range(rows+1): t=j/rows; e=0 if j in (0,rows) else 1; c.append([V(((r0+(r1-r0)*t+(depth if (i+j)%2 else -depth)*e)*math.cos(2*math.pi*i/n),(r0+(r1-r0)*t+(depth if (i+j)%2 else -depth)*e)*math.sin(2*math.pi*i/n),z0+(z1-z0)*t)) for i in range(n)])
    return obj("knurl",loft(c,cap=False),m,smooth=False)
# left: the gauges
P=Panel(182,212,1.13,262,106)
P.sub(-88,0,88,106,.0042); gauge(P,"oxygen",-88,9,78,FA,48); P.label("oxygen",-88,-41.5)
P.sub(46,-11,174,83,.0020,SUB2); [P.groove(x,-11,.6,70) for x in (17,77)]
for x,n,t in ((-13,"battery",-60),(47,"reserve",-20),(107,"thrust",85)): gauge(P,n,x,-2,51,FB,t); P.label(n,x,-41.5,11.6)
P.sub(22,42,126,18,.0034,screws=False); [bolt(P.at(x,42),.0014) for x in (-36,80)]
for i in range(9): lens(P.at(-22+i*11,42),.0030,DIMA if i==2 else DIM)
P.sub(111,42,42,18,.0010,SUB2,screws=False); vent(P.at(111,42),34*P.q,9*P.q,11)
P.z=0
# left of the sonar: the one display
M,q=aim(485,212,1.34,.5,0); h=102*q; w=h*2.08; chin=pod(M,w,h)
put(rings("lip",hood(w,h,[(.0108,.0108,.0108,-.003,-.003,.007),(.0106,.0106,.0106,.0026,.0026,.007),(.0082,.0082,.0082,.0026,.0026,.006),(.0076,.0076,.0076,-.003,-.003,.006)]),ST,.0005),M)
put(rings("gasket",hood(w,h,[(.0080,.0080,.0080,-.003,-.003,.006),(.0074,.0074,.0074,.0012,.0012,.006),(.0056,.0056,.0056,.0014,.0014,.005),(.0050,.0050,.0050,-.003,-.003,.005)]),RB,.0004),M); put(obj("glass",slab(w+.0105,h+.0105,.006,.0045),GL,.0010,3),M@tr(0,0,-.0062))
me=bpy.data.meshes.new("scr"); me.from_pydata([(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)],[],[(0,1,2,3)]); uv=me.uv_layers.new(); [setattr(uv.data[i],"uv",p) for i,p in enumerate(((0,0),(1,0),(1,1),(0,1)))]; put(obj("screen_dive",me,screen("scrdive",W+"face_dive.png",2.0)),M@tr(0,0,.0004))
put(obj("led",slab(.007,.0018,.0007,.0008),COOL),chin@tr(-w/2+.014)); [put(obj("slot",slab(.0016,.0052,.0004,.0007),RB),chin@tr(w/2-.034-.0045*i,0,.0002)) for i in range(5)]; print("DISPLAY",[tuple(round(v) for v in project(M@V((x*w/2,y*h/2,0)))) for x,y in ((-1,-1),(1,-1),(1,1),(-1,1))])
# right of the sonar: the command keys
P=Panel(972,212,1.34,270,106); q=P.q; B=capmesh("btn",23*q,20*q,.0035,LIT)
P.sub(0,28,268,48,.0034); P.sub(-34,-26,200,50,.0016,SUB2); P.sub(102,-26,62,50,.0050)
for i,n in enumerate(("compact","rewind","diff","plan","tasks","usage","log")):
    x=-101+67.3*(i%4); P.z=.0034 if i<4 else .0016; y=17 if i<4 else -36; well(P,x,y,23*q,20*q); inst("btn_"+n,B,P.at(x,y,.0006)); P.label(n,x,y+(26.5 if i<4 else 26),12.2)
    if i not in (3,): P.groove(x+33.6,y+9,.6,40)
    for k in (-1,1): lens(P.at(x+k*24,y),.0016,DIM) if (i+k)%3==0 else bolt(P.at(x+k*24,y),.0012)
P.z=.0050; [lens(P.at(102+15*(i%3-1),-14-14*(i//3)),.0042,DIMA if i==1 else DIM) for i in range(6)]; vent(P.at(102,-42),40*q,7*q,13); P.z=0
# far right: two selectors and the lever
P=Panel(1258,212,1.13,206,106); q=P.q; P.sub(-34.5,0,136,106,.0020,SUB2); P.sub(-34.5,9,130,68,.0040,screws=False); P.sub(69,0,68,106,.0050)
for x,n,k,t in ((-69,"mode",5,60),(0,"model",4,-30)):
    P.z=.0040; M=P.at(x,8); r=18.5*q; lathe([(r+.0085,0),(r+.0085,.0020),(r+.0070,.0032),(r+.0022,.0032),(r+.0015,.0004)],DK,M,.0005,96,"skirt")
    for i in range(k): a=rad(90+120-240*i/(k-1)); put(obj("mark",box(.0052,.0013,.0006),PALE,0,smooth=False),M@Matrix.Rotation(a,4,"Z")@tr(r+.0125,0,.0002))
    parts=[(rings("a",[circ(r+.0012,.0006,72),circ(r+.0012,.0050,72),circ(r-.0004,.0062,72)],ST,.0004,1),I4),(knurled(r-.0008,.0062,r-.0030,.0230,132,8,ST,.00055),I4),(rings("b",[circ(r-.0030,.0230,72),circ(r-.0030,.0244,72),circ(r-.0050,.0262,72),circ(r-.0085,.0262,72),circ(r-.0092,.0250,72)],ST,.0004,2),I4),(rings("c",[circ(r-.0092,.0251,72),circ(r*.3,.0243,72)],CAP,0,cap=True),I4),(obj("d",box(.0026,r*.80,.0012),PALE,.0003,1),tr(0,r*.50,.0266))]; bpy.context.view_layer.update()
    inst("dial_"+n,join("dial",parts),M@Matrix.Rotation(rad(t if POSE else 0),4,"Z")); P.z=.0020; P.label(n,x,-42); lens(P.at(-34.5,34),.0026,DIMA); P.z=.0040; [bolt(P.at(xx,yy),.0014) for xx in (-95,26) for yy in (-20,38)]
P.z=.0050; M=P.at(69,8); sl,sw=70*q,15*q; put(obj("well",slab(sw,sl,.0005,.004),BK,smooth=False),M); put(rings("gate",[[V((x,y,z)) for x,y in rrect(sw+2*o,sl+2*o,.004+o)] for o,z in ((.011,0),(.011,.0032),(.0096,.0046),(.0012,.0046),(0,.0034),(0,0))],DK,.0006,2),M)
for i in range(5): # notches: steel teeth either side, a pale mark for each
    y=(-24+12*i)*q; [put(obj("tooth",box(.0060,.0022,.0016),ST,.0004,1),M@tr(s*(sw/2+.0032),y,.0050)) for s in (-1,1)]; put(obj("mark",box(.0050 if i%2==0 else .0032,.0011,.0005),PALE,0,smooth=False),M@tr(-sw/2-.0165,y,.0003))
for x in (-1,1): [bolt(M@tr(x*(sw/2+.0064),y*(sl/2+.0062),.0044),.0015) for y in (-1,1)]
piv=-.030; parts=[(rings("a",[circ(.0040,.026,24),circ(.0036,.064,24)],ST,0),I4),(rings("b",[circ(.0065,.062,32),circ(.0072,.0655,32),circ(.0072,.069,32),circ(.0062,.071,32)],ST,.0004,1),I4)]; parts.append((rings("c",[[V((x,y,z)) for x,y in rrect(21*q*k,13*q*k,.0085*k)] for k,z in ((.72,.0700),(.94,.0725),(1.0,.0775),(1.0,.0830),(.93,.0872),(.76,.0890))],CAP,.0008,2,cap=True),I4)); parts.append((obj("d",box(14*q,.0018,.0008),PALE,.0002,1),tr(0,0,.0892))); bpy.context.view_layer.update()
inst("lever_effort",join("lever",parts),M@tr(0,0,piv)@Matrix.Rotation(rad(-13 if POSE else 0),4,"X")); P.label("effort",69,-42)
P.z=.0040; P.groove(-34.5,4,.7,54); P.z=0
# on the desktop right of the sonar: fast mode and the guarded stop
P=Tier(22.6,70,56); q=P.q; P.sub(0,0,66,52,.0022,SUB2)
M=P.at(0,-12); lathe([(.0165,0),(.0165,.0030),(.0150,.0042),(.0125,.0042)],DK,M,.0005,48,"skirt"); lathe([(.0125,.001),(.0125,.0075),(.0112,.0088),(.0080,.0088),(.0070,.0060)],ST,M,.0005,6,"nut"); lathe([(.0088,.0088),(.0088,.0104),(.0060,.0112),(.0050,.0085)],ST,M,.0004,40,"bush")
parts=[(rings("a",[circ(.0034,.004,24),circ(.0036,.013,24),circ(.0054,.025,24),circ(.0060,.029,24),circ(.0052,.0322,24),circ(.0028,.0338,24)],ST,0,cap=True),I4)]; inst("sw_fast",join("toggle",parts),M@Matrix.Rotation(rad(-24 if POSE else 0),4,"X")); P.label("fast",0,15); [lens(P.at(x,-14),.0024,m) for x,m in ((-22,DIM),(22,DIMA))]
P=Tier(29.2,70,56); q=P.q; P.sub(0,0,66,52,.0022); M=P.at(0,-10); s=.0140; lathe([(s+.0060,0),(s+.0060,.0028),(s+.0045,.0040),(s+.0012,.0040),(s+.0006,.0005)],ST,M,.0005,72,"collar"); parts=[(rings("a",[circ(s,.0006,64),circ(s,.0090,64),circ(s-.0022,.0112,64),circ(s-.0060,.0112,64),circ(s-.0072,.0104,64),circ(.0004,.0098,64)],RED,.0004,2,cap=True),I4)]; bpy.context.view_layer.update(); inst("btn_stop",join("stop",parts),M)
gw,gh,gz=.047,.038,.0185; H=M@tr(0,gh/2+.0015,.0045) # the guard: a clear lid with a steel hinge along its top edge; its origin is the hinge axis
R=lambda k,z:[V((x,y-gh/2-.0015,z)) for x,y in rrect(gw-2*k,gh-2*k,.005)]; parts=[(rings("a",[R(0,-.0030),R(0,gz-.0075),R(.0022,gz-.0045)],GUARD,.0008,2,cap=False),I4),(obj("t",loft([R(.0022,gz-.0045)[::1],R(.0024,gz-.0043)]),GUARD),I4),(rings("rim",[R(-.0006,-.0030),R(-.0006,-.0012),R(.0006,-.0012),R(.0006,-.0030)],ST,.0002,1),I4),(rings("edge",[R(.0004,gz-.0070),R(.0020,gz-.0042),R(.0036,gz-.0038),R(.0036,gz-.0046)],EDGE,.0003,1),I4),(rings("pin",[[V((x,.0030*math.cos(a),.0030*math.sin(a))) for a in [2*math.pi*i/16 for i in range(16)]] for x in (-gw*.42,gw*.42)],ST,.0005,1,cap=True),I4)]; bpy.context.view_layer.update(); inst("guard_stop",join("guard",parts),H)
for x in (-1,1): put(obj("lug",slab(.0050,.0090,.0085,.002),ST,.0006,2),H@tr(x*(gw*.42+.0032),0,-.0045))
P.label("stop",0,15.5)
N=1024; g=np.mgrid[0:N,0:N].astype(float); X=(g[1]/N*2-1); Y=(g[0]/N*2-1); R=np.hypot(X,Y); T=np.arctan2(Y,X); px=2/N
ring=sum(np.clip(1-np.abs(R-q)/(px*1.6),0,1) for q in (.24,.48,.72,.94)); tk=(np.abs((T/(2*np.pi)*72)%1-.5)>.46)*(R>.955)*(R<.985); maj=(np.abs((T/(2*np.pi)*12)%1-.5)>.485)*(R>.24)*(R<.94)*.35; sw=((T-1.1)/(2*np.pi))%1; tail=np.exp(-(1-sw)*7)*(R<.94); rng=np.random.default_rng(3); no=rng.random((64,64)); no=np.kron(no,np.ones((16,16))); terr=(np.sin(X*7+np.sin(Y*5)*2)+np.sin(Y*9+X*4))*.25+.5
v=ring*.55+tk*.6+maj+tail*(.18+.35*terr*no); im=np.zeros((N,N,4),dtype=np.float32); im[...,0]=v*.25; im[...,1]=v*.80; im[...,2]=v*.78; im[...,3]=1
for bx,by,c in ((.35,.38,(1,.6,.22)),(-.42,.20,(1,.6,.22)),(.12,-.45,(1,.6,.22)),(-.25,-.55,(.4,1,.9)),(0,0,(1,1,1))):
    d=np.hypot(X-bx,Y-by); k=np.clip(1-d/.022,0,1)**.5+np.exp(-(d/.05)**2)*.35
    for j in range(3): im[...,j]+=k*c[j]
im=np.clip(im,0,1); I=bpy.data.images.new("sonar",N,N,float_buffer=True); I.pixels.foreach_set(im.ravel()); I.pack()
RS=.118; c=unproject(720,193,1.185); M=SONAR=frame(c,CAM-c,V((1,0,0))); print("SONAR z",round(c.z,3),"px",[round(project(M@V((0,s*(RS+.034),-.02)))[1]) for s in (-1,1)],"lowest",round((M@V((0,-RS-.034,-.05))).z,3))
lathe([(RS-.0005,-.020),(RS+.0002,.0035),(RS+.0025,.0068),(RS+.0040,.0072),(RS+.0125,.0052),(RS+.0140,.0036),(RS+.0145,-.004)],ST,M,.0006,128)
put(knurled(RS+.0162,.0066,RS+.0274,-.0079,360,8,ST,.0007),M); lathe([(RS+.0145,.0020),(RS+.0152,.0066),(RS+.0163,.0066)],ST,M,0,128); lathe([(RS+.0272,-.0078),(RS+.0282,-.0088),(RS+.0284,-.016)],ST,M,.0003,128)
lathe([(RS+.0284,-.0128),(RS+.0302,-.0128)],HALO,M,0,128)
lathe([(RS+.0300,-.018),(RS+.0302,-.0105),(RS+.0318,-.0090),(RS+.0335,-.0105),(RS+.0340,-.014),(RS+.0340,-.044),(RS+.0310,-.050),(RS+.0310,-.056),(RS+.0335,-.060),(RS+.0320,-.082),(RS+.010,-.125),(RS-.040,-.165),(.02,-.17)],SH,M,.0012,112,"drum",1)
wash(M@tr(0,RS+.060,.085)@Matrix.Rotation(rad(-62),4,"X"),.24,.03,WASH*.10)
def ticks(name,every,skip,r0,r1,wd,m):
    vs=[];fs=[]
    for i in range(0,360,every):
        if skip and i%skip==0: continue
        a=rad(i); rd=V((math.cos(a),math.sin(a),0)); tn=V((-math.sin(a),math.cos(a),0)); z=lambda r:.0072-(r-.0040)*.002/.0085+.00018; k=len(vs); vs+=[rd*(RS+r)+tn*q*wd+V((0,0,z(r))) for r,q in ((r0,-1),(r1,-1),(r1,1),(r0,1))]; fs.append((k,k+1,k+2,k+3))
    me=bpy.data.meshes.new(name); me.from_pydata(vs,[],fs); put(obj(name,me,m),M)
ticks("ticks",2,10,.0085,.0115,.00022,BK); ticks("ticks",10,30,.0065,.0118,.00035,BK); ticks("ticks",30,0,.0052,.0120,.00060,PALE)
# cradle: hugs the lower half of the drum and flares out to the desk
cr=[]; K=56
for i in range(K+1):
    a=rad(188+164*i/K); rd=V((math.cos(a),math.sin(a),0)); f=lambda r,z:M@(rd*r+V((0,0,z))); R0=RS+.0345; lipf=f(R0+.010,-.022); foot=V((lipf.x*1.10+.008*rd.x,lipf.y-.026*abs(rd.y)-.010,DZ+.0005)); ring=[f(R0,-.085),f(R0,-.024),f(R0+.003,-.020),lipf]
    for t in (.2,.4,.6,.8,1): s=1-(1-t)**2.1; ring.append(V((lipf.x+(foot.x-lipf.x)*t**2.0,lipf.y+(foot.y-lipf.y)*t**2.0,lipf.z+(foot.z-lipf.z)*s)))
    ring+=[V((foot.x,foot.y+.002,DZ-.004)),V((lipf.x*1.05,c.y+.115,DZ-.004)),V((lipf.x*1.02,c.y+.10,max(DZ,min(lipf.z-.01,DZ+.05))))]; cr.append(ring)
obj("cradle",loft(cr),AP,.0025,3)
n=128; rng_=[]; bm=bmesh.new(); uvl=bm.loops.layers.uv.new(); prev=None
for q in [i/14 for i in range(15)]:
    r=RS*.9995*q; z=-.040+.0385*(q*q); ringv=[bm.verts.new((r*math.cos(2*math.pi*i/n),r*math.sin(2*math.pi*i/n),z)) for i in range(n)] if q>0 else [bm.verts.new((0,0,z))]
    if prev:
        for i in range(n): bm.faces.new((prev[0],ringv[i],ringv[(i+1)%n]) if len(prev)==1 else (prev[i],ringv[i],ringv[(i+1)%n],prev[(i+1)%n]))
    prev=ringv
for f in bm.faces:
    for lp in f.loops: lp[uvl].uv=(lp.vert.co.x/RS/2+.5,lp.vert.co.y/RS/2+.5)
me=bpy.data.meshes.new("dish"); bm.to_mesh(me); bm.free(); o=obj("sonar_dish",me,screen("sonar",I,3.0)); o.matrix_world=M
lathe([(RS*q,.0125-.0095*q*q) for q in [i/7 for i in range(7,0,-1)]]+[(.0004,.0125)],LENS,M,0,96,"sonar_lens")
# the two approval keys, each on its own small wedge beside the drum
for s,n,m in ((-1,"deny",LITD),(1,"allow",LITB)):
    P=Tier(s*15.8,72,56); q=P.q; P.sub(0,0,68,52,.0022); well(P,0,-9,34*q,18*q); inst("key_"+n,capmesh("key",34*q,18*q,.0035,m),P.at(0,-9,.0006)); P.label(n,0,15); [bolt(P.at(x,-9),.0015) for x in (-28,28)]
# left of them, two capped connectors let into the desktop
P=Tier(-25.9,142,56); q=P.q; P.sub(-22,0,92,52,.0022,SUB2); P.sub(49,0,40,52,.0036); P.z=.0022
for x in (-44,0): M=P.at(x,0); r=.0185; lathe([(r+.0050,0),(r+.0050,.0030),(r+.0036,.0042),(r,.0042)],DK,M,.0005,64,"flange"); lathe([(r,.002),(r,.0080),(r-.0012,.0094),(r-.0030,.0094),(r-.0034,.0030)],ST,M,.0004,64,"shell"); put(knurled(r-.0036,.0040,r-.0050,.0130,96,5,ST,.0005),M); lathe([(r-.0050,.0130),(r-.0066,.0146),(r-.0100,.0146),(r-.0108,.0136),(.0004,.0136)],CAP,M,.0004,64,"cover"); [bolt(M@Matrix.Rotation(rad(45+90*i),4,"Z")@tr(r+.0032,0,.0036),.0011) for i in range(4)]
P.z=.0036
for i in range(6): lens(P.at(49+11*(i%2*2-1)*.8,14-14*(i//2)),.0036,DIMA if i==4 else DIM)
# the window's reflection in the lens: a soft crescent painted on sonar_lens (square UV), added over the dish, so it survives the bake
N_=512; g=(np.mgrid[0:N_,0:N_]+.5)/N_*2-1; r_=np.hypot(g[1],g[0]); t_=np.degrees(np.arctan2(g[0],g[1])); st=lambda x,a,b:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1)); off=np.hypot(g[1]-.16,g[0]+.20)
cres=st(r_,.95,.86)*st(off,.74,1.02)*st(np.abs(t_-124),52,14)+.35*st(r_,.985,.955)*st(r_,.90,.95)*st(np.abs(t_+52),34,6); im=np.ones((N_,N_,4),dtype=np.float32)
for k,c_ in enumerate((.42,.80,1.0)): im[...,k]=cres*c_
I=bpy.data.images.new("lens_glint",N_,N_,float_buffer=True); I.pixels.foreach_set(np.clip(im,0,1).ravel()); I.pack(); LG=LENS.copy(); LG.name="lens_sonar"; n=LG.node_tree.nodes; l=LG.node_tree.links; o_=[x for x in n if x.type=="OUTPUT_MATERIAL"][0]; mx=o_.inputs[0].links[0].from_socket; ti=n.new("ShaderNodeTexImage"); ti.image=I; ti.extension="EXTEND"; em=n.new("ShaderNodeEmission"); em.inputs["Strength"].default_value=.30; ad=n.new("ShaderNodeAddShader"); l.new(ti.outputs[0],em.inputs[0]); l.new(mx,ad.inputs[0]); l.new(em.outputs[0],ad.inputs[1]); l.new(ad.outputs[0],o_.inputs[0])
me=bpy.data.objects["sonar_lens"].data; me.materials[0]=LG; uv=me.uv_layers.new()
for lp in me.loops: v=me.vertices[lp.vertex_index].co; uv.data[lp.index].uv=(v.x/RS/2+.5,v.y/RS/2+.5)
housing(PODS[:2]); housing(PODS[2:])
