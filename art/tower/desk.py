# The mage's desk and everything that lies on it. One object per name in BRIEF.md; a moving part keeps its origin on its axis or resting place.
# Reading order: helpers, painted maps (numpy, no files), materials, desk, book, quill, candle, flasks, tray of stamps, seals, bell, parchment, hourglass, scale, letters.
from kit import *
import numpy as np
TAU=2*math.pi; R=random.Random(7); G=np.random.default_rng(7); X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
# ---------------------------------------------------------------- helpers
def lerp(a,b,t): return a+(b-a)*t
def sm(t): t=min(1,max(0,t)); return t*t*(3-2*t)
def nz(x,y=0,z=0): return noise.noise(V((x,y,z)))
def spot(x,y,z=0,yaw=0,tilt=0): return Matrix.Translation((x,y,DESK_Z+z))@Matrix.Rotation(rad(yaw),4,"Z")@Matrix.Rotation(rad(tilt),4,"X")
def T(x=0,y=0,z=0): return Matrix.Translation((x,y,z))
def rot(a,ax="Z"): return Matrix.Rotation(rad(a),4,ax)
def put(o,M): o.matrix_world=M; return o
def curve(P,k):  # Catmull-Rom through the points
    P=[V(p) for p in P]; Q=[P[0]*2-P[1]]+P+[P[-1]*2-P[-2]]; out=[]
    for i in range(1,len(Q)-2):
        a,b,c,d=Q[i-1:i+3]
        for j in range(k): t=j/k; out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return out+[P[-1]]
def rope(pts,r,n=8,oval=1):  # a tube that does not twist
    rings=[]; a=(pts[1]-pts[0]).normalized().orthogonal().normalized(); L=len(pts)-1
    for i,p in enumerate(pts): t=(pts[min(i+1,L)]-pts[max(i-1,0)]).normalized(); a=(a-t*a.dot(t)).normalized(); b=t.cross(a); q=r(i/L) if callable(r) else r; rings.append([p+a*q*math.cos(TAU*j/n)+b*q*oval*math.sin(TAU*j/n) for j in range(n)])
    return loft(rings)
def sheet(f,nu,nv,uv=None):  # open surface f(u,v)->V with UV 0..1
    vs=[f(i/nu,j/nv) for j in range(nv+1) for i in range(nu+1)]; w=nu+1; me=bpy.data.meshes.new("s"); me.from_pydata(vs,[],[(j*w+i,j*w+i+1,(j+1)*w+i+1,(j+1)*w+i) for j in range(nv) for i in range(nu)]); L=me.uv_layers.new(name="UVMap")
    for l in me.loops: i=l.vertex_index; u,v=(i%w)/nu,(i//w)/nv; L.data[l.index].uv=uv(u,v) if uv else (u,v)
    return me
def prism(poly,h,z=0): return loft([[V((x,y,z+q)) for x,y in poly] for q in (0,h)])
def stroke(P,w):  # polygon of a line of even width
    P=[V((*p,0)) for p in P]; l=[];r=[]
    for i,p in enumerate(P):
        d=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized(); n=V((-d.y,d.x,0)); q=w(i/(len(P)-1)) if callable(w) else w; l.append(p+n*q/2); r.append(p-n*q/2)
    return [(p.x,p.y) for p in l+r[::-1]]
def thick(o,t): m=o.modifiers.new("t","SOLIDIFY"); m.thickness=t; m.offset=0; return o
def sub(o,n=1): m=o.modifiers.new("u","SUBSURF"); m.levels=m.render_levels=n; return o
def grp(name,parts,F=None):  # one object out of many, each part keeps its material; F is the frame of its origin
    F=F or Matrix.Identity(4); I=F.inverted(); bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); bm=bmesh.new(); ms=[]
    for o in parts:
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg); me.transform(I@o.matrix_world); k=len(bm.faces); bm.from_mesh(me); bm.faces.ensure_lookup_table(); m=o.data.materials[0]
        if m not in ms: ms.append(m)
        for f in bm.faces[k:]: f.material_index=ms.index(m)
        bpy.data.objects.remove(o)
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); [me.materials.append(m) for m in ms]; o=bpy.data.objects.new(name,me); col.objects.link(o); o.matrix_world=F; return o
def lathe(prof,m,M,n=40,bevel=0,wob=0,seed=0):  # turned, a little out of round when wob>0
    me=turn(prof,n)
    if wob:
        for v in me.vertices: k=1+wob*nz(v.co.x*30+seed,v.co.y*30,v.co.z*22); v.co.x*=k; v.co.y*=k
    return put(obj("p",me,m,bevel,2),M)
def blob(r,h,m,M,seed=0,lobes=.18,n=40,rows=7,foot=.0):  # a puddle that has set: wax, sealing wax
    rg=[]
    for j in range(rows+1):
        t=j/rows; q=math.cos(t*math.pi/2)**.55; z=h*math.sin(t*math.pi/2)
        rg.append([V((math.cos(a)*r*max(.02,q)*(1+lobes*nz(math.cos(a)*1.3+seed,math.sin(a)*1.3,seed)*1.6),math.sin(a)*r*max(.02,q)*(1+lobes*nz(math.cos(a)*1.3+seed,math.sin(a)*1.3,seed)*1.6),z)) for a in [TAU*i/n for i in range(n)]])
    return put(obj("p",loft(rg),m),M)
def wedge(w,d,h0,h1):  # writing slope: front edge on y=0, top from h0 up to h1; returns mesh and the angle of its top
    return loft([[V((-w/2,0,0)),V((w/2,0,0)),V((w/2,d,0)),V((-w/2,d,0))],[V((-w/2,0,h0)),V((w/2,0,h0)),V((w/2,d,h1)),V((-w/2,d,h1))]]),math.degrees(math.atan2(h1-h0,d))
def rrect(w,h,r,k=5): return [(sx*(w/2-r)+r*math.cos(a0+math.pi/2*i/k),sy*(h/2-r)+r*math.sin(a0+math.pi/2*i/k)) for sx,sy,a0 in ((1,1,0),(-1,1,math.pi/2),(-1,-1,math.pi),(1,-1,1.5*math.pi)) for i in range(k+1)]
def ball(r,m,M,n=2,squash=1): bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=n,radius=r); [setattr(v.co,"z",v.co.z*squash) for v in bm.verts]; me=bpy.data.meshes.new("b"); bm.to_mesh(me); bm.free(); return put(obj("p",me,m),M)
# ---------------------------------------------------------------- painted maps
class Ink:  # a small canvas, y up, 0..W by 0..H: strokes with soft edges
    def __init__(s,W,H,base): s.W,s.H=W,H; s.a=np.zeros((H,W,4),np.float32); s.a[...]=(*base,0)
    def line(s,p,q,w,c,k=1,gold=0):
        x0,x1=sorted((p[0],q[0])); y0,y1=sorted((p[1],q[1])); g=w+2; i0,i1=max(0,int(x0-g)),min(s.W,int(x1+g)+1); j0,j1=max(0,int(y0-g)),min(s.H,int(y1+g)+1)
        if i0>=i1 or j0>=j1: return
        yy,xx=np.mgrid[j0:j1,i0:i1]; dx,dy=q[0]-p[0],q[1]-p[1]; L=dx*dx+dy*dy+1e-9; t=np.clip(((xx-p[0])*dx+(yy-p[1])*dy)/L,0,1); d=np.hypot(xx-p[0]-t*dx,yy-p[1]-t*dy); m=(np.clip(w/2-d+.6,0,1)*k)[...,None]; b=s.a[j0:j1,i0:i1]; b[:]=b*(1-m)+np.array((*c,gold),np.float32)*m
    def path(s,P,w,c,k=1,gold=0): [s.line(p,q,w,c,k,gold) for p,q in zip(P,P[1:])]
    def ring(s,cx,cy,r,w,c,k=1,gold=0,a0=0,a1=TAU,n=0): n=n or max(12,int(r)); s.path([(cx+r*math.cos(lerp(a0,a1,i/n)),cy+r*math.sin(lerp(a0,a1,i/n))) for i in range(n+1)],w,c,k,gold)
def fog(W,H,p=1.5,seed=0,ax=1,ay=1):  # smooth cloud, mean 0, spread 1
    g=np.random.default_rng(seed); f=np.fft.fft2(g.standard_normal((H,W))); k=np.hypot(np.fft.fftfreq(H)[:,None]*H*ay,np.fft.fftfreq(W)[None]*W*ax); k[0,0]=1e9; n=np.fft.ifft2(f/k**p).real; return n/n.std()
def image(name,a):
    H,W=a.shape[:2]; I=bpy.data.images.new(name,W,H,alpha=True,float_buffer=False); I.colorspace_settings.name="Non-Color"; I.alpha_mode="CHANNEL_PACKED"; px=np.ones((H,W,4),np.float32); px[...,:a.shape[2]]=np.clip(a,0,1); I.pixels.foreach_set(px.ravel()); I.pack(); return I
def tex(n,I,co,ext="EXTEND"): t=n.add("TexImage"); t.image=I; t.extension=ext; n.link(co,t.inputs["Vector"]); return t
def uvs(n): return n.add("TexCoord").outputs["UV"]
def split(n,s): q=n.add("SeparateColor"); n.link(s,q.inputs[0]); return q.outputs
def calc(n,op,a,b=0): m=n.add("Math",operation=op); [n.link(v,m.inputs[i]) if hasattr(v,"node") else setattr(m.inputs[i],"default_value",v) for i,v in enumerate((a,b))]; return m.outputs[0]
SEPIA=(.045,.022,.010); RUB=(.30,.030,.018); GILT=(.62,.36,.09); BLUE=(.03,.06,.16)
def script(c,x0,x1,y,h,col_=SEPIA,k=.85):  # a line of a hand nobody can read: our own hooks, bowls, strokes and dots
    x=x0; f=R.random
    while x<x1-h:
        for _ in range(R.randint(2,7)):
            if x>x1-h: break
            w=h*lerp(.35,.8,f()); t=R.randint(0,6); s=max(1.3,h*.13); u=y+R.uniform(-.5,.5)
            if t==0: c.path([(x,u+h*.6),(x+w*.3,u),(x+w,u+h*.55)],s,col_,k)
            elif t==1: c.ring(x+w*.5,u+h*.3,h*.27,s,col_,k,a0=.6,a1=5.4,n=9)
            elif t==2: c.path([(x+w*.2,u+h*1.15),(x+w*.35,u),(x+w*.9,u+h*.12)],s,col_,k)
            elif t==3: c.path([(x,u+h*.1),(x+w*.5,u+h*.62),(x+w*.55,u-h*.45),(x+w*.1,u-h*.4)],s,col_,k)
            elif t==4: c.path([(x,u+h*.55),(x+w,u+h*.6),(x+w*.4,u)],s,col_,k); c.line((x+w*.5,u+h),(x+w*.5,u+h+1),s*1.2,col_,k)
            elif t==5: c.path([(x,u),(x+w*.25,u+h*.6),(x+w*.5,u),(x+w*.8,u+h*.6)],s,col_,k)
            else: c.ring(x+w*.3,u+h*.3,h*.3,s,col_,k,a0=1.8,a1=4.6,n=7); c.line((x+w*.1,u+h*.3),(x+w*.8,u+h*.34),s,col_,k)
            x+=w*1.12
        x+=h*.75
