# The cover of the menu, alone and closed: boards in green book cloth, the print of cover/print.png stamped into it in gold, brass on the two corners that one holds, a cord round the back.
# The print is made by cover/print.mjs. render.sh shoot.py parts=... what=cover. The same place, lamp and eye as the open card (card.py), so the browser can lay one over the other
from kit import *
CW,CH=730,1112; HERE=os.path.dirname(os.path.abspath(__file__)); CX_=(PL.NOW["PAPER"][0]+PL.NOW["PAPER"][2])/2; CY_=(PL.NOW["PAPER"][1]+PL.NOW["PAPER"][3])/2; BOX=(round(CX_),round(CY_-PL.CARD[1]/2-96),round(CX_+PL.CARD[0]/2+24),round(CY_+PL.CARD[1]/2+24)); W_,H_=U(CW),D(CH); PT=U(1)
def bookcloth(gold=True,name="bookcloth"):
    n=N(name); q=n.sep(); k=math.pi/(2.6*PT); wob=n.noise(24,2,.5); a=n.math("SINE",n.math("ADD",n.math("MULTIPLY",q[0],k),n.math("MULTIPLY",wob,1.6))); b=n.math("SINE",n.math("ADD",n.math("MULTIPLY",q[1],k),n.math("MULTIPLY",wob,1.6))); weave=n.math("MULTIPLY",a,b)
    u=n.math("ABSOLUTE",n.math("DIVIDE",q[0],W_/2)); v=n.math("ABSOLUTE",n.math("DIVIDE",q[1],H_/2)); rim=n.math("MAXIMUM",n.ramp(u,(.982,0),(1,1)),n.ramp(v,(.988,0),(1,1))); blot=n.noise(3.4,5,.6); rub=n.noise(30,5,.72); scuff=n.noise(1,4,.7,n.map((9,60,1),(0,0,.5)))
    c=n.mix(n.ramp(blot,(.30,0),(.72,1)),lin("#0f3329"),lin("#194838")); c=n.mix(n.math("MULTIPLY",n.ramp(weave,(.0,.30),(.7,0)),1),c,lin("#061c15")); worn=n.math("MULTIPLY",n.ramp(rim,(.0,0),(1,1)),n.ramp(rub,(.36,.10),(.62,1))); c=n.mix(n.math("MULTIPLY",worn,.50),c,lin("#a39a74")); c=n.mix(n.math("MULTIPLY",n.ramp(scuff,(.63,0),(.80,1)),.13),c,lin("#8fae97"))
    nb=n.bump(weave,.30,.0006,n.bump(rub,.12,.0006))
    if not gold: return n.done(c,.74,0,nb,**{"Specular IOR Level":.25,"Sheen Weight":.10})
    t=n.add("TexImage",extension="CLIP",interpolation="Cubic"); t.image=bpy.data.images.load(os.path.join(HERE,"cover","print.png"),check_existing=True); t.image.colorspace_settings.name="Non-Color"; n.link(n.map((1/W_,1/H_,1),(0,0,0),n.co,(.5,.5,0)),t.inputs[0]); p=t.outputs[0]
    gone=n.math("MULTIPLY",n.ramp(rub,(.60,0),(.74,1)),n.ramp(n.noise(5,3,.5),(.44,0),(.62,.75))); g=n.math("MULTIPLY",n.ramp(p,(.12,0),(.62,1)),n.math("SUBTRACT",1,gone))   # a little of the gold has come off where hands were
    fall=n.math("ADD",n.math("MULTIPLY",n.math("SUBTRACT",n.math("DIVIDE",q[1],H_),n.math("DIVIDE",q[0],W_)),.5),n.math("ADD",.28,n.math("MULTIPLY",blot,.44)))   # the foil is brighter towards the lamp at the upper left
    tone=n.mix(n.ramp(fall,(.18,0),(.85,1)),lin("#b98438"),lin("#ffe2a0")); c=n.mix(g,c,tone); return n.done(c,n.ramp(g,(0,.74),(1,.36)),n.math("MULTIPLY",g,.62),n.bump(p,.75,-.0011,n.bump(n.math("MULTIPLY",weave,n.math("SUBTRACT",1,n.math("MULTIPLY",g,.8))),.30,.0006)),**{"Specular IOR Level":.3})
