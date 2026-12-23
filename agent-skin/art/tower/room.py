# The study around the window: hand-cut arch, shafts, tracery, sill with snow, beams, bookcases, sconces, lamp, tapestry, fur.
from kit import *
import numpy as np
R=random.Random(7); X=V((1,0,0)); Y=V((0,1,0)); Z=V((0,0,1))
FACE=2.86; BACK=3.56; RING=.31; CASE_X=2.30   # room face of the arch stones, their outer face, length of an arch stone, front of the bookcases
def fbm(p,s,o=3): return noise.fractal(p*s,1,2,o)
def smooth(a,b,x): t=max(0,min(1,(x-a)/(b-a))); return t*t*(3-2*t)
# ================================================================ materials
def masonry(name,dark,light,frost=0):  # hand-cut stone: a tone and a chisel direction of its own per stone (attribute "tone"), pits, spalls, worn arrises, black joints
    n=N(name); at=n.add("Attribute",attribute_name="tone"); sep=n.add("SeparateColor"); n.link(at.outputs["Color"],sep.inputs[0]); t,ang,hue=sep.outputs
    a=n.noise(3.1,10,.70); b=n.noise(24,9,.76); pit=n.noise(120,5,.7); spots=n.noise(8,5,.6)
    m=n.add("Mapping",vector_type="TEXTURE"); m.inputs["Scale"].default_value=(.020,.020,.16); n.link(n.co,m.inputs["Vector"]); k=n.add("CombineXYZ"); an=n.add("Math",operation="MULTIPLY_ADD"); n.link(ang,an.inputs[0]); an.inputs[1].default_value=2.4; an.inputs[2].default_value=-.4; n.link(an.outputs[0],k.inputs[1]); k.inputs[0].default_value=.5; n.link(k.outputs[0],m.inputs["Rotation"]); cut=n.noise(1,3,.55,m.outputs[0])
    v=n.add("TexVoronoi",feature="SMOOTH_F1"); v.inputs["Scale"].default_value=11; v.inputs["Smoothness"].default_value=.25; w=n.add("VectorMath",operation="ADD"); n.link(n.co,w.inputs[0]); nn=n.add("TexNoise"); nn.inputs["Scale"].default_value=7; n.link(n.co,nn.inputs["Vector"]); ws=n.add("VectorMath",operation="SCALE"); n.link(nn.outputs["Color"],ws.inputs[0]); ws.inputs["Scale"].default_value=.10; n.link(ws.outputs[0],w.inputs[1]); n.link(w.outputs[0],v.inputs["Vector"]); spall=v.outputs["Distance"]
    c=n.mix(n.ramp(a,(.30,0),(.70,1)),dark,light); c=n.mix(n.ramp(t,(0,0),(1,.85)),c,n.mix(1,c,(1.9,1.62,1.34),"MULTIPLY")); c=n.mix(n.ramp(b,(.36,.85),(.56,0)),c,tuple(x*.7 for x in dark)); c=n.mix(n.ramp(b,(.56,0),(.72,.6)),c,tuple(x*1.7 for x in light)); c=n.mix(n.ramp(cut,(.34,.32),(.50,0)),c,dark); c=n.mix(n.ramp(spots,(.60,0),(.68,.45)),c,(.105,.108,.080)); c=n.mix(n.ramp(pit,(.34,.8),(.42,0)),c,(.012,.011,.010))
    c=n.mix(1,c,n.ramp(hue,(0,(.86,.98,1.12)),(.5,(1,1,1)),(1,(1.22,1.0,.76))),"MULTIPLY")
    e=n.add("TexVoronoi",feature="DISTANCE_TO_EDGE"); e.inputs["Scale"].default_value=2.3; n.link(w.outputs[0],e.inputs["Vector"]); crack=n.mix(n.ramp(n.noise(2.6,3),(.58,0),(.64,1)),1,n.ramp(e.outputs["Distance"],(.002,0),(.014,1))); c=n.mix(n.mix(1,.85,crack,"SUBTRACT"),c,(.008,.007,.007))
    c=n.mix(n.cavity(.055),n.mix(.80,c,(.005,.005,.006)),c); c=n.mix(n.mix(n.ramp(n.noise(13),(.38,0),(.62,.85)),0,n.edges(.011,.03,.28)),c,tuple(x*2.1 for x in light))
    h=n.bump(spall,.8,.022,n.bump(a,.7,.045)); h=n.bump(cut,.8,.008,h); h=n.bump(b,1,.022,h); h=n.bump(pit,.8,.006,h); h=n.bump(crack,1,.010,h); r=n.ramp(b,(.3,.95),(.7,.66))
    if frost:  # rime and blown snow where a face looks up, and towards the outer edge; frost=(y where it starts, y where it is thick, how much lies on level faces)
        g=n.add("NewGeometry"); s=n.add("SeparateXYZ"); n.link(h,s.inputs[0]); p=n.add("SeparateXYZ"); n.link(g.outputs["Position"],p.inputs[0]); up=n.ramp(s.outputs["Z"],(.35,0),(.75,frost[2]))
        m=n.add("MapRange"); m.inputs["From Min"].default_value=frost[0]; m.inputs["From Max"].default_value=frost[1]; n.link(p.outputs["Y"],m.inputs[0]); q=n.add("Math",operation="MULTIPLY_ADD"); n.link(m.outputs[0],q.inputs[0]); q.inputs[1].default_value=.55; n.link(n.mix(.5,b,a),q.inputs[2]); rim=n.ramp(q.outputs[0],(.62,0),(.84,.8)); k=n.add("Math",operation="MAXIMUM"); n.link(up,k.inputs[0]); n.link(rim,k.inputs[1]); c=n.mix(k.outputs[0],c,(.60,.68,.80))
    return n.done(c,r,0,h)
WALL=masonry("masonry",(.060,.054,.050),(.235,.206,.172)); ARCHM=masonry("arch_stone",(.085,.079,.076),(.320,.288,.246)); OUTER=masonry("arch_outer",(.080,.081,.086),(.290,.280,.268),frost=(3.30,3.62,1)); SILLM=masonry("sill_stone",(.070,.069,.072),(.255,.246,.235),frost=(2.86,3.34,.0)); TRACE=masonry("tracery_stone",(.110,.104,.100),(.330,.305,.275),frost=(3.33,3.50,.9)); CARVED=masonry("carved_stone",(.105,.097,.088),(.350,.315,.265))
MORTAR=stone("mortar",(.022,.020,.018),(.085,.076,.064),4)
def leath(name,c): return leather(name,c)
SKINS=[leath("skin%d"%i,c) for i,c in enumerate(((.110,.026,.014),(.060,.026,.012),(.150,.070,.026),(.022,.017,.015),(.028,.046,.026),(.024,.036,.058),(.082,.012,.014),(.125,.088,.048)))]; VELL=paper("book_vellum",(.42,.32,.19)); PAGES=paper("page_edge",(.40,.29,.16)); GILT=metal("gilt",(.62,.38,.12),.34); BONE=paper("bone",(.50,.42,.30))
def ice():
    n=N("ice"); return n.done((.80,.90,1),.10,0,n.bump(n.noise(30,3),.5,.004),**{"Transmission Weight":.75,"IOR":1.31,"Subsurface Weight":.3,"Subsurface Radius":(.02,.03,.04)})
