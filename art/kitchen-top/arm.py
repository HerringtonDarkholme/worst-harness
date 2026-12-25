# The arms of the octopus: one strip of skin, given by a line through space. Every point of the skin knows its place on the straight arm at rest (`rest`), and everything painted on it (freckles, folds, suckers)
# uses only that. So an arm can bend as it likes and nothing on it stretches or swims. The same numbers can bend it in the browser.
from kit import *
def spline(P,n):  # through all points, evenly spaced along its length
    P=[V(p) for p in P]; q=np.array([tuple(p) for p in curve(P,24)]); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]; keep=np.r_[True,np.diff(d)>1e-7]; q,d=q[keep],d[keep]; t=np.linspace(0,d[-1],n); q=np.stack([np.interp(t,d,q[:,i]) for i in range(3)],1)
    k=np.exp(-.5*(np.arange(-9,10)/4.)**2); k/=k.sum()
    for i in range(3): e=np.pad(q[:,i],9,mode="reflect",reflect_type="odd"); q[:,i]=np.convolve(e,k,"valid")
    return q,d[-1]
def taper(P): P=np.array(P); q=np.linspace(0,1,200); k=np.exp(-.5*(np.arange(-30,31)/12.)**2); k/=k.sum(); v=np.convolve(np.pad(np.interp(q,P[:,0],P[:,1]),30,mode="reflect",reflect_type="odd"),k,"valid"); return lambda t:float(np.interp(t,q,v))
def coil(c,axis,r,arm,a0,a1,adv,up=V((0,0,1)),n=40):  # points of a grip round a bar: c middle, axis its direction, r its thickness, arm(t) the arm's; a0..a1 degrees, 0 = on top
    axis=V(axis).normalized(); up=(up-axis*up.dot(axis)).normalized(); side=axis.cross(up); out=[]
    for i in range(n): t=i/(n-1); a=rad(a0+(a1-a0)*t); R=r+arm(t); out.append((V(c)+axis*adv*(t-.5)+(up*math.cos(a)+side*math.sin(a))*R, -(up*math.cos(a)+side*math.sin(a))))
    return out
