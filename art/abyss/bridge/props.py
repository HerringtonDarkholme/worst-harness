# Loose things in the cabin: a warm lamp over a chart on the left apron, dividers, rule and pencil on it, a steel mug, headphones on a stand, a brass bell, a coiled cable.
# They keep to the edges of the picture. What stands on the desk is set down by feeling for the surface (build console.py first); the numbers below only serve when it is not there.
from kit import *
C=V((0,.094,0)); DZ=.712; CREST=DZ+.217+.070; X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1)); TAU=2*math.pi
BRASS=mat("brass",(.74,.36,.11),1,.29,.10,160,var=.12); MSTEEL=mat("mug_steel",(.58,.62,.65),1,.36,.06,240,aniso=.5,var=.08); ENAM=mat("lamp_enamel",(.055,.150,.165),.1,.30,.05,300,coat=.6); INNER=mat("lamp_inner",(.80,.66,.46),.2,.45); LEATHER=mat("leather",(.030,.022,.018),0,.52,.55,380); PHONE=mat("phone_shell",(.095,.130,.150),.4,.36,.12,500,coat=.4); CORD=mat("cord",(.012,.015,.018),0,.55,.3,500); CABLE=mat("cable_jacket",(.42,.12,.025),0,.46,.2,300); COFFEE=mat("coffee",(.018,.007,.003),0,.06,coat=1,var=.02); WOOD=mat("pencil",(.50,.20,.035),0,.35,coat=.4); LEAD=mat("lead",(.02,.02,.022),.3,.35); MUGS=mat("mug",(.40,.47,.51),.55,.40,.10,260,coat=.35,var=.10); BULB=emit("bulb",(1,.60,.25),26)
# ---------------------------------------------------------------- helpers
def polar(r,a,z): return C+V((r*math.sin(rad(a)),r*math.cos(rad(a)),z))
def frame(o,z,x=None): z=z.normalized(); x=x or (Y.cross(z) if abs(z.y)<.9 else X); y=z.cross(x).normalized(); x=y.cross(z); M=Matrix((x,y,z)).transposed().to_4x4(); M.translation=o; return M
def put(o,M): o.matrix_world=M; return o
def skin(rings,cu=False,cv=True,caps=(False,False)):
    bm=bmesh.new(); vs=[[bm.verts.new(p) for p in r] for r in rings]; n=len(rings[0]); N=len(rings)
    for i in range(N if cu else N-1):
        a,b=vs[i],vs[(i+1)%N]
        for j in range(n if cv else n-1): bm.faces.new((a[j],a[(j+1)%n],b[(j+1)%n],b[j]))
    if caps[0]: bm.faces.new(vs[0][::-1])
    if caps[1]: bm.faces.new(vs[-1])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new("p"); bm.to_mesh(me); bm.free(); return me
def turned(name,prof,m,M=None,n=48,bevel=0,caps=(False,False)): o=obj(name,skin([[V((r*math.cos(TAU*i/n),r*math.sin(TAU*i/n),z)) for i in range(n)] for r,z in prof],caps=caps),m,bevel,2); return put(o,M) if M else o
def curve(P,k): # Catmull-Rom
    Q=[P[0]*2-P[1]]+list(P)+[P[-1]*2-P[-2]]; out=[]
    for i in range(1,len(Q)-2):
        a,b,c,d=Q[i-1:i+3]
        for j in range(k): t=j/k; out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return out+[P[-1]]
def rope(name,pts,r,m,n=8,M=None,oval=1): # a tube that does not twist
    rings=[]; t0=(pts[1]-pts[0]).normalized(); a=t0.orthogonal().normalized()
    for i,p in enumerate(pts): t=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized(); a=(a-t*a.dot(t)).normalized(); b=t.cross(a); q=r[i] if isinstance(r,(list,tuple)) else r; rings.append([p+a*q*math.cos(TAU*j/n)+b*q*oval*math.sin(TAU*j/n) for j in range(n)])
    o=obj(name,skin(rings,caps=(True,True)),m); return put(o,M) if M else o