def vine(c,x0,y0,x1,y1,amp,n,s=1):  # a margin plant with gilt buds
    L=math.hypot(x1-x0,y1-y0); dx,dy=(x1-x0)/L,(y1-y0)/L; P=[]; m=int(L/5)
    for i in range(m+1): t=i/m; a=amp*math.sin(t*n*math.pi); P.append((x0+dx*t*L-dy*a,y0+dy*t*L+dx*a))
    c.path(P,3.2*s,(.05,.075,.03),.9)
    for i in range(2*n):
        t=(i+.5)/(2*n); q=P[int(t*m)]; e=(1 if i%2 else -1)*(1 if math.sin(t*n*math.pi)>0 else -1); vx,vy=-dy*e+dx*.6,dx*e+dy*.6
        for r in range(9): w=math.sin(math.pi*(r+.6)/9.6)*11*s; b=(q[0]+vx*r*3.4*s,q[1]+vy*r*3.4*s); c.line(b,(b[0]+vx*3*s,b[1]+vy*3*s),w,RUB if i%3==0 else (.06,.10,.04),.85)
        z=(q[0]-vx*17*s,q[1]-vy*17*s); c.line(q,z,2*s,(.05,.075,.03),.9); c.line(z,(z[0]+.1,z[1]),12*s,GILT,1,1); c.ring(*z,6*s,1.2,SEPIA,.7,n=12)
def aged(c,seed,edge=70):  # brown at the edges, foxed, thumbed
    H,W=c.H,c.W; y,x=np.mgrid[0:H,0:W]; f=fog(W,H,1.6,seed); g=fog(W,H,1.05,seed+1); b=np.minimum(np.minimum(x,W-x),np.minimum(y,H-y))+f*16; e=np.exp(-np.clip(b,0,None)/edge); m=(1+.10*f+.035*g)*(1-.62*e); s=np.clip((fog(W,H,1.9,seed+2)-1.5)*2.5,0,1)*.28
    c.a[...,:3]*=(m*(1-s))[...,None]*np.stack([np.ones_like(m),1-.10*e-.06*s,1-.28*e-.18*s],-1); return c
VEL=(.62,.445,.245)
def left_page():
    c=Ink(1000,1360,VEL); r=c.ring; cx,cy=480,905
    for q,w,k in ((285,4,.9),(272,1.6,.8),(222,2,.85),(214,1.2,.7),(104,3,.9),(96,1.2,.7)): r(cx,cy,q,w,SEPIA,k)
    r(cx,cy,247,15,GILT,.75,1)
    for i in range(36): a=TAU*i/36; q=(272,256) if i%3 else (285,236); c.line((cx+q[0]*math.cos(a),cy+q[0]*math.sin(a)),(cx+q[1]*math.cos(a),cy+q[1]*math.sin(a)),1.6 if i%3 else 3,SEPIA,.85)
    S=[(cx+214*math.cos(TAU*i/7+.3),cy+214*math.sin(TAU*i/7+.3)) for i in range(7)]
    for i in range(7): c.line(S[i],S[(i+3)%7],2.2,SEPIA,.85); r(*S[i],19,2.4,SEPIA,.9); c.line(S[i],(S[i][0]+.1,S[i][1]),26,(RUB,BLUE)[i%2],.75); r(S[i][0]+4,S[i][1]+2,9,5,GILT,.9,1)
    for i in range(24): a=TAU*i/24; w=78 if i%2 else 52; c.line((cx+20*math.cos(a),cy+20*math.sin(a)),(cx+w*math.cos(a),cy+w*math.sin(a)),3,GILT if i%2 else SEPIA,.9,i%2)
    c.line((cx,cy),(cx+.1,cy),46,GILT,1,1); r(cx,cy,24,3,SEPIA,.9)
    c.line((150,535),(150,455),70,RUB,.85); c.ring(150,508,20,8,GILT,1,1,a0=-.4,a1=3.6); c.path([(170,502),(166,470),(140,462)],8,GILT,1,1); c.line((150,508),(150.1,508),11,GILT,1,1); r(150,498,48,3,SEPIA,.8)
    for i in range(11): script(c,(210 if i<3 else 115),(905 if i!=10 else 560),530-i*38-(2 if i>2 else 0),21,RUB if i==5 else SEPIA)
    for i in range(4): script(c,150,480,1268-i*30,15,SEPIA,.7) if i<3 else None
    vine(c,52,110,52,1290,15,12); return aged(c,3)
def right_page():
    c=Ink(1000,1360,VEL)
    for i in range(13): c.line((130,1130-i*78),(890,1130-i*78+R.uniform(-1,1)),1.6,(.32,.17,.09),.33)
    for x in (130,890): c.line((x,80),(x,1290),1.4,(.32,.17,.09),.30)
    vine(c,950,110,950,1290,13,12,.9); vine(c,150,1238,870,1238,12,9,.85); return aged(c,9)
def list_page():
    c=Ink(900,700,(.56,.41,.235))
    for i in range(6): c.line((120,520-i*78),(800,520-i*78),1.6,(.28,.14,.07),.40); c.ring(72,532-i*78,14,2.4,SEPIA,.75)
    vine(c,140,628,760,628,11,9,.8); return aged(c,21,60)
def braid(W=512,H=128):  # one turn of a three-strand plait, seamless along x
    y,x=np.mgrid[0:H,0:W]; u=x/W*TAU; v=(y/H-.5)*2; h=np.zeros((H,W))
    for i in range(3): t=u+TAU*i/3; c=.60*np.sin(t); s=np.sqrt(1+(.60*np.cos(t)*TAU*H/W*1.0/2)**2); d=np.abs(v-c)/s; h=np.maximum(h,np.clip(1-(d/.30)**2,0,1)**.5*(.62+.38*np.sin(2*t+.0))*(d<.30))
    return np.repeat(np.maximum(h,(np.abs(v)>.90)*.8)[...,None],3,-1)
MX0,MX1,MY0,MY1=-1.42,1.42,.66,1.46
def deskmap():  # red: ink and burns, green: cuts, blue: polish by sleeves
    W,H=4096,1154; s=W/(MX1-MX0); c=Ink(W,H,(0,0,0)); p=lambda x,y:((x-MX0)*s,(y-MY0)*s)
    def cut(x,y,a,l,w,k): c.line(p(x-math.cos(a)*l/2,y-math.sin(a)*l/2),p(x+math.cos(a)*l/2,y+math.sin(a)*l/2),w,(0,1,0),k)
    for cx,cy,sx,sy,n in ((-.44,.93,.05,.07,26),(.46,.90,.05,.05,16),(-.95,1.02,.10,.09,20),(.92,.98,.08,.08,16),(-.2,1.27,.14,.05,14),(.75,1.08,.12,.03,14),(0,1.2,1.2,.2,50),(-.50,.745,.10,.02,26),(.52,.745,.10,.02,26),(-.90,.90,.10,.05,20)):
        for _ in range(n): cut(G.normal(cx,sx),G.normal(cy,sy),G.normal(.5,.5)*(1 if G.random()>.3 else -1.6),abs(G.normal(.02,.035))+.006,G.uniform(1.2,3.4),G.uniform(.45,1))
    for i in range(9): q=-.395-i*.0085; c.line(p(q,1.205),p(q+.002,1.232),3,(0,1,0),.95)   # nights counted with a knife
    for k in (0,5): c.line(p(-.386-k*.0085,1.207),p(-.436-k*.0085+.006,1.230),3,(0,1,0),.9)
    for X0,Y0,l in ((-.98,1.215,.34),(-.30,1.330,.26),(.20,1.055+.14,.30),(.86,1.045,.36),(.52,.735,.30),(-.62,.725,.26),(-.10,1.225,.18)):  # the oak has split along the grain
        q=[(X0+l*(i/40-.5),Y0+.0045*nz(i*.16,Y0*9)+.0012*nz(i*.9,Y0*5)) for i in range(41)]
        for i in range(40): c.line(p(*q[i]),p(*q[i+1]),.6+3.4*math.sin(math.pi*(i+.5)/40)*(.7+.5*nz(i*.4,X0)),(.35,1,0),.95)
    A=c.a; y,x=np.mgrid[0:H,0:W]; x=x/s+MX0; y=y/s+MY0; f=fog(W,H,1.5,31); g=fog(W,H,1.1,32)
    def add(ch,m): A[...,ch]=np.maximum(A[...,ch],np.clip(m,0,1))
    for X0,Y0,r,k in ((.405,.93,.028,.95),(.437,.957,.010,.9),(.385,.975,.006,.9),(.452,.915,.005,.9),(-.355,1.215,.020,.7),(.355,1.21,.035,.45),(-.480,.722,.016,.8),(-.505,.733,.005,.8),(.640,.742,.030,.35)): d=np.hypot(x-X0,(y-Y0)*1.05)/r+f*.16+g*.05; add(0,np.clip((1-d)*7,0,1)*k*(.72+.28*np.clip((d-.6)*3,0,1)))
    for X0,Y0,r,w,k in ((-.945,.985,.041,.0022,.55),(-.925,1.010,.041,.0018,.35),(.86,1.10,.055,.004,.5),(.30,1.265,.038,.0016,.4),(-.545,.752,.040,.0022,.6),(.560,.760,.036,.0020,.55)): d=np.abs(np.hypot(x-X0,y-Y0)-r)/w; add(0,np.exp(-d**2)*k*np.clip(.65+f*.4,0,1))
    add(0,np.exp(-(((x+.80)/.13)**2+((y-1.18)/.10)**2)**1.5)*(.42+.18*f)); add(0,np.clip((g*.6+f*.6-1.9)*1.2,0,.4))
    add(2,np.exp(-((np.abs(x)-.42)/.16)**2-((y-.80)/.13)**2)*.9+.12*f); return A[...,:3]
