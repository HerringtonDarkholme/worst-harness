# A ripe strawberry, lying on the bare wood below the board so that one looks onto its leaves, and the note that lies beside it. At first it is a strawberry like any other. When the three r stand on the note its six large leaves stretch, curl
# and plait themselves over and under into a knot: a bow to the riddle and to who was asked it. hat(t): t is 0 for the leaves, 1 for the knot.
# shoot.py parts=... what=berry w=8032 makes three pictures of the place of each: with it, without it, and it alone, on nothing, and then the leaves on their way (berry-sheet.py makes one sheet of them).
from kit import *
AT=(392,1222); BOX=(252,1064,532,1344); HATBOX=(262,1104,412,1254); STAGES=14; NOTE=(142,1222); NOTEBOX=(-34,1104,326,1344); L_,R_=.084,.0310; TURN,RISE,BIG=rad(-116),rad(39),2.44   # where they lie; what is seen of the place; how long and how thick; where its hat points, and how far up; how much larger than it is built
def _profile():  # from the tip to the leaves: height along the berry, thickness
    q=[(p.x*R_,p.y*L_) for p in curve([(0,0),(.16,.014),(.33,.085),(.55,.240),(.77,.44),(.94,.640),(1.0,.79),(.90,.915),(.64,.978),(.32,.985),(0,.968)],24)]; r=np.maximum(np.array([a for a,_ in q]),0); z=np.array([b for _,b in q]); s=np.concatenate([[0],np.cumsum(np.hypot(np.diff(r),np.diff(z)))]); return r,z,s
