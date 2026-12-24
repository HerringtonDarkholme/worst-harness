# berry-sheet.py <folder with berry-on, berry-off, berry-alone>: one sheet for the browser, left the strawberry on nothing, right only its shadow on the wood: by how much each colour of the wood gets darker (white: not at all).
# Needs numpy: run it with the python of Blender (…/Blender.app/Contents/Resources/5.*/python/bin/python3.13).
import sys,os,subprocess as S
import numpy as np
O=sys.argv[1]; T=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../src/themes/kitchen-top"); W,H=map(int,S.check_output(["magick","identify","-format","%w %h",O+"/berry-on.png"]).split())
def read(n,c): return np.frombuffer(S.check_output(["magick",O+"/"+n+".png","-depth","8",("rgba" if c==4 else "rgb")+":-"]),np.uint8).reshape(H,W,c)/255.
def soft(a,r):
    k=np.exp(-np.arange(-3*r,3*r+1)**2/(2.*r*r)); k/=k.sum(); f=lambda v:np.convolve(np.pad(v,3*r,mode="edge"),k,"valid"); return np.apply_along_axis(f,0,np.apply_along_axis(f,1,a))
on,off,me=read("berry-on",3),read("berry-off",3),read("berry-alone",4); a=me[...,3]; free=(a<.004).astype(float); free*=(soft(free,2)>.97)*(off.sum(-1)>.45); near=soft(free,3)>.45; hid=soft((a>.5).astype(float),5)   # free: wood that is seen. The gap between two boards tells nothing
y,x=np.mgrid[0:H,0:W]; rim=np.clip(np.minimum(np.minimum(x,W-1-x),np.minimum(y,H-1-y))/22.,0,1); shade=np.ones((H,W,3))
for c in range(3):
    dark=1-np.clip(soft(on[...,c]*free,4)/np.maximum(soft(off[...,c]*free,4),.01),0,1); fill,known=dark.copy(),near.copy()
    for r in(4,8,16,32,64): w=soft(known.astype(float),r); d=soft(dark*near,r)/np.maximum(soft(near.astype(float),r),1e-6); take=~known&(w>.03); fill[take]=d[take]; known|=take
    fill=soft(np.where(near,dark,np.minimum(.90,fill*1.12+.10*hid)),1); shade[...,c]=1-np.clip((fill-.02)/.98,0,1)*rim   # nothing of it at the edge of the cell
sheet=np.ones((H,2*W+8,4)); sheet[:,:W]=me; sheet[:,W:W+8]=0; sheet[:,W+8:,:3]=shade
S.run(["magick","-size","%dx%d"%(2*W+8,H),"-depth","8","rgba:-",O+"/berry-sheet.png"],input=(np.clip(sheet,0,1)*255+.5).astype(np.uint8).tobytes(),check=True); S.run(["cwebp","-quiet","-q","93","-alpha_q","100","-m","6","-sharp_yuv","-exact",O+"/berry-sheet.png","-o",T+"/berry.webp"],check=True); print(W,H,"deepest",shade.min((0,1)).round(2),os.path.getsize(T+"/berry.webp"))
