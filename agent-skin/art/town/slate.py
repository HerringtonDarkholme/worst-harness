# The station's chalkboard: one real slate behind the frame, with the traces of years, and a ledge with chalk, a sponge and dust.
from kit import *
from casing import P,F0,rivets,slab
import casing as K, trains as T, houses as H
def smooth(x,a,b): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def soft(rng,h,w,cells):  # cloudy noise, 0..1
    a=rng.random((int(cells*h/w)+3,cells+3)); y=np.linspace(0,a.shape[0]-1.001,h); x=np.linspace(0,a.shape[1]-1.001,w); j=y.astype(int); i=x.astype(int); fy=(y-j)[:,None]; fx=(x-i)[None,:]; fy=fy*fy*(3-2*fy); fx=fx*fx*(3-2*fx)
    return (a[j][:,i]*(1-fx)+a[j][:,i+1]*fx)*(1-fy)+(a[j+1][:,i]*(1-fx)+a[j+1][:,i+1]*fx)*fy
def traces(name,w,h,seed,arcs):  # how much old chalk lies where: a thin haze, wide arcs of a sponge, a few fine scratches, more dust low down and in the corners
    rng=np.random.default_rng(seed); Y,X=np.mgrid[0:h,0:w].astype(np.float32); u=X/h; v=Y/h; A=w/h; fog=.50*soft(rng,h,w,7)+.30*soft(rng,h,w,19)+.20*soft(rng,h,w,60); d=.20+.42*smooth(fog,.25,.80)
    for k in range(arcs):
        cx=rng.uniform(-.1,A+.1); cy=rng.uniform(1.0,1.9); R=rng.uniform(.75,1.5); wd=rng.uniform(.055,.090); a=math.pi*1.5+rng.uniform(-.35,.35); half=rng.uniform(.16,.42); r=np.hypot(u-cx,v-cy); an=np.arctan2(v-cy,u-cx); an=(an-a+math.pi)%(2*math.pi)-math.pi; r=r+.012*np.sin(an*9+k); t=an/half; q=(r-R)/wd; m=smooth(1-np.abs(q),0,.28)*smooth(1-np.abs(t),0,.45)
        line=rng.random(512); line=np.convolve(line,np.ones(13)/13,"same"); s=line[np.clip(((q+1)*255).astype(int),0,511)]; d=d*(1-.55*m)+m*(.12+.26*smooth(s,.44,.58)); d+=.09*np.exp(-((np.abs(q)-1)/.10)**2)*smooth(1-np.abs(t),0,.5)*(q>0)
    edge=np.minimum(np.minimum(u,A-u),np.minimum(v,1-v)); d+=.30*np.exp(-edge/.018)+.34*np.exp(-(1-v)/.05)*(.5+soft(rng,h,w,40)); d*=.86+.28*soft(rng,h,w,420)
    for _ in range(26):
        x0,y0=rng.uniform(0,w),rng.uniform(0,h); a=rng.uniform(-.5,.5)+(rng.random()<.3)*1.2; L=int(rng.uniform(.03,.22)*h); t=np.arange(L); xi=(x0+t*math.cos(a)+8*np.sin(t/90)).astype(int); yi=(y0+t*math.sin(a)).astype(int); ok=(xi>=0)&(xi<w)&(yi>=0)&(yi<h); d[yi[ok],xi[ok]]+=rng.uniform(.10,.26)*np.sin(np.pi*t[ok]/L)
    im=bpy.data.images.new(name,w,h,float_buffer=True,is_data=True); q=np.ones((h,w,4),np.float32); q[...,:3]=np.clip(d,0,1)[::-1,:,None]; im.pixels.foreach_set(q.ravel()); im.pack() if False else None; return im