def berry(seed=4,seeds=215):
    d=np.random.default_rng(seed); r,z,s=_profile(); S_=s[-1]; ring=lambda q:(np.interp(q,s,r),np.interp(q,s,z)); nv,nu=230,300; V_=np.linspace(0,S_,nv)[:,None]; A_=np.linspace(0,2*math.pi,nu,endpoint=False)[None,:]
    uneven=lambda a,h:1+.030*np.cos(2*a+.6)*np.sin(np.pi*h)+.022*np.cos(3*a+2.1+h*1.4)*h+.014*np.cos(5*a+h*4)*np.sin(np.pi*h)   # none is quite round
    def surf(q,a): rr,zz=ring(q); k=uneven(a,zz/L_); return np.stack(np.broadcast_arrays(rr*k*np.cos(a),rr*k*np.sin(a),zz),-1)
    P=surf(V_,A_); du=np.roll(P,-1,1)-np.roll(P,1,1); dv=np.gradient(P,axis=0); n=np.cross(du,dv); n/=np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-12); n[0]=(0,0,-1); n[-1]=(0,0,1)
    f=np.linspace(0,S_,900); area_=np.cumsum(ring(f)[0]); area_/=area_[-1]; at=[]   # the seeds sit in spirals, each with the same room
    for i in range(seeds): q=float(np.interp((i+.6)/seeds*.955,area_,f))+d.normal()*.0006; a=(i*2.399963+d.normal()*.09)%(2*math.pi); at.append((q,a))
    C=np.array([surf(np.array(q),np.array(a)) for q,a in at]); D=np.full(P.shape[:2],1.0)
    for c in C: D=np.minimum(D,np.linalg.norm(P-c,axis=-1))
    pit=np.exp(-(D/.0021)**2); swell=np.clip(D/.0050,0,1); P=P+n*(-.00135*pit+.00055*swell**1.5)[...,None]
    me=bpy.data.meshes.new("berryflesh"); me.from_pydata(P.reshape(-1,3).tolist(),[],[(j*nu+i,j*nu+(i+1)%nu,(j+1)*nu+(i+1)%nu,(j+1)*nu+i) for j in range(nv-1) for i in range(nu)]); e=me.attributes.new("pit","FLOAT","POINT"); e.data.foreach_set("value",pit.reshape(-1).astype(np.float32))
    m=N("berryflesh"); q=m.sep(); g=m.math("DIVIDE",q[2],L_); k=m.add("Attribute",attribute_name="pit").outputs["Fac"]; soft=m.noise(38,4,.55); c=m.mix(m.ramp(soft,(.30,0),(.72,1)),lin("#a80209"),lin("#cc0a12")); c=m.mix(m.ramp(m.math("ADD",g,m.math("MULTIPLY",m.math("SUBTRACT",soft,.5),.22)),(.93,0),(1.04,.40)),c,lin("#dd4a2c")); c=m.mix(m.ramp(g,(.0,.35),(.30,0)),c,lin("#86030a")); c=m.mix(m.math("MULTIPLY",k,.45),c,lin("#7d0408"))
    flesh=m.done(c,.30,0,m.bump(m.noise(420,3,.6),.10,.0004,m.bump(m.noise(60,3,.5),.18,.0010)),**{"Subsurface Weight":.22,"Subsurface Radius":(.0060,.0014,.0009),"Coat Weight":.42,"Coat Roughness":.10,"Specular IOR Level":.5}); body=obj("berryflesh",me,flesh)
    vs,fs=[],[]   # the seeds, a little sunk in
    for (q_,a),c in zip(at,C):
        e_=.0006; up=surf(np.array(min(S_,q_+e_)),np.array(a))-surf(np.array(max(0,q_-e_)),np.array(a)); up/=np.linalg.norm(up)+1e-9; sd=surf(np.array(q_),np.array(a+.02))-surf(np.array(q_),np.array(a-.02)); sd-=up*sd.dot(up); sd/=np.linalg.norm(sd)+1e-9; o=np.cross(sd,up); l,w=.00175*d.uniform(.88,1.1),.00112*d.uniform(.9,1.1); b=len(vs); c=c-o*.0010
        for i in range(9):
            t=math.pi*i/8
            for j in range(12): u=2*math.pi*j/12; vs.append(tuple(c-up*l*math.cos(t)*(1.0)+math.sin(t)*(1+.25*math.cos(t))*(sd*w*math.cos(u)+o*.00075*math.sin(u))))
        fs+=[(b+i*12+j,b+i*12+(j+1)%12,b+(i+1)*12+(j+1)%12,b+(i+1)*12+j) for i in range(8) for j in range(12)]
    me=bpy.data.meshes.new("berryseeds"); me.from_pydata(vs,[],fs); m=N("berryseed"); y=m.done(m.mix(m.ramp(m.rnd(),(.1,0),(.9,1)),lin("#c98a22"),lin("#e8c35a")),.32,0,None,**{"Coat Weight":.4,"Coat Roughness":.15}); grains=obj("berryseeds",me,y)
    axis=V((math.cos(TURN)*math.cos(RISE),math.sin(TURN)*math.cos(RISE),math.sin(RISE))); look=(EYE-T(*AT)).normalized(); up=V((0,1,0)); up=(up-look*up.dot(look)); up=(up-axis*up.dot(axis)).normalized(); M=Matrix((up.cross(axis),up,axis)).transposed().to_4x4()@Matrix.Scale(BIG,4); low=min((M@v.co).z for v in body.data.vertices); mid=M@V((0,0,L_*.72)); M=Matrix.Translation(T(*AT)-V((mid.x,mid.y,low+.0006)))@M   # the knot stands upright for the eye
    top_=[i for i in range(len(z)) if i>int(np.argmax(r))]
    for o in(body,grains): o.matrix_world=M@o.matrix_world
    bpy.context.view_layer.update(); return [body,grains],M,(r[top_][::-1],z[top_][::-1])
