# Sculpts the soft things of level 2: head, skull, brain, heart, the duck in the jar and the gloves.
# /Applications/Blender.app/Contents/MacOS/Blender -b -P art/lab/specimens.py -- <work folder> 1 [names]
# Writes public/models/specimen-<name>.glb and a picture of all of them in the work folder.
# x = right as you look at its face, f = towards you, z = up. The colour is stored in the corners, so there are no pictures.
import sys, os, json, struct, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + "/../hatchling")
from sculpt import *
names = sys.argv[sys.argv.index("--") + 3:]
two = (-1, 1)
flip = lambda p: np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)  # both sides the same
def low(d, e, k=.1): return cut(d, e, k)

# ---------- a bare skull: art/lab/skull.py ----------
sys.path.insert(0, HERE); from skull import human, human_col
from pods import POD_ITEMS
from organs import head, head_col, brain, brain_col, heart, heart_col                    # head, brain, heart: art/lab/organs.py

# ---------- the duck in the jar (image 3) ----------
@spread
def duck(p):
    q = flip(p); d = join(egg(p, (0, -.05, 1.25), (1.0, 1.0, .98)), egg(p, (0, .12, 2.5), (.78, .76, .72)), .4); d = join(d, rod(p, (0, -.85, 1.2), (0, -1.35, 1.6), .32, .06), .25)
    d = join(d, chain(q, [(.85, .1, 1.7), (1.18, .15, 1.25), (1.25, .25, .8)], [.24, .3, .1], .12), .1)
    bill = join(egg(p, (0, .95, 2.4), (.36, .42, .1)), egg(p, (0, .85, 2.27), (.27, .32, .07)), .02); d = join(d, bill, .04)
    foot = join(rod(q, (.42, .15, .4), (.46, .3, .1), .12, .1), egg(q, (.5, .6, .02), (.34, .46, .08)), .08); d = join(d, foot, .05)
    seam = np.maximum(np.abs(p[..., 0] - .3 - .06 * np.sin(p[..., 2] * 5)) - .02, np.maximum(p[..., 2] - 1.75, .55 - p[..., 2])); d = d + .05 * sm(seam, .07, 0) * (p[..., 1] > 0)
    return d + fbm(p * 2.4, 90, 3) * .03 + np.abs(noise(p * 7, 91)) * .012
def duck_col(p, n):
    q = flip(p); g = fbm(p * 1.6, 95, 4); r = mix(C("#cfc79a"), C("#eee6bd"), sm(g, -.3, .3)[:, None]); r = mix(r, C("#8f9a62"), (sm(g, .12, .4) * .5)[:, None]); o = sm(egg(p, (0, .98, 2.34), (.42, .46, .2)), .06, -.02) + sm(p[:, 2], .3, .22) * sm(np.abs(q[:, 0] - .48), .5, .3) * (p[:, 1] > -.05); r = mix(r, mix(C("#b8560e"), C("#e08522"), sm(g, -.3, .3)[:, None]), np.clip(o, 0, 1)[:, None])
    e = np.sqrt((q[:, 0] - .36) ** 2 + (p[:, 2] - 2.72) ** 2); lid = sm(np.abs(e - .15), .035, .012) * (p[:, 2] < 2.72) * (p[:, 1] > .4); r = mix(r, C("#2a120c"), lid[:, None]); r = mix(r, C("#8a5a5a"), (sm(e, .24, .1) * .4 * (p[:, 1] > .4))[:, None])
    s = p[:, 0] - .3 - .06 * np.sin(p[:, 2] * 5); on = (p[:, 2] < 1.8) * (p[:, 2] > .5) * (p[:, 1] > 0); k = np.maximum(sm(np.abs(s), .035, .012), sm(np.abs((p[:, 2] * 5.2) % 1 - .5), .16, .07) * sm(np.abs(s), .19, .16)) * on; r = mix(r, C("#a05048"), (sm(np.abs(s), .3, .08) * .5 * on)[:, None]); return mix(r, C("#20100c"), k[:, None])

# ---------- nitrile gloves (image 5): empty ones, and the heap that hangs out of the box ----------
def wrinkle(p, s): return .05 * np.abs(noise(p * A(3.4, 1.7, 2) + s, 100 + s)) + .035 * np.abs(noise(p * A(1.6, 5.5, 2) + s, 101 + s))
def flat_glove(p, bend, s):
    w = p + np.stack([noise(p * .7 + s, 110), noise(p * .7 + s, 111) * .5, 0 * p[..., 0]], -1) * .12; w = w * A(1, 1, 2.1); up = .3
    d = egg(w, (0, -.35, up), (1.0, 1.15, .52)); d = join(d, rod(w, (0, -.9, up), (.08, -2.0, up), .68, .74), .4)
    for i, (x, a, l) in enumerate(((-.78, -.42, 1.2), (-.28, -.14, 1.6), (.25, .12, 1.65), (.76, .42, 1.35))):
        b = bend[i]; d = join(d, chain(w, [(x, .35, up), (x + a * .5, .55 + l * .5, up + .12 + b), (x + a + b * .5, .55 + l * (1 - b * .35), up)], [.27, .235, .17], .1), .07)
    d = join(d, chain(w, [(-.75, -.75, up), (-1.3, -.25, up + .1), (-1.42 + bend[4], .4, up)], [.33, .28, .21], .12), .2)
    d = np.maximum(d, -2.15 - w[..., 1] + noise(p * 2, 112 + s) * .1); hole = rod(w, (.02, -1.75, up), (.08, -2.6, up), .5, .62); d = np.maximum(d, -hole)   # open at the wrist
    ring = np.sqrt(np.maximum(np.abs(rod(w, (.02, -1.95, up), (.08, -2.3, up), .69, .72)) - .02, 0) ** 2 + (w[..., 1] + 2.08) ** 2) - .07; d = join(d, ring, .04)
    return np.maximum(d * .5 + wrinkle(p, s) * .7 - .02, .0 - p[..., 2])
