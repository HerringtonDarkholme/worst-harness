# The colours of the still (AgX, medium high contrast) as a table for the browser:  Blender -b tower.blend --python lut.py -- <work folder>
# 32 slices of 32x32 side by side. The way in is log2(light / .18), from -10 to 7.
import sys, os, bpy, numpy as np, subprocess
OUT=sys.argv[sys.argv.index("--")+1]; n=32; s=np.arange(n)/(n-1); x=.18*2**(s*17-10); x[0]=0; b,g,r=np.meshgrid(x,x,x,indexing="ij"); a=np.ones((n,n*n,4),"f4")
for k in range(n): a[:,k*n:(k+1)*n,0]=r[k]; a[:,k*n:(k+1)*n,1]=g[k]; a[:,k*n:(k+1)*n,2]=b[k]
im=bpy.data.images.new("lut",n*n,n,float_buffer=True,alpha=True); im.pixels.foreach_set(a[::-1].ravel()); sc=bpy.context.scene; f=sc.render.image_settings; f.media_type="IMAGE"; f.file_format="PNG"; f.color_mode="RGB"; f.color_depth="8"; sc.render.dither_intensity=0; im.save_render(OUT+"/lut.png",scene=sc)
subprocess.run(["/opt/homebrew/bin/cwebp","-quiet","-lossless","-exact",OUT+"/lut.png","-o",OUT+"/lut.webp"],check=True); print("SIZE lut",os.path.getsize(OUT+"/lut.webp"))
