# The oak worktop, the baking paper on its spindle, and the slip of the tool call.
from kit import *
WOOD=worktop(); TURNED=oak("turned","X","#6a3412","#b06a30","#dc9c58",.34,0,1.6); PAPER=parchment(); SLIPM=parchment("slippaper","#fffdf4",.3,.8,1.30,.15)
def planks():
    y=-1.72
    for h in(.27,.33,.29,.35,.31,.28,.34,.30,.32,.28,.33,.29):
        x=-2.7+random.uniform(-.3,0); l=5.4+random.uniform(0,.3); obj("wood",box(l,h-.0012,.05),WOOD,.0016,3,at=(x+l/2,y+h/2,-.025+random.uniform(-.0007,.0003))); y+=h
planks(); obj("under",box(6,4,.02),plain("under","#0d0704",1),at=(0,0,-.07))
X0,Y0,X1,Y1=PL.PAPER; a,b=T(X0,Y0),T(X1,Y1); R=U(PL.ROLL_R); AX=T(0,Y0).y; RZ=R+.006
def paper_z(X,Y):  # how the sheet lies: it still wants to be a roll. Almost flat where words are, with a slow swell; its lower edge has come up a little, more at the corners
    d=AX-Y; q=np.clip((X-a.x)/(b.x-a.x),0,1); e=np.minimum(X-a.x,b.x-X); up=Y-b.y; z=.0016+.0050*(1+np.sin(d*10.5+.6+1.1*np.sin(X*1.3+.5)))*np.exp(-d*1.1)+.0085*(1+field(X*.55,Y*1.7,2.1,2))+.0040*(1+field(X*.6+Y*.8,Y*.6-X*.8,3.7,6))
    z=z+.010*np.exp(-np.maximum(e,0)/.050)*np.clip(.45+field(X*0+np.sign(X),Y,1.7,5),0,1); z=.0016+(z-.0016)*(.20+.80*smoothstep(0,.30,up))
    return z+(.010+.016*np.abs(q-.5)*2+.010*field(X,Y*0,1.6,8))*smoothstep(.13,0,up)**1.7+.030*(smoothstep(.16,0,up)*smoothstep(.22,0,e))**1.5
def sheet():
    nx,ny=420,460; q=np.linspace(0,1,nx); rows_x=[]; rows_y=[]; rows_z=[]; xs=a.x+(b.x-a.x)*q
    # down from the front of the roll: a quarter round, then a slope that runs out on the wood
    for k in np.linspace(0,1,40):
        an=rad(100)*(1-k)-rad(8)*0; ang=rad(95)-rad(95+48)*k; rows_x.append(xs); rows_y.append(np.full(nx,AX-R*math.cos(ang))); rows_z.append(np.full(nx,RZ+R*math.sin(ang)))
    ang=rad(-48); y0,z0=AX-R*math.cos(ang),RZ+R*math.sin(ang); tang=np.array([-math.sin(-ang)*-1*-1,0]); ys=y0+(b.y-y0)*np.linspace(0,1,ny)[1:]
    for y in ys:
        flat=paper_z(xs,np.full(nx,y)); d=y0-y; z=flat+max(0,z0-.003)*math.exp(-(d/.040)**1.15); rows_x.append(xs); rows_y.append(np.full(nx,y)); rows_z.append(z)
    X,Y,Z=map(np.array,(rows_x,rows_y,rows_z)); rough=.0045*field(xs,xs*0,5,3)+.0022*field(xs,xs*0,26,4)+.0011*field(xs,xs*0,95,5); side=.0016*field(Y*0,Y,8,6)+.0009*field(Y*0,Y,60,7)
    Y=Y+rough[None,:]*smoothstep(b.y+.05,b.y,Y); k=smoothstep(AX-.10,AX-.2,Y); X=X+side*k*np.where(q<.5,1,-1)*smoothstep(.02,0,np.minimum(q,1-q)*(b.x-a.x)); grid("paper",X,Y,Z,PAPER,.0011)
sheet()
if os.environ.get("RELIEF"):  # how high the sheet lies, for the browser: ink follows the folds. 0..255 = 0..0.08 units, over PAPER, first row at the top
    w_,h_=416,300; X,Y=np.meshgrid(np.linspace(a.x,b.x,w_),np.linspace(b.y,AX-R*math.cos(rad(-48)),h_)); y0=AX-R*math.cos(rad(-48)); z0=RZ+R*math.sin(rad(-48)); Z=np.stack([paper_z(X[j],Y[j])+max(0,z0-.003)*math.exp(-((y0-Y[j,0])/.040)**1.15) for j in range(h_)]); im=bpy.data.images.new("relief",w_,h_,float_buffer=False); im.colorspace_settings.name="Non-Color"; v=np.clip(Z/.08,0,1); im.pixels.foreach_set(np.stack([v,v,v,np.ones_like(v)],-1).astype("f4").ravel()); im.filepath_raw=os.environ["RELIEF"]; im.file_format="PNG"; im.save(); LABELS["relief"]=[round(CY-y0*PPV,1)]; print("INFO relief from y %.1f"%(CY-y0*PPV), "high %.3f"%Z.max())
Q_=PL.ROLL_R/62
def roll():
    c=V(((a.x+b.x)/2,AX,RZ)); l=b.x-a.x; n=96; prof=[]
    for x in np.linspace(-l/2-.004,l/2+.004,60): prof.append([V((x,(R-.0012)*math.cos(2*math.pi*i/n),(R-.0012)*math.sin(2*math.pi*i/n))) for i in range(n)])
    obj("roll",loft(prof),PAPER,at=c)
    for k in(-1,1):  # the ends of the paper, wound in rings, and the turned ends of the spindle
        for i,r in enumerate(np.linspace(R*.42,R*.985,8)): obj("wound",tube([V((0,r*math.cos(t),r*math.sin(t))) for t in np.linspace(0,2*math.pi,49)],.0016,6,False),PAPER,at=c+V((k*(l/2+.004),0,0)))
        o=obj("spindle",lathe([(a_*Q_,b_*Q_) for a_,b_ in[(0,.088),(.013,.087),(.022,.078),(.022,.068),(.013,.060),(.015,.054),(.052,.050),(.058,.042),(.058,.018),(.052,.010),(.022,.006),(.0205,.0),(0,-.001)]],6,56),TURNED,at=c+V((k*l/2,0,0)),turn=(0,rad(90)*k,0))
        # what it rests on: a small oak fork with a brass strap
        g=obj("cradle",box(.018,.096,.029),TURNED,.006,4,at=c+V((k*(l/2+.024),0,-RZ+.0145))) #; obj("strap",box(.034,.040,.004),metal("strapbrass","#c8934a",.3,.4),.0015,2,at=c+V((k*(l/2+.028),-.060,-RZ+.0535)))
roll()
def slip():  # torn from a pad: one rough end, the others straight
    x0,y0=T(*PL.SLIP[:2])[:2]; x1,y1=T(*PL.SLIP[2:])[:2]; q=np.linspace(0,1,260); v=np.linspace(0,1,26); Q,Vv=np.meshgrid(q,v); X=x0+(x1-x0)*Q; Y=y0+(y1-y0)*Vv; torn=np.array([noise.noise(V((t*9,1.3,0)))*.0022+noise.noise(V((t*31,4.3,0)))*.0012 for t in v]); X=X+torn[:,None]*(1-Q)**24
    Z=paper_z(X,Y)*1.0+.0034+.0110*np.abs(2*Q-1)**7+.0012*np.sin(Q*6.1+1); grid("slip",X,Y,Z,SLIPM,.0008)
slip()
