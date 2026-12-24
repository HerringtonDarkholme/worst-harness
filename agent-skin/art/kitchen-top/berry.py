# A ripe strawberry, lying on the bare wood below the board so that one looks onto its hat, and the note that lies beside it. The hat is one green leaf plaited of six loops: a bow to the riddle of the three r's and to who was asked it.
# shoot.py parts=... what=berry w=8032 makes three pictures of the place of each: with it, without it, and it alone, on nothing (berry-sheet.py makes one sheet of them).
from kit import *
AT=(392,1222); BOX=(252,1072,532,1352); NOTE=(142,1222); NOTEBOX=(-34,1104,326,1344); L_,R_=.084,.0310; TURN,RISE,BIG=rad(-125),rad(45),2.36   # where they lie; what is seen of the place; how long and how thick; where its hat points, and how far up; how much larger than it is built
def _profile():  # from the tip to the leaves: height along the berry, thickness
    q=[(p.x*R_,p.y*L_) for p in curve([(0,0),(.17,.012),(.36,.080),(.60,.235),(.82,.43),(.97,.635),(.99,.80),(.86,.925),(.60,.985),(.30,.995),(0,.990)],24)]; r=np.maximum(np.array([a for a,_ in q]),0); z=np.array([b for _,b in q]); s=np.concatenate([[0],np.cumsum(np.hypot(np.diff(r),np.diff(z)))]); return r,z,s