LEAF,HAT=("#4a8420","#76a836","#2c5a12","#c2d886"),("#0da67c","#1ec598","#057455","#93e6c4"); K=.0192/12; C0=np.array([12.0085,11.997])   # natural green, the green of the knot: two tones, the dark edge, the veins
def _loop(n=300):  # one loop of the knot, from its end in the middle outwards, straight on, round, and under its neighbour
    q=[(13.26+5.24*math.cos(rad(a)),17.94+5.24*math.sin(rad(a))) for a in np.linspace(150,0,40)]+[(18.55,y) for y in np.linspace(17.5,12.95,10)]+[((1-t)**2*18.55+2*t*(1-t)*18.55+t*t*17.90,(1-t)**2*12.8+2*t*(1-t)*12.157+t*t*11.78) for t in np.linspace(0,1,9)]+[(17.90+(11.85-17.90)*t,11.78+(8.27-11.78)*t) for t in np.linspace(0,1,16)[1:]]
    q=np.array(q[::-1]); d=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(q,axis=0).T))]); x=np.linspace(0,d[-1],n+1); q=np.stack([np.interp(x,d,q[:,0]),np.interp(x,d,q[:,1])],-1)
    for _ in range(12): q[1:-1]=q[1:-1]*.5+(q[:-2]+q[2:])*.25
    v=np.diff(q,axis=0); return q[0],np.unwrap(np.arctan2(v[:,1],v[:,0])),float(np.hypot(*v.T).sum())
