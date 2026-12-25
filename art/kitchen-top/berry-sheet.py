# berry-sheet.py <folder with berry-on, berry-off, berry-alone and the same of note>: one sheet for the browser. Above the strawberry, below the note: left the thing on nothing, right only its shadow on the wood: by how much each colour of the wood gets darker (white: not at all).
# Needs numpy: run it with the python of Blender (…/Blender.app/Contents/Resources/5.*/python/bin/python3.13).
import sys,os,subprocess as S
import numpy as np
O=sys.argv[1]; T=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../src/themes/kitchen-top")
def soft(a,r):
    k=np.exp(-np.arange(-3*r,3*r+1)**2/(2.*r*r)); k/=k.sum(); f=lambda v:np.convolve(np.pad(v,3*r,mode="edge"),k,"valid"); return np.apply_along_axis(f,0,np.apply_along_axis(f,1,a))
def row(name):
    W,H=map(int,S.check_output(["magick","identify","-format","%w %h",O+"/"+name+"-on.png"]).split()); read=lambda n,c:np.frombuffer(S.check_output(["magick",O+"/"+name+"-"+n+".png","-depth","8",("rgba" if c==4 else "rgb")+":-"]),np.uint8).reshape(H,W,c)/255.
    on,off,me=read("on",3),read("off",3),read("alone",4); a=me[...,3]; free=(a<.004).astype(float); free*=(soft(free,2)>.97)*(off.sum(-1)>.45); near=soft(free,3)>.45; hid=soft((a>.5).astype(float),5)   # free: wood that is seen. The gap between two boards tells nothing
    y,x=np.mgrid[0:H,0:W]; rim=np.clip(np.minimum(np.minimum(x,W-1-x),np.minimum(y,H-1-y))/22.,0,1); shade=np.ones((H,W,3))
    for c in range(3):
        dark=1-np.clip(soft(on[...,c]*free,4)/np.maximum(soft(off[...,c]*free,4),.01),0,1); fill,known=dark.copy(),near.copy()
        for r in(4,8,16,32,64): w=soft(known.astype(float),r); d=soft(dark*near,r)/np.maximum(soft(near.astype(float),r),1e-6); take=~known&(w>.03); fill[take]=d[take]; known|=take
        fill=soft(np.where(near,dark,np.minimum(.90,fill*1.12+.10*hid)),1); shade[...,c]=1-np.clip((fill-.02)/.98,0,1)*rim   # nothing of it at the edge of the cell
    q=np.ones((H,2*W+8,4)); q[:,:W]=me; q[:,W:W+8]=0; q[:,W+8:,:3]=shade; print(name,W,H,"deepest",shade.min((0,1)).round(2)); return q
rows=[row("berry"),row("note")]; w=max(q.shape[1] for q in rows); LAST,SMALL,N=300,150,13   # beside the strawberry the finished knot, large; under all the leaves on their way, small: they are only seen while they move
def cell(i,size): return np.frombuffer(S.check_output(["magick",O+"/way-%02d.png"%i,"-filter","Lanczos","-resize","%dx%d!"%(size,size),"-depth","8","rgba:-"]),np.uint8).reshape(size,size,4)/255.
h=sum(q.shape[0]+8 for q in rows)+2*(SMALL+1); sheet=np.zeros((h,w,4)); y=0
for q in rows: sheet[y:y+q.shape[0],:q.shape[1]]=q; y+=q.shape[0]+8
sheet[:LAST,1136:1136+LAST]=cell(N,LAST)
for i in range(1,N): x0,y0=((i-1)%8)*(SMALL+1),y+(i-1)//8*(SMALL+1); sheet[y0:y0+SMALL,x0:x0+SMALL]=cell(i,SMALL)
S.run(["magick","-size","%dx%d"%(w,h),"-depth","8","rgba:-",O+"/berry-sheet.png"],input=(np.clip(sheet,0,1)*255+.5).astype(np.uint8).tobytes(),check=True); S.run(["cwebp","-quiet","-q",os.environ.get("Q","90"),"-alpha_q","90","-m","6","-sharp_yuv","-exact",O+"/berry-sheet.png","-o",T+"/berry.webp"],check=True); print("sheet",w,h,os.path.getsize(T+"/berry.webp"))