def glove_paint(p, n, s, blood):
    g = fbm(p * 1.7 + s, 120, 4); f = np.abs(noise(p * A(3.4, 1.7, 2) + s, 100 + s)); r = mix(C("#6f9fc6"), C("#3f74a4"), sm(g, -.3, .35)[:, None]); r = mix(r, C("#24507a"), (sm(f, .1, .0) * .65)[:, None])
    k = noise(p * A(1.6, .8, 1) + s, 125) + fbm(p * 4, 126, 3) * .5 + blood; r = mix(r, C("#6a0503"), (sm(k, .28, .4) * .95)[:, None]); return mix(r, C("#3c0302"), (sm(k, .6, .8) * .8)[:, None])
@spread
def glove(p): return flat_glove(p, (.05, .35, .1, .0, .1), 0)
def glove_col(p, n): return glove_paint(p, n, 0, -.12 + sm(p[:, 1], 1.0, 2.0) * .35)
@spread
def glove2(p): return flat_glove(p, (.6, .1, .55, .7, .4), 5)
def glove2_col(p, n): return glove_paint(p, n, 5, .16 + sm(p[:, 1], -.8, -2.0) * .4)
HANG = [[(-1.0, .5, .5), (-1.15, 1.35, .75), (-1.2, 1.9, .2), (-1.25, 1.95, -.75)], [(-.55, .6, .6), (-.6, 1.45, .7), (-.62, 1.95, .05), (-.6, 1.98, -1.15)], [(0, .5, .6), (-.05, 1.4, .72), (-.02, 1.96, .1), (.05, 2.0, -1.0)], [(.55, .4, .5), (.5, 1.35, .62), (.55, 1.9, .05), (.62, 1.95, -.55)],
        [(1.1, .1, .4), (1.7, .5, .8), (2.15, .9, .5)], [(1.0, -.2, .5), (1.5, -.3, 1.25), (1.75, -.2, 1.75)], [(.6, -.3, .6), (.75, -.5, 1.5), (.6, -.6, 2.0)], [(.1, -.3, .6), (.05, -.5, 1.45), (-.25, -.55, 1.85)]]
@spread
def gloveheap(p):
    w = p + np.stack([noise(p * 1.1, 130), noise(p * 1.1, 131), noise(p * 1.1, 132)], -1) * .16; d = join(egg(w, (-.5, .2, .1), (1.25, .95, .72)), egg(w, (.7, -.15, .1), (1.05, .85, .85)), .2); d = join(d, egg(w, (-.55, 1.15, .52), (.95, .75, .22)), .25)
    for c in HANG: d = join(d, chain(w, c, [.27, .27, .24, .19][:len(c)], .12), .12)
    return np.maximum(d + .1 * np.abs(noise(w * 2.1, 133)) + .05 * np.abs(noise(w * A(4.5, 2, 4.5), 134)) - .05, -1.35 - p[..., 2])
def gloveheap_col(p, n): return glove_paint(p, n, 9, -.1 + sm(p[:, 2], .2, -1.0) * .45)

