# Shared by all parts of the worktop. x to the right, y away from the cook, z up; the wood is z = 0. Tools and materials come from art/kitchen/kit.py.
import sys,os
import importlib.util as _u
_s=_u.spec_from_file_location("kitchen_kit",os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","kitchen","kit.py")); _m=_u.module_from_spec(_s); _s.loader.exec_module(_m); sys.path[:]=[q for q in sys.path if os.path.basename(os.path.normpath(q))!="kitchen"]
globals().update({k:v for k,v in vars(_m).items() if not k.startswith("__") and k not in("at","WIDE","TALL","HOR")})
import numpy as np, places as PL
PPU,CX,CY=PL.PPU,PL.PW/2,PL.PH/2; FORE=math.cos(rad(PL.LEAN)); PPV=PPU*FORE; EYE=V((0,-PL.EYE_Z*math.tan(rad(PL.LEAN)),PL.EYE_Z))   # FORE: the table is seen at a slant, so its depth is drawn shorter
def T(px,py,z=0): return V(((px-CX)/PPU,(CY-py)/PPV,z))     # stands on the table at this point
def S(px,py,z): t=T(px,py); k=1-z/EYE.z; return V((EYE.x+(t.x-EYE.x)*k,EYE.y+(t.y-EYE.y)*k,z))   # is seen at this point although it is z high
def seen(p): p=V(p); k=1/(1-p.z/EYE.z); return (CX+(EYE.x+(p.x-EYE.x)*k)*PPU,CY-(EYE.y+(p.y-EYE.y)*k)*PPV)   # the other way round
def U(p): return p/PPU      # widths and heights
def D(p): return p/PPV      # depths: from the front of the table to its back
LABELS={}
_g=[None,Matrix.Identity(4),1.0]   # the group that is being built: its name, how it is made smaller and moved, by how much
def group(name=None):  # everything that comes now belongs to this group; without a name to the table itself
    for o in col.objects:
        if "group" not in o: o["group"]=_g[0] or ""
    if name: (vx,vy),k,(fx,fy)=PL.GROUP[name]; _g[:]=[name,Matrix.Translation(T(fx,fy))@Matrix.Scale(k,4)@Matrix.Translation(-T(vx,vy)),k]
    else: _g[:]=[None,Matrix.Identity(4),1.0]
def big(p): return p/_g[2]   # so many points in the picture, for something that is made smaller with its group
def grown():  # after everything is built: the groups become small and go to their places
    group(); e={}
    for o in list(col.objects):
        n=o.get("group","")
        if not n: continue
        if n not in e: e[n]=q=bpy.data.objects.new("group_"+n,None); col.objects.link(q); q["group"]=""; (vx,vy),k,(fx,fy)=PL.GROUP[n]; q.matrix_world=Matrix.Translation(T(fx,fy))@Matrix.Scale(k,4)@Matrix.Translation(-T(vx,vy))
        if o.type=="LIGHT": o.data.energy*=PL.GROUP[n][1]**2; o.data.shadow_soft_size*=PL.GROUP[n][1]
        b=o.matrix_basis.copy(); o.parent=e[n]; o.matrix_parent_inverse=Matrix.Identity(4); o.matrix_basis=b
def label(name,M,w,h):  # remembers where the middle, the right and the upper side of a written face are seen
    c,r,u=(seen(_g[1]@(M@V(q))) for q in((0,0,0),(w/2,0,0),(0,h/2,0))); LABELS[name]=[round(q,1) for q in(*c,r[0]-c[0],r[1]-c[1],u[0]-c[0],u[1]-c[1])]
def spot(name,p,r): p=_g[1]@V(p); r=r*_g[2]; c=seen(p); k=1/(1-p.z/EYE.z); LABELS[name]=[round(q,1) for q in(*c,r*k*PPU,r*k*PPV)]   # a round thing lying flat: its middle and half its width and height
random.seed(11); RNG=np.random.default_rng(11)
def grid(name,X,Y,Z,m,thick=0,smooth=True):  # a sheet from arrays
    h,w=X.shape; me=bpy.data.meshes.new(name); me.from_pydata(np.stack([X,Y,Z],-1).reshape(-1,3).tolist(),[],[(j*w+i,j*w+i+1,(j+1)*w+i+1,(j+1)*w+i) for j in range(h-1) for i in range(w-1)]); o=obj(name,me,m,smooth=False)
    for p in me.polygons: p.use_smooth=smooth
    if thick: q=o.modifiers.new("t","SOLIDIFY"); q.thickness=thick; q.offset=-1; e=o.modifiers.new("e","EDGE_SPLIT"); e.split_angle=rad(50)
    return o
def smoothstep(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def field(X,Y,scale,seed=0): return np.vectorize(lambda x,y:noise.noise(V((x*scale,y*scale,seed*7.13))))(X,Y)
# ------------------------------------------------ materials
def img(n,file,co,ext="MIRROR",data=False):
    t=n.add("TexImage",extension=ext,interpolation="Cubic"); t.image=bpy.data.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),"tex",file+".jpg"),check_existing=True)
    n.link(co,t.inputs[0]); return t.outputs[0]
