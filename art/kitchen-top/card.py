# The menu card, alone: heavy cream paper, two pages, open, with a fold that never lies quite flat. render.sh shoot.py parts=... what=card. The words and the red border come from the browser (menu.js)
from kit import *
CW,CH=PL.CARD; CX_=(PL.NOW["PAPER"][0]+PL.NOW["PAPER"][2])/2; CY_=(PL.NOW["PAPER"][1]+PL.NOW["PAPER"][3])/2
def sheet(name,m,w,h,lift,dx,dy,seed,turn=0):
    nx,ny=241,161; q,v=np.meshgrid(np.linspace(-1,1,nx),np.linspace(-1,1,ny)); q=np.sign(q)*np.abs(q)**1.25   # closer together at the fold
    X=q*w/2; Y=v*h/2; ex=1-np.abs(q); ey=1-np.abs(v); ax,ay=ex*w/2,ey*h/2; r=.016   # round, worn corners
    cx,cy=np.maximum(r-ax,0),np.maximum(r-ay,0); d=np.hypot(cx,cy); k=np.where(d>r,(d-r),0); X=X-np.sign(q)*k*.75*(cx/np.maximum(d,1e-6)); Y=Y-np.sign(v)*k*.75*(cy/np.maximum(d,1e-6))
    X=X+np.sign(q)*(np.abs(q)>.985)*.0011*field(Y,Y*0,34,seed); Y=Y+np.sign(v)*(np.abs(v)>.98)*.0011*field(X,X*0,34,seed+3)
    a=np.abs(q); Z=lift+.062*(1-np.exp(-(a/.13)**1.15))*(1-.62*a)+.010*np.clip((a-.80)/.2,0,1)**2*(.6+.4*v)+.0014*field(X,Y,5,seed+5)+.0007*field(X,Y,17,seed+6)
    o=grid(name,X,Y,Z,m,.0030); o.matrix_world=Matrix.Translation(T(CX_+dx,CY_+dy))@Matrix.Rotation(rad(turn),4,"Z"); return o
CARDP=parchment("cardpaper","#fffdf6",.10,1.7,1.16,.36)
sheet("menucard",CARDP,U(CW),D(CH),.0400,0,0,11); sheet("menuunder",CARDP,U(CW-3),D(CH-3),.0350,3,3,23)
FOLD=plain("foldline","#c9ab7c",.95); o=obj("menufold",tube([(.0008*math.sin(i*.8),-D(CH)*.498+i/50*D(CH)*.996,.0405) for i in range(51)],.0011,6),FOLD); o.location=T(CX_,CY_)   # the fold, where the paper broke a little