def skin(name="skin",dark=1.0):
    n=N(name); at_=n.add("Attribute",attribute_name="rest"); n.co=at_.outputs["Vector"]; o=n.add("Attribute",attribute_name="oral").outputs["Fac"]; cup=n.add("Attribute",attribute_name="cup").outputs["Fac"]; bowl=n.add("Attribute",attribute_name="bowl").outputs["Fac"]; tip=n.add("Attribute",attribute_name="tip").outputs["Fac"]
    deep,plum,rose,amber,cream=lin("#4a1238"),lin("#8c2148"),lin("#aa3145"),lin("#df6852"),lin("#f8c39c")
    big=n.noise(9,4,.6); mott=n.noise(34,4,.6); edge=n.math("ADD",o,n.math("MULTIPLY",n.math("SUBTRACT",mott,.5),.30)); c=n.mix(n.ramp(big,(.32,0),(.66,1)),deep,plum); c=n.mix(n.math("MULTIPLY",n.ramp(mott,(.42,0),(.66,1)),.40),c,rose); c=n.mix(n.math("MULTIPLY",tip,.45),c,rose); c=n.mix(n.ramp(edge,(.52,0),(.76,1)),c,rose); c=n.mix(n.ramp(edge,(.70,0),(.96,1)),c,amber)
    # small worm-like folds of the skin
    w=n.add("TexNoise"); w.inputs["Scale"].default_value=60; w.inputs["Detail"].default_value=2; n.link(n.co,w.inputs["Vector"]); s3=n.add("VectorMath",operation="SCALE"); s3.inputs[3].default_value=.020; n.link(w.outputs["Color"],s3.inputs[0]); ad=n.add("VectorMath",operation="ADD"); n.link(n.co,ad.inputs[0]); n.link(s3.outputs[0],ad.inputs[1])
    v=n.add("TexVoronoi",feature="DISTANCE_TO_EDGE"); v.inputs["Scale"].default_value=150; n.link(ad.outputs[0],v.inputs["Vector"]); fold=n.ramp(v.outputs["Distance"],(.0,0),(.30,1)); calm=n.math("SUBTRACT",1,n.math("MULTIPLY",cup,.85)); c=n.mix(n.math("MULTIPLY",n.math("MULTIPLY",n.math("SUBTRACT",1,fold),.17),calm),c,tuple(x*.45 for x in deep))
    def dots(scale,size,share,shift):  # freckles: some cells of a net have one, each of its own size
        vv=n.add("TexVoronoi",feature="F1"); vv.inputs["Scale"].default_value=scale; m=n.map((1,1,1),(0,0,0),None,(shift,shift*.7,shift*1.3)); n.link(m,vv.inputs["Vector"]); q=n.sep(vv.outputs["Color"]); on=n.ramp(q[0],(share-.01,0),(share,1)); s_=n.math("ADD",.5,q[1]); d=n.math("DIVIDE",vv.outputs["Distance"],s_); return n.math("MULTIPLY",on,n.ramp(d,(size*.65,1),(size,0)))
    side=n.ramp(edge,(.50,.35),(.72,1)); f=n.math("MAXIMUM",dots(58,.21,.60,3.1),n.math("MULTIPLY",dots(120,.30,.48,9.7),side)); f=n.math("MULTIPLY",f,n.ramp(edge,(.80,1),(.92,0))); c=n.mix(n.math("MULTIPLY",f,.88),c,lin("#f5862e"))
    c=n.mix(cup,c,cream); c=n.mix(n.math("MULTIPLY",bowl,.62),c,lin("#c9584a")); k=n.cavity(.012); c=n.mix(k,tuple(x*.40 for x in rose),c)
    c=shade(n,c,1,(dark,dark*.90,dark*.88)) if dark<1 else c
    nb=n.bump(n.math("MULTIPLY",fold,calm),.20,.0010,n.bump(mott,.12,.004,n.bump(f,.22,.0015))); r=n.mix(cup,.48,.34)
    m=n.done(c,r,0,nb,**{"Coat Weight":.16,"Coat Roughness":.30,"Subsurface Weight":.22,"Subsurface Radius":(.030,.011,.007),"Sheen Weight":.10,"Sheen Roughness":.4}); n.p.inputs["Sheen Tint"].default_value=(*lin("#ffb9a0"),1); n.p.subsurface_method="RANDOM_WALK"; return m
