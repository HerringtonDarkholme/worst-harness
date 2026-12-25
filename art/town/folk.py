# The people who walk about: one sheet of small pictures (shoot.py folk=/dir), and the ways they take as numbers. pack() makes src/themes/town/folk.webp and folk.js of it.
# Every row is one person, every column a step: eight each to the right, left, towards us and away, then standing: towards us, away. Rendered with the lens, the sun and the size of the town, each with its own shadow.
import os,sys,json,math
STEPS=8; TURNS=(90,-90,0,180); COLS=STEPS*4+2; GAP=.5; ROW=-2.3; CELL=(72,60); FOOT=(20,46)   # a cell in picture points, and where the feet stand in it
WHO=[dict(who="man",top="navy",low="brown",hat="brown",skin=0,hair=0),dict(who="woman",top="red",low="navy",hair=1,skin=3),dict(who="man",top="moss",low="grey",hair=2,skin=0,bag=0),dict(who="woman",top="mustard",low="plum",hat="cream",hair=0,skin=1),dict(who="man",top="grey",low="black",hat="black",hair=3,skin=3),dict(who="child",top="sky",low="navy",hair=2,skin=0)]
def walker(D,M,x,y,z,a,t,who="man",top="navy",low="brown",hat=None,skin=0,hair=0,bag=None):   # t: where in the double step, 0..1; None stands
    from kit import Mass,Matrix,V
    G=Mass("f",.0); T,L=D.CLOTH[top],D.CLOTH[low]; K,R=D.SKIN[skin],D.HAIR[hair]; go=t is not None; w=6.2832*(t or 0); lift=.0035*abs(math.cos(w)) if go else 0; skirt=who=="woman"
    for k in(-1,1):
        s=math.sin(w+(0 if k>0 else math.pi)); up=max(0,math.cos(w+(0 if k>0 else math.pi))); s,up=(s,up) if go else (0,0); hip=(k*.013,0,.112+lift); th=-.50*s-.18*up; kn=(k*.015,math.sin(th)*.054,hip[2]-math.cos(th)*.054); sh=.42*s*(-1 if s<0 else .1)-.0 ; an=-.50*s+.75*up; foot=(k*.016,kn[1]+math.sin(an)*.050,max(.010,kn[2]-math.cos(an)*.050)); r=(lambda q:.0082) if skirt else (lambda q:.0148-.003*q)
        D.limb(G,K if skirt else L,[hip,kn,foot],r); G.box(D.CLOTH["brown" if skirt else "black"],(foot[0],foot[1]-.008,foot[2]-.003),(.015,.034,.013))
        b=.55*s if go else 0; e=(k*.044,.034*math.sin(b),.183+lift-.034); h=(k*.046,e[1]+.036*math.sin(b)-.010,e[2]-.036); D.limb(G,T,[(k*.030,0,.183+lift),e,tuple(e[i]*.25+h[i]*.75 for i in range(3))],lambda q:.0105-.002*q); D.egg(G,K,h,(.0075,.0075,.009),seg=8)
    if skirt: D.rings(G,L,[(.037,.034 if go else .029,.052,0,0),(.033,.027,.080,0,0),(.027,.020,.115,0,0),(.021,.016,.140,0,0)])
    q=lift; D.rings(G,T,[(.027,.020,.100+q,0,0),(.026,.0195,.125+q,0,0),(.029,.020,.155+q,0,0),(.032,.019,.180+q,0,0),(.020,.014,.194+q,0,0),(.010,.010,.199+q,0,0)]); G.cyl(K,(0,0,.194+q),(0,-.002,.212+q),.0085,8); D.egg(G,K,(0,-.003,.226+q),(.0165,.0175,.0205)); D.egg(G,R,(0,.0035,.2305+q),(.0180,.0180,.0195)); D.egg(G,K,(0,-.0195,.224+q),(.0035,.004,.004),seg=6)
    if skirt: D.egg(G,R,(0,.013,.219+q),(.0155,.010,.0190))
    if hat: G.cyl(D.CLOTH[hat],(0,0,.236+q),(0,0,.239+q),.027,16); G.cyl(D.CLOTH[hat],(0,0,.238+q),(0,0,.254+q),.0175,14,.0150)
    if bag is not None: G.box(D.LEATHER[bag],(.050,-.004,.078),(.020,.062,.046)); D.limb(G,D.LEATHER[1],[(.050,-.018,.101),(.050,-.016,.112),(.050,.008,.112),(.050,.010,.101)],.003)
    c=.66 if who=="child" else 1.02; D.put_in(M,G,Matrix.Translation((x,y,z))@Matrix.Rotation(math.radians(a),4,"Z")@Matrix.Scale(c,4))