def board(name,m,w,h,lift,px,py,thick,seed,groove=0):  # px, py: where its middle is seen
    nx,ny=261,401; q,v=np.meshgrid(np.linspace(-1,1,nx),np.linspace(-1,1,ny)); q=np.sign(q)*(1-(1-np.abs(q))**1.35); v=np.sign(v)*(1-(1-np.abs(v))**1.35); X,Y=q*w/2,v*h/2; ax,ay=w/2-np.abs(X),h/2-np.abs(Y); r=9*PT   # closer together at the edges; round corners
    cx,cy=np.maximum(r-ax,0),np.maximum(r-ay,0); d=np.hypot(cx,cy); k=np.where(d>r,d-r,0); X=X-np.sign(q)*k*cx/np.maximum(d,1e-6); Y=Y-np.sign(v)*k*cy/np.maximum(d,1e-6); e=np.minimum(np.minimum(w/2-np.abs(X),h/2-np.abs(Y)),7*PT)/(7*PT)
    Z=lift-(1-np.sqrt(np.clip(1-(1-e)**2,0,1)))*5*PT+.0010*field(X,Y,4,seed)+.0022*np.clip(np.abs(q),0,1)**3
    if groove: Z=Z-.0040*np.exp(-((X+w/2-24*PT)/(6*PT))**2)   # where the board folds along the back
    o=grid(name,X,Y,Z,m,thick); o.location=T(px,py); return o
def corner(name,sx,sy,m,px,lift,size=46):  # a brass corner: thin sheet pressed round the edge, with a pin
    s=size*PT; n=25; a,b=np.meshgrid(np.linspace(0,1,n),np.linspace(0,1,n)); X=a*s*1.0; Y=b*(1-a)*s; e=np.minimum(X,Y)/(5*PT); hyp=(s-X-Y)/math.sqrt(2)/(4*PT); Z=.0032-(1-np.clip(e,0,1))**2*.006-(1-np.clip(hyp,0,1))**2*.0026
    over=2.2*PT; o=grid(name,sx*(W_/2+over-X),sy*(H_/2+over-Y),Z+lift,m,.0016); o.location=T(px,CY_); c=s*.30; pin=obj(name+"pin",turn([(0,.0020),(3.2*PT,.0014),(4.4*PT,0)],20),m); pin.location=T(px,CY_)+V((sx*(W_/2-c),sy*(H_/2-c),lift+.0026)); return o
LIFT_=.0520
def cord(px,lift,name="menucord"):  # two strands laid round each other, over the fold, tied at the foot of the page
    gold=plain(name+"gold","#c79a4b",.62); red=plain(name+"red","#6d1a1d",.75)
    for i,(m,ph) in enumerate(((gold,0),(red,math.pi))):
        L=H_+16*PT; o=obj(name+str(i),tube([(3.0*PT*math.cos(ph+t*2*math.pi*34),-L/2+t*L,3.0*PT*math.sin(ph+t*2*math.pi*34)) for t in np.linspace(0,1,680)],3.3*PT,8),m); o.location=T(px,CY_)+V((0,0,lift))
def closed():
    brass=metal("menubrass","#c9973f",.30,.5); pages=plain("menupages","#e2cfa4",.9)
    board("menupages",pages,U(706),D(1086),.0425,CX_+CW/2-4,CY_+2,.010,5); board("menucover",bookcloth(),W_,H_,LIFT_,CX_+CW/2,CY_,.0060,3,1); corner("menucorner1",1,1,brass,CX_+CW/2,LIFT_); corner("menucorner2",1,-1,brass,CX_+CW/2,LIFT_); cord(CX_+5,LIFT_+.0050)
def opened():  # the same boards from inside, a little larger than the two pages of card.py that lie on them
    brass=metal("menubrass","#c9973f",.30,.5); cloth=bookcloth(False)
    for i,sx in enumerate((-1,1)):
        board("menuboard%d"%i,cloth,W_,H_,.0320,CX_+sx*CW/2,CY_+1,.0060,3+i)
        for j,sy in enumerate((-1,1)): corner("menuinner%d%d"%(i,j),sx,sy,brass,CX_+sx*CW/2,.0320)
    cord(CX_,.0425)
def small(px,py,k,turn_):  # proposal: the closed menu lies on the wood, small. px, py: its middle
    closed(); bpy.context.view_layer.update(); e=bpy.data.objects.new("menusmall",None); col.objects.link(e); a=T(CX_+CW/2,CY_)
    for o in [o for o in col.objects if o.type=="MESH" and o.name.startswith("menu")]: o.parent=e
    e.matrix_world=Matrix.Translation(T(px,py))@Matrix.Rotation(rad(turn_),4,"Z")@Matrix.Scale(k,4)@Matrix.Translation(-a-V((0,0,.030)))
