# The left tunnel by lantern light (shoot.py lantern=1): the way to another theme. The black card behind the arch goes, a vault of stone courses is there instead, and a small lamp hangs on its right wall. The back stays dark.
from kit import *
import land
from land import MASON,BLACK
def add():
    p,d=land.GATES[0]; F=frame(p,d); I=F.inverted(); R,zc=.70,.50; random.seed(4)
    bpy.context.view_layer.update()
    for o in list(col.objects):
        if o.name.startswith("portal.black") and (o.matrix_world.translation-p).length<.5: o.hide_render=True
    b=bmesh.new(); me=bpy.data.objects["land"].data; b.from_mesh(me); cut=[]
    for f in b.faces:
        q=I@f.calc_center_median()
        if -2.6<q.x<-.02 and abs(q.y)<R+.22 and .06<q.z<zc+R+.30: cut.append(f)
    bmesh.ops.delete(b,geom=cut,context="FACES"); b.to_mesh(me); b.free()
    M=Mass("vault",.008); L=.17
    for i in range(12):
        x=-.16-i*L; off=(i%2)*.5
        for j in range(16): a=math.pi*(j+.5)/16; M.box(MASON,(x+random.uniform(-.006,.006),math.cos(a)*(R+.07),zc+math.sin(a)*(R+.07)),(L-.012,.13,.132),Euler((a,0,0)))
        for k in(-1,1): [M.box(MASON,(x+off*L*.5,k*(R+.07+random.uniform(-.008,.008)),.03+r*.13),(L-.012,.13,.118)) for r in range(4)]
    M.box(BLACK,(-2.25,0,.6),(.02,2.4,2.0)); [M.box(BLACK,(-1.2,k*(R+.17),.6),(2.1,.02,1.6)) for k in(-1,1)]; M.box(BLACK,(-1.2,0,zc+R+.17),(2.1,1.9,.02)); M.done(F)
    y=-(R-.10); at_=(-.62,y,.78); W=Mass("lantern",.002); IR=paint("lanterniron","#2a2723",.5); W.cyl(IR,(at_[0],y-.06,.92),(at_[0],y+.01,.92),.010,8); W.cyl(IR,(at_[0],y,.84),(at_[0],y,.90),.030,12,.010); W.cyl(IR,(at_[0],y,.70),(at_[0],y,.72),.032,12); W.cyl(emit("flame","#ffb35a",9),(at_[0],y,.722),(at_[0],y,.84),.024,12); W.done(F)
    l=bpy.data.lights.new("lantern","POINT"); l.energy=26; l.color=lin("#ffb566"); l.shadow_soft_size=.035; o=bpy.data.objects.new("lanternlight",l); col.objects.link(o); o.location=F@V((at_[0]+.03,y+.07,.80))