def shade(n,c,f,by): return n.mix(f,c,by,"MULTIPLY")
def grade(n,c,hue=.5,sat=1,val=1): h=n.add("HueSaturation"); h.inputs["Hue"].default_value=hue; h.inputs["Saturation"].default_value=sat; h.inputs["Value"].default_value=val; n.link(c,h.inputs["Color"]); return h.outputs[0]
def grey(n,c): b=n.add("RGBToBW"); n.link(c,b.inputs[0]); return b.outputs[0]
def worktop():  # old oiled oak. The figure is a picture of one board; every board takes another part of it, turned or not. Pores, wear, rings of glasses and cuts are added here, so it stays sharp
    n=N("worktop"); pos=n.add("NewGeometry").outputs["Position"]; q=n.sep(pos); isl=n.rnd(); a=n.math("FRACT",n.math("MULTIPLY",isl,17.31)); b=n.math("FRACT",n.math("MULTIPLY",isl,41.7)); cx=n.add("CombineXYZ"); s=n.math("SUBTRACT",n.math("MULTIPLY",n.math("GREATER_THAN",a,.5),2),1)
    n.link(n.math("ADD",n.math("MULTIPLY",n.math("MULTIPLY",q[0],s),1/2.3),n.math("MULTIPLY",a,3)),cx.inputs[0]); n.link(n.math("ADD",n.math("MULTIPLY",q[1],1/.62),n.math("MULTIPLY",b,5)),cx.inputs[1]); c=img(n,"wood",cx.outputs[0]); g=grey(n,c)
    off=n.add("VectorMath",operation="ADD"); c3=n.add("CombineXYZ"); n.link(n.math("MULTIPLY",isl,37),c3.inputs[0]); n.link(n.math("MULTIPLY",a,11),c3.inputs[1]); n.link(pos,off.inputs[0]); n.link(c3.outputs[0],off.inputs[1]); o=off.outputs[0]; mp=lambda l,w_:n.map((l,w_,1),src=o)
    pores=n.ramp(n.noise(1,3,.55,mp(11,480)),(.27,1),(.35,0)); hair=n.noise(1,4,.7,mp(3.2,430)); blot=n.noise(1.9,5,.6,o); wide_=n.noise(1,3,.5,mp(.8,7))
    c=grade(n,c,.507,.94,.78); c=shade(n,c,n.math("MULTIPLY",pores,.50),lin("#8a5a44")); c=shade(n,c,n.ramp(hair,(.34,.30),(.54,0)),lin("#c8a490")); c=n.mix(n.ramp(hair,(.56,0),(.74,.20)),c,lin("#d98a4c")); c=shade(n,c,n.ramp(blot,(.34,.45),(.60,0)),lin("#cdaa96")); c=n.mix(n.ramp(wide_,(.52,0),(.74,.22)),c,lin("#c4773e")); c=shade(n,c,n.math("MULTIPLY",b,.55),lin("#c89c86"))
    wear=n.ramp(n.noise(2.6,6,.62,pos),(.50,0),(.72,.20)); c=n.mix(wear,c,lin("#c99a6c"))
    for k,(px,py,r) in enumerate(PL.RINGS if hasattr(PL,"RINGS") else ()):  # where a wet pot stood
        d=n.add("VectorMath",operation="DISTANCE"); n.link(pos,d.inputs[0]); d.inputs[1].default_value=T(px,py); e=n.math("ABSOLUTE",n.math("SUBTRACT",d.outputs["Value"],r)); c=shade(n,c,n.math("MULTIPLY",n.ramp(e,(.0016,.55),(.0065,0)),n.ramp(n.noise(9,4,.6,pos),(.38,.1),(.60,1))),lin("#6a4a3a"))
    s1=n.noise(1,1,.3,n.map((2.4,150,1),(0,0,.62),pos)); s2=n.noise(1,1,.3,n.map((2.9,170,1),(0,0,-.35),pos)); w2=n.noise(2.7,3,.5,pos); cut=n.math("MULTIPLY",n.math("MAXIMUM",n.ramp(s1,(.735,0),(.752,1)),n.ramp(s2,(.745,0),(.762,1))),n.ramp(w2,(.50,0),(.62,1))); c=n.mix(n.math("MULTIPLY",cut,.34),c,lin("#c08a5c"))
    k=n.cavity(.014); c=n.mix(k,(.030,.012,.006),c); up=n.sep(n.add("NewGeometry").outputs["True Normal"])[2]; c=n.mix(n.ramp(up,(.80,1),(.97,0)),c,(.012,.005,.002)); nb=n.bump(cut,.4,-.0008,n.bump(pores,.6,-.0010,n.bump(hair,.22,.0008,n.bump(g,.35,.0014))))
    return n.done(c,n.ramp(blot,(.32,.36),(.70,.56)),0,nb,**{"Specular IOR Level":.09})
