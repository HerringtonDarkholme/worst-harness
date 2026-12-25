# What cruises outside the window: companion, companion_far, drone, beacon. Each is built by one function round its own origin, bow to +Y, metres.
#   Blender -b -t 4 --python fleet.py -- /abs/folder [export] [views=comp30,comp5,...] [64]
# "export" writes assets/abyss/fleet.glb. The previews always show the exported file read back, so the picture is what the browser gets.
import sys, os; sys.dont_write_bytecode=True; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
from mathutils.bvhtree import BVHTree
GLB=os.path.normpath(HERE+"../../../assets/abyss/fleet.glb"); pi=math.pi
def lerp(a,b,t): return a+(b-a)*t
def ease(t): t=min(1,max(0,t)); return t*t*(3-2*t)
# ---------------------------------------------------------------- textures (numpy, tileable) and materials that survive glTF
def noise(n,beta,seed,sx=1,sy=1):  # periodic 1/f noise, 0 mean, unit deviation; sx, sy stretch it
    g=np.random.default_rng(seed); f=np.fft.fft2(g.standard_normal((n,n))); fy=np.fft.fftfreq(n)[:,None]*n*sy; fx=np.fft.fftfreq(n)[None]*n*sx; k=np.hypot(fx,fy); k[0,0]=1e9; a=np.fft.ifft2(f/k**beta).real; return (a-a.mean())/a.std()
def image(name,rgb,data=False):
    h,w=rgb.shape[:2]; im=bpy.data.images.new(name,w,h,alpha=False); im.colorspace_settings.name="Non-Color" if data else "sRGB"; px=np.ones((h,w,4),np.float32); px[...,:3]=np.clip(rgb,0,1); im.pixels.foreach_set(px.ravel()); im.pack(); return im
def normal_map(name,H,px): # H in metres, px metres per pixel
    dx=(np.roll(H,-1,1)-np.roll(H,1,1))/(2*px); dy=(np.roll(H,-1,0)-np.roll(H,1,0))/(2*px); N=np.stack([-dx,-dy,np.ones_like(H)],-1); N/=np.linalg.norm(N,axis=-1,keepdims=True); return image(name,N*.5+.5,True)
def plates(n,size,rows,seed,groove,bolt): # staggered plating: returns seam distance (m), plate id, bolt mask
    g=np.random.default_rng(seed); y,x=np.mgrid[0:n,0:n]*size/n; d=np.full((n,n),9.); idm=np.zeros((n,n)); b=np.zeros((n,n)); edges=np.cumsum([0]+rows); edges=edges/edges[-1]*size
    for i in range(len(rows)):
        a,c=edges[i],edges[i+1]; m=(y>=a)&(y<c); d[m]=np.minimum(y-a,c-y)[m]; cuts=np.sort(((np.arange(3)+g.uniform(-.22,.22,3))*size/3+g.uniform(0,size/3))%size)
        for q in cuts: e=np.abs((x-q+size/2)%size-size/2); d[m]=np.minimum(d,e)[m]
        idm[m]=(i*7+np.searchsorted(cuts,x)%3)[m]
    bx=np.abs((x+bolt/2)%bolt-bolt/2)
    for a in edges[:-1]: e=np.abs((y-a+size/2)%size-size/2); r=np.hypot(bx,e-groove*3.2); b=np.maximum(b,np.clip(1.6-r/(groove*.55),0,1))
    return d,idm,b
def paintset(name,n,size,rows,seed,groove,bolt,depth,wear,tile=0):
    d,idm,b=plates(n,size,rows,seed,groove,bolt); g=np.random.default_rng(seed+9); tone=g.uniform(-1,1,64)[idm.astype(int)%64]; cl=noise(n,1.5,seed+1); fine=noise(n,.7,seed+2); streak=noise(n,1.25,seed+3,1,.10); seam=np.clip(1-d/groove,0,1); near=np.exp(-d/(groove*6)); px=size/n
    H=-seam**.6*depth+b*depth*.45+noise(n,2.4,seed+4)*depth*.75+fine*depth*.035
    if tile: yy,xx=np.mgrid[0:n,0:n]*px; q=np.minimum(np.abs((xx+tile/2)%tile-tile/2),np.abs((yy+(np.floor(xx/tile)%2)*tile*.5+tile/2)%tile-tile/2)); q=np.clip(1-q/.012,0,1); H-=q*depth*.35; seam=np.maximum(seam,q*.16)
    chip=np.clip((near*1.4+fine*.30+cl*.35-1.25)*3,0,1)*wear; v=.80+tone*.045+cl*.045+streak*.05+fine*.018-near*.10-seam*.42+b*.05
    C=np.stack([v*.97,v*1.0,v*1.03],-1); C=C*(1-chip[...,None])+np.array([.93,.90,.86])*chip[...,None]
    rough=.46+cl*.055+streak*.055+tone*.03+near*.08+seam*.2-chip*.15; O=np.stack([1-seam*.6,np.clip(rough,.2,.95),np.clip(.35+chip*.6,0,1)],-1)
    return image(name+"_c",np.clip(C,0,1)),image(name+"_orm",O,True),normal_map(name+"_n",H,px)
def glow_image(): # left half: the lit bridge behind the bow window. Right half: porthole light (top), the drone's eye (bottom)
    W_,H_=1024,512; y,x=np.mgrid[0:H_,0:W_].astype(float); y/=H_; x/=W_; C=np.zeros((H_,W_,3)); u=np.clip(x*2,0,1); L=x<.5
    def add(m,c): C[...]+=m[...,None]*np.array(c)
    def blob(cx,cy,rx,ry,p=2): return np.exp(-(np.abs((u-cx)/rx)**p+np.abs((y-cy)/ry)**p))*L
    add(L*(.03+.16*y**1.3),(.06,.36,.60)); add(blob(.5,.90,.55,.15),(.32,.12,.035)); add(blob(.5,.60,.42,.22),(.05,.22,.34))
    for cx in (.16,.30,.44,.56,.70,.84): add(blob(cx,.845-.10*abs(cx-.5)**1.2,.045,.013,6),(1.6,.85,.34))
    for cx in (.09,.25,.75,.91): add(blob(cx,.50,.010,.33,6),(.05,.20,.30))
    dark=np.ones_like(x)
    for cx,w in ((.30,.060),(.5,.066),(.70,.060)): dark*=1-.9*np.clip(1.6*np.exp(-(np.abs((u-cx)/w)**4+np.abs((y-.40)/.17)**4)),0,1); dark*=1-.9*np.clip(1.6*np.exp(-(((u-cx)/(w*.52))**2+((y-.615)/.075)**2)*1.3),0,1)
    dark*=1-.88*(1/(1+np.exp((y-.27-.05*np.cos((u-.5)*6))*110))); C*=np.where(L,dark,1)[...,None]
    for cx in (.13,.23,.40,.60,.77,.87): add(blob(cx,.255,.034,.034,8),(.05,.42,.62))
    G=(x>.75)&(y>.5); q=(y-.5)*2; add(G*(.10+.12*q),(.10,.42,.62)); add(G*.06*np.exp(-(q/.22)**2),(1.0,.55,.25)); add(G*np.clip((q-.45)/.55,0,1)**1.4*.95,(1.0,.44,.14)); P=(x>.5)&(x<=.75)&(y>.5); r=np.hypot((x-.625)*8,(y-.75)*4); add(P*(.40+.75*np.clip(1-r,0,1)),(1.0,.52,.20)); E=(x>.5)&(y<=.5); r=np.hypot((x-.75)*4,(y-.25)*4); a=np.arctan2(y-.25,x-.75)
    iris=np.exp(-((r-.56)/.030)**2)+.16*np.exp(-((r-.56)/.11)**2)+.10*np.exp(-((r-.38)/.09)**2)*(.5+.5*np.cos(a*48))+.35*np.exp(-((r-.20)/.012)**2); add(E*iris,(.02,.42,.62)); add(E*np.exp(-(r/.07)**2)*.8,(.3,.9,1)); add(E*np.exp(-((r-.80)/.02)**2)*.10,(.2,.6,.9))
    return image("glow",np.clip(C,0,1)**(1/2.2))
