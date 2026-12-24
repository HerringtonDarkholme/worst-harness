# One ripe strawberry, lying on the bare wood below the board. shoot.py parts=... what=berry makes three pictures of its place: with it, without it, and it alone, on nothing (berry-sheet.py makes one sheet of them).
from kit import *
AT=(322,1226); BOX=(196,1112,452,1336); L_,R_=.079,.0300; TURN,RISE=rad(24),rad(24)   # where it lies; what is seen of the place; how long and how thick; where its leaves point, and how far up
def _profile():  # from the tip to the leaves: height along the berry, thickness
    q=[(p.x*R_,p.y*L_) for p in curve([(0,0),(.17,.012),(.36,.080),(.60,.235),(.82,.43),(.97,.635),(.99,.80),(.83,.925),(.52,.985),(.22,.975),(0,.955)],24)]; r=np.maximum(np.array([a for a,_ in q]),0); z=np.array([b for _,b in q]); s=np.concatenate([[0],np.cumsum(np.hypot(np.diff(r),np.diff(z)))]); return r,z,s
def berry(seed=4,seeds=128):
    d=np.random.default_rng(seed); r,z,s=_profile(); S_=s[-1]; ring=lambda q:(np.interp(q,s,r),np.interp(q,s,z)); nv,nu=230,300; V_=np.linspace(0,S_,nv)[:,None]; A_=np.linspace(0,2*math.pi,nu,endpoint=False)[None,:]
    uneven=lambda a,h:1+.030*np.cos(2*a+.6)*np.sin(np.pi*h)+.022*np.cos(3*a+2.1+h*1.4)*h+.014*np.cos(5*a+h*4)*np.sin(np.pi*h)   # none is quite round
    def surf(q,a): rr,zz=ring(q); k=uneven(a,zz/L_); return np.stack(np.broadcast_arrays(rr*k*np.cos(a),rr*k*np.sin(a),zz),-1)
    P=surf(V_,A_); du=np.roll(P,-1,1)-np.roll(P,1,1); dv=np.gradient(P,axis=0); n=np.cross(du,dv); n/=np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-12); n[0]=(0,0,-1); n[-1]=(0,0,1)
    f=np.linspace(0,S_,900); area_=np.cumsum(ring(f)[0]); area_/=area_[-1]; at=[]   # the seeds sit in spirals, each with the same room
    for i in range(seeds): q=float(np.interp((i+.6)/seeds*.93,area_,f))+d.normal()*.0006; a=(i*2.399963+d.normal()*.09)%(2*math.pi); at.append((q,a))
    C=np.array([surf(np.array(q),np.array(a)) for q,a in at]); D=np.full(P.shape[:2],1.0)
    for c in C: D=np.minimum(D,np.linalg.norm(P-c,axis=-1))
    pit=np.exp(-(D/.0021)**2); swell=np.clip(D/.0050,0,1); P=P+n*(-.00135*pit+.00055*swell**1.5)[...,None]
    me=bpy.data.meshes.new("berryflesh"); me.from_pydata(P.reshape(-1,3).tolist(),[],[(j*nu+i,j*nu+(i+1)%nu,(j+1)*nu+(i+1)%nu,(j+1)*nu+i) for j in range(nv-1) for i in range(nu)]); e=me.attributes.new("pit","FLOAT","POINT"); e.data.foreach_set("value",pit.reshape(-1).astype(np.float32))
    m=N("berryflesh"); q=m.sep(); g=m.math("DIVIDE",q[2],L_); k=m.add("Attribute",attribute_name="pit").outputs["Fac"]; soft=m.noise(38,4,.55); c=m.mix(m.ramp(soft,(.30,0),(.72,1)),lin("#a00409"),lin("#c40c10")); c=m.mix(m.ramp(m.math("ADD",g,m.math("MULTIPLY",m.math("SUBTRACT",soft,.5),.22)),(.86,0),(1.0,.60)),c,lin("#e88a5a")); c=m.mix(m.ramp(g,(.0,.35),(.30,0)),c,lin("#86030a")); c=m.mix(m.math("MULTIPLY",k,.45),c,lin("#7d0408"))
    flesh=m.done(c,.30,0,m.bump(m.noise(420,3,.6),.10,.0004,m.bump(m.noise(60,3,.5),.18,.0010)),**{"Subsurface Weight":.22,"Subsurface Radius":(.0060,.0014,.0009),"Coat Weight":.85,"Coat Roughness":.075,"Specular IOR Level":.5}); body=obj("berryflesh",me,flesh)
    vs,fs=[],[]   # the seeds, a little sunk in
    for (q_,a),c in zip(at,C):
        e_=.0006; up=surf(np.array(min(S_,q_+e_)),np.array(a))-surf(np.array(max(0,q_-e_)),np.array(a)); up/=np.linalg.norm(up)+1e-9; sd=surf(np.array(q_),np.array(a+.02))-surf(np.array(q_),np.array(a-.02)); sd-=up*sd.dot(up); sd/=np.linalg.norm(sd)+1e-9; o=np.cross(sd,up); l,w=.00175*d.uniform(.88,1.1),.00112*d.uniform(.9,1.1); b=len(vs); c=c-o*.0010
        for i in range(9):
            t=math.pi*i/8
            for j in range(12): u=2*math.pi*j/12; vs.append(tuple(c-up*l*math.cos(t)*(1.0)+math.sin(t)*(1+.25*math.cos(t))*(sd*w*math.cos(u)+o*.00075*math.sin(u))))
        fs+=[(b+i*12+j,b+i*12+(j+1)%12,b+(i+1)*12+(j+1)%12,b+(i+1)*12+j) for i in range(8) for j in range(12)]
    me=bpy.data.meshes.new("berryseeds"); me.from_pydata(vs,[],fs); m=N("berryseed"); y=m.done(m.mix(m.ramp(m.rnd(),(.1,0),(.9,1)),lin("#c98a22"),lin("#e8c35a")),.32,0,None,**{"Coat Weight":.4,"Coat Roughness":.15}); grains=obj("berryseeds",me,y)
    # the leaves: two rows, narrow and pointed, some lie on the shoulder and some curl away; a short stem
    m=N("berryleaf"); v=m.add("Attribute",attribute_name="across").outputs["Fac"]; t_=m.add("Attribute",attribute_name="along").outputs["Fac"]; c=m.mix(m.rnd(),lin("#3c6a1c"),lin("#6a9a2e")); c=m.mix(m.ramp(t_,(0,.55),(.35,0),(.80,0),(1,.45)),c,lin("#a9bf55")); c=m.mix(m.ramp(v,(0,.55),(.14,0)),c,lin("#b3c967")); c=m.mix(m.ramp(m.noise(260,3,.6),(.45,0),(.75,.28)),c,lin("#24470f")); green=m.done(c,.44,0,m.bump(m.noise(300,3,.6),.25,.0005),**{"Subsurface Weight":.15,"Subsurface Radius":(.002,.003,.0008),"Coat Weight":.12,"Coat Roughness":.3}); parts=[body,grains]
    for i in range(17):
        big_=i<10; a=(i*2*math.pi/10 if big_ else (i-10)*2*math.pi/7+.31)+d.normal()*.11; long=(.0305 if big_ else .021)*d.uniform(.86,1.14); wide=(.0074 if big_ else .0050)*d.uniform(.88,1.12); curl=d.uniform(-.2,1.0) if big_ else d.uniform(.6,1.5); lean=d.normal()*.18; nt,nw=26,9; X=np.zeros((nt,nw,3)); e_r=np.array([math.cos(a),math.sin(a),0]); e_a=np.array([-math.sin(a),math.cos(a),0])
        for j in range(nt):
            t=j/(nt-1); q=t*long; hold=L_*.985-max(0,q-.010)**2*11.5; h=hold+.0010+(.0012 if big_ else .0030)+curl*.0125*t**2.4; w=wide*min(1,(t*7+.35))*(1-t**2.3)**.8*(1+.10*math.sin(t*19+i))
            for k_ in range(nw): u=k_/(nw-1)*2-1; X[j,k_]=e_r*(.0008+q)+e_a*(u*w+lean*q*t)+np.array([0,0,h+abs(u)*w*.42*(1-.3*t)-.0006*(1-abs(u))])
        o=grid("berryleaf",X[...,0],X[...,1],X[...,2],green,.0005); al=o.data.attributes.new("along","FLOAT","POINT"); al.data.foreach_set("value",np.repeat(np.linspace(0,1,nt),nw).astype(np.float32)); ac=o.data.attributes.new("across","FLOAT","POINT"); ac.data.foreach_set("value",np.tile(np.abs(np.linspace(-1,1,nw)),nt).astype(np.float32)); parts.append(o)
    parts.append(obj("berrystem",tube([(0,0,L_*.96),(.0006,.0004,L_+.006),(.0024,.0010,L_+.013),(.0062,.0016,L_+.0195)],lambda u:.00165+.0004*(1-u)+.0004*max(0,u-.8)*5,10),plain("berrystem","#8aa84a",.5)))
    axis=V((math.cos(TURN)*math.cos(RISE),math.sin(TURN)*math.cos(RISE),math.sin(RISE))); M=axis.to_track_quat("Z","Y").to_matrix().to_4x4()@Matrix.Rotation(.7,4,"Z"); low=min((M@v.co).z for v in body.data.vertices); mid=M@V((0,0,L_*.55)); M=Matrix.Translation(T(*AT)-V((mid.x,mid.y,low+.0003)))@M
    for o in parts: o.matrix_world=M@o.matrix_world
    bpy.context.view_layer.update(); return parts
def shoot(shot,out):  # shot(name, box) takes a picture
    R=sc.render; mine=berry(); shot(out+"/berry-on",BOX); R.film_transparent=True; R.image_settings.color_mode="RGBA"; back=[o for o in col.objects if o.type=="MESH" and o not in mine]; was=[o.visible_camera for o in back]
    for o in back: o.visible_camera=False
    shot(out+"/berry-alone",BOX); R.film_transparent=False; R.image_settings.color_mode="RGB"
    for o,q in zip(back,was): o.visible_camera=q
    for o in mine: o.hide_render=True
    shot(out+"/berry-off",BOX); return mine