def clear(name="clear"):  # thin glass: one sees through it, and its curves catch the lamp
    n=N(name); t=n.t; tr=n.add("BsdfTransparent"); tr.inputs[0].default_value=(.93,.965,.95,1); gl=n.add("BsdfGlossy"); gl.inputs["Roughness"].default_value=.03; lw=n.add("LayerWeight"); lw.inputs[0].default_value=.30; f=n.ramp(lw.outputs["Facing"],(.0,.05),(.55,.10),(.85,.40),(1,.85)); m=n.add("MixShader"); n.link(f,m.inputs[0]); n.link(tr.outputs[0],m.inputs[1]); n.link(gl.outputs[0],m.inputs[2]); n.link(m.outputs[0],[q for q in t.nodes if q.type=="OUTPUT_MATERIAL"][0].inputs[0]); return n.m
def broth(name,file,size,turn_=0,shift=(0,0),val=1.0,sat=1.0,hue=.5,edge=None):  # food in a pot: a picture of the surface, lifted by its own light and dark, wet
    n=N(name); co=n.map((1/size,1/size,1),(0,0,rad(turn_)),n.co,(.5+shift[0],.5+shift[1],0)); c=img(n,file,co); g=grey(n,c); c=grade(n,c,hue,sat,val)
    if edge: q=n.sep(); d=n.math("SQRT",n.math("ADD",n.math("POWER",q[0],2),n.math("POWER",q[1],2))); c=shade(n,c,n.ramp(n.math("DIVIDE",d,edge),(.72,0),(1,.75)),lin("#8a4a20"))
    return n.done(c,.16,0,n.bump(g,.55,.0045),**{"Coat Weight":.75,"Coat Roughness":.04,"Specular IOR Level":.45})
