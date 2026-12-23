# A clear morning for the table (day=old leaves the light of room.py as it was). The sun gets whiter, so that greens differ and roofs are not orange; a cool sky fills the shadows; near things keep a soft dark foot.
# The board and its frame are not touched: they stand outside this sun and this sky ("nosun" in room.py), and keep the window light of their own.
from kit import *
def light(day="morning"):
    if day!="morning": return
    s=bpy.data.lights["sun"]; s.color=lin("#ffe3bd"); s.energy=8.2; s.angle=rad(1.1)
    skip=bpy.data.collections["nosun"]
    k=bpy.data.lights.new("sky","AREA"); k.shape="RECTANGLE"; k.size=34; k.size_y=14; k.energy=800; k.color=lin("#cfe2ff"); o=bpy.data.objects.new("sky",k); col.objects.link(o); o.location=(3,-4,17); o.rotation_euler=(V((0,-1.5,0))-o.location).to_track_quat("-Z","Y").to_euler(); o.light_linking.receiver_collection=skip; [setattr(q.light_linking,"link_state","EXCLUDE") for q in skip.collection_objects]
