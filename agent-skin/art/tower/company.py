# What keeps the mage company: six metal knights, the staff and its gem, the mode ring, brazier and bellows, the cat, the key rack, the duck idol, the scrying bowl.
# While modelling, "co=minions,cat" on the command line builds only those. Small things are drawn in millimetres (figures) or centimetres (the rest) and scaled by put().
from kit import *
import sys, numpy as np
_co=[a[3:].split(",") for a in sys.argv if a.startswith("co=")]; want=lambda k: not _co or k in _co[0]
pi=math.pi; R=random.Random(11)
def lerp(a,b,t): return a+(b-a)*t
def sstep(a,b,x): t=min(1,max(0,(x-a)/(b-a))); return t*t*(3-2*t)
def aim(z,x=None):  # rotation whose Z looks along z
    z=V(z).normalized(); q=V(x) if x is not None else (V((1,0,0)) if abs(z.x)<.9 else V((0,1,0))); y=z.cross(q).normalized(); x=y.cross(z); return Matrix((x,y,z)).transposed()
def place(at,rot=None): return Matrix.Translation(V(at))@(rot.to_4x4() if rot is not None else Matrix())
# ---------------------------------------------------------------- shapes as (points, faces), collected by a Part into one object
def grid(rows,cu=False,caps=(False,False)):
    n=len(rows[0]); P=[p for r in rows for p in r]; F=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(rows)-1) for i in range(n if cu else n-1)]
    if caps[0]: F.append(tuple(range(n))[::-1])
    if caps[1]: F.append(tuple((len(rows)-1)*n+i for i in range(n)))
    return P,F
Q=1.0  # share of the sides that round things get; lowered for the figures
def rev(prof,n=24,sx=1,sy=1,mod=None,caps=(True,True),M=None):  # lathe round Z: [(radius,z)..]; mod(angle,x,y,z) bends it. Angle 0 looks to -Y
    rows=[]; n=max(5,round(n*Q)) if n>8 else n
    for r,z in prof:
        row=[]
        for i in range(n): a=2*pi*i/n; p=(r*sx*math.sin(a),-r*sy*math.cos(a),z); row.append(V(mod(a,*p) if mod else p))
        rows.append(row)
    P,F=grid(rows,True,caps); return ([M@p for p in P] if M else P),F
def shell(f,U,W,th,hole=None,cu=False):  # a plate f(u,w) with thickness th inwards; faces where hole(u,w) is true are left out
    nu,nw=len(U),len(W); O=[[V(f(u,w)) for u in U] for w in W]; C=sum((p for r in O for p in r),V())/(nu*nw); I=[]
    for j in range(nw):
        row=[]
        for i in range(nu):
            a=O[j][(i+1)%nu if cu else min(i+1,nu-1)]-O[j][(i-1)%nu if cu else max(i-1,0)]; b=O[min(j+1,nw-1)][i]-O[max(j-1,0)][i]; k=a.cross(b); row.append(k.normalized() if k.length>1e-12 else V((0,0,1)))
        I.append(row)
    s=sum((I[j][i].dot(O[j][i]-C) for j in range(nw) for i in range(nu))); s=1 if s>=0 else -1; P=[p for r in O for p in r]+[O[j][i]-I[j][i]*s*th for j in range(nw) for i in range(nu)]; F=[]; E={}; N_=nu*nw
    for j in range(nw-1):
        for i in range(nu if cu else nu-1):
            u=(U[i]+(U[i+1] if i+1<nu else U[0]+2*pi))/2
            if hole and hole(u,(W[j]+W[j+1])/2): continue
            q=(j*nu+i,j*nu+(i+1)%nu,(j+1)*nu+(i+1)%nu,(j+1)*nu+i); F.append(q); F.append(tuple(k+N_ for k in q[::-1]))
            for a,b in zip(q,q[1:]+q[:1]): E[(a,b)]=E.get((a,b),0)+1
    for a,b in E:
        if (b,a) not in E: F.append((b,a,a+N_,b+N_))
    return P,F
def spline(pts,n):  # Catmull-Rom through pts
    n=max(3,round(n*Q)); pts=[V(p) for p in pts]; q=[pts[0]*2-pts[1]]+pts+[pts[-1]*2-pts[-2]]; out=[]; m=len(pts)-1
    for i in range(n+1):
        t=i/n*m; k=min(int(t),m-1); t-=k; a,b,c,d=q[k:k+4]; out.append(((b*2)+(c-a)*t+(a*2-b*5+c*4-d)*t*t+(b*3-a-c*3+d)*t**3)/2)
    return out
def sweep(path,r,n=8,flat=1,up=None,caps=True,twist=0,sec=None):  # tube without twist; r number or function of 0..1; sec: own section [(x,y)..]
    P=[V(p) for p in path]; n=max(4,round(n*Q)); m=len(P); rows=[]; a=None
    for i,p in enumerate(P):
        d=(P[min(i+1,m-1)]-P[max(i-1,0)]).normalized()
        if a is None: a=d.cross(V(up) if up else (V((0,0,1)) if abs(d.z)<.9 else V((1,0,0)))).normalized()
        a=(a-d*a.dot(d)).normalized(); b=d.cross(a); q=r(i/(m-1)) if callable(r) else r; w=twist*i/(m-1); S=sec or [(math.cos(2*pi*k/n),math.sin(2*pi*k/n)) for k in range(n)]; c,s=math.cos(w),math.sin(w)
        rows.append([p+a*((x*c-y*s)*q)+b*((x*s+y*c)*q*flat) for x,y in S])
    return grid(rows,True,(caps,caps))
def limb(a,b,prof,n=14,flat=1,x=None): a,b=V(a),V(b); L=(b-a).length; return rev([(r,t*L) for t,r in prof],n,1,flat,M=place(a,aim(b-a,x)))  # turned shape along a bone
def ball(c,r,n=10,m=6,rot=None): r=(r,)*3 if isinstance(r,(int,float)) else r; return rev([(math.sin(pi*max(.02,min(.98,j/m))),-math.cos(pi*j/m)) for j in range(m+1)],n,M=place(c,rot)@Matrix.Diagonal((*r,1)))
def rivet(p,k,r=.42): return rev([(r,-.1*r),(r*.86,r*.42),(r*.4,r*.72)],7,caps=(False,True),M=place(p,aim(k)))
def slab(c,s,rot=None,ch=.18):  # box with its edges cut
    x,y,z=[q/2 for q in s]; h=min(s)*ch; ring=lambda a,b: [(-a+h,-b),(a-h,-b),(a,-b+h),(a,b-h),(a-h,b),(-a+h,b),(-a,b-h),(-a,-b+h)]; M=place(c,rot)
    P,F=grid([[M@V((p,q,t)) for p,q in ring(x-k,y-k)] for t,k in((-z,h),(-z+h,0),(z-h,0),(z,h))],True,(True,True)); return P,F
def move(g,M): return [M@V(p) for p in g[0]],g[1]
class Part:
    def __init__(s): s.P=[]; s.F=[]; s.K=[]; s.M=[]
    def add(s,g,m,M=None):
        k=len(s.P); s.P+=[M@V(p) for p in g[0]] if M else [V(p) for p in g[0]]
        if m not in s.M: s.M.append(m)
        s.F+=[tuple(i+k for i in f) for f in g[1]]; s.K+=[s.M.index(m)]*len(g[1]); return s
    def put(s,name,origin=(0,0,0),scale=.001,parent=None,at=None,rot=None,sharp=38,thin=1):  # origin: joint, in drawing units. The object is placed at `at`, or where its origin was drawn under the parent
        o0=V(origin); me=bpy.data.meshes.new(name); me.from_pydata([(p-o0)*scale for p in s.P],[],s.F); [me.materials.append(m) for m in s.M]; me.polygons.foreach_set("material_index",s.K); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
        me.polygons.foreach_set("use_smooth",[True]*len(me.polygons)); me.set_sharp_from_angle(angle=rad(sharp)); o=bpy.data.objects.new(name,me); col.objects.link(o)
        if thin<1 and len(me.polygons)>150: d=o.modifiers.new("thin","DECIMATE"); d.ratio=thin; d.use_collapse_triangulate=True
        if parent: o.parent=parent
        base=(o0-V(parent.get("o0",(0,0,0))))*scale if parent else V(); o.location=V(at) if at is not None else base; o["o0"]=tuple(o0)
        if rot is not None: o.rotation_euler=rot
        return o
# ---------------------------------------------------------------- metals for small castings: everything of kit.metal, at the scale of a figure 7 cm tall
def cast(name,color,rough=.36,hammer=0,k=1.0,rust=None,bright=1.7):
    n=N(name); a=n.noise(130*k,8,.68); b=n.noise(420*k,5,.65); f=n.noise(1900*k,2,.5); c=n.mix(n.ramp(a,(.35,.0),(.68,.75)),color,tuple(x*.42 for x in color)); cv=n.cavity(.0035/k)
    if rust: c=n.mix(n.ramp(b,(.54,0),(.68,.75)),c,rust)
    c=n.mix(cv,(.010,.008,.006),c); e=n.edges(.00045/k,.03,.30); c=n.mix(e,c,tuple(min(.95,x*bright+.04) for x in color)); r=n.mix(e,n.ramp(b,(.32,min(1,rough+.24)),(.7,rough)),rough*.62); nb=n.bump(f,.10,.00012/k,n.bump(b,.30,.00022/k))
    if hammer: v=n.add("TexVoronoi",feature="SMOOTH_F1"); v.inputs["Scale"].default_value=hammer; n.link(n.co,v.inputs["Vector"]); nb=n.bump(v.outputs["Distance"],.55,.0007/k,nb)
    return n.done(c,r,n.ramp(cv,(0,.45),(.5,1)),nb)
STEEL=cast("knight_steel",(.50,.49,.47),.33,560); DARK=cast("knight_iron",(.20,.20,.21),.40,480,rust=(.10,.045,.02)); BRONZE=cast("knight_bronze",(.47,.28,.125),.34,520,rust=(.075,.105,.07)); TRIM=cast("knight_brass",(.66,.44,.17),.28); MAIL=cast("knight_mail",(.20,.20,.205),.42)
STRAP=leather("strap",(.075,.032,.016)); 
def wool(name,color):  # cloth for a figure: fine weave, faded folds
    n=N(name); a=n.noise(60,7,.7); w=n.noise(2600,2,.5); c=n.mix(n.ramp(a,(.3,.55),(.7,0)),color,tuple(x*.4 for x in color)); c=n.mix(n.edges(.0008,.05,.4),c,tuple(x*2.1+.02 for x in color)); c=n.mix(n.cavity(.006),tuple(x*.25 for x in color),c); return n.done(c,.88,0,n.bump(w,.4,.0002,n.bump(a,.3,.001)),**{"Sheen Weight":.3,"Sheen Roughness":.5})