def ways():   # Blender axes. Where somebody can walk; `back`: behind all trains. A door is a place where somebody may appear
    import land; I=land.INNER; g=lambda x,y,up=.012:(round(x,3),round(y,3),round(float(land.height(x,y))+up,3)); Z=.129
    def edge(x): p,d=I.pos(I.near(x)); return (round(p.x-d.y*.385,3),round(p.y+d.x*.385,3),Z)
    line=[edge(-2.45+4.9*i/16) for i in range(17)]; lane=lambda k,a,b,n:[g(*(lambda p:(p.x,p.y))(land.LANES[k][0].pos(a+(b-a)*i/n)[0])) for i in range(n+1)]; L=land.LANES
    s6=lambda x:L[6][0].near(x); s2=lambda x:L[2][0].near(x); s0=lambda x:L[0][0].near(x)
    return dict(platform=dict(back=1,line=line,doors=[[(-1.38,-1.66,Z),(-1.52,-1.95,Z),(-1.60,-2.12,Z),edge(-1.72)],[(1.38,-1.66,Z),(1.48,-1.95,Z),(1.58,-2.12,Z),edge(1.68)]]),
      street=dict(back=1,line=lane(0,s0(3.0),L[0][0].near(5.9)*.999,24)), meadow=dict(back=0,line=lane(6,s6(7.15),s6(17.5),30)), farm=dict(back=0,line=lane(2,s2(-8.95),s2(-17.5),30)))
def run(D_,R):
    import bpy,kit,front,details as D
    os.makedirs(D_,exist_ok=True); col=kit.col; W=ways(); from kit import pix,V,Matrix
    json.dump(dict(ways=W,steps=STEPS,cell=CELL,foot=FOOT,rows=len(WHO)),open(D_+"/folk.json","w"))
    for o in col.objects:
        if o.type in("MESH","META","CURVE") and o.name.split(".")[0].rstrip("0123456789") not in("wall","window","floor","outside"): o.hide_render=True
    me=bpy.data.meshes.new("catch"); me.from_pydata([(-12,-6,0),(12,-6,0),(12,3,0),(-12,3,0)],[],[(0,1,2,3)]); c=bpy.data.objects.new("catch",me); col.objects.link(c); c.is_shadow_catcher=True; R.use_persistent_data=True; R.film_transparent=True; R.use_border=R.use_crop_to_border=True; R.image_settings.color_mode="RGBA"
    GX,GY,GW,GH=kit.PL.WIDE; x0=-(COLS-1)/2*GAP; sx=[pix((x0+i*GAP,ROW,0)) for i in range(COLS)]
    for r,w in enumerate(WHO):
        M=kit.Mass("walk%d"%r,.0); [walker(D,M,x0+i*GAP,ROW,0,TURNS[i//STEPS] if i<STEPS*4 else (0,180)[i-STEPS*4],(i%STEPS)/STEPS if i<STEPS*4 else None,**w) for i in range(COLS)]; M.done()
        x,y=sx[0][0]-FOOT[0]-4,sx[0][1]-FOOT[1]; X=sx[-1][0]+CELL[0]; R.border_min_x,R.border_max_x,R.border_min_y,R.border_max_y=(x-GX)/GW,(X-GX)/GW,1-(y+CELL[1]-GY)/GH,1-(y-GY)/GH; R.filepath=f"{D_}/row-{r}.png"; bpy.ops.render.render(write_still=True); print("SHOT folk",r,flush=True)
        for o in list(col.objects):
            if o.name.startswith("walk%d"%r): o.hide_render=True
    json.dump(dict(x=[round(q[0],2) for q in sx],y=round(sx[0][1],2),far=round(sx[0][2],3),origin=[round(sx[0][0]-FOOT[0]-4,2),round(sx[0][1]-FOOT[1],2)]),open(D_+"/sheet.json","w"))
def pack(D_,T):   # python3 folk.py /dir /src/themes/town
    import subprocess; J=json.load(open(D_+"/folk.json")); H=json.load(open(D_+"/sheet.json")); n=J["rows"]
    # the browser lays pictures over coded colours, Blender thinks in light: where a cell is only shadow, its cover is worked out again for coded colours
    for r in range(n): subprocess.run(["magick",f"{D_}/row-{r}.png","-channel","A","-fx","(u.r+u.g+u.b)<.06?1-pow(1-u.a,.4545):u.a","+channel",f"{D_}/c-{r}.png"],check=True)
    subprocess.run(["magick",*[f"{D_}/c-{r}.png" for r in range(n)],"-append","-depth","8",f"{D_}/folk.png"],check=True); subprocess.run(["cwebp","-quiet","-q","78","-alpha_q","50","-m","6","-sharp_yuv",f"{D_}/folk.png","-o",T+"/folk.webp"],check=True)
    w,h=map(int,subprocess.run(["magick","identify","-format","%w %h",f"{D_}/folk.png"],capture_output=True,text=True,check=True).stdout.split()); x=H["x"]; web=lambda q:[round(q[0],3),round(q[2],3),round(-q[1],3)]
    W={k:dict(back=v["back"],line=[web(p) for p in v["line"]],**({"doors":[[web(p) for p in d] for d in v["doors"]]} if "doors" in v else {})) for k,v in J["ways"].items()}
    open(T+"/folk.js","w").write("// Made by art/town/folk.py. The sheet of the people who walk (folk.webp) and the ways they take: x right, y up, -z away, as in places.js\nexport const FOLK = "+json.dumps(dict(sheet=[w,h],row=h//n,rows=n,steps=J["steps"],first=round(x[0]-H["origin"][0],2),gap=round((x[-1]-x[0])/(len(x)-1),3),foot=J["foot"][1],far=H["far"]))+";\nexport const WAYS = "+json.dumps(W,separators=(",",":"))+";\n"); print("folk.webp",w,h,os.path.getsize(T+"/folk.webp"))
if __name__=="__main__" and len(sys.argv)==3 and "blender" not in sys.argv[0].lower(): pack(sys.argv[1],sys.argv[2])