def berry(seed=4,seeds=190):
    d=np.random.default_rng(seed); r,z,s=_profile(); S_=s[-1]; ring=lambda q:(np.interp(q,s,r),np.interp(q,s,z)); nv,nu=230,300; V_=np.linspace(0,S_,nv)[:,None]; A_=np.linspace(0,2*math.pi,nu,endpoint=False)[None,:]
    uneven=lambda a,h:1+.030*np.cos(2*a+.6)*np.sin(np.pi*h)+.022*np.cos(3*a+2.1+h*1.4)*h+.014*np.cos(5*a+h*4)*np.sin(np.pi*h)   # none is quite round
    def surf(q,a): rr,zz=ring(q); k=uneven(a,zz/L_); return np.stack(np.broadcast_arrays(rr*k*np.cos(a),rr*k*np.sin(a),zz),-1)
    P=surf(V_,A_); du=np.roll(P,-1,1)-np.roll(P,1,1); dv=np.gradient(P,axis=0); n=np.cross(du,dv); n/=np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-12); n[0]=(0,0,-1); n[-1]=(0,0,1)
    f=np.linspace(0,S_,900); area_=np.cumsum(ring(f)[0]); area_/=area_[-1]; at=[]   # the seeds sit in spirals, each with the same room
    for i in range(seeds): q=float(np.interp((i+.6)/seeds*.86,area_,f))+d.normal()*.0006; a=(i*2.399963+d.normal()*.09)%(2*math.pi); at.append((q,a))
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
    # the hat: a band of leaf that runs round a loop, straight on and in to the middle, six times. Each lies over the beginning of one neighbour and the end of the other, and goes under the next with its own two ends
    parts=[body,grains]; top_=[i for i in range(len(z)) if i>int(np.argmax(r))]; edge=lambda q:np.interp(q,r[top_][::-1],z[top_][::-1]); C0=np.array([12.0085,11.997]); K=.0297/12
    way=[(13.26+5.24*math.cos(rad(a)),17.94+5.24*math.sin(rad(a))) for a in np.linspace(150,0,40)]+[(18.55,y) for y in np.linspace(17.5,12.95,10)]+[((1-t)**2*18.55+2*t*(1-t)*18.55+t*t*17.90,(1-t)**2*12.8+2*t*(1-t)*12.157+t*t*11.78) for t in np.linspace(0,1,9)]; way+=[(17.90+(11.85-17.90)*t,11.78+(8.27-11.78)*t) for t in np.linspace(0,1,16)[1:]]
    way=np.array(way); ln=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(way,axis=0).T))]); nt,nw=300,21; at_=np.linspace(0,ln[-1],nt); way=np.stack([np.interp(at_,ln,way[:,0]),np.interp(at_,ln,way[:,1])],-1)
    for _ in range(12): way[1:-1]=way[1:-1]*.5+(way[:-2]+way[2:])*.25
    dirs=np.gradient(way,axis=0); dirs/=np.linalg.norm(dirs,axis=1,keepdims=True); nor=np.stack([-dirs[:,1],dirs[:,0]],-1); turn_at=at_[int(np.argmin(np.hypot(way[:,0]-18.45,way[:,1]-12.2)))]; wide=np.interp(at_,[0,turn_at-1.6,turn_at+.9,ln[-1]],[1.74,1.84,1.50,1.50])*(1-.35*(1-smoothstep(0,1.2,at_)))*(1-.25*smoothstep(ln[-1]-1.0,ln[-1],at_))
    e_=at_[-1]; level=smoothstep(2.0,5.0,at_)*(1-smoothstep(e_-3.0,e_-1.35,at_)); u=np.linspace(-1,1,nw)
    m=N("berryhat"); v=m.add("Attribute",attribute_name="across").outputs["Fac"]; al=m.add("Attribute",attribute_name="along").outputs["Fac"]; av=m.math("ABSOLUTE",v)
    rib=m.math("SINE",m.math("MULTIPLY",m.math("SUBTRACT",al,m.math("MULTIPLY",av,1.05)),4.7)); side=m.math("MULTIPLY",m.ramp(rib,(.88,0),(.985,1)),m.ramp(av,(.05,1),(.80,.55),(.97,0))); mid=m.ramp(av,(.05,1),(.13,0)); vein=m.math("MAXIMUM",mid,m.math("MULTIPLY",side,.70)); fine=m.noise(330,4,.6); blot=m.noise(95,3,.55)
    c=m.mix(m.ramp(blot,(.32,0),(.70,1)),lin(HAT[0]),lin(HAT[1])); c=m.mix(m.ramp(av,(.62,0),(1,.55)),c,lin(HAT[2])); c=m.mix(m.math("MULTIPLY",vein,.70),c,lin(HAT[3])); c=m.mix(m.ramp(fine,(.50,0),(.76,.22)),c,lin(HAT[2]))
    green=m.done(c,.50,0,m.bump(fine,.22,.0004,m.bump(rib,.10,.0006)),**{"Subsurface Weight":.10,"Subsurface Radius":(.001,.003,.002),"Coat Weight":.07,"Coat Roughness":.30,"Specular IOR Level":.34})
    for i in range(6):
        ang=i*math.pi/3; ca,sa=math.cos(ang),math.sin(ang); dr=np.random.default_rng(seed*31+i); wob=1+.035*np.sin(at_*2.1+dr.uniform(0,6))+.02*np.sin(at_*5.3+dr.uniform(0,6)); P2=way[:,None,:]+nor[:,None,:]*(u[None,:,None]*(wide*wob*(1+.055*np.abs(np.sin(at_*4.7/2+.6))))[:,None,None]/2)-C0; x_,y_=P2[...,0]*ca-P2[...,1]*sa,P2[...,0]*sa+P2[...,1]*ca; x_,y_=x_*K,-y_*K; rho=np.hypot(x_,y_)
        dome=.00088*(1-np.abs(u)**3.2)-.00026*np.exp(-(u/.10)**2); lv=level[:,None]; ripple=-.00016*np.exp(-((1-np.sin((at_[:,None]-np.abs(u)[None,:]*1.05)*4.7))/.12))*np.clip(np.abs(u)[None,:]*8,0,1)*(1-np.abs(u)[None,:]**4); h=np.maximum(edge(0.)-.0062*(rho/.0297)**2.4,edge(np.minimum(rho,r.max()*.985)))+.0005+lv*.00200+dome[None,:]+ripple+.0004*np.sin(at_*.9+i)[:,None]*lv
        o=grid("berryhat",x_,y_,h,green,.00085); e=o.data.attributes.new("along","FLOAT","POINT"); e.data.foreach_set("value",np.repeat(at_,nw).astype(np.float32)); e=o.data.attributes.new("across","FLOAT","POINT"); e.data.foreach_set("value",np.tile(u,nt).astype(np.float32)); parts.append(o)
    k_=edge(0.0); parts.append(obj("berrystem",tube([(0,0,k_-.001),(.0002,.0001,k_+.0020),(.0006,.0004,k_+.0052)],lambda q:.00225+.0006*(1-q)**2,16),plain("berrystem","#7fae5a",.5)))
    axis=V((math.cos(TURN)*math.cos(RISE),math.sin(TURN)*math.cos(RISE),math.sin(RISE))); look=(EYE-T(*AT)).normalized(); up=V((0,1,0)); up=(up-look*up.dot(look)); up=(up-axis*up.dot(axis)).normalized(); M=Matrix((up.cross(axis),up,axis)).transposed().to_4x4()@Matrix.Scale(BIG,4); low=min((M@v.co).z for v in body.data.vertices); mid=M@V((0,0,L_*.72)); M=Matrix.Translation(T(*AT)-V((mid.x,mid.y,low+.0006)))@M   # the knot stands upright for the eye
    for o in parts: o.matrix_world=M@o.matrix_world
    bpy.context.view_layer.update(); return parts