RED=wool("madder",(.27,.026,.018)); BLUE=wool("woad",(.045,.080,.14)); PAINT=wool("shield_paint",(.24,.020,.014)); VOID=emit("void",(0,0,0),0); 
def mail_bump(m):  # small links over the dark steel
    t=m.node_tree; b=t.nodes.new("ShaderNodeBump"); v=t.nodes.new("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value=1150; v.inputs["Randomness"].default_value=.25; c=t.nodes.new("ShaderNodeTexCoord"); t.links.new(c.outputs["Object"],v.inputs["Vector"]); t.links.new(v.outputs["Distance"],b.inputs["Height"]); b.inputs["Strength"].default_value=1; b.inputs["Distance"].default_value=.0007; p=t.nodes["Principled BSDF"]; old=p.inputs["Normal"].links[0].from_socket; t.links.new(old,b.inputs["Normal"]); t.links.new(b.outputs[0],p.inputs["Normal"])
mail_bump(MAIL)
def ember(name,power=9,z=0.,gap=2.6):  # a coal inside the helmet: hottest where the eyes are
    n=N(name); s=n.add("SeparateXYZ"); n.link(n.co,s.inputs[0]); ab=n.add("Math",operation="ABSOLUTE"); n.link(s.outputs[0],ab.inputs[0]); cx=n.add("CombineXYZ"); n.link(ab.outputs[0],cx.inputs[0]); n.link(s.outputs[2],cx.inputs[2]); d=n.add("VectorMath",operation="DISTANCE"); d.inputs[1].default_value=(gap*.001,0,z*.001); n.link(cx.outputs[0],d.inputs[0]); q=n.add("Math",operation="MULTIPLY"); q.inputs[1].default_value=140; n.link(d.outputs["Value"],q.inputs[0]); c=n.ramp(q.outputs[0],(.0,(1,.36,.055)),(.13,(1,.20,.022)),(.27,(.22,.020,.002)),(.6,(.035,.002,0)))
    return n.done((0,0,0),1,0,None,**{"Emission Color":c,"Emission Strength":power})
# ================================================================ the knights. Millimetres, feet at z 0, looking to -Y. Their right hand is at -X
def lathe_body(rows,n=28,keel=0,caps=(True,True)):  # rows: (z, half width, depth front, depth back)
    out=[]
    for z,rx,rf,rb in rows: out.append([V((rx*math.copysign(abs(math.sin(a))**.92,math.sin(a)),-(rf+keel*max(0,math.cos(a))**14)*math.cos(a) if math.cos(a)>0 else -rb*math.cos(a),z)) for a in [2*pi*i/n for i in range(n)]])
    return grid(out,True,caps)
def band(z0,z1,a,b,th=.5,n=28,dip=0,sx=1,sy=.82):  # a hoop of plate, wider below, with a rolled lower edge
    m=(lambda t,x,y,z: (x,y,z-dip*max(0,math.cos(t))**3)) if dip else None; return rev([(a-th,z0),(a,z0-.05),(lerp(a,b,.6),lerp(z0,z1,.6)),(b,z1+.7),(b+.38,z1+.45),(b+.42,z1+.1),(b+.05,z1-.1),(b-th,z1+.2),(a-th,z0)],n,sx,sy,m,(False,False))
def leg(s,hip,knee,ank,yaw,m,trim,wide=1):
    L=Part(); hip,knee,ank=V(hip),V(knee),V(ank); f=place((0,0,0)); d=(knee-hip).normalized()
    L.add(limb(hip+d*-1,knee,[(0,3.6*wide),(.2,4.3*wide),(.55,4.1*wide),(.86,3.3*wide),(1,3.0*wide)],16,1.04),m); L.add(limb(hip.lerp(knee,.45),hip.lerp(knee,.72),[(0,3.9*wide),(.05,4.35*wide),(.7,4.0*wide),(.95,3.95*wide),(1,3.5*wide)],16,1.04),m)
    k=knee+V((0,-1.1,0)); L.add(ball(k,(3.5*wide,3.3,3.5),14,8),m); L.add(ball(k+V((s*2.6,.8,0)),(1.3,2.7,3.0),12,6),trim); L.add(ball(k+V((0,-3.0,0)),(.8,.6,2.2),8,5),trim)
    for q,t in((-2.6,3.7),(2.7,3.8)): L.add(limb(k+V((0,.6,q-.9)),k+V((0,.6,q+.9)),[(0,t*wide-.7),(.1,t*wide),(.9,t*wide),(1,t*wide-.7)],16),m)
    L.add(limb(knee+V((0,0,-2.5)),ank,[(0,2.9*wide),(.1,3.35*wide),(.42,3.75*wide),(.75,2.75*wide),(.92,2.6*wide),(.96,3.0*wide),(1,2.6*wide)],16,1.1),m); L.add(sweep([knee+V((0,-3.5,-3)),knee.lerp(ank,.6)+V((0,-3.6,0)),ank+V((0,-2.5,.6))],.36,6),trim)
    T=place((ank.x,ank.y,0),Euler((0,0,yaw)).to_matrix())  # the steel shoe, in overlapping steps
    for y0,y1,w0,w1,h0,h1 in((3.4,.2,2.5,3.1,4.6,5.2),(1.0,-2.4,3.35,3.3,5.0,4.2),(-1.6,-4.8,3.45,3.2,4.0,3.1),(-4.1,-7.0,3.3,2.7,2.95,2.2),(-6.3,-10.6,2.8,.5,2.1,.7)):
        rows=[]
        for q in(0,.03,.35,.7,.97,1): y=lerp(y0,y1,q); w=lerp(w0,w1,q)*(.92 if q in(0,1) else 1); h=lerp(h0,h1,q)*(.9 if q in(0,1) else 1); rows.append([V((w*math.cos(a)*(1.08 if math.sin(a)<.3 else 1),y,max(0,h*math.sin(a)**.8))) for a in [pi*i/12 for i in range(13)]])
        L.add(grid(rows,True,(True,True)),m,T)
    L.add(slab((0,-1.2,.3),(5.6,8.4,.6)),STRAP,T); return L
def fist(A,h,d,b,m,r=1.0):  # a steel hand closed round a rod through h along d; b: from the rod to the palm
    h,d=V(h),V(d).normalized(); b=(V(b)-d*V(b).dot(d)).normalized(); c=d.cross(b); A.add(slab(h+b*(r+1.15),(4.4,2.5,5.6),aim(d,c),.3),m); A.add(slab(h+b*(r+2.2),(3.6,1.0,4.6),aim(d,c),.4),m)
    for k in range(4): z=(k-1.5)*1.34; q=[h+d*z+(b*math.cos(t)+c*math.sin(t))*(r+.85) for t in [lerp(.7,4.5,i/7) for i in range(8)]]; A.add(sweep(q,lambda t:.80-.18*t,6),m); A.add(ball(q[1]+(q[1]-h-d*z).normalized()*.35,.72,6,4),m)
    q=[h+d*2.2+(b*math.cos(t)-c*math.sin(t))*(r+.9)+d*(.9*i/5) for i,t in enumerate([lerp(.5,2.7,i/5) for i in range(6)])]; A.add(sweep(q,lambda t:.95-.25*t,6),m)
def arm(S,E,H,d,b,m,trim,size=1,grip=1.0,pad=1.0,hand=True):  # shoulder, elbow, the rod in the hand, its direction, palm side
    A=Part(); S,E,H=V(S),V(E),V(H); s=1 if S.x>0 else -1; bb=V(b); dd=V(d).normalized(); bb=(bb-dd*bb.dot(dd)).normalized(); W=H+bb*(grip+2.6) if hand else H; k=size
    A.add(limb(S,E,[(0,2.7*k),(.3,3.0*k),(.8,2.6*k),(1,2.4*k)],12),MAIL); A.add(limb(S.lerp(E,.38),S.lerp(E,.86),[(0,2.6*k),(.05,3.2*k),(.8,3.0*k),(.93,3.3*k),(1,2.8*k)],14),m)
    out=((E-S).normalized()*-.35+V((s*.55,-.05,.72))).normalized(); q=aim(out,(0,1,0)); p=pad*k
    for j,(rr,off,hh) in enumerate(((5.9,-3.6,1.9),(5.7,-2.0,2.2),(5.3,-.4,4.3))):  # three plates over the shoulder, the top one domed
        prof=[(rr*p-.55,off),(rr*p+.18,off-.12),(rr*p+.22,off+.25),(rr*p-.1,off+.6)]+([(rr*p*math.cos(t),off+.6+hh*math.sin(t)) for t in(.25,.6,.95,1.25,1.5)] if j==2 else [(rr*p-.55,off+hh)]); A.add(rev(prof,20,1.0,1.02,caps=(False,j==2),M=place(S+V((s*.6,0,.2)),q)),m)
    A.add(rivet(S+V((s*.6,0,.2))+out*(4.4),out,.95),trim)
    a=(E-S).normalized(); e=(W-E).normalized(); o=(a-e); o=o.normalized() if o.length>.1 else V((0,1,0)); A.add(ball(E,(2.9*k,2.9*k,3.0*k),12,7),m); A.add(ball(E+o*1.5,(2.0*k,2.0*k,1.7*k),10,6,aim(o)),m); A.add(rivet(E+o*3.0*k,o,.6),trim)
    n=a.cross(e); n=n.normalized() if n.length>.1 else V((s,0,0)); n=n if n.x*s>0 else -n; A.add(rev([(2.3*k,.1),(2.4*k,.5),(1.5*k,.95),(1.1*k,.8),(.3,1.1)],12,M=place(E+n*2.1*k,aim(n))),trim)
    A.add(limb(E,W,[(.1,2.3*k),(.18,2.7*k),(.5,2.75*k),(.8,2.2*k),(1,1.9*k)],14),m); A.add(limb(E.lerp(W,.48),W,[(0,2.9*k),(.02,3.75*k),(.10,3.8*k),(.55,2.85*k),(1,2.3*k)],14),m); A.add(limb(E.lerp(W,.485),E.lerp(W,.545),[(0,3.6*k),(.2,4.05*k),(.8,4.0*k),(1,3.4*k)],14),trim)
    if hand: fist(A,H,d,b,m,grip)
    return A
def torso(m,trim,w=1,keel=1.0,skirt=3,mailskirt=True):
    B=Part(); B.add(lathe_body([(33,6.6*w,5.4,5.2),(35.4,7.2*w,5.9,5.3),(35.9,7.5*w,6.2,5.6),(38.5,7.9*w,6.9,5.7),(42.5,9.2*w,8.2,6.3),(46.5,9.9*w,8.4,6.8),(50,9.4*w,7.2,6.7),(52.6,7.2*w,5.4,5.7),(54.2,4.4,4.0,4.2)],32,keel),m)
    B.add(rev([(4.6,51.6),(5.9*w,51.9),(6.0*w,52.5),(5.0,53.6),(4.5,56.2),(4.75,56.8),(4.2,56.9),(4.0,55)],22,1,.95),m)  # gorget
    for a in(-1,1): B.add(sweep(spline([(a*7.8*w,-4.2,50.6),(a*6.9*w,-6.6,47.5),(a*6.6*w,-7.1,44),(a*6.9*w,-6.3,40)],10),.42,6),trim)
    B.add(sweep(spline([(-6.6*w,-5.0,51.2),(-3.2*w,-7.0,50.3),(0,-7.8-keel*.8,49.6),(3.2*w,-7.0,50.3),(6.6*w,-5.0,51.2)],14),.5,6),trim)
    for i in range(skirt): z=35.4-i*2.7; B.add(band(z,z-3.5,7.3*w+i*1.0,8.3*w+i*1.05,.5,30,.7+.25*i,1,.86),m); [B.add(rivet((x*(8.35*w+i*1.05)*.985,-.02,z-2.1),(x,0,.1),.5),trim) for x in(-1,1)]
    if mailskirt: B.add(rev([(7*w,32),(9.9*w,28),(10.6*w,24.4),(10.2*w,24.2),(8.5*w,28)],30,1,.86,lambda a,x,y,z:(x,y,z+.45*math.sin(a*9)*(z<26)),(False,False)),MAIL)
    B.add(rev([(7.3*w,36.7),(7.9*w,36.6),(8.0*w,35.0),(7.4*w,34.8)],28,1,.86,caps=(False,False)),STRAP); B.add(slab((1.2,-7.0,35.7),(3.0,.9,2.6),ch=.25),trim); B.add(slab((1.2,-7.35,35.7),(1.6,.7,1.2)),STRAP)
    for a in(-.42,.42,2.6,3.7): B.add(rivet((7.95*w*math.sin(a),-7.95*w*.86*math.cos(a),35.8),(math.sin(a),-math.cos(a),0),.42),trim)
    return B
def helmskin(rows):  # smooth surface from rows (z,half width,front,back); f(angle,row number)
    q=[V((r[1],r[2],r[3])) for r in rows]; zs=[r[0] for r in rows]
    def f(a,w): k=min(int(w),len(rows)-2); t=w-k; r=q[k].lerp(q[k+1],t); c=math.cos(a); return (r.x*math.sin(a),-(r.y if c>0 else r.z)*c,lerp(zs[k],zs[k+1],t))
    return f
def helm(H,rows,m,slit,holes=(),n=30,th=.55):  # slit: (row index from,to,angle from,to): cut on both sides of the nose
    U=sorted(set([2*pi*i/n for i in range(n)]+[s*q%(2*pi) for s in(1,-1) for q in slit[2:4]]+[s*q%(2*pi) for h in holes for s in(1,-1) for q in h[2:4]])); W=sorted(set(list(range(len(rows)))+list(slit[:2])+[q for h in holes for q in h[:2]]))
    def hole(u,w):
        u=u%(2*pi); u=min(u,2*pi-u); return any(a<w<b and c<u<d for a,b,c,d in(slit,*holes))
    H.add(shell(helmskin(rows),U,W,th,hole,True),m)
def knight(i,at,face,size,pose,parts,eye,gap=2.4,power=5):
    r=bpy.data.objects.new("minion_%d"%i,None); r.empty_display_size=.01; col.objects.link(r); r.location=at; r.rotation_euler=(0,0,face); r.scale=(size,)*3; r["o0"]=(0,0,0)
    b=parts["body"].put("body_%d"%i,(0,0,33),parent=r,rot=pose.get("body"),thin=.62); 
    for s in"lr": 
        if "leg_"+s in parts: parts["leg_"+s].put("leg_%s_%d"%(s,i),pose["hip_"+s],parent=r,thin=.62)
    h=parts["head"].put("head_%d"%i,(0,.3,55),parent=b,rot=pose.get("head"),thin=.62); c=V(eye[0]); E=Part().add(ball(c,eye[1],16,10),ember("ember_%d"%i,power,c.z-c.z,gap)); e=E.put("eyes_%d"%i,c,parent=h)
    for s in"lr":
        if "arm_"+s in parts: a=parts["arm_"+s].put("arm_%s_%d"%(s,i),pose["sh_"+s],parent=b,thin=.62)
    return r
SR,SL=V((-10.4,.2,49.4)),V((10.4,.2,49.4)); HR,HL=V((-4.6,0,31)),V((4.6,0,31))
def cape(m,w=1,z0=52,z1=9,back=8,flare=13,folds=5,th=.6,wrap=1.75,tear=1.2):
    def f(u,t): a=pi+u*wrap*(1-.18*t); r=lerp(7.2*w,flare,t**.8); g=math.sin(u*folds*pi+.7)*1.5*t; z=lerp(z0,z1,t)+(tear*math.sin(u*23)+.8*math.sin(u*41))*(t>.99); return ((r+g)*math.sin(a),-(r*.62+g+back*.35*t)*math.cos(a),z)
    return shell(f,[lerp(-1,1,i/40) for i in range(41)],[q/10 for q in range(11)],th),m
def scout():
    m,t=STEEL,TRIM; B=torso(m,t,.92,skirt=2); B.add(*cape(BLUE,.95,53,14,9,11.5,5)); B.add(sweep(spline([(-8,-3.5,51.5),(-3.5,-6.6,52.6),(0,-7.4,51.4),(3.5,-6.6,52.6),(8,-3.5,51.5),(7,4.4,53.2),(0,6.6,54),(-7,4.4,53.2),(-8,-3.5,51.5)],30),1.5,7),BLUE); B.add(ball((0,-8.6,51),(1.5,.8,1.5)),t)
    B.add(slab((7.6,-4.6,31.5),(4.4,3.0,5.4),Euler((0,.12,.7)).to_matrix(),.25),STRAP); B.add(sweep([(9.6,1,34),(13.2,5,20)],lambda q:1.25-.7*q,8,.6),STRAP); B.add(sweep([(9.6,1,34),(9.0,0,37.5)],.7,7),STRAP); B.add(sweep([(7.6,-1.5,34.6),(11.4,.9,34.0)],.45,6),t); B.add(ball((8.85,-.2,38.4),1.0),t)
    H=Part(); helm(H,[(54.5,4.6,4.4,4.6),(57,5.6,6.3,5.4),(60,6.1,7.2,6.0),(62.6,6.4,7.3,6.4),(64.6,6.5,7.0,6.6),(66,6.4,6.7,6.6)],m,(1.75,2.2,.10,.80),[(.9,1.25,.12,.19),(.9,1.25,.32,.39),(.9,1.25,.52,.59)])
    brim=lambda a,x,y,z:(x*(1+.02*math.cos(3*a)),y,z-1.5*(math.sin(a)**2)*(math.hypot(x,y)>8)); H.add(rev([(6.2,64.0),(9.6,63.2),(12.6,61.7),(13.1,61.5),(13.2,62.1),(12.7,62.4),(9.8,64.2),(7.1,65.6),(7.0,67.4),(6.3,70.2),(4.6,72.5),(2.0,73.8),(.5,74.0)],34,1,1.03,brim),m)
    H.add(rev([(7.15,65.4),(7.45,65.6),(7.45,67.0),(7.0,67.2)],30,1,1.03,caps=(False,False)),t); H.add(sweep(spline([(0,-7.0,67),(0,-5.0,71.8),(0,0,74.5),(0,5,71.8),(0,7.0,67)],16),.55,6),t); [H.add(rivet((7.5*math.sin(a),-7.7*math.cos(a),66.3),(math.sin(a),-math.cos(a),0),.45),m) for a in [2*pi*k/10+.3 for k in range(10)]]
    hand=V((-15.0,-8.5,56.5)); d=V((-.10,-.62,.30)).normalized(); A=arm(SR,(-15.8,-1.5,43.5),hand,(.2,-.55,1),(.4,.75,0),m,t,.92); # lantern on a short crook, held high
    tip=spline([hand+V((.9,2.6,-6.5)),hand,hand+V((-.6,-2.3,7)),hand+V((-1.6,-5.2,10.2)),hand+V((-2.6,-8.4,9.6)),hand+V((-2.8,-9.4,7.4))],18); A.add(sweep(tip,lambda q:.82-.25*q,8),OAKZ); L=tip[-1]+V((0,0,-1.2))
    A.add(sweep([L+V((1.2*math.cos(a),0,1.2*math.sin(a))) for a in [2*pi*k/10 for k in range(11)]],.28,6),DARK); T=place(L+V((0,0,-10.8)))
    A.add(rev([(3.3,0),(3.6,.2),(3.6,.9),(2.9,1.3)],8),DARK,T); A.add(rev([(3.0,6.9),(3.9,7.0),(3.7,7.5),(1.6,9.0),(1.2,9.6),(.4,9.8)],8),DARK,T); [A.add(sweep([(2.85*math.cos(a),2.85*math.sin(a),1),(2.85*math.cos(a),2.85*math.sin(a),7)],.3,5),DARK,T) for a in [2*pi*(k+.5)/6 for k in range(6)]]; A.add(rev([(1.2,1.3),(1.25,3.4),(.3,3.5)],8),WAX,T); A.add(rev([(.1,3.4),(1.15,4.5),(.75,5.6),(.05,7.0)],8),emit("lantern_fire",(1,.45,.11),70),T)
    X=arm(SL,(14.6,2.6,40.5),(11.0,-3.0,34.5),(.5,-.2,.8),(.5,.5,0),m,t,.92,.9)
    return dict(body=B,head=H,arm_r=A,arm_l=X,leg_r=leg(-1,HR,(-5.6,-2.6,17.6),(-6.6,-3.6,4.4),-.25,m,t,.94),leg_l=leg(1,HL,(5.6,-.6,17.4),(6.4,2.6,4.4),.45,m,t,.94)),dict(hip_r=HR,hip_l=HL,sh_r=SR,sh_l=SL,head=(rad(2),0,rad(-14)),body=(0,0,rad(-6)),lamp=T@V((0,-.2,5))),((0,-1.6,60.0),(5.1,4.9,3.6)),2.7
def knot(p,big,small,loops,n=100,r=.42,lift=.35,sx=1,sz=1):  # endless knot of `loops` loops: strands pass over and under each other. p(x,z)->(point, normal)
    out=[]
    for i in range(n+1): t=2*pi*i/n*2; q=big+small*math.cos(loops*t/2+pi); a,k=p(sx*q*math.sin(t+.0),sz*q*math.cos(t)); out.append(a+k*(r*.3+lift*math.sin(loops*t/2)))
    return sweep(out,r,6,caps=False)
def shieldman():
    m,t=DARK,TRIM; B=torso(m,t,1.14,skirt=3); B.add(*cape(RED,1.12,52,22,8,11,4)); H=Part()
    helm(H,[(53.6,6.6,6.6,6.2),(57,7.0,7.6,6.6),(61,7.1,8.0,6.8),(65,7.0,7.7,6.7),(69,6.6,7.0,6.3),(70.6,6.0,6.3,5.7)],STEEL,(2.2,2.52,.10,1.0),[(1.1+.42*j,1.24+.42*j,.17+.17*k,.235+.17*k) for j in range(2) for k in range(4)]); H.add(rev([(5.95,70.2),(6.1,70.7),(4,71.8),(.5,72.4)],30,1.0,1.02,caps=(False,True)),STEEL)
    face=helmskin([(53.6,6.6,6.6,6.2),(57,7.0,7.6,6.6),(61,7.1,8.0,6.8),(65,7.0,7.7,6.7),(69,6.6,7.0,6.3),(70.6,6.0,6.3,5.7)]); strip=lambda pts,w,mm: H.add(sweep([V(face(a,q))*1 for a,q in pts],w,6,.55),mm)
    strip([(0,q/6) for q in range(0,30)],.95,t); strip([(lerp(-1.12,1.12,i/20),2.72+.10*math.cos(i/20*2*pi)) for i in range(21)],.75,t); strip([(lerp(-1.12,1.12,i/20),2.02-.10*math.cos(i/20*2*pi)) for i in range(21)],.6,t); strip([(2*pi*i/40,.12) for i in range(41)],.55,t); strip([(2*pi*i/40,4.0) for i in range(41)],.55,t)
    for a in(-.95,-.6,.6,.95): c=V(face(a,2.74)); H.add(rivet(c+V((math.sin(a),-math.cos(a),0))*.4,(math.sin(a),-math.cos(a),0),.42),m)
    h=V((-15.5,-7.5,31.5)); A=arm(SR*1.0+V((-1.6,0,-.2)),(-18.2,.5,38.0),h,(.02,.03,1),(.5,.8,0),m,t,1.12,1.0,1.08); T=place((h.x,h.y,0)) # sword resting on its point
    A.add(grid([[V((x*w,y,z)) for x,y in((-1,0),(-.3,-.42),(.3,-.42),(1,0),(.3,.42),(-.3,.42))] for z,w in((.3,.1),(2.2,1.1),(5,1.75),(26.4,2.15))],True,(True,True)),STEEL,T); A.add(sweep(spline([(-6.2,0,26.2),(-3,0,27.4),(0,0,27.3),(3,0,27.4),(6.2,0,26.2)],10),lambda q:.95-.3*math.sin(pi*q),7),t,T); A.add(rev([(.95,27.3),(1.1,31),(.9,35.4)],9),STRAP,T); A.add(ball((0,0,36.9),(1.8,1.1,1.8),12,7),t,T)
    X=arm(SL+V((1.6,0,-.2)),(16.6,-2.6,38.4),(10.5,-9.6,31.0),(1,0,.25),(0,1,-.2),m,t,1.12,.9,1.08); O=place((9.6,-12.6,19.9),Euler((rad(-7),rad(5),rad(11))).to_matrix())
    def wid(z): q=(z+18.6)/36.2; return 12.2*min(1,max(.02,(1-(1-min(1,q/.72))**1.9)))**.9*(1 if q<.72 else math.sqrt(max(0,1-((q-.72)/.30)**2.6))*1)
    def sk(u,z): w=wid(z); x=u*w; return V((x,-4.2*(1-(x/12.2)**2)-1.6*(1-(z/20)**2),z))
    X.add(shell(sk,[lerp(-1,1,i/18) for i in range(19)],[lerp(-18.4,17.3,q/24) for q in range(25)],.9),PAINT,O)
    edge=[sk(-1,lerp(-18.4,17.3,q/30)) for q in range(31)]+[sk(lerp(-1,1,q/8),17.35) for q in range(1,8)]+[sk(1,lerp(17.3,-18.4,q/30)) for q in range(31)]; X.add(sweep(edge+[edge[0]],.95,7),t,O)
    def on(x,z): return V((x,-4.2*(1-(x/12.2)**2)-1.6*(1-(z/20)**2)-.1,z)),V((x*.055,-1,z*.008)).normalized()
    X.add(knot(on,5.9,2.0,5,110,.58,.45,1,1.12),t,O); c,k=on(0,0); X.add(rev([(3.6,-.4),(3.7,.3),(2.9,.8),(2.6,1.9),(1.3,3.1),(.2,3.4)],20,M=place(c,aim(k))),STEEL,O); [X.add(rivet(sk(u*.86,z),(u*.4,-1,0),.6),STEEL,O) for u in(-1,1) for z in(-6,0,6,12)]
    q=dict(hip_r=HR+V((-.6,0,0)),hip_l=HL+V((.6,0,0)),sh_r=SR+V((-1.6,0,-.2)),sh_l=SL+V((1.6,0,-.2)),head=(rad(4),0,rad(-9)),body=(0,0,rad(4))); return dict(body=B,head=H,arm_r=A,arm_l=X,leg_r=leg(-1,q["hip_r"],(-6.8,-2.0,17.4),(-8.2,-1.6,4.4),-.5,m,t,1.13),leg_l=leg(1,q["hip_l"],(6.6,-1.4,17.4),(7.4,.6,4.4),.35,m,t,1.13)),q,((0,-1.6,62.4),(5.9,5.8,4.6)),2.9
def archer():
    m,t=BRONZE,TRIM; B=torso(m,t,.86,.6,1); W_=MOSS; B.add(sweep(spline([(-8.6,-1,52.0),(-4.6,-5.6,53.4),(0,-7.2,52.2),(4.6,-5.6,53.4),(8.6,-1,52.0),(6.4,5,53.6),(0,7,54.2),(-6.4,5,53.6),(-8.6,-1,52.0)],30),lambda q:1.9+.35*math.sin(q*31),8),W_)
    B.add(sweep(spline([(-7.6,-3.6,51),(-2.4,-8.0,46),(3,-8.2,41),(7.6,-4.6,37)],14),.85,6,.5),STRAP); Q=place((-4.4,8.4,33),Euler((rad(9),rad(-17),0)).to_matrix()); B.add(rev([(2.2,0),(2.6,.4),(3.0,22),(3.5,22.6),(3.5,24.2),(2.7,24.3),(2.5,20)],14,caps=(True,True)),STRAP,Q)
    for k in range(6):
        a=k*1.1; x,y=1.5*math.cos(a),1.5*math.sin(a); z=31+1.6*math.sin(k*2.3); B.add(sweep([(x,y,18),(x*1.5,y*1.5,z)],.32,5),OAKZ,Q); [B.add(slab((x*1.45,y*1.45,z-2.4),(.22,2.0,4.4),Euler((0,0,j*pi/3+k)).to_matrix()),WAXY,Q) for j in range(3)]
    H=Part(); helm(H,[(54.0,4.0,4.6,4.4),(57,4.9,6.9,5.2),(60,5.5,7.8,5.8),(62.5,5.8,7.2,6.1),(66,5.5,6.2,6.0),(69,3.6,4.0,4.4),(70.6,1.0,1.2,1.6)],m,(2.15,2.62,.09,.86),[(.95,1.25,.10+.16*k,.17+.16*k) for k in range(4)],th=.5); H.add(sweep([(0,-7.9,60),(0,-7.5,63),(0,-6.4,66.2),(0,-4.0,69.4),(0,-.6,71)],.5,6),t)
    def hood(u,w): a=pi+u*2.18; z=lerp(53.0,71.6,w); r=7.6*(1-max(0,w-.45)**2*1.75)+.6*(1-w)**2*3; k=math.exp(-((a-pi)/.9)**2); return (r*.93*math.sin(a),-r*1.03*math.cos(a)+k*3.4*w*w+.9,z+k*1.0*w+.45*math.sin(u*9+w*6)*(1-w)-1.8*(1-w)*k)
    H.add(shell(hood,[lerp(-1,1,i/30) for i in range(31)],[i/12 for i in range(13)],.75),W_); H.add(sweep(spline([(0,4.6,70.6),(0,8.4,70.4),(0,11.4,66.2)],9),lambda q:2.5-1.9*q,9),W_)
    h=V((15.2,-8.8,40.0)); X=arm(SL+V((-.8,0,0)),(16.2,-1.2,41.2),h,(-.05,-.10,1),(-.4,.8,0),m,t,.9,.95,.95) # longbow, held low
    bow=spline([(3.4,1.6,-38),(1.7,.8,-34),(-.8,-1.0,-24),(-1.0,-1.0,-10),(0,0,-4),(0,0,4),(-1.0,-1.0,12),(-.8,-1.0,26),(1.7,.8,37),(3.6,1.8,41)],44); D=place(h,Euler((rad(-5),rad(-3),rad(16))).to_matrix()); X.add(sweep(bow,lambda q:.42+.75*math.sin(pi*q)**.7,8),OAKZ,D); X.add(sweep([bow[2],bow[-3]],.14,4),WAXY,D); [X.add(limb((0,0,z),(0,0,z+1.2),[(0,1.25),(.5,1.4),(1,1.25)],9),t,D) for z in(-5.6,4.4)]
    r=V((-14.0,-6.0,29.0)); A=arm(SR+V((.8,0,0)),(-15.6,1.6,38.6),r,(-.35,-.75,-.30),(.6,.2,.6),m,t,.9,.55,.95); a=V((-.35,-.75,-.30)).normalized(); e=r+a*15; b=r-a*15; A.add(sweep([b,e],.42,6),OAKZ); A.add(rev([(.3,0),(1.5,.6),(.75,2.0),(.05,4.6)],4,1,.4,M=place(e,aim(a))),STEEL); [A.add(slab(b+a*2.6,(.24,2.4,5.0),aim(a)@Euler((0,0,j*pi/3)).to_matrix()),WAXY) for j in range(3)]
    q=dict(hip_r=HR+V((.4,0,0)),hip_l=HL+V((-.4,0,0)),sh_r=SR+V((.8,0,0)),sh_l=SL+V((-.8,0,0)),head=(rad(3),0,rad(16)),body=(0,0,rad(8))); return dict(body=B,head=H,arm_r=A,arm_l=X,leg_r=leg(-1,q["hip_r"],(-5.8,-.2,17.4),(-6.6,2.6,4.4),-.7,m,t,.9),leg_l=leg(1,q["hip_l"],(5.0,-3.0,17.8),(5.6,-4.4,4.4),.1,m,t,.9)),q,((0,-1.8,61.2),(4.7,4.9,4.0)),2.5
def scholar():
    m,t=STEEL,TRIM; B=Part(); fold=lambda a,x,y,z:(x*(1+(.055*math.sin(11*a+.6)+.03*math.sin(5*a+2))*sstep(34,8,z)),y*(1+(.055*math.sin(11*a+.6)+.03*math.sin(5*a+2))*sstep(34,8,z))+1.6*sstep(20,0,z),z+.35*math.sin(7*a)*(z<2))
    B.add(rev([(9.5,.6),(13.4,.4),(13.9,1.0),(13.0,4),(10.9,12),(9.3,21),(8.1,29),(7.4,35)],66,1,.9,fold,(True,True)),BLUE); B.add(rev([(13.5,1.6),(14.1,1.6),(13.75,4.0),(13.1,4.0)],66,1.005,.905,fold,(False,False)),t); B.add(lathe_body([(33,7.2,6.0,5.8),(38,7.4,6.4,5.8),(43,8.6,7.4,6.2),(48,9.2,7.4,6.6),(51.5,8,6,6),(54,4.6,4.4,4.4)],30,.3),m)
    for z in(30,35.2): B.add(rev([(8.0,z+2),(8.6,z+1.9),(8.9,z-1.2),(8.4,z-1.6)],30,1,.9,caps=(False,False)),STRAP if z>32 else t)
    B.add(rev([(13.0,45.0),(13.4,44.8),(13.2,46.2),(11.6,50.2),(8.0,53.2),(5.0,54.8),(4.6,54)],36,1,.80,lambda a,x,y,z:(x,y,z-2.6*max(0,math.cos(a))**4-1.2*max(0,-math.cos(a))),(False,False)),m); B.add(rev([(13.3,44.5),(13.85,44.9),(13.6,46.0),(13.0,46.1)],36,1,.80,lambda a,x,y,z:(x,y,z-2.6*max(0,math.cos(a))**4-1.2*max(0,-math.cos(a))),(False,False)),t)
    B.add(sweep(spline([(-6.5,-7.4,49.4),(-3,-10.6,44),(0,-11.2,41.6),(3,-10.6,44),(6.5,-7.4,49.4)],16),.42,6),t); B.add(rev([(.3,-.5),(2.0,-.4),(2.2,.1),(1.3,.6),(.3,.7)],16,M=place((0,-11.4,39.6),aim((0,-1,.12)))),t); [B.add(sweep(spline([(s*3,-8.2,36.6),(s*3.6,-9.4,27),(s*3.4,-10.8,18)],8),.75,6,.5),RED) for s in(-1,1)]
    PK=place((0,11.5,40),Euler((rad(-6),0,0)).to_matrix())   # the pack: rolled maps standing above his shoulders
    for x,y,z,r_,h_,g in((-6.2,0,-6,2.2,36,-.10),(-1.8,1.2,-7,2.5,43,-.03),(3.0,.2,-6,2.1,38,.07),(6.8,1.0,-7,2.0,33,.16),(.8,-1.4,-4,1.6,39,.02)): Q=PK@place((x,y,z),Euler((0,g,0)).to_matrix()); B.add(rev([(r_*.45,h_-1.6),(r_*.5,h_-.2),(r_*.93,h_),(r_,h_-.5),(r_*.94,h_*.5),(r_,.4),(r_*.8,0)],12,caps=(True,True)),PAPER,Q); B.add(rev([(r_*1.0,h_*.70),(r_*1.1,h_*.71),(r_*1.1,h_*.75),(r_*1.0,h_*.76)],12,caps=(False,False)),RED,Q)
    [B.add(rev([(8.8,z),(9.3,z+.2),(9.3,z+1.8),(8.8,z+2)],22,1.05,.42,caps=(False,False)),STRAP,PK) for z in(-3,9)]
    for k,x in enumerate((-8.6,-7.0)): B.add(limb((x,-5.5+k*.6,27),(x-.4,-6.0+k*.6,36.6),[(0,.9),(.06,1.15),(.94,1.15),(1,.9)],9),PAPER); B.add(limb((x-.12,-5.8+k*.6,31),(x-.16,-5.85+k*.6,32),[(0,1.25),(1,1.25)],9),RED)
    H=Part(); rows=[(53.4,5.6,5.2,5.6),(57,6.2,6.8,6.2),(60.4,6.6,7.7,6.8),(63.6,6.8,7.5,7.2),(66.8,6.2,6.6,6.8),(69.4,4.5,4.7,5.0),(71.0,1.3,1.4,1.6)]; helm(H,rows,m,(1.80,2.55,.14,.70),[]); f=helmskin(rows)
    H.add(sweep([V(f(a,3.35+.25*math.cos(a)))*1.0 for a in [2*pi*i/40 for i in range(41)]],lambda q:.85,7,.7,caps=False),t); [H.add(sweep(spline([V(f(a,3.6)),V(f(a+.12,4.4))*1.004,V(f(a+.05,5.2))*1.004],6),lambda q:.55-.4*q,5),t) for a in [2*pi*k/11 for k in range(11)]]
    H.add(shell(lambda u,w:((9.6+2.6*w)*math.sin(pi+u*1.5),-(8.6+3.6*w)*math.cos(pi+u*1.5),52.6+w*(13.5-6.0*abs(u)**2)),[lerp(-1,1,i/26) for i in range(27)],[i/6 for i in range(7)],.6),BLUE); H.add(sweep([(12.25*math.sin(pi+u*1.5),-12.25*math.cos(pi+u*1.5),66.1-6.0*abs(u)**2) for u in [lerp(-1,1,i/26) for i in range(27)]],.55,6),t)
    for s in(-1,1): c=V(f(s*.43,2.15)); k=V((s*.40,-1,.03)).normalized(); H.add(sweep([c+k*.55+aim(k)@V((2.0*math.cos(a),2.0*math.sin(a),0)) for a in [2*pi*i/20 for i in range(21)]],.42,7,caps=False),t); H.add(sweep(spline([c+k*.5+V((s*2.2,.6,0)),V(f(s*1.2,2.25))*1.02,V(f(s*1.75,2.2))*1.02],8),.32,5),t)
    H.add(sweep(spline([V(f(.10,2.2))+V((.1,-.8,0)),V((0,-8.9,61.7)),V(f(-.10,2.2))+V((-.1,-.8,0))],6),.36,6),t); H.add(sweep(spline([(0,-8.2,61.6),(0,-9.2,59.6),(0,-8.4,58.6)],6),lambda q:.7+.5*q,7),m); [H.add(sweep(spline([(s*.3,-8.6,58.2),(s*2.6,-8.7,57.6),(s*4.6,-7.6,55.6),(s*5.0,-7.6,53.4)],9),lambda q:1.0-.85*q,7),STEEL) for s in(-1,1)]; [H.add(sweep(spline([(x*1.1,-7.2,57),(x*1.5,-8.8,53.4),(x*.55,-9.6,48.8+abs(x)*1.6)],8),lambda q:1.15-.95*q*q,7),STEEL) for x in(-2,-1,0,1,2)]; H.add(sweep([V(f(2*pi*i/36,.08)) for i in range(37)],.6,6,caps=False),t)
    h=V((6.4,-15.2,43.5)); X=arm(SL+V((-.4,0,-.8)),(14.2,-4.6,38.6),h+V((.8,.4,-2.2)),(-.6,.5,.1),(.2,.3,-1),m,t,.9,.9,.9); O=place(h+V((-1.8,-.4,.2)),Euler((rad(38),0,rad(14))).to_matrix())  # a book the size of a thumbnail
    def leafs(u,w): x=u*6.1; return (x,w*4.3,1.25*math.sin(pi*min(1,abs(u))**.55)*(1-.35*abs(u))+.15)
    X.add(shell(leafs,[lerp(-1,1,i/22) for i in range(23)],[-1,-.33,.33,1],.9),PAPER,O); X.add(shell(lambda u,w:(u*6.7,w*4.8,.35*abs(u)-.75),[lerp(-1,1,i/6) for i in range(7)],[-1,0,1],.55),STRAP,O); [X.add(slab((x*6.3,y*4.4,-.6),(1.5,1.5,1.1)),t,O) for x in(-1,1) for y in(-1,1)]
    r=V((-9.8,-13.4,47.0)); d=V((.45,-.25,-.8)).normalized(); A=arm(SR+V((.4,0,-.8)),(-15.0,-2.2,38.4),r,d,(-.7,.5,-.2),m,t,.9,.42,.9); A.add(sweep([r+d*5.4,r-d*6],lambda q:.12+.25*min(1,q*5),6),WAXY); A.add(shell(lambda u,w:tuple(r-d*lerp(1.8,13,w)+V((u*1.7*math.sin(pi*min(1,w*1.02+.06))**.6+1.6*w*w,0,.5*u*u+.9*w*w))),[-1,-.5,0,.5,1],[q/9 for q in range(10)],.16),WAXY)
    q=dict(sh_r=SR+V((.4,0,-.8)),sh_l=SL+V((-.4,0,-.8)),head=(rad(13),0,rad(6)),body=(0,0,rad(-10))); return dict(body=B,head=H,arm_r=A,arm_l=X),q,((0,-1.6,61.6),(5.2,5.2,5.0)),2.9
def smith():
    m,t=DARK,BRONZE; B=torso(m,t,1.32,.4,2); B.add(shell(lambda u,w:(u*lerp(7.4,8.6,w)*(1-.1*w*w),-lerp(9.2,11.2,w**.6)*math.cos(u*.72)-.35*math.sin(u*9+w*3)*w,lerp(44,14.5,w)+.5*math.sin(u*7)*w),[lerp(-1,1,i/18) for i in range(19)],[i/12 for i in range(13)],.8),STRAP); B.add(sweep(spline([(-10.4,-3,36.2),(-6,-9.9,35.6),(0,-11.3,35.2),(6,-9.9,35.6),(10.4,-3,36.2)],14),1.0,7,.55),STRAP); B.add(slab((0,-11.9,35.2),(4.2,1.0,3.6),ch=.25),TRIM)
    for x in(-1,1): B.add(sweep(spline([(x*5.4,-8.0,43.6),(x*5.0,-6.6,50.6),(x*3.4,2,53)],8),.8,6,.5),STRAP)
    B.add(sweep([(4.6,-12.0,32.5),(5.6,-12.6,23)],.45,6),STEEL); B.add(sweep([(6.0,-12.0,32.5),(4.6,-12.6,23)],.45,6),STEEL)
    H=Part(); rows=[(54.0,6.8,6.2,6.6),(57,7.6,8.0,7.3),(60,7.9,9.0,7.7),(63.4,7.8,8.7,7.7),(66.4,6.7,7.0,6.8),(68.6,4.6,4.7,4.8),(69.6,1.2,1.2,1.3)]; helm(H,rows,m,(2.25,2.72,.11,.86),[]); f=helmskin(rows); [H.add(sweep([V(f(a,q/6)) for q in range(16,36)],.8,6,.6),t) for a in(0,pi/2,-pi/2,pi)]; H.add(sweep([V(f(2*pi*i/36,2.9)) for i in range(37)],.85,6,.7,caps=False),t); [H.add(rivet(V(f(a,2.95))*1.0+V((math.sin(a),-math.cos(a),0))*.6,(math.sin(a),-math.cos(a),0),.5),STEEL) for a in [2*pi*k/12+.26 for k in range(12)]]
    H.add(sweep([V(f(0,q/5)) for q in range(9,15)],lambda q:.9+.5*q,7),t)
    for x,l in((0,17),(-3.6,13.5),(3.6,13.5),(-6.4,9),(6.4,9)):  # a beard of plaited wire
        a0=V((x,-8.4+abs(x)*.32,59.4)); a1=a0+V((-x*.10,-1.2,-l)); [H.add(sweep([a0.lerp(a1,i/22)+V((.95*(1-.5*i/22)*math.sin(i*.95+k*2.1),.6*math.cos(2*(i*.95+k*2.1))-.5,0)) for i in range(23)],lambda q:.86-.36*q,6),STEEL) for k in range(3)]; H.add(rev([(.9,-.8),(1.35,-.5),(1.35,.5),(.9,.8)],10,M=place(a1+V((0,-.4,.6)))),TRIM); H.add(ball(a1+V((0,-.4,-.9)),(.95,.8,1.5),8,6),STEEL)
    sr,sl=SR+V((-3.0,0,-.6)),SL+V((3.0,0,-.6)); r=V((-15.4,-9.5,41.0)); d=V((-.10,.55,.95)).normalized(); A=arm(sr,(-19.4,-1.0,37.4),r,d,(-.5,-.2,-.5),m,t,1.28,1.1,1.12); A.add(sweep([r-d*8,r+d*28],lambda q:1.05+.15*math.sin(q*9),8),OAKZ); T=place(r+d*27,aim(d,(1,0,.0))); A.add(slab((0,0,0),(15,7.4,7.8),ch=.2),m,T); [A.add(slab((x*7.6,0,0),(2.0,8.4,8.8),ch=.3),STEEL,T) for x in(-1,1)]; A.add(slab((0,0,0),(3.2,8.1,8.5),ch=.2),t,T); A.add(rivet((0,0,4.4),(0,0,1),1.2),t,T)
    X=arm(sl,(20.6,1.8,40.0),(12.6,-6.0,34.0),(.6,-.1,.75),(.5,.6,.2),m,t,1.28,1.0,1.12)
    q=dict(hip_r=HR+V((-1.4,0,-1)),hip_l=HL+V((1.4,0,-1)),sh_r=sr,sh_l=sl,head=(rad(5),0,rad(8)),body=(0,0,rad(-5))); return dict(body=B,head=H,arm_r=A,arm_l=X,leg_r=leg(-1,q["hip_r"],(-7.6,-1.8,16.6),(-9.0,-.6,4.2),-.5,m,t,1.3),leg_l=leg(1,q["hip_l"],(7.6,-1.8,16.6),(9.0,-.6,4.2),.5,m,t,1.3)),q,((0,-1.8,62.1),(6.7,6.2,4.4)),3.1
def standard():
    m,t=STEEL,TRIM; B=torso(m,t,1.0,1.4,3); B.add(*cape(RED,1.05,52.6,6,10,14.5,6)); B.add(ball((-7.2,-5.6,51.4),(1.5,1.0,1.5)),t); B.add(ball((7.2,-5.6,51.4),(1.5,1.0,1.5)),t); B.add(sweep(spline([(-7.2,-6.2,51),(0,-9.8,47.4),(7.2,-6.2,51)],12),.4,6),t)
    H=Part(); rows=[(54.2,4.6,5.2,4.8),(57,5.7,8.4,5.7),(60,6.2,9.0,6.2),(63,6.4,7.6,6.6),(66.2,5.9,6.4,6.4),(69,4.2,4.5,4.9),(70.6,1.4,1.5,2.0)]; helm(H,rows,m,(2.45,2.86,.09,.88),[(.8+.32*j,.92+.32*j,.14+.13*k,.19+.13*k) for j in range(3) for k in range(4)]); f=helmskin(rows); H.add(sweep([V(f(0,q/6)) for q in range(2,36)],.42,6),t); [H.add(rev([(2.0,-.3),(2.1,.4),(1.2,1.1),(.3,1.2)],14,M=place((s*6.3,-.6,63.2),aim((s,0,0)))),t) for s in(-1,1)]
    for k in range(13): # crest: a comb of cast quills from brow to nape
        a=lerp(-.95,2.05,k/12); d=V((0,math.sin(a),math.cos(a))); b=V((0,.4,63.6))+d*6.4; e=b+V((0,math.sin(a+.32),math.cos(a+.32)))*(8.2+1.4*math.sin(k*1.9)*.5-abs(k-5)*.32); H.add(sweep(spline([b,b.lerp(e,.5)+V((.35*(-1)**k,0,0))+d*.6,e],6),lambda q:1.05*(1-q*.72),6,.75,up=(1,0,0)),RED)
    H.add(sweep([V((0,.4,63.6))+V((0,math.sin(a),math.cos(a)))*6.75 for a in [lerp(-1.0,2.1,i/16) for i in range(17)]],1.05,7),t)
    h=V((15.6,-7.6,45.5)); A=arm(SL,(17.2,-.4,41.0),h,(0,0,1),(-.4,.8,0),m,t,1,1.0); D=place((h.x,h.y,0)); A.add(sweep([(0,0,.3),(0,0,109)],lambda q:1.0-.22*q,9),OAKZ,D); A.add(rev([(.4,0),(1.3,1.5),(1.35,4),(1.0,4.6)],9),t,D); A.add(grid([[V((x*w,y*w*.5,z)) for x,y in((-1,0),(0,-.5),(1,0),(0,.5))] for z,w in((108,.9),(110.5,1.1),(112.5,2.5),(121,.08))],True,(True,True)),STEEL,D); A.add(ball((0,0,108.4),1.7),t,D); A.add(sweep([(-3.2,0,103),(27,0,103)],.7,7),OAKZ,D); [A.add(ball((x,0,103),1.25),t,D) for x in(-3.4,27)]
    def flag(u,w): x=lerp(.9,25.6,u); g=math.sin(u*9+w*2.6)*(.5+1.7*w)+.6*math.sin(u*4-w*5)*w; tail=1-.30*(1-abs(2*u-1))*1.0; return (x-1.1*w*w*math.sin(u*3),g-.4,102.3-w*41*tail+.5*math.sin(u*pi)*(1-w))
    U=[i/32 for i in range(33)]; W=[i/22 for i in range(23)]; A.add(shell(flag,U,W,.42),RED,D); edge=[flag(0,w) for w in W]+[flag(u,1) for u in U[1:]]+[flag(1,w) for w in W[::-1][1:]]; A.add(sweep([V(p)+V((0,-.2,0)) for p in edge],.42,5),t,D)
    on=lambda x,z:(lambda u,w:(V(flag(u,w)),V((0,-1,0))))(.5+x/24.7,.40-z/41); A.add(knot(on,4.7,2.5,3,80,.55,.35),t,D); A.add(sweep([on(9.6*math.sin(a),9.6*math.cos(a))[0]+V((0,-.3,0)) for a in [2*pi*i/40 for i in range(41)]],.42,5,caps=False),t,D); A.add(ball(on(0,0)[0]+V((0,-.4,0)),(1.6,.7,1.6)),t,D); [A.add(sweep([(x+1.0*math.cos(a),1.0*math.sin(a)*.8,102.9+1.1*math.cos(a)) for a in [2*pi*i/8 for i in range(9)]],.3,5),t,D) for x in(3,8,13,18,23.5)]
    X=arm(SR,(-15.8,2.8,40.6),(-10.6,-4.4,34.2),(-.3,.5,-.8),(-.5,.5,.2),m,t,1,.95); X.add(rev([(.95,-5),(1.05,0),(.95,5)],8,M=place((-10.6,-4.4,34.2),aim((-.3,.5,-.8)))),STRAP); T=place((-10.6,-4.4,34.2),aim((-.3,.5,-.8))); X.add(ball((0,0,-6.4),1.6),t,T); X.add(sweep([(-4.8,0,5.4),(4.8,0,5.4)],.75,7),t,T); X.add(rev([(1.5,6),(1.4,20),(.9,31),(.2,33)],8,1,.6),STRAP,T)
    q=dict(hip_r=HR,hip_l=HL,sh_r=SR,sh_l=SL,head=(rad(0),0,rad(-18)),body=(0,0,rad(6))); return dict(body=B,head=H,arm_r=X,arm_l=A,leg_r=leg(-1,HR,(-5.6,-1.0,17.5),(-6.4,1.2,4.4),-.5,m,t),leg_l=leg(1,HL,(5.4,-2.6,17.6),(6.4,-3.4,4.4),.3,m,t)),q,((0,-2.2,62.4),(5.0,4.6,4.0)),2.7
MOSS=wool("moss_wool",(.095,.105,.050)); WAXY=paper("bone",(.50,.42,.30))
if want("minions"):
    Q=.68; TOP=DESK_Z+.0135; L=[(scout,.088,1.384,.10,1.08),(shieldman,.160,1.374,.02,1.08),(archer,.238,1.386,-.12,1.07),(scholar,.310,1.372,-.16,1.05),(smith,.383,1.379,-.30,1.04),(standard,.452,1.383,-.24,1.08)]
    for i,(fn,x,y,a,s) in enumerate(L):
        parts,pose,eye,gap=fn(); r=knight(i+1,(x,y,TOP),a,s,pose,parts,eye,gap)
        if "lamp" in pose: lamp("minion_lantern",V((x,y,TOP))+Euler((0,0,a)).to_matrix()@(pose["lamp"]*.001*s),.05,(1,.46,.16),.0015)
    B=Part(); n=46; random.seed(3)   # the board they muster on: a split oak offcut with a worn slot for each of them
    prof=lambda x:[(-34-1.2*noise.noise(V((x*.03,0,1))),.6),(-35.2-1.2*noise.noise(V((x*.03,0,1))),4),(-34.6-1.5*noise.noise(V((x*.05,3,1))),11.2+.8*noise.noise(V((x*.06,0,5)))),(-32.4,12.9+.5*noise.noise(V((x*.04,1,3)))),(-14,13.4),(0,13.3+.25*noise.noise(V((x*.05,4,3)))),(14,13.4),(31,13.0),(33,11.0),(33.5,.6)]
    B.add(grid([[V((x,y+(0 if 0<i<n else 0),z)) for y,z in prof(x)] for i,x in enumerate([lerp(-228,226,i/n) for i in range(n+1)])],True,(True,True)),OAK)
    for x in(-205,203): B.add(grid([[V((x+q,y*1.012,z+(1.0 if z>5 else 0))) for y,z in prof(x)] for q in(-8,-7,7,8)],True,(True,True)),IRON); [B.add(rivet((x,y,14.3),(0,0,1),2.2),IRON) for y in(-24,24)]; B.add(rivet((x,-36.0,6.5),(0,-1,0),2.0),IRON)
    Q=1.0; B.put("minion_board",(0,0,0),at=(.272,1.381,DESK_Z),rot=(0,0,rad(-.3)))

# ================================================================ soft and grown shapes: distance fields, meshed by openvdb. Centimetres
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def ell(p,c,r,M=None): q=p-np.array(c,np.float32); q=q@np.array(M,np.float32) if M is not None else q; r=np.broadcast_to(np.array(r,np.float32),3); k=np.linalg.norm(q/r,axis=-1); return k*(k-1)/np.maximum(np.linalg.norm(q/(r*r),axis=-1),1e-6)  # M: columns are the axes
def rope(p,pts,rad_,k=None):  # round cones along a line, smoothly joined
    d=np.full(p.shape[:-1],1e3,np.float32); P=[np.array(q,np.float32) for q in pts]; m=len(P)
    for i in range(m-1):
        a,b=P[i],P[i+1]; ra,rb=(rad_(i/(m-1)),rad_((i+1)/(m-1))) if callable(rad_) else (rad_[i],rad_[i+1]); ab=b-a; t=np.clip(((p-a)@ab)/max(ab@ab,1e-9),0,1); e=np.linalg.norm(p-a-t[...,None]*ab,axis=-1)-(ra+(rb-ra)*t); d=smin(d,e,k) if k else np.minimum(d,e)
    return d
_G=np.random.default_rng(5).random((48,48,48)).astype(np.float32)
def vn(p):  # value noise 0..1
    i=np.floor(p).astype(np.int32); f=p-i; f=f*f*(3-2*f); g=lambda a,b,c:_G[(i[...,0]+a)%48,(i[...,1]+b)%48,(i[...,2]+c)%48]; x,y,z=f[...,0],f[...,1],f[...,2]
    return ((g(0,0,0)*(1-x)+g(1,0,0)*x)*(1-y)+(g(0,1,0)*(1-x)+g(1,1,0)*x)*y)*(1-z)+((g(0,0,1)*(1-x)+g(1,0,1)*x)*(1-y)+(g(0,1,1)*(1-x)+g(1,1,1)*x)*y)*z
def mesh(f,lo,hi,h,tris=None):  # surface of f=0 as (points, faces)
    import openvdb as vdb
    lo,hi=np.array(lo,float),np.array(hi,float); n=np.ceil((hi-lo)/h).astype(int)+1; X=np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*h for i in range(3)],indexing="ij"),-1).astype(np.float32); A=np.concatenate([f(x) for x in np.array_split(X,max(1,n[0]//16))]).astype(np.float32); w=3*h; g=vdb.FloatGrid(w); g.gridClass=vdb.GridClass.LEVEL_SET; g.copyFromArray(np.clip(A,-w,w)); P,T,Q=g.convertToPolygons(0.,0.); P=P*h+lo
    me=bpy.data.meshes.new("s"); me.from_pydata(P.tolist(),[],[t[::-1].tolist() for t in T]+[q[::-1].tolist() for q in Q]); c=sum(len(q.vertices)-2 for q in me.polygons)
    if tris and c>tris:
        o=bpy.data.objects.new("s",me); col.objects.link(o); d=o.modifiers.new("d","DECIMATE"); d.ratio=tris/c; e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me=bpy.data.meshes.new_from_object(e); bpy.data.objects.remove(o)
    return [v.co.copy() for v in me.vertices],[tuple(q.vertices) for q in me.polygons]
def oldwood(name,dark=(.020,.011,.006),light=(.235,.125,.060),k=1.0):  # polished by hands: grain follows the length, pale on the high places
    n=N(name); co=n.map((60*k,60*k,7*k)); g=n.noise(1.0,8,.7,co,.8); f=n.noise(5,4,.6,co); a=n.noise(16*k,6,.6); c=n.mix(n.ramp(g,(.34,0),(.66,1)),dark,light); c=n.mix(n.ramp(f,(.40,.65),(.60,0)),c,tuple(x*.5 for x in dark)); c=n.mix(n.ramp(a,(.40,.5),(.66,0)),c,dark); c=n.mix(n.cavity(.012/k),(.006,.004,.003),c); c=n.mix(n.edges(.0025/k,.03,.35),c,tuple(min(1,x*2.3+.02) for x in light)); return n.done(c,n.ramp(g,(.3,.60),(.7,.34)),0,n.bump(f,.45,.0007/k,n.bump(g,.6,.0018/k)),**{"Coat Weight":.12,"Coat Roughness":.35})
if want("staff"):
    WOOD=oldwood("staff_wood"); BR=cast("staff_brass",(.60,.38,.14),.30,0,.35); FE=cast("staff_iron",(.10,.10,.105),.44,150,.35,rust=(.09,.04,.018)); X0=(.945,1.330,DESK_Z); S=Part(); ROT=-math.atan2(X0[0],X0[1]); RZ=Euler((0,0,ROT)).to_matrix()
    lean=lambda z:V((.95*math.sin(z*.060)+.55*math.sin(z*.135+1),.5*math.sin(z*.07+2),z))   # nothing grown is straight
    G=lean(78)+V((-.3,-.2,6.2))                                                                 # where the gem hangs
    def spin(z0,z1,a0,a1,r0,r1,n=12): return [lean(lerp(z0,z1,i/n))+V((math.cos(lerp(a0,a1,i/n)),math.sin(lerp(a0,a1,i/n)),0))*lerp(r0,r1,i/n) for i in range(n+1)]
    roots=[]   # five roots leave the shaft twisting, swell round the gem and close their tips on it
    for j,(a,h,b,r) in enumerate(((-2.75,9.6,3.5,.95),(-1.75,6.6,3.2,.70),(-.55,8.6,3.35,.85),(.75,7.2,3.4,.75),(1.9,9.0,3.4,.8))):
        dirv=lambda t:V((math.cos(t),math.sin(t),0)); p=spin(60,70,a-2.2,a-.6,.75,1.0,5); p=[*p,G+dirv(a-.35)*1.9+V((0,0,-6.4)),G+dirv(a-.1)*b+V((0,0,-3.2)),G+dirv(a)*(b+.15)+V((0,0,0)),G+dirv(a+.18)*(b*.78)+V((0,0,h*.36)),G+dirv(a+.45)*1.75+V((0,0,h*.50)),G+dirv(a+.95)*1.5+V((0,0,h*.56+.3))]; roots.append((spline(p,34),r))
    horn=spline([*spin(58,68,2.2,3.4,.9,1.2,4),G+V((-2.3,.5,-6.8)),G+V((-4.7,.6,-3.0)),G+V((-5.5,.5,1.8)),G+V((-4.6,.2,6.4)),G+V((-1.7,-.1,9.4)),G+V((1.8,-.3,9.9)),G+V((4.6,-.5,8.6)),G+V((5.6,-.6,7.0))],44)   # the sixth becomes the neck of a carved beast that bends over the gem
    hr=lambda q:lerp(.95,1.12,sstep(.2,.6,q))*(1-.12*sstep(.7,1,q)); hd=(horn[-1]-horn[-4]).normalized(); hd=(hd+V((-.75,-.25,-.1))).normalized(); HM=aim(hd,(0,-1,0)); hc=horn[-1]   # head frame: x to the eye side, y across, z along the snout
    bx,by,bz=[np.array(HM.col[i],np.float32) for i in range(3)]
    def beast(p):  # wolfish, blunt, in the old carver's manner: brow roll, slit eye, square muzzle with curled lip, laid-back ears
        q=(p-np.array(hc,np.float32))/1.42; q=np.stack([q@bx,q@by,q@bz],-1); up=-np.sign(float(by@np.array((1,0,0),np.float32))) or 1; y=q[...,1]*up; q=np.stack([q[...,0],y,q[...,2]],-1); m=np.stack([np.abs(q[...,0]),q[...,1],q[...,2]],-1)
        d=ell(q,(0,.05,.5),(1.18,1.25,1.7)); d=smin(d,ell(q,(0,.10,2.3),(.80,.72,1.75)),.5); d=smin(d,ell(q,(0,.30,3.75),(.72,.50,.62)),.25); d=smin(d,ell(m,(.62,.80,1.25),(.42,.36,.80)),.18); d=smin(d,ell(m,(.40,.62,3.95),(.26,.24,.30)),.12)
        jaw=rope(q,[(0,-.75,.6),(0,-1.15,2.0),(0,-1.05,3.3)],[.75,.52,.36]); d=smin(d,jaw,.22); d=np.maximum(d,-rope(q,[(0,-.52,1.7),(0,-.50,3.2),(0,-.35,4.4)],[.05,.20,.24]))
        d=np.maximum(d,-ell(m,(.88,.42,1.35),(.34,.20,.42))); d=smin(d,ell(m,(.76,.42,1.35),(.24,.19,.30)),.05); d=smin(d,rope(m,[(.75,.95,.2),(1.15,1.35,-1.1),(1.0,1.35,-2.6)],[.46,.42,.08]),.15); d=np.maximum(d,-rope(m,[(1.18,1.25,.0),(1.55,1.62,-1.2),(1.2,1.6,-2.2)],[.12,.22,.04]))
        return 1.42*smin(d,ell(m,(.30,.05,2.9),(.10,.55,.10)),.05)
    HP=np.array(horn,np.float32)
    def carve(p):  # the neck, cut with a row of overlapping scales
        d=rope(p,horn,hr,.25); i=np.zeros(p.shape[:-1],np.float32); near=d<.6
        if near.any(): q=p[near]; e=np.linalg.norm(q[:,None]-HP[None],axis=-1); j=e.argmin(1); a=HP[np.maximum(j-1,0)]; b=HP[np.minimum(j+1,len(HP)-1)]; ab=b-a; t=((q-a)*ab).sum(1)/(ab*ab).sum(1)*(np.minimum(j+1,len(HP)-1)-np.maximum(j-1,0))+np.maximum(j-1,0); c=a+(b-a)*(((q-a)*ab).sum(1)/(ab*ab).sum(1))[:,None]; o=q-c; w=np.arctan2(o[:,1],np.linalg.norm(o[:,[0,2]],axis=1)); f=(t*.80+.85*np.abs(w)/1.57)%1; g=((t>17)&(t<41)); i[near]=g*(.17*f**1.5-.05)*np.minimum(1,(t-17)/4)
        return d-i
    def head(p):
        d=carve(p)
        for pts,r in roots: d=smin(d,rope(p,pts,lambda q,r=r:r*(1.05-.12*q-.62*sstep(.72,1,q))+.10*math.sin(q*31+r*40)),.28)
        d=smin(d,rope(p,[lean(z) for z in range(56,72,2)],lambda q:1.5-.55*q),.5); d=d+.26*(vn(p*np.array((1.5,1.5,.45),np.float32))-.5)+.13*(vn(p*np.array((4.2,4.2,.8),np.float32)+7)-.5); return smin(d,beast(p),.22)
    lo=[G.x-7.6,G.y-5.2,58]; hi=[G.x+8.6,G.y+5.2,G.z+12.6]; S.add(mesh(head,lo,hi,.11,12500),WOOD)
    def shaft(p):
        z=p[...,2]; c=np.stack([.95*np.sin(z*.060)+.55*np.sin(z*.135+1),.5*np.sin(z*.07+2)],-1); q=p[...,:2]-c; a=np.arctan2(q[...,1],q[...,0]); r=np.hypot(q[...,0],q[...,1]); R_=1.36+.14*np.sin(z*.21)+.20*np.cos(3*a-z*.17+.6*np.sin(z*.2))+.09*np.cos(8*a+z*.10)
        for zz,aa,s in((21,-1.2,.55),(33,-2.4,.45),(47,-.8,.6),(54,2.2,.5),(12,-2.0,.4)): e=np.exp(-((z-zz)/1.5)**2-((np.angle(np.exp(1j*(a-aa))))/.55)**2); R_=R_+s*e-.42*s*np.exp(-((z-zz)/.45)**2-((np.angle(np.exp(1j*(a-aa))))/.17)**2)
        return np.maximum((r-R_)*.8+.12*(vn(p*np.array((3.5,3.5,.5),np.float32))-.5),np.maximum(z-59.5,3-z))
    S.add(mesh(shaft,(-3.6,-3.4,2.6),(3.6,3.4,60),.16,4200),WOOD)
    # leather grip, bound over a cord; two brass collars with cut marks
    wrap=[lean(lerp(34.5,45.5,i/150))+V((math.cos(i*.62),math.sin(i*.62),0))*(1.62+.05*math.sin(i*.9)) for i in range(151)]; S.add(sweep(wrap,.44,5,.75),leather("staff_grip",(.085,.034,.017)))
    for z0,h,r in((46.4,2.6,1.78),(31.4,2.4,1.74),(57.4,3.0,1.92)):
        T=place(lean(z0),aim(lean(z0+1)-lean(z0-1))); S.add(rev([(r-.3,0),(r+.12,.05),(r+.16,.35),(r,.5),(r,h-.5),(r+.16,h-.35),(r+.12,h-.05),(r-.3,h)],26,caps=(False,False)),BR,T)
        for k in range(7):   # cut marks of our own: hooks, moons and dots, no letters
            a=2*pi*k/7+z0; c=lambda u,v,a=a:V(((r+.05)*math.cos(a+u),(r+.05)*math.sin(a+u),h/2+v)); arc=lambda x,y,q,b,e:S.add(sweep([c(x+q/r*math.cos(t),y+q*math.sin(t)) for t in [lerp(b,e,i/9) for i in range(10)]],.075,5),BR,T)
            arc(0,0,.52,*((.4,3.6),(-1.2,2.0),(2.2,5.6))[k%3]); S.add(ball(c(0,(0,.05,-.05)[k%3]),.13,6,4),BR,T)
            if k%2: arc(0,0,.30,3.4,6.2)
            S.add(ball(c(.42,0),.10,6,4),BR,T)
    S.add(rev([(1.2,-.0),(1.75,3),(1.8,5.2),(1.5,5.4)],18),BR,place(lean(2.4)))
    st=S.put("staff",lean(0),.01,at=X0,rot=(0,0,ROT),thin=.8)
    # the gem: a long octagonal cut with a girdle and stepped facets, fire asleep inside
    n=N("gem"); a=n.noise(55,4,.6,None,1.2); g_=n.add("NewGeometry"); sn=n.add("VectorMath",operation="SNAP"); sn.inputs[1].default_value=(.02,)*3; n.link(g_.outputs["True Normal"],sn.inputs[0]); wn=n.add("TexWhiteNoise"); n.link(sn.outputs[0],wn.inputs["Vector"])   # every facet holds its own share of the fire
    fc_=n.ramp(wn.outputs["Value"],(.0,(.045,.0025,.0004)),(.40,(.22,.018,.0015)),(.72,(.75,.115,.008)),(1,(1,.34,.035))); hot=n.mix(n.ramp(a,(.35,.55),(.62,0)),fc_,(.10,.006,.001)); n.done((.050,.005,.001),.05,0,None,**{"IOR":1.9,"Transmission Weight":.0,"Coat Weight":1,"Coat Roughness":.02,"Emission Color":hot,"Emission Strength":2.1}); GEMM=n.m
    J=Part(); w=9; RR=[(1.15,-4.7,0),(2.05,-2.7,.5),(2.62,-.5,0),(2.72,.35,.5),(2.35,1.9,0),(1.55,3.3,.5)]; GP=[(r_*math.cos(2*pi*(k+o)/w),r_*.92*math.sin(2*pi*(k+o)/w),z) for r_,z,o in RR for k in range(w)]+[(0,0,-5.9),(.1,0,3.95)]; GF=[]
    for j in range(len(RR)-1):
        o0,o1=RR[j][2],RR[j+1][2]
        for k in range(w): k1=(k+1)%w; A_=j*w; B_=A_+w; GF+=[(A_+k,A_+k1,B_+k),(A_+k1,B_+k1,B_+k)] if o1>o0 else [(A_+k,A_+k1,B_+k1),(A_+k,B_+k1,B_+k)]
    GF+=[(len(GP)-2,(k+1)%w,k) for k in range(w)]+[(len(GP)-1,(len(RR)-1)*w+k,(len(RR)-1)*w+(k+1)%w) for k in range(w)]; J.add((GP,GF),GEMM); J.put("gem",(0,0,0),.01,at=V(X0)+RZ@G*.01,rot=(rad(4),rad(-6),.3+ROT),sharp=1)
    lamp("gem_glow",V(X0)+RZ@(G+V((-1.2,-6.0,.6)))*.01,.95,(1,.36,.07),.02)
    # the iron foot: a socket on three clawed legs, bolted
    F=Part(); F.add(rev([(4.9,0),(5.3,.15),(5.3,.7),(4.7,1.05),(3.4,1.3),(2.6,2.2),(2.25,3.6),(2.2,8.6),(2.55,8.9),(2.6,9.7),(2.2,10.0),(1.9,9.6)],30),FE); F.add(rev([(2.3,5.0),(2.55,5.1),(2.55,6.0),(2.3,6.1)],26,caps=(False,False)),BR)
    for k in range(3):
        a=2*pi*k/3-pi/2; u=V((math.cos(a),math.sin(a),0)); F.add(sweep(spline([u*2.2+V((0,0,8.2)),u*3.6+V((0,0,7.4)),u*3.4+V((0,0,4.4)),u*4.7+V((0,0,2.2)),u*6.2+V((0,0,1.1)),u*7.1+V((0,0,.55))],18),lambda q:.62+.35*sstep(.6,.95,q),9),FE); F.add(ball(u*7.0+V((0,0,.75)),(1.15,1.15,.8),12,7),FE); c=u.cross(V((0,0,1))); [F.add(sweep([u*7.4+c*x+V((0,0,.95)),u*8.2+c*x*1.25+V((0,0,.55)),u*8.6+c*x*1.3+V((0,0,.05))],lambda q:.36-.25*q,6),FE) for x in(-.6,0,.6)]
    F.put("staff_holder",(0,0,0),.01,at=X0,rot=(0,0,rad(4)))

WHISK=N("whisker").done((.75,.72,.66),.4)
# ================================================================ books and the cat
def tome(name,w,d,h,m,at,rot,clasp=True,seed=0):  # closed book lying flat, its spine to -Y. Centimetres
    B=Part(); g=random.Random(seed); sag=lambda x,y:-.10*(1-(2*x/w)**2)*(1-(2*y/d)**2)
    for z in(0,h-.38): B.add(shell(lambda u,v,z=z:(u*w/2,v*d/2,z+.38+(sag(u*w/2,v*d/2) if z else 0)+.06*math.sin(u*5+z)),[-1,-.985]+[lerp(-.96,.96,i/14) for i in range(15)]+[.985,1],[-.93,-.8,-.4,0,.4,.8,.985,1],.38),m)
    B.add(grid([[V((x,-d/2*.93-1.05*math.sin(t)**.7*1.0+.0,h/2-h/2*math.cos(t))) for t in [pi*i/14 for i in range(15)]]+[V((x,-d/2*.93+.5*1,h/2+(h/2-.35)*math.cos(t))) for t in [pi*i/14 for i in range(15)]] for x in [lerp(-w/2,w/2,i/12) for i in range(13)]],True,(True,True)),m)
    for q in(-.72,-.28,.24,.70): B.add(sweep([(q*w/2,-d/2*.93-1.05*math.sin(t)**.7,h/2-h/2*math.cos(t)) for t in [lerp(.05,pi-.05,i/14) for i in range(15)]],.32,7,.8),m)
    rows=[]   # the leaves: a wavy block, set back from the boards
    for k in range(15): z=lerp(.36,h-.36,k/14); j=[g.uniform(-.10,.10) for _ in range(4)]; e=w/2-.55; f=d/2-.45; rows.append([V((x+(j[i%4]),y+(j[(i+1)%4]),z+(sag(x,y)*k/14))) for i,(x,y) in enumerate([(-e,-f)]+[(lerp(-e,e,q/8),f-.12*math.sin(q*1.3+seed)) for q in range(9)][:0]+[(-e*.33,-f),(e*.33,-f),(e,-f),(e,-f*.3),(e,f*.3),(e,f),(e*.33,f),(-e*.33,f),(-e,f),(-e,f*.3),(-e,-f*.3)])])
    B.add(grid(rows,True,(True,True)),LEAVES)
    for x in(-1,1):
        for y in(-.93,1): c=V((x*w/2,y*d/2,h)); T=place(c); B.add(grid([[V((x*.05,-y*.0,z)),V((-x*2.5,0,z)),V((-x*1.5,-y*1.5*abs(1),z)),V((0,-y*2.5,z))] for z in(.0,.10)],True,(True,True)),TOMEB,T); B.add(rivet(c+V((-x*.75,-y*.75,.08)),(0,0,1),.42),TOMEB); B.add(slab(c+V((-x*1.1,y*.03,-.2)),(2.4,.12,.5)),TOMEB); B.add(slab(c+V((x*.03,-y*1.1,-.2)),(.12,2.4,.5)),TOMEB)
    if clasp: [B.add(sweep([(x*w*.28,d/2-1.6,h+.06),(x*w*.28,d/2+.05,h+.02),(x*w*.28,d/2+.16,h*.5),(x*w*.28,d/2+.05,.1)],.55,6,.25),STRAPB) for x in(-1,1)]
    return B.put(name,(0,0,0),.01,at=at,rot=rot,thin=.65)
def ropet(p,pts,rad_):  # distance to a tapering line and how far along it, 0..1
    d=np.full(len(p),1e3,np.float32); s=np.zeros(len(p),np.float32); P=[np.array(q,np.float32) for q in pts]; m=len(P)
    for i in range(m-1): a,b=P[i],P[i+1]; ab=b-a; t=np.clip(((p-a)@ab)/max(ab@ab,1e-9),0,1); ra,rb=rad_(i/(m-1)),rad_((i+1)/(m-1)); e=np.linalg.norm(p-a-t[:,None]*ab,axis=1)-(ra+(rb-ra)*t); k=e<d; d[k]=e[k]; s[k]=(i+t[k])/(m-1)
    return d,s
if want("cat"):
    n=N("leaves"); w=n.add("TexWave",bands_direction="Z"); w.inputs["Scale"].default_value=170; w.inputs["Distortion"].default_value=1.6; w.inputs["Detail"].default_value=3; n.link(n.co,w.inputs["Vector"]); a=n.noise(16,7,.7); LEAVES=n.done(n.mix(n.ramp(w.outputs["Fac"],(.25,.75),(.6,0)),n.mix(n.ramp(a,(.35,.6),(.65,0)),(.52,.38,.22),(.20,.12,.055)),(.10,.055,.025)),.85,0,n.bump(w.outputs["Fac"],.7,.0009))
    TOMEB=cast("tome_brass",(.46,.30,.12),.38,0,.35); STRAPB=leather("tome_strap",(.05,.022,.012)); CS=.885; C0=V((-1.000,1.300,DESK_Z)); CR=math.atan2(1.0,1.30); BK=V((-1.030,1.285,DESK_Z))
    tome("cat_book_low",28.5,20.5,4.7,leather("tome_red",(.125,.026,.016)),BK,(0,0,rad(12)),True,2); tome("cat_book_high",27,19.5,3.7,leather("tome_green",(.036,.056,.034)),BK+V((.004,-.002,.0475)),(0,0,rad(21)),True,5)
    # the cat, centimetres, asleep in a curl. -Y is towards the mage. Spine from rump (right) round the back to the neck (left)
    spine=spline([(9.8,-3.6,5.3),(11.2,1.2,6.2),(8.6,5.6,6.9),(3.0,8.0,7.2),(-3.2,7.4,6.9),(-8.4,4.2,6.2),(-10.4,-.6,5.6),(-9.4,-5.0,5.4)],26); sr=lambda t:float(np.interp(t,[0,.12,.3,.5,.7,.85,1],[5.3,6.2,6.9,7.0,6.3,5.4,4.0]))
    tail=spline([(13.2,-3.0,3.6),(14.6,-7.6,2.6),(11.0,-12.0,2.0),(5.0,-13.6,1.9),(-.6,-13.9,2.0),(-3.9,-12.6,2.3)],22); tr=lambda t:float(np.interp(t,[0,.2,.8,.95,1],[2.0,1.75,1.75,1.45,.8]))
    foot=spline([(11.0,-7.6,2.4),(7.0,-10.4,1.6),(2.4,-11.2,1.5)],8); fr=lambda t:1.75-.25*t
    paw=spline([(-14.0,-4.2,3.4),(-14.2,-9.4,2.0),(-10.4,-13.2,1.6),(-6.6,-13.8,1.5)],10); pr=lambda t:2.1-.45*t; paw2=spline([(-6,-6,2.4),(-4.4,-10.4,1.7),(-2.2,-11.6,1.6)],8)
    HC=np.array((-7.5,-9.3,6.2),np.float32); hf=V((.30,-.90,-.32)).normalized(); up=V((.20,0,1)); hx=hf.cross(up).normalized(); hu=hx.cross(hf); HMc=np.array([[*hx],[*hf],[*hu]],np.float32)   # head frame: x across, y to the nose, z up
    HS=1.13; toH=lambda p:(p-HC)@HMc.T/HS
    def ears(m):
        b,t=np.array((2.15,-.75,2.0),np.float32),np.array((3.55,-1.35,6.15),np.float32); e=t-b; L=np.linalg.norm(e); e=e/L; f=np.array((.42,.90,.0),np.float32); f-=e*(f@e); f/=np.linalg.norm(f); c=np.cross(e,f); q=m-b; x,y,z=q@c,q@f,q@e; w=np.clip(z/L,0,1.0); r_=1.72*(1-w)**.72*(1+.18*np.sin(w*3.1)); out=np.sqrt(x*x+(y/.62)**2+1e-6)-r_; inn=np.sqrt(x*x+((y-.55)/.62)**2+1e-6)-(r_-.20); d=np.maximum(np.maximum(out*.62,z-L),-z-.8); return np.maximum(d,-np.maximum(inn*.62,-(z-.35))),z/L,inn
    def headsd(p):
        q=toH(p); m=np.concatenate([np.abs(q[...,:1]),q[...,1:]],-1); d=ell(q,(0,-1.1,.35),(3.55,3.8,3.05)); d=smin(d,ell(q,(0,1.05,.75),(2.6,2.2,1.85)),1.0); d=smin(d,ell(m,(2.05,.25,-1.0),(1.95,2.3,1.75)),.9); d=smin(d,rope(q,[(0,1.4,.55),(0,2.5,.12),(0,3.25,-.40)],[1.45,1.18,.85]),.55)
        d=smin(d,ell(m,(.80,3.0,-1.10),(1.08,1.0,.82)),.28); d=smin(d,ell(q,(0,2.6,-1.85),(.95,1.0,.60)),.25); d=smin(d,ell(m,(1.55,2.15,.42),(1.0,.80,.80)),.35); d=np.maximum(d,-rope(m,LID,[.05,.13,.13,.05])); d=np.maximum(d,-rope(q,[(0,4.12,-.75),(0,3.95,-1.35)],[.05,.07])); d=np.maximum(d,-rope(m,[(0,3.88,-1.40),(.75,3.62,-1.68),(1.45,2.9,-1.5)],[.07,.07,.03]))
        d=smin(d,ell(q,(0,3.80,-.46),(.55,.40,.36)),.10); return HS*smin(d,ears(m)[0],.35)
    LID=[(.80,3.05,-.02),(1.35,3.05,-.28),(2.02,2.62,-.10),(2.55,2.05,.35)]
    def toes(p,c,dr,w=1.0):
        dr=V(dr).normalized(); sd=dr.cross(V((0,0,1))); return np.min([ell(p,tuple(V(c)+dr*(.75-.22*abs(k)*1.1)+sd*k*.86*w+V((0,0,.1))),(.80,.80,.74),np.array([[*dr],[*sd],[0,0,1]]).T) for k in(-1.4,-.5,.5,1.4)],0)
    def cat(p):
        d=rope(p,spine,sr,1.2); d=smin(d,ell(p,(0,0,3.8),(9.5,7.5,4.6)),2.0); d=smin(d,ell(p,(8.6,-5.4,5.0),(6.1,4.7,5.2),np.array(Euler((0,rad(14),rad(-14))).to_matrix())),.75); d=smin(d,ell(p,(-11.0,-3.0,4.6),(3.6,4.4,4.3)),1.2)
        d=smin(d,smin(rope(p,paw,pr,.3),toes(p,paw[-1],(1,-.12,0)),.22),.5); d=smin(d,smin(rope(p,foot,fr,.3),toes(p,foot[-1],(-1,-.1,0),1.05),.22),.4); d=smin(d,smin(rope(p,paw2,lambda t:1.7-.2*t,.3),toes(p,paw2[-1],(1,-.5,0)),.2),.4); d=smin(d,rope(p,tail,tr,.3),.35)
        d=d+.30*(vn(p*np.array((.55,.55,.8),np.float32)+3)-.5)+.12*(vn(p*1.9)-.5); d=smin(d,headsd(p),.55); return np.maximum(d,-p[...,2]+.0)
    VS,FS=mesh(cat,(-17,-17,-.4),(18.5,16,14.6),.24,9500)
    X=np.array(VS,np.float32); 
    def study(X):  # flow of the fur, its length and its colour, for points on the skin
        f0=np.zeros((len(X),3),np.float32); wt=np.zeros(len(X),np.float32); L=np.zeros(len(X),np.float32)
        ds,ts=ropet(X,spine,sr); dt,tt=ropet(X,tail,tr); dp,tp=ropet(X,paw,pr); df,tf=ropet(X,foot,fr); d2,t2=ropet(X,paw2,lambda t:1.6); q=toH(X); m=np.concatenate([np.abs(q[:,:1]),q[:,1:]],1); core=headsd(X); de,ez,inn=ears(m); dh=ell(X,(8.6,-5.4,5.0),(6.1,4.7,5.2),np.array(Euler((0,rad(14),rad(-14))).to_matrix()))
        def tang(pts,t,sgn): P=np.array(pts,np.float32); i=np.clip((t*(len(P)-1)).astype(int),0,len(P)-2); v=P[i+1]-P[i]; return sgn*v/np.linalg.norm(v,axis=1,keepdims=True)
        def addf(v,d,k,l): w=np.exp(-np.maximum(d,0)/k); f0[:]+=v*w[:,None]; wt[:]+=w; L[:]+=l*w
        down=np.array((0,0,-1),np.float32); addf(tang(spine,ts,-1)+down*.45,ds,.5,1.9); addf(tang(tail,tt,1),dt,.25,2.0); addf(tang(paw,tp,1),dp,.25,np.where(tp>.62,.32,.9)); addf(tang(foot,tf,1),df,.25,np.where(tf>.6,.32,.8)); addf(tang(paw2,t2,1),d2,.25,.35); hv=X-np.array((10.5,-3.5,11),np.float32); addf(hv/np.linalg.norm(hv,axis=1,keepdims=True)+np.array((.2,0,-.3),np.float32),dh,.35,1.55)
        hv=X-(HC+HMc.T@np.array((0,5.2,-.3),np.float32)); hv/=np.linalg.norm(hv,axis=1,keepdims=True); back=np.clip((3.6-q[:,1])/4.5,0,1); ruff=np.clip((-q[:,2]-.2)/1.6,0,1)*np.clip((np.abs(q[:,0])-1.2)/1.5,0,1); addf(hv*3,core*2.2,.25,.28+.65*back+.9*ruff); er=(de<.12)&(ez>.1); f0[er]=(HMc.T@np.array((0,0,1),np.float32))+np.sign(q[er,:1])*HMc[0]*.35; L[er]=.42*wt[er]
        f0/=np.linalg.norm(f0,axis=1,keepdims=True)+1e-6; L/=wt+1e-6; inhead=(core<np.minimum.reduce([ds,dt,dp,df,dh])+.0)|(core<.10)
        g=(vn(X*.9+11)-.5); base=np.array((.29,.222,.155),np.float32)[None]*(1+.5*(vn(X*2.3)-.5))[:,None]; dark=np.array((.017,.013,.011),np.float32); pale=np.array((.66,.56,.44),np.float32); mixc=lambda c,k,to:c*(1-k[:,None])+to*k[:,None]; ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
        hz=X[:,2]; side=np.clip((hz-2)/9,0,1); st=np.sin(ts*52+g*3.0+hz*.12); c=mixc(base,ss(-.10,.30,st)*.97,dark); ridge=np.exp(-((ds+0)/9)**2)*ss(10.2,12.6,hz); c=mixc(c,ridge*.75,dark)
        k=(dh<np.minimum(ds,df)-.0)&~inhead; r_=np.linalg.norm((X-np.array((12.5,-6,-1.0),np.float32))[:,[0,2]],axis=1); c2=mixc(base,ss(-.05,.35,np.sin(r_*1.95+g*2.2))*.95,dark); c=np.where(k[:,None],c2,c); belly=ss(3.4,.6,hz)*(ds<1.5); c=mixc(c,belly*.35,pale*.7)
        k=(dt<np.minimum.reduce([ds,dh,df,dp,d2,core])+.05); c2=mixc(base*.95,ss(-.15,.2,np.sin(tt*44))*.96,dark); c2=mixc(c2,ss(.86,.93,tt),dark); c=np.where(k[:,None],c2,c)
        for dd,t,b in((dp,tp,.45),(df,tf,.45),(d2,t2,.2)): k=(dd<np.minimum.reduce([ds,dh,dt,core])+.05); c2=mixc(base,ss(.2,.7,np.sin(t*17))*.7,dark); c2=mixc(c2,ss(b,b+.22,t),pale); c=np.where(k[:,None],c2,c)
        ax,y,z=m[:,0],q[:,1],q[:,2]; hc=base*1.05; crown=ss(.7,1.5,z)*ss(3.3,2.2,y)*(z>.6); hc=mixc(hc,crown*ss(.0,.45,np.cos(ax*4.3+.25*np.sin(y*2)))*.95,dark); chk=np.sin(ax*.9+(z+.35*ax)*3.1+.6); hc=mixc(hc,ss(.1,.5,chk)*ss(1.5,2.2,ax)*ss(2.8,1.6,y)*(z<1.6)*.92,dark); muz=np.maximum(ss(1.75,1.0,np.sqrt((ax/1.35)**2+((z+1.25)/1.05)**2))*ss(1.6,2.8,y),ss(-1.5,-2.3,z)); hc=mixc(hc,muz,pale*1.05); lid=np.array([99.]*len(X),np.float32); 
        for a_,b_ in zip(LID[:-1],LID[1:]): a_,b_=np.array(a_,np.float32),np.array(b_,np.float32); u=np.clip(((m-a_)@(b_-a_))/((b_-a_)@(b_-a_)),0,1); lid=np.minimum(lid,np.linalg.norm(m-a_-u[:,None]*(b_-a_),axis=1))
        hc=mixc(hc,ss(.95,.45,lid)*.75,pale*.8); hc=mixc(hc,ss(.36,.17,lid),dark*.35); nose=ss(.62,.42,np.sqrt((q[:,0]/1.05)**2+((q[:,1]-4.0)/1.3)**2+((q[:,2]+.45)/.85)**2)); hc=mixc(hc,nose,np.array((.20,.075,.062),np.float32)); mouth=(np.abs(q[:,0])<.10)&(q[:,1]>3.5)&(q[:,2]<-.75)&(q[:,2]>-1.45); hc=mixc(hc,mouth*.8,dark); ei=ss(.30,-.10,inn)*(ez>.12)*(de<.3); hc=mixc(hc,ei*.85,np.array((.30,.165,.125),np.float32)); rim=(de<.15)&(ez>.72); hc=mixc(hc,rim*.8,dark); c=np.where(inhead[:,None],hc,c); L=np.where(nose>.3,0,L); L=np.where(inhead&(lid<.24),0,L); L=np.where(inhead&(ei>.4),L*1.3,L)
        return f0,L,np.clip(c,0,1),inhead,inn,ez,de
    n=N("fur"); at=n.add("Attribute",attribute_name="Col"); f=n.noise(420,3,.6); c=n.mix(n.ramp(f,(.35,.45),(.65,0)),at.outputs["Color"],n.mix(1,at.outputs["Color"],(.35,.33,.32),"MULTIPLY")); FUR=n.done(c,.58,0,None,**{"Specular IOR Level":.28,"Sheen Weight":.07,"Sheen Roughness":.45,"Sheen Tint":(1,.92,.85)})
    def furry(name,P,F,C,Nn=None):
        me=bpy.data.meshes.new(name); me.from_pydata((np.asarray(P)*.01).tolist(),[],F); a=me.color_attributes.new("Col","FLOAT_COLOR","POINT"); a.data.foreach_set("color",np.concatenate([C,np.ones((len(C),1))],1).astype(np.float32).ravel()); me.materials.append(FUR); me.polygons.foreach_set("use_smooth",[True]*len(me.polygons))
        if Nn is not None: me.normals_split_custom_set_from_vertices((Nn/np.linalg.norm(Nn,axis=1,keepdims=True)).tolist())
        o=bpy.data.objects.new(name,me); col.objects.link(o); return o
    _,_,CC,*_=study(X); body=furry("cat",X,FS,CC*.7); body.location=C0+V((0,0,.0838)); body.scale=(CS,)*3; body.rotation_euler=(0,0,CR)
    # coat: locks of hair as thin blades, laid along the flow, only where the mage can see
    me=body.data; tri=np.array([t for f in FS for t in ([f] if len(f)==3 else [(f[0],f[1],f[2]),(f[0],f[2],f[3])])]); A,B_,C_=X[tri[:,0]],X[tri[:,1]],X[tri[:,2]]; nn=np.cross(B_-A,C_-A); ar=np.linalg.norm(nn,axis=1)/2; nn/=2*ar[:,None]+1e-9; vn_=np.zeros_like(X); [np.add.at(vn_,tri[:,i],nn*ar[:,None]) for i in range(3)]; vn_/=np.linalg.norm(vn_,axis=1,keepdims=True)+1e-9
    ey=np.array(Euler((0,0,-CR)).to_matrix()@(EYE-body.location)*(100/CS),np.float32); ce=(A+B_+C_)/3; see=((ey-ce)*nn).sum(1)/np.linalg.norm(ey-ce,axis=1); hq=toH(ce); inh=np.linalg.norm(hq-np.array((0,1,0)),axis=1)<5.6; pw=ar*(see>-.30)*np.where(inh,3.4,1.0)*(ce[:,2]>.15); G_=np.random.default_rng(3); NT=20500; i=G_.choice(len(tri),NT,p=pw/pw.sum()); u,v=G_.random((2,NT)); k=u+v>1; u[k]=1-u[k]; v[k]=1-v[k]; w=1-u-v; bl=lambda Z:(Z[tri[i,0]]*w[:,None]+Z[tri[i,1]]*u[:,None]+Z[tri[i,2]]*v[:,None]); P=bl(X).astype(np.float32); Nn=bl(vn_); Nn/=np.linalg.norm(Nn,axis=1,keepdims=True)
    fl,L,Cc,ih,*_=study(P); lock=np.stack([vn(P*1.15+s_) for s_ in(0,17,31)],-1)-.5; fl=fl+lock*1.15+G_.normal(0,.10,(NT,3)); fl-=Nn*(fl*Nn).sum(1)[:,None]; fl/=np.linalg.norm(fl,axis=1,keepdims=True)+1e-6; ln=(L*G_.uniform(.65,1.25,NT))[:,None]; wd=(np.where(ih,.040,.076)*G_.uniform(.7,1.3,NT))[:,None]; sd=np.cross(Nn,fl); lift=G_.uniform(.16,.38,NT)[:,None]*np.where(ih,.8,1)[:,None]
    r0=P-Nn*.05; md=P+fl*ln*.52+Nn*ln*lift*.80; tp_=P+fl*ln+Nn*ln*lift*.85+np.array((0,0,-.10))*ln; BP=np.stack([r0,md+sd*wd,md-sd*wd,tp_],1).reshape(-1,3); BF=[q for j in np.nonzero(ln[:,0]>.05)[0].tolist() for q in((4*j,4*j+2,4*j+1),(4*j+3,4*j+1,4*j+2))]; tone=G_.uniform(.82,1.18,NT)[:,None]; BC=np.stack([Cc*.55*tone]+[Cc*1.0*tone]*2+[np.clip(Cc*1.25*tone+.012,0,1)],1).reshape(-1,3); BN=np.stack([Nn+fl*.15]*3+[Nn+fl*.25],1).reshape(-1,3)
    coat=furry("cat_coat",BP,BF,BC,BN); coat.parent=body
    W_=Part(); toW=lambda q:V(HC+HMc.T@np.array(q,np.float32)*HS)   # whiskers and brows
    for s_ in(-1,1):
        for k,(y,z,a,l) in enumerate(((3.3,-1.0,.10,5.2),(3.1,-1.2,-.12,5.6),(3.3,-1.35,-.32,4.8),(2.9,-.95,.28,4.6),(3.0,-1.4,-.5,4.0))): b=(s_*1.25,y,z); W_.add(sweep(spline([toW(b),toW((s_*(1.25+l*.5),y-.6,z+a*l*.5+.35)),toW((s_*(1.25+l*.95),y-2.0,z+a*l-.35))],7),lambda q:.030*(1-.8*q),4),WHISK)
        for k in range(3): W_.add(sweep(spline([toW((s_*(1.3+.2*k),2.5,1.25)),toW((s_*(1.7+.5*k),3.0,2.8)),toW((s_*(2.3+.8*k),2.5,4.1-.4*k))],6),lambda q:.024*(1-.8*q),4),WHISK)
    q=W_.put("cat_whiskers",(0,0,0),.01,parent=None); q.parent=body

# ================================================================ the mode ring, the brazier with its bellows, the scrying bowl
def signs(P,m,T,r,z,k0,n,size=.30):  # cut marks round a rim, our own: hooks, moons, dots
    for k in range(n):
        a=2*pi*k/n+k0; c=lambda u,v:T@V((r*math.sin(a+u/r),-r*math.cos(a+u/r),z+v)); b,e=((.4,3.6),(-1.2,2.0),(2.2,5.6),(3.4,6.4))[k*3%4]; P.add(sweep([c(size*math.cos(t),size*math.sin(t)) for t in [lerp(b,e,i/7) for i in range(8)]],.06,4),m); P.add(ball(c((k%3-1)*.12,0),.09,6,4),m)
if want("ring") or want("brazier") or want("bowl"): OLDB=cast("old_bronze",(.33,.205,.10),.36,95,.28,rust=(.06,.075,.05)); GILT=cast("worn_gilt",(.62,.41,.16),.28,0,.3); BLACKI=cast("black_iron",(.085,.085,.09),.46,120,.3,rust=(.085,.038,.017)); OLDS=cast("old_silver",(.40,.41,.43),.27,85,.25)
if want("ring"):
    C=V((.908,1.030,DESK_Z)); F=(EYE-(C+V((0,0,.062)))); F=(F.normalized()+V((0,0,.22))).normalized(); RM=aim(F,(0,0,1)); RM=aim(F,V((0,0,1)).cross(F)); ctr=V((0,0,6.2)); S=Part(); T=place(ctr,RM)   # RM: z to the eye, x to the right, y up or down
    S.add(rev([(3.3,0),(3.45,.12),(3.4,.55),(2.7,.85),(2.35,1.25),(1.2,1.55),(.85,2.0),(1.05,2.35),(.8,2.7),(.75,3.4)],34),OLDB); S.add(rev([(2.95,.62),(3.12,.66),(3.0,.86),(2.8,.86)],34,caps=(False,False)),GILT); signs(S,GILT,place((0,0,0)),2.52,1.08,0,9,.17)
    S.add(sweep([V((0,0,2.6)),ctr-F*1.6+V((0,0,-1.4)),ctr-F*1.05],lambda q:.75-.1*q,10),OLDB); S.add(rev([(2.3,-1.0),(2.45,-.8),(2.45,-.6),(1.7,-.5),(1.7,.45),(1.5,.62),(1.15,.62),(1.0,.45),(.55,.5),(.45,.8),(.1,.85)],30,M=T),BLACKI)
    up=(RM.transposed()@V((0,0,1))); ua=math.atan2(up.x,-up.y); D=lambda rr,z,da=0:T@V((rr*math.sin(ua+da),-rr*math.cos(ua+da),z))   # a sprung tongue, fixed above, that drops into the notch
    S.add(sweep([D(1.9,-1.05),D(3.3,-1.0),D(4.15,-.5),D(4.1,.15),D(3.5,.35)],lambda q:.42-.16*q,8),BLACKI); S.add(ball(D(4.2,-.3),.52,10,7),GILT); S.put("ring_stand",(0,0,0),.01,at=C)
    P=Part(); bump5=lambda a:min(abs((a-k*2*pi/5+pi)%(2*pi)-pi) for k in range(5))
    def ringmod(a,x,y,z):
        rr=math.hypot(x,y)+1e-9; d=bump5(a); k=(rr>2.9)*(-.62*max(0,1-(d/.135)**1.3)+.10*max(0,1-abs(d-.19)/.06)); return (x*(rr+k)/rr,y*(rr+k)/rr,z)
    P.add(rev([(1.95,-.5),(2.9,-.55),(3.28,-.40),(3.40,-.12),(3.40,.20),(3.25,.45),(3.02,.56),(2.93,.46),(2.18,.46),(2.10,.58),(1.95,.52),(1.92,0)],120,mod=ringmod,caps=(False,False)),GILT);
    P.add(grid([[V((rr*math.sin(a),-rr*math.cos(a),z)) for a in [2*pi*i/60 for i in range(60)]] for rr,z in((1.92,0),(1.95,-.5))],True),GILT)
    for k in range(5):   # between the notches: one to five pips, and a twist of cord
        a0=2*pi*k/5; c=lambda a,rr,z=.47:V((rr*math.sin(a),-rr*math.cos(a),z)); [P.add(ball(c(a0+(j-k/2)*.098,2.56),(.105,.105,.09),7,5),OLDS) for j in range(k+1)]
        a1,a2=a0+.36,a0+2*pi/5-.36; [P.add(sweep([c(lerp(a1,a2,i/16),2.56+.17*math.cos(lerp(0,3*pi,i/16)+q*pi),.50+.06*math.sin(lerp(0,3*pi,i/16)*2+q*pi)) for i in range(17)],.085,5),OLDB) for q in(0,1)]
    P.put("ring_mode",(0,0,0),.01,at=C+ctr*.01,thin=.8,rot=(RM@Euler((0,0,ua)).to_matrix()).to_euler())
if want("brazier"):
    C=V((.948,1.195,DESK_Z)); B=Part(); R.seed(4)
    B.add(rev([(1.2,3.0),(3.0,3.1),(4.6,3.9),(5.6,5.2),(6.0,6.6),(6.15,7.2),(6.65,7.5),(6.7,7.85),(6.2,8.0),(5.75,7.7),(5.5,6.6),(4.6,5.4),(2.0,4.8),(.2,4.7)],44),OLDB); B.add(sweep([(6.42*math.cos(a),6.42*math.sin(a),7.3+.0*a) for a in [2*pi*i/48 for i in range(49)]],.20,6,caps=False),GILT); [B.add(ball((5.93*math.cos(a),5.93*math.sin(a),6.15),(.24,.24,.24),7,5),GILT) for a in [2*pi*i/26 for i in range(26)]]; signs(B,GILT,place((0,0,0)),5.32,4.95,.2,13,.32)
    for k in range(3):   # bent legs with a beast paw, and a grim little face where they join
        a=2*pi*k/3-2.35; u=V((math.cos(a),math.sin(a),0)); c=u.cross(V((0,0,1))); B.add(sweep(spline([u*4.6+V((0,0,4.8)),u*5.9+V((0,0,4.2)),u*6.1+V((0,0,2.7)),u*5.0+V((0,0,1.5)),u*5.3+V((0,0,.7)),u*6.0+V((0,0,.5))],16),lambda q:.95-.45*math.sin(pi*q*.85),9),BLACKI); [B.add(ball(u*6.25+c*x+V((0,0,.42)),(.50,.42,.42),8,6),BLACKI) for x in(-.55,0,.55)]
        f=u*5.95+V((0,0,4.7)); B.add(ball(f,(.95,.95,1.15),10,8),BLACKI); B.add(ball(f+u*.8+V((0,0,-.35)),(.5,.5,.4),8,6),BLACKI); [B.add(ball(f+u*.62+c*x*.42+V((0,0,.28)),.24,7,5),GILT) for x in(-1,1)]; [B.add(sweep(spline([f+c*x*.5+V((0,0,.8)),f+c*x*1.15+V((0,0,1.5)),f+c*x*.95+u*.4+V((0,0,2.3))],7),lambda q:.30-.24*q,6),BLACKI) for x in(-1,1)]
    B.put("brazier",(0,0,0),.01,at=C,thin=.72)
    n=N("coal"); a=n.noise(75,6,.7); f=n.noise(300,4,.7); cv=n.cavity(.016); hot=n.ramp(cv,(.10,(1,.22,.020)),(.42,(.50,.040,.003)),(.72,(.02,.001,0))); crack=n.ramp(a,(.42,(1,.20,.02)),(.52,(.10,.008,0)),(.60,(0,0,0))); ash=n.mix(n.ramp(f,(.45,0),(.7,1)),(.006,.005,.005),(.055,.050,.047)); COAL=n.done(ash,.95,0,n.bump(f,.6,.0015),**{"Emission Color":n.mix(.55,hot,crack,"ADD"),"Emission Strength":1.1})
    K=Part()
    for i in range(46):
        q=math.sqrt((i+.5)/46); a=i*2.4; rr=q*5.0; z=5.75+1.75*(1-q*q)+R.uniform(-.25,.25)+(.5 if q>.8 else 0); g=ball((0,0,0),(R.uniform(.72,1.15),R.uniform(.65,1.0),R.uniform(.55,.85)),7,5); sd=R.uniform(0,99); E=place((rr*math.cos(a),rr*math.sin(a),z),Euler((R.uniform(0,6),R.uniform(0,6),0)).to_matrix()); K.add(([E@(p*(1+.38*noise.noise(p*1.4+V((sd,0,0))))) for p in g[0]],g[1]),COAL)
    K.put("brazier_coals",(0,0,0),.01,at=C,sharp=24)
    n=N("fire"); sp=n.add("SeparateXYZ"); n.link(n.co,sp.inputs[0]); mu=n.add("Math",operation="MULTIPLY"); mu.inputs[1].default_value=18; n.link(sp.outputs[2],mu.inputs[0]); lw=n.add("LayerWeight"); lw.inputs["Blend"].default_value=.35; c=n.mix(lw.outputs["Facing"],n.ramp(mu.outputs[0],(.0,(1,.20,.015)),(.30,(1,.52,.11)),(.9,(1,.34,.035))),(1,.13,.006)); FIRE=n.done((0,0,0),1,0,None,**{"Emission Color":c,"Emission Strength":3.6,"Specular IOR Level":0,"Alpha":n.ramp(lw.outputs["Facing"],(.10,.95),(.85,.05))})
    L=Part()
    for x,y,h,w,b in((-.4,-.5,4.9,.95,.5),(1.4,.3,3.6,.72,-.5),(-1.9,.5,3.1,.62,.4),(.4,1.3,3.9,.70,.7),(2.8,-.7,1.9,.42,-.3),(-3.1,-.6,1.7,.40,.3)): L.add(sweep(spline([(x,y,0),(x+b*.35,y,h*.28),(x-b*.35,y+.1,h*.62),(x+b*.5,y,h)],14),lambda q,w=w:w*(math.sin(pi*min(1,q*1.0+.12))**.8*(1-q)**.55*1.25+.02),9),FIRE)
    L.put("flame_brazier",(0,0,0),.01,at=C+V((0,0,.071)),sharp=180).visible_shadow=False; lamp("brazier_fire",C+V((-.005,-.012,.118)),.55,(1,.42,.12),.015)
    # bellows: two pear-shaped boards, a pleated leather lung, a brass nose in the coals. Its own X runs from the nose to the handles
    nose=C+V((.047,.045,.052)); ax=V((.56,.52,.60)).normalized(); fc=(EYE-nose).normalized(); BM=aim(fc,ax); BM=Matrix((ax,(fc-ax*fc.dot(ax)).normalized().cross(ax),(fc-ax*fc.dot(ax)).normalized())).transposed()
    def pear(q): return 3.6*(math.sin(pi*min(1,q*.93+.07)**1.35))**.62*(.45+.75*q) if q<.985 else 1.0
    outline=[lerp(0,1,i/16) for i in range(17)]; hinge=3.0; LN=10.2; oil=oldwood("bellows_wood",(.028,.013,.006),(.21,.095,.040),.8); LUNG=leather("bellows_leather",(.105,.042,.020))
    def board(P,th,z,top):
        rows=[]
        for q in outline: w=max(.75,pear(q)); x=hinge+q*LN; rows.append([V((x,s_*w,z+zz)) for s_,zz in((-1,.08),(-.96,0),(0,-.02),(.96,0),(1,.08),(1,th-.08),(.95,th),(0,th+.05),(-.95,th))])
        P.add(grid(rows,True,(True,True)),oil); h=[(hinge+LN-.3,.72),(hinge+LN+.8,.52),(hinge+LN+2.2,.50),(hinge+LN+3.4,.72),(hinge+LN+3.9,.35)]; P.add(grid([[V((x,s_*w,z+zz)) for s_,zz in((-1,.15),(-.6,0),(.6,0),(1,.15),(1,th-.12),(.6,th),(-.6,th),(-1,th-.12))] for x,w in h],True,(True,True)),oil)
        for i in range(1,16): q=i/16; w=max(.75,pear(q)); [P.add(rivet((hinge+q*LN,s_*(w-.28),z+(th+.02 if top else -.02)),(0,0,1 if top else -1),.15),GILT) for s_ in(-1,1)]
    op=rad(17); B=Part(); board(B,.55,-1.3,False); B.add(rev([(.95,2.9),(.85,2.2),(.62,1.6),(.50,.6),(.58,.45),(.58,.2),(.42,0),(.30,.1)][::-1],16,M=place((-.2,0,-.75),aim((1,0,0)))),GILT); B.add(slab((3.3,0,-.75),(1.5,2.1,1.7),ch=.2),oil)
    rows=[]   # pleats between the boards
    for j in range(9):
        t=j/8; row=[]
        for q in outline+outline[::-1]:
            k=len(row)<17; x=q*LN; w=max(.75,pear(q))*(.97-.14*abs(math.sin(t*4*pi))*min(1,q*2)); zt=t*(.25+x*math.sin(op)); row.append(V((hinge+x*math.cos(op*t),(-1 if k else 1)*w,-.78+zt)))
        rows.append(row)
    B.add(grid(rows,True,(True,True)),LUNG); bl=B.put("bellows",(0,0,0),.01,at=nose,rot=BM.to_euler())
    A=Part(); board(A,.55,0,True); A.add(rev([(1.1,0),(1.15,.12),(.9,.2),(.75,.12),(.1,.10)],16,M=place((hinge+LN*.62,0,.58))),GILT); A.add(knot(lambda x,y:(V((hinge+LN*.62+x,y,.60)),V((0,0,1))),1.75,.42,5,80,.10,.05),GILT)
    M_=Matrix.Translation((hinge,0,-.50))@Euler((0,-op,0)).to_matrix().to_4x4()@Matrix.Translation((-hinge,0,0)); A.P=[M_@q for q in A.P]; A.put("bellows_top",(hinge,0,-.5),.01,parent=bl)
    S=Part(); foot=nose+BM@V((.075,0,-.014)); h=(foot.z-DESK_Z)*100; o=(foot-C)*100; g=(o.x,o.y)   # a forked iron rest under it
    S.add(sweep([(g[0],g[1],0),(g[0],g[1],h-1.4)],.34,8),BLACKI); S.add(rev([(2.0,0),(2.1,.3),(.6,.8),(.4,1.4)],16,M=place((g[0],g[1],0))),BLACKI); w=BM@V((0,1,0)); S.add(sweep(spline([V((g[0],g[1],h+.6))+w*2.6,V((g[0],g[1],h-1.2))+w*1.8,V((g[0],g[1],h-1.6)),V((g[0],g[1],h-1.2))-w*1.8,V((g[0],g[1],h+.6))-w*2.6],14),.32,7),BLACKI); S.put("bellows_rest",(0,0,0),.01,at=C)
if want("bowl"):
    C=V((-.930,1.090,DESK_Z)); B=Part(); wob=lambda a,x,y,z:(x*(1+.012*math.sin(2*a+1)),y*(1+.010*math.sin(3*a)),z+.06*math.sin(3*a+1)*(z>5)); B.add(rev([(3.4,0),(3.6,.12),(3.5,.45),(2.5,.9),(2.1,1.4),(2.5,1.75),(4.4,2.3),(6.0,3.5),(6.75,5.0),(7.0,5.9),(7.35,6.15),(7.35,6.5),(7.05,6.62),(6.65,6.4),(6.3,5.0),(5.4,3.6),(3.6,2.7),(.2,2.45)],52,mod=wob),OLDS)
    B.add(sweep([(7.18*math.cos(a),7.18*math.sin(a),6.62+.06*math.sin(3*(a+pi/2)+1)) for a in [2*pi*i/56 for i in range(57)]],.17,6,caps=False),GILT); signs(B,GILT,place((0,0,0)),6.62,4.45,.1,15,.36); B.add(sweep([(7.02*math.cos(a),7.02*math.sin(a),5.5) for a in [2*pi*i/56 for i in range(57)]],.12,5,caps=False),GILT)
    for s_ in(-1,1): T=place((s_*7.0,0,5.0),Euler((0,0,0)).to_matrix()); B.add(ball((s_*7.0,0,5.1),(.65,.75,.75),9,7),OLDB); B.add(sweep([(s_*(7.5+.35*math.sin(a)),1.25*math.cos(a),4.3+1.25*math.sin(a)) for a in [2*pi*i/22 for i in range(23)]],.20,6,caps=False),OLDB)
    b=B.put("bowl",(0,0,0),.0091,at=C,rot=(0,0,rad(38))); n=N("scrying_water"); a=n.noise(26,5,.6,None,3.2); st=n.noise(520,2,.5); c=n.mix(n.ramp(a,(.46,0),(.74,1)),(.0006,.002,.005),(.10,.26,.46)); c=n.mix(n.ramp(st,(.70,0),(.76,1)),c,(.7,.85,1)); n.done((.004,.008,.014),.03,0,n.bump(n.noise(60,2,.4),.10,.001),**{"Emission Color":c,"Emission Strength":.9,"IOR":1.33})
    W=Part(); W.add(rev([(6.42,5.55),(6.36,5.48),(3.2,5.47),(.05,5.47)],44,mod=lambda a,x,y,z:(x*(1+.012*math.sin(2*a+1)),y*(1+.010*math.sin(3*a)),z),caps=(False,True)),n.m); W.put("bowl_water",(0,0,0),.0091,parent=b)
# ================================================================ the duck: an old idol that has sat on the sill for longer than the tower
if want("duck"):
    HD,HR_=np.array((0,-3.2,12.7),np.float32),np.array((3.3,3.6,3.2),np.float32)
    def onhead(cx,cz,pts): out=[]; [out.append(tuple(HD+HR_*(lambda v:v/np.linalg.norm(v))(np.array((.80+x*.55,-.60+x*.80,.16+z),np.float32))*1.0)) for x,z in pts]; return out
    EYE_R=onhead(0,0,[(.34*math.sin(t),.34*math.cos(t)) for t in [2*pi*i/14 for i in range(15)]]); LID_=onhead(0,0,[(x,-.10*math.cos(x/.24*pi/2)) for x in(-.24,-.12,0,.12,.24)])
    FE=[[(5.0,.2,8.3-k*1.3),(5.6,3.2,8.0-k*1.15),(4.2,6.6,7.7-k*.75),(2.6,8.4,7.5-k*.45)] for k in range(4)]
    def duck0(p):  # the smooth form: a plump breast, tail up, the bill long and slightly smiling
        x,y,z=p[...,0],p[...,1],p[...,2]; m=np.stack([np.abs(x),y,z],-1); d=ell(p,(0,.8,5.6),(5.1,6.4,4.6)); d=smin(d,rope(p,[(0,5.2,7.2),(0,7.6,8.6),(0,8.9,10.0)],[2.6,1.7,.7],.4),1.4); d=smin(d,rope(p,[(0,-2.4,7.0),(0,-3.0,10.6)],[3.3,2.6],.5),1.3); d=smin(d,ell(p,HD,HR_),.6)
        bill=smin(rope(p,[(0,-5.4,12.5),(0,-7.6,11.95),(0,-9.6,11.95)],[1.55,1.15,.95],.4),ell(p,(0,-8.8,11.75),(1.75,1.7,.62)),.5); d=smin(d,bill,.45); w=ell(m,(3.9,1.9,6.5),(1.75,5.0,3.1)); return smin(d,w,.2)
    def duck(p):
        x,y,z=p[...,0],p[...,1],p[...,2]; m=np.stack([np.abs(x),y,z],-1); d=duck0(p)
        d=np.maximum(d,-rope(m,[(0,-10.6,11.55),(1.25,-9.9,11.5),(1.75,-8.4,11.55),(1.6,-6.8,11.75),(1.95,-5.7,12.3)],[.16,.17,.17,.16,.05])); d=np.maximum(d,-rope(m,[(.45,-8.5,12.95),(.55,-7.9,12.98)],[.16,.10])); d=np.maximum(d,-rope(m,EYE_R,lambda q:.15)); d=np.maximum(d,-rope(m,LID_,lambda q:.08+.11*math.sin(pi*q)))
        cut=lambda e,w=.15,h=.24:h*np.exp(-(e/w)**2); flat=np.stack([0*x,y,z],-1); side=np.clip((m[...,0]-3.0)/.8,0,1); g=np.zeros_like(d)   # cuts are pressed in along the surface
        for f in FE: g=np.maximum(g,side*cut(rope(flat,[(0,v[1],v[2]) for v in f],lambda q:0.)))
        g=np.maximum(g,side*cut(rope(flat,[(0,-.9+(.25+1.25*i/18)*math.cos(i*.70),6.9+(.25+1.25*i/18)*math.sin(i*.70)) for i in range(19)],lambda t:0.))); a=np.arctan2(x,-(y+2.8)); neck=(y<3.2)*(z>8)
        for zz in(8.7,9.5): g=np.maximum(g,neck*cut(z-zz-.15*np.cos(a*9),.13))
        for k in range(3): g=np.maximum(g,(np.abs(a)<1.0)*(y<-1.8)*cut(z-(6.9-k*1.25)-.55*np.abs(((a*3.2+k*.5)%1)-.5),.13,.2))
        d=d+g
        base=np.maximum(np.maximum(np.abs(x)-5.9,np.abs(y-.8)-7.2),z-1.9); base=np.maximum(base,(np.abs(x)+np.abs(y-.8)-11.6)*.7); d=smin(d,base,.3); d=np.maximum(d,-ell(p,(4.6,-6.6,2.0),(1.9,1.5,1.0))); return d+.30*(vn(p*.55+5)-.5)+.15*(vn(p*1.9)-.5)
    C=V((-.985,2.85,.496)); IDOL=stone("idol_stone",(.105,.100,.094),(.42,.40,.365),5,.35); D=Part().add(mesh(duck,(-7,-11.2,-.6),(7,10.8,16.8),.17,5200),IDOL); a=-math.atan2(C.x,C.y)
    sc_=.0104; o=D.put("duck",(0,0,0),sc_,at=C,rot=(rad(-2),0,a+rad(-32))); smax=lambda a,b,k:-smin(-a,-b,k)
    def fall(p):  # what the night has laid on its head and back
        th=.95; lay=duck0(p-np.array((0,.1,th),np.float32))+.25*(vn(p*.8+2)-.5); top=np.maximum(np.minimum(14.7-p[...,2]+.10*(p[...,1]+3),np.maximum(8.9-p[...,2]-.10*p[...,1],1.2-p[...,1])),0-20)+1.3*(vn(p*.55+4)-.5); return smax(smax(lay,-duck0(p)-.25,.3),top,.6)
    Part().add(mesh(fall,(-6.6,-10,7.5),(6.6,10.8,17.6),.2,1500),SNOW).put("duck_snow",(0,0,0),sc_,parent=o)
# ================================================================ the key rack, hung on chains from a hook in the arch
if want("keys"):
    HI=cast("rack_iron",(.115,.113,.115),.42,60,.22,rust=(.11,.048,.02)); KM=[cast("key_iron",(.33,.325,.32),.40,0,.25,rust=(.17,.075,.03)),cast("key_brass",(.74,.50,.19),.34,0,.25),cast("key_silver",(.66,.67,.69),.32,0,.25),cast("key_bronze",(.52,.29,.12),.38,0,.25,rust=(.08,.13,.09))]
    C=V((1.872,2.875,1.300)); ra=-math.atan2(C.x,C.y)*.75; Z=Euler((0,0,ra)).to_matrix(); B=Part(); W=12.2; bars=(39.0,19.2,-.6,-20.4)   # C: middle of the rack; bars at these heights
    for k,z in enumerate(bars):
        B.add(sweep([V((x,0,z-.012*(x*x-W*W)*-.10+.12*math.sin(x*.4+k))) for x in [lerp(-W,W,i/16) for i in range(17)]],.62,4,.85,twist=0),HI)
        for s_ in(-1,1): B.add(sweep(spline([(s_*W,0,z),(s_*(W+1.9),0,z+.3),(s_*(W+2.5),0,z-1.5),(s_*(W+1.2),0,z-2.1),(s_*(W+.7),0,z-1.0)],12),lambda q:.60-.32*q,6),HI)
    for s_ in(-1,1): B.add(sweep([(s_*(W-.3),0,lerp(bars[-1],bars[0],i/60)) for i in range(61)],.50,4,twist=30),HI); [B.add(slab((s_*(W-.3),0,z),(1.7,1.7,1.7),ch=.2),HI) for z in bars]
    top=V((0,0,58)); link=lambda a,b,roll:B.add(sweep([a.lerp(b,.5)+aim(b-a)@(Euler((0,0,roll)).to_matrix()@V((.62*math.sin(t),0,(b-a).length*.68*math.cos(t)))) for t in [2*pi*i/9 for i in range(10)]],.22,4,caps=False),HI)
    for s_ in(-1,1):
        a,b=V((s_*(W-.3),0,bars[0]+.6)),top; n=9; [link(a.lerp(b,i/n),a.lerp(b,(i+1)/n),i%2*pi/2+.3) for i in range(n)]
    B.add(sweep([top+V((1.3*math.sin(t),0,.2+1.3*math.cos(t))) for t in [2*pi*i/16 for i in range(17)]],.34,7,caps=False),HI); B.add(sweep(spline([top+V((0,0,.5)),top+V((0,-1.2,1.1)),top+V((0,-1.3,2.6)),top+V((0,.1,3.6)),top+V((0,.6,8.5))],12),.42,7),HI)
    B.put("key_rack",(0,0,0),.01,at=C,rot=(0,0,ra))
    circ=lambda x,z,q,w=1,b=0,e=2*pi,n=18:[V((x+q*math.sin(t)*w,0,z+q*math.cos(t))) for t in [lerp(b,e,i/n) for i in range(n+1)]]
    for i in range(8):
        row,c=divmod(i,2); K=Part(); m=KM[(1,2,3,1,2,1,0,3)[i]]; x=(c-.5)*11.6+(.5,-.4,.3,-.6)[row]; L=(12.6,11.2,13.4,12.0,11.6,13.0,12.4,13.6)[i]; b=-4.6; w=.40   # origin: the point that rests on its hook
        if i==0: K.add(sweep(circ(0,-2.0,2.0),.42,7,1.3,caps=False),m)
        elif i==1: [K.add(sweep(circ(x_,z_,1.05),.34,7,1.3,caps=False),m) for x_,z_ in((0,-1.1),(-1.25,-3.1),(1.25,-3.1))]
        elif i==2: K.add(sweep([V((0,0,.2)),V((2.1,0,-2.1)),V((0,0,-4.4)),V((-2.1,0,-2.1)),V((0,0,.2)),V((.3,0,-.1))],.42,6,1.3),m); K.add(sweep(circ(0,-2.1,.8),.26,6,caps=False),m)
        elif i==3: [K.add(sweep(circ(x_,z_,1.15),.32,7,1.3,caps=False),m) for x_,z_ in((0,-1.05),(-1.15,-2.3),(1.15,-2.3),(0,-3.5))]
        elif i==4: K.add(sweep(spline([(0,0,-4.4),(-2.2,0,-2.6),(-1.9,0,-.3),(0,0,-.9),(1.9,0,-.3),(2.2,0,-2.6),(0,0,-4.4)],22),.40,7,1.3),m); K.add(sweep(circ(0,.05,.75),.24,6,caps=False),m)
        elif i==5: K.add(sweep(circ(0,-2.1,2.1,1.12),.44,7,1.3,caps=False),m); [K.add(sweep([(0,0,-2.1),(2.2*math.sin(t),0,-2.1+2.0*math.cos(t))],.24,6),m) for t in(pi/2,-pi/2,pi)]
        elif i==6: K.add(rev([(1.0,-.28),(2.15,-.32),(2.35,0),(2.15,.32),(1.0,.28),(.85,0)],24,caps=(False,False),M=place((0,0,-2.2),aim((0,-1,0)))),m); K.add(sweep(circ(0,-2.2,1.55),.20,5,caps=False),m)
        else: [K.add(sweep(spline([(0,0,-4.8),(s_*.5,0,-4.0),(s_*1.9,0,-2.9),(s_*1.95,0,-1.2),(0,0,.0),(-s_*.6,0,.05)],16),.38,7,1.3),m) for s_ in(-1,1)]; [K.add(sweep(spline([(0,0,-4.2),(s_*.35,0,-3.1),(s_*1.05,0,-2.5),(s_*.95,0,-1.8),(s_*.5,0,-2.0)],10),lambda q:.32-.16*q,6),m) for s_ in(-1,1)]
        K.add(rev([(.4,b-.7),(.85,b-.6),(.9,b-.3),(.5,b-.1),(.7,b+.25),(.4,b+.5)][::1],12),m); K.add(sweep([(0,0,b),(0,0,-L)],w,9),m); K.add(ball((0,0,-L),w*1.25,9,6),m); K.add(rev([(w,-L+3.4),(w*1.5,-L+3.5),(w*1.5,-L+3.8),(w,-L+3.9)],10,caps=(False,False)),m)
        d=1 if i%2 else -1; h=[(2.6,.0,.7),(2.0,.8,1.35),(2.7,1.45,2.1),(1.7,2.2,2.7)][:3+(i%3==0)]; [K.add(slab((d*(lw_/2+.1),0,-L+(a_+b_)/2+.15),(lw_,.42,b_-a_+.12),ch=.12),m) for lw_,a_,b_ in h]; K.add(slab((d*.9,0,-L+1.4),(1.3,.40,2.7),ch=.1),m)
        z=bars[row]-1.05; y=-1.25; at=C+Z@V((x,y,z+.0))*.01; B2=Part(); K.put("key_%d"%(i+1),(0,0,0),.0142,at=at,rot=(rad(-3),rad((2,-3,1.5,-1,3,-2,-17,2)[i]),ra+rad((8,-14,10,-6,12,-9,20,-12)[i])))
        k_=Part().add(sweep(spline([(x,.2,bars[row]+.2),(x,-.9,bars[row]-.1),(x,-1.3,bars[row]-1.2),(x,-2.0,bars[row]-1.0),(x,-2.2,bars[row]-.2)],9),lambda q:.26-.1*q,6),HI); k_.put("key_hook",(0,0,0),.01,at=C,rot=(0,0,ra))
