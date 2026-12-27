# Bakes moonlight, the monitor's standby glow and contact shadows for the desk.
# blender -b -P art/bake/bake.py -- <desk-geo file> <output folder>
import bpy, json, math, os, struct, sys
import numpy as np
from mathutils import Vector

src, out = sys.argv[sys.argv.index("--") + 1:][:2]
SIZE, SAMPLES = 2048, int(os.environ.get("SAMPLES", 1024))
MOON_FROM = Vector((-0.86, 0.44, -0.27)).normalized()   # game axes: x right, y up, z towards you
MOON_LANDS = Vector((-6, 0, 2.5))                        # the middle of the window's patch of light
LED = (9.7, 3.4, -8.85)                                   # the monitor's red standby light

raw = open(src, "rb").read()
n = struct.unpack("<I", raw[:4])[0]
parts = json.loads(raw[4:4 + n])
data = np.frombuffer(raw[4 + n:], "<f4").reshape(-1, 6)
Z = lambda a: np.stack([a[:, 0], -a[:, 2], a[:, 1]], 1)   # to Blender axes
zv = lambda v: Vector((v[0], -v[2], v[1]))

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "METAL"; prefs.get_devices()
for d in prefs.devices: d.use = True
sc.cycles.device = "GPU"
sc.cycles.samples = SAMPLES
sc.cycles.max_bounces = 6
sc.cycles.use_denoising = False
sc.cycles.sample_clamp_indirect = 4

def material(name, c, rough=0.8, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = 0 if metal else 0
    return m

def build(name, sel):
    """One mesh from many parts. Corners are welded so the unwrap sees whole surfaces; `where` remembers the original order."""
    verts, faces, norms, midx, where, mats, at, base = [], [], [], [], [], [], 0, 0
    for i, p in enumerate(parts):
        d = data[at:at + p["corners"]]; start = at; at += p["corners"]
        if not sel(p): continue
        pos, nor = Z(d[:, :3]), Z(d[:, 3:])
        _, first, inv = np.unique(np.round(pos, 4), axis=0, return_index=True, return_inverse=True)
        inv = inv.reshape(-1, 3)
        good = (inv[:, 0] != inv[:, 1]) & (inv[:, 1] != inv[:, 2]) & (inv[:, 0] != inv[:, 2])
        s = np.sort(inv, 1); _, keep = np.unique(s, axis=0, return_index=True)
        once = np.zeros(len(inv), bool); once[keep] = True; good &= once
        k = np.nonzero(good)[0]
        verts.append(pos[first]); faces.append(inv[k] + base); base += len(first)
        corner = (k[:, None] * 3 + np.arange(3)).reshape(-1)
        norms.append(nor[corner]); where.append(corner + start)
        midx.append(np.full(len(k), len(mats))); mats.append(material(f"m{i}", p["color"], p["rough"], p["metal"]))
    me = bpy.data.meshes.new(name)
    me.from_pydata(np.concatenate(verts).tolist(), [], np.concatenate(faces).tolist())
    for m in mats: me.materials.append(m)
    me.polygons.foreach_set("material_index", np.concatenate(midx).astype(np.int32))
    me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool))
    me.normals_split_custom_set(np.concatenate(norms).tolist())
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    return o, np.concatenate(where)

desk, where = build("desk", lambda p: not p["blocker"])
build("keys", lambda p: p["blocker"])
bpy.context.view_layer.objects.active = desk; desk.select_set(True)
desk.data.uv_layers.new(name="light")
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.002, area_weight=0.0, correct_aspect=False, scale_to_bounds=False)
bpy.ops.object.mode_set(mode="OBJECT")

# A sheet floating just above the desk. It records the light that things which move should receive.
bpy.ops.mesh.primitive_grid_add(size=1, x_subdivisions=1, y_subdivisions=1, location=(0, 0, 1.25))
air = bpy.context.object; air.scale = (48, 30, 1); bpy.ops.object.transform_apply(scale=True)
air.data.materials.append(material("air", (1, 1, 1)))
for a in ("visible_camera", "visible_diffuse", "visible_glossy", "visible_shadow", "visible_transmission"): setattr(air, a, False)