def oak(name,axis="X",dark="#3c2010",mid="#654224",light="#94683a",rough=.56,scars=1,scale=1,knots=()):  # old, oiled oak: rings drawn out along the board, short dark pores, pale rays, knots, cuts and water rings
    n=N(name); isl=n.rnd(); c3=n.add("CombineXYZ"); [n.link(n.math("MULTIPLY",isl,q),c3.inputs[i]) for i,q in enumerate((17.3,9.1,5.7))]; off=n.add("VectorMath",operation="ADD"); n.link(n.co,off.inputs[0]); n.link(c3.outputs[0],off.inputs[1]); base=off.outputs[0]; dark_=None
    if knots:  # the grain runs round them
        pos=n.add("NewGeometry").outputs["Position"]; sh=0; dark_=0
        for kx,ky,kr in knots:
            p_=T(kx,ky); dv=n.add("VectorMath",operation="SUBTRACT"); n.link(pos,dv.inputs[0]); dv.inputs[1].default_value=p_; e_=n.sep(dv.outputs[0]); q_=n.math("DIVIDE",n.math("SQRT",n.math("ADD",n.math("POWER",n.math("MULTIPLY",e_[0],.42),2),n.math("POWER",e_[1],2))),kr); fall=n.ramp(n.math("DIVIDE",q_,6),(0,1),(.18,.72),(.45,.22),(1,0)); sh=n.math("ADD",sh,n.math("MULTIPLY",n.math("MULTIPLY",e_[1],fall),-.80)); wob=n.math("ADD",q_,n.math("MULTIPLY",n.math("SUBTRACT",n.noise(26,3,.6,pos),.5),.9)); dark_=n.math("MAXIMUM",dark_,n.ramp(wob,(.0,.62),(.34,.50),(.72,.33),(1.3,.18),(2.4,0)))
        cb=n.add("CombineXYZ"); n.link(sh,cb.inputs[1]); ad=n.add("VectorMath",operation="ADD"); n.link(base,ad.inputs[0]); n.link(cb.outputs[0],ad.inputs[1]); base=ad.outputs[0]
    st=(lambda l,a:(l,a,a)) if axis=="X" else (lambda l,a:(a,l,a)); mp=lambda l,a:n.map(tuple(q*scale for q in st(l,a)),src=base)
    bend=n.noise(1.2*scale,3,.5,base); w=n.add("TexNoise"); 
    rings=n.noise(1.0,3,.45,mp(.9,9),2.2); r2=n.noise(1.0,8,.62,mp(2.0,74),.8); pores=n.noise(1.0,3,.55,mp(15,560)); fine=n.noise(1.0,5,.75,mp(4.5,300)); hair=n.noise(1.0,3,.6,mp(3,620)); blot=n.noise(2.1*scale,5,.6,base); rays=n.noise(1.0,2,.5,mp(16,60),1.5)
    D,M,L=lin(dark),lin(mid),lin(light); wave=n.add("TexWave",wave_type="BANDS",bands_direction="Y" if axis=="X" else "X"); n.link(mp(.55,1.),wave.inputs["Vector"]); wave.inputs["Scale"].default_value=5.5; wave.inputs["Distortion"].default_value=9; wave.inputs["Detail"].default_value=3; wave.inputs["Detail Scale"].default_value=.7
    c=n.mix(n.ramp(rings,(.30,0),(.68,1)),M,L); c=n.mix(n.math("MULTIPLY",n.ramp(wave.outputs["Fac"],(.0,1),(.45,0)),.42),c,D); c=n.mix(n.ramp(r2,(.34,.62),(.60,0)),c,tuple(x*.62 for x in M)); c=n.mix(n.ramp(fine,(.38,.55),(.60,0)),c,D); c=n.mix(n.ramp(hair,(.52,0),(.70,.34)),c,tuple(min(1,x*1.35) for x in L)); po=n.ramp(pores,(.29,1),(.40,0)); c=n.mix(n.math("MULTIPLY",po,.72),c,tuple(x*.35 for x in D))
    c=n.mix(n.ramp(rays,(.70,0),(.80,.20)),c,tuple(min(1,x*1.5) for x in L)); c=n.mix(n.math("MULTIPLY",isl,.42),c,tuple(x*.55 for x in M)); c=n.mix(n.ramp(blot,(.36,.42),(.62,0)),c,tuple(x*.6 for x in M))
    if dark_ is not None: c=n.mix(n.math("MULTIPLY",dark_,.85),c,tuple(x*.45 for x in D))
    k=n.cavity(.012); c=n.mix(k,tuple(x*.18 for x in D),c); e=n.edges(.003); c=n.mix(n.math("MULTIPLY",e,.45),c,tuple(min(1,x*1.35) for x in L)); nb=n.bump(r2,.10,.0010,n.bump(po,.55,-.0009,n.bump(fine,.22,.0007)))
    if scars:
        sc_=n.noise(1.0,1,.3,n.map((2.6,170,1),(0,0,.62))); s2=n.noise(1.0,1,.3,n.map((3.1,190,1),(0,0,-.35))); g=n.noise(3.1,3,.5); cut=n.math("MULTIPLY",n.math("MAXIMUM",n.ramp(sc_,(.735,0),(.752,1)),n.ramp(s2,(.745,0),(.762,1))),n.ramp(g,(.50,0),(.62,1))); c=n.mix(n.math("MULTIPLY",cut,.5),c,tuple(x*.55 for x in D)); nb=n.bump(cut,.5,-.0010,nb)
    return n.done(c,n.ramp(blot,(.32,rough-.10),(.70,rough+.12)),0,nb,**{"Coat Weight":.08,"Coat Roughness":.38})