# ---------------------------------------------------------------- materials
def plank():  # old oak: rings, open pores, scars; polished where sleeves rub, black in the joints
    n=N("desk_oak"); uv=uvs(n); big=n.noise(1,4,.55,n.map((1.3,7,1),src=uv),.6); ring=n.add("TexWave",wave_type="BANDS",bands_direction="Y",wave_profile="SAW"); n.link(n.map((.55,9,1),src=uv),ring.inputs["Vector"])
    for k,v in (("Scale",1.6),("Distortion",9),("Detail",3),("Detail Scale",.9),("Detail Roughness",.6)): ring.inputs[k].default_value=v
    pore=n.noise(1,3,.7,n.map((34,620,1),src=uv)); fib=n.noise(1,6,.7,n.map((5,150,1),src=uv)); tone=n.noise(1,1,.5,n.map((.02,.9,1),src=uv))
    c=n.mix(n.ramp(ring.outputs["Fac"],(0,.0),(.55,.45),(.94,1),(1,.2)),(.190,.092,.039),(.040,.017,.0072)); c=n.mix(n.ramp(fib,(.36,.85),(.62,0)),c,(.026,.0115,.0052)); c=n.mix(n.ramp(big,(.36,.80),(.60,0)),c,(.042,.019,.009)); c=n.mix(n.ramp(tone,(.38,.45),(.62,0)),c,(.046,.024,.013)); pm=n.ramp(pore,(.60,0),(.70,1)); c=n.mix(calc(n,"MULTIPLY",pm,.75),c,(.006,.003,.0018))
    at=n.map((1/(MX1-MX0),1/(MY1-MY0),1)); at.node.inputs["Location"].default_value=(-MX0/(MX1-MX0),-MY0/(MY1-MY0),0); m=split(n,tex(n,image("desk_wear",deskmap()),at).outputs[0])
    c=n.mix(calc(n,"MULTIPLY",m[2],.45),c,(.175,.083,.034),"MIX"); c=n.mix(calc(n,"MULTIPLY",m[0],.93),c,(.0035,.0030,.0042)); c=n.mix(calc(n,"MULTIPLY",m[1],.75),c,(.010,.005,.003)); c=n.mix(n.cavity(.022),(.0035,.0022,.0015),c); c=n.mix(calc(n,"MULTIPLY",n.edges(.004,.03,.25),n.ramp(n.noise(11,5),(.4,.1),(.65,.8))),c,(.23,.125,.058))
    r=n.mix(m[2],n.ramp(fib,(.3,.68),(.7,.46)),.36); r=n.mix(n.ramp(n.noise(6,6,.7),(.4,.55),(.62,0)),r,.72); r=n.mix(m[0],r,.80); b=n.bump(fib,.45,.0010,n.bump(ring.outputs["Fac"],.35,.0016)); b=n.bump(calc(n,"SUBTRACT",0,calc(n,"ADD",calc(n,"MULTIPLY",pm,.35),m[1])),.8,.0016,b); return n.done(c,r,0,b)
def turned_oak(name,axis="X",dark=(.020,.0085,.004),light=(.095,.043,.018)):  # smaller pieces, finer grain than the kit's
    n=N(name); s={"X":(6,75,75),"Y":(75,6,75),"Z":(75,75,6)}[axis]; f=n.noise(1,6,.7,n.map(s)); b=n.noise(1,4,.6,n.map(tuple(q*.17 for q in s)),1.2); c=n.mix(n.ramp(b,(.32,0),(.66,1)),dark,light); c=n.mix(n.ramp(f,(.36,.8),(.6,0)),c,tuple(q*.4 for q in dark)); c=n.mix(n.cavity(.018),(.004,.0025,.0016),c); c=n.mix(calc(n,"MULTIPLY",n.edges(.0025),.8),c,(.24,.125,.055)); return n.done(c,n.ramp(f,(.3,.58),(.7,.36)),0,n.bump(f,.35,.0007))
def leaf(name,I):  # a page with its painting: ink dull, gilding bright
    n=N(name); t=tex(n,I,uvs(n)); f=n.noise(420,3,.7); a=n.noise(16,6,.65); c=n.mix(n.ramp(a,(.35,.35),(.6,0)),t.outputs[0],(.80,.70,.55),"MULTIPLY"); g=t.outputs["Alpha"]; return n.done(c,n.mix(g,.74,.30),calc(n,"MULTIPLY",g,.85),n.bump(f,.16,.0004,n.bump(a,.35,.0016)),**{"Subsurface Weight":.10,"Subsurface Radius":(.006,.0035,.002),"Specular IOR Level":.22})
def pageedge():  # hundreds of sheets seen from the side, some old gilding left
    n=N("page_edge"); uv=uvs(n); l=n.noise(1,3,.8,n.map((3,2300,1),src=uv)); w=n.noise(1,4,.6,n.map((14,60,1),src=uv)); g=n.ramp(n.noise(38,6,.7),(.60,0),(.68,.55)); c=n.mix(n.ramp(l,(.36,0),(.62,1)),(.33,.235,.145),(.76,.63,.44)); c=n.mix(n.ramp(w,(.33,.65),(.55,0)),c,(.33,.215,.120)); c=n.mix(g,c,(.60,.36,.11)); c=n.mix(n.cavity(.006),(.085,.045,.020),c); return n.done(c,n.mix(g,.8,.42),calc(n,"MULTIPLY",g,.8),n.bump(l,.8,.0007))
def leaf_plain(): n=N("leaf_plain"); a=n.noise(20,6,.7); return n.done(n.mix(n.ramp(a,(.3,.7),(.65,0)),(.54,.40,.235),(.28,.17,.08)),.8,0,n.bump(a,.3,.001),**{"Specular IOR Level":.2})
def hide():  # calf over boards: pores, cracks, rubbed corners
    n=N("book_hide"); v=n.add("TexVoronoi",feature="DISTANCE_TO_EDGE"); v.inputs["Scale"].default_value=330; n.link(n.co,v.inputs["Vector"]); a=n.noise(14,8,.7); k=n.ramp(v.outputs["Distance"],(0,0),(.12,1)); c=n.mix(n.ramp(a,(.35,0),(.65,1)),(.022,.0065,.0035),(.085,.026,.0115)); c=n.mix(k,(.010,.004,.002),c); c=n.mix(calc(n,"MULTIPLY",n.edges(.004),.75),c,(.27,.125,.055)); return n.done(c,n.ramp(a,(.3,.55),(.7,.36)),0,n.bump(k,.35,.0005,n.bump(a,.4,.002)))
def engraved(name,color,rough,scale,dark=(.020,.012,.006)):  # metal with a plait cut into it, repeated along object x
    n=N(name); I=bpy.data.images.get("braid") or image("braid",braid()); t=tex(n,I,n.map(scale),"REPEAT").outputs[0]; a=n.noise(60,6,.7); c=n.mix(n.ramp(t,(.05,0),(.6,1)),dark,color); c=n.mix(n.ramp(a,(.36,.7),(.6,0)),c,tuple(q*.3 for q in color)); c=n.mix(n.edges(.0015),c,tuple(min(1,q*1.8) for q in color)); return n.done(c,n.ramp(a,(.3,rough+.25),(.7,rough)),1,n.bump(t,.9,.0012))
def waxy(name,color,z0,z1,glow):  # tallow and beeswax; near the flame light comes through it
    n=N(name); z=n.add("SeparateXYZ"); n.link(n.co,z.inputs[0]); a=n.noise(22,5,.6); f=n.noise(140,4,.6); m=n.add("MapRange"); m.inputs[1].default_value=z0; m.inputs[2].default_value=z1; n.link(z.outputs["Z"],m.inputs[0]); q=calc(n,"POWER",m.outputs[0],2.2); c=n.mix(n.ramp(a,(.35,.55),(.65,0)),color,tuple(x*y for x,y in zip(color,(.72,.60,.45)))); c=n.mix(n.cavity(.02),tuple(x*y for x,y in zip(color,(.42,.26,.13))),c); e=calc(n,"MULTIPLY",calc(n,"MULTIPLY",q,n.ramp(a,(.3,.7),(.7,1))),glow); ec=n.mix(q,(1,.24,.04),(1,.50,.15)); c=n.mix(calc(n,"MULTIPLY",calc(n,"POWER",m.outputs[0],2.6),.92 if glow else 0),c,(.16,.075,.022)); return n.done(c,n.ramp(a,(.3,.30),(.7,.46)),0,n.bump(f,.10,.0008,n.bump(a,.25,.002)),**{"Subsurface Weight":.85,"Subsurface Radius":(.030,.012,.004),"Subsurface Scale":.7,"Emission Color":ec,"Emission Strength":e,"Coat Weight":.25,"Coat Roughness":.25})
def fire(name,h,power):  # blue and thin at the wick, white in the heart, orange at the tip; its rim melts into the air
    n=N(name); z=n.add("SeparateXYZ"); n.link(n.co,z.inputs[0]); q=calc(n,"DIVIDE",z.outputs["Z"],h); w=n.add("LayerWeight"); w.inputs[0].default_value=.5; c=n.ramp(q,(0,(.06,.12,.6)),(.16,(.9,.22,.04)),(.42,(1,.55,.17)),(.72,(1,.40,.09)),(1,(1,.16,.02))); s=calc(n,"MULTIPLY",n.ramp(q,(0,.02),(.14,.10),(.38,1),(.75,.8),(1,.25)),power); e=n.add("Emission"); n.link(c,e.inputs[0]); n.link(s,e.inputs[1]); t=n.add("BsdfTransparent"); x=n.add("MixShader"); a=calc(n,"MULTIPLY",n.ramp(w.outputs["Facing"],(.30,1),(.92,0)),n.ramp(q,(0,.25),(.3,1))); n.link(a,x.inputs[0]); n.link(t.outputs[0],x.inputs[1]); n.link(e.outputs[0],x.inputs[2]); o=next(k for k in n.t.nodes if k.type=="OUTPUT_MATERIAL"); n.link(x.outputs[0],o.inputs[0]); return n.m
def clear(name,tint,rim,ior=1.45):  # thin blown glass: reflections over what lies behind, darker and tinted where the wall is seen edge on
    n=N(name); f=n.add("Fresnel"); f.inputs[0].default_value=ior; b=n.noise(26,3,.6); nb=n.bump(b,.35,.003); n.link(nb,f.inputs["Normal"]); w=n.add("LayerWeight"); w.inputs[0].default_value=.35; t=n.add("BsdfTransparent"); n.link(n.mix(n.ramp(w.outputs["Facing"],(.45,0),(1,1)),tint,rim),t.inputs[0]); g=n.add("BsdfGlossy"); g.inputs["Roughness"].default_value=.04; n.link(nb,g.inputs["Normal"]); x=n.add("MixShader"); n.link(f.outputs[0],x.inputs[0]); n.link(t.outputs[0],x.inputs[1]); n.link(g.outputs[0],x.inputs[2]); o=next(k for k in n.t.nodes if k.type=="OUTPUT_MATERIAL"); n.link(x.outputs[0],o.inputs[0]); return n.m
def mana(name,z1):  # a heavy blue liquid with slow light in it
    n=N(name); z=n.add("SeparateXYZ"); n.link(n.co,z.inputs[0]); q=calc(n,"DIVIDE",z.outputs["Z"],z1); a=n.noise(24,5,.6,n.map((1,1,.55)),2.2); s=n.noise(420,1,.5); w=n.add("LayerWeight"); w.inputs[0].default_value=.4; e=n.mix(n.ramp(a,(.34,0),(.62,1)),(.002,.009,.060),(.018,.125,.52)); e=n.mix(n.ramp(s,(.70,0),(.76,1)),e,(.55,.85,1)); k=calc(n,"MULTIPLY",calc(n,"ADD",n.ramp(q,(0,.35),(.9,.8),(1,1.5)),0),n.ramp(w.outputs["Facing"],(.2,1.25),(.95,.35))); return n.done((.004,.02,.07),.08,0,None,**{"Emission Color":e,"Emission Strength":k})
