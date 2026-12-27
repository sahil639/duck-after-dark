# Pictures of the sculpt. Front, three-quarter, side and back, or its face for the monitor scare.
# blender -b -P look.py -- <sculpt.blend> <picture name> [face]
import bpy, sys, math
src, out = sys.argv[sys.argv.index("--") + 1:][:2]
bpy.ops.wm.open_mainfile(filepath=src); sc = bpy.context.scene
m = bpy.data.materials.new("look"); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]
for name, to in (("col", "Base Color"), ("glow", "Emission Color"), ("rm", "Roughness")): a = t.nodes.new("ShaderNodeVertexColor"); a.layer_name = name; t.links.new(a.outputs[0], b.inputs[to])
b.inputs["Emission Strength"].default_value = 1.1
for o in bpy.data.objects:
    if o.name.startswith("lo_"): o.hide_render = True
    elif o.type == "MESH": o.data.materials.clear(); o.data.materials.append(m)
for x, z, y, e, c in ((-9, 16, -14, 1400, (1, .8, .6)), (12, 10, -10, 500, (1, .3, .15)), (0, 16, 14, 900, (1, .6, .5))):
    l = bpy.data.lights.new("l", "AREA"); l.energy = e; l.size = 5; l.color = c; q = bpy.data.objects.new("l", l); q.location = (x, y, z); q.rotation_euler = (__import__("mathutils").Vector((0, 0, 7)) - q.location).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(q)
def bead(at, r, colour, light=0, rough=.2):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, radius=r, location=at); bpy.ops.object.shade_smooth(); g = bpy.data.materials.new("p"); g.use_nodes = True; q = g.node_tree.nodes["Principled BSDF"]
    q.inputs["Base Color"].default_value = q.inputs["Emission Color"].default_value = (*colour, 1); q.inputs["Emission Strength"].default_value = light; q.inputs["Roughness"].default_value = rough; bpy.context.object.data.materials.append(g)
if sc.get("burning"):  # stand-ins: the game makes the real eyeballs (src/monsters/eyes.js)
    for x, f, z, r in ((-2.85, 3.3, 9.85, 1.2), (2.72, 3.75, 9.8, 1.15)): bead((x, -f, z), r, (.62, .42, .38)); bead((x, -f - r * .5, z), r * .62, (.1, .13, .09)); bead((x, -f - r * .84, z), r * .32, (0, 0, 0))
else:
    for at, r in (((2.7, -3.3, 9.75), .24), ((-2.5, -2.2, 9.9), .22)): bead(at, r * .8, (1, .04, .01), 6)
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.004, .003, .004, 1)
sc.render.engine = "CYCLES"; pr = bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type = "METAL"; pr.get_devices()
for d in pr.devices: d.use = True
sc.cycles.device = "GPU"; sc.cycles.samples = 16; sc.cycles.use_denoising = True; sc.render.resolution_x = 720; sc.render.resolution_y = 624; sc.view_settings.view_transform = "Standard"
cam = bpy.data.cameras.new("c"); cam.lens = 70; k = bpy.data.objects.new("c", cam); sc.collection.objects.link(k); sc.camera = k
if sys.argv[-1] == "face":
    from mathutils import Vector
    sc.render.resolution_x, sc.render.resolution_y = 1024, 585; sc.cycles.samples = 48; cam.lens = 38
    k.location = (-0.9, -13.4, 8.2); k.rotation_euler = (Vector((-0.1, -3, 8.75)) - k.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = out + ".png"; bpy.ops.render.render(write_still=True); sys.exit()
for i, a in enumerate((0, 32, 90, 180)):
    a = math.radians(a); k.location = (math.sin(a) * -40, -math.cos(a) * 40, 9.5); k.rotation_euler = (__import__("mathutils").Vector((0, 0, 7)) - k.location).to_track_quat("-Z", "Y").to_euler(); sc.render.filepath = f"{out}-{i}.png"; bpy.ops.render.render(write_still=True)
