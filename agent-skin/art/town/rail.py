# Everything that the browser needs to run the trains, taken from the same models as the picture. After a change of trains.py, land.py or houses.py run rail.sh again; no code in the browser has to change.
#   do=data   rail.json + rail.bin: every wagon as light geometry (material, shade in the corners, which wheel or rod a point belongs to), the three tracks, how much sun and sky there is along them; tone.png: the film of the picture as a table
#   do=probe   probe.exr: all around, as seen from the track, for reflections; day.json: the sun
import sys,os,json; sys.dont_write_bytecode=True; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
A=dict(x.split("=") for x in sys.argv[sys.argv.index("--")+1:]); OUT=A["out"]; DO=A["do"]; os.makedirs(OUT,exist_ok=True)
import kit
LOOKS={}   # name of the material: colour, roughness, metal, glow
def note(kind):
    f=getattr(kit,kind)
    def g(name,color,rough=None,*a,**k):
        d={"livery":.40,"paint":.72,"enamel":.16,"metal":.3,"plain":.6}; LOOKS[name]=[*kit.lin(color),1. if kind=="emit" else (d[kind] if rough is None else rough),1. if kind=="metal" else 0.,0. if kind!="emit" else rough]; return f(name,color,*(() if rough is None else (rough,)),*a,**k)
    setattr(kit,kind,g)
