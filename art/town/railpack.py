# railpack.py out=/dir depth=/depth.png rect=x0,y0,x1,y1 (in points): rail.json, rail.bin, tone.png and probe.npy of rail.py become src/themes/town/rail.js, and the depth of the picture (all.sh) rail.webp. Runs inside Blender, because that has numpy
import sys,os,json,zlib,base64,subprocess,math
import numpy as np, bpy
A=dict(x.split("=") for x in sys.argv[sys.argv.index("--")+1:]); D=A["out"]; T=os.path.realpath(os.path.join(os.path.dirname(os.path.realpath(__file__)),"../../src/themes/town")); T=A.get("to",T)
J=json.load(open(D+"/rail.json")); blob=bytearray(open(D+"/rail.bin","rb").read())
for m in J["models"]:
    for q in m["mats"]:
        if q[0]=="pane": q[1:]=[.022,.034,.044,.08,0,0]
        if q[0]=="goldline": q[1:4]=[c*k for c,k in zip(q[1:4],(.62,.56,.45))]   # its lines are a little wider here, so a little darker
im=bpy.data.images.load(D+"/tone.png"); im.colorspace_settings.name="Non-Color"; w,h=im.size; a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); a=np.round(a.reshape(h,w,4)[...,:3]*255).astype(np.uint8); J["tone"]=[h,len(blob)]; blob.extend(np.diff(a.astype(np.int16),axis=1,prepend=0).astype(np.uint8).transpose(2,0,1).tobytes())
# all around the track: nine numbers for soft light, two small pictures for reflections (sharp, dull)
P=np.load(D+"/probe.npy").astype(np.float64); H,W,_=P.shape; v=(np.arange(H)+.5)/H; u=(np.arange(W)+.5)/W; th=(.5-v)*math.pi; ph=(u-.5)*2*math.pi; ph,th=np.meshgrid(ph,th); X=np.stack([np.sin(ph)*np.cos(th),np.cos(ph)*np.cos(th),np.sin(th)],-1); da=np.cos(th)*math.pi/H*2*math.pi/W; P=np.minimum(P,60)
x,y,z=X[...,0],X[...,1],X[...,2]; Y=[.282095+0*x,.488603*y,.488603*z,.488603*x,1.092548*x*y,1.092548*y*z,.315392*(3*z*z-1),1.092548*x*z,.546274*(x*x-y*y)]; k=[math.pi]+[2*math.pi/3]*3+[math.pi/4]*5
J["soft"]=[[round(float((P[...,c]*Yi*da).sum()*ki/math.pi),5) for c in range(3)] for Yi,ki in zip(Y,k)]
def level(w,h,power):
    vv=(np.arange(h)+.5)/h; uu=(np.arange(w)+.5)/w; t=(.5-vv)*math.pi; p=(uu-.5)*2*math.pi; p,t=np.meshgrid(p,t); d=np.stack([np.sin(p)*np.cos(t),np.cos(p)*np.cos(t),np.sin(t)],-1).reshape(-1,3); S=P.reshape(-1,3); Q=X.reshape(-1,3); aa=da.reshape(-1); out=np.empty((w*h,3))
    for i,n in enumerate(d): k=np.maximum(0,Q@n)**power*aa; out[i]=(S*k[:,None]).sum(0)/k.sum()
    return out.reshape(h,w,3)
J["round"]=[]
for w,h,power in((64,32,260),(64,32,22)):
    e=np.round(np.clip((np.log2(level(w,h,power)+2**-9)+9)/15,0,1)*255).astype(np.uint8); J["round"].append([w,h,len(blob)]); blob.extend(np.diff(e.astype(np.int16),axis=1,prepend=0).astype(np.uint8).transpose(2,0,1).tobytes())
J["day"]=[round(x,3) for x in json.load(open(D+"/day.json"))]; J["rect"]=[float(q) for q in A["rect"].split(",")]; 
head=json.dumps(J,separators=(",",":")).encode(); raw=len(head).to_bytes(4,"little")+head+bytes(blob); z_=zlib.compressobj(9,zlib.DEFLATED,-15); z_=z_.compress(raw)+z_.flush()
open(T+"/rail.js","w").write("// Made by art/town/railpack.py: the wagons, the tracks, the light along them. Do not change it by hand.\nexport default \""+base64.b64encode(z_).decode()+"\";\n"); print("INFO rail.js",len(z_)*4//3)

# how far everything is from the eye: 0 is 28 dm, 255 is 35.65 dm. One grey picture serves all tracks
im=bpy.data.images.load(A["depth"]); im.colorspace_settings.name="Non-Color"; w,h=im.size; a=np.empty(w*h*im.channels,np.float32); im.pixels.foreach_get(a); a=a.reshape(h,w,im.channels)[::-1]; g=np.where(a[...,3]>.5,a[...,0],1.0) if im.channels==4 else a[...,0]; x0,y0,x1,y1=[int(float(q)) for q in A["rect"].split(",")]; g=28+20*g[y0+72:y1+72,x0+648:x1+648]
v=np.clip((g-28)/.03,0,255); v=np.round(np.where(v>60,np.round(v/2)*2,v)).astype(np.uint8); print("INFO depth",v.shape,float(g.min()),float(g.max()))
open(D+"/deep.pgm","wb").write(b"P5\n%d %d\n255\n"%(v.shape[1],v.shape[0])+v.tobytes()); subprocess.run(["magick",D+"/deep.pgm","-strip",D+"/deep.png"],check=True); subprocess.run(["cwebp","-quiet","-lossless","-z","9",D+"/deep.png","-o",T+"/rail.webp"],check=True); print("INFO rail.webp",os.path.getsize(T+"/rail.webp"))