SKIN=skin(); SKIN2=skin("skinnear",.80)   # the arm at the jar is close under the lamp
def arm(name,P,radius,oral,suck=(.0,1.),step=.0026,around=168,gap=2.5,size=.42,bare=(2,2)):
    """P: points of the middle line, from the edge of the picture to the tip. radius(t). oral: [(t, direction)] where the suckers look. suck: from where to where there are any."""
    n0=len(P); q,L=spline(P,max(80,int(sum((V(a)-V(b)).length for a,b in zip(P,P[1:]))/step))); n=len(q); t=np.linspace(0,1,n); s=t*L; tan=np.gradient(q,axis=0); tan/=np.linalg.norm(tan,axis=1,keepdims=True)
    ot=np.array([a for a,_ in oral]); ov=np.array([tuple(b) for _,b in oral],float); O=np.stack([np.interp(t,ot,ov[:,i]) for i in range(3)],1); k=np.exp(-.5*(np.arange(-24,25)/11.)**2); k/=k.sum(); O=np.stack([np.convolve(np.pad(O[:,i],24,mode="edge"),k,"valid") for i in range(3)],1); O-=tan*(O*tan).sum(1,keepdims=True); O/=np.linalg.norm(O,axis=1,keepdims=True); B=np.cross(tan,O)
    r=np.array([radius(x) for x in t]); end=np.clip((L-s)/r[-1],0,1); r=r*np.sqrt(np.clip(1-(1-np.clip((L-s)/(r[-1]*1.6),0,1))**2,0,1)); r=np.maximum(r,1e-4)
    # the skin is finer where the suckers are
    u=np.linspace(-1,1,around,endpoint=False); th=np.pi*(.55*u+.45*u**3); TH,SS=np.meshgrid(th,s); R=np.repeat(r[:,None],around,1); live=np.abs(np.gradient(tan,axis=0)).sum(1)
    flat=1-.10*np.exp(-(TH/.75)**2); soft=1+.030*np.sin(SS*31+1.7)*np.cos(TH-2.2)+.022*np.sin(SS*53+.4)*np.cos(TH*2+1); h=R*flat*soft; cup=np.zeros_like(h); bowl=np.zeros_like(h)
    x=s[0]+.02; j=0
    while x<L:
        ra=float(np.interp(x,s,[radius(z) for z in t])); a=size*ra; tt=x/L
        if suck[0]<=tt<=suck[1] and not bare[0]<tt<bare[1] and a>.0032 and L-x>a*.9:
            i0,i1=np.searchsorted(s,[x-a*1.7,x+a*1.7]); d=np.hypot(SS[i0:i1]-x,TH[i0:i1]*ra*.98)/a; wall=1-smoothstep(.84,1.16,d); rim=np.exp(-((d-.74)/.20)**2); hole=1-smoothstep(.22,.62,d); foot=np.exp(-((d-1.18)/.30)**2)
            lift=a*(.13*wall+.17*rim-.20*hole+.05*np.exp(-(d/.16)**2)-.05*foot); h[i0:i1]+=lift; cup[i0:i1]=np.maximum(cup[i0:i1],1-smoothstep(.96,1.12,d)); bowl[i0:i1]=np.maximum(bowl[i0:i1],1-smoothstep(.36,.60,d))
        x+=gap*a*.98; j+=1
    X=q[:,None,:]+h[...,None]*(np.cos(TH)[...,None]*O[:,None,:]+np.sin(TH)[...,None]*B[:,None,:]); me=bpy.data.meshes.new(name); a_=around
    F=[(i*a_+j,i*a_+(j+1)%a_,(i+1)*a_+(j+1)%a_,(i+1)*a_+j) for i in range(n-1) for j in range(a_)]; me.from_pydata(X.reshape(-1,3).tolist(),[],F+[tuple(range((n-1)*a_,n*a_))]); rest=np.stack([R*np.cos(TH),R*np.sin(TH),SS],-1).reshape(-1,3)
    me.attributes.new("rest","FLOAT_VECTOR","POINT").data.foreach_set("vector",rest.astype("f4").ravel())
    for nme,v in (("oral",.5+.5*np.cos(TH)),("cup",cup),("bowl",bowl),("tip",np.repeat(smoothstep(.55,1,t)[:,None],a_,1))): me.attributes.new(nme,"FLOAT","POINT").data.foreach_set("value",v.astype("f4").ravel())
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(name,me); col.objects.link(o); me.materials.append(SKIN2 if name=="armjar" else SKIN); [setattr(p,"use_smooth",True) for p in me.polygons]; print("INFO",name,len(me.vertices),"points, long %.2f"%L); return o

def grip(name,lead,look,c,axis,rod,a0,a1,adv,r0,r1,up=V((0,0,1)),show=.75,relax=.030,**kw):
    """An arm that comes along `lead` [(point, thickness)] and lies once round a rod (middle c, direction axis, thickness rod) from angle a0 to a1; the end lets go a little. look: where the suckers of the lead look. show: how far they are turned out of the grip, so that they are seen."""
    axis=V(axis).normalized(); up=(up-axis*up.dot(axis)).normalized(); side=axis.cross(up); P=[V(p) for p,_ in lead]; Q=[q for _,q in lead]; O=[V(look[min(int(i*len(look)/len(lead)),len(look)-1)]).normalized() for i in range(len(lead))]; n=26
    for i in range(n): t=i/(n-1); a=rad(a0+(a1-a0)*t); r=r0+(r1-r0)*t**.9; e=up*math.cos(a)+side*math.sin(a); P.append(V(c)+axis*adv*(t-.5)+e*(rod+r*.94+relax*max(0,t-.72)**1.5*4)); Q.append(r); O.append((-e+axis*(show if adv>0 else -show)).normalized())
    s=np.r_[0,np.cumsum([(b-a).length for a,b in zip(P,P[1:])])]; s/=s[-1]; f=taper(list(zip(s,Q))); return arm(name,P,f,list(zip(s,O)),**kw)