def hat(t,M,edge_,seed=4):  # each large leaf keeps its foot in the middle and is one loop in the end. It turns more and more towards the direction that the loop has there, the foot first and the tip last, and grows long and narrow as it does
    ease=lambda x:smoothstep(0.,1.,x); tone=[tuple(a+(b-a)*float(ease(t*1.15-.1)) for a,b in zip(lin(p),lin(q))) for p,q in zip(LEAF,HAT)]; edge=lambda q:np.interp(q,*edge_); d=np.random.default_rng(seed*31+5); nt,nw=300,21; u=np.linspace(-1,1,nw); foot,theta,Lk=_loop(nt-1); S=np.linspace(0,1,nt); parts=[]
    m=N("berryhat"); v=m.add("Attribute",attribute_name="across").outputs["Fac"]; al=m.add("Attribute",attribute_name="along").outputs["Fac"]; av=m.math("ABSOLUTE",v)
    rib=m.math("SINE",m.math("MULTIPLY",m.math("SUBTRACT",al,m.math("MULTIPLY",av,1.05)),4.7)); side=m.math("MULTIPLY",m.ramp(rib,(.88,0),(.985,1)),m.ramp(av,(.05,1),(.80,.55),(.97,0))); kt=float(ease(t)); mid=m.ramp(av,(.05+.01*kt,1),(.13+.06*kt,0)); vein=m.math("MAXIMUM",mid,m.math("MULTIPLY",side,.66)); fine=m.noise(330,4,.6); blot=m.noise(95,3,.55)
    c=m.mix(m.ramp(blot,(.32,0),(.70,1)),tone[0],tone[1]); c=m.mix(m.ramp(av,(.52,0),(.98,.62+.20*kt)),c,tone[2]); c=m.mix(m.math("MULTIPLY",vein,.62),c,tone[3]); c=m.mix(m.ramp(fine,(.50,0),(.76,.22)),c,tone[2])
    green=m.done(c,.50,0,m.bump(fine,.22,.0004,m.bump(rib,.16,.0006)),**{"Subsurface Weight":.10,"Subsurface Radius":(.001,.003,.001),"Coat Weight":.07,"Coat Roughness":.30,"Specular IOR Level":.34})
    def leaf(x_,y_,wide,h):  # x_, y_: its middle line, in the plane of the knot
        dx,dy=np.gradient(x_),np.gradient(y_); n_=np.hypot(dx,dy)+1e-9; X=x_[:,None]-dy[:,None]/n_[:,None]*u*wide[:,None]/2; Y=y_[:,None]+dx[:,None]/n_[:,None]*u*wide[:,None]/2; X,Y=X*K,-Y*K; rho=np.hypot(X,Y); o=grid("berryhat",X[::-1],Y[::-1],(edge(np.minimum(rho,edge_[0].max()*.985))+h)[::-1],green,.0006); long=np.concatenate([[0],np.cumsum(np.hypot(np.diff(x_),np.diff(y_)))])
        for name,val in(("along",np.repeat(long[::-1],nw)),("across",np.tile(u,nt))): e=o.data.attributes.new(name,"FLOAT","POINT"); e.data.foreach_set("value",val.astype(np.float32))
        parts.append(o)
    long=lambda a:np.minimum(1,(S+.12)/.42)**.75*np.clip(1-S**2.4,0,1)**.85*a   # a leaf: soon wide, then to a point
    turn=ease(t*1.45-.45*S); all_=float(ease(t)); thin=ease(t*1.25-.25*S); band=np.interp(S*Lk,[0,8.6,11.2,Lk],[1.64,1.64,1.96,1.88])*(1-.30*(1-smoothstep(0,.05,S)))*(1-.35*smoothstep(.955,1,S)); under=smoothstep(1.35/Lk,3./Lk,S)*(1-smoothstep(1-5./Lk,1-2./Lk,S))
    for i in range(6):
        lean,far,bend,sway=d.normal()*.10,d.uniform(.92,1.10),(.3,1.7,.7,1.4,.2,1.1)[i],d.normal()*.35; phi=rad(76)+lean; L=11.8*far+(Lk-11.8*far)*all_**1.15; k0=float(ease(t*1.2)); own=phi+sway*(S-.3); a=(1-turn)*own+turn*np.concatenate([theta,theta[-1:]]); x0=(1-k0)*.7*math.cos(phi)+k0*(foot[0]-C0[0]); y0=(1-k0)*.7*math.sin(phi)+k0*(foot[1]-C0[1]); x_=x0+np.concatenate([[0],np.cumsum(np.cos(a[:-1]))])*L/(nt-1); y_=y0+np.concatenate([[0],np.cumsum(np.sin(a[:-1]))])*L/(nt-1)
        g=i*math.pi/3; x_,y_=x_*math.cos(g)-y_*math.sin(g),x_*math.sin(g)+y_*math.cos(g); wide=(1-thin)*long(5.6*d.uniform(.92,1.08))+thin*band*(1+.075*(np.abs(np.sin(S*L*1.55+i))-.5)+.03*np.sin(S*L*.8+2*i)); au=np.abs(u)[None,:]; T_,U=turn[:,None],under[:,None]; q=S[:,None]
        h=.0005+.00074*(1-au**2.5)*(.35+.65*T_)*(1-.8*T_)+.00105*(1-au)*.8*T_-.00022*(1-T_)*np.exp(-(u/.12)**2)[None,:]+T_*u[None,:]*.00030*np.sin(S*L*.62+i)[:,None]-T_*.00010*np.clip(np.sin((S*L)[:,None]*4.7-au*4.9),0,1)*(au>.12)+(1-T_)*(au*wide[:,None]*K*.20+bend*.0105*q**2.3+.0010+.0006*(i%2))+U*(.00165*all_+.0016*math.sin(math.pi*min(1,t))); leaf(x_,y_,wide,h)
    for i in range(6):  # the small ones between them draw back under the stalk
        less=1-float(ease(t*1.7)); g=rad(76)+math.pi/6+i*math.pi/3+d.normal()*.12; L=8.6*d.uniform(.8,1.15)*less; bend=d.uniform(.2,1.4); w=d.uniform(3.2,4.2)
        if less<.12: continue
        a=g+(S-.3)*d.normal()*.4; x_=.6*math.cos(g)+np.cumsum(np.cos(a))*L/nt; y_=.6*math.sin(g)+np.cumsum(np.sin(a))*L/nt; wide=long(w)*less**.7; h=.0004+np.abs(u)[None,:]*wide[:,None]*K*.22+bend*.0100*S[:,None]**2.2*less+.0003; leaf(x_,y_,wide,h)
    k_=edge(0.0); long_=.0135-.0093*all_; parts.append(obj("berrystem",tube([(0,0,k_-.001),(.0002-.0008*(1-all_),.0003,k_+long_*.45),(.0006-.0052*(1-all_),.0006+.0030*(1-all_),k_+long_)],lambda q:.00165+.0006*(1-q)**2+.0002*q,16),plain("berrystem","#86ab54",.5)))
    for o in parts: o.matrix_world=M@o.matrix_world
    bpy.context.view_layer.update(); return parts