[note(k) for k in("livery","paint","enamel","metal","plain","emit")]
from kit import *
import land, houses as H, trains as T
TS=land.TS; TRACKS=[("main",land.MAIN),("mid",land.MID),("inner",land.INNER)]
if DO=="data":
    PARTS=[]; w0=T.wheel
    def wheel(M,x,y,r,*a,**k):   # remembers which points belong to this wheel
        was={n:len(b.verts) for n,(b,_) in M.b.items()}; w0(M,x,y,r,*a,**k); q=("wheel",round(x,4),round(T.RT+r,4),r); i=PARTS.index(q) if q in PARTS else (PARTS.append(q) or len(PARTS)-1)
        for n,(b,_) in M.b.items():
            l=b.verts.layers.int.get("part") or b.verts.layers.int.new("part"); b.verts.ensure_lookup_table()
            for v in b.verts[was.get(n,0):]: v[l]=i+1
    T.wheel=wheel
    from mathutils.bvhtree import BVHTree
    rs=np.random.default_rng(3); u=rs.uniform(0,1,64); a=np.arange(64)*2.39996; u=(np.arange(64)+.5)/64; HEMI=[V((math.sqrt(q)*math.cos(b),math.sqrt(q)*math.sin(b),math.sqrt(1-q))) for q,b in zip(u,a)]
    def export(M,name,parts):
        P=[];Nn=[];Mt=[];Pt=[];F=[];n0=0; alltri=[];allv=[]
        for b,m in M.b.values():
            l=b.verts.layers.int.get("part") or b.verts.layers.int.new("part"); long=[e for e in b.edges if e.calc_length()>.30 and any(f.calc_area()>.012 for f in e.link_faces)]
            if long: bmesh.ops.subdivide_edges(b,edges=long,cuts=5,use_grid_fill=True)
            bmesh.ops.triangulate(b,faces=b.faces); b.normal_update(); me=bpy.data.meshes.new("x"); b.to_mesh(me); [setattr(p,"use_smooth",True) for p in me.polygons]; me.set_sharp_from_angle(angle=rad(38)); part=[d.value for d in me.attributes["part"].data]; k=len(allv); allv+=[v.co.copy() for v in me.vertices]
            for p in me.polygons: c=[me.vertices[i].co.copy() for i in p.vertices]; alltri.append(tuple(k+i for i in p.vertices)); F.append((c,[me.corner_normals[i].vector.copy() for i in p.loop_indices],p.normal.copy(),m.name.split(".")[0],part[p.vertices[0]]))
        g=len(allv); allv+=[V((-3,-3,.05)),V((3,-3,.05)),V((3,3,.05)),V((-3,3,.05))]; alltri+=[(g,g+1,g+2),(g,g+2,g+3)]; T_=BVHTree.FromPolygons(allv,alltri); R=.30
        def shade(p,n):
            s=0; a=n.cross(V((0,0,1)) if abs(n.z)<.9 else V((1,0,0))).normalized(); b=n.cross(a)
            for h in HEMI:   # thin things that sit on a wall (panes, lines, handles) are passed through, else their dark would spread over the whole wall
                w=a*h.x+b*h.y+n*h.z; o=p+n*.0015; far=0
                for _ in range(5):
                    r=T_.ray_cast(o,w,R-far)
                    if r[0] is None or far+r[3]>.034: break
                    far+=r[3]+.0005; o=r[0]+w*.0005
                s+=1 if r[0] is None else (far+r[3])/R
            return s/len(HEMI)
        def buried(p,n):
            a=n.cross(V((0,0,1)) if abs(n.z)<.9 else V((1,0,0))).normalized(); b=n.cross(a); return all((lambda r:r[0] is not None and r[3]<.05)(T_.ray_cast(p+n*.0015,a*h.x+b*h.y+n*h.z,R)) for h in HEMI[::4])
        mats=[]; V_={}; I=[]; left=0
        for c,ns,fn,mn,pt in F:
            if fn.length<.5 or fn.z<-.35 and pt==0 or (fn.y>.55 and fn.z<.4 and pt==0) or (pt and c[0].y>0): left+=1; continue   # never seen from the front
            mid=(c[0]+c[1]+c[2])/3; big=max((c[i]-mid).length for i in range(3)); 
            if all(buried(q+(mid-q)*.1,fn) for q in c) and buried(mid,fn): left+=1; continue
            ao=[shade(q+(mid-q)*min(.4,.012/max(big,1e-4)),fn) for q in c]
            if mn not in mats: mats.append(mn)
            for q,n,s in zip(c,ns,ao):
                key=(round(q.x*2048),round(q.y*2048),round(q.z*2048),round(n.x*50),round(n.y*50),round(n.z*50),mats.index(mn),pt,round(s*24)); i=V_.setdefault(key,(len(V_),q.copy(),n.copy(),mats.index(mn),pt,s))[0]; I.append(i)
        L=sorted(V_.values(),key=lambda x:x[0]); print("INFO",name,"points",len(L),"faces",len(I)//3,"never seen",left,flush=True); return dict(name=name,mats=mats,parts=parts,points=len(L),index=len(I)),L,I
    models=[];blob=bytearray()
    def octa(n): n=n/(abs(n.x)+abs(n.y)+abs(n.z)); x,y=n.x,n.y; x,y=(x,y) if n.z>=0 else ((1-abs(n.y))*math.copysign(1,n.x),(1-abs(n.x))*math.copysign(1,n.y)); return round(x*100),round(y*100)
    def add(M,name):
        parts=[list(q[:4]) for q in PARTS]
        if name=="engine":   # the rods: long steel bars beside the drivers. The coupling rod goes round with the crank, the main rod only with its back end, the piston rod only to and fro; the eccentric rod hangs on the short crank
            drive=[q for q in PARTS if q[3]>.09]; cx,cz,r=sum(q[1] for q in drive)/len(drive),drive[0][2],drive[0][3]; b,_=next(x for k,x in M.b.items() if k.startswith("steel")); l=b.verts.layers.int.get("part") or b.verts.layers.int.new("part"); seen=set()
            for v in b.verts:
                if v in seen or v[l]: continue
                isle={v}; todo=[v]
                while todo:
                    for e in todo.pop().link_edges:
                        for w in e.verts:
                            if w not in isle: isle.add(w); todo.append(w)
                seen|=isle; x0,x1=min(w.co.x for w in isle),max(w.co.x for w in isle); y=abs(sum(w.co.y for w in isle)/len(isle)); z=sum(w.co.z for w in isle)/len(isle)
                if not(.10<y<.16 and x0>-.40 and x1<.565 and .10<z<.20): continue
                kind="eccentric" if .35<x1-x0<.6 and x1>.40 else "main" if .35<x1-x0<.6 else "piston" if x0>.28 and x1>.5 else "wheel" if .03<x1-x0<.08 else "couple"; q=(kind,round(x0,3),round(x1,3),r) if kind!="wheel" else ("wheel",*min(((d[1],d[2],d[3]) for d in drive),key=lambda d:abs(d[0]-cx)))   # the short crank at the middle axle is one piece with its wheel
                if q not in PARTS: PARTS.append(q); parts.append(list(q))
                for w in isle: w[l]=PARTS.index(q)+1
        d,L,I=export(M,name,parts); a=np.array([[*(round(c*8192) for c in q[1])] for q in L],np.int16); n=np.array([octa(q[2]) for q in L],np.int8); m=np.array([[q[3],q[4],round(q[5]*255)] for q in L],np.uint8); i=np.array(I,np.int32)
        for arr in(a.T,n.T,m.T): 
            raw_=arr.astype(np.int32); dl=np.diff(raw_,axis=1,prepend=0).astype(np.int16 if arr.dtype==np.int16 else np.uint8)
            if arr.dtype==np.int16: q=np.ascontiguousarray(dl).view(np.uint8).reshape(*dl.shape,2); blob.extend(q[...,0].tobytes()); blob.extend(q[...,1].tobytes())
            else: blob.extend(dl.tobytes())
        top=np.maximum.accumulate(np.r_[-1,i])[:-1]; di=(top+1-i).astype(np.uint16); q=di.view(np.uint8).reshape(-1,2); blob.extend(q[:,0].tobytes()); blob.extend(q[:,1].tobytes()); d["mats"]=[[k,*[round(x,4) for x in LOOKS.get(k,[.2,.2,.2,.6,0,0])]] for k in d["mats"]]; [print("INFO no colour known for",k[0]) for k in d["mats"] if k[0] not in LOOKS]; models.append(d); PARTS.clear()
    add(T.express(),"engine"); add(T.tender(),"tender"); add(T.coach(),"coach")
    for name,c,_,_ in T.SMALL:
        PARTS.clear(); k=len(PARTS); a,b=T.railcar(c,name); keep=list(PARTS); add(a,name+"1"); PARTS[:]=keep; add(b,name+"2")
    [bpy.data.objects.remove(o,do_unlink=True) for o in list(col.objects)]
    # the light along the tracks. The board throws no shadow on the town, so it is left out here
    land.build(False); H.town(); H.green(); T.signal(); [bpy.data.objects.remove(o,do_unlink=True) for o in list(col.objects) if o.name.startswith(("water","smoke"))]; dg=bpy.context.evaluated_depsgraph_get(); vv=[];ff=[];n_=0
    for i_ in dg.object_instances:   # all that can throw a shadow, as one tree of triangles
        o=i_.object
        if o.type!="MESH" or o.name.startswith(("land.","stone","tuft","bloom","base","blade")): continue
        me=o.data; k=len(me.vertices)
        if not k or not me.polygons: continue
        a=np.empty(k*3,np.float32); me.vertices.foreach_get("co",a); M_=np.array(i_.matrix_world); a=a.reshape(-1,3)@M_[:3,:3].T+M_[:3,3]
        if a[:,1].min()>9 or a[:,0].min()>18 or a[:,0].max()<-18: continue
        me.calc_loop_triangles(); t=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get("vertices",t); vv.append(a); ff.append(t.reshape(-1,3)+n_); n_+=k
    vv=np.concatenate(vv); ff=np.concatenate(ff); print("INFO shade tree",len(vv),len(ff),flush=True); SHADE=BVHTree.FromPolygons(vv.tolist(),ff.tolist()); S=-V((.80,.24,-.64)).normalized(); rnd=random.Random(5); tracks=[]
    NZ,TOPZ=10,.95; SIDE=(-.26,0,.26)
    for name,p in TRACKS:
        n=len(p.P); st=2; rows=[]
        for i in range(0,n,st):
            q,d=p.pos(p.t[i]); y=V((-d.y,d.x,0)); col_=[]
            for k in range(NZ):
                z=.13+(TOPZ-.13)*k/(NZ-1); v=[]
                for s in SIDE:
                    o=q+y*s+V((0,0,z)); f=0
                    for _ in range(6): f+=SHADE.ray_cast(o,(S+V((rnd.gauss(0,.012),rnd.gauss(0,.012),rnd.gauss(0,.012)))).normalized())[0] is None
                    v.append(round(255*f/6))
                col_.append(v)
            f=0
            for h in HEMI[::2]: f+=SHADE.ray_cast(q+V((0,0,.55)),V((h.x,h.y,h.z)),2.5)[0] is None
            rows.append((col_,round(255*f/32)))
        lit=np.array([r[0] for r in rows],np.uint8).transpose(2,1,0); sky=np.array([r[1] for r in rows],np.uint8); L_=np.diff(lit.astype(np.int16),axis=2,prepend=0).astype(np.uint8); blob.extend(L_.tobytes()); blob.extend(np.diff(sky.astype(np.int16),prepend=0).astype(np.uint8).tobytes())
        gates=[float(p.t[np.argmin(np.where((p.P[:,0]<0)==(k<0),np.abs(p.P[:,1]-land.GATE),99))]) for k in(-1,1)]; tracks.append(dict(name=name,len=float(p.len),step=float(p.t[1]),n=n,cols=len(rows),pts=[[round(float(x),4) for x in p.P[i]] for i in range(0,n,4)],every=4,gates=[round(g,3) for g in gates])); print("INFO track",name,"%.2f"%p.len,gates,len(rows),flush=True)
    def seat(p,x):   # the near branch of the inner line, as in trains()
        t=p.near(x) if p is not land.INNER else next(u for u in np.arange(0,p.len,.02) if p.pos(u)[0].x>=x and (x<0 or u>p.len*.5) and (x>0 or p.pos(u)[0].y<1.2)); return [next(n for n,q in TRACKS if q is p),round(float(t),3)]
    c=[1.375*TS]+[(1.875+1.045+2.08*i)*TS for i in range(4)]; t0=float(land.MAIN.near(4.1))
    json.dump(dict(scale=TS,railtop=T.RT,sun=[.80,.24,-.64],levels=[NZ,.13,TOPZ,.26],models=models,tracks=tracks,main=dict(rest=round(t0,3),wagons=[["engine",0,1.5],["tender",round(-c[0],4),.7]]+[["coach",round(-x,4),1.4] for x in c[1:]]),small=dict(wagons=[[1,round(.585*TS,4),.6],[2,round(-.585*TS,4),.6]],seats={n:seat(p,x) for n,_,p,x in T.SMALL}),chimney=[.74,0,.60],spots={k:[round(x,1) for x in v] for k,v in SPOTS.items()},bytes=len(blob)),open(OUT+"/rail.json","w"),separators=(",",":")); open(OUT+"/rail.bin","wb").write(bytes(blob)); print("INFO blob",len(blob))
    # the film of the picture (AgX, its look and exposure) as a table: light in, colour of the picture out
    n=24; im=bpy.data.images.new("tone",n*n,n,float_buffer=True); im.colorspace_settings.name="Linear Rec.709"; g=2.0**(np.arange(n)/(n-1)*15-9)-2.0**-9; b,gr,r=np.meshgrid(g,g,g,indexing="ij"); px=np.zeros((n,n*n,4),np.float32); px[...,3]=1
    for k in range(n): px[:,k*n:(k+1)*n,0]=r[k]; px[:,k*n:(k+1)*n,1]=gr[k]; px[:,k*n:(k+1)*n,2]=b[k]
    im.pixels.foreach_set(px.ravel()); V_=sc.view_settings; V_.view_transform="AgX"; V_.look="AgX - Medium High Contrast"; V_.exposure=.58; sc.render.image_settings.file_format="PNG"; im.save_render(OUT+"/tone.png",scene=sc); print("INFO tone")
else:
    import board as B, front, room
    land.build(True); H.town(); H.green(); T.signal(); B.build(land.TREES); front.build(); room.room()
    R=sc.render; R.engine="CYCLES"; Y=sc.cycles; Y.device="CPU"; Y.use_auto_tile=True; Y.tile_size=1024; Y.denoising_use_gpu=False; c=bpy.data.cameras.new("eye"); cam=bpy.data.objects.new("eye",c); col.objects.link(cam); sc.camera=cam; c.clip_start=.05; c.clip_end=200
    room.light([o for o in col.objects if o.type=="MESH" and o.name.startswith(("board","slate","timetable","sign.folder","sign.branch","sign.cost","sign.menu"))]); import morning; morning.light(); s_=bpy.data.lights["sun"]; json.dump([s_.energy*x for x in s_.color],open(OUT+"/day.json","w")); c.type="PANO"; c.panorama_type="EQUIRECTANGULAR"; cam.location=land.MAIN.pos(land.MAIN.near(0))[0]+V((0,0,.9)); cam.rotation_euler=(rad(90),0,0); R.resolution_x,R.resolution_y=256,128; Y.samples=256; Y.use_denoising=True; R.image_settings.file_format="OPEN_EXR"; R.image_settings.color_depth="16"; R.filepath=OUT+"/probe.exr"; bpy.ops.render.render(write_still=True); im=bpy.data.images.load(OUT+"/probe.exr"); a=np.empty(256*128*4,np.float32); im.pixels.foreach_get(a); np.save(OUT+"/probe.npy",a.reshape(128,256,4)[::-1,:,:3]); print("SHOT probe")
