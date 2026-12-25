# The camera and the light: cold snow light through the window, warm candles on the desk. Main agent only.
from kit import *
c=bpy.data.cameras.new("cam"); c.sensor_fit="VERTICAL"; c.angle=rad(55.4); c.clip_end=3000; o=bpy.data.objects.new("cam",c); o.location=EYE; o.rotation_euler=(rad(90),0,0); col.objects.link(o); sc.camera=o
w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; T=w.node_tree; bg=T.nodes["Background"]; tc=T.nodes.new("ShaderNodeTexCoord"); s=T.nodes.new("ShaderNodeSeparateXYZ"); r=T.nodes.new("ShaderNodeValToRGB"); T.links.new(tc.outputs["Generated"],s.inputs[0]); T.links.new(s.outputs["Z"],r.inputs[0]); T.links.new(r.outputs[0],bg.inputs[0]); e=r.color_ramp.elements; e[0].position=0; e[0].color=(.16,.25,.42,1); e[1].position=.6; e[1].color=(.012,.026,.075,1); bg.inputs[1].default_value=.55
def area(name,at,to,sx,sy,power,color): l=bpy.data.lights.new(name,"AREA"); l.shape="RECTANGLE"; l.size=sx; l.size_y=sy; l.energy=power; l.color=color; q=bpy.data.objects.new(name,l); q.location=at; q.rotation_euler=(V(to)-V(at)).to_track_quat("-Z","Y").to_euler(); q.visible_camera=False; col.objects.link(q); return q
area("sky",(0,4.6,3.2),(0,.6,.8),4.2,2.6,150,(.34,.55,1))
m=bpy.data.lights.new("moon","SUN"); m.energy=1.5; m.color=(.55,.72,1); m.angle=rad(1.2); q=bpy.data.objects.new("moon",m); q.rotation_euler=V((-.42,-.80,-.42)).to_track_quat("-Z","Y").to_euler(); col.objects.link(q)
area("hearth",(-2.2,-1.4,1.5),(.3,1.4,.9),.9,.9,34,(1,.42,.14))
for x in(-2.085,2.085): lamp("sconce",(x,2.38,2.05),7)
area("right_hand",(1.75,.25,1.75),(1.02,1.02,.90),.35,.35,9,(1,.60,.30))    # the row of runes, the ring and the green seal
area("left_hand",(-.55,.10,1.7),(-.55,.95,.88),.35,.35,3.5,(1,.62,.34))   # the parchment and the red seal
def only(q,names):  # this light falls on these things and nothing else
    k=bpy.data.collections.new(q.name+"_on"); [k.objects.link(o) for o in sc.objects if any(o.name==n or (n.endswith("*") and o.name.startswith(n[:-1])) for n in names)]; q.light_linking.receiver_collection=k
def sun(name,way,power,color,names): l=bpy.data.lights.new(name,"SUN"); l.energy=power; l.color=color; l.angle=rad(3); q=bpy.data.objects.new(name,l); q.rotation_euler=V(way).to_track_quat("-Z","Y").to_euler(); col.objects.link(q); only(q,names)
sun("beast_back",(.62,-.10,-.78),4.2,(.52,.72,1),["beast*"]); sun("beast_side",(.85,.42,-.30),.9,(.50,.68,1),["beast*"])  # the moon finds its back, its brow and the near arm
for n,p in(("mana_large",.55),("mana_small",.35)):  # the elixir carries its own light, so that its level can be read
    o=sc.objects.get(n)
    if o: c=sum((o.matrix_world@V(b) for b in o.bound_box),V())/8; l=bpy.data.lights.new(n+"_glow","POINT"); l.energy=p; l.color=(.16,.52,1); l.shadow_soft_size=.02; q=bpy.data.objects.new(n+"_glow",l); q.location=c+V((0,.09,.02)); col.objects.link(q)
sc.render.engine="CYCLES"; y=sc.cycles; y.device="GPU"; y.use_denoising=True; y.denoiser="OPENIMAGEDENOISE"; y.max_bounces=6; y.sample_clamp_indirect=4; y.use_adaptive_sampling=True
P=bpy.context.preferences.addons["cycles"].preferences; P.compute_device_type="METAL"; P.get_devices(); [setattr(d,"use",d.type!="CPU") for d in P.devices]
sc.render.resolution_x,sc.render.resolution_y=1280,720; sc.view_settings.view_transform="AgX"; sc.view_settings.look="AgX - Medium High Contrast"; sc.view_settings.exposure=.6