def note(seed=3):  # a leaf torn off a small pad: rough above and at the left, a fold across it, two corners up. Nothing is written on it here: berry.js does that
    w_,h_=U(280),D(188); a,b=np.meshgrid(np.linspace(-.5,.5,220),np.linspace(-.5,.5,170)); f=lambda q,k,n:field(q,q*0,k,n); X,Y=a*w_,b*h_; tl=.0040*f(Y,13,seed)+.0016*f(Y,60,seed+1)+.0007*f(Y,190,seed+2); tu=.0045*f(X,11,seed+3)+.0018*f(X,62,seed+4)+.0008*f(X,200,seed+5); dn=.0012*f(X,9,seed+6); rt=.0010*f(Y,9,seed+7)
    x=X-smoothstep(.30,.5,-a)*tl+smoothstep(.3,.5,a)*rt; y=Y+smoothstep(.30,.5,b)*tu+smoothstep(.3,.5,-b)*dn; z=.0014+.010*smoothstep(.62,1.05,a+b*.9)**2+.013*smoothstep(.66,1.05,a-b*.9)**2+.0045*smoothstep(.70,1.0,-a+b*.8)**2+.0022*np.abs(np.clip(1-np.abs(b-.05+.02*a)/.09,0,1))**1.4+.0010*field(X,Y,9,seed+9)+.0009
    n=N("berrynote"); e=n.add("Attribute",attribute_name="torn").outputs["Fac"]; pos=n.add("NewGeometry").outputs["Position"]; fib=n.noise(1,3,.6,n.map((60,420,1),(0,0,.4),pos),.5); cl=n.noise(24,6,.7,pos); c=n.mix(n.ramp(cl,(.34,.0),(.66,1)),lin("#f0dfba"),lin("#fbeed0")); c=shade(n,c,n.ramp(fib,(.60,0),(.76,.35)),lin("#dcc297")); c=n.mix(n.math("MULTIPLY",e,.85),c,lin("#fffaf0")); m=n.done(c,.72,0,n.bump(cl,.2,.0010,n.bump(fib,.25,.0007)),**{"Specular IOR Level":.2})
    o=grid("berrynote",x,y,z,m,.0007); at=o.data.attributes.new("torn","FLOAT","POINT"); far=np.maximum(smoothstep(.470,.492,-a+.006*field(X,Y,80,1)),smoothstep(.462,.488,b+.008*field(X,Y,80,2))); at.data.foreach_set("value",far.reshape(-1).astype(np.float32)); o.matrix_world=Matrix.Translation(T(*NOTE))@Matrix.Rotation(rad(2.2),4,"Z"); bpy.context.view_layer.update(); return [o]
def shoot(shot,out,only=("berry","note","way"),quick=""):  # shot(name, box) takes a picture. quick=0,.5,1: only these stages, on the wood
    R=sc.render; gone=lambda l:[setattr(o,"hide_render",True) for o in l]
    if quick:
        for t in quick.split(","):
            flesh,M,e=berry(); l=flesh+hat(float(t),M,e); shot(out+"/quick-"+t,(230,1050,520,1340)); gone(l)
        return
    def alone(l,name,box):
        R.film_transparent=True; R.image_settings.color_mode="RGBA"; back=[o for o in col.objects if o.type=="MESH" and o not in l]; was=[o.visible_camera for o in back]
        for o in back: o.visible_camera=False
        shot(out+name,box); R.film_transparent=False; R.image_settings.color_mode="RGB"
        for o,q in zip(back,was): o.visible_camera=q
    if "berry" in only or "way" in only:
        flesh,M,e=berry(); l=hat(0.,M,e)
        if "berry" in only: shot(out+"/berry-on",BOX); alone(flesh+l,"/berry-alone",BOX)
        gone(l)
        for i in range(1,STAGES) if "way" in only else ():   # the stages stand closer where the leaves move fast, so that from one to the next it is always the same small step
            x=i/(STAGES-1); l=hat(.5-math.sin(math.asin(1-2*x)/3),M,e); alone(flesh+l,"/way-%02d"%i,HATBOX); gone(l)
        gone(flesh)
        if "berry" in only: shot(out+"/berry-off",BOX)
    if "note" in only: l=note(); shot(out+"/note-on",NOTEBOX); alone(l,"/note-alone",NOTEBOX); gone(l); shot(out+"/note-off",NOTEBOX)