ICE=ice(); BEAM=wood("beam",(.016,.009,.005),(.105,.056,.027),"Y",.45); BEAMX=wood("beam_x",(.016,.009,.005),(.105,.056,.027),"X",.45); CASE=wood("case",(.020,.009,.005),(.120,.055,.023),"Y",.5); CASEZ=wood("case_z",(.020,.009,.005),(.120,.055,.023),"Z",.5)
# ================================================================ hand-cut stones: a rounded, chipped, warped block in any curved frame
class Pile:  # many stones in one mesh, each with its own tone
    def __init__(s): s.bm=bmesh.new(); s.la=s.bm.verts.layers.float_color.new("tone")
    def add(s,F,dim,step=.045,r=.012,warp=.008,grain=.0035,chip=.022,skip=(),seed=None):
        seed=R.random()*90 if seed is None else seed; off=V((seed,seed*1.7,-seed)); tone=(R.random(),R.random(),R.random(),1); G=[]
        for D in dim:
            q=min(r,D*.3); k=max(1,round((D-2*q)/step)); G.append([0,q*.4]+[q+(D-2*q)*i/k for i in range(k+1)]+[D-q*.4,D])
        n=[len(g)-1 for g in G]; D=V(dim); cache={}
        def vert(ijk):
            if ijk in cache: return cache[ijk]
            L=V([G[a][ijk[a]] for a in range(3)]); w0=F(L.x/D.x,L.y/D.y,L.z/D.z); c=noise.noise((w0+off)*5.5); rr=min(min(dim)*.42,r*(1+1.1*c)+chip*max(0,noise.noise((w0-off)*11)-.12)); q=V([min(max(L[a],rr),D[a]-rr) for a in range(3)]); d=L-q; nn=d.normalized() if d.length>1e-9 else V((0,0,0)); L=q+nn*rr
            p=F(L.x/D.x,L.y/D.y,L.z/D.z); e=.004; m=F((L.x+nn.x*e)/D.x,(L.y+nn.y*e)/D.y,(L.z+nn.z*e)/D.z)-p; m=m.normalized() if m.length>1e-9 else m
            p+=m*(warp*noise.noise((w0+off)*4.2)+grain*fbm(w0+off,17,3)); v=s.bm.verts.new(p); v[s.la]=tone; cache[ijk]=v; return v
        for a in range(3):
            b,c=(a+1)%3,(a+2)%3
            for side in (0,n[a]):
                if (a,1 if side else 0) in skip: continue
                for i in range(n[b]):
                    for j in range(n[c]):
                        q=[]
                        for x,y in((i,j),(i+1,j),(i+1,j+1),(i,j+1)): t=[0,0,0]; t[a]=side; t[b]=x; t[c]=y; q.append(vert(tuple(t)))
                        s.bm.faces.new(q if side else q[::-1])
    def done(s,name,m,sharp=48):
        bm=s.bm; me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(name,me); col.objects.link(o); me.materials.append(m)
        for p in me.polygons: p.use_smooth=True
        me.set_sharp_from_angle(angle=rad(sharp)); return o
# ---- the arch by length: p,n=along(s); s 0 at the left foot, LEN at the right foot
_P=[arch(i/3000) for i in range(3001)]; _S=[0]
for a,b in zip(_P,_P[1:]): _S.append(_S[-1]+(b-a).length)
LEN=_S[-1]
import bisect
def along(s):
    s=max(0,min(LEN,s)); i=max(1,min(3000,bisect.bisect_left(_S,s))); f=(s-_S[i-1])/max(1e-9,_S[i]-_S[i-1]); p=_P[i-1].lerp(_P[i],f); a,b=_P[max(0,i-14)],_P[min(3000,i+14)]; t=(b-a).normalized(); return p,V((-t.z,0,t.x))
def ring_stones(y0,y1,rmin,rmax,wmin,wmax,m,name,prof,step,sit=0,**kw):  # one order of the arch; prof(w) pushes the soffit away from the opening over the depth w
    pile=Pile(); cuts=[]
    for half in(0,1):
        s=0; c=[0]
        while s<LEN/2-wmax*.75: s+=R.uniform(wmin,wmax)*(1.18 if s<.8 else 1); c.append(min(s,LEN/2))
        c[-1]=LEN/2; cuts+=[(a,b) if not half else (LEN-b,LEN-a) for a,b in zip(c,c[1:])]
    for a,b in cuts:
        rr=R.uniform(rmin,rmax); g=R.uniform(.004,.008); dy=R.uniform(-.012,.012); dn=R.uniform(-.006,.009)+sit; tilt=R.uniform(-.010,.010)
        def F(u,v,w,a=a+g,b=b-g,rr=rr):
            p,n=along(a+(b-a)*u); return p+n*(dn+prof(w)*(1-v)+v*rr+tilt*(u-.5))+Y*(y0+dy-p.y+(y1-y0-dy)*w)
        pile.add(F,((b-a),rr,y1-y0),step,**kw)
    return pile.done(name,m)
splay=lambda w: .085*(1-smooth(0,.52,w))**1.3
ring_stones(FACE,3.17,.27,.36,.17,.27,ARCHM,"arch_order_1",splay,.037,r=.013,warp=.012,grain=.0055,chip=.045,skip=((1,1),(2,1)))
ring_stones(3.275,BACK,.10,.11,.20,.33,OUTER,"arch_order_2",lambda w:.05*smooth(.72,1,w),.056,sit=-.012,r=.014,skip=((1,1),))
# the roll moulding in the nook between both orders, cut in lengths, with a fillet on each side
def sweep(path_a,path_b,prof,m,name,k=22,wob=.0025):  # prof: closed section [(n, y)] around the arch line
    rings=[]
    for i in range(k+1):
        p,n=along(path_a+(path_b-path_a)*i/k); rings.append([V((p.x,0,p.z))+n*(a+wob*fbm(V((p.x,y,p.z)),9))+Y*(y+wob*fbm(V((p.z,y,p.x)),8)) for a,y in prof])
    return obj(name,loft(rings),m)
def cable(a,b,r=.043,pitch=.105,m=10):  # a rope twist cut in stone
    k=max(6,int((b-a)/.0165)); rings=[]
    for i in range(k+1):
        s=a+(b-a)*i/k; p,n=along(s); q=V((p.x,3.222,p.z)); row=[]
        for j in range(m): th=math.pi*(.36+1.28*j/(m-1)); g=abs(math.sin(1.5*th+math.pi*s/pitch)); rr=r*(.70+.36*g**.6)+.003*noise.noise(q*9+n*th)-.010*max(0,noise.noise(q*6+V((th,0,3)))-.25); row.append(q+n*(.016+rr*math.cos(th))+Y*(rr*math.sin(th)))
        rings.append(row+[q+n*.09+Y*-.03,q+n*.09+Y*.03])
    return obj("roll",loft(rings),CARVED)
s=0
while s<LEN-.05: e=min(LEN,s+R.uniform(.34,.52)); e=LEN if LEN-e<.2 else e; cable(s+.0025,e-.0025); s=e
# ---- the mortar bed behind everything: closes the wall, black and deep between the stones
def bed():
    bm=bmesh.new(); K=90; rows=[]
    for i in range(K+1):
        p,n=along(LEN*i/K); q=p+n*.034; th=math.atan2(q.z-1.2,q.x); far=V((max(-5,min(5,q.x*9)),0,max(-.3,min(4.6,1.2+(q.z-1.2)*9)))); rows.append([bm.verts.new((x,y,z)) for x,y,z in((far.x,FACE+.062,far.z),(q.x,FACE+.062,q.z),(q.x,BACK-.02,q.z),(far.x,BACK-.02,far.z))])
    for a,b in zip(rows,rows[1:]):
        for i in range(3): bm.faces.new((a[i],a[i+1],b[i+1],b[i]))
    me=bpy.data.meshes.new("bed"); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); return me
obj("mortar_bed",bed(),MORTAR); obj("under",box(9.2,.60,.9),MORTAR,at=(0,BACK-.32,SILL-.07-.45))
# ---- coursed wall around it: uneven courses, stones of uneven length, cut to the back of the arch ring
def ring_x(z,off):  # where the back of the arch ring stands at height z
    lo,hi=0,LEN/2
    for _ in range(30):
        m=(lo+hi)/2; p,n=along(m); lo,hi=(m,hi) if (p+n*off).z<z else (lo,m)
    p,n=along(lo); return -(p+n*off).x
wall=Pile()
for sd in(-1,1):
    z=1.50 if sd<0 else 1.12
    while z<2.86:
        h=R.choice((.15,.19,.23,.26))*R.uniform(.92,1.08); a0,a1=ring_x(z+.006,RING),ring_x(z+h-.006,RING); x0,x1=a0,a1
        while min(x0,x1)<2.76:
            w=R.uniform(.20,.46); e0=max(x0+.08,(x0+x1)/2+w+R.uniform(-.01,.01)); e1=e0+R.uniform(-.012,.012); g=.007; out=R.uniform(-.014,.016); lean=R.uniform(-.012,.012)
            def F(u,v,w_,x0=x0,x1=x1,e0=e0,e1=e1,z=z,h=h):
                a=x0+(x1-x0)*v+g; b=e0+(e1-e0)*v-g; return V((sd*(a+(b-a)*u),FACE+.030-out+lean*(u-.5)+w_*.10,z+g+(h-2*g)*v))
            wall.add(F,(max(.09,(e0+e1-x0-x1)/2),h,.10),.055,r=.015,warp=.014,grain=.005,chip=.045,skip=((2,1),)); x0,x1=e0,e1
        z+=h