ITEMS = {"glove": (glove, glove_col, (-1.9, -2.5, -.05), (1.5, 2.4, 1.0), .03, 5000), "glove2": (glove2, glove2_col, (-1.9, -2.5, -.05), (1.7, 2.4, 1.2), .03, 5000), "gloveheap": (gloveheap, gloveheap_col, (-2, -1.6, -1.45), (2.7, 2.5, 2.4), .034, 9000), "head": (head, head_col, (-2.8, -2.8, .1), (2.8, 2.8, 6.2), .034, 34000), "skull": (human, human_col, (-1.9, -2.45, -2.45), (1.9, 2.8, 3.05), .026, 30000), "brain": (brain, brain_col, (-2.0, -2.35, -.2), (2.0, 2.4, 3.4), .027, 24000), "heart": (heart, heart_col, (-2.0, -1.5, -.3), (2.0, 1.5, 5.0), .026, 22000), "duck": (duck, duck_col, (-1.8, -1.7, -.5), (1.8, 1.7, 3.5), .03, 11000)}
ITEMS.update(POD_ITEMS)
def glb(path, v, n, c, t):  # to the game's axes: y up, face to +z
    P, N = np.stack([v[:, 0], v[:, 2], v[:, 1]], 1).astype("<f4"), np.stack([n[:, 0], n[:, 2], n[:, 1]], 1);
    N = np.concatenate([np.round(N * 127), np.zeros((len(N), 1))], 1).astype("<i1"); K = np.concatenate([np.round(np.clip(c, 0, 1) * 65535), np.full((len(c), 1), 65535)], 1).astype("<u2"); I = t.astype("<u2" if len(v) < 65535 else "<u4")
    parts, views, acc, at = [], [], [], 0
    for a, kind, comp, norm, tgt in ((P, "VEC3", 5126, False, 34962), (N[:, :4], "VEC3", 5120, True, 34962), (K, "VEC4", 5123, True, 34962), (I.reshape(-1, 1), "SCALAR", 5123 if I.dtype.itemsize == 2 else 5125, False, 34963)):
        b = a.tobytes(); b += b"\0" * (-len(b) % 4); view = {"buffer": 0, "byteOffset": at, "byteLength": len(b), "target": tgt}
        if tgt == 34962: view["byteStride"] = a.shape[1] * a.dtype.itemsize
        views.append(view); acc.append({"bufferView": len(views) - 1, "componentType": comp, "count": len(a), "type": kind, "normalized": norm}); parts.append(b); at += len(b)
    acc[0]["min"], acc[0]["max"] = P.min(0).tolist(), P.max(0).tolist()
    j = json.dumps({"asset": {"version": "2.0"}, "extensionsUsed": ["KHR_mesh_quantization"], "extensionsRequired": ["KHR_mesh_quantization"], "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0}], "meshes": [{"primitives": [{"attributes": {"POSITION": 0, "NORMAL": 1, "COLOR_0": 2}, "indices": 3}]}], "accessors": acc, "bufferViews": views, "buffers": [{"byteLength": at}]}).encode(); j += b" " * (-len(j) % 4)
    b = b"".join(parts); open(path, "wb").write(struct.pack("<4sII", b"glTF", 2, 28 + len(j) + len(b)) + struct.pack("<I4s", len(j), b"JSON") + j + struct.pack("<I4s", len(b), b"BIN\0") + b)

bpy.ops.wm.read_factory_settings(use_empty=True); shown = []
for name in names or ITEMS:
    fn, col, lo, hi, h, budget = ITEMS[name]; v, q = mesh(fn, lo, hi, h); o = obj(name, v, q); apply(o, "TRIANGULATE"); apply(o, "DECIMATE", ratio=min(1, budget / len(o.data.polygons)))
    p = co(o); e = .02; base = fn(p); n = np.stack([fn(p + e * np.eye(3, dtype=F)[i]) - base for i in range(3)], -1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9   # smooth normals straight from the shape
    hollow = np.clip(fn(p + n * .28) / .28, 0, 1); c = np.clip(col(p, n) * (.35 + .65 * hollow)[:, None], 0, 1)                                                          # corners are darker
    t = np.empty(len(o.data.polygons) * 3, np.int32); o.data.polygons.foreach_get("vertices", t); t = t.reshape(-1, 3)
    glb(f"{HERE}/../../public/models/specimen-{name}.glb", p, n, c, t); say(name, len(p), "corners", len(t), "triangles"); paint(o, "col", c); shown.append(o)
# a picture
m = bpy.data.materials.new("m"); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; a = m.node_tree.nodes.new("ShaderNodeVertexColor"); a.layer_name = "col"; m.node_tree.links.new(a.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .4
from mathutils import Vector
for i, o in enumerate(shown): o.location.x = (i - (len(shown) - 1) / 2) * 5; o.data.materials.append(m); o.rotation_euler.z = .35
sc = bpy.context.scene; W = 5 * len(shown)
for x, y, z, e in ((-6, -14, 14, 2600), (10, -10, 4, 700)): l = bpy.data.lights.new("l", "AREA"); l.energy = e; l.size = 3; k = bpy.data.objects.new("l", l); k.location = (x, y, z); k.rotation_euler = (Vector((0, 0, 2)) - k.location).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(k)
sc.world = bpy.data.worlds.new("w"); cam = bpy.data.cameras.new("c"); cam.type = "ORTHO"; cam.ortho_scale = W; k = bpy.data.objects.new("c", cam); k.location = (0, -30, 12); k.rotation_euler = (Vector((0, 0, 2.3)) - k.location).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(k); sc.camera = k
sc.render.engine = "CYCLES"; pr = bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type = "METAL"; pr.get_devices()
for d in pr.devices: d.use = True
sc.cycles.device = "GPU"; sc.cycles.samples = 24; sc.cycles.use_denoising = True; sc.render.resolution_x = 340 * len(shown); sc.render.resolution_y = 400; sc.view_settings.view_transform = "Standard"; sc.render.filepath = out + "/specimens.png"; bpy.ops.render.render(write_still=True); say("picture")
