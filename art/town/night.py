# The table before the sun is up: every light of the room is turned down to a blue remainder, and the lamps of the town are on (loading scene, shoot.py day=night).
from kit import *
def light(e=1.0):
    def glow(name,c,k,part=1.0):
        for m in bpy.data.materials:
            if m.name.split(".")[0]==name and m.use_nodes:
                b=m.node_tree.nodes.get("Principled BSDF")
                if b:
                    for l in list(b.inputs["Emission Color"].links)+list(b.inputs["Emission Strength"].links): m.node_tree.links.remove(l)
                    b.inputs["Emission Color"].default_value=(*lin(c),1); b.inputs["Emission Strength"].default_value=k
    for o in list(col.objects)+[o for o in bpy.data.objects if o.type=="LIGHT"]:
        if o.type!="LIGHT": continue
        l=o.data; day=l.energy
        l.energy=day*(.42 if l.type=="SUN" else .62); l.color=lin("#86a4e6")
        if o.name.startswith("boardfill"): l.energy=day*.50; l.color=lin("#ffc27e"); continue   # one lamp stays on over the slate, so that the words can be read
        if l.use_nodes:
            for n in l.node_tree.nodes:
                if n.type=="EMISSION": n.inputs["Color"].default_value=(*lin("#86a4e6"),1)
    b=sc.world.node_tree.nodes["Background"]; b.inputs[0].default_value=(*lin("#5f7fc0"),1); b.inputs[1].default_value=.30
    glow("pane","#ffb457",7*e); glow("lit","#ffb457",8*e); glow("curtain","#ffc27a",.9*e); glow("lampwhite","#ffcf8e",170*e)
    for m in bpy.data.materials:   # the room behind: its own light goes as well
        if m.name.split(".")[0] in("wall","outside") and m.use_nodes:
            q=m.node_tree.nodes.get("Principled BSDF"); s=q.inputs["Emission Strength"]
            for l in list(s.links): m.node_tree.links.remove(l)
            s.default_value=.0 if m.name.startswith("wall") else .20
            if m.name.startswith("outside"):   # the garden in the blue hour: the same trees
                e=q.inputs["Emission Color"]; src=e.links[0].from_socket; v=m.node_tree.nodes.new("ShaderNodeVectorMath"); v.operation="MULTIPLY"; v.inputs[1].default_value=(.16,.30,.95); m.node_tree.links.new(src,v.inputs[0]); m.node_tree.links.new(v.outputs[0],e)