o=wall.done("wall",WALL); o.data.flip_normals()  # right side is mirrored below
bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free()
# ================================================================ sill, snow, icicles
sill=Pile(); x=-2.62
while x<2.6:
    w=R.uniform(.55,.95); e=2.62 if 2.62-x-w<.4 else x+w; dz=R.uniform(-.006,.006); dy=R.uniform(-.012,.012)
    def F(u,v,w_,x=x,e=e): return V((x+.004+(e-x-.008)*u,FACE-.10+dy+.86*v,SILL-.115+dz+.115*w_-.012*v*0-.018*smooth(.86,1,v)))
    sill.add(F,(e-x,.86,.115),.075,r=.020,warp=.008,chip=.035,skip=((2,0),)); x=e
sill.done("sill",SILLM)
SH=1.955; SHY=3.36   # the side shafts
def snowfield(name,x0,x1,y0,y1,nx,ny,hgt,base,m=SNOW):
    bm=bmesh.new(); g=[[bm.verts.new((x0+(x1-x0)*i/nx,y0+(y1-y0)*j/ny,base+hgt(x0+(x1-x0)*i/nx,y0+(y1-y0)*j/ny))) for i in range(nx+1)] for j in range(ny+1)]
    for a,b in zip(g,g[1:]):
        for i in range(nx): 
            q=(a[i],a[i+1],b[i+1],b[i])
            if max(v.co.z for v in q)>base-.012: bm.faces.new(q)
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context="VERTS"); me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return obj(name,me,m)
def drift(x,y):
    p=V((x,y,3)); v=(y-FACE)/(BACK-FACE); h=-.075+.105*smooth(.05,1.05,v)+.030*fbm(p,2.1,3)+.010*fbm(p,9,2)+.006*noise.noise(V((x*3+y*9,y*4,1))*3)
    h+=.115*smooth(1.75,2.36,abs(x))*smooth(-.05,.7,v)+.030*smooth(.42,.0,abs(abs(x)-SH-.02))*smooth(.0,.6,v)  # piled in the corners and at the feet of the shafts
    return h-.10*smooth(.965,1.05,v)-.02*smooth(.10,-.1,v)
snowfield("sill_snow",-2.35,2.35,FACE-.06,BACK+.03,170,34,drift,SILL)
def icicle(p,l,r,seed):
    n=6; k=max(4,int(l/.022)); rings=[]
    for i in range(k+1):
        t=i/k; q=r*((1-t)**.85*(1+.16*math.sin(t*l*170+seed)+.12*noise.noise(V((seed,t*l*40,0))))+.05); c=V((.010*noise.noise(V((seed,t*2,1))),.008*noise.noise(V((seed,t*2,5))),-l*t)); rings.append([p+c+V((q*math.cos(2*math.pi*j/n),q*math.sin(2*math.pi*j/n),0)) for j in range(n)])
    return rings
def icicles(name,items):
    for i,(p,l,r) in enumerate(items): obj(name,loft(icicle(p,l,r,i*3.7)),ICE)
IC=[]
for sd in(0,1):
    s=.98
    while s<LEN/2-.15:
        q,nr=along(s if not sd else LEN-s); mid=smooth(1.9,1.25,abs(q.x)); c=max(0,noise.noise(V((s*3.1,sd*7,2)))+.35); l=(.05+.24*c*R.random())*(1-.72*mid)
        if c>.12: IC.append((q+nr*.03+Y*(BACK-.035-R.random()*.03-3),l,.006+.028*l))
        s+=R.uniform(.018,.075)
icicles("icicle",IC)
# ================================================================ side shafts: moulded foot, ring, carved capital
def lathe(name,pr,m,at,n=36,wob=.0018): 
    o=obj(name,turn(pr,n),m,at=at)
    for v in o.data.vertices: p=v.co+V(at); f=1+wob*18*noise.noise(p*7); v.co.x*=f; v.co.y*=f
    return o
