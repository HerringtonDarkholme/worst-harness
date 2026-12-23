# The animals of the near meadow that lift their heads and graze. poses.py renders every pose in its place, like the controls. Pose 0 grazes, the last one of a sheep looks around.
# The one with the long neck has four poses more: it turns its head to us.
from kit import *
import details as D
from land import height
FLOCK=dict(ewe=(10.80,-3.92,2.7,1.0),wether=(10.92,-3.46,3.5,.98)); TALL_=(9.86,-3.93,3.60)
FAWN=paint("fawn","#a98f6c",.9,.10,.0,"#d9cdb6",.0); HOOF=paint("hoof","#4a3d30",.8)
def curls(G,c,r,seed,tilt=0):   # the same curls in every pose: the noise hangs on the seed, not on chance
    b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=5,radius=1); k=V((seed,seed,0))
    for v in b.verts: d=v.co.copy(); w=noise.voronoi(d*5.2+k)[0][0]; q=1+.13*(1-min(1,w*2.2))-.05; v.co=V((d.x*r[0]*q,d.y*r[1]*q,d.z*r[2]*q+.004*math.sin(d.x*3)))
    me=bpy.data.meshes.new("w"); b.to_mesh(me); b.free(); G.mesh(D.WOOL,me,Matrix.Translation(V(c))@Matrix.Rotation(tilt,4,"Y")); bpy.data.meshes.remove(me)
def sheep(name,t):
    x,y,a,s=FLOCK[name]; G=Mass(name,.0); curls(G,(0,0,.112),(.086,.050,.050),7.3 if name=="ewe" else 21.9); u=t; hx,hz=.128-.006*u+.026*math.sin(math.pi*u),.052+.106*u; W,F=D.WOOL,D.FACE
    D.limb(G,W,[(.060,0,.122),((.060+hx)/2,0,(.128+hz)/2),(hx-.012,0,hz)],lambda q:.030-.010*q); R=Euler((0,.95-.53*u,0)); D.egg(G,F,(hx+.010,0,hz-.004),(.031,.0165,.0180),R); D.egg(G,W,(hx-.008,0,hz+.013),(.016,.0175,.0120)); [D.egg(G,F,(hx-.002,k*.025,hz+.007),(.0075,.0165,.0052),Euler((k*-.35,0,0))) for k in(-1,1)]
    [D.limb(G,F,[(q,k*.026,.085),(q+.003,k*.027,.045),(q,k*.027,-.004)],.0088) for q in(-.052,.052) for k in(-1,1)]; D.egg(G,W,(-.090,0,.112),(.012,.010,.020)); G.done((V((x,y,float(height(x,y)))),a,s))
def tall(t,n=10,m=14):   # n poses from the grass up, then the turn of the head
    q=t*(m-1); u=min(1,q/(n-1)); w=max(0,(q-(n-1))/(m-n)); x,y,a=TALL_; G=Mass("tall",.0); W=D.WOOL; curls(G,(0,0,.176),(.096,.052,.056),13.7); curls(G,(.052,0,.186),(.046,.043,.050),4.1)
    [D.limb(G,W,[(q_,k*.027,.155),(q_+(.004 if q_>0 else -.008),k*.028,.085),(q_,k*.028,.012)],lambda r:.0165-.0065*r) for q_ in(-.058,.060) for k in(-1,1)]; [D.egg(G,HOOF,(q_+.003,k*.028,.004),(.011,.009,.009),seg=8) for q_ in(-.058,.060) for k in(-1,1)]; D.egg(G,W,(-.098,0,.188),(.018,.013,.024),Euler((0,.5,0)))
    A=V((.078,0,.196)); g=rad(-50+132*u); L=.158; tip=A+V((math.cos(g)*L,0,math.sin(g)*L)); bend=A.lerp(tip,.5)+V((math.sin(g)*-.010*(1-u)+.020*u,0,-.006*u+.030*(1-u))); D.limb(G,W,[A-V((.030,0,.018)),A,bend,tip],lambda r:.036-.0175*min(1,r*1.15)); curls(G,tuple(A.lerp(bend,.55)),(.030,.030,.034),9.9)
    H=Mass("h",.0); D.egg(H,W,(0,0,.006),(.024,.0195,.0215)); D.egg(H,FAWN,(.030,0,-.004),(.0215,.0125,.0125)); D.egg(H,D.FACE,(.0495,0,-.001),(.0035,.007,.0045),seg=8); [D.egg(H,D.FACE,(.0155,k*.0150,.0095),(.0045,.0032,.0045),seg=8) for k in(-1,1)]   # muzzle, nose, eyes
    [H.mesh(FAWN,tube([(-.006,k*.011,.020),(-.009,k*.0155,.040),(-.004,k*.0135,.058)],lambda r:.0078-.0058*r,8)) for k in(-1,1)]; D.egg(H,W,(-.002,0,.024),(.013,.013,.009))   # ears stand up; a tuft
    view=math.atan2(EYE.y-y,EYE.x-x)-a; view=(view+math.pi)%(2*math.pi)-math.pi; pitch=rad(62-54*u)
    D.put_in(G,H,Matrix.Translation(tip+V((.004,0,.004)))@Matrix.Rotation(view*w,4,"Z")@Matrix.Rotation(pitch+rad(10)*w,4,"Y")); G.done((V((x,y,float(height(x,y)))),a,1.0))
def pose(name,t): tall(t) if name=="tall" else sheep(name,t)
def clear():   # the still sheep that stand where the moving ones will be
    old=[o for o in col.objects if o.type=="EMPTY" and o.name.split(".")[0]=="sheep" and any((o.location.xy-V(q[:2])).length<.02 for q in FLOCK.values())]; print("INFO sheep replaced",len(old))
    for c in [c for o in old for c in o.children]: bpy.data.objects.remove(c,do_unlink=True)