def sealing(name,color): n=N(name); a=n.noise(70,5,.6); c=n.mix(n.cavity(.006),tuple(q*.22 for q in color),n.mix(n.ramp(a,(.35,.6),(.65,0)),color,tuple(q*.5 for q in color))); c=n.mix(calc(n,"MULTIPLY",n.edges(.002),.55),c,tuple(min(1,q*2.0+.03) for q in color)); return n.done(c,n.ramp(a,(.3,.24),(.7,.40)),0,n.bump(a,.22,.001),**{"Subsurface Weight":.25,"Subsurface Radius":(.006,.003,.002),"Coat Weight":.4,"Coat Roughness":.15})
def dull(name,color,rough=.6,metal_=0,nscale=60,bump=.3,spec=.5): n=N(name); a=n.noise(nscale,6,.7); return n.done(n.mix(n.ramp(a,(.35,.7),(.65,0)),color,tuple(q*.4 for q in color)),rough,metal_,n.bump(a,bump,.001),**{"Specular IOR Level":spec})
DESK=plank(); OX=turned_oak("oak_small"); OY=turned_oak("oak_small_y","Y"); OZ=turned_oak("oak_small_z","Z"); TRAY=turned_oak("tray_oak","X",(.060,.027,.012),(.215,.105,.046)); DARK=turned_oak("bog_oak","X",(.006,.0035,.0025),(.026,.013,.007)); EDGE=pageedge(); PLAIN=leaf_plain(); HIDE=hide(); RIBBON=dull("ribbon",(.21,.009,.013),.9,0,500,.5,.08); GREENR=cloth("ribbon_green",(.018,.07,.030))
WROUGHT=metal("wrought",(.050,.050,.054),.44,hammer=170); OLDBRASS=metal("old_brass",(.46,.27,.085),.33,(.016,.010,.005)); DIMBRASS=metal("dim_brass",(.17,.095,.032),.48,(.010,.006,.003)); COPPER=metal("copper",(.44,.17,.080),.34,(.018,.008,.005)); OLDSILVER=metal("old_silver",(.50,.51,.53),.27,(.020,.018,.017)); BLACKED=metal("blacked",(.045,.043,.043),.50,(.006,.005,.005)); COIN=metal("coin",(.62,.38,.12),.30,(.03,.016,.006))
TUSK=dull("tusk",(.55,.43,.27),.5); SOOT=dull("wick",(.012,.010,.009),.95); TWINE=dull("twine",(.20,.125,.060),.9,0,300,.6); CORK=dull("cork",(.23,.125,.055),.9,0,150,.8); GLASSY=clear("blown",(.90,.96,.98),(.24,.36,.42)); GLASSB=clear("bulb",(.96,.96,.92),(.40,.38,.30)); LITE=lambda n_,c:dull(n_,c,.45,.35,90,.25); SB,SS,SC=LITE("sign_brass",(.86,.56,.20)),LITE("sign_silver",(.80,.81,.83)),LITE("sign_copper",(.86,.38,.19)); FIRON=metal("face_iron",(.30,.285,.27),.55,(.010,.008,.007)); FBRASS=metal("face_brass",(.50,.27,.080),.55,(.014,.008,.004)); SAND=dull("sand",(.60,.42,.20),.95,0,900,.5); PEBBLE=stone("pebble",(.035,.036,.040),(.16,.155,.148),9,.35)
# ---------------------------------------------------------------- the desk: wide old planks, a carved rail at the back
def plank_mesh(x0,x1,y0,y1,h,seed,step=.022):
    nx=int((x1-x0)/step); w=y1-y0; q=[0,.0015,.005,.012]+[w*k for k in (.2,.35,.5,.65,.8)]+[w-.012,w-.005,w-.0015,w]; drop=[.0045,.0013,.0003,0]+[0]*5+[0,.0003,.0013,.0045]; rs=[]
    for i in range(nx+1):
        x=lerp(x0,x1,i/nx); r=[V((x,y0-.0,-.055))]
        for k,(t,d) in enumerate(zip(q,drop)):
            chip=max(0,nz(x*17,seed*3.1+(0 if k<6 else 9))-.30)*.020 if k in(0,1,2,10,11,12) else 0; r.append(V((x,y0+t+(.0014*nz(x*5,seed+(0 if k<6 else 5)) if k<4 or k>8 else 0),h-d-chip+.0011*nz(x*2.3,t*9,seed)+.0014*(2*t/w-1)**2*(1 if seed%2 else -1))))
        r.append(V((x,y1,-.055))); rs.append(r)
    me=loft(rs); L=me.uv_layers.new(name="UVMap"); a,b=seed*3.7,seed*1.91
    for l in me.loops: c=me.vertices[l.vertex_index].co; L.data[l.index].uv=(c.x+a,c.y+b+(c.z if abs(c.z-h)>.02 else 0))
    return me
cuts=[.452,.612,.782,.985,1.120,1.278,1.418]; hs=[0,-.0008,.0002,-.0014,.0004,-.0010,0]; P=[]
for i,(a,b) in enumerate(zip(cuts,cuts[1:])):
    j=[-1.5,1.5] if i in(0,1,2,4) else [-1.5,(0,0,0,.475,0,-.30)[i],1.5]
    for k,(p,q) in enumerate(zip(j,j[1:])): P.append(put(obj("p",plank_mesh(p+.0004,q-.0004,a+.0003+.0004*(i%3),b-.0003,hs[i],i*2+k+1),DESK),T(0,0,DESK_Z)))
def nail(x,y,r=.0062): return lathe([(r*1.02,-.004),(r,.0008),(r*.72,.0024),(.0004,.0030)],WROUGHT,T(x,y,DESK_Z-.0015)@rot(R.uniform(0,90)),9,0,.10,x*9)
for x in (-1.12,-.565,-.525,.556,.596,1.13):
    for y in (.835,.940,1.030,1.082): P+=[nail(x+R.uniform(-.004,.004),y+R.uniform(-.004,.004))]
for x in (-1.12,.05,1.13): P+=[nail(x,1.285),nail(x+.006,1.385)]
def key(x,y,yaw): w=[(-.030,-.017),(0,-.0075),(.030,-.017),(.032,.017),(0,.0070),(-.031,.016)]; return put(obj("p",prism(w,.0075),OX,.0012,2),T(x,y,DESK_Z-.0066)@rot(yaw))   # butterfly keys hold the split
P+=[key(-.335,1.1200,91),key(.350,1.120,88),key(-1.06,.985,90)]
P+=[put(obj("p",box(3.0,.10,.085),OX,.008),T(0,.500,DESK_Z-.100)),put(obj("p",box(2.96,.92,.05),DARK),T(0,.95,DESK_Z-.082))]   # below the player's view: kept plain
P+=[put(obj("p",loft([[V((x,y,z)) for y,z in ((1.4195,-.055),(1.4195,.0215),(1.4215,.0240),(1.4275,.0255),(1.450,.0255),(1.456,.0225),(1.457,-.055))] for x in [lerp(-1.42,1.42,i/40) for i in range(41)]]),OX,.0012,1),T(0,0,DESK_Z))]
per=.088
for s in range(3): P.append(put(obj("p",rope([V((x,1.4192-.0021*math.sin(2*(x/per*TAU+TAU*s/3)),.0118+.0066*math.sin(x/per*TAU+TAU*s/3))) for x in [lerp(-1.40,1.40,i/510) for i in range(511)]],.0027,6),OX),T(0,0,DESK_Z)))
for z in (.0010,.0226): P.append(put(obj("p",rope([V((lerp(-1.42,1.42,i/60),1.4188,z)) for i in range(61)],.0017,6),OX),T(0,0,DESK_Z)))
grp("desk",P,T(0,0,0))
# ---------------------------------------------------------------- the spellbook
BW,BD=.308,.412; TILT=3.7; BF=spot(0,.7225,.0122,0,TILT); BT=.0068; TH={-1:.046,1:.033}
P=[put(obj("p",wedge(.575,.392,.0095,.0095+.392*math.tan(rad(TILT)))[0],OX,.002,2),T(0,.7330,DESK_Z))]
# the rest ends in two carved beasts of our own, one looking to each side
HEAD=[(-30,0),(-8,0),(6,0),(17,3),(25,10),(28.5,20),(28,28),(31,32.5),(38,30.5),(47,29.5),(54.5,33),(50,36.6),(42,37.2),(36,39.6),(43,42.4),(53,42.2),(59.5,45),(61.5,51),(57,55),(49,55.6),(43.5,60.5),(36,61.5),(27,69),(25.5,60),(17,55.5),(11,46),(8.5,34),(7.5,24),(3,15),(-6,10.4),(-30,9.6)]
def closed(P,k): m=len(P); return [tuple(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3) for a,b,c,d in zip(P[i-1],P[i],P[(i+1)%m],P[(i+2)%m])) for i in range(m) for t in [j/k for j in range(k)]]
for s in (-1,1):
    M=T(s*.3165,.7365,DESK_Z)@Matrix.Diagonal((s*.00074,-.00074,.00074,1))@rot(90,"X"); H_=[]   # drawing plane: x outwards, y up, z towards the back
    H_.append((obj("p",prism(closed(HEAD,4),15,-7.5),OX,3.6,4),M)); f=-7.4
    for pts,w in (([(-26,5),(0,5.4),(13,9),(19,20),(18.5,33),(23,45),(31,50.5),(38,49)],1.9),([(5,3),(18,8),(23.5,18),(23.5,28),(28,38.5),(34.5,43.5),(36,40)],1.3),([(12,30),(14.5,41),(21,51.5),(29,57),(38,57.5),(45,56),(48.5,52.5)],1.6),([(40,44.6),(48,45.0),(55,47),(58.5,50.5)],1.1),([(38.5,34.4),(46,33.2),(52,34.2)],1.0)): H_.append((obj("p",rope(curve([V((x,y,f)) for x,y in pts],6),lambda t,w=w:w*(.45+.55*math.sin(math.pi*min(1,t*1.15+.02))**.5),7),OX),M))
    H_.append((obj("p",rope([V((29.5+(.5+5.2*k/36)*math.cos(k*.40),49.2-(.5+5.2*k/36)*math.sin(k*.40)*.9-6.5,f+.2)) for k in range(37)],1.25,7),OX),M))
    H_.append((ball(1.0,OLDBRASS,Matrix.Identity(4),2),M@T(44.6,51.4,f)@Matrix.Diagonal((2.5,2.0,1.6,1))))
    for x,y,l in ((41.5,41.6,-2.6),(46,42,-3.6),(51,42.2,-3.2),(55.5,43,-3.0),(44.5,37,2.6),(49.5,36.6,3.2)): H_.append((obj("p",loft([[V((x+q*1.25*math.cos(TAU*i/6),y+dy,-3.5+q*1.25*math.sin(TAU*i/6))) for i in range(6)] for q,dy in ((1,-l*.2),(.8,l*.4),(.1,l))]),TUSK),M))
    for o,m in H_:
        bpy.context.view_layer.update(); me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.transform(m)
        if m.determinant()<0: me.flip_normals()
        o.modifiers.clear(); o.data=me; o.matrix_world=Matrix.Identity(4); P.append(o)
