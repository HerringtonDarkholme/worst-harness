# Small things that make a table alive: people, animals, benches, tubs, luggage, washing, hay. Painted by hand, a little uneven; every person stands for a reason, and there are few of them.
from kit import *
import land
from land import height, flock, _foam, pack, LEAF, FOAM, MASON
import houses as H
P_=lambda n,c,r=.78: paint("d_"+n,c,r,.07,.12,"#d9cdb6",.06)
CLOTH={k:P_(k,c) for k,c in dict(red="#a8402f",navy="#34496a",sky="#7d9db5",mustard="#c5983b",moss="#5f6f45",cream="#e4d9c0",brown="#6b4a34",grey="#6f6f70",plum="#7a4560",black="#2f2c2c",rose="#cf8f8a",white="#ece7da").items()}
SKIN=[P_("skin%d"%i,c,.65) for i,c in enumerate(("#e0ab86","#c48a62","#8a5a3c","#ecc0a0"))]; HAIR=[P_("hair%d"%i,c,.8) for i,c in enumerate(("#3a2a20","#7a5230","#c9a35c","#8f8c88"))]
WOOD=paint("oldwood","#8d6f50",.85,.3,.35); PALE=paint("palewood","#cdb088",.82,.2,.3); ROPE=paint("rope","#d8cba8",.9); TERRA=paint("terracotta","#b5673f",.8,.2); LEATHER=[P_("case%d"%i,c,.6) for i,c in enumerate(("#8a5a34","#5b3b2a","#a9803f","#3e4f56"))]
WOOL=paint("wool","#cfc2a5",.96,.10,.0,"#d9cdb6",.0); FACE=P_("sheepface","#1f1a17",.75); HAY=paint("hay","#d3b25e",.95,.3,.0); IRON=H.IRON; TRIM=H.TRIM
def put_in(M,G,T=None):  # the parts of one mass go into another
    for b,m in G.b.values(): me=bpy.data.meshes.new("t"); b.to_mesh(me); b.free(); M.mesh(m,me,T); bpy.data.meshes.remove(me)
    bpy.data.objects.remove(G.root)