def octa(name,pr,m,at,n=8,rot=math.pi/8): o=obj(name,turn(pr,n),m,.004,2,at=at); o.rotation_euler.z=rot; return o
def leaf(at,ang,r0,h,w,curl,m=CARVED,lob=5):  # one carved leaf that hugs the bell and rolls over at the tip
    bm=bmesh.new(); g=[]; K=12
    for i in range(K+1):
        t=i/K; roll=max(0,(t-.62)/.38); z=h*(t if t<.62 else .62+.38*math.sin(roll*math.pi*.78)*.62); r=r0+.012*math.sin(t*math.pi*.5)+curl*smooth(.25,1,t)*(1 if t<.86 else 1-(t-.86)*1.2); ww=w*(math.sin(math.pi*min(1,.16+.84*t)*.92))**.6*(1+.20*abs(math.sin(t*math.pi*lob)))
        row=[]
        for j in range(-3,4): u=j/3; a=ang+u*ww/(r0+.03); rr=r+.0085*(1-abs(u))**2-.012*u*u+.0045*math.cos(u*math.pi*4)*(1-t*.5); row.append(bm.verts.new((rr*math.cos(a),rr*math.sin(a),z-.010*u*u*roll)))
        g.append(row)
    for a,b in zip(g,g[1:]):
        for i in range(6): bm.faces.new((a[i],a[i+1],b[i+1],b[i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new("leaf"); bm.to_mesh(me); bm.free(); o=obj("leaf",me,m,at=at); s=o.modifiers.new("t","SOLIDIFY"); s.thickness=.010; s.offset=-1; return o
CAP=1.60   # underside of the capital
def shaft(sd):
    b=V((sd*SH,SHY,0)); octa("shaft_foot",[(.128,SILL-.05),(.128,SILL+.075),(.112,SILL+.090),(.104,SILL+.092)],CARVED,b)
    lathe("shaft_foot",[(.106,SILL+.088),(.112,SILL+.100),(.112,SILL+.114),(.100,SILL+.126),(.080,SILL+.134),(.074,SILL+.146),(.078,SILL+.156),(.090,SILL+.164),(.092,SILL+.176),(.084,SILL+.188),(.064,SILL+.196)],CARVED,b)
    pr=[]; 
    for i in range(27): z=SILL+.19+(CAP-SILL-.19)*i/26; pr.append((.0575-.002*math.sin(i*.4),z))
    o=lathe("shaft",pr,CARVED,b,28)
    for z0 in(1.10,): lathe("shaft_ring",[(.056,z0-.030),(.068,z0-.026),(.074,z0-.016),(.066,z0-.008),(.080,z0),(.066,z0+.008),(.074,z0+.016),(.068,z0+.026),(.056,z0+.030)],CARVED,b)
    lathe("cap_neck",[(.056,CAP-.02),(.070,CAP-.014),(.076,CAP-.002),(.070,CAP+.010),(.058,CAP+.016)],CARVED,b)
    lathe("cap_bell",[(.057,CAP+.01),(.060,CAP+.05),(.068,CAP+.09),(.086,CAP+.125),(.104,CAP+.145)],CARVED,b)
    for i in range(8): leaf(b+Z*(CAP+.012),math.pi/4*i+R.uniform(-.04,.04),.060,.105*R.uniform(.95,1.05),.030,.030)
    for i in range(8): leaf(b+Z*(CAP+.030),math.pi/4*(i+.5),.062,.145*R.uniform(.96,1.04),.034,.056)
    octa("cap_abacus",[(.106,CAP+.142),(.122,CAP+.148),(.124,CAP+.160),(.112,CAP+.168),(.126,CAP+.180),(.148,CAP+.192),(.150,CAP+.226),(.140,CAP+.232)],CARVED,b)
    p=[V((sd*(SH+dx),SHY,z)) for dx,z in((0,CAP+.22),(0,CAP+.32))]; octa("cap_block",[(.112,CAP+.225),(.112,CAP+.42)],CARVED,b)
for sd in(-1,1): shaft(sd)
# ================================================================ crown tracery: a rib that leaves the arch above the shafts and holds a row of cusped rings
TY=3.36; XE=1.72
def az(x):
    lo,hi=0,LEN/2
    for _ in range(28):
        m=(lo+hi)/2; lo,hi=(m,hi) if along(m)[0].x<-abs(x) else (lo,m)
    return along(lo)[0].z
def rib_z(x): d=max(0,1-(abs(x)/XE)**1.25); return az(x)-.298*d**.92+.008
def bar(path,w,d,m=TRACE,name="tracery",closed=False,front=.35):  # chamfered bar through a path in the plane y=TY
    n=len(path); rings=[]; sec=[(-.5,-front),(-.16,-.5),(.16,-.5),(.5,-front),(.5,front),(.16,.5),(-.16,.5),(-.5,front)]
    for i,p in enumerate(path):
        a=path[(i-1)%n] if closed or i else p; b=path[(i+1)%n] if closed or i<n-1 else p; t=(b-a).normalized(); s=V((-t.z,0,t.x)); k=1+.10*fbm(p,14,2); rings.append([p+s*(u*w*k)+Y*(v*d) for u,v in sec])
    if closed: rings.append(rings[0])
    me=loft(rings,cap=not closed); return obj(name,me,m)
rib=[V((x,TY,rib_z(x))) for x in [-XE+2*XE*i/90 for i in range(91)]]; bar(rib,.046,.120)
def cusped(cx,cz,r,foils=4,rot=0):
    bar([V((cx+r*math.cos(2*math.pi*i/26),TY,cz+r*math.sin(2*math.pi*i/26))) for i in range(26)],.031,.095,closed=True)
    ri=r-.012; f=ri*(.47 if foils==4 else .50); dc=ri-f; sp=max((k*.01 for k in range(100,300)),key=lambda q:-abs(math.sin(q)-math.tan(math.pi/foils)*(dc/f+math.cos(q)))); pts=[]
    for k in range(foils):
        a=rot+2*math.pi*k/foils; c=V((cx+math.cos(a)*dc,TY,cz+math.sin(a)*dc)); pts+=[c+V((math.cos(a-sp+2*sp*j/8)*f,0,math.sin(a-sp+2*sp*j/8)*f)) for j in range(9)]
    bar(pts,.016,.055,closed=True,front=.30)
def gap(x): a=az(x); b=rib_z(x)+.020; return (a+b)/2,(a-b)/2
z,r=gap(0); cusped(0,z-.004,r-.004,4,math.pi/4); xs=r
for sd in(-1,1):
    x=xs
    for k in range(9):
        for _ in range(12): z,r=gap(x+(r if _ else .1))
        if r<.030: break
        cusped(sd*(x+r),z,r*.985,3 if r<.08 else 4,math.pi/2 if r<.08 else math.pi/4+sd*.12*k); x+=2*r-.004
icicles("icicle",[(V((x,TY+.02,rib_z(x)-.021)),R.uniform(.010,.030)*(1+3*smooth(1.0,1.6,abs(x))),.005) for x in [R.uniform(-1.7,1.7) for _ in range(34)]])
for x0,x1 in((-1.68,-.9),(-.72,-.1),(.05,.95),(1.05,1.66)):  # snow lying on the rib
    P=[V((x0+(x1-x0)*i/22,TY+.012,rib_z(x0+(x1-x0)*i/22)+.017)) for i in range(23)]; obj("rib_snow",tube(P,lambda t:.004+.019*math.sin(math.pi*t)**.5*(1+.5*math.sin(t*23+x0)),8),SNOW)
# ================================================================ beams on carved corbels
def timber(name,a,b,w,h,m,seed=0,k=26,bow=.012):  # an adzed beam from a to b, edges waney and chipped
    a,b=V(a),V(b); d=(b-a).normalized(); s=d.cross(Z).normalized(); u=s.cross(d).normalized(); rings=[]
    sec=[]; c=.12
    for (x0,z0),(x1,z1) in zip([(-.5+c,-.5),(.5,-.5+c),(.5-c,.5),(-.5,.5-c)],[(.5-c,-.5),(.5,.5-c),(-.5+c,.5),(-.5,-.5+c)]): sec+=[(x0+(x1-x0)*i/4,z0+(z1-z0)*i/4) for i in range(5)]
    for i in range(k+1):
        t=i/k; p=a.lerp(b,t)+u*(-bow*math.sin(math.pi*t)); ring=[]
        for x,z in sec:
            q=p+s*(x*w)+u*(z*h); f=1+.055*noise.noise(q*3+V((seed,0,0)))+.030*noise.noise(q*13)-.05*max(0,noise.noise(q*7+V((3,seed,1)))-.1); ring.append(p+s*(x*w*f)+u*(z*h*f))
        rings.append(ring)
    return obj(name,loft(rings),m)
def peg(p,d,r=.013,m=None): o=obj("peg",turn([(r,-.02),(r*1.05,.008),(r*.8,.014),(0.001,.016)],9),m or OAKZ,at=p); o.rotation_euler=V(d).to_track_quat("Z","Y").to_euler(); return o
def balls(parts,seg=(16,10)):
    bm=bmesh.new()
    for c,r,e in parts: bmesh.ops.create_uvsphere(bm,u_segments=seg[0],v_segments=seg[1],radius=1,matrix=Matrix.Translation(V(c))@Euler(e).to_matrix().to_4x4()@Matrix.Diagonal((*r,1)))
    me=bpy.data.meshes.new("balls"); bm.to_mesh(me); bm.free(); return me
def blob(parts,name,m,voxel=.007,at=(0,0,0),tz=0,scale=1,rel=2,ratio=1,cuts=None):  # carve: masses [(centre, radii, euler)] melted together, then hollows cut out
    o=obj(name,balls(parts),m,at=at); o.rotation_euler.z=tz; o.scale=(scale,)*3
    def melt(rel): r=o.modifiers.new("r","REMESH"); r.mode="VOXEL"; r.voxel_size=voxel; r.use_smooth_shade=True; s=o.modifiers.new("s","SMOOTH"); s.factor=.5; s.iterations=rel
    melt(rel)
    if cuts: c=bpy.data.objects.new("cut",balls(cuts)); col.objects.link(c); c.parent=o; c.hide_render=True; c.hide_viewport=False; c.display_type="WIRE"; b=o.modifiers.new("c","BOOLEAN"); b.operation="DIFFERENCE"; b.object=c; b.solver="EXACT"; b.use_self=True; melt(1)
    if ratio<1: d=o.modifiers.new("d","DECIMATE"); d.ratio=ratio
    if cuts:  # bake it, so that the cutter does not stay in the scene
        bpy.context.view_layer.update(); me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data=me; bpy.data.objects.remove(c)
    return o
def beast_head(at,scale=1,m=CARVED,tz=0):  # looks towards -Y: heavy brow, blunt muzzle with tusks, curled horns, a mane in thick locks. Our own beast
    P=[((0,.05,0),(.082,.09,.095),(0,0,0)),((0,-.035,-.020),(.050,.085,.044),(.25,0,0)),((0,-.118,-.034),(.034,.036,.028),(0,0,0)),((0,-.085,-.018),(.026,.060,.026),(.30,0,0)),((0,-.030,-.072),(.030,.070,.014),(.10,0,0)),((0,-.03,.040),(.015,.080,.020),(.38,0,0))]; C=[]
    for s in(-1,1):
        P+=[((s*.046,-.050,.037),(.044,.022,.013),(0,s*.62,s*-.35)),((s*.041,-.050,.007),(.0135,.011,.0125),(0,0,0)),((s*.050,-.040,-.024),(.022,.045,.013),(0,s*-.3,s*.3)),((s*.018,-.146,-.026),(.012,.011,.010),(0,0,0)),((s*.030,-.112,-.062),(.0065,.008,.026),(-.15,0,0))]
        C+=[((s*.043,-.066,.006),(.019,.018,.0040),(0,s*.45,0)),((s*.018,-.158,-.028),(.0060,.008,.0050),(0,0,0)),((s*.030,-.085,-.0600),(.030,.085,.0070),(.10,0,0)),((s*.064,-.052,.006),(.014,.03,.013),(0,0,0)),((s*.034,-.076,.020),(.013,.020,.005),(0,s*.5,0)),((s*.012,-.118,.012),(.004,.03,.004),(.4,0,s*.2)),((s*.020,-.092,.018),(.004,.028,.004),(.4,0,s*.3))]
        for i in range(15): a=i/14*5.0; q=.070*(1-i/20); P.append(((s*(.070+.058*math.sin(min(a,1.57))),-.005+q*math.sin(a)*.95,.050+q*math.cos(a)),(.0255-.0012*i,)*3,(0,0,0)))
        for i in range(6): a=i*.42; P.append(((s*(.074+.014*math.sin(a+.4)),.004+.020*i,-.058+.004*i-.02*(i%2)),(.0125,.0115,.046),(.25,s*(.30-.08*i),0)))
    for i in range(5): P.append(((-.044+.022*i,-.030+.012*abs(i-2),-.108-.012*(i%2)),(.011,.012,.034),(.35,(-2+i)*-.13,0)))
    o=blob(P,"corbel_beast",m,.0050,at,tz,scale,1,.26,C); o.rotation_euler.x=.42; return o
BX=2.10; BZ=2.50; BH=.30; BW=.25   # beams that run into the room, over the bookcases
for sd in(-1,1):
    timber("beam",(sd*BX,-.6,BZ+.03),(sd*BX,FACE+.05,BZ),BW,BH,BEAM,sd*3); 
    for y,h in((2.56,.15),(1.7,.15)): timber("joist",(sd*2.9,y,BZ+.055),(sd*(BX+.06),y,BZ+.055),.15,.17,BEAMX,y,14,.004); peg((sd*(BX-.0),y-.02,BZ-BH/2+.004),(0,0,-1)); 
    for y in(2.50,2.62): peg((sd*(BX-BW/2+.003),y,BZ+.03),(-sd,0,0))
    # iron strap round the beam, with nails
    for y in(2.36,):
        S=[V((sd*BX+a*(BW/2+.004),y,BZ+b*(BH/2+.004))) for a,b in((-1,.9),(-1,0),(-1,-.86),(-.86,-1),(0,-1),(.86,-1),(1,-.86),(1,0),(1,.9))]; bm=bmesh.new(); q=[[bm.verts.new(p+Y*(dy+.004*math.sin(p.z*40))) for dy in(-.022,.022)] for p in S]; [bm.faces.new((a[0],a[1],b[1],b[0])) for a,b in zip(q,q[1:])]; me=bpy.data.meshes.new("strap"); bm.to_mesh(me); bm.free(); o=obj("strap",me,IRON); t=o.modifiers.new("t","SOLIDIFY"); t.thickness=.007; t.offset=0
        for a,b,n in((-1,.3,(-1,0,0)),(-1,-.5,(-1,0,0)),(-.4,-1,(0,0,-1)),(.4,-1,(0,0,-1)),(1,.3,(1,0,0)),(1,-.5,(1,0,0))): p=peg((sd*BX+a*(BW/2+.006),y+.004,BZ+b*(BH/2+.006)),n,.009,IRON)
    cz=BZ-BH/2; pile=Pile()
    def F(u,v,w): return V((sd*BX+(u-.5)*.30,FACE-.16+.30*v,cz-.062+.058*w))
    pile.add(F,(.30,.30,.058),.035,r=.010,warp=.004,chip=.018); pile.done("corbel_slab",CARVED); beast_head((sd*BX,FACE-.050,cz-.190),1.20,CARVED,-sd*.50)
# ================================================================ books: rounded backs with raised bands, boards, page blocks
def book_mesh(h,t,d,skin,bands=4,gilt=True,seed=0):  # spine looks to +X at x=0, thickness on Y, stands on z=0
    q=random.Random(seed); bm=bmesh.new(); mi=[]
    def cube(x0,x1,y0,y1,z0,z1,m,j=.0012):
        vs=[bm.verts.new((x+q.uniform(-j,j),y+q.uniform(-j,j)*.4,z+q.uniform(-j,j))) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)]
        for f in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)): bm.faces.new([vs[i] for i in f]).material_index=m
    b=.0032; cube(-d,-.004,-t/2,-t/2+b,0,h,0); cube(-d,-.004,t/2-b,t/2,0,h,0); cube(-d+.004,-.003,-t/2+b,t/2-b,.004,h-.005,1,.0008)
    zs=[(0,0,0),(.004,.0018,0)]; 
    for i in range(bands): z=h*(.14+.72*(i+.5)/bands+q.uniform(-.004,.004)); zs+=[(z-.0075,0,2 if gilt else 0),(z-.0050,.0002,0),(z-.0032,.0024,0),(z+.0032,.0024,0),(z+.0050,.0002,2 if gilt else 0),(z+.0075,0,0)]
    zs+=[(h-.004,.0018,0),(h,-.0008,0)]; g=[]; bul=min(.010,t*.24)
    for z,e,m in zs: g.append([bm.verts.new((-.006+(bul+.006)*math.cos(a)**.7+e*math.cos(a)**.5+q.uniform(-.0004,.0004),(t/2-.0012)*math.sin(a)/math.sin(1.45),z)) for a in [-1.45+2.9*i/6 for i in range(7)]])
    for a,c,(z,e,m) in zip(g,g[1:],zs):
        for i in range(6): bm.faces.new((a[i],a[i+1],c[i+1],c[i])).material_index=m
    bm.faces.new(g[-1]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new("book"); bm.to_mesh(me); bm.free()
    for m in(skin,PAGES,GILT): me.materials.append(m)
    for p in me.polygons: p.use_smooth=True
    me.set_sharp_from_angle(angle=rad(40)); return me
def book(at,sd,h,t,d,skin=None,lean=0,flat=None,name="book"):  # flat: angle when lying down
    skin=skin or (VELL if R.random()<.10 else R.choice(SKINS)); me=book_mesh(h,t,d,skin,R.choice((3,4,4,5)),R.random()<.62,R.randrange(9999)); o=bpy.data.objects.new(name,me); col.objects.link(o); o.location=at; face=math.pi if sd>0 else 0
    o.rotation_mode="XYZ"; o.rotation_euler=(lean,0,face+R.uniform(-.03,.03)) if flat is None else Euler((math.pi/2,0,face+flat)); return o
def shelf_row(sd,z,y0,y1,room,x=None,skipper=.06):  # fill from the window end y1 back to y0
    y=y1; x=x or CASE_X; stack=0
    while y>y0:
        k=R.random()
        if k<skipper and stack==0:  # a small pile lying flat, spines out
            w=R.uniform(.15,.19); zz=z
            for i in range(R.choice((3,4))): t=R.uniform(.022,.045); book((sd*(x+.03+R.uniform(0,.02)),(y if sd<0 else y-w)+R.uniform(-.008,.008),zz+t/2),sd,w,t,.20,flat=0); zz+=t+.001
            y-=w+.012; stack=1; continue
        h=room*(R.uniform(.80,1.0) if R.random()<.75 else R.uniform(.60,.80)); t=R.choice((.026,.034,.040,.046,.056,.070))*R.uniform(.9,1.15); lean=0
        if k>.90: lean=R.uniform(.06,.16); y-=h*math.sin(lean)*.55
        book((sd*(x+R.uniform(.012,.050)),y-t/2,z),sd,h,t,R.uniform(.17,.24),lean=lean*(1 if sd<0 else 1)); y-=t+R.uniform(.0005,.004)+(h*math.sin(lean)*.5 if lean else 0)
def plank(sd,x0,x1,y0,y1,z,t,m=CASE,name="shelf"):
    pile=Pile()
    def F(u,v,w): return V((sd*(x0+(x1-x0)*u),y0+(y1-y0)*v,z-t*w-.004*math.sin(math.pi*v)))
    pile.add(F,(x1-x0,y1-y0,t),.13,r=.006,warp=.003,grain=.001,chip=.014); o=pile.done(name,m); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
def post(sd,x0,x1,y0,y1,z0,z1):  # upright with a chip-carved front face
    pile=Pile()
    def F(u,v,w): return V((sd*(x0+(x1-x0)*u),y0+(y1-y0)*v,z0+(z1-z0)*w))
    pile.add(F,(x1-x0,y1-y0,z1-z0),.13,r=.007,warp=.003,grain=.001,chip=.012); o=pile.done("post",CASEZ); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free()
    k=0; z=z0+.05
    while z<z1-.06: q=obj("chip",turn([(.024,0),(.012,.006),(.004,.007)],4),CASEZ,at=(sd*(x0+.0005),(y0+y1)/2,z)); q.rotation_euler=(math.pi/4 if 0 else 0,-sd*math.pi/2,0); q.scale=(1.25,.8,1); z+=.066
def bookcase(sd,levels,top):
    post(sd,CASE_X-.012,CASE_X+.34,2.775,2.835,.30,top); post(sd,CASE_X-.012,CASE_X+.34,2.24,2.30,.30,top); obj("case_back",box(.03,1.0,top-.1),CASEZ,at=(sd*(CASE_X+.34),2.42,(top+.3)/2))
    for a,b in zip(levels,levels[1:]+[top-.02]): plank(sd,CASE_X-.004,CASE_X+.33,2.28,2.80,a,.032); shelf_row(sd,a+.001,2.40,2.772,b-a-.045)
    plank(sd,CASE_X-.045,CASE_X+.36,1.98,2.845,top+.036,.042); plank(sd,CASE_X-.026,CASE_X+.35,2.0,2.84,top-.004,.020)
L_TOP=1.70; R_TOP=1.30
bookcase(-1,[.40,.735,1.055,1.385],L_TOP); bookcase(1,[.36,.68,.985],R_TOP)
for sd in(-1,1): obj("side_wall",box(.2,7,4.6),WALL,at=(sd*2.80,-.4,1.9))
obj("floor",box(6.4,7.2,.1),OAK,at=(0,-.4,-.05))
# ================================================================ iron: two sconces and a hanging lamp
def candle(p,r,h,name,power=None,seed=0):  # a burnt-down candle with runs of wax; its flame is an object of its own, standing on the wick
    pr=[(r*1.02,0),(r,h*.3),(r*.98,h*.86),(r*1.06,h*.95),(r*.98,h),(r*.72,h-.004),(r*.2,h-.007)]; o=obj("candle_wax",turn(pr,18),WAX,at=p)
    for v in o.data.vertices: a=math.atan2(v.co.y,v.co.x); k=1+.10*noise.noise(V((math.cos(a)*1.6,math.sin(a)*1.6,v.co.z*9+seed))); v.co.x*=k; v.co.y*=k; v.co.z+=.006*noise.noise(V((math.cos(a),math.sin(a),seed)))*(v.co.z>h*.8)
    for i in range(6): a=i*1.05+seed; l=h*R.uniform(.25,.95); obj("candle_wax",tube([V(p)+V((math.cos(a)*r*1.0,math.sin(a)*r*1.0,h-.002-l*k/5)) for k in range(6)],lambda t:.0022+.0030*t**2,6),WAX)
    obj("wick",tube([V(p)+Z*(h-.008),V(p)+Z*(h+.004),V(p)+V((.0015,0,h+.011))],.0011,5),IRON); f=obj(name,turn([(.0008,0),(.0046,.004),(.0076,.012),(.0072,.022),(.0046,.037),(.0018,.052),(.0002,.062)],12),FLAME,at=V(p)+Z*(h+.004))
    f.visible_shadow=False
    if power: lamp("l_"+name,V(p)+Z*(h+.03),power,size=.012)
def scroll(c,ax,r0,turns,start,sgn,steps=26): return [V(c)+V(ax)*(r0*(1-.86*i/steps)*math.cos(start+sgn*turns*2*math.pi*i/steps))+Z*(r0*(1-.86*i/steps)*math.sin(start+sgn*turns*2*math.pi*i/steps)) for i in range(steps+1)]
for i,sd in((1,-1),(2,1)):
    A=V((sd*2.485,FACE-.004,1.90)); F0=V((sd*2.085,2.42,1.868)); d=(F0-A); d.z=0; L=d.length; d.normalize()
    pl=[]; 
    for k in range(29): v=k/28; w=.030*(math.sin(math.pi*min(1,v*1.03+.02))**.7)*(1+.45*math.cos(v*math.pi*4)); pl.append((w,-.13+.26*v))
    bm=bmesh.new(); g=[[bm.verts.new(A+X*(w*u)+Z*z+Y*(-.010+.006*u*u)) for u in(-1,-.4,.4,1)] for w,z in pl]; [bm.faces.new((a[j],a[j+1],b[j+1],b[j])) for a,b in zip(g,g[1:]) for j in range(3)]; me=bpy.data.meshes.new("plate"); bm.to_mesh(me); bm.free(); o=obj("sconce_iron",me,IRON); s=o.modifiers.new("t","SOLIDIFY"); s.thickness=.006; s.offset=0
    for z in(-.095,.095): peg(A+Z*z-Y*.012,(0,-1,0),.008,IRON)
    arm=[A+d*(L*t)+Z*(-.03-.105*math.sin(math.pi*t**.8)+.045*t-.018) for t in [k/18 for k in range(19)]]; obj("sconce_iron",tube(arm,lambda t:.0095-.003*t,7),IRON)
    obj("sconce_iron",tube(scroll(A+d*(L*.40)-Z*.060,d,.058,1.35,math.pi*.55,-1),lambda t:.0065-.0035*t,6),IRON); obj("sconce_iron",tube(scroll(A+d*(L*.76)-Z*.062,d,.038,1.2,math.pi*.35,1),lambda t:.0055-.003*t,6),IRON)
    o=obj("sconce_iron",turn([(.004,-.030),(.010,-.022),(.007,-.012),(.026,-.006),(.056,.004),(.070,.018),(.073,.018),(.071,.013),(.057,0),(.020,-.008)][:7]+[(.066,.016),(.052,.007),(.030,.003),(.026,.004),(.026,.032),(.029,.034),(.029,.037),(.022,.037),(.021,.012),(.001,.012)],24),IRON,at=F0)
    for v in o.data.vertices:
        q=math.hypot(v.co.x,v.co.y)
        if q>.04: a=math.atan2(v.co.y,v.co.x); v.co.z+=.006*math.cos(a*6)*(q-.04)/.03
    candle(F0+Z*.012,.0195,.112,"flame_sconce_%d"%i,None,i)
def chain(p,n,s=.030): 
    ring=[V((.0085*math.cos(a),0,s*.60*math.sin(a))) for a in [2*math.pi*k/10 for k in range(10)]]; bm=bmesh.new(); vs=[]
    for k,q in enumerate(ring):
        c=q.normalized(); vs.append([bm.verts.new(q+c*(.0027*math.cos(b))+Y*(.0027*math.sin(b))) for b in(0,1.57,3.14,4.71)])
    for a,b in zip(vs,vs[1:]+vs[:1]): [bm.faces.new((a[j],a[(j+1)%4],b[(j+1)%4],b[j])) for j in range(4)]
    me=bpy.data.meshes.new("link"); bm.to_mesh(me); bm.free(); me.materials.append(IRON); [setattr(f,"use_smooth",True) for f in me.polygons]
    for k in range(n): o=bpy.data.objects.new("chain",me); o.location=V(p)+Z*(s*k*.98); o.rotation_euler=(R.uniform(-.06,.06),R.uniform(-.06,.06),(k%2)*math.pi/2+.4); col.objects.link(o)
def lantern(at,r=.078,h=.185):
    P=V(at); six=[2*math.pi*k/6+.32 for k in range(6)]
    def hexa(pr,m=IRON,b=.0015): o=obj("lamp_iron",turn(pr,6),m,b,2,at=P); o.rotation_euler.z=.32; return o
    hexa([(.004,-.050),(.012,-.040),(.006,-.028),(.022,-.018),(.052,-.012),(r+.012,-.006),(r+.014,.004),(r+.004,.010),(r-.012,.010),(.02,.006)]); hexa([(r-.010,h),(r+.004,h),(r+.022,h+.004),(r+.024,h+.011),(r+.010,h+.018),(.056,h+.044),(.034,h+.058),(.034,h+.074),(.042,h+.080),(.030,h+.092),(.010,h+.108),(.008,h+.118)])
    for a in six:
        e=V((math.cos(a),math.sin(a),0)); obj("lamp_iron",tube([P+e*(r+.001+.006*math.sin(k/8*math.pi*2.0))+Z*(.008+(h-.006)*k/8) for k in range(9)],.0048,6),IRON); obj("lamp_iron",tube([P+e*(r+.020)+Z*(h+.010),P+e*(r+.040)+Z*(h+.004),P+e*(r+.048)+Z*(h+.018),P+e*(r+.040)+Z*(h+.026)],lambda t:.0046-.003*t,6),IRON)
        e2=V((math.cos(a+math.pi/3),math.sin(a+math.pi/3),0)); 
        for z0,z1 in((.05,.115),(.115,.05)): obj("lamp_iron",tube([P+(e*(1-t)+e2*t)*(r-.001)+Z*(z0+(z1-z0)*t+.02) for t in(0,.25,.5,.75,1)],.0022,5),IRON)
        obj("lamp_iron",tube([P+e*(r+.002)+Z*.150,P+e2*(r+.002)+Z*.150],.0030,5),IRON)
    obj("lamp_iron",tube([P+V((.013*math.cos(b),0,h+.128+.013*math.sin(b))) for b in [2*math.pi*k/14 for k in range(15)]],.0032,6),IRON); chain(P+Z*(h+.154),22); candle(P+Z*.008,.022,.075,"flame_lamp",2.2,3)
LP=(-1.40,2.20,1.80); lantern(LP)
# ================================================================ tapestry: woven picture painted here by script, hung over the right bookcase
def woven(w=360,h=520):
    y,x=np.mgrid[0:h,0:w].astype(float); u=x/w; v=y/h; img=np.zeros((h,w,4)); img[...,3]=1; rng=np.random.default_rng(4)
    def put(m,c): img[m,:3]=c
    red,blue,gold,cream,dark=(.30,.040,.030),(.035,.065,.125),(.58,.35,.11),(.52,.43,.29),(.03,.02,.018); put(np.ones((h,w),bool),red); ex=np.minimum(x,w-1-x); ey=np.minimum(y,h-1-y); e=np.minimum(ex,ey)
    put(e<64,blue); put((e>58)&(e<64),gold); put((e>5)&(e<10),gold); along_=np.where(ex<ey,y,x)
    for ph,c in((0,cream),(math.pi,gold)): put((np.abs(e-34-13*np.sin(along_/w*2*math.pi*5.0+ph))<4.2)&(e>12)&(e<57),c)   # two threads that cross all round
    for ph in(0,math.pi): put((np.abs(e-34-13*np.sin(along_/w*2*math.pi*5.0+ph))>4.2)&(np.abs(e-34-13*np.sin(along_/w*2*math.pi*5.0+ph))<6.0)&(e>12)&(e<57),dark)
    X0=(u-.5)*w; Y0=(v-.5)*h; r=np.hypot(X0,Y0-60); a=np.arctan2(Y0-60,X0); put((np.abs(r-78)<5)|(np.abs(r-64)<2),gold); put((r<60)&(np.cos(a*8+0)>.35)&(r>16),cream); put(r<13,gold)
    for k in range(5): q=Y0+70+k*26; put((np.abs(q-13*np.abs(((X0/26)%2)-1)*1.0)<4)&(e>70),(gold,cream,gold,blue,gold)[k])   # mountains in rows
    for k in range(60): cx,cy=rng.uniform(75,w-75),rng.uniform(75,h-75); 0
    fade=1-.45*(rng.random((h//20+2,w//20+2)).repeat(20,0).repeat(20,1)[:h,:w])*.6; warp=.80+.20*np.cos(x*math.pi)*np.cos(y*math.pi/1.5); wear=rng.random((h,w))*.25+.80; img[...,:3]*=(fade*warp*wear)[...,None]; im=bpy.data.images.new("woven",w,h,float_buffer=True); im.colorspace_settings.name="Non-Color"; im.pixels.foreach_set(img.astype(np.float32).ravel()); im.pack(); return im
def tapestry(at0,at1,drop,name="tapestry"):  # hangs from the line at0-at1, folds deepen towards the hem
    n=N("woven"); ti=n.add("TexImage"); ti.image=woven(); uv=n.add("UVMap"); n.link(uv.outputs[0],ti.inputs[0]); a=n.noise(9,7,.7); thr=n.noise(1,5,.8,n.map((60,60,420))); c=n.mix(n.ramp(a,(.38,.62),(.62,0)),ti.outputs[0],(.030,.020,.014)); c=n.mix(n.ramp(thr,(.40,.55),(.58,0)),c,(.012,.009,.008)); w=n.add("TexWave"); w.inputs["Scale"].default_value=95; n.link(n.co,w.inputs["Vector"]); wv=n.add("TexWave",bands_direction="Z"); wv.inputs["Scale"].default_value=120; n.link(n.co,wv.inputs["Vector"]); m=n.done(c,.95,0,n.bump(w.outputs[0],.35,.0012,n.bump(wv.outputs[0],.35,.0012)),**{"Sheen Weight":.12,"Sheen Roughness":.6,"Specular IOR Level":.15})
    a0,a1=V(at0),V(at1); d=(a1-a0).normalized(); o_=d.cross(Z); o_=o_ if o_.x*a0.x<0 else -o_; bm=bmesh.new(); uvl=bm.loops.layers.uv.new("UVMap"); K,J=54,30; g=[]
    for j in range(J+1):
        v=j/J; row=[]
        for i in range(K+1): u=i/K; f=.006+.026*v**.8; q=a0.lerp(a1,u)+o_*(.010+f*1.25*(math.sin(u*17+1.2*v)+.30*math.sin(u*33+3*v+1))+.012*v+.012)-Z*(drop*v+.012*math.sin(u*9)*v+.004*abs(math.sin(u*math.pi*9))*(1-v)); row.append((bm.verts.new(q),u,1-v))
        g.append(row)
    for a,b in zip(g,g[1:]):
        for i in range(K):
            q=(a[i],a[i+1],b[i+1],b[i]); f=bm.faces.new([z[0] for z in q])
            for l,z in zip(f.loops,q): l[uvl].uv=(z[1],z[2])
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o=obj(name,me,m)
    me=o.data; base=[me.vertices[J*(K+1)+i].co.copy() for i in range(K+1)]
    for i in range(0,K*2): t=i/2; p=base[int(t)].lerp(base[min(K,int(t)+1)],t%1); obj("tapestry_fringe",tube([p,p+V((R.uniform(-.004,.004),R.uniform(-.004,.004),-.022)),p+V((R.uniform(-.008,.008),R.uniform(-.006,.006),-R.uniform(.040,.052)))],lambda t:.0022+.0012*t,4),GILTCLOTH)
GILTCLOTH=cloth("fringe",(.36,.22,.07)); tapestry((CASE_X-.052,2.775,R_TOP+.030),(CASE_X-.052,2.33,R_TOP+.030),.33)
# ================================================================ a pelt thrown over the right end of the sill
def fur_mat():
    n=N("fur"); at=n.add("Attribute",attribute_name="tone"); s=n.add("SeparateColor"); n.link(at.outputs["Color"],s.inputs[0]); c=n.mix(s.outputs[0],(.045,.028,.018),(.42,.29,.185)); c=n.mix(s.outputs[1],c,(.62,.52,.40)); return n.done(c,.55,0,None,**{"Sheen Weight":.3,"Sheen Roughness":.4})
def pelt(x0,x1,y0,y1,n=8600):
    m=fur_mat(); bm=bmesh.new(); la=bm.verts.layers.float_color.new("tone")
    def surf(u,v):  # lies on the sill, then falls over its front edge
        s=v*(y1-y0); e=.030+.022*fbm(V((u*3,v*2,4)),1,3)+.018*math.sin(u*9+2*v)+.165*smooth(.10,.34,u)*smooth(1.02,.90,u)*smooth(-.05,.16,v)*smooth(.80,.60,v); x=x0+(x1-x0)*u+.03*math.sin(v*6); lie=(y1-y0)*.68
        if s<lie: return V((x,y1-s,SILL+e))
        q=(s-lie); a=min(1.45,q/.06); return V((x,FACE-.10-.055*math.sin(a)-.004,SILL+max(.02,e)-.055*(1-math.cos(a))-max(0,q-.087)))
    def inside(u,v): r=1+.10*noise.noise(V((u*5,v*5,8)))+.05*math.sin(9*math.atan2(v-.5,u-.5)); return ((abs(u-.5)*2)**3.2+(abs(v-.5)*2)**3.2)<r*.95
    G=[[surf(i/26,j/26) for i in range(27)] for j in range(27)]; vs=[[bm.verts.new(p) for p in r] for r in G]
    for a in vs:
        for v in a: v[la]=(.18,0,0,1)
    for j in range(26):
        for i in range(26):
            if inside((i+.5)/26,(j+.5)/26): bm.faces.new((vs[j][i],vs[j][i+1],vs[j+1][i+1],vs[j+1][i]))
    k=0; NR=[]; base=len(bm.verts)
    while k<n:
        u,v=R.random(),R.random()
        if not inside(u,v): continue
        k+=1; p=surf(u,v); a=surf(min(1,u+.01),v)-p; b=surf(u,min(1,v+.01))-p; nr=a.cross(b); nr=-nr.normalized() if nr.z<0 or (abs(nr.z)<.2 and nr.y>0) else nr.normalized(); fl=b.normalized()*.9+a.normalized()*(.55*noise.noise(p*5)+.12*R.uniform(-1,1)); l=R.uniform(.034,.068); w=R.uniform(.0009,.0017); side=nr.cross(fl).normalized(); clump=.5+.5*noise.noise(p*26); t=max(0,min(1,.42+.75*noise.noise(p*6)+R.uniform(-.10,.10))); pts=[]
        for i in range(3): q=i/2; c=p+nr*(l*.40*q*(1-.45*q)*(.6+.7*clump))+fl*(l*.55*q*q+l*.45*q)-Z*(.010*q*q); pts.append((c,w*(1-q)**.6,q))
        prev=None
        for c,ww,q in pts:
            row=[bm.verts.new(c-side*ww),bm.verts.new(c+side*ww)] if q<1 else [bm.verts.new(c)]
            for x_ in row: NR.append(nr); x_[la]=(t*(.35+.65*q),.5*q*q*clump,0,1)
            if prev: bm.faces.new((prev[1],prev[0],row[0],row[1]) if len(row)==2 else (prev[1],prev[0],row[0]))
            prev=row
    me=bpy.data.meshes.new("fur"); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new("fur",me); col.objects.link(o); me.materials.append(m); [setattr(f,"use_smooth",True) for f in me.polygons]; me.normals_split_custom_set_from_vertices([(me.vertices[i].normal if i<base else (NR[i-base]+me.vertices[i].normal*(.35 if me.vertices[i].normal.dot(NR[i-base])>0 else -.35)).normalized()) for i in range(len(me.vertices))]); return o
pelt(1.93,2.36,FACE-.24,FACE+.30)
# ================================================================ what stands on top of the bookcases
def at_case(sd,x,y,top): return V((sd*x,y,top+.037))
z=L_TOP+.037
for h,t,w in((.24,.050,.18),(.21,.036,.16),(.20,.028,.15)): book((-(CASE_X+.02+R.uniform(0,.02)),2.66,z+t/2),-1,h,t,w,flat=R.uniform(-.10,.10)).location.y+=0; z+=t+.002
def skull(at,tz,scale=1):  # a horned beast of these mountains
    S=[((0,.02,.045),(.045,.055,.042),(0,0,0)),((0,-.045,.030),(.030,.060,.024),(.12,0,0)),((0,-.100,.020),(.020,.030,.016),(.1,0,0)),((0,.055,.030),(.035,.025,.030),(0,0,0))]
    for s in(-1,1):
        S+=[((s*.030,-.012,.058),(.018,.024,.010),(0,s*.4,0)),((s*.040,-.005,.026),(.010,.045,.010),(0,0,s*.12)),((s*.012,-.108,.030),(.008,.012,.007),(0,0,0))]
        for i in range(13): a=i/12; S.append(((s*(.035+.085*math.sin(a*1.9)),.030+.075*a,.065+.075*math.sin(a*2.4)),(.0135*(1-.72*a),)*3,(0,0,0)))
        for i in range(5): S.append(((s*(.018+.0022*i),-.108+.016*i,.006),(.0035,.0035,.010),(0,0,0)))
    blob(S,"skull",BONE,.0036,at,tz,scale,1,.25)
    for s in(-1,1):
        o=obj("skull_eye",turn([(.001,-.010),(.010,-.004),(.0125,.002),(.009,.007),(.001,.009)],10),emit("dark",(0,0,0),0) if s<0 else bpy.data.materials["dark"],at=V(at)+Euler((0,0,tz)).to_matrix()@(V((s*.034,-.028,.044))*scale)); o.scale=(scale,)*3; o.rotation_euler=(0,s*1.2,tz)
skull((-(CASE_X+.095),2.655,z+.002),.75,1.15)
def armillary(p,r=.088):
    P=V(p); obj("armillary",turn([(.052,0),(.054,.008),(.046,.014),(.022,.020),(.012,.030),(.010,.060),(.016,.068),(.009,.076),(.007,.098)],24),BRASS,at=P); c=P+Z*(.098+r)
    def hoop(rr,rot,w=.010,t=.0032,m=BRASS):
        sec=[(-t/2,-w/2),(t/2,-w/2),(t/2,w/2),(-t/2,w/2)]; rings=[[V(((rr+a)*math.cos(q),(rr+a)*math.sin(q),b)) for a,b in sec] for q in [2*math.pi*i/40 for i in range(41)]]; o=obj("armillary",loft(rings,cap=False),m,at=c); o.rotation_euler=rot
    hoop(r,(math.pi/2,0,.5)); hoop(r*.985,(math.pi/2,0,.5+math.pi/2)); hoop(r*1.03,(.42,.12,0),.016); hoop(r*.80,(.9,.5,.3)); hoop(r*.78,(1.9,.2,.9),.007); obj("armillary",tube([c+V((-.4,.1,1)).normalized()*r*1.18,c-V((-.4,.1,1)).normalized()*r*1.18],.0022,6),IRON); obj("armillary",turn([(.001,-.02),(.012,-.016),(.02,0),(.012,.016),(.001,.02)],16),GOLD,at=c)
armillary((CASE_X+.075,2.70,R_TOP+.037)); 
def jar(p,r,h,m): o=obj("jar",turn([(r*.7,0),(r*.95,h*.12),(r,h*.4),(r*.9,h*.62),(r*.55,h*.76),(r*.5,h*.84),(r*.62,h*.88),(r*.62,h*.91),(r*.4,h*.915),(r*.38,h),(0.001,h*1.01)],18),m,at=p); return o
jar((CASE_X+.05,2.535,R_TOP+.037),.034,.115,stone("glaze",(.02,.03,.035),(.09,.12,.13),6,.2)); jar((-(CASE_X+.05),2.44,L_TOP+.037),.03,.12,stone("glaze2",(.03,.018,.012),(.09,.055,.035),6,.2))
obj("folio",book_mesh(0.240000,0.055000,0.300000,SKINS[2],5,True,40),SKINS[2],at=(2.075,FACE+0.020000,SILL+0.030000),turn=(math.pi/2,0,math.pi+0.050000))
obj("folio",book_mesh(0.220000,0.060000,0.270000,SKINS[0],5,True,41),SKINS[0],at=(2.075,FACE+0.032000,SILL+0.088000),turn=(math.pi/2,0,math.pi+-0.120000))
obj("folio",book_mesh(0.200000,0.035000,0.240000,SKINS[5],5,True,42),SKINS[5],at=(2.075,FACE+0.044000,SILL+0.136000),turn=(math.pi/2,0,math.pi+0.100000))