P.append(put(obj("p",box(.622,.0112,.0074),OX,.0015,2),T(0,.7365,DESK_Z+.0037)))
def fan(s,t,u):  # sheet t (0 cover side, 1 top) of one half, u 0 at the sewing to 1 at the fore edge -> x,z over the board
    H=TH[s]; a=sm(u/.24); x=lerp(.0012+(1-t)*.013,.2935-.42*H*t,u); z=lerp(t*.36*H,t*H*(1+.13*math.exp(-((u-.27)/.17)**2)-.07*u**2),a); return s*x,BT+z
for s in (-1,1):
    # boards: leather over oak, bevelled, a little bowed
    P.append(put(obj("p",loft([[V((s*x,y,z+.0012*nz(x*9,y*9,s)+(.0016*((x-.15)/.15)**2 if x>.15 else 0))) for x in [lerp(.017,BW,i/9) for i in range(10)] for z in (0,)]+[V((s*x,y,BT+.0012*nz(x*9,y*9,s)+(.0016*((x-.15)/.15)**2 if x>.15 else 0))) for x in [lerp(BW,.017,i/9) for i in range(10)]] for y in [lerp(0,BD,i/10) for i in range(11)]]),HIDE,.0022,3),BF))
    K=40 if s<0 else 29; ts=sorted([0,1]+[(k+R.uniform(-.25,.25))/K for k in range(1,K)]); nu=16; us=[(i/nu)**1.25 for i in range(nu+1)]
    for k,(t0,t1) in enumerate(zip(ts,ts[1:])):
        e=.0016*R.uniform(-1,1)*(2.0 if R.random()<.2 else 1); y0,y1=.0125+R.uniform(-.0011,.0011)*(2.2 if R.random()<.2 else 1),BD-.0125+R.uniform(-.0011,.0011); up=[fan(s,t1-.00022/TH[s],u) for u in us]; dn=[fan(s,t0,u) for u in us]; vs=[]; uv=[]
        for y in (y0,y1):
            for row,t in ((dn,t0),(up,t1)):
                for i,(x,z) in enumerate(row): vs.append((x+s*e*us[i],y,z)); uv.append((us[i]*.3,t*TH[s]))
        m=nu+1; fs=[]
        for i in range(nu): a,b,c,d=i,i+m,i+2*m,i+3*m; fs+=[(a,a+1,b+1,b),(c,d,d+1,c+1),(b,b+1,d+1,d)]
        a=nu; fs+=[(a,a+2*m,a+3*m,a+m)]
        me=bpy.data.meshes.new("b"); me.from_pydata(vs,[],fs); L=me.uv_layers.new(name="UVMap")
        for l in me.loops: q=uv[l.vertex_index]; L.data[l.index].uv=(q[0]+(me.vertices[l.vertex_index].co.y if l.vertex_index%m==nu else 0),q[1]+s)
        bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); P.append(put(obj("p",me,EDGE,smooth=False),BF))
def sheetover(s,lift,cut,amp,seed,curl=0,arch_=0):  # a single sheet over a half; curl: how far its front outer corner lifts, arch_: air under it near the fold
    y0,y1=.0125-cut,BD-.0125+cut*.5
    def f(u,v):
        q=u if s>0 else 1-u; x,z=fan(s,1,q**1.12); d=q*1.0*(1-v); c=max(0,q-.62)/.38*max(0,.42-v)/.42; ex=.0013*nz(v*9,seed)*sm((q-.94)/.06); ey=.0010*nz(q*8,seed+4)*sm((.06-v)/.06); z+=lift+amp*(nz(q*3.2,v*3.0,seed)+.5*nz(q*7,v*6,seed+2))*sm(q/.25)+curl*c**1.6+arch_*math.exp(-((q-.30)/.20)**2)*(.7+.3*v)*sm(q/.1); return V((x-s*curl*.55*c**2+ex*s,lerp(y0,y1,v)+ey+curl*.35*c**2,z))
    return f
for s,l,cu,a,sd,k,ar in ((-1,.0008,.0010,.0010,4,.002,0),(-1,.0016,-.0014,.0011,4,.005,.0004),(-1,.0026,.0022,.0012,4,.0095,.0012),(1,.0006,.0014,.0006,8,.0004,0),(1,.0013,-.0014,.0006,8,.0014,.0002)): P.append(thick(put(obj("p",sheet(sheetover(s,l,cu,a,sd,k,ar),26,14),PLAIN),BF),.0004))
P.append(put(obj("p",loft([[V((x,y,z)) for x,z in ((-.020,.0090),(-.0075,.0110),(-.0022,.0128),(0,.0098),(.0022,.0110),(.0075,.0092),(.020,.0080),(.012,.0060),(0,.0050),(-.012,.0060))] for y in (.014,BD*.5,BD-.014)]),PLAIN),BF@T(0,0,0)))
# spine: a strip of hide between the boards, sewn bands, a striped headband
P.append(put(obj("p",loft([[V((x,y,z)) for x,z in ((-.0195,.0010),(-.012,-.0050),(0,-.0072),(.012,-.0050),(.0195,.0010),(.0195,.0058),(.0115,.0012),(0,-.0004),(-.0115,.0012),(-.0195,.0058))] for y in [lerp(-.001,BD+.001,i/12) for i in range(13)]]),HIDE,.0008,2),BF@T(0,0,.0004)))
P.append(put(obj("p",rope([V((x,.0105+.0009*math.sin(x*2600),BT-.0036+.0105*(1-(x/.0115)**2))) for x in [lerp(-.0112,.0112,i/60) for i in range(61)]],.0021,7),RIBBON),BF))
# corners: brass caps riveted over hide
CAP=engraved("corner_brass",(.55,.33,.105),.30,(24,75,1))
for s in (-1,1):
    for e in (0,1):
        q=lambda x,y:(s*(BW+.0014-x),(y-.0014) if e==0 else BD+.0014-y); L=.058; pl=[(0,0),(L,0),(L*.96,.0085),(L*.80,.0125)]+[(L*(.80-.62*t)+.0016*math.sin(t*math.pi*3),.0125+(L*.80-.0125)*t**1.0*(1-.42*math.sin(math.pi*t))) for t in (.15,.3,.45,.6,.75,.9)]+[(.0125,L*.80),(.0085,L*.96),(0,L)]
        P.append(put(obj("p",prism([q(*p) for p in pl],BT+.0040,-.0014),CAP,.0010,2),BF))
        for rx,ry in ((.0065,.0065),(.046,.0052),(.0052,.046)): P.append(put(ball(.0024,OLDBRASS,Matrix.Identity(4),2,.6),BF@T(*q(rx,ry),BT+.0026)))
# clasps: two straps with a hinged brass hook, open on the desk side of the right board, their catches on the left board
for y in (.105,.305):
    A=[V((BW-.018,y,BT+.0004)),V((BW-.002,y,BT+.0010)),V((BW+.007,y+.0005,BT-.0030)),V((BW+.017,y+.0010,-.0040)),V((BW+.034,y+.0025,-.0092-.0024*(y>.2)*4)),V((BW+.050,y+.0040,-.0096-.0024*(y>.2)*4))]; A=curve(A,5)
    P.append(put(obj("p",loft([[p+V((0,-.0080,0)),p+V((0,.0080,0)),p+V((0,.0078,.0022)),p+V((0,-.0078,.0022))] for p in A]),HIDE,.0005,1),BF))
    c=A[-1]; P.append(put(obj("p",prism([(-.010,-.0095),(.008,-.0095),(.015,-.005),(.021,-.0045),(.021,.0045),(.015,.005),(.008,.0095),(-.010,.0095)],.0036),OLDBRASS,.0008,2),BF@T(c.x,c.y,c.z)@rot(4)))
    P+=[put(ball(.0021,OLDBRASS,Matrix.Identity(4),2,.7),BF@T(c.x-.006,c.y+q,c.z+.0036)) for q in (-.005,.005)]
    P.append(put(obj("p",prism([(-.006,-.010),(.006,-.010),(.006,.010),(-.006,.010)],.0030),OLDBRASS,.0008,2),BF@T(-BW+.006,y,BT+.0010)))
grp("book",P,BF)
LEFT=leaf("page_left",image("page_left",left_page().a)); RIGHT=leaf("page_right",image("page_right",right_page().a))
put(thick(obj("page_left",sheet(sheetover(-1,.0040,-.0004,.0013,4,.0165,.0032),44,30),LEFT),.0004),BF)
PF=sheetover(1,.0022,.0006,.0006,8,.0034,.0006); PG=put(thick(obj("page",sheet(PF,44,30),RIGHT),.0004),BF)
def on_page(u,v): return BF@(PF(u,v)+V((0,0,.0004)))
# ribbon: down the fold, over the front of the left half, onto the wood
rp=[]; 
for i in range(26): t=i/25; v=lerp(.99,.0,t); q=lerp(.012,.115,sm((t-.35)/.65)); p=sheetover(-1,.0040,-.0004,.0013,4,.0165,.0032)(1-q,v); rp.append(p+V((0,0,.0024+.0012*math.sin(t*9)**2)))
e=rp[-1]; rp+=[e+V((-.0016,-.0045,-.0010)),e+V((-.0030,-.0080,-.0065)),e+V((-.0045,-.0090,-.018)),e+V((-.0060,-.0100,-.032)),e+V((-.0072,-.0125,-.0455)),e+V((-.0085,-.0190,-.0535)),e+V((-.0100,-.0300,-.0555))]
def rb(u,v): i=min(len(rp)-1.001,v*(len(rp)-1)); k=int(i); p=rp[k].lerp(rp[k+1],i-k); d=(rp[min(k+2,len(rp)-1)]-rp[max(0,k-1)]).normalized(); w=V((-d.y,d.x,0)); w=(w if w.length>.2 else V((1,0,0))).normalized(); w=w if w.x>0 else -w; return p+w*(u-.5)*.0135+V((0,0,.0007*math.sin(u*9+v*30)))
thick(put(obj("book_ribbon",sheet(rb,5,70),RIBBON),BF),.0005)
# ---------------------------------------------------------------- the quill, its tip on the page, a small fire where it writes
TIP=on_page(.72,.44); END=V((.418,.945,1.047)); d=END-TIP; Lq=d.length; up=(EYE-END); up=(up-d.normalized()*up.dot(d.normalized())).normalized(); side=d.normalized().cross(up); side,up=(side*.94+up*.34),(up*.94-side*.34)
def rach(t): return TIP+d*t+X*.012*math.sin(math.pi*t)-Z*.016*math.sin(math.pi*t)
FEA=N("feather"); _u=uvs(FEA); _s=split(FEA,_u); _b=FEA.noise(1,3,.6,FEA.map((9,2,1),src=_u),1.0); _c=FEA.mix(FEA.ramp(_b,(.50,0),(.60,1)),(.80,.77,.71),(.26,.18,.12)); _c=FEA.mix(FEA.ramp(_s[0],(.78,0),(1,.75)),_c,(.10,.065,.045)); FEA.done(_c,.62,0,FEA.bump(FEA.noise(1,2,.6,FEA.map((400,3,1),src=_u)),.4,.0006),**{"Subsurface Weight":.15,"Subsurface Radius":(.004,.003,.002),"Sheen Weight":.1})
P=[obj("p",rope([rach(t) for t in [i/30 for i in range(31)]],lambda t:lerp(.0004,.0024,sm(t/.05)) if t<.05 else lerp(.0024,.0006,((t-.05)/.95)**1.4),8),dull("quill_shaft",(.52,.40,.24),.35,0,40,.1))]; vs=[];fs=[];uv=[]
for sd in (-1,1):
    n=150
    for i in range(n):
        t=lerp(.30,.985,i/(n-1)); p=rach(t); tn=(rach(min(1,t+.01))-rach(t-.01)).normalized(); o=(side*sd+up*.22).normalized(); W=(.0260 if sd>0 else .0150)*sm((t-.27)/.16)*(1-.82*sm((t-.72)/.28))*(1+.10*nz(t*22,sd)); W*=(.72 if (sd>0 and .52<t<.545) or (sd<0 and .70<t<.72) else 1); w=.0013; ang=.95+.12*nz(t*16,sd*3); b=len(vs)
        if t<.36: W*=.55+.45*R.random(); ang+=R.uniform(-.3,.3)
        for k in range(5): q=k/4; c=p+(o*math.sin(ang*(1-.25*q))+tn*math.cos(ang*(1-.25*q)))*W*q*1.35-up*.10*W*q*q*(1+R.uniform(-.2,.2)); h=tn*w*(1-.7*q**3); vs+=[c-h,c+h]; uv+=[(t,q)]*2
        for k in range(4): a=b+2*k; fs.append((a,a+1,a+3,a+2))