HAT=("#0a9670","#17b58b","#046247","#9be6c6")
def note(seed=3):  # a leaf torn off a small pad: rough above and at the left, a fold across it, two corners up. Nothing is written on it here: berry.js does that
    w_,h_=U(280),D(188); a,b=np.meshgrid(np.linspace(-.5,.5,220),np.linspace(-.5,.5,170)); f=lambda q,k,n:field(q,q*0,k,n); X,Y=a*w_,b*h_; tl=.0040*f(Y,13,seed)+.0016*f(Y,60,seed+1)+.0007*f(Y,190,seed+2); tu=.0045*f(X,11,seed+3)+.0018*f(X,62,seed+4)+.0008*f(X,200,seed+5); dn=.0012*f(X,9,seed+6); rt=.0010*f(Y,9,seed+7)
    x=X-smoothstep(.30,.5,-a)*tl+smoothstep(.3,.5,a)*rt; y=Y+smoothstep(.30,.5,b)*tu+smoothstep(.3,.5,-b)*dn; z=.0014+.010*smoothstep(.62,1.05,a+b*.9)**2+.013*smoothstep(.66,1.05,a-b*.9)**2+.0045*smoothstep(.70,1.0,-a+b*.8)**2+.0022*np.abs(np.clip(1-np.abs(b-.05+.02*a)/.09,0,1))**1.4+.0010*field(X,Y,9,seed+9)+.0009
    n=N("berrynote"); e=n.add("Attribute",attribute_name="torn").outputs["Fac"]; pos=n.add("NewGeometry").outputs["Position"]; fib=n.noise(1,3,.6,n.map((60,420,1),(0,0,.4),pos),.5); cl=n.noise(24,6,.7,pos); c=n.mix(n.ramp(cl,(.34,.0),(.66,1)),lin("#f0dfba"),lin("#fbeed0")); c=shade(n,c,n.ramp(fib,(.60,0),(.76,.35)),lin("#dcc297")); c=n.mix(n.math("MULTIPLY",e,.85),c,lin("#fffaf0")); m=n.done(c,.72,0,n.bump(cl,.2,.0010,n.bump(fib,.25,.0007)),**{"Specular IOR Level":.2})
    o=grid("berrynote",x,y,z,m,.0007); at=o.data.attributes.new("torn","FLOAT","POINT"); far=np.maximum(smoothstep(.470,.492,-a+.006*field(X,Y,80,1)),smoothstep(.462,.488,b+.008*field(X,Y,80,2))); at.data.foreach_set("value",far.reshape(-1).astype(np.float32)); o.matrix_world=Matrix.Translation(T(*NOTE))@Matrix.Rotation(rad(2.2),4,"Z"); bpy.context.view_layer.update(); return [o]
def shoot(shot,out,only=("berry","note"),quick=False):  # shot(name, box) takes a picture
    R=sc.render; made=[]
    for name,make,box in(("berry",berry,BOX),("note",note,NOTEBOX)):
        if name not in only: continue
        mine=make(); made+=mine; shot(out+"/%s-on"%name,box)
        if not quick:
            R.film_transparent=True; R.image_settings.color_mode="RGBA"; back=[o for o in col.objects if o.type=="MESH" and o not in mine]; was=[o.visible_camera for o in back]
            for o in back: o.visible_camera=False
            shot(out+"/%s-alone"%name,box); R.film_transparent=False; R.image_settings.color_mode="RGB"
            for o,q in zip(back,was): o.visible_camera=q
        for o in mine: o.hide_render=True
        if not quick: shot(out+"/%s-off"%name,box)
        if quick and name==only[-1]:
            for o in made: o.hide_render=False
            shot(out+"/both-on",(-60,1040,530,1370))
    return made
