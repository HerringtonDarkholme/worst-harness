# One picture of everything:  render.sh out.png [size=1280x640] [n=48] [crop=u0,v0,u1,v1] [proxy=1] [lens=dof]
import sys, os; sys.dont_write_bytecode=True; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import things, back, lights
import time
A=dict(x.split("=") for x in sys.argv[sys.argv.index("--")+2:]); OUT=sys.argv[sys.argv.index("--")+1]
c=bpy.data.cameras.new("eye"); cam=bpy.data.objects.new("eye",c); col.objects.link(cam); sc.camera=cam; cam.rotation_euler=(rad(90),0,0); c.sensor_width=36; c.sensor_fit="HORIZONTAL"; c.clip_start=.05; c.clip_end=60
u0,v0,u1,v1=map(float,A.get("crop","0,0,1,1").split(",")); full=A.get("full"); 
if full: u0,v0,u1,v1=-.1875,-.16,1.1875,1.0625
w=(u1-u0)*WIDE; h=(v1-v0)*TALL; c.lens=36/w; c.shift_x=((u0+u1)/2-.5)*WIDE/w; c.shift_y=(HOR-(v0+v1)/2)*TALL/w
W=int(A.get("w","1280")); sc.render.resolution_x=W; sc.render.resolution_y=round(W*h/w)
c.dof.use_dof=True; c.dof.focus_distance=float(A.get("focus","2.9")); c.dof.aperture_fstop=float(A.get("f",".9"))
if A.get("proxy"): import proxy
sc.render.engine="CYCLES"; Y=sc.cycles; Y.device="CPU"; Y.samples=int(A.get("n","48")); Y.use_adaptive_sampling=True; Y.adaptive_threshold=.03; Y.use_denoising=True; Y.max_bounces=6; Y.caustics_reflective=False; Y.caustics_refractive=False; Y.sample_clamp_indirect=4
sc.view_settings.view_transform="AgX"; sc.view_settings.look="AgX - Medium High Contrast"; sc.view_settings.exposure=float(A.get("ev","0")); sc.render.filepath=OUT; t=time.time(); bpy.ops.render.render(write_still=True); print("SHOT",OUT,"%.0f s"%(time.time()-t))