def feel(x,y,names,back,z=2.0): # height of the topmost surface with one of these names under a point
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
    for _ in range(40):
        h,q,n,_i,o,_m=sc.ray_cast(dg,V((x,y,z)),-Z)
        if not h: break
        if o.name.split(".")[0] in names: return q.z
        z=q.z-1e-4
    return back
DESK=("apron","worktop","palm","inlay","desk_core","tier"); BANK=("brow","pod","riser","trim")
def crest(r,a): p=polar(r,a,0); p.z=feel(p.x,p.y,BANK,CREST)-.003; print('PROP crest',a,round(p.z,4)); return p
def screw(M,r=.0024): turned("screw",[(r*1.3,0),(r*1.3,r*.25),(r,r*.3),(r,r*.7),(r*.8,r*.95),(r*.5,r*.95),(r*.45,r*.4)],MSTEEL,M,12,caps=(False,True))
# ---------------------------------------------------------------- the chart: depth contours, a grid, a rose, a pencilled track. No letters.
def chart():
    W_,H_=1024,768; y,x=np.mgrid[0:H_,0:W_].astype(float); u=x/W_; v=y/H_; g=np.random.default_rng(8); h=np.zeros((H_,W_))
    for k in range(26): f=g.uniform(1.2,7.5); a=g.uniform(0,TAU); h+=np.sin(TAU*f*(u*math.cos(a)+v*.75*math.sin(a))+g.uniform(0,TAU))/f**1.15
    h+=2.1*u-1.5*v; h=(h-h.min())/(h.max()-h.min()); C_=np.ones((H_,W_,3))*np.array([.83,.76,.60]); gy,gx=np.gradient(h); s=np.hypot(gx,gy)+1e-6
    C_*=(1-.30*np.clip((.60-h)*2.2,0,1)[...,None]*np.array([1,.45,.15])); land=np.clip((h-.80)/.004,0,1)[...,None]; C_=C_*(1-land)+np.array([.70,.55,.30])*land
    def ink(m,c,k=1): C_[:]=C_*(1-np.clip(m,0,1)[...,None]*k)+np.array(c)*np.clip(m,0,1)[...,None]*k
    for n_,w,k in ((22,.8,.45),(5.5,1.5,.75)): d=np.abs((h*n_+.5)%1-.5)/n_/s; ink(np.clip(w-d,0,1),(.10,.20,.27),k)
    for q,N in ((u,8),(v,6)): d=np.abs((q*N+.5)%1-.5)/N*(W_ if N==8 else H_); ink(np.clip(1-d,0,1),(.18,.22,.24),.40)
    b=np.minimum(np.minimum(x,W_-x),np.minimum(y,H_-y)); ink(np.clip(1.6-np.abs(b-26),0,1),(.08,.10,.12),.8); ink((np.abs(b-20)<4)*(((x//32+y//32)%2)>0),(.08,.10,.12),.75)
    cx,cy=.74*W_,.66*H_; r=np.hypot(x-cx,y-cy); a=np.arctan2(y-cy,x-cx); ink(np.clip(1.3-np.abs(r-92),0,1)+np.clip(1.1-np.abs(r-78),0,1),(.42,.10,.05),.8); ink((r>78)*(r<92)*(np.abs((a/TAU*72+.5)%1-.5)<.10),(.42,.10,.05),.8); st=np.abs((a/TAU*8+.5)%1-.5)*2; ink(np.clip((70*(1-st*3.2)-r)*.5,0,1),(.42,.10,.05),.55)
    P=[(.05,.30),(.22,.42),(.34,.40),(.50,.60),(.66,.56),(.90,.78)]
    for (x0,y0),(x1,y1) in zip(P,P[1:]):
        ax,ay,bx,by=x0*W_,y0*H_,x1*W_,y1*H_; L=math.hypot(bx-ax,by-ay); t=np.clip(((x-ax)*(bx-ax)+(y-ay)*(by-ay))/L**2,0,1); d=np.hypot(x-ax-t*(bx-ax),y-ay-t*(by-ay)); ink(np.clip(2.2-d,0,1)*(((t*L)//13)%3<2),(.62,.13,.04),.9); ink(np.clip(1.6-np.abs(np.hypot(x-ax,y-ay)-7),0,1),(.62,.13,.04),.9)
    f=np.fft.fft2(g.standard_normal((H_,W_))); k=np.hypot(np.fft.fftfreq(H_)[:,None]*H_,np.fft.fftfreq(W_)[None]*W_); k[0,0]=1e9; n=np.fft.ifft2(f/k**1.2).real; n/=n.std(); C_*=(1+n*.035)[...,None]; ring=np.hypot(x-.30*W_,y-.80*H_); C_*=(1-.20*np.clip(1-np.abs(ring-62)/3.5,0,1)*(.55+.45*np.sin(np.arctan2(y-.8*H_,x-.3*W_)*2+1)))[...,None]
    for q in (.333,.667): C_*=(1-.13*np.exp(-np.abs(x-q*W_)/3))[...,None]
    I=bpy.data.images.new("chart",W_,H_); px=np.ones((H_,W_,4),np.float32); px[...,:3]=np.clip(C_,0,1); I.pixels.foreach_set(px.ravel()); I.pack(); return I
PAPER=bpy.data.materials.new("chart_paper"); PAPER.use_nodes=True; _n=PAPER.node_tree; _p=_n.nodes["Principled BSDF"]; _p.inputs["Roughness"].default_value=.78; _t=_n.nodes.new("ShaderNodeTexImage"); _t.image=chart(); _t.extension="EXTEND"; _n.links.new(_t.outputs[0],_p.inputs["Base Color"])
PLAIN=mat("paper_plain",(.60,.54,.42),0,.80,.15,300,var=.05)
A0=-46.2; R0=1.052; AX=-29; bw_=.131; rows=[]; S_=V((math.cos(rad(AX)),-math.sin(rad(AX)),0)); U_=V((math.sin(rad(AX)),math.cos(rad(AX)),0)) # a flat board on a curved, twisting apron, square to the gauges above it
for r in (-.050,-.025,0,.022,.036,.048,.062,.080,.099):
    for q in (-1,-.6,-.2,.2,.6,1): p=polar(R0,A0,0)+U_*r+S_*bw_*q; rows.append((bw_*q,r,feel(p.x,p.y,DESK,DZ if R0+r<1.112 else DZ+.036+(R0+r-1.122)*.31)))
K_=np.array(rows); best=None; g0=np.array([0,.0245,1]) # it lies where gravity leaves it: the lowest plane through three touching points that clears all the others
for i in range(len(K_)):
    for j in range(i):
        for k in range(j):
            A=np.c_[K_[[i,j,k]][:,:2],np.ones(3)]
            if abs(np.linalg.det(A))<1e-6: continue
            f=np.linalg.solve(A,K_[[i,j,k]][:,2])
            if (K_[:,:2]@f[:2]+f[2]-K_[:,2]).min()>-2e-4 and (best is None or f@g0<best@g0-1e-7): best=f
fit=best; gap=K_[:,:2]@fit[:2]+fit[2]-K_[:,2]; print("PROP chart board: slope",fit[:2].round(2),"mean gap",round(float(gap.mean())*1000,1),"mm, largest",round(float(gap.max())*1000,1))
side=(S_+Z*fit[0]).normalized(); nz=side.cross(U_+Z*fit[1]).normalized(); up=nz.cross(side); B=Matrix((side,up,nz)).transposed().to_4x4(); B.translation=polar(R0,A0,0)+Z*fit[2]+nz*.0006 # x along the desk, y up the slope, z off it
bw,b0,b1=.262,-.056,.112; put(obj("chart_board",slab(bw,b1-b0,.005,.010),DK,.0014,2),B@Matrix.Translation((0,(b0+b1)/2,0)))
def sheet(name,w,h,x0,y0,turn,z0,m,curl,seed): # paper with soft folds and lifted corners
    g=np.random.default_rng(seed); f=g.uniform(0,TAU,4); nx,ny=48,30; rows=[]; M=B@Matrix.Translation((x0,y0,.0052+z0))@Matrix.Rotation(rad(turn),4,"Z")
    for j in range(ny+1):
        r=[]
        for i in range(nx+1):
            s,t=i/nx,j/ny; z=.0006+.0006*(1+math.sin(s*9+f[0]+t*3))*.5+.0011*sum(math.exp(-abs(s-q)*26) for q in (.333,.667))
            for cs,ct,k in curl: d=max(0,1-math.hypot((s-cs)*w,(t-ct)*h)/.055); z+=k*d*d
            r.append(V(((s-.5)*w,(t-.5)*h,z)))
        rows.append(r)
    me=skin(rows,cv=False); uv=me.uv_layers.new()
    for l in me.loops: q=l.vertex_index; uv.data[l.index].uv=((q%(nx+1))/nx,(q//(nx+1))/ny)
    if me.polygons[0].normal.z<0: me.flip_normals()
    o=obj(name,me,m); s=o.modifiers.new("t","SOLIDIFY"); s.thickness=.0003; s.offset=-1; return put(o,M)
sheet("chart_under",.215,.140,-.018,.034,-5,0,PLAIN,[(0,0,.004)],4); sheet("chart",.232,.146,.004,.026,2.2,.0016,PAPER,[(0,1,.013),(1,0,.010)],7)
for x in (-.070,.066): put(obj("chart_clip",slab(.030,.014,.0022,.003),BRASS,.0008,2),B@Matrix.Translation((x,.098,.0078))); screw(B@Matrix.Translation((x,.098,.0100)),.0022)
T=lambda x,y,z,a=0: B@Matrix.Translation((x,y,.0084+z))@Matrix.Rotation(rad(a),4,"Z")
# dividers: two tapering brass legs with steel points, a knurled hinge
H=T(.052,.074,.0045); legs=[]
for s,a in ((-1,152),(1,196)): d=V((math.cos(rad(a+58)),math.sin(rad(a+58)),-.028)); rope("dividers",[d*.004,d*.030,d*.062],[.0036,.0031,.0022],BRASS,8,H,.7); rope("dividers_point",[d*.060,d*.074,d*.088],[.0016,.0013,.0003],MSTEEL,6,H)
turned("dividers_hinge",[(.0060,-.0035),(.0068,-.0025),(.0068,.0025),(.0060,.0035),(.0030,.0035),(.0026,.0046)],BRASS,H,24,caps=(True,True)); rope("dividers_grip",[V((.002,.004,0)),V((.008,.016,.0004))],[.0030,.0026],BRASS,10,H)
# parallel rule: two dark bars, two brass links
R=T(-.062,.030,.0004,31)
for y in (-.0105,.0105): put(obj("rule",box(.118,.0165,.0024),TOP,.0006,1),R@Matrix.Translation((0,y,.0012)))
for x in (-.036,.036): put(obj("rule_link",slab(.0060,.030,.0011,.0028),BRASS,.0003,1),R@Matrix.Translation((x,0,.0025))@Matrix.Rotation(rad(-24),4,"Z")); [screw(R@Matrix.Translation((x+s*.0050,s*.0108,.0036)),.0013) for s in (-1,1)]
K=T(.030,.004,.0036,-17)@Matrix.Rotation(rad(90),4,"Y"); turned("pencil",[(.0034,-.050),(.0034,.044)],WOOD,K,6,caps=(True,False)); turned("pencil",[(.0034,.044),(.0012,.057)],PLAIN,K,6); turned("pencil",[(.0012,.057),(.0002,.061)],LEAD,K,6); turned("pencil",[(.0036,-.056),(.0036,-.048)],BRASS,K,12,caps=(True,False))
# ---------------------------------------------------------------- the lamp: foot on the crest, two arms, a conical shade over the chart
F=crest(1.358,-46.6); E1=V((F.x+.040,F.y-.030,1.385)); HD=V((-.800,.868,1.338)); foot=frame(F,Z)
turned("lamp_foot",[(.034,0),(.034,.007),(.031,.010),(.016,.012),(.012,.016),(.012,.030),(.009,.033)],ENAM,foot,40,.0008); [screw(foot@Matrix.Rotation(TAU*i/3,4,"Z")@Matrix.Translation((.025,0,.0095)),.0026) for i in range(3)]
def knuckle(p,ax,r,w): turned("lamp_joint",[(r*.6,-w*.62),(r,-w*.5),(r,w*.5),(r*.6,w*.62)],BRASS,frame(p,ax),28,.0006,(True,True)); turned("lamp_joint",[(r*.50,w*.60),(r*.50,w*1.0),(r*.35,w*1.1)],MSTEEL,frame(p,ax),16,caps=(False,True))
j0=F+Z*.038; ax=(HD-E1).cross(Z).normalized(); knuckle(j0,ax,.011,.022); knuckle(E1,ax,.012,.024)
for s in (-1,1): rope("lamp_arm",[j0+ax*.0075*s,E1+ax*.0075*s],.0033,MSTEEL,10)
aim=V((.030,-.035,-.52)).normalized(); top=HD-aim*.062; rope("lamp_arm",[E1,E1.lerp(top,.5)+Z*.006,top],.0042,MSTEEL,12); knuckle(top,ax,.010,.020)
S=frame(HD,-aim); turned("lamp_shade",[(.0085,.060),(.0150,.058),(.0190,.050),(.0200,.030),(.0230,.022),(.0540,-.026),(.0565,-.030),(.0570,-.0335),(.0550,-.0340)],ENAM,S,56); turned("lamp_shade_in",[(.0550,-.0340),(.0530,-.0268),(.0215,.0195),(.0100,.024)],INNER,S,56); turned("lamp_band",[(.0201,.034),(.0212,.035),(.0212,.040),(.0201,.041)],BRASS,S,40)
turned("lamp_bulb",[(.0070,.018),(.0095,.008),(.0135,-.004),(.0135,-.011),(.0090,-.018),(.0010,-.0205)],BULB,S,24); rope("lamp_flex",curve([top+Z*.004,top.lerp(E1,.35)+Z*.020,E1+Z*.006-ax*.016,E1.lerp(j0,.5)-ax*.020+V((0,-.012,0)),j0-ax*.018,F+V((-.03,.03,.004))],8),.0021,CORD,6)
L=bpy.data.lights.new("lamp_light","SPOT"); L.energy=12; L.color=(1,.50,.18); L.spot_size=rad(74); L.spot_blend=.85; L.shadow_soft_size=.012; o=bpy.data.objects.new("lamp_light",L); o.matrix_world=frame(HD+aim*.024,-aim); col.objects.link(o)
# ---------------------------------------------------------------- the steel mug, on the right of the desk
m_=polar(1.030,40.6,0); m_.z=feel(m_.x,m_.y,DESK,DZ)+.0004; G=Matrix.Translation(m_)@Matrix.Rotation(rad(-28),4,"Z"); turned("mug",[(.030,.0),(.0335,.001),(.0355,.005),(.0360,.012),(.0385,.076),(.0400,.0795),(.0404,.0815),(.0396,.0830),(.0380,.0822),(.0368,.078),(.0345,.012),(.0300,.007),(.0005,.007)],MUGS,G,64,caps=(True,False)); turned("mug_band",[(.0364,.0115),(.0372,.013),(.0375,.021),(.0367,.0225)],RB,G,64); turned("mug_coffee",[(.0360,.0605),(.0345,.0598),(.0005,.0596)],COFFEE,G,48)
rope("mug_handle",curve([V((.0365,0,.066)),V((.052,0,.0690)),V((.0635,0,.0590)),V((.0640,0,.040)),V((.055,0,.0250)),V((.0365,0,.0215))],7),.0036,MUGS,10,G,1.7)
# ---------------------------------------------------------------- headphones on a stand, on the right end of the crest
F=crest(1.366,45.6); b=(V((0,.0,1.2))-V((F.x,F.y,1.2))).normalized(); s=Z.cross(b).normalized(); foot=frame(F,Z,s); turned("stand_foot",[(.030,0),(.030,.006),(.027,.009),(.010,.010)],DK,foot,36,.0008); [screw(foot@Matrix.Rotation(TAU*i/3+.4,4,"Z")@Matrix.Translation((.021,0,.0085)),.0024) for i in range(3)]
rope("stand",curve([F+Z*.006,F+Z*.12,F+Z*.212-b*.004,F+Z*.238+b*.012,F+Z*.236+b*.040,F+Z*.246+b*.056],8),.0050,MSTEEL,12); put(obj("stand_saddle",slab(.034,.052,.006,.006),LEATHER,.002,2),frame(F+Z*.2385+b*.028,Z,s))
O=Matrix((s,b,Z)).transposed().to_4x4(); O=O@Matrix.Rotation(rad(-24),4,"Z")@Matrix.Scale(.90,4); O.translation=F+Z*.246+b*.028 # x across the head, z up, origin under the band's crown
def band(r,t,w,q0,q1,m,name,z=0): put(obj(name,skin([[V(((r+d)*.92*math.sin(a),e,(r+d)*1.02*math.cos(a)-r*1.02+z)) for d,e in ((0,-w),(t*.7,-w*.96),(t,-w*.6),(t,w*.6),(t*.7,w*.96),(0,w),(-t*.25,w*.5),(-t*.25,-w*.5))] for a in [rad(lerp(q0,q1,i/40)) for i in range(41)]],caps=(True,True)),m),O)
def lerp(a,b,t): return a+(b-a)*t
band(.084,.0075,.017,-66,66,LEATHER,"phones_pad"); band(.0935,.0022,.0085,-88,88,MSTEEL,"phones_band",.0095)
for q in (-1,1):
    c=V((q*.0835,0,-.108)); d=V((-q,0,-.10)).normalized(); M=O@frame(c,d); turned("phones_cup",[(.012,-.022),(.026,-.021),(.0320,-.016),(.0345,-.008),(.0350,.000),(.0335,.003)],PHONE,M,44,.0008,(True,False)); turned("phones_ring",[(.0205,-.0214),(.0205,-.0228),(.0190,-.0234),(.0180,-.0222)],BRASS,M,36); turned("phones_cushion",[(.0335,.002),(.0365,.005),(.0375,.012),(.0340,.0185),(.0270,.0195),(.0220,.015),(.0210,.006),(.0005,.005)],LEATHER,M,40)
    for e in (-1,1): rope("phones_yoke",curve([V((q*.0885,0,-.070)),V((q*.0915,e*.020,-.076)),V((q*.0890,e*.0365,-.092)),V((q*.0835,e*.0370,-.108))],6),.0026,MSTEEL,8,O); turned("phones_pivot",[(.0050,-.002),(.0050,.003),(.0035,.0045)],MSTEEL,O@frame(V((q*.0835,e*.0370,-.108)),V((0,e,0))),14,caps=(False,True))
P=[V((-.0835,0,-.144)),V((-.082,.010,-.180)),V((-.066,.030,-.215)),V((-.040,.030,-.232)),V((-.010,.012,-.2375)),V((.030,-.012,-.2375)),V((.075,-.010,-.2375))]; Q=curve(P,60); T0=[]
for i,p in enumerate(Q): f=min(1,max(0,(i-25)/30))*min(1,max(0,(len(Q)-15-i)/20)); t=(Q[min(i+1,len(Q)-1)]-Q[max(i-1,0)]).normalized(); a=t.cross(V((.2,.9,.3))).normalized(); w=t.cross(a); k=i*TAU/7.5; T0.append(p+(a*math.cos(k)+w*math.sin(k))*.0042*f+Z*.0052*f)
rope("phones_cord",T0,.0013,CORD,5,O)
# ---------------------------------------------------------------- the bell: brass, older than the boat, on a bracket of the second arch
def onarch(k,q): p=arch(*ARCH[k],q); t=(arch(*ARCH[k],q+.004)-arch(*ARCH[k],q-.004)).normalized(); n=t.cross(Y).normalized(); return p,(n if n.dot(V((0,p.y,1.3))-p)>0 else -n)
p,n=onarch(1,.262); BP=p+n*.150+V((0,-.02,-.050)); put(obj("bell_plate",slab(.050,.085,.012,.010),DK,.002,2),frame(p-n*.004,n,Y)); [screw(frame(p-n*.004,n,Y)@Matrix.Translation((0,y,.012)),.0050) for y in (-.030,.030)]
rope("bell_bracket",curve([p+n*.004,p+n*.060+Z*.012,p+n*.115+V((0,-.01,.012)),BP+Z*.030,BP+Z*.012],8),[.0085]*16+[.0085-.0002*i for i in range(17)],BRASS,12)
M=frame(BP,Z); turned("bell",[(.004,.012),(.010,.010),(.012,.002),(.010,-.004),(.026,-.007),(.037,-.013),(.0425,-.024),(.0450,-.042),(.0490,-.068),(.0560,-.090),(.0660,-.106),(.0725,-.1135),(.0735,-.1175),(.0705,-.1200),(.0660,-.1160),(.0520,-.0920),(.0440,-.068),(.0390,-.030),(.0010,-.016)],BRASS,M,72); [turned("bell_line",[(r,z),(r+.0016,z-.0010),(r+.0016,z-.0028),(r+.0004,z-.0038)],BRASS,M,64) for r,z in ((.0446,-.036),(.0500,-.0705),(.0625,-.0995))]
turned("bell_clapper",[(.0025,-.016),(.0025,-.100),(.0090,-.104),(.0115,-.113),(.0090,-.122),(.0010,-.126)],MSTEEL,M,20); rope("bell_rope",curve([V((0,0,-.124)),V((.001,.002,-.160)),V((-.001,.004,-.215))],6),[.0040]*4+[.0036]*5+[.0050,.0072,.0080,.0062],LEATHER,10,M)
# ---------------------------------------------------------------- the coiled cable on a hook of the third arch, right
p,n=onarch(2,.752); s=Y; hk=p+n*.045; put(obj("hook_plate",slab(.045,.080,.012,.010),DK,.002,2),frame(p-n*.004,n,Y)); [screw(frame(p-n*.004,n,Y)@Matrix.Translation((0,y,.012)),.0050) for y in (-.028,.028)]
v=V((-p.x,-p.y*.9,0)).normalized(); h0=p+V((0,-.055,0)); rope("hook",curve([p+n*.004,h0+n*.030,h0+n*.062-Z*.004,h0+n*.082+Z*.010,h0+n*.084+Z*.030],7),.0075,MSTEEL,10); ce=h0+n*.045-Z*.150; sx=V((n.x,n.y,0)).normalized(); fx=(V((0,-.95,0))+sx*.30).normalized(); sx=fx.cross(Z).normalized(); g=np.random.default_rng(12); rg=[]; N=8
for i in range(N*30+1): t=i/30; a=TAU*t+math.pi/2; k=int(t); f=t-k; r=lerp(.126+.013*math.sin(k*2.4),.126+.013*math.sin((k+1)*2.4),f); d=lerp(((k*3)%7-3)*.0085,(((k+1)*3)%7-3)*.0085,f); rg.append(ce+sx*r*.86*math.cos(a)+Z*(r*1.10*math.sin(a)+.004)+fx*d)
rope("cable",rg+curve([rg[-1],rg[-1]+sx*.035-Z*.05+fx*.03,ce+sx*.055-Z*.10+fx*.034,ce+sx*.045-Z*.225+fx*.030],8)[1:],.0092,CABLE,8); e=ce+sx*.045-Z*.225+fx*.030; turned("cable_plug",[(.0075,.010),(.0115,.004),(.0120,-.030),(.0140,-.032),(.0140,-.046),(.0110,-.048),(.0100,-.060)],MSTEEL,frame(e,Z),24,.0006,(False,True))
for a in (200,335): c=ce+sx*.128*.86*math.cos(rad(a))+Z*.128*1.10*math.sin(rad(a)); t=(sx*-math.sin(rad(a))*.86+Z*1.10*math.cos(rad(a))).normalized(); rr=t.cross(fx).normalized(); put(obj("cable_tie",skin([[c+rr*.034*math.cos(q)+fx*.032*math.sin(q)+t*w for q in [TAU*i/20 for i in range(20)]] for w in (-.008,-.007,.007,.008)]),RB),Matrix.Identity(4))