def egg(M,m,c,r,rot=None,seg=12):
    b=bmesh.new(); bmesh.ops.create_uvsphere(b,u_segments=seg,v_segments=max(6,seg*2//3),radius=1); me=bpy.data.meshes.new("e"); b.to_mesh(me); b.free(); M.mesh(m,me,Matrix.Translation(V(c))@(rot.to_matrix().to_4x4() if rot else Matrix())@Matrix.Diagonal((*r,1))); bpy.data.meshes.remove(me)
def rings(M,m,L,n=12): M.mesh(m,loft([[V((x0+math.cos(6.283*i/n)*rx,y0+math.sin(6.283*i/n)*ry,z)) for i in range(n)] for rx,ry,z,x0,y0 in L]))
def limb(M,m,pts,r): M.mesh(m,tube(pts,r,8))
ARMS=dict(down=((.044,-.004,.150),(.046,-.012,.112)),wave=((.066,-.010,.215),(.060,-.016,.262)),hip=((.066,-.002,.150),(.036,-.016,.128)),fold=((.050,-.018,.152),(.006,-.034,.158)),hold=((.046,-.020,.150),(.038,-.052,.146)),reach=((.050,-.030,.182),(.050,-.070,.196)))
def figure(M,x,y,z=0,a=0,who="man",top="navy",low="brown",left="down",right="down",hat=None,skin=None,hair=None,s=1.0,bag=None,sit=False,lean=0.0):  # looks along -y when a = 0
    G=Mass("f",.0); T,L=CLOTH[top],CLOTH[low]; K=SKIN[skin if skin is not None else random.randrange(4)]; R=HAIR[hair if hair is not None else random.randrange(4)]; d=-.052 if sit else 0
    if sit: [limb(G,L,[(k*.014,.002,.108+d),(k*.016,-.052,.104+d),(k*.016,-.058,.052+d+.016)],.0118) for k in(-1,1)]; [G.box(CLOTH["black"],(k*.016,-.066,.055+d+.004),(.016,.034,.012)) for k in(-1,1)]
    elif who=="woman": [limb(G,K,[(k*.012,0,.07),(k*.012,0,.008)],.0072) for k in(-1,1)]; [G.box(CLOTH["brown"],(k*.013,-.007,.007),(.014,.032,.014)) for k in(-1,1)]; rings(G,L,[(.036,.028,.050,0,0),(.033,.025,.080,0,0),(.027,.020,.115,0,0),(.021,.016,.140,0,0)])
    else: [limb(G,L,[(k*.013,0,.112),(k*.015,random.uniform(-.010,.006),.060),(k*.017,random.uniform(-.012,.010),.010)],lambda q:.0148-.003*q) for k in(-1,1)]; [G.box(CLOTH["black"],(k*.017,-.008,.007),(.016,.036,.014)) for k in(-1,1)]
    rings(G,T,[(.027,.020,.100+d,0,0),(.026,.0195,.125+d,0,0),(.029,.020,.155+d,0,0),(.032,.019,.180+d,0,0),(.020,.014,.194+d,0,0),(.010,.010,.199+d,0,0)]); G.cyl(K,(0,0,.194+d),(0,-.002,.212+d),.0085,8); egg(G,K,(0,-.003,.226+d),(.0165,.0175,.0205)); egg(G,R,(0,.0035,.2305+d),(.0180,.0180,.0195)); egg(G,K,(0,-.0195,.224+d),(.0035,.004,.004),seg=6)
    if who=="woman": egg(G,R,(0,.013,.219+d),(.0155,.010,.0190))
    for k,p in((-1,left),(1,right)): e,h=ARMS[p]; sh=(k*.030,0,.183+d); e=(k*e[0],e[1],e[2]+d); h=(k*h[0],h[1],h[2]+d); limb(G,T,[sh,e,tuple(e[i]*.25+h[i]*.75 for i in range(3))],lambda q:.0105-.002*q); egg(G,K,h,(.0075,.0075,.009),seg=8)
    if hat: hm=CLOTH[hat]; G.cyl(hm,(0,0,.236+d),(0,0,.239+d),.027 if who!="child" else .022,16); G.cyl(hm,(0,0,.238+d),(0,0,.254+d),.0175,14,.0150)
    if bag: G.box(LEATHER[bag%4],(.050,-.012,.078),(.020,.062,.046)); limb(G,LEATHER[1],[(.050,-.026,.101),(.050,-.024,.112),(.050,0,.112),(.050,.002,.101)],.003)
    q=s*(.66 if who=="child" else 1.02); put_in(M,G,Matrix.Translation((x,y,z))@Matrix.Rotation(a,4,"Z")@Matrix.Rotation(lean,4,"X")@Matrix.Scale(q,4))
def dog(M,x,y,z,a=0,c="#8a5f3a",sit=True):
    G=Mass("f",.0); m=P_("dog"+c,c,.9)
    if sit: egg(G,m,(0,.010,.040),(.019,.024,.036),Euler((-.45,0,0))); [limb(G,m,[(k*.010,-.016,.045),(k*.010,-.020,.004)],.0062) for k in(-1,1)]; egg(G,m,(0,.024,.016),(.022,.024,.016)); hz=.083; hy=-.012; limb(G,m,[(0,.042,.012),(.018,.060,.008)],.005)
    else: egg(G,m,(0,0,.048),(.018,.040,.018)); [limb(G,m,[(k*.011,q,.045),(k*.011,q,.004)],.006) for k in(-1,1) for q in(-.026,.026)]; hz=.072; hy=-.044; limb(G,m,[(0,.036,.052),(0,.060,.078)],.0045)
    egg(G,m,(0,hy,hz),(.0155,.0165,.0150)); egg(G,m,(0,hy-.018,hz-.004),(.0080,.0120,.0075)); egg(G,H.BLACK_,(0,hy-.029,hz-.002),(.0035,.003,.003),seg=6); [egg(G,m,(k*.015,hy+.004,hz-.001),(.004,.008,.013)) for k in(-1,1)]; put_in(M,G,Matrix.Translation((x,y,z))@Matrix.Rotation(a,4,"Z")@Matrix.Scale(1.1,4))
def cat(M,x,y,z,a=0,c="#c9803c",s=1.0):
    G=Mass("f",.0); m=P_("cat"+c,c,.9); egg(G,m,(0,.006,.030),(.0145,.019,.028),Euler((-.35,0,0))); egg(G,m,(0,-.008,.063),(.0130,.0125,.0118)); [G.cyl(m,(k*.0075,-.006,.070),(k*.0095,-.006,.083),.0050,6,.0008) for k in(-1,1)]; [limb(G,m,[(k*.007,-.012,.035),(k*.007,-.016,.002)],.0045) for k in(-1,1)]; limb(G,m,[(0,.022,.008),(.022,.024,.006),(.032,.004,.007)],.0045); put_in(M,G,Matrix.Translation((x,y,z))@Matrix.Rotation(a,4,"Z")@Matrix.Scale(s*1.1,4))
def sheep(x,y,a=0,s=1.0,graze=False):  # a clear body of curls on four dark legs, a dark face with ears
    z=float(height(x,y)); G=Mass("sheep",.0); b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=5,radius=1); k=random.uniform(0,40)
    for v in b.verts: d=v.co.copy(); q=noise.cell_vector(d*4.2+V((k,0,0))); w=noise.voronoi(d*5.2+V((k,k,0)))[0][0]; r=1+.13*(1-min(1,w*2.2))-.05; v.co=V((d.x*.086*r,d.y*.050*r,d.z*.050*r+.004*math.sin(d.x*3)))
    me=bpy.data.meshes.new("w"); b.to_mesh(me); b.free(); G.mesh(WOOL,me,Matrix.Translation((0,0,.112))); bpy.data.meshes.remove(me)
    hx,hz=(.128,.052) if graze else (.122,.158); limb(G,WOOL,[(.060,0,.122),((.060+hx)/2,0,(.128+hz)/2),(hx-.012,0,hz)],lambda q:.030-.010*q); R=Euler((0,.95 if graze else .42,0)); egg(G,FACE,(hx+.010,0,hz-.004),(.031,.0165,.0180),R); egg(G,WOOL,(hx-.008,0,hz+.013),(.016,.0175,.0120)); [egg(G,FACE,(hx-.002,k*.025,hz+.007),(.0075,.0165,.0052),Euler((k*-.35,0,0))) for k in(-1,1)]
    [limb(G,FACE,[(q,k*.026,.085),(q+.003,k*.027,.045),(q,k*.027,-.004)],.0088) for q in(-.052,.052) for k in(-1,1)]; egg(G,WOOL,(-.090,0,.112),(.012,.010,.020)); G.done((V((x,y,z)),a,s))
def duck(M,x,y,z,a=0,kind="drake",s=1.0):  # it lies in the water up to its breast
    G=Mass("f",.0); B,H_,T=dict(drake=("#b9b3a6","#1f5a3a","#3a332c"),hen=("#8a6b48","#6f5338","#5a4330"),young=("#d9bf62","#d9bf62","#b79a48"),white=("#efe9da","#efe9da","#e2dac6"))[kind]; m,h,t=[P_("duck"+c,c,.7) for c in(B,H_,T)]; egg(G,m,(0,.004,.010),(.0165,.0300,.0145)); egg(G,t,(0,.031,.018),(.0095,.0110,.0055),Euler((.5,0,0))); [egg(G,t,(k*.0125,.010,.0145),(.0055,.0190,.0080)) for k in(-1,1)]
    limb(G,h,[(0,-.018,.014),(0,-.025,.030),(0,-.026,.037)],.0062); egg(G,h,(0,-.0275,.0415),(.0088,.0105,.0088)); kind=="drake" and G.cyl(CLOTH["white"],(0,-.0245,.0265),(0,-.0250,.0295),.0072,10); G.box(CLOTH["mustard"],(0,-.0415,.0395),(.0085,.0120,.0032)); put_in(M,G,Matrix.Translation((x,y,z))@Matrix.Rotation(a,4,"Z")@Matrix.Scale(1.75*s,4))
def hen(M,x,y,z,a=0,c="white"): G=Mass("f",.0); m=CLOTH[c]; egg(G,m,(0,0,.020),(.010,.017,.012)); egg(G,m,(0,-.014,.034),(.0062,.0062,.0078)); egg(G,m,(0,.018,.028),(.005,.010,.010)); egg(G,CLOTH["red"],(0,-.015,.042),(.002,.005,.004),seg=6); [G.cyl(CLOTH["mustard"],(k*.004,0,.010),(k*.004,0,0),.0015,5) for k in(-1,1)]; put_in(M,G,Matrix.Translation((x,y,z))@Matrix.Rotation(a,4,"Z")@Matrix.Scale(1.35,4))
def bench(M,x,y,z=0,a=0,m=None):
    G=Mass("f",.0); m=m or H.TIMBER; [G.box(m,(0,-.030+i*.021,.072),(.27,.017,.010)) for i in range(4)]; [G.box(m,(0,.044+i*.004,.098+i*.026),(.27,.009,.018),Euler((-.15,0,0))) for i in range(2)]
    for k in(-1,1): limb(G,IRON,[(k*.115,-.034,0),(k*.115,-.032,.066),(k*.115,.036,.066),(k*.115,.050,.140)],.0055); limb(G,IRON,[(k*.115,.040,.066),(k*.115,.052,0)],.0055); limb(G,IRON,[(k*.115,-.036,.066),(k*.115,-.036,.100),(k*.115,.042,.104)],.0045)
    put_in(M,G,Matrix.Translation((x,y,z))@Matrix.Rotation(a,4,"Z"))
def lathed(M,m,x,y,z,prof,n=20): M.mesh(m,lathe(prof,4,n),Matrix.Translation((x,y,z)))
BLOOMS=[plain("bl%d"%i,c,.75) for i,c in enumerate(("#c93d33","#e58aa0","#f0e6d6","#e6b93c","#8a6fb0","#e07a3a","#5f7fc0"))]
def blooms(name,pts,cols,r=.022,h=.030,much=5):  # a drift of flowers: green below, heads in two or three colours above. pts are (x,y,z) of the ground
    bl=[((x+random.gauss(0,.006),y+random.gauss(0,.006),z+h*random.uniform(.3,.7)),r*random.uniform(.8,1.2)) for x,y,z in pts]; parts=[(*flock(bl,11000,.0078),LEAF[random.choice((0,1,5))]),(*_foam(bl,.7),FOAM[0])]
    for c in cols: parts.append((*_foam([((x+random.gauss(0,r*.75),y+random.gauss(0,r*.75),z+h*.75+random.uniform(.0,.030)),random.uniform(.0062,.0105)) for x,y,z in pts for _ in range(much) if random.random()<.75],1.0),BLOOMS[c]))
    o=bpy.data.objects.new(name,pack(name,parts)); col.objects.link(o); return o
def tub(M,x,y,z,cols=(0,2),r=.050,T=None):
    lathed(M,TERRA,x,y,z,[(0,0),(r*.68,0),(r*.92,.062),(r*1.02,.064),(r*1.02,.078),(r*.86,.078),(r*.84,.066),(0,.066)]); q=T@V((x,y,z+.070)) if T else V((x,y,z+.070)); blooms("tub",[(q.x+math.cos(i*1.05)*r*.55,q.y+math.sin(i*1.05)*r*.55,q.z-.006) for i in range(6)]+[tuple(q)],cols,.026,.034,5)
def case(M,x,y,z,a=0,c=0,s=1.0): R=Euler((0,0,a)); M.box(LEATHER[c%4],(x,y,z+.032*s),(.095*s,.036*s,.064*s),R); [M.box(LEATHER[(c+1)%4],V((x,y,z+.032*s))+R.to_matrix()@V((k*.028*s,0,0)),(.008*s,.038*s,.066*s),R) for k in(-1,1)]; M.cyl(LEATHER[1],V((x,y,z+.072*s))+R.to_matrix()@V((-.014*s,0,0)),V((x,y,z+.072*s))+R.to_matrix()@V((.014*s,0,0)),.004*s,6)
def trolley(M,x,y,z,a=0):
    G=Mass("f",.0); [G.box(WOOD,(-.13+i*.044,0,.072),(.040,.13,.010)) for i in range(7)]; G.box(IRON,(0,.056,.062),(.30,.010,.012)); G.box(IRON,(0,-.056,.062),(.30,.010,.012)); [G.cyl(H.REDP,(i*.095,k*.066,.036),(i*.095,k*.076,.036),.034,16) for i in(-1,1) for k in(-1,1)]; [G.cyl(IRON,(i*.095,k*.064,.036),(i*.095,k*.078,.036),.010,8) for i in(-1,1) for k in(-1,1)]; limb(G,IRON,[(-.14,-.05,.075),(-.165,-.05,.17),(-.165,.05,.17),(-.14,.05,.075)],.0055)
    case(G,-.075,.0,.077,.1,0,1.1); case(G,.030,-.025,.077,-.08,1,1.2); case(G,.045,.030,.077,.05,3,1.1); G.box(WOOD,(-.020,.0,.160),(.12,.085,.045),Euler((0,0,.12))); case(G,.105,.0,.077,1.5,2,1.0); put_in(M,G,Matrix.Translation((x,y,z))@Matrix.Rotation(a,4,"Z"))
def clockpost(M,x,y,z): M.cyl(H.REDP,(x,y,z),(x,y,z+.55),.013,12,.010); M.cyl(H.REDP,(x,y,z),(x,y,z+.075),.028,14,.018); M.cyl(H.TRIM,(x,y,z+.40),(x,y,z+.412),.019,12); M.cyl(H.REDP,(x,y+.026,z+.625),(x,y-.026,z+.625),.078,32); M.cyl(H.CLOCKF,(x,y-.024,z+.625),(x,y-.030,z+.625),.064,32); M.box(H.BLACK_,(x+.012,y-.032,z+.640),(.007,.003,.040),Euler((0,.75,0))); M.box(H.BLACK_,(x-.009,y-.033,z+.647),(.005,.003,.052),Euler((0,-.4,0))); [M.box(H.BLACK_,(x+math.sin(i*math.pi/6)*.054,y-.031,z+.625+math.cos(i*math.pi/6)*.054),(.004,.002,.011),Euler((0,i*math.pi/6,0))) for i in range(12)]; egg(M,H.REDP,(x,y,z+.712),(.012,.012,.014))
def kiosk(M,x,y,z,a=0):  # newspapers and sweets: six sides, a striped roof
    G=Mass("f",.0); r=.165; g=P_("kioskgreen","#3f6b5c",.5)
    for i in range(6):
        b=math.pi/6+i*math.pi/3-math.pi/2+math.pi/6; c,s=math.cos(b),math.sin(b); w=r*2*math.tan(math.pi/6); R=Euler((0,0,b)); G.box(g,(c*r,s*r,.085),(.014,w*.98,.17),R); G.box(TRIM,(c*(r+.004),s*(r+.004),.085),(.012,w*.70,.115),R); G.box(g,(c*(r+.007),s*(r+.007),.085),(.012,w*.58,.095),R); G.box(H.PANE,(c*r*.98,s*r*.98,.25),(.006,w*.86,.15),R); [G.box(TRIM,(c*r-s*k*w*.47,s*r+c*k*w*.47,.25),(.018,.016,.17),R) for k in(-1,1)]; G.box(TRIM,(c*r,s*r,.345),(.024,w,.030),R); G.box(PALE,(c*(r+.022),s*(r+.022),.172),(.050,w*.92,.010),R)
        if i in(0,5,1): [G.box(BLOOMS[(i*3+j)%7] if j%2 else CLOTH["white"],(c*(r+.026)-s*(j-2)*.030,s*(r+.026)+c*(j-2)*.030,.181),(.034,.022,.008),R) for j in range(5)]
    n=24
    for i in range(n): b0,b1=6.283*i/n,6.283*(i+1)/n; m=H.CANOPY if i%2 else H.REDP; G.mesh(m,loft([[V((math.cos(b)*q,math.sin(b)*q,zz)) for b in(b0,b1)]+[V((math.cos(b)*q,math.sin(b)*q,zz-.008)) for b in(b1,b0)] for q,zz in((.235,.345),(.225,.375),(.12,.430),(.010,.480))]))
    egg(G,H.REDP,(0,0,.492),(.014,.014,.018)); put_in(M,G,Matrix.Translation((x,y,z))@Matrix.Rotation(a,4,"Z"))
def washing(M,x0,y0,x1,y1,z,h=.27):  # shirts, sheets, socks
    a,b=V((x0,y0,z)),V((x1,y1,z)); [M.cyl(WOOD,p,p+V((0,0,h)),.0075,8) for p in(a,b)]; [M.box(WOOD,p+V((0,0,h-.012)),(.010,.070,.010),Euler((0,0,math.atan2(y1-y0,x1-x0)))) for p in(a,b)]; d=(b-a); L=d.length; d=d/L; line=lambda t: a+d*(L*t)+V((0,0,h-.012-.030*4*t*(1-t))); limb(M,ROPE,[line(i/8) for i in range(9)],.0022); t=.08; k=0
    while t<.90:
        c=("white","sky","cream","rose","white","mustard")[k%6]; w,hh=((.075,.105),(.055,.075),(.090,.095),(.040,.060))[k%4]; w=min(w,(.95-t)*L); p=line(t+w/L/2); s=V((-d.y,d.x,0)); G=[]
        for j in range(5): v=j/4; G.append([p+d*((i/6-.5)*w)+s*(math.sin(i*1.6+k)*.0045*v+.006*v)+V((0,0,-v*hh)) for i in range(7)]+[p+d*((i/6-.5)*w)+s*(math.sin(i*1.6+k)*.0045*v+.006*v+.0022)+V((0,0,-v*hh)) for i in range(6,-1,-1)])
        M.mesh(CLOTH[c],loft(G)); t+=w/L+.05; k+=1
def bale(M,x,y,z,a=0,r=.052,w=.085): R=Matrix.Translation((x,y,z+r))@Matrix.Rotation(a,4,"Z"); G=Mass("f",.0); G.cyl(HAY,(-w/2,0,0),(w/2,0,0),r,22); [G.cyl(HAY,(-w/2-.003,0,0),(w/2+.003,0,0),r*q,18) for q in(.82,.55,.28)]; [G.cyl(ROPE,(k*w*.28-.0015,0,0),(k*w*.28+.0015,0,0),r+.0015,22) for k in(-1,1)]; put_in(M,G,R)
def cart(M,x,y,z,a=0,load=True):
    G=Mass("f",.0); [G.box(WOOD,(0,-.055+i*.028,.080),(.24,.025,.010)) for i in range(5)]; [G.box(WOOD,(0,k*.070,.104+j*.022),(.25,.008,.018)) for k in(-1,1) for j in(0,1)]; [G.box(WOOD,(k*.118,0,.104+j*.022),(.008,.14,.018)) for k in(-1,1) for j in(0,1)]
    for k in(-1,1):
        limb(G,WOOD,[(0+.050*math.cos(t*.5236),k*.090,.052+.050*math.sin(t*.5236)) for t in range(13)],.0065); [G.cyl(WOOD,(0,k*.090,.052),(.048*math.cos(t*.785),k*.090,.052+.048*math.sin(t*.785)),.0035,5) for t in range(8)]; limb(G,WOOD,[(.11,k*.045,.078),(.30,k*.040,.050)],.006)
    G.cyl(IRON,(0,-.095,.052),(0,.095,.052),.006,8)
    if load:
        vs,fs=flock([((random.uniform(-.09,.09),random.uniform(-.04,.04),.115+random.uniform(0,.05)),.045) for _ in range(12)],5000,.014); G.mesh(HAY,pack("h",[(vs,fs,HAY)])); G.mesh(HAY,pack("h",[(*_foam([((q*.06,0,.125),.055) for q in(-1,0,1)],1),HAY)]))
    put_in(M,G,Matrix.Translation((x,y,z))@Matrix.Rotation(a,4,"Z"))
def barrow(M,x,y,z,a=0): G=Mass("f",.0); G.mesh(P_("barrow","#5f7f6a",.5),loft([[V((-.045,-.026,.040)),V((.040,-.026,.040)),V((.040,.026,.040)),V((-.045,.026,.040))],[V((-.060,-.042,.085)),V((.065,-.042,.085)),V((.065,.042,.085)),V((-.060,.042,.085))]])); G.mesh(H.DOORS[3],pack("h",[(*_foam([((0,0,.080),.036),((.025,.0,.078),.030),((-.028,.0,.078),.030)],1),H.DOORS[3])])); G.cyl(IRON,(.080,-.007,.022),(.080,.007,.022),.022,14); [limb(G,WOOD,[(.080,k*.012,.024),(-.045,k*.030,.050),(-.125,k*.036,.072)],.0045) for k in(-1,1)]; [limb(G,WOOD,[(-.045,k*.030,.050),(-.052,k*.032,0)],.004) for k in(-1,1)]; put_in(M,G,Matrix.Translation((x,y,z))@Matrix.Rotation(a,4,"Z"))
def hive(M,x,y,z,c="cream"): [M.box(CLOTH[c if i%2 else "sky"],(x,y,z+.030+i*.032),(.062,.058,.030)) for i in range(3)]; M.box(H.ZINC,(x,y,z+.116),(.074,.070,.012)); M.box(H.BLACK_,(x,y-.0295,z+.022),(.030,.003,.006)); [M.box(WOOD,(x+k*.022,y,z+.006),(.010,.055,.014)) for k in(-1,1)]
def veg(name,x0,y0,L,z,kind=0):  # a row of cabbages, lettuce or beans on poles
    n=int(L/.045); pts=[(x0+i*.045,y0,z+.012) for i in range(n)]
    if kind<2: bl=[(p,.019*random.uniform(.8,1.15)) for p in pts]; o=bpy.data.objects.new(name,pack(name,[(*flock(bl,14000,.0125),LEAF[(6,5)[kind]]),(*_foam(bl,.75),LEAF[(6,5)[kind]])])); col.objects.link(o); return o
    else:
        M=Mass(name,.0); bl=[]
        for p in pts[::2]: [limb(M,WOOD,[(p[0]+k*.016,p[1]+q*.014,p[2]),(p[0],p[1],p[2]+.125)],.0028) for k in(-1,1) for q in(-1,1)]; bl+=[((p[0]+random.gauss(0,.006),p[1]+random.gauss(0,.006),p[2]+j*.018),.0135) for j in range(6)]
        o=bpy.data.objects.new(name,pack(name,[(*flock(bl,14000,.0080),LEAF[0])])); col.objects.link(o); M.done().parent=o; return o
def logs(M,x,y,z,a=0,n=4,L=.13,m=None):
    for r in range(n):
        for i in range(n-r): q=Matrix.Rotation(a,3,"Z")@V((0,(i-(n-r-1)/2)*.030,.015+r*.026)); d=Matrix.Rotation(a,3,"Z")@V((L/2,0,0)); M.cyl(m or WOOD,V((x,y,z))+q-d,V((x,y,z))+q+d,.0145,9)
def bricks(M,x,y,z,a=0): [M.box(H.RED,V((x,y,z))+Matrix.Rotation(a,3,"Z")@V((-.05+i*.034,-.02+j*.040,.011+k*.020)),(.032,.037,.018),Euler((0,0,a+random.gauss(0,.03)))) for k in range(4) for i in range(4) for j in range(2) if k<3 or i<2]
def barrel(M,x,y,z,m=None): lathed(M,m or WOOD,x,y,z,[(0,0),(.028,0),(.036,.040),(.028,.082),(.024,.082),(0,.078)],16); [M.cyl(IRON,(x,y,z+q),(x,y,z+q+.006),.0355,16) for q in(.018,.058)]
def crates(M,x,y,z,a=0,n=3):  # fruit in front of the shop
    for i in range(n):
        q=V((x,y,z))+Matrix.Rotation(a,3,"Z")@V((i*.078,0,0)); R=Euler((.35,0,a)); M.box(PALE,q+V((0,.004,.048)),(.070,.052,.026),R); [M.box(WOOD,q+V((k*.028,.018,.020)),(.007,.007,.040)) for k in(-1,1)]; c=BLOOMS[(0,3,5)[i%3]] if i!=1 else LEAF[5]; M.mesh(c,pack("fr",[(*_foam([(tuple(q+R.to_matrix()@V((u*.0125,v*.0125,.016))+V((0,.004,.048))),.0072) for u in(-2,-1,0,1,2) for v in(-1.4,-.5,.5,1.4)],1.0),c)]))
def parasol(M,x,y,z,c="red"):  # a table under a sunshade
    M.cyl(IRON,(x,y,z),(x,y,z+.30),.005,8); M.cyl(TRIM,(x,y,z+.095),(x,y,z+.102),.052,20); n=12
    for i in range(n): b0,b1=6.283*i/n,6.283*(i+1)/n; M.mesh(CLOTH[c] if i%2 else CLOTH["cream"],loft([[V((x+math.cos(b)*q,y+math.sin(b)*q,z+zz)) for b in(b0,b1)]+[V((x+math.cos(b)*q,y+math.sin(b)*q,z+zz-.004)) for b in(b1,b0)] for q,zz in((.125,.245),(.120,.262),(.060,.292),(.004,.305))]))
    for k in(-1,1): M.cyl(WOOD,(x+k*.085,y-.01,z+.052),(x+k*.085,y-.01,z+.060),.024,12); [limb(M,IRON,[(x+k*.085+.014*math.cos(j*2.1),y-.01+.014*math.sin(j*2.1),z+.052),(x+k*.085+.022*math.cos(j*2.1),y-.01+.022*math.sin(j*2.1),z)],.0025) for j in range(3)]
def footbridge():  # over the brook, with a rail
    p,d=land.BROOK.pos(land.BROOK.len*.62); M=Mass("footbridge",.0015); z=float(height(p.x-d.y*.30,p.y+d.x*.30)); a=math.atan2(d.y,d.x)+math.pi/2; n=11
    for i in range(n): u=(i/(n-1)-.5); M.box(PALE,(u*.44,0,.062-.12*u*u),(.036,.17,.010),Euler((0,.24*u*2,0)))
    for k in(-1,1): limb(M,WOOD,[(-.23,k*.078,.030),(0,k*.078,.056),(.23,k*.078,.030)],.009); limb(M,WOOD,[(-.22,k*.080,.125),(0,k*.080,.158),(.22,k*.080,.125)],.0055); [M.cyl(WOOD,(u,k*.080,.02),(u,k*.080,.158-.65*u*u),.006,6) for u in(-.21,-.07,.07,.21)]
    M.done((V((p.x,p.y,z-.012)),a,1.25))
def boat(x,y,z,a=0):
    M=Mass("boat",.0); m=P_("boat","#b0563c",.5); R=[]
    for i in range(9): u=i/8*2-1; w=.055*(1-abs(u)**2.4)+.002; R.append([V((u*.135,k*w*q,.040+.014*u*u-h)) for k,q,h in((-1,1,0),(-1,.72,.030),(1,.72,.030),(1,1,0),(1,.88,.001),(1,.60,.024),(-1,.60,.024),(-1,.88,.001))])
    M.mesh(m,loft(R)); [M.box(PALE,(u,0,.030),(.022,.092,.006)) for u in(-.050,.035)]; [limb(M,PALE,[(-.02,k*.020,.042),(.10,k*.085,.052)],.0032) for k in(-1,1)]; M.done((V((x,y,z)),a))
def jetty(x,y,z,a=0):
    M=Mass("jetty",.0015); [M.box(PALE,(i*.036,random.gauss(0,.002),.062),(.032,.13,.009)) for i in range(9)]; [M.cyl(WOOD,(u,k*.056,-.10),(u,k*.056,.085 if u>.2 else .058),.008,8) for u in(.02,.15,.28) for k in(-1,1)]; figure(M,.255,.0,.066,math.pi/2,"man","moss","brown","hold","hold","mustard",sit=True); limb(M,WOOD,[(.300,0,.130),(.46,.0,.250)],.0028); limb(M,ROPE,[(.46,0,.250),(.475,0,.02)],.0009); M.done((V((x,y,z)),a))