def tmat(name,maps=None,metal=0,rough=.5,coat=0,nstr=1):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; p=n["Principled BSDF"]; p.inputs["Metallic"].default_value=metal; p.inputs["Roughness"].default_value=rough; p.inputs["Coat Weight"].default_value=coat; vc=n.new("ShaderNodeVertexColor"); vc.layer_name="Col"
    if maps:
        t=[n.new("ShaderNodeTexImage") for _ in maps]; [setattr(a,"image",b) for a,b in zip(t,maps)]; x=n.new("ShaderNodeMix"); x.data_type="RGBA"; x.blend_type="MULTIPLY"; x.inputs[0].default_value=1; l.new(vc.outputs[0],x.inputs[6]); l.new(t[0].outputs[0],x.inputs[7]); l.new(x.outputs[2],p.inputs["Base Color"])
        s=n.new("ShaderNodeSeparateColor"); l.new(t[1].outputs[0],s.inputs[0]); l.new(s.outputs[1],p.inputs["Roughness"]); l.new(s.outputs[2],p.inputs["Metallic"]); q=n.new("ShaderNodeNormalMap"); q.inputs[0].default_value=nstr; l.new(t[2].outputs[0],q.inputs[1]); l.new(q.outputs[0],p.inputs["Normal"])
    else: l.new(vc.outputs[0],p.inputs["Base Color"])
    return m