def slate(name,R,seed,arcs,k=1):
    a,b=P(R[0],R[1]),P(R[2],R[3]); W,Hh=b.x-a.x,a.y-b.y; w=int(R[2]-R[0]); h=int(R[3]-R[1]); n=N(name); s=n.sep(); u=n.math("DIVIDE",n.math("SUBTRACT",s[0],a.x),W); v=n.math("DIVIDE",n.math("SUBTRACT",s[1],b.y),Hh); c=n.add("CombineXYZ"); n.link(u,c.inputs[0]); n.link(v,c.inputs[1]); t=n.add("TexImage"); t.image=traces(name,w,h,seed,arcs); t.interpolation="Cubic"; t.extension="EXTEND"; n.link(c.outputs[0],t.inputs[0]); d=n.sep(t.outputs[0])[0]
    g=n.noise(5,5,.65); f=n.noise(70,3,.7); base=n.mix(n.ramp(g,(.3,0),(.7,1)),lin("#171614"),lin("#201e1b")); col_=n.mix(n.math("MULTIPLY",d,.066*k),base,lin("#d9d2c2")); m=n.done(col_,n.ramp(g,(.3,.60),(.7,.74)),0,n.bump(f,.05,.0012,n.bump(g,.05,.003)),**{"Specular IOR Level":.38})
    M=Mass(name,.0); M.box(m,((a.x+b.x)/2,(a.y+b.y)/2,-.05),(W,Hh,.10)); M.done(F0)
def stick(M,m,x,y,z,L,r,a,worn=1):  # a piece of chalk, one end written down
    d=V((math.cos(a),0,math.sin(a))); p=V((x,y,z)); M.cyl(m,p-d*L/2,p+d*(L/2-r*.8),r,20,r*.93); M.cyl(m,p+d*(L/2-r*.8),p+d*L/2,r*.93,20,r*.45 if worn else r*.8)
def ledge(name,x0,x1,yb,out,lip,small=False):  # one plain oak board in front of the slate: its top is seen from above, its front edge is round and worn
    a,b=P(x0,yb),P(x1,yb); y=a.y; h=lip/2; r=.018; O=[(-.10,0),(out-r,0)]+[(out-r+r*math.sin(k*math.pi/16),-r+r*math.cos(k*math.pi/16)) for k in range(1,9)]+[(out-r*math.sin(k*math.pi/16+math.pi/2)*0-r*(1-math.cos(k*math.pi/16)),-lip+r-r*math.sin(k*math.pi/16)) for k in range(9)]+[(-.10,-lip)]
    n=N("ledgeoak"+("s" if small else "")); f=n.noise(3,5,.62,n.map((.55,30,30))); g=n.noise(4,3,.5,n.map((.35,7,7))); c=n.mix(n.ramp(f,(.36,0),(.64,1)),lin("#66482f"),lin("#7f5f42")); c=n.mix(n.ramp(g,(.4,.20),(.6,0)),c,lin("#47301c")); c=n.mix(n.math("MULTIPLY",n.edges(.012,.05,.3),n.ramp(f,(.35,.30),(.65,.80))),c,lin("#b59a74"))
    s=n.sep(); d=n.math("MULTIPLY",n.ramp(s[2],(.03,.95),(out*.55,0)),n.ramp(n.noise(60,4,.65,n.map((.35,1,1))),(.30,.60),(.70,1))); d=n.math("MULTIPLY",d,n.ramp(n.noise(.9,2,.5),(.3,.55),(.7,1))); m=n.done(n.mix(d,c,lin("#e6dfce")),n.ramp(f,(.3,.50),(.7,.62)),0,n.bump(f,.10,.001))   # chalk falls straight down: the dust lies along the slate and thins out to the front
    M=Mass(name,.0); M.mesh(m,loft([[V((x,y+v,u)) for u,v in O] for x in(a.x,b.x)])); M.done(F0)
    C={k:paint("chalk"+k,c,.95,.05,.1,"#ffffff",.06) for k,c in dict(white="#f3eee0",yellow="#f2cd6a",green="#a9cf9a",red="#e08a78").items()}; X=lambda p:P(p,yb).x; M=Mass(name+"chalk",.0); random.seed(9)
    if small: stick(M,C["white"],X(3180),y+.034,out*.55,.42,.034,.04); M.done(F0); return
    for m,p,z,L,r,t in(("white",820,.42,.76,.036,.03),("yellow",926,.45,.56,.036,-.06),("green",1028,.41,.66,.036,.04),("red",2300,.43,.44,.036,.07),("white",2360,.40,.26,.035,-.14)): stick(M,C[m],X(p),y+r,z,L,r,t)
    M.done(F0); S_=satinfelt(); M=Mass(name+"sponge",.018); x=X(1500); r=Matrix.Rotation(.04,3,"Y"); M.box(S_,(x,y+.024,.37),(1.02,.048,.28),r); M.box(K.oak("spongeback","#4a3320","#634730","#9a7d58"),(x,y+.066,.37),(.97,.036,.25),r); M.done(F0)
def satinfelt(): return paint("felt","#6a6458",1,.10,.3,"#d9d2c2",.45)
