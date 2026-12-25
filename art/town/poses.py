# All poses of the controls, each rendered in its place (shoot.py poses=/dir): the browser shows the one that fits (src/themes/town/hands.webp, hands.js). pack() lays them side by side
import os,sys
RECT=dict(knob=(404,1898,132,130,25),fast=(660,1900,110,124,7),stop=(120,1886,190,146,9),mode=(884,1898,128,130,13),deny=(2597,1900,110,124,7),allow=(2745,1900,110,124,7),tall=(3216,1660,132,104,14),ewe=(3372,1711,84,48,8),wether=(3376,1662,76,49,8))   # x, y, w, h in points; how many
def run(D,R,GX,GY,GW,GH,only=None):
    import kit, front, meadow, age, time
    from meadow import FLOCK
    if not only or any(k in only for k in FLOCK): meadow.clear()
    col,bpy=kit.col,kit.bpy
    os.makedirs(D,exist_ok=True); R.use_persistent_data=True; R.use_border=True; R.use_crop_to_border=True
    for name,(x,y,w,h,n) in RECT.items():
        if only and name not in only.split(","): continue
        mine=[o for o in col.objects if o.name.split(".")[0]==name or name=="knob" and o.name.split(".")[0]=="knobring"]; [setattr(o,"hide_render",True) for o in mine]; R.border_min_x,R.border_max_x,R.border_min_y,R.border_max_y=(x-GX+.3)/GW,(x+w-GX+.3)/GW,1-(y+h-GY-.3)/GH,1-(y-GY-.3)/GH; t=time.time()
        for i in range(n):
            was=set(col.objects); (meadow if name in FLOCK or name=="tall" else front).pose(name,i/(n-1)); age.apply([o for o in col.objects if o not in was]); R.filepath=f"{D}/{name}-{i:02d}.png"; bpy.ops.render.render(write_still=True); [bpy.data.objects.remove(o,do_unlink=True) for o in list(col.objects) if o not in was]
        [setattr(o,"hide_render",False) for o in mine]; print("SHOT poses",name,n,"%.0f s"%(time.time()-t),flush=True)
def pack(D,T,leave=()):   # leave: rows that the browser does not know yet
    import subprocess,json
    rows=[]; y0=0; at={}
    for name,(x,y,w,h,n) in RECT.items():
        if name in leave: continue
        subprocess.run(["magick",*[f"{D}/{name}-{i:02d}.png" for i in range(n)],"-background","black","-alpha","remove","+append","+repage",f"{D}/row-{name}.png"],check=True); rows.append(f"{D}/row-{name}.png"); at[name]=[x,y,w,h,n,y0]; y0+=h
    W=max(q[2]*q[4] for q in at.values()); subprocess.run(["magick",*rows,"-background","black","-append","-depth","8",f"{D}/hands.png"],check=True); subprocess.run(["cwebp","-quiet","-q","86","-m","6","-sharp_yuv",f"{D}/hands.png","-o",T+"/hands.webp"],check=True)
    open(T+"/hands.js","w").write("// Made by art/town/poses.py. For every control: x, y, width, height in points of the picture, how many poses, and where its row begins in hands.webp\nexport const HANDS = "+json.dumps(at)+", SHEET = "+json.dumps([W,y0])+";\n"); print("hands.webp",W,y0,os.path.getsize(T+"/hands.webp"))
if __name__=="__main__" and len(sys.argv)>2 and "blender" not in sys.argv[0].lower(): pack(sys.argv[1],sys.argv[2],sys.argv[3].split(",") if len(sys.argv)>3 else ())   # python3 poses.py /dir /src/themes/town [rows to leave out]