def gmat(name,color,power,img=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; p=n["Principled BSDF"]; p.inputs["Base Color"].default_value=(.004,.006,.008,1); p.inputs["Roughness"].default_value=.12; p.inputs["Emission Color"].default_value=(*color,1); p.inputs["Emission Strength"].default_value=power
    if img: t=n.new("ShaderNodeTexImage"); t.image=img; l.new(t.outputs[0],p.inputs["Emission Color"])
    return m
HULL=tmat("hull",paintset("hull",1024,8.0,[1.1,.8,1.3,.7,1.2,.9,1.0],11,.016,.20,.004,.30,.5)); SHELL=tmat("shell",paintset("shell",512,.8,[.9,1.1],23,.0022,.05,.0006,.8)); STEEL=tmat("steel_f",None,.9,.34); DARK=tmat("dark_f",None,.45,.48); RUB=tmat("rubber_f",None,0,.72)
GLASS=tmat("glass_f",None,0,.05); GLASS.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value=.10; GLASS.surface_render_method="BLENDED"
GW=gmat("glow_window",(1,1,1),1.7,glow_image()); GL=gmat("glow_lamp",(1,.74,.44),7); GR=gmat("glow_red",(1,.03,.015),5); GG=gmat("glow_green",(.02,1,.25),4)
# paint, linear
UP=(.27,.33,.38); LOW=(.050,.066,.082); TRIM=(.115,.145,.17); MET=(.42,.47,.50); BLK=(.018,.022,.026); PALE=(.62,.67,.68); OCH=(.86,.15,.03)
# ---------------------------------------------------------------- shapes
parts=[]
def add(me,m,tint=(1,1,1),bevel=0,seg=2,M=None,uv=None):
    o=obj("p",me,m,bevel,seg); o["tint"]=tint; parts.append(o)
    if M is not None: o.matrix_world=M
    if uv or me.get("own"): o["uv"]="own"
    return o
def grid(rings,cu=False,cv=True,caps=(False,False)): # rings of equal length; cu closes the path, cv the ring
    bm=bmesh.new(); vs=[[bm.verts.new(p) for p in r] for r in rings]; n=len(rings[0]); N=len(rings)
    for i in range(N if cu else N-1):
        a,b=vs[i],vs[(i+1)%N]
        for j in range(n if cv else n-1): bm.faces.new((a[j],a[(j+1)%n],b[(j+1)%n],b[j]))
    if caps[0]: bm.faces.new(vs[0][::-1])
    if caps[1]: bm.faces.new(vs[-1])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new("g"); bm.to_mesh(me); bm.free(); return me
US=8.0 # metres per texture tile of what is being built
def lathe(prof,n,caps=(False,False)): # (radius, y) round +Y, with its own unwrap
    me=grid([[V((r*math.cos(2*pi*j/n),y,r*math.sin(2*pi*j/n))) for j in range(n)] for r,y in prof],caps=caps); L=[.13]; [L.append(L[-1]+math.hypot(b[0]-a[0],b[1]-a[1])/US) for a,b in zip(prof,prof[1:])]; k=max(1,round(2*pi*max(r for r,_ in prof)/US)); uv=me.uv_layers.new(name="UVMap"); me["own"]=1
    for f in me.polygons:
        J=[me.loops[l].vertex_index%n for l in f.loop_indices]; w=max(J)-min(J)>n/2
        for l,j in zip(f.loop_indices,J): uv.data[l].uv=((j+(n if w and j<n/2 else 0))/n*k,L[me.loops[l].vertex_index//n])
    return me
def frame(o,y,up=V((0,0,1))): y=V(y).normalized(); x=y.cross(up); x=x.normalized() if x.length>1e-4 else V((1,0,0)); z=x.cross(y); M=Matrix((x,y,z)).transposed().to_4x4(); M.translation=o; return M
def tube(pts,r,n=8,caps=True):
    rings=[]; up=V((.13,.21,.97))
    for i,p in enumerate(pts): t=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized(); a=t.cross(up).normalized(); b=a.cross(t); q=r[i] if isinstance(r,(list,tuple)) else r; rings.append([p+a*q*math.cos(2*pi*j/n)+b*q*math.sin(2*pi*j/n) for j in range(n)])
    return grid(rings,caps=(caps,caps))
def spline(pts,k): # Catmull-Rom
    P=[pts[0]*2-pts[1]]+list(pts)+[pts[-1]*2-pts[-2]]; out=[]
    for i in range(1,len(P)-2):
        for j in range(k): t=j/k; a,b,c,d=P[i-1:i+3]; out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return out+[pts[-1]]
def thick(x,blunt=0): t=5*(.2969*math.sqrt(x)-.126*x-.3516*x*x+.2843*x**3-.1036*x**4); s=.5*(1-(2*x-1)**4)**.8 if 0<x<1 else 0; return lerp(t,s,blunt)
def foil(st,sides=10,x0=0,x1=1,blunt=0): # st: (leading edge, chord, thickness, side vector). The chord runs aft, to -Y
    X=[x0+(x1-x0)*(1-math.cos(pi*i/sides))/2 for i in range(sides+1)]; rings=[]
    for le,c,t,s in st: rings.append([le+V((0,-c*x,0))+s*t*c*max(thick(x,blunt),.0015) for x in X]+[le+V((0,-c*x,0))-s*t*c*max(thick(x,blunt),.0015) for x in X[::-1]])
    return grid(rings,caps=(True,True))
def finish(name,uvscale,ao_dist,rays=40,ground=.30): # apply, unwrap, tint, join, bake contact shade into the colours
    global parts; dg=bpy.context.evaluated_depsgraph_get(); done=[]
    for o in parts:
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); M=o.matrix_world.copy(); me.transform(M)
        if M.determinant()<0: me.flip_normals()
        nl=len(me.loops); co=np.zeros(len(me.vertices)*3); me.vertices.foreach_get("co",co); co=co.reshape(-1,3); li=np.zeros(nl,int); me.loops.foreach_get("vertex_index",li)
        uv=me.uv_layers.active or me.uv_layers.new(); uv.name="UVMap"
        if o.get("uv")!="own":
            fn=np.zeros(len(me.polygons)*3); me.polygons.foreach_get("normal",fn); fn=np.abs(fn.reshape(-1,3)); lt=np.zeros(len(me.polygons),int); me.polygons.foreach_get("loop_total",lt); ax=np.repeat(fn.argmax(1),lt); c=co[li]/uvscale; q=np.where((ax==0)[:,None],c[:,[1,2]],np.where((ax==1)[:,None],c[:,[0,2]],c[:,[1,0]])); uv.data.foreach_set("uv",q.astype(np.float32).ravel())
        if "Col" not in me.color_attributes: a=me.color_attributes.new("Col","FLOAT_COLOR","CORNER"); a.data.foreach_set("color",np.tile(np.array([*o["tint"],1],np.float32),nl))
        q=bpy.data.objects.new("q",me); col.objects.link(q); done.append(q); bpy.data.objects.remove(o)
    parts=[]
    with bpy.context.temp_override(active_object=done[0],object=done[0],selected_objects=done,selected_editable_objects=done): bpy.ops.object.join()
    o=done[0]; o.name=name; me=o.data; me.name=name; me.color_attributes.active_color=me.color_attributes["Col"]
    if rays: shade(me,ao_dist,rays,ground)
    return o
def shade(me,dist,rays,ground):
    t=BVHTree.FromPolygons([v.co for v in me.vertices],[p.vertices[:] for p in me.polygons]); g=np.random.default_rng(1); D=[V(d).normalized() for d in g.standard_normal((rays,3))]; n=len(me.vertices); s=np.ones(n); fn=[V() for _ in range(n)]
    for p in me.polygons:
        for v in p.vertices: fn[v]+=p.normal
    for i,v in enumerate(me.vertices):
        N=fn[i].normalized() if fn[i].length>0 else V((0,0,1)); w=h=0; q=v.co+N*dist*.012
        for d in D:
            k=N.dot(d); d2=d if k>0 else -d; k=abs(k); w+=k; r=t.ray_cast(q,d2,dist)[3]
            if r is not None: h+=k*(1-r/dist)**.6
        s[i]=1-(1-ground)*min(1,1.25*h/w)
    a=me.color_attributes["Col"]; c=np.zeros(len(me.loops)*4,np.float32); a.data.foreach_get("color",c); c=c.reshape(-1,4); li=np.zeros(len(me.loops),int); me.loops.foreach_get("vertex_index",li); c[:,:3]*=s[li][:,None]; a.data.foreach_set("color",c.ravel())
def child(o,parent): o.parent=parent; return o
def screw(R,hub,blades,chord,pitch,skew,m,tint,secs=7,sides=5,boss=None,width=.10): # a propeller round its own +Y axis
    for b in range(blades):
        rings=[]
        for i in range(secs):
            f=i/(secs-1); r=lerp(hub*.8,R,f); c=chord*(.62+1.0*f-.95*f**3)*(1 if i<secs-1 else .55); p=lerp(rad(66),pitch,f**.6); a0=2*pi*b/blades+skew*f**1.7; pts=[]
            for s in (1,-1):
                for x in ([k/sides for k in range(sides+1)] if s>0 else [k/sides for k in range(sides-1,0,-1)]):
                    t=s*thick(x)*c*width+.05*c*4*x*(1-x); u=(x-.45)*c; a=a0+(u*math.cos(p)-t*math.sin(p))/r; pts.append(V((r*math.cos(a),-(u*math.sin(p)+t*math.cos(p)),r*math.sin(a))))
            rings.append(pts)
        add(grid(rings,caps=(True,True)),m,tint)
    add(lathe(boss or [(hub*.75,hub*.9),(hub,hub*.55),(hub,-hub*.6),(hub*.62,-hub*1.5),(.002,-hub*2.0)],20,(True,False)),m,tint)
# ---------------------------------------------------------------- the companion's hull, as a function
RX,RU,RL=3.10,2.72,2.95; YB,YA=8.5,-3.0; TAIL=-18.6; NOSE=20.0
def body(y): # half beam, height above, depth below, centre height, squareness
    if y>YB: t=min(1,(y-YB)/(NOSE-YB)); s=max(0,1-t**2.25)**.52; return RX*s,RU*s,RL*s,-.62*t**2.2,lerp(2.25,2.05,t)
    if y<YA: t=(YA-y)/(YA-TAIL); s=lerp(1,.225,t**1.72); return RX*s,lerp(RU,RX,t)*s,lerp(RL,RX,t)*s,0,lerp(2.25,2,t)
    return RX,RU,RL,0,2.25
def surf(y,th,h=0):
    def P(y,th): a,u,d,c,n=body(y); k,s=math.cos(th),math.sin(th); return V((math.copysign(abs(k)**(2/n),k)*a,y,c+math.copysign(abs(s)**(2/n),s)*(u if s>0 else d)))
    p=P(y,th)
    if h: e=.02; n=(P(y,th+e)-P(y,th-e)).cross(P(min(y+e,NOSE-1e-4),th)-P(y-e,th)).normalized(); n=n if n.dot(V((p.x,0,p.z-body(y)[3])))>=0 else -n; return p+n*h
    return p
def nrm(y,th): return (surf(y,th,1)-surf(y,th)).normalized()
def nose(x,z): # which (y, angle) of the bow lies behind a point of the front view
    lo,hi=YB,NOSE-1e-3
    for _ in range(40):
        y=(lo+hi)/2; a,u,d,c,n=body(y); q=z-c
        if (abs(x)/a)**n+(abs(q)/(u if q>0 else d))**n<1: lo=y
        else: hi=y
    a,u,d,c,n=body(lo); q=z-c; k=(abs(x)/a)**(n/2); s=(abs(q)/(u if q>0 else d))**(n/2); return lo,math.atan2(math.copysign(s,q),math.copysign(k,x))
def strake(y): return -.16+.13*ease((-y-2)/13)-.10*ease((y-9)/9) # the moulding that parts the two paints: its angle
WZ,WW,WU,WD=.42,2.36,1.12,.44
def window(n): # the outline in the front view, evenly spaced: an arch over a shallow sill, like our own
    P=[]
    for i in range(720): a=2*pi*i/720; c,s=math.cos(a),math.sin(a); P.append((WW*math.copysign(abs(c)**.72,c),WZ+(WU if s>0 else WD)*math.copysign(abs(s)**.80,s)))
    Q=[surf(*nose(*p)) for p in P]; L=[0]
    for i in range(720): L.append(L[-1]+(Q[(i+1)%720]-Q[i]).length)
    out=[]; j=0
    for k in range(n):
        t=L[-1]*k/n
        while L[j+1]<t: j+=1
        f=(t-L[j])/max(1e-9,L[j+1]-L[j]); a,b=P[j],P[(j+1)%720]; out.append((lerp(a[0],b[0],f),lerp(a[1],b[1],f)))
    return out
def patch(out,rings,h): c=(0,WZ+.25); return [[surf(*nose(lerp(c[0],x,k/rings),lerp(c[1],z,k/rings)),h) for x,z in out] for k in range(1,rings+1)]
def glass_uv(me): uv=me.uv_layers.active or me.uv_layers.new(); [setattr(uv.data[l],"uv",(.5*(.5+.49*me.vertices[me.loops[l].vertex_index].co.x/WW),(me.vertices[me.loops[l].vertex_index].co.z-WZ+WD)/(WU+WD)*.98+.01)) for p in me.polygons for l in p.loop_indices]
def flat_uv(me,cx,cy,r): # put a small round face on a spot of the glow picture
    uv=me.uv_layers.active or me.uv_layers.new(); c=sum((v.co for v in me.vertices),V())/len(me.vertices); m=max(math.hypot(v.co.x-c.x,v.co.z-c.z) for v in me.vertices)
    for l in me.loops: d=(me.vertices[l.vertex_index].co-c)/m; uv.data[l.index].uv=(cx+d.x*r,cy+d.z*r)
    return me
def conform(y0,y1,t0,t1,h,m,tint,ny=6,nt=3,ch=.05,sink=.03,mirror=False): # a plate that follows the hull
    for sd in ((0,1) if mirror else (0,)):
        rings=[]; ys=[y0]+[lerp(y0,y1,i/ny) for i in range(ny+1)]+[y1]; cy=math.copysign(ch,y1-y0)
        for i,y in enumerate(ys):
            e=i in (0,len(ys)-1); yy=y+(cy if i==1 else -cy if i==len(ys)-2 else 0); da=ch/max(body(yy)[0],.3); T=[t0]+[lerp(t0+da,t1-da,j/nt) for j in range(nt+1)]+[t1]
            rings.append([surf(yy,(pi-t if sd else t),-sink if (e or j in (0,len(T)-1)) else h) for j,t in enumerate(T)])
        add(grid(rings,cv=False),m,tint)
def hull_mesh(ny,nt):
    k=int(ny*.36); a=int(ny*.40); ys=[YB+(NOSE-YB)*(1-(i/k)**2) if i else NOSE-.004 for i in range(k)]+[lerp(YB,YA,i/(ny-k-a)) for i in range(ny-k-a)]+[lerp(YA,TAIL,i/a) for i in range(a+1)]; rings=[]
    for y in ys: s=strake(y); half=nt//2; T=[lerp(s,pi-s,i/half) for i in range(half)]+[lerp(pi-s,2*pi+s,i/half) for i in range(half)]; rings.append([surf(y,t) for t in T])
    return grid(rings,caps=(True,True))
def hull_paint(me): # cylinder unwrap, two paints parted at the strake, darkened keel and streaks
    uv=me.uv_layers.active or me.uv_layers.new(name="UVMap"); c=me.color_attributes.new("Col","FLOAT_COLOR","CORNER"); ph=np.random.default_rng(5).uniform(0,6.28,8)
    def ang(p): a,u,d,cz,n=body(max(TAIL,min(NOSE-.004,p.y))); q=p.z-cz; return math.atan2(math.copysign(abs(q/(u if q>0 else d))**(n/2),q),math.copysign(abs(p.x/a)**(n/2),p.x))
    for f in me.polygons:
        fa=ang(f.center); s=strake(f.center.y); up=(s<fa<pi-s) or fa<-pi-s
        for l in f.loop_indices:
            p=me.vertices[me.loops[l].vertex_index].co; a=ang(p)/(2*pi); a+=round(fa/(2*pi)-a); uv.data[l].uv=(p.y/8,a*2+.13)
            if f.normal.y>.92: uv.data[l].uv=(p.x/8+.21,p.z/8+.05)
            g=.5+.5*math.sin(a*2*pi*9+ph[0]+math.sin(p.y*.8)*1.2)*math.sin(p.y*1.7+ph[1]); k=(.90+.10*g)*(1 if up else 1-.25*ease(-math.sin(a*2*pi)-.4)); b=UP if up else LOW; tail=ease((-p.y-11)/6)*.35 if up else 0; c.data[l].color=(*[lerp(q*k,w,tail) for q,w in zip(b,LOW)],1)
    return me
def fin_set(low=False):
    sd=4 if low else 9
    for k in range(4): # X tail: a fixed stabiliser, a gap, a moving flap
        a=pi/4+k*pi/2; d=V((math.cos(a),0,math.sin(a))); s=V((-math.sin(a),0,math.cos(a))); st=lambda q:[(d*r+V((0,le,0)),c,t,s) for r,le,c,t in q]
        S=[(.7,-12.4,4.5,.15),(1.7,-13.3,3.6,.12),(3.5,-14.45,2.35,.115),(4.0,-14.8,2.0,.11),(4.12,-15.0,1.7,.08),(4.16,-15.25,1.3,.03)]
        if low: S=[S[0],S[2],S[4]]
        add(foil(st(S),sd,0,.66 if not low else 1),HULL,TRIM)
        if not low: add(foil(st([(1.62,-13.22,3.62,.115)]+S[2:]),5,.685,1),HULL,UP); add(lathe([(.05,.5),(.10,.35),(.10,-.6),(.05,-1.0),(.002,-1.05)],10,(True,False)),HULL,TRIM,M=frame(d*4.12+V((0,-15.6,0)),(0,1,0)))
    for sx in (-1,1): # bow planes, swept, a little anhedral
        d=V((sx*math.cos(rad(9)),0,-math.sin(rad(9)))); s=V((math.sin(rad(9))*sx,0,math.cos(rad(9)))); o=V((0,0,-.62))
        S=[(2.75,11.0,3.1,.20),(3.2,10.55,2.55,.14),(3.6,10.25,2.25,.12),(5.0,9.25,1.55,.11),(5.35,8.98,1.3,.09),(5.43,8.75,.95,.03)]
        if low: S=[S[0],S[2],S[4]]
        add(foil([(o+d*r+V((0,le,0)),c,t,s) for r,le,c,t in S],sd,0,.70 if not low else 1),HULL,TRIM)
        if not low: add(foil([(o+d*r+V((0,le,0)),c,t,s) for r,le,c,t in S[2:]],5,.725,1),HULL,UP)
SAIL=[(2.35,9.6,14.0,.165),(2.60,8.5,12.0,.142),(2.85,7.8,10.7,.136),(3.2,7.1,9.5,.140),(3.8,6.3,8.2,.148),(4.45,5.6,7.1,.156),(4.82,5.22,6.5,.156),(5.02,4.92,6.0,.140),(5.13,4.52,5.3,.105),(5.17,4.0,4.3,.035)]
def sail_x(y,z): # half thickness of the sail at a point of its side
    for a,b in zip(SAIL,SAIL[1:]):
        if a[0]<=z<=b[0]: f=(z-a[0])/(b[0]-a[0]); le,c,t=(lerp(a[i],b[i],f) for i in (1,2,3)); x=(le-y)/c; return thick(x,.45)*t*c if 0<x<1 else 0
    return 0
XX=V((1,0,0)); ZZ=V((0,0,1)); YY=V((0,1,0))
def sail(low=False):
    S=SAIL if not low else [SAIL[i] for i in (0,2,4,6,9)]; add(foil([(V((0,le,z)),c,t,XX) for z,le,c,t in S],20 if not low else 7,blunt=.45),HULL,UP)
    if low: add(foil([(V((0,3.1,5.0)),.7,.45,XX),(V((0,3.0,6.8)),.6,.4,XX)],3),DARK,TRIM); return
    add(foil([(V((0,le,z)),c,t,XX) for z,le,c,t in ((5.13,4.0,4.3,.15),(5.21,3.95,4.2,.15),(5.25,3.86,4.0,.13))],14,blunt=.6),DARK,TRIM)
    for y,h,c,t in ((3.1,1.75,.62,.42),(2.15,1.05,.50,.45),(1.35,.60,.62,.55)): # masts in their fairings
        add(foil([(V((0,y+.22,5.05)),c+.5,.5,XX),(V((0,y+.16,5.42)),c+.34,.5,XX),(V((0,y+.10,5.50)),c+.2,.4,XX)],7),HULL,TRIM); add(foil([(V((0,y,5.3)),c,t,XX),(V((0,y-.05,5.12+h)),c*.86,t,XX),(V((0,y-.09,5.18+h)),c*.7,t*.7,XX)],7),STEEL,MET)
    add(lathe([(.17,-.16),(.20,-.12),(.20,.12),(.15,.2),(.05,.24)],14,(True,True)),DARK,BLK,M=frame(V((0,2.82,7.04)),ZZ,YY))
    add(tube([V((0,.55,5.1)),V((0,.45,6.4)),V((0,.35,7.1))],[.035,.022,.012],6),STEEL,MET)
    for sx in (-1,1): # three slit windows, and the running light in a teardrop housing
        P=lambda y,z: V((sx*sail_x(y,z),y,z))
        for y in (4.55,3.75,2.95): z=4.42; n=(P(y-.1,z)-P(y+.1,z)).cross(P(y,z+.1)-P(y,z-.1)).normalized(); port(P(y,z),n if n.x*sx>0 else -n,.13,.62,wide=1.9)
        c=P(1.0,3.95); add(foil([(c+V((0,.42,-.10)),.95,.10,XX),(c+V((0,.40,0)),.92,.30,XX),(c+V((0,.42,.10)),.95,.10,XX)],7),DARK,TRIM); add(lathe([(.075,-.08),(.075,.05),(.05,.10),(.002,.125)],12,(True,False)),GR if sx<0 else GG,M=frame(c+V((sx*.085,.10,0)),(sx,.55,0)))
def port(c,n,r,aspect=1,low=False,k=14,wide=1): # a porthole: raised ring, set-back glass
    M=frame(c,n)@Matrix.Diagonal((wide,1,aspect,1))
    if low: add(flat_uv(lathe([(r,.03),(.001,.031)],6),.625,.75,.10),GW,M=M,uv="own"); return
    add(lathe([(r*1.45,-.04),(r*1.42,.024),(r*1.12,.040),(r*.98,-.01)],k),STEEL,MET,M=M); add(flat_uv(lathe([(r*1.02,.004),(.001,.018)],k),.625,.75,.11),GW,M=M,uv="own")
def shroud(low=False):
    n=14 if low else 44; P=[(1.78,-17.55),(1.90,-17.62),(1.97,-17.95),(1.95,-18.6),(1.84,-19.4),(1.72,-19.75),(1.665,-19.76),(1.62,-19.5),(1.585,-18.7),(1.60,-18.1),(1.70,-17.65),(1.78,-17.55)]; P=P if not low else [P[i] for i in (0,2,5,8,0)]; add(lathe(P,n),HULL,TRIM)
    if low: return
    add(lathe([(1.968,-17.98),(1.992,-18.0),(1.985,-18.22),(1.955,-18.24)],n),STEEL,MET); add(lathe([(.72,-18.25),(.735,-18.35),(.735,-18.62),(.70,-18.68),(.55,-18.68)],28),DARK,BLK)
    for i in range(9): a=2*pi*(i+.5)/9; d=V((math.cos(a),0,math.sin(a))); s=(V((-math.sin(a),0,math.cos(a)))+V((0,.22,0))).normalized(); add(foil([(d*.62+V((0,-17.62,0)),.75,.12,s),(d*1.63+V((0,-17.85,0)),.55,.12,s)],5),STEEL,TRIM)
def spine(low=False): # the low deck casing, from the sail to the tail
    k=7 if low else 34; rings=[]
    for i in range(k+1):
        y=lerp(12.6,-13.2,i/k); f=ease((12.6-y)/3.2)*ease((y+13.2)/6); w=lerp(.10,.92,f**.7); h=.30*f; top=surf(y,pi/2).z; e=surf(y,pi/2-w/body(y)[0]*1.12); f0=[V((e.x,y,e.z-.10)),V((e.x*.95,y,e.z+h*.72)),V((e.x*.86,y,lerp(e.z,top,.35)+h*.95)),V((e.x*.45,y,lerp(e.z,top,.8)+h)),V((0,y,top+h*1.02))]; rings.append(f0+[V((-p.x,p.y,p.z)) for p in f0[-2::-1]])
    add(grid(rings,cv=False),HULL,tuple(q*.78 for q in UP))
    if low: return
    for y0 in (-1.6,-3.9,-6.2): # flood slots, in three calm groups
        for i in range(5):
            y=y0-i*.34; e=surf(y,pi/2-.92/RX*1.12*(ease((y+13.2)/6)**.7))
            for sx in (-1,1): add(box(.03,.20,.075),RUB,BLK,0,1,Matrix.Translation((sx*(e.x*.975+.012),y,e.z+.10)))
    for y,r in ((-2.9,.42),(-5.2,.42),(10.6,.34)): # hatches
        z=surf(y,pi/2).z+.30*ease((12.6-y)/3.2)*ease((y+13.2)/6); add(lathe([(r*1.25,-.05),(r*1.24,.03),(r*1.16,.05),(r*1.10,.05),(r*1.08,.012),(r*1.02,.012),(r,.055),(r*.86,.075),(.002,.095)],18),HULL,TRIM,M=frame(V((0,y,z)),ZZ,YY))
def room(O): # deck, vault and back wall by carrying the window's outline straight aft; a desk, three seats, lamps. The light is painted in.
    BK_=13.6; P=[surf(*nose(x,z),-.27) for x,z in O]; Q=[V((p.x*.99,BK_,p.z)) for p in P]; zl=min(p.z for p in P); zh=max(p.z for p in P); g=grid([P,[a.lerp(b,.5) for a,b in zip(P,Q)],Q],caps=(False,False)); g.flip_normals() if sum(f.normal.dot(V((-f.center.x,0,.6-f.center.z))) for f in g.polygons)<0 else None
    uv=g.uv_layers.new(name="UVMap")
    for l in g.loops: v=g.vertices[l.vertex_index].co; uv.data[l.index].uv=(.875,.5+.5*(.04+.92*(v.z-zl)/(zh-zl)))
    add(g,GW,uv="own"); c=V((0,BK_,(zl+zh)/2)); b=grid([Q,[c.lerp(q,.02) for q in Q]],caps=(False,True)); [f.flip() for f in b.polygons if f.normal.y<0]; uv=b.uv_layers.new(name="UVMap")
    for l in b.loops: v=b.vertices[l.vertex_index].co; uv.data[l.index].uv=(.25+.235*v.x/WW,.01+.98*(v.z-zl)/(zh-zl))
    add(b,GW,uv="own"); D=[]
    for i in range(17): a=rad(lerp(-62,62,i/16)); x,y=math.sin(a),math.cos(a); D.append([V((x*r*.92,14.9+y*r*1.28,z)) for r,z in ((2.05,zl-.05),(2.05,.18),(1.98,.26),(1.62,.22),(1.60,.16),(1.72,zl-.05))])
    add(grid(D,cv=False),DARK,TRIM)
    for i in (3,6,10,13): p=D[i][2].lerp(D[i][3],.5); d=(V((0,14.6,0))-V((p.x,p.y,0))).normalized(); m=box(.46,.03,.20); u=m.uv_layers.new(name="UVMap"); [setattr(q,"uv",(.0655,.255)) for q in u.data]; add(m,GW,M=frame(p+ZZ*.13,(d+ZZ*.5).normalized()),uv="own")
    for x,y in ((0,16.1),(-.95,15.7),(.95,15.7)): add(box(.42,.12,.62),RUB,BLK,.05,1,Matrix.Translation((x,y-.16,.52))@Matrix.Rotation(rad(8),4,"X")); add(box(.24,.10,.18),RUB,BLK,.04,1,Matrix.Translation((x,y-.22,.92))); add(box(.44,.42,.12),RUB,BLK,.04,1,Matrix.Translation((x,y+.06,.20)))
    for x,y in ((-.9,15.6),(0,16.4),(.9,15.6),(0,14.6)): z=max(q.z for q in P if abs(q.x-x)<.35)-.10; add(box(.34,.10,.03),GL,M=Matrix.Translation((x,y,z)))
    add(grid(patch(O,3,-.02),caps=(True,False)),GLASS,(.02,.05,.07))
def companion():
    global US; US=8.0; o=add(hull_mesh(66,52),HULL,UP); O=window(52); R=patch(O,4,-.30); T=patch(O,2,.5); cut=grid(R+T[::-1],caps=(True,True)); [cut.materials.append(m) for m in (HULL,GW,DARK)]; n=len(O)
    bv=BVHTree.FromPolygons([p for r in R for p in r],[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(3) for j in range(n)]+[tuple(range(n))])
    for f in cut.polygons: f.material_index=1 if all(bv.find_nearest(cut.vertices[v].co)[3]<.02 for v in f.vertices) else 2
    c=bpy.data.objects.new("cut",cut); col.objects.link(c); b=o.modifiers.new("w","BOOLEAN"); b.operation="DIFFERENCE"; b.object=c; b.solver="EXACT"; b.material_mode="TRANSFER"
    dg=bpy.context.evaluated_depsgraph_get(); m2=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); parts.remove(o); bpy.data.objects.remove(o); bpy.data.objects.remove(c)
    names=[m.name for m in m2.materials]; bm=bmesh.new(); bm.from_mesh(m2); bmesh.ops.delete(bm,geom=[f for f in bm.faces if names[f.material_index]!="hull"],context="FACES"); bm.to_mesh(m2); bm.free(); hull_paint(m2); 
    m2.set_sharp_from_angle(angle=rad(30)); o=bpy.data.objects.new("p",m2); col.objects.link(o); o["tint"]=UP; o["uv"]="own"; parts.append(o)
    # window frame: a heavy bevelled lip, a gasket, and ribs that repeat our own arches
    fr=[]; ga=[]; N=len(O); mid=surf(*nose(0,WZ+.25))
    for i in range(N):
        y,t=nose(*O[i]); p=surf(y,t); nn=nrm(y,t); a=surf(*nose(*O[(i+1)%N])); q=surf(*nose(*O[i-1])); b=(a-q).normalized().cross(nn).normalized(); b=b if b.dot(p-mid)>0 else -b
        fr.append([p+b*u+nn*h for u,h in ((.34,-.05),(.32,.030),(.24,.070),(.16,.074),(.145,.050),(.125,.050),(.11,.078),(-.02,.070),(-.05,.03),(-.05,-.16))]); ga.append([p+b*u+nn*h for u,h in ((-.045,-.10),(-.10,-.115),(-.11,-.17),(-.10,-.30),(-.02,-.31))])
    add(grid(fr,cu=True,cv=False),HULL,TRIM); add(grid(ga,cu=True,cv=False),RUB,BLK)
    for f in (-.80,-.50,-.17,.17,.50,.80):
        x=f*WW; zs=sorted(z for (a,z),(b,w) in zip(O,O[1:]+O[:1]) if (a-x)*(b-x)<=0); z0,z1=zs[0],zs[-1]; rg=[]; w=.055
        for i in range(9): q=lerp(z0-.05,z1+.05,i/8); xx=x*(1-.10*(i/8)**2); y,t=nose(xx,q); p=surf(y,t); nn=nrm(y,t); s=ZZ.cross(nn).normalized(); rg.append([p+s*a+nn*h for a,h in ((-w,-.29),(-w,-.12),(-w*.6,-.07),(w*.6,-.07),(w,-.12),(w,-.29))])
        add(grid(rg,cv=False),DARK,TRIM)
    room(O); n0=surf(NOSE-.004,0); n0=V((0,NOSE-.03,n0.z)); add(lathe([(.36,-.14),(.33,.0),(.29,.022),(.19,.034),(.175,.012),(.10,.008),(.09,.035),(.002,.045)],24),HULL,TRIM,M=Matrix.Translation(n0))
    # strake, flank arrays, keel, belly tanks
    for sd in (0,1):
        rg=[]
        for i in range(41): y=lerp(18.9,-15.2,(i/40)**1.15); f=max(.04,ease(i/9)*ease((40-i)/7)); c=strake(y); k=min(3,RX/max(.4,body(y)[0]))**.8*f; rg.append([surf(y,pi-t if sd else t,h) for t,h in ((c-.050*k,-.03),(c-.033*k,.07*f),(c,.092*f),(c+.028*k,.07*f),(c+.045*k,-.03))])
        add(grid(rg,cv=False),HULL,TRIM)
    fl=tuple(q*1.35 for q in LOW); conform(6.0,-1.6,-.62,-.36,.075,HULL,fl,8,3,.07,mirror=True); conform(-2.0,-8.4,-.62,-.36,.075,HULL,fl,7,3,.07,mirror=True); conform(9.5,-9.5,-pi/2-.17,-pi/2+.17,.08,HULL,LOW,12,3,.14)
    for y in (4.6,3.7,2.8): conform(y,y-.62,-1.02,-.80,.03,DARK,BLK,1,1,.03,mirror=True)
    conform(-12.0,-12.45,-pi,pi*.999,.05,HULL,TRIM,1,40,.05)
    for y in (11.6,10.4,9.2,4.4,3.2,2.0,.8):
        for t in (.20,pi-.20): port(surf(y,t),nrm(y,t),.145)
    for x,z in ((-1.02,-1.15),(1.02,-1.15),(-1.42,-1.0),(1.42,-1.0)): # headlamps in the chin
        y,t=nose(x,z); M=frame(surf(y,t),(nrm(y,t)+V((0,1.2,0))).normalized()); add(lathe([(.21,-.25),(.215,.03),(.195,.075),(.170,.075),(.160,.03),(.115,-.02)],16),STEEL,MET,M=M); add(lathe([(.120,-.018),(.08,.008),(.002,.018)],12),GL,M=M)
    spine(); sail(); fin_set(); shroud()
    for a in (pi/4,3*pi/4): d=V((math.cos(a),0,math.sin(a))); add(lathe([(.045,-.03),(.045,.04),(.002,.075)],8,(True,False)),GL,M=frame(V((0,-15.6,0))+d*4.22,d,YY))
    o=finish("companion",8,4.0); screw(1.52,.62,7,.98,rad(24),rad(38),STEEL,(.62,.36,.20),8,5,[(.50,.38),(.60,.30),(.60,-.28),(.46,-.85),(.22,-1.35),(.002,-1.5)]); p=finish("companion_prop",8,1.2); p.location=(0,-18.98,0); child(p,o); return o
def companion_far():
    global US; US=8.0; add(hull_paint(hull_mesh(27,22)),HULL,UP,uv="own"); O=window(16); g=grid(patch(O,2,.045),caps=(True,False)); glass_uv(g); add(g,GW,uv="own"); fr=[]
    for i in range(16): y,t=nose(*O[i]); y2,t2=nose(O[i][0]*1.12,WZ+.25+(O[i][1]-WZ-.25)*1.2); fr.append([surf(y,t,.05),surf(y,t,.11),surf(y2,t2)])
    add(grid(fr,cu=True,cv=False),HULL,TRIM); spine(True); sail(True); fin_set(True); shroud(True)
    for y in (11.6,10.4,9.2,4.4,3.2,2.0,.8):
        for t in (.20,pi-.20): port(surf(y,t),nrm(y,t),.20,low=True)
    for sx in (-1,1):
        y,t=nose(sx*1.2,-1.08); add(lathe([(.19,.05),(.001,.09)],8),GL,M=frame(surf(y,t),nrm(y,t))); add(box(.16,.3,.16),GR if sx<0 else GG,M=Matrix.Translation((sx*(sail_x(1.0,3.95)+.03),1.1,3.95))); [port(V((sx*(sail_x(y,4.42)+.02),y,4.42)),V((sx,.12,.1)),.17,.75,True) for y in (4.55,3.75,2.95)]
    o=finish("companion_far",8,4.0)
    for b in range(7): a=2*pi*b/7; add(foil([(V((math.cos(a),0,math.sin(a)))*r+V((0,.25,0)),c,.12,(V((-math.sin(a),0,math.cos(a)))+V((0,.8,0))).normalized()) for r,c in ((.4,.7),(1.5,.6))],2),STEEL,(.5,.4,.26))
    add(lathe([(.58,.35),(.58,-.3),(.002,-1.5)],8),STEEL,(.5,.4,.26)); p=finish("companion_far_prop",8,1.2); p.location=(0,-18.98,0); child(p,o); return o
# ---------------------------------------------------------------- the drone
def dring(y,h=0,n=36,a0=0,a1=2*pi,e=2.6): # a section of the shell
    t=(y+.05)/.47 if y>-.05 else (-.05-y)/.50; s=max(0,1-abs(t)**(3.4 if y>-.05 else 2.5))**.5; w,z=.252*s+.004+h,.212*s+.004+h
    return [V((math.copysign(abs(math.cos(a))**(2/e),math.cos(a))*w,y,.012+math.copysign(abs(math.sin(a))**(2/e),math.sin(a))*z)) for a in [a0+(a1-a0)*i/n for i in range(n if a1-a0>6 else n+1)]]
def thruster(c,axis,R,name,kids): # a ducted thruster; the screw becomes its own object
    M=frame(c,axis); R3=M.to_3x3(); u=R3@YY; add(lathe([(R*1.02,R*.62),(R*1.16,R*.66),(R*1.27,R*.42),(R*1.24,-R*.35),(R*1.10,-R*.72),(R*1.03,-R*.72),(R*1.02,R*.1),(R*1.02,R*.62)],24),SHELL,TRIM,M=M); add(lathe([(R*1.255,R*.18),(R*1.30,R*.16),(R*1.29,R*-.02),(R*1.245,-R*.04)],24),RUB,BLK,M=M); add(lathe([(.002,R*.50),(R*.18,R*.38),(R*.24,R*.10),(R*.24,-R*.05)],14),DARK,TRIM,M=M)
    for i in range(3): a=2*pi*i/3+.5; d=R3@V((math.cos(a),0,math.sin(a))); add(tube([c+d*R*.18+u*R*.22,c+d*R*1.08+u*R*.30],R*.055,6),STEEL,MET)
    kids.append((name,M@Matrix.Translation((0,-R*.22,0)),R))
def drone():
    global US; US=.8; kids=[]; ys=[-.545,-.53,-.49,-.42,-.33,-.22,-.10,.02,.12,.21,.28,.335]; a=rad(9) # shell in two halves with a dark waist between them
    for lo,hi,t in ((a,pi-a,PALE),(pi+a,2*pi-a,TRIM)): add(grid([dring(y,-.012,20,lo,hi)[:1]+dring(y,0,20,lo+.02,hi-.02)+dring(y,-.012,20,lo,hi)[-1:] for y in ys],cv=False),SHELL,t)
    add(grid([dring(y,-.010,24) for y in ys],caps=(True,True)),DARK,BLK); add(grid([dring(y,h,20,a+.03,pi-a-.03) for y,h in ((-.357,-.004),(-.355,.0035),(-.327,.0035),(-.300,.0035),(-.298,-.004))],cv=False),SHELL,OCH)
    # the eye: a stepped barrel round a bulging lens
    E=V((0,.335,.012)); T=Matrix.Translation(E); add(lathe([(.196,-.070),(.197,.010),(.189,.030),(.170,.038),(.158,.034),(.153,.014),(.146,.010),(.144,.028),(.136,.032),(.130,.024),(.126,-.01)],34),SHELL,TRIM,M=T); add(lathe([(.1475,.0305),(.1462,.0355),(.1365,.0385),(.1345,.0345)],34),STEEL,MET,M=T); add(flat_uv(lathe([(.129*math.cos(q),.004+.062*math.sin(q)) for q in [pi/2*i/7 for i in range(7)]]+[(.0015,.066)],30),.75,.25,.235),GW,M=T,uv="own")
    for i in range(12): b=2*pi*i/12+.26; add(lathe([(.0070,-.004),(.0070,.004),(.005,.0055)],6,(False,True)),STEEL,MET,M=Matrix.Translation(E+V((.1785*math.cos(b),.0345,.1785*math.sin(b)))))
    for sx in (-1,1):
        # lamps on short yokes beside the brow
        L=V((sx*.250,.310,.165)); ax=V((-sx*.05,1,-.10)).normalized(); M=frame(L,ax); add(lathe([(.002,-.082),(.026,-.078),(.040,-.052),(.047,-.010),(.050,.030),(.0475,.036),(.0425,.034)],20),DARK,TRIM,M=M); add(lathe([(.0428,.033),(.036,.012),(.023,.000)],20),STEEL,MET,M=M); add(lathe([(.0245,.001),(.016,.008),(.0015,.011)],14),GL,M=M); [add(lathe([(.0445,-.040+k*.012),(.0500,-.0385+k*.012),(.0500,-.0345+k*.012),(.0445,-.033+k*.012)],18),STEEL,MET,M=M) for k in range(3)]; add(tube(spline([V((sx*.175,.215,.140)),V((sx*.215,.235,.165)),L+ax*-.03],4),.013,8),STEEL,MET); add(lathe([(.030,-.02),(.030,.012),(.022,.018)],12,(False,True)),DARK,TRIM,M=frame(V((sx*.182,.215,.143)),(sx,.1,.5)))
        # the vertical thruster on its struts, the main thruster on its pylon
        side="l" if sx<0 else "r"; thruster(V((sx*.345,-.045,.015)),ZZ,.078,"drone_prop_"+side+"_lift",kids); thruster(V((sx*.255,-.475,.005)),YY,.082,"drone_prop_"+side,kids)
        for dy in (.060,-.060): add(tube([V((sx*.205,-.045+dy*1.2,.010)),V((sx*.275,-.045+dy,.012))],[.026,.017],8),DARK,TRIM)
        add(foil([(V((sx*r,le,.005)),c,t,ZZ) for r,le,c,t in ((.10,-.36,.20,.22),(.165,-.395,.15,.20))],7),SHELL,TRIM)
        k=spline([V((sx*.150,.260,-.250)),V((sx*.158,.215,-.285)),V((sx*.160,.10,-.290)),V((sx*.160,-.20,-.290)),V((sx*.158,-.31,-.283))],3); add(tube(k,[.004,.0110]+[.0125]*(len(k)-4)+[.0110,.004],7),DARK,TRIM); [add(tube([V((sx*.115,y,-.150)),V((sx*.160,y-.01,-.288))],.011,8),STEEL,MET) for y in (.12,-.20)] # skids
    # folded arm under the chin: turret, upper link back, elbow, forearm forward, gripper
    B=V((0,.20,-.205)); add(lathe([(.050,-.022),(.054,-.016),(.054,.016),(.046,.026),(.046,.05)],20,(True,False)),STEEL,MET,M=frame(B,ZZ,YY)); S=B+V((0,0,-.030)); El=V((0,-.13,-.232)); Wr=V((0,.225,-.268))
    def link(a,b,w,h,t): d=b-a; add(box(w,d.length*.86,h),SHELL,t,.007,2,frame((a+b)/2,d))
    link(S,El,.040,.030,OCH); link(El+V((0,0,-.026)),Wr,.032,.026,PALE)
    for p,r,w in ((S,.027,.066),(El+V((0,0,-.012)),.030,.062),(Wr,.021,.050)): add(lathe([(r*.7,-w/2-.004),(r,-w/2),(r,w/2),(r*.7,w/2+.004)],16,(True,True)),DARK,TRIM,M=frame(p,XX))
    add(tube([S+V((.028,0,.016)),S.lerp(El,.5)+V((.030,0,.010)),El+V((.030,.02,.012))],.0055,6),STEEL,MET); add(lathe([(.018,-.01),(.022,0),(.022,.03),(.016,.038)],14,(False,True)),STEEL,MET,M=frame(Wr+V((0,.018,0)),YY))
    for s in (-1,1): add(loft([[Wr+V((s*x+q,y,z)) for q,z in ((-.005,-.011),(.005,-.011),(.005,.011),(-.005,.011))] for x,y in ((.012,.045),(.030,.070),(.030,.098),(.010,.125))]),STEEL,MET,.0015,1)
    # lifting bail, little fin with the strobe, tether gland
    add(tube(spline([V((0,-.13,.212)),V((0,-.115,.252)),V((0,-.03,.268)),V((0,.055,.252)),V((0,.07,.212))],4),.011,8),STEEL,MET); [add(lathe([(.026,-.02),(.026,.010),(.018,.018)],14,(False,True)),DARK,TRIM,M=frame(V((0,y,.216)),ZZ,YY)) for y in (-.13,.07)]
    add(foil([(V((0,le,z)),c,t,XX) for z,le,c,t in ((.15,-.28,.24,.16),(.235,-.345,.155,.13),(.300,-.385,.10,.13),(.310,-.395,.08,.06))],8),SHELL,PALE); M=frame(V((0,-.432,.313)),ZZ,YY); add(lathe([(.012,-.01),(.012,.014),(.008,.022),(.001,.025)],10),GR,M=M); add(lathe([(.013,-.012),(.0155,-.008),(.0155,.002),(.012,.004)],10),STEEL,MET,M=M)
    add(lathe([(.075,.06),(.085,.03),(.085,-.01),(.060,-.035),(.030,-.040),(.024,-.085),(.014,-.10)],20,(False,True)),DARK,TRIM,M=Matrix.Translation((0,-.535,.012)))
    o=finish("drone",.8,.30)
    for n,M,R in kids: screw(R*.95,R*.24,4,R*.95,rad(26),rad(14),DARK,TRIM,5,3); p=finish(n,.8,.1); p.matrix_world=M; child(p,o)
    return o
# ---------------------------------------------------------------- the beacon
def beacon():
    global US; US=.8; Z=ZZ; U=frame(V(),Z,YY); n=26; D=lambda a: V((math.cos(a),math.sin(a),0))
    add(lathe([(.060,-.105),(.105,-.095),(.158,-.066),(.186,-.022),(.190,.0),(.190,.006)],n),SHELL,TRIM,M=U); add(lathe([(.182,.004),(.182,.022)],n),RUB,BLK,M=U); add(lathe([(.190,.020),(.190,.026),(.184,.052),(.152,.094),(.112,.114),(.086,.118)],n),SHELL,OCH,M=U) # float
    add(lathe([(.0905,.110),(.0935,.114),(.0935,.128),(.088,.134),(.074,.134)],n),STEEL,MET,M=U); add(lathe([(.074,.13),(.074,.205),(.078,.209),(.078,.222),(.070,.230),(.050,.232)],28),SHELL,PALE,M=U); add(lathe([(.0765,.158),(.0785,.160),(.0785,.166),(.0765,.168)],28),RUB,BLK,M=U)
    add(lathe([(.050,.232),(.050,.320)],16),GL,M=U); [add(lathe([(.049,.243+q*.0165),(.0555,.245+q*.0165),(.0555,.250+q*.0165),(.049,.252+q*.0165)],16),STEEL,MET,M=U) for q in range(5)]; add(lathe([(.045,.318),(.060,.318),(.066,.322),(.066,.332),(.050,.346),(.022,.352),(.018,.366),(.002,.369)],24),DARK,TRIM,M=U) # a ribbed lens under a cap
    for i in range(4): # guard bars, lugs, cage, hydrophones
        a=pi/2*i+.4; d=D(a); e=D(a+pi/4); s=e.cross(Z)
        add(tube(spline([d*.086+Z*.215,d*.094+Z*.245,d*.094+Z*.315,d*.062+Z*.360,d*.02+Z*.372],3),.0052,5),STEEL,MET); add(lathe([(.010,-.006),(.010,.006),(.006,.009)],6,(False,True)),STEEL,MET,M=frame(d*.079+Z*.215,d))
        add(tube(spline([e*.150+Z*.088+s*.026,e*.166+Z*.122+s*.020,e*.166+Z*.122-s*.020,e*.150+Z*.088-s*.026],3),.0062,5),STEEL,MET)
        add(tube(spline([d*.125-Z*.080,d*.116-Z*.16,d*.112-Z*.272,d*.070-Z*.338,d*.028-Z*.352],3),.0058,5),STEEL,MET); add(lathe([(.010,-.030),(.0135,-.024),(.0135,.020),(.009,.030)],8,(True,True)),RUB,BLK,M=frame(e*.112-Z*.272,Z,YY))
    add(lathe([(.056,-.095),(.056,-.29),(.061,-.293),(.061,-.312),(.050,-.322),(.030,-.330),(.026,-.352)],20),SHELL,PALE,M=U); [add(lathe([(.0555,z),(.0605,z-.002),(.0605,z-.014),(.0555,z-.016)],20),STEEL,MET,M=U) for z in (-.125,-.255)]; add(tube([D(2*pi*i/28)*.112-Z*.272 for i in range(29)],.0060,5,False),STEEL,MET)
    add(lathe([(.030,-.350),(.030,-.366),(.022,-.372),(.022,-.395),(.014,-.402),(.012,-.43)],16),STEEL,MET,M=U); o=finish("beacon",.8,.25)
    # its own cable, down to the bed: a child, so the browser may bend, scale or hide it
    P=spline([V((0,0,0)),V((0,0,-.35)),V((.05,-.06,-1.6)),V((.16,-.10,-3.4)),V((.10,.10,-5.4)),V((-.10,.25,-8.0))],4); add(tube(P,[.0125 if i<4 else .0075 for i in range(len(P))],6),RUB,(.03,.035,.04)); c=finish("beacon_cable",.8,.1,0); c.location=(0,0,-.40); child(c,o); return o
# ---------------------------------------------------------------- export and preview
def tris(o): o.data.calc_loop_triangles(); return len(o.data.loop_triangles)
def export():
    R=[companion(),companion_far(),drone(),beacon()]
    for o in R: print("TRIS",o.name,tris(o)+sum(tris(c) for c in o.children),[(c.name,tris(c)) for c in o.children],"size",[round(x,2) for x in o.dimensions],flush=True)
    bpy.ops.export_scene.gltf(filepath=GLB,export_format="GLB",export_yup=True,export_apply=False,export_image_format="JPEG",export_image_quality=76,export_vertex_color="ACTIVE",export_animations=False,export_cameras=False,export_lights=False,export_tangents=False,use_selection=False); print("GLB",os.path.getsize(GLB),flush=True)
SEAF=None
def water(): # sea colour as a function of the view direction: also the haze
    global SEAF; g=bpy.data.node_groups.new("water","ShaderNodeTree"); g.interface.new_socket("Dir",in_out="INPUT",socket_type="NodeSocketVector"); g.interface.new_socket("Color",in_out="OUTPUT",socket_type="NodeSocketColor"); n=g.nodes; l=g.links; i=n.new("NodeGroupInput"); o=n.new("NodeGroupOutput"); s=n.new("ShaderNodeSeparateXYZ"); r=n.new("ShaderNodeMapRange"); r.inputs[1].default_value=-.55; r.inputs[2].default_value=.65; c=n.new("ShaderNodeValToRGB"); e=c.color_ramp.elements; e[0].position=0; e[0].color=(.0015,.012,.035,1); e[1].position=1; e[1].color=(.10,.50,.66,1); a=e.new(.42); a.color=(.004,.075,.17,1); a=e.new(.66); a.color=(.018,.22,.38,1)
    l.new(i.outputs[0],s.inputs[0]); l.new(s.outputs[2],r.inputs[0]); l.new(r.outputs[0],c.inputs[0]); d=n.new("ShaderNodeVectorMath"); d.operation="DOT_PRODUCT"; d.inputs[1].default_value=V((.35,.55,.72)).normalized(); l.new(i.outputs[0],d.inputs[0]); m=n.new("ShaderNodeMapRange"); m.interpolation_type="SMOOTHSTEP"; m.inputs[1].default_value=.55; m.inputs[2].default_value=1; l.new(d.outputs["Value"],m.inputs[0]); x=n.new("ShaderNodeMix"); x.data_type="RGBA"; x.blend_type="ADD"; x.inputs[7].default_value=(.10,.42,.46,1); l.new(m.outputs[0],x.inputs[0]); l.new(c.outputs[0],x.inputs[6]); l.new(x.outputs[2],o.inputs[0]); SEAF=g
def haze(m,k):
    n=m.node_tree.nodes; l=m.node_tree.links; o=[x for x in n if x.type=="OUTPUT_MATERIAL"][0]; src=o.inputs[0].links[0].from_socket; c=n.new("ShaderNodeCameraData"); a=n.new("ShaderNodeMath"); a.operation="MULTIPLY"; a.inputs[1].default_value=-k; b=n.new("ShaderNodeMath"); b.operation="EXPONENT"; g=n.new("ShaderNodeNewGeometry"); v=n.new("ShaderNodeVectorMath"); v.operation="SCALE"; v.inputs[3].default_value=-1; w=n.new("ShaderNodeGroup"); w.node_tree=SEAF; e=n.new("ShaderNodeEmission"); x=n.new("ShaderNodeMixShader"); l.new(c.outputs["View Distance"],a.inputs[0]); l.new(a.outputs[0],b.inputs[0]); l.new(g.outputs["Incoming"],v.inputs[0]); l.new(v.outputs[0],w.inputs[0]); l.new(w.outputs[0],e.inputs[0]); l.new(b.outputs[0],x.inputs[0]); l.new(e.outputs[0],x.inputs[1]); l.new(src,x.inputs[2]); l.new(x.outputs[0],o.inputs[0])
VIEWS={ # eye, target, lens, what is shown
 "comp30":((-26,30,5),(-1,1.5,.6),30,"companion"),"comp5":((-5.2,24.0,2.4),(-.3,17.0,.2),26,"companion"),"flank5":((-8.6,9.5,4.6),(-1.0,2.6,2.6),24,"companion"),"stern":((-9,-27.5,4.5),(0,-15.8,0),30,"companion"),"far":((-52,60,6),(0,0,0),35,"both"),"side":((-44,2,1),(0,0,.6),34,"companion"),
 "drone":((-1.25,1.60,.42),(0,0,-.02),42,"drone"),"droneback":((1.15,-1.7,.55),(0,-.05,-.02),42,"drone"),"drone5":((-2.6,4.2,.5),(0,0,0),35,"drone"),"beacon":((-1.05,1.45,.40),(0,0,-.03),42,"beacon"),"beacon5":((-2,4.5,.2),(0,0,-.3),35,"beacon")}
def preview(folder,views,samples):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    bpy.ops.import_scene.gltf(filepath=GLB); water(); roots={o.name:o for o in bpy.data.objects if not o.parent}; print("READ BACK",{k:[c.name for c in o.children] for k,o in roots.items()},flush=True)
    for m in {s.material for o in bpy.data.objects if o.type=="MESH" for s in o.material_slots}: haze(m,.011)
    w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; n=w.node_tree.nodes; l=w.node_tree.links; g=n.new("ShaderNodeGroup"); g.node_tree=SEAF; t=n.new("ShaderNodeTexCoord"); l.new(t.outputs["Generated"],g.inputs[0]); l.new(g.outputs[0],n["Background"].inputs[0]); n["Background"].inputs[1].default_value=1
    def sun(d,c,p,a): L=bpy.data.lights.new("s","SUN"); L.color=c; L.energy=p; L.angle=rad(a); o=bpy.data.objects.new("s",L); o.rotation_euler=V(d).to_track_quat("-Z","Y").to_euler(); col.objects.link(o)
    sun((-.10,-.62,-.80),(.16,.72,1),5.5,9); sun((.8,.25,-.35),(.05,.35,.9),1.0,30)
    cam=bpy.data.cameras.new("c"); cam.clip_start=.02; cam.clip_end=900; c=bpy.data.objects.new("c",cam); col.objects.link(c); sc.camera=c; sc.render.engine="CYCLES"; pr=bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type="METAL"; pr.get_devices(); [setattr(x,"use",x.type=="METAL") for x in pr.devices]; sc.cycles.device="GPU"; sc.cycles.samples=samples; sc.cycles.use_denoising=True; sc.cycles.max_bounces=5; sc.cycles.sample_clamp_indirect=4; sc.render.resolution_x=1280; sc.render.resolution_y=720; sc.view_settings.view_transform="AgX"; sc.view_settings.look="AgX - Medium High Contrast"; sc.view_settings.exposure=.35
    for v in views:
        e,t,f,what=VIEWS[v]; c.location=e; c.rotation_euler=(V(t)-V(e)).to_track_quat("-Z","Y").to_euler(); cam.lens=f
        for k,o in roots.items():
            show=k==what or (what=="both" and k.startswith("companion")); o.location=(0,0,0) if k!="companion_far" or what!="both" else (-20,-16,7)
            for q in [o]+list(o.children): q.hide_render=not show
        sc.render.filepath=os.path.join(folder,v+".png"); bpy.ops.render.render(write_still=True)
if __name__=="__main__":
    A=sys.argv[sys.argv.index("--")+1:]
    if "export" in A: export()
    vs=[v for v in next((a[6:].split(",") for a in A if a.startswith("views=")),list(VIEWS)) if v]
    if vs: preview(A[0],vs,int(next((a for a in A if a.isdigit()),64)))