# Moon through a window: three rows of two panes
moon = bpy.data.lights.new("moon", "SUN"); moon.energy = 1; moon.color = (0.56, 0.74, 1.0); moon.angle = math.radians(1.4)
mo = bpy.data.objects.new("moon", moon); sc.collection.objects.link(mo)
aim = -zv(MOON_FROM); mo.rotation_euler = aim.to_track_quat("-Z", "Y").to_euler()
far = zv(MOON_LANDS) + zv(MOON_FROM) * 75
side = aim.cross(Vector((0, 0, 1))).normalized(); up = side.cross(aim).normalized()
W, H, BAR, COLS, ROWS, BIG = 10.5, 7.2, 1.1, 2, 3, 260
xs = sorted({-BIG, BIG, *[round((c - COLS / 2) * (W + BAR) + e, 4) for c in range(COLS) for e in (BAR / 2, BAR / 2 + W)]})
ys = sorted({-BIG, BIG, *[round((r - ROWS / 2) * (H + BAR) + e, 4) for r in range(ROWS) for e in (BAR / 2, BAR / 2 + H)]})
vs, fs = [], []
for i in range(len(xs) - 1):
    for j in range(len(ys) - 1):
        if i % 2 == 1 and j % 2 == 1: continue  # a pane
        b = len(vs)
        for x, y in ((xs[i], ys[j]), (xs[i + 1], ys[j]), (xs[i + 1], ys[j + 1]), (xs[i], ys[j + 1])): vs.append(far + side * x + up * y)
        fs.append((b, b + 1, b + 2, b + 3))
wm = bpy.data.meshes.new("wall"); wm.from_pydata(vs, [], fs); wall = bpy.data.objects.new("wall", wm); sc.collection.objects.link(wall)
wm.materials.append(material("black", (0, 0, 0)))
wall.visible_diffuse = wall.visible_glossy = False
world = bpy.data.worlds.new("w"); sc.world = world; world.use_nodes = True
sky = world.node_tree.nodes["Background"]; sky.inputs[0].default_value = (0.5, 0.68, 1, 1)
led = bpy.data.lights.new("led", "POINT"); led.color = (1, 0.09, 0.03); led.shadow_soft_size = 0.3
lo = bpy.data.objects.new("led", led); lo.location = zv(LED); sc.collection.objects.link(lo)

def bake(obj, w, h, kind="DIFFUSE", margin=6):
    img = bpy.data.images.new("b", w, h, float_buffer=True, is_data=True)
    for m in obj.data.materials:
        t = m.node_tree.nodes.get("target") or m.node_tree.nodes.new("ShaderNodeTexImage"); t.name = "target"; t.image = img
        m.node_tree.nodes.active = t
    bpy.ops.object.select_all(action="DESELECT"); obj.select_set(True); bpy.context.view_layer.objects.active = obj
    sc.render.bake.margin = margin
    if kind == "AO": bpy.ops.object.bake(type="AO")
    else: bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"})
    a = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(a); bpy.data.images.remove(img)
    return a.reshape(h, w, 4)[::-1, :, :3].copy()   # top row first, like a web image

def lights(m, s, l): moon.energy = m; sky.inputs[1].default_value = s; led.energy = l
os.makedirs(out, exist_ok=True)
res = {}
for obj, w, h, tag in ((desk, SIZE, SIZE, "desk"), (air, 384, 240, "air")):
    lights(1, 0, 0); res[tag + "_moon"] = bake(obj, w, h)
    lights(0, 0.05, 0); res[tag + "_sky"] = bake(obj, w, h)
    lights(0, 0, 60); res[tag + "_led"] = bake(obj, w, h)
world.light_settings.distance = 6
res["desk_ao"] = bake(desk, SIZE, SIZE, "AO")
np.savez(os.path.join(out, "bake.npz"), **{k: v.astype(np.float16) for k, v in res.items()})

uv = np.empty(len(desk.data.loops) * 2, np.float32); desk.data.uv_layers["light"].data.foreach_get("uv", uv); uv = uv.reshape(-1, 2)
still = [p["corners"] for p in parts if not p["blocker"]]
full = np.zeros((sum(still), 2), np.float32); full[where] = uv; full[:, 1] = 1 - full[:, 1]
(np.clip(full, 0, 1) * 65535 + 0.5).astype("<u2").tofile(os.path.join(out, "desk-uv.bin"))
json.dump({"corners": still}, open(os.path.join(out, "corners.json"), "w"))
print("BAKED", {k: (float(v.mean()), float(v.max())) for k, v in res.items()})
