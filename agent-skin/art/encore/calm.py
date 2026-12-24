# calm.py in.png out.png   the lower edge of the glass: broken letters become a hint of colour. Run with Blender's python (numpy); reading and writing through magick
import sys,subprocess,numpy as np
i,o=sys.argv[1:]; w,h=map(int,subprocess.run(['magick','identify','-format','%w %h',i],capture_output=True,text=True).stdout.split())
a=np.frombuffer(subprocess.run(['magick',i,'-depth','16','-endian','LSB','rgba:-'],capture_output=True).stdout,'<u2').reshape(h,w,4).astype(np.float32)/65535
b=a.copy(); s=int(w*.055); k=np.exp(-.5*(np.arange(-3*s,3*s+1)/s)**2); k/=k.sum()
y0,y1=int(h*.795),int(h*.862); band=a[y0:y1,:,:3]
soft=np.stack([[np.convolve(np.pad(r[:,c],3*s,'reflect'),k,'valid') for c in range(3)] for r in band]).transpose(0,2,1)
grain=(band-soft); x=np.linspace(0,1,w)[None,:]; y=np.linspace(0,1,y1-y0)[:,None]
sm=lambda e0,e1,v:(lambda t:t*t*(3-2*t))(np.clip((v-e0)/(e1-e0),0,1))
m=sm(.098,.115,x)*(1-sm(.885,.902,x)); lo=.795; ys=(y0+np.arange(y1-y0))[:,None]/h
m=m*sm(.811,.815,ys)*(1-sm(.846,.850,ys)); b[y0:y1,:,:3]=band*(1-m[...,None])+(soft+grain*.10)*m[...,None]
subprocess.run(['magick','-size',f'{w}x{h}','-depth','16','-endian','LSB','rgba:-',o],input=(np.clip(b,0,1)*65535).astype('<u2').tobytes())