def parchment(name="parchment",tone="#fffbee",crinkle=1,size=1.05,val=1.09,sat=.47):  # unbleached baking paper: a picture of its fibres, more fibres and flecks from here, creases, a little shine
    n=N(name); pos=n.add("NewGeometry").outputs["Position"]; co=n.map((1/size,1.5/size,1),(0,0,0),pos,(.31,.17,0)); c=img(n,"paper",co); g=grey(n,c); c=grade(n,c,.497,sat,val); c=shade(n,c,1,lin(tone))
    f1=n.noise(1,3,.6,n.map((34,360,1),(0,0,.5),pos),.5); f2=n.noise(1,3,.6,n.map((360,34,1),(0,0,.35),pos),.5); cl=n.noise(26,6,.7,pos); fl=n.ramp(n.noise(300,2,.5,pos),(.715,0),(.745,.45)); c=shade(n,c,n.ramp(f1,(.60,0),(.74,.34)),lin("#dcc49c")); c=n.mix(n.ramp(f2,(.60,0),(.74,.30)),c,lin("#fffaf0")); c=shade(n,c,n.ramp(cl,(.36,.30),(.60,0)),lin("#ecd9b8")); c=shade(n,c,fl,lin("#a07848"))
    w=n.add("VectorMath",operation="ADD"); nn=n.add("TexNoise"); nn.inputs["Scale"].default_value=4; n.link(pos,nn.inputs["Vector"]); s3=n.add("VectorMath",operation="SCALE"); s3.inputs[3].default_value=.35; n.link(nn.outputs["Color"],s3.inputs[0]); n.link(pos,w.inputs[0]); n.link(s3.outputs[0],w.inputs[1]); v=n.add("TexVoronoi",feature="DISTANCE_TO_EDGE"); n.link(w.outputs[0],v.inputs["Vector"]); v.inputs["Scale"].default_value=3.1; cr=n.ramp(v.outputs["Distance"],(0,1),(.045,0))
    nb=n.bump(g,.35,.0016,n.bump(cl,.20,.0012,n.bump(f1,.24,.0008,n.bump(f2,.20,.0008,n.bump(cr,.55*crinkle,.0020)))))
    return n.done(c,.60,0,nb,**{"Specular IOR Level":.22})
def cloth(name,base="#f3e7d0",stripes=None,pitch=.0044):  # linen. Threads thick enough to be seen: over and under, each of its own thickness and shade
    n=N(name); s=n.sep(); k=math.pi/pitch; wob=n.noise(1,2,.5,n.map((40,40,1))); a=n.math("SINE",n.math("ADD",n.math("MULTIPLY",s[0],k),n.math("MULTIPLY",wob,2.2))); b=n.math("SINE",n.math("ADD",n.math("MULTIPLY",s[1],k),n.math("MULTIPLY",wob,2.2))); h=n.math("MULTIPLY",a,b); sl=n.noise(1,3,.6,n.map((7,1.2/pitch,1))); sl2=n.noise(1,3,.6,n.map((1.2/pitch,7,1))); c0=lin(base)
    hole=n.ramp(n.math("ABSOLUTE",h),(.0,1),(.30,0)); c=n.mix(n.math("MULTIPLY",hole,.45),c0,tuple(x*.42 for x in c0)); c=n.mix(n.ramp(sl,(.56,0),(.74,.34)),c,tuple(x*.68 for x in c0)); c=n.mix(n.ramp(sl2,(.56,0),(.74,.34)),c,tuple(x*.74 for x in c0)); c=n.mix(n.ramp(n.noise(6,4,.6),(.35,.20),(.65,0)),c,tuple(x*.75 for x in c0))
    if stripes: c=n.mix(n.math("MULTIPLY",stripes(n,s),n.ramp(h,(-.6,.70),(.6,1))),c,lin("#a92318"))
    c=n.mix(n.cavity(.02),tuple(x*.35 for x in c0),c); return n.done(c,.92,0,n.bump(h,.55,.0012,n.bump(sl,.3,.0014,n.bump(sl2,.25,.0014))),**{"Sheen Weight":.35,"Sheen Roughness":.5})