me=bpy.data.meshes.new("f"); me.from_pydata(vs,[],fs); L=me.uv_layers.new(name="UVMap")
for l in me.loops: L.data[l.index].uv=uv[l.vertex_index]
P.insert(0,obj("p",me,FEA.m)); P.append(lathe([(.0027,-.010),(.0031,-.008),(.0031,.008),(.0027,.010)],OLDSILVER,Matrix.Translation(rach(.13))@d.to_track_quat("Z","Y").to_matrix().to_4x4(),14)); grp("quill",P,Matrix.Translation(TIP))
def flame(name,at,h,w,power,bend=.12):
    o=obj(name,loft([[V((w*q*math.cos(TAU*i/20)+bend*h*t*t,w*q*math.sin(TAU*i/20),h*t)) for i in range(20)] for t,q in [(k/28,max(.01,(math.sin(math.pi*min(1,(k/28)/.56)/2)**.8 if k/28<.28*2 else 1)*(1-sm((k/28-.24)/.86))**1.15*1.06)) for k in range(29)]]),fire(name,h,power),at=at); o.visible_shadow=False; return o
flame("flame_quill",TIP+V((0,0,.0006)),.020,.0038,8,-.10); lamp("quill_light",TIP+V((-.002,-.004,.014)),.10,(1,.46,.15),.004)
# ---------------------------------------------------------------- the great candle in its iron dish
CX,CY=-.755,1.16; CF=spot(CX,CY,.0165,0); H=.236; CR=.0425; drips=[]
for i in range(15): a=-1.75+i*TAU/15+R.uniform(-.16,.16); drips.append((a,H*R.choice((.10,.22,.38,.50,.64,.78)),R.uniform(.070,.125),R.uniform(.0040,.0078)))
drips+=[(-1.98,H*.04,.17,.0095),(-1.72,H*.34,.10,.0082),(-1.05,H*.56,.095,.0074),(-.80,H*.20,.10,.0080),(-2.45,H*.47,.11,.0080),(-2.75,H*.10,.10,.0070)]
NAILA=-1.36
def rimz(a): return H+.0090*nz(math.cos(a)*1.4+3,math.sin(a)*1.4)+.0045*nz(math.cos(a)*3.6,math.sin(a)*3.6,2)-.0170*math.exp(-((math.remainder(a+1.95,TAU))/.36)**2)-.0070*math.exp(-((math.remainder(a+.95,TAU))/.22)**2)
def crad(a,z,top):
    r=CR*(1+.030*nz(math.cos(a)*1.1,math.sin(a)*1.1,z*9)+.012*nz(math.cos(a)*4,math.sin(a)*4,z*40)); r+=.010*math.exp(-z/.010)*(1+.6*nz(math.cos(a)*2,math.sin(a)*2,7))
    for b,ze,w,h in drips:
        da=math.remainder(a-b-.10*nz(z*14,b),TAU); g=math.exp(-(da/w)**2)
        if g<.01: continue
        k=1/(1+math.exp(-(z-ze)/.0022)); r+=h*g*(k*(.62+.22*nz(z*38,b*3)+.25*sm((z-top+.05)/.05))+.75*math.exp(-((z-ze-.004)/.0062)**2))
    return r
nA=120; A=[TAU*i/nA for i in range(nA)]; rg=[]
for j in range(71): t=j/70; rg.append([V((math.cos(a)*crad(a,t*rimz(a),rimz(a)),math.sin(a)*crad(a,t*rimz(a),rimz(a)),t*rimz(a))) for a in A])
for off,dz,k in ((.0022,.0026,1),(.0055,.0030,1),(.0085,.0004,1),(.0105,-.0060,1),(.0125,-.0135,0),(.0165,-.0165,0)): rg.append([V((math.cos(a)*(lerp(CR,crad(a,rimz(a),rimz(a)),k)-off),math.sin(a)*(lerp(CR,crad(a,rimz(a),rimz(a)),k)-off),(rimz(a) if k else H-.004)+dz)) for a in A])
TALLOW=waxy("tallow",(.70,.58,.36),H*.30,H*1.0,1.15); POOL=waxy("molten",(.60,.38,.14),0,.0001,1.6); PUD=waxy("set_wax",(.62,.45,.235),1,2,0)
MARK=dull("mark_line",(.075,.030,.012),.7); P=[put(obj("p",loft(rg,cap=False),TALLOW),CF),put(obj("p",turn([(CR-.010,H-.0165),(CR-.020,H-.0172),(.004,H-.0168),(.0005,H-.0160)],48),POOL),CF)]
P.append(put(obj("p",rope(curve([V((0,0,H-.018)),V((.0004,0,H-.010)),V((.0016,.0004,H-.002)),V((.0044,.0008,H+.004))],5),lambda t:lerp(.0019,.0013,t),7),SOOT),CF)); P.append(ball(.0016,emit("wick_ember",(1,.18,.02),14),CF@T(.0046,.0008,H+.0042),1))
for i in range(5):  # a candle clock: five brass nails, each with a scored line. A nail falls when the wax below it is gone
    z=H*(.155+.165*i); q=crad(NAILA,z,H); e=V((math.cos(NAILA),math.sin(NAILA),0)); M=CF@Matrix.Translation(e*(q-.0012)+Z*z)@e.to_track_quat("Z","Y").to_matrix().to_4x4(); P.append(lathe([(.0017,-.006),(.0017,.0022),(.0044,.0026),(.0050,.0036),(.0040,.0050),(.0004,.0058)],OLDBRASS,M,16))
    P.append(put(obj("p",loft([[V((math.cos(a)*(crad(a,z+dz,H)+o),math.sin(a)*(crad(a,z+dz,H)+o),z+dz)) for a in [NAILA-.27+.54*k/22 for k in range(23)]] for o,dz in ((-.001,-.0008),(.0003,-.0006),(.0003,.0006),(-.001,.0008))],closed_ring=False,cap=False),MARK),CF))
grp("candle",P,CF)
flame("flame_candle",CF@V((.0046,.0008,H-.0015)),.060,.0088,6.5,.05); lamp("candle_light",CF@V((.004,0,H+.040)),9,(1,.50,.18),.012)
DF=spot(CX,CY); P=[lathe([(.0005,.0085),(.050,.0085),(.066,.0100),(.0765,.0165),(.0815,.0250),(.0838,.0262),(.0848,.0245),(.0790,.0120),(.0680,.0050),(.050,.0040),(.0005,.0040)],WROUGHT,DF,72,0,.018,3),lathe([(.0005,.0080),(.030,.0082),(.030,.0150),(.0005,.0150)],WROUGHT,DF,24)]
for i in range(3): a=TAU*i/3+.55; P.append(put(obj("p",rope(curve([V((.050,0,.0070)),V((.070,0,.0065)),V((.083,0,.0030)),V((.090,0,.0040)),V((.0915,0,.0085)),V((.0875,0,.0100))],5),.0040,8),WROUGHT),DF@rot(math.degrees(a))))
a=-28; P.append(put(obj("p",rope([V((.108+.0195*math.cos(q),.0,.0245+.0195*math.sin(q))) for q in [TAU*i/28 for i in range(29)]],.0036,8),WROUGHT),DF@rot(a)@rot(24,"X"))); P.append(put(obj("p",prism([(.076,-.013),(.094,-.009),(.0965,0),(.094,.009),(.076,.013)],.0045),WROUGHT,.0012,2),DF@rot(a)@T(0,0,.0215)))
rg=[]
for r,z in ((.0745,.0148),(.071,.0172),(.064,.0188),(.057,.0215),(.052,.0260),(.0485,.0330),(.0465,.0420),(.040,.0440)): rg.append([V((math.cos(a)*r*(1+(.16*nz(math.cos(a)*1.9,math.sin(a)*1.9,5)-.05)*(r-.036)/.03),math.sin(a)*r*(1+(.16*nz(math.cos(a)*1.9,math.sin(a)*1.9,5)-.05)*(r-.036)/.03),z+.0010*nz(a*3,r*90))) for a in [TAU*i/64 for i in range(64)]])
P.append(put(obj("p",loft(rg),PUD),DF)); grp("candle_dish",P,DF)
P=[blob(r,h,PUD,spot(x,y,-.0004,R.uniform(0,360)),i*3.3,.3,26,5) for i,(x,y,r,h) in enumerate(((-.705,1.105,.0105,.0030),(-.690,1.122,.0050,.0021),(-.720,1.078,.0042,.0020),(-.668,1.135,.0034,.0016),(-.900,1.095,.0085,.0028),(-.742,1.062,.0028,.0014),(-.885,1.070,.0040,.0018),(-.372,1.170,.0060,.0022),(-.360,1.158,.0030,.0015)))]; grp("wax_drops",P)
# ---------------------------------------------------------------- the mana flasks
def flask(tag,x,y,s,level,seed):
    F=spot(x,y,.0130*s,seed*40); prof=[(.0005,.0040),(.020,.0010),(.036,.0040),(.0475,.0140),(.0525,.0300),(.0515,.0460),(.0440,.0620),(.0310,.0760),(.0190,.0860),(.0145,.0960),(.0138,.1130),(.0145,.1230),(.0185,.1275),(.0190,.1300),(.0165,.1310),(.0118,.1290),(.0112,.1130)]; prof=[(r*s,z*s) for r,z in prof]; w=.022
    g=lathe(prof,GLASSY,F,56,0,w,seed); q=[(r,z) for r,z in prof[1:12]]; zl=level*.092*s; inn=[(.0005,q[0][1]+.0028*s)]
    for (r0,z0),(r1,z1) in zip(q,q[1:]):
        if z0+.002*s<zl: inn.append(((r0-.0034*s),z0+.0022*s))
        if z0<=zl<z1: k=(zl-z0)/(z1-z0); rr=lerp(r0,r1,k)-.0034*s; inn+=[(rr,zl),(rr-.0022*s,zl-.0010*s),(.0005,zl-.0012*s)]; break
    z0=inn[0][1]; m=turn([(r,z-z0) for r,z in inn],56)
    for v in m.vertices: k=1+w*nz(v.co.x*30+seed,v.co.y*30,(v.co.z+z0)*22); v.co.x*=k; v.co.y*=k
    obj("mana_"+tag,m,mana("mana_"+tag,zl-z0)).matrix_world=F@T(0,0,z0); P=[g]
    P+=[put(obj("p",rope([V((r*math.cos(TAU*i/40),r*math.sin(TAU*i/40),z+.0006*math.sin(i))) for i in range(41)],t,7),m_),F) for r,z,t,m_ in ((.0162*s,.0935*s,.0017*s,GLASSY),(.0163*s,.1000*s,.0015,TWINE),(.0166*s,.1026*s,.0015,TWINE),(.0163*s,.1052*s,.0015,TWINE),(.0415*s,.0098*s,.0026,WROUGHT),(.0545*s,.0335*s,.0021,WROUGHT))]
    P.append(lathe([(.0095*s,.116*s),(.0110*s,.1285*s),(.0150*s,.1330*s),(.0148*s,.1465*s),(.0125*s,.1490*s),(.0004,.1492*s)],CORK,F,18,0,.08,seed))
    for i in range(3): a=120*i+18; P.append(put(obj("p",rope(curve([V((.0560,0,.0385)),V((.0555,0,.0300)),V((.0530,0,.0140)),V((.0450,0,.0050)),V((.0470,0,-.0040)),V((.0560,0,-.0105)),V((.0630,0,-.0090)),V((.0635,0,-.0040))],5),.0031/s,7),WROUGHT),F@rot(a)@Matrix.Scale(s,4)))
    P.append(put(obj("p",rope(curve([V((.0155*s,-.004,.1000*s)),V((.0190*s,-.007,.0900*s)),V((.0290*s,-.010,.0790*s)),V((.0350*s,-.011,.0715*s))],5),.0011,6),TWINE),F@rot(-80-seed*40))); grp("flask_"+tag,P,F)
flask("large",.632,1.262,1.0,.74,1); flask("small",.785,1.218,.76,.52,2)
# ---------------------------------------------------------------- the seven stamps in their sloped tray
TW,TD=.230,.114; TF=spot(.633,.838,0,-5); me,ang=wedge(TW,TD,.014,.076); SF=TF@T(0,0,.014)@rot(ang,"X"); SL=TD/math.cos(rad(ang)); SR=.0205
P=[put(obj("p",me,TRAY,.0022,2),TF)]
for x0,y0,w,h in ((0,-.0005,TW+.006,.010),(0,SL-.0095,TW+.006,.010)): P.append(put(obj("p",loft([[V((x,y,z)) for y,z in ((y0,-.004),(y0,.0065),(y0+h,.0065),(y0+h,-.004))] for x in (-w/2,-w/4,0,w/4,w/2)]),OX,.0018,2),SF))
for s in (-1,1): P.append(put(obj("p",box(.010,SL-.004,.0105),OY,.0018,2),SF@T(s*(TW/2-.002),SL/2,.0012)))
P.append(put(obj("p",box(TW-.014,.0052,.0065),OX,.0012,2),SF@T(0,SL/2,.0010))); P+=[put(ball(.0022,OLDBRASS,Matrix.Identity(4),2,.6),SF@T(sx*(TW/2-.002),y,.0064)) for sx in (-1,1) for y in (.0045,SL-.0045)]
arc=lambda r,a0,a1,n=22:[(r*math.cos(lerp(a0,a1,i/n)),r*math.sin(lerp(a0,a1,i/n))) for i in range(n+1)]; disc=lambda x,y,r,n=14:[(x+r*math.cos(TAU*i/n),y+r*math.sin(TAU*i/n)) for i in range(n)]; bar=lambda x0,y0,x1,y1:[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
drop=[(0,.98),(.20,.52),(.46,.12),(.60,-.24),(.52,-.60),(.28,-.84),(0,-.92),(-.28,-.84),(-.52,-.60),(-.60,-.24),(-.46,.12),(-.20,.52)]
SIGNS={"compact":[[(-.62,.95),(.62,.95),(0,.32)],[(-.62,-.95),(.62,-.95),(0,-.32)],bar(-.85,-.13,.85,.13)],
"rewind":[stroke(arc(.66,2.35,-2.55),.27),[(-.98,.18),(-.02,.42),(-.66,1.02)]],
"diff":[bar(-.62,.36,.62,.64),bar(-.14,-.12+.0,.14,.359),bar(-.14,.641,.14,1.08),bar(-.62,-.80,.62,-.50)],
"plan":[[(r*math.sin(TAU*i/8),r*math.cos(TAU*i/8)) for i,r in enumerate((1.08,.27,.88,.27,1.08,.27,.88,.27))]],
"tasks":[q for y in (.62,0,-.62) for q in (disc(-.72,y,.17,10),bar(-.36,y-.125,.90,y+.125))],
"usage":[drop],
"log":[[(-.07,-.62),(-.07,.62),(-.45,.80),(-.98,.62),(-.98,-.62),(-.45,-.44)],[(.07,-.62),(.45,-.44),(.98,-.62),(.98,.62),(.45,.80),(.07,.62)]]}
def stamp(name,x,y,fm,sm_,yaw,sides):
    F=SF@T(x,y,.0016)@rot(yaw); P=[]; r=SR; n=sides or 44; k=1.05 if sides else 1
    P.append(lathe([(r*k*.90,-.002),(r*k,.0004),(r*k,.0058),(r*k*.955,.0076),(r*k*.875,.0078),(r*k*.835,.0062),(r*k*.80,.0050),(.0004,.0053)],fm,F@rot(180/n),n))
    for q in SIGNS[name]: P.append(put(obj("p",prism([(a*r*.63,b*r*.63) for a,b in q],.0036,.0044),sm_,.0006,2),F))
    grp("btn_"+name,P,F)
y1,y0=SL*.735,SL*.262
for nm,x,y,a,b,w,sd in (("compact",-.0795,y1,FIRON,SB,2,0),("rewind",-.0265,y1,FBRASS,SB,-3,8),("diff",.0265,y1,FIRON,SS,1,0),("plan",.0795,y1,FBRASS,SB,4,0),("tasks",-.056,y0,FIRON,SC,-2,8),("usage",0,y0,FBRASS,SB,3,0),("log",.056,y0,FIRON,SS,-2,0)): stamp(nm,x,y,a,b,w,sd)
for x in (-.092,.092): P.append(lathe([(.0052,-.001),(.0052,.0030),(.0034,.0052),(.0004,.0058)],OLDBRASS,SF@T(x,y0,0),6))
grp("tray",P,TF)
# ---------------------------------------------------------------- the two wax seals, each on its own block, on crossed ribbons
def seal(name,x,y,wx,lt,rb_,sign,yaw,seed):
    F=spot(x,y-.030,0,yaw); me,an=wedge(.064,.058,.007,.034); S=F@T(0,0,.007)@rot(an,"X"); L=.058/math.cos(rad(an)); P=[put(obj("p",me,OX,.0024,3),F)]
    for a,l in ((58,.058),(122,.058)): P.append(thick(put(obj("p",sheet(lambda u,v:V(((u-.5)*l+0*v,(v-.5)*.0115+(.003*abs(v-.5)*2 if u in(0,1) else 0),.0010+.0012*math.sin(u*7+a)**2)),12,2),rb_),S@T(0,L*.47,0)@rot(a)),.0005))
    grp("block_"+name[5:],P,F); W=S@T(0,L*.50,.0016); r=.0232; n=72; rg=[]
    out=lambda a:r*(1.03+.11*nz(math.cos(a)*2.1+seed,math.sin(a)*2.1,seed)+.045*nz(math.cos(a)*5,math.sin(a)*5,seed)); 
    for q,z in ((.95,0),(1.0,.0016),(.99,.0042),(.94,.0060),(.885,.0066)): rg.append([V((math.cos(a)*out(a)*q,math.sin(a)*out(a)*q,z+(.0007*nz(a*2,seed) if z>.004 else 0))) for a in [TAU*i/n for i in range(n)]])
    for q,z in ((.775,.0060),(.735,.0036),(.70,.0031),(.62,.0031),(.60,.0040),(.565,.0040),(.545,.0031),(.02,.0034)): rg.append([V((math.cos(a)*r*q,math.sin(a)*r*q,z)) for a in [TAU*i/n for i in range(n)]])
    P=[put(obj("p",loft(rg),wx),W)]+[put(obj("p",prism([(a*r*.47,b*r*.47) for a,b in q],.0034,.0026),lt,.0008,2),W@rot(R.uniform(-5,5))) for q in sign]; grp(name,P,W)
seal("seal_deny",-.430,.803,sealing("wax_red",(.36,.018,.012)),sealing("wax_red_rubbed",(.70,.085,.050)),RIBBON,[stroke([(-.80,-.80),(-.3,-.32),(0,0),(.3,.32),(.80,.80)],lambda t:.24+.26*abs(2*t-1)),stroke([(-.80,.80),(-.3,.32),(0,0),(.3,-.32),(.80,-.80)],lambda t:.24+.26*abs(2*t-1))],9,2)
seal("seal_allow",.430,.803,sealing("wax_green",(.030,.26,.085)),sealing("wax_green_rubbed",(.24,.68,.33)),GREENR,[stroke([(-.86,.10),(-.30,-.62),(.92,.76)],.36)],-9,6)
# ---------------------------------------------------------------- the hand bell
F=spot(.446,1.022,0,20); P=[lathe([(.0245,.0040),(.0262,.0012),(.0285,.0006),(.0298,.0024),(.0290,.0050),(.0258,.0095),(.0228,.0160),(.0208,.0240),(.0192,.0320),(.0168,.0388),(.0125,.0430),(.0062,.0450),(.0050,.0465),(.0004,.0466)],OLDSILVER,F,64)]
P+=[put(obj("p",rope([V((r*math.cos(TAU*i/48),r*math.sin(TAU*i/48),z)) for i in range(49)],t,6),OLDSILVER),F) for r,z,t in ((.0262,.0090,.0010),(.0204,.0262,.0009),(.0197,.0300,.0009),(.0128,.0428,.0010))]
P.append(lathe([(.0050,.0455),(.0072,.0475),(.0072,.0495),(.0044,.0515),(.0040,.0540),(.0058,.0610),(.0074,.0690),(.0070,.0760),(.0048,.0820),(.0042,.0838)],DARK,F,24)); P.append(lathe([(.0042,.0832),(.0066,.0842),(.0066,.0858),(.0040,.0870),(.0052,.0900),(.0062,.0930),(.0052,.0962),(.0020,.0980),(.0004,.0984)],OLDSILVER,F,24)); P.append(lathe([(.0046,.0508),(.0060,.0514),(.0060,.0528),(.0044,.0536)],OLDSILVER,F,24)); grp("btn_stop",P,F)
# ---------------------------------------------------------------- the task list on its slope, held by two weights
LW,LD=.226,.158; LF=spot(-.640,.832,0,5); me,an=wedge(LW+.012,LD,.007,.041); LS=LF@T(0,0,.0074)@rot(an,"X"); LL=LD/math.cos(rad(an)); grp("list_board",[put(obj("p",me,OX,.0022,2),LF),put(obj("p",box(LW+.018,.0075,.011),OX,.0016,2),LS@T(0,-.002,.002))],LF)
def pf(u,v): e=.0022*nz(v*11,3 if u<.5 else 8)*(1 if u in(0,1) else 0); g=.0020*nz(u*12,5 if v<.5 else 9)*(1 if v in(0,1) else 0); x=(u-.5)*LW*.955+e; y=.0075+v*(LL-.030)+g; c=max(0,.16-v)/.16; w=max(0,abs(u-.5)-.36)/.14; return V((x,y,.0014+.0016*nz(u*3.1,v*2.7,4)*.8+.0008+.0085*c**2*(1-.5*sm((u-.1)*5)*(1-sm((u-.8)*5)))+.0050*w**2*(1-v)*(u<.5)+.0010*math.sin(v*21)*.4))
put(thick(obj("parchment",sheet(pf,40,30),leaf("list_skin",image("list_page",list_page().a))),.0005),LS)
def rollf(u,v): a=v*TAU*1.75; r=.0088-.0030*v; e=.0016*nz(u*9,v*3); return V(((u-.5)*LW*.955+(.0012*math.sin(a*1.3) if u in(0,1) else 0),LL-.0215+r*math.sin(a)+e*.3,.0100-r*math.cos(a)*1.0+.0012*nz(u*4,2)))
put(thick(obj("parchment_roll",sheet(rollf,24,44),PLAIN),.0005),LS)
P=[lathe([(.0105,0),(.0130,.0012),(.0132,.0085),(.0118,.0110),(.0070,.0122),(.0042,.0135),(.0036,.0155),(.0052,.0180),(.0058,.0205),(.0046,.0232),(.0004,.0242)],OLDBRASS,LS@T(-LW*.415,LL-.052,.0032),32),lathe([(.0082,.0110),(.0092,.0116),(.0082,.0122)],OLDBRASS,LS@T(-LW*.415,LL-.052,.0032),32)]; grp("weight_1",P,LS@T(-LW*.415,LL-.052,.0032))
o=ball(.0170,PEBBLE,LS@T(LW*.405,.040,.0092)@rot(35)@Matrix.Diagonal((1.20,.86,.52,1)),4); [setattr(v,"co",v.co*(1+.10*nz(v.co.x*60,v.co.y*60,v.co.z*60))) for v in o.data.vertices]
sp=[V((.0002*k*math.cos(k*.42)*1.02,.0002*k*math.sin(k*.42)*.80,.0166-.00000235*k*k*.95)) for k in range(4,46)]; grp("weight_2",[o,put(obj("p",rope(sp,.0009,6),COPPER),LS@T(LW*.405,.040,.0092)@rot(35)@Matrix.Diagonal((1.20,1,.56,1)))],LS@T(LW*.405,.040,0))
# ---------------------------------------------------------------- the hourglass
F=spot(-.462,1.122,0,14); P=[]
for z,s in ((0,1),(.0860,-1)): P.append(lathe([(r,z+s*h) for r,h in ((.0004,0),(.0235,0),(.0250,.0014),(.0250,.0036),(.0222,.0052),(.0210,.0074),(.0150,.0082),(.0004,.0082))],OLDBRASS,F,44))
for i in range(3): P.append(lathe([(.0018,.0050),(.0030,.0070),(.0030,.0100),(.0017,.0130),(.0017,.0360),(.0032,.0400),(.0036,.0430),(.0032,.0460),(.0017,.0500),(.0017,.0730),(.0030,.0760),(.0030,.0790),(.0018,.0810)],OLDBRASS,F@rot(120*i-38)@T(.0202,0,0),12))
bulb=[(.0060,.0080),(.0125,.0105),(.0158,.0180),(.0150,.0265),(.0098,.0345),(.0036,.0400),(.0020,.0430)]; bulb+=[(r,.0860-z) for r,z in bulb[-2::-1]]; P.append(lathe(bulb,GLASSB,F,36)); P.append(lathe([(.0028,.0410),(.0044,.0418),(.0044,.0442),(.0028,.0450)],OLDBRASS,F,20))
P.append(lathe([(.0004,.0092),(.0112,.0096),(.0142,.0170),(.0135,.0205),(.0080,.0235),(.0004,.0275)],SAND,F,28)); P.append(lathe([(.0010,.0440),(.0030,.0465),(.0088,.0520),(.0122,.0560),(.0060,.0552),(.0004,.0535)],SAND,F,28)); P.append(lathe([(.0004,.0270),(.0004,.0440)],SAND,F,6)); grp("glass_fast",P,F)
# ---------------------------------------------------------------- the coin scale
F=spot(-.632,1.315,0,6); P=[lathe([(.0385,0),(.0400,.0020),(.0400,.0060),(.0370,.0085),(.0250,.0105),(.0130,.0135),(.0080,.0190),(.0062,.0260),(.0085,.0300),(.0085,.0325),(.0052,.0365),(.0044,.0700),(.0040,.1080),(.0062,.1110),(.0062,.1130),(.0040,.1160),(.0036,.1400),(.0060,.1430),(.0068,.1465),(.0050,.1510),(.0018,.1535),(.0030,.1570),(.0004,.1600)],OLDBRASS,F,36)]; grp("scale",P,F)
BA=.066; TL=7; B=F@T(0,-.0065,.1455)@rot(TL,"Y"); beam=curve([V((-BA,0,-.0010)),V((-BA-.0055,0,.0020)),V((-BA-.0030,0,.0080)),V((-BA+.006,0,.0066)),V((-.040,0,.0010)),V((-.016,0,.0030)),V((0,0,.0052)),V((.016,0,.0030)),V((.040,0,.0010)),V((BA-.006,0,.0066)),V((BA+.0030,0,.0080)),V((BA+.0055,0,.0020)),V((BA,0,-.0010))],6)
grp("scale_beam",[put(obj("p",rope(beam,lambda t:lerp(.0014,.0027,1-abs(2*t-1)),8),OLDBRASS),B),lathe([(.0050,-.0025),(.0062,-.0010),(.0062,.0010),(.0050,.0025)],OLDBRASS,B@T(0,0,.0045)@rot(90,"X"),20),put(obj("p",prism([(-.0016,0),(.0016,0),(.0003,.030)],.0012),OLDBRASS),B@T(0,-.002,.006)@rot(90,"X"))],B)
def coin(r=.0092): return lathe([(.0004,0),(r,0),(r*1.02,.0003),(r*1.02,.0014),(r*.93,.0017),(r*.86,.0013),(r*.50,.0013),(r*.42,.0018),(.0004,.0019)],COIN,Matrix.Identity(4),20)
for tag,s,n in (("l",-1,0),("r",1,5)):
    h=B@V((s*BA,0,-.0012)); drop_=.078; M=Matrix.Translation(h); P=[lathe([(.0004,-.0072),(.012,-.0060),(.0235,-.0010),(.0278,.0030),(.0288,.0032),(.0285,.0022),(.0240,-.0025),(.012,-.0074),(.0004,-.0086)],OLDBRASS,M@T(0,0,-drop_),36)]
    for i in range(3):
        a=TAU*i/3+.5+s*.3; q=V((.0276*math.cos(a),.0276*math.sin(a),-drop_+.0030)); P.append(put(obj("p",rope([V((0,0,0)).lerp(q,k/16)+V((0,0,-.0012*math.sin(math.pi*k/16))) for k in range(17)],lambda t:.0008+.00035*(int(t*16+.5)%2),5),OLDBRASS),M))
    for i in range(n): P.append(put(coin(),M@T(*((-.007,.004),(.008,-.002),(-.002,-.008),(.002,.004),(.0045,.0065))[i],-drop_-.0052+.0022*max(0,i-1))@rot((8,-9,6,3,12)[i],"X")@rot((6,5,-7,10,-4)[i],"Y")))
    grp("scale_pan_"+tag,P,M)
P=[put(coin(),spot(x,y,z,R.uniform(0,90),t)) for x,y,z,t in ((-.560,1.262,0,0),(-.5575,1.264,.0019,2),(-.5615,1.2605,.0038,-2),(-.540,1.246,0,0),(-.5265,1.262,.0006,5),(-.690,1.250,0,0))]; grp("coins",P)
# ---------------------------------------------------------------- letters that wait, under a stone
LET=paper("letter",(.54,.42,.27)); LET2=paper("letter_dark",(.42,.29,.16)); P=[]; z=0; F0=spot(-.418,1.322,0,0)
for i,(yaw,dx,dy,w,h,m,sg) in enumerate(((-14,0,0,.118,.080,LET2,0),(9,.005,.002,.108,.074,LET,0),(-5,-.004,-.003,.112,.076,LET2,0),(16,.003,-.004,.100,.070,LET,1))):
    F=spot(-.418+dx,1.322+dy,z,yaw); bow=lambda x,y:.0030*(2*x/w)**2*(.4+.6*(x>0))+.0006*nz(x*30,y*30,i)
    for q,(a,b) in enumerate(((0,1),(0,.50),(.50,1))): P.append(thick(put(obj("p",sheet(lambda u,v,a=a,b=b,q=q:V(((u-.5)*w,(lerp(a,b,v)-.5)*h,.0010+.0016*(q>0)+bow((u-.5)*w,0)+(.0016*math.exp(-((v-(1 if q==1 else 0))/.18)**2) if q else 0))),12,5),m),F),.0008))
    if sg: P.append(blob(.0098,.0040,sealing("letter_wax",(.27,.018,.014)),F@T(.022,-.004,.0040),4,.25,28,5))
    z+=.0050
P+=[put(obj("p",rope([V((-.446+.0008*math.sin(k*2),1.322+lerp(-.040,.034,k/20),DESK_Z+.0205)) for k in range(21)],.0010,6),TWINE),Matrix.Identity(4))]
grp("letters",P,F0); o=ball(.0215,PEBBLE,spot(-.434,1.322,.0205+.0110,30)@Matrix.Diagonal((1.25,.95,.62,1)),4); [setattr(v,"co",v.co*(1+.16*nz(v.co.x*45+4,v.co.y*45,v.co.z*45))) for v in o.data.vertices]; grp("letters_stone",[o],spot(-.434,1.322,.020))
