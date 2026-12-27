# Unwraps the game model, bakes the sculpt onto it, gives it bones and four animations, and saves the GLB.
# blender -b -P bake.py -- <work folder> <picture size> [maps|rig]   (maps = only pictures, rig = only bones and GLB; run "uv" first)
import bpy, sys, math, os
import numpy as np
from mathutils import Vector, Euler
out, SIZE, WHAT = (sys.argv[sys.argv.index("--") + 1:] + ["uv"])[:3]; SIZE = int(SIZE)
bpy.ops.wm.open_mainfile(filepath=out + ("/sculpt.blend" if WHAT == "uv" else "/lo.blend")); sc = bpy.context.scene

def only(*objs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[-1]

def seams(ob):
    # Cuts the skin into big patches that each face roughly one way, so they flatten cleanly
    import bmesh
    b = bmesh.new(); b.from_mesh(ob.data); b.faces.ensure_lookup_table(); n = len(b.faces)
    pairs = np.array([[f.index for f in e.link_faces] for e in b.edges if len(e.link_faces) == 2]); near = [[] for _ in range(n)]
    for x, y in pairs: near[x].append(y); near[y].append(x)
    real = np.array([f.normal[:] for f in b.faces]); size = np.array([f.calc_area() for f in b.faces])[:, None]; v = real * size
    for _ in range(10): w = v.copy(); np.add.at(w, pairs[:, 0], v[pairs[:, 1]]); np.add.at(w, pairs[:, 1], v[pairs[:, 0]]); v = w / 4
    dirs = np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], float); lab = np.argmax(v @ dirs.T, 1)
    for least in (6, 14, 24): # little scraps join the patch they touch most
        seen = np.full(n, -1); k = 0
        for f0 in range(n):
            if seen[f0] >= 0: continue
            isle, todo = [], [f0]; seen[f0] = k
            while todo:
                f = todo.pop(); isle.append(f)
                for g in near[f]:
                    if seen[g] < 0 and lab[g] == lab[f0]: seen[g] = k; todo.append(g)
            k += 1
            if len(isle) < least:
                rim = [lab[g] for f in isle for g in near[f] if lab[g] != lab[f0]]
                if rim: lab[isle] = np.bincount(rim).argmax()
    print("## patches", k)
    for e in b.edges: e.seam = len(e.link_faces) != 2 or lab[e.link_faces[0].index] != lab[e.link_faces[1].index]
    b.to_mesh(ob.data); b.free()

if WHAT == "uv":
    los = [o for o in bpy.data.objects if o.name.startswith("lo_")]; only(*los); bpy.ops.object.join(); lo = bpy.context.object; lo.name = "Hatchling"
    pupils = []
    for at, r in () if sc.get("burning") else (((2.68, -3.35, 9.75), 0.21), ((-2.45, -2.3, 9.9), 0.19)):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=r, location=at); e = bpy.context.object; w = e.data.attributes.new("part", "INT", "POINT"); w.data.foreach_set("value", np.full(len(e.data.vertices), 10, np.int32)); pupils.append(e)
    flesh, bone, eyes = (bpy.data.materials.new(n) for n in ("flesh", "bone", "eyes"))
    for e in pupils: e.data.materials.append(eyes)
    part = np.empty(len(lo.data.vertices), np.int32); lo.data.attributes["part"].data.foreach_get("value", part)
    lo.data.materials.clear(); lo.data.materials.append(flesh); lo.data.materials.append(bone)
    names = list(sc["parts"]); bony = {names.index(n) for n in ("skull", "jaw", "jawbits")}
    first = np.array([p.vertices[0] for p in lo.data.polygons]); lo.data.polygons.foreach_set("material_index", np.isin(part[first], list(bony)).astype(np.int32))
    only(lo); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode="OBJECT")
    seams(lo); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.unwrap(method="ANGLE_BASED", margin=0.001)
    bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=0.0012, rotate=True, scale=True, shape_method="CONCAVE"); bpy.ops.object.mode_set(mode="OBJECT")
    q = np.empty(len(lo.data.loops) * 2, np.float32); lo.data.uv_layers[0].data.foreach_get("uv", q); q = q.reshape(-1, 3, 2); e1, e2 = q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]
    area = (e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]) / 2; used = np.abs(area).sum(); print("## picture used", round(float(used), 2), "turned over", int((area < 0).sum()), "outside", float(q.min()), float(q.max()))
    if used < 0.4: print("## Error: the unwrap wastes most of the picture"); sys.exit(1)
    for e in pupils: l = e.data.uv_layers[0]; l.name = lo.data.uv_layers[0].name; l.data.foreach_set("uv", np.full(len(e.data.loops) * 2, 0.0002, np.float32)) # plain colour, so they must not paint over the skin
    if pupils: only(*pupils, lo); bpy.ops.object.join()
    lo = bpy.data.objects["Hatchling"]; lo.name = "Hatchling"; lo.data.polygons.foreach_set("use_smooth", np.ones(len(lo.data.polygons), bool))
    uv = np.empty(len(lo.data.loops) * 2, np.float32); lo.data.uv_layers[0].data.foreach_get("uv", uv); print("## triangles", len(lo.data.polygons), "points", len(lo.data.vertices))
    bpy.ops.wm.save_as_mainfile(filepath=out + "/lo.blend")

if WHAT == "maps":
    sc.render.engine = "CYCLES"; pr = bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type = "METAL"; pr.get_devices()
    for d in pr.devices: d.use = True
    sc.cycles.device = "GPU"; lo = bpy.data.objects["Hatchling"]; his = [o for o in bpy.data.objects if o.type == "MESH" and o is not lo]
    m = bpy.data.materials.new("hi"); m.use_nodes = True; t = m.node_tree; att = t.nodes.new("ShaderNodeVertexColor"); em = t.nodes.new("ShaderNodeEmission"); end = t.nodes["Material Output"]; b = t.nodes["Principled BSDF"]
    for o in his: o.data.materials.clear(); o.data.materials.append(m)
    only(*his); bpy.ops.object.join(); his = [bpy.context.object]
    img = {}
    for name in ("col", "glow", "rm", "ao", "normal"):
        i = bpy.data.images.new(name, SIZE, SIZE, float_buffer=name != "normal"); i.colorspace_settings.name = "Non-Color"; img[name] = i
    for s in lo.material_slots:
        s.material.use_nodes = True; n = s.material.node_tree.nodes.new("ShaderNodeTexImage"); n.name = "bake"
    only(*his, lo); bk = dict(use_selected_to_active=True, cage_extrusion=0.16, max_ray_distance=0.45, margin=max(4, SIZE // 256), use_clear=True)
    for name in ("col", "glow", "rm", "ao", "normal"):
        for s in lo.material_slots: s.material.node_tree.nodes["bake"].image = img[name]; s.material.node_tree.nodes.active = s.material.node_tree.nodes["bake"]
        if name in ("ao", "normal"): t.links.new(b.outputs[0], end.inputs[0]); sc.cycles.samples = 48 if name == "ao" else 4; bpy.ops.object.bake(type=name.upper(), **bk)
        else: att.layer_name = name; t.links.new(att.outputs[0], em.inputs[0]); t.links.new(em.outputs[0], end.inputs[0]); sc.cycles.samples = 4; bpy.ops.object.bake(type="EMIT", **bk)
        print("## baked", name, flush=True)
    get = lambda n: np.array(img[n].pixels[:], np.float32).reshape(SIZE, SIZE, 4)[::-1, :, :3]
    srgb = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - 0.055)
    ao = get("ao"); rough = get("rm")[..., :1]
    sets = {"color": srgb(np.clip(get("col"), 0, 1)), "glow": srgb(np.clip(get("glow") , 0, 1)), "orm": np.concatenate([ao[..., :1], rough, rough * 0], -1), "normal": get("normal")}
    full = float((sets["color"].max(-1) > 0.02).mean()); print("## painted", round(full, 2))
    if full < 0.5: print("## Error: most of the picture is empty"); sys.exit(1)
    for k, v in sets.items(): (np.clip(v, 0, 1) * 255 + 0.5).astype(np.uint8).tofile(f"{out}/{k}-{SIZE}.rgb")

if WHAT == "rig":
    lo = bpy.data.objects["Hatchling"]
    for o in [o for o in bpy.data.objects if o is not lo]: bpy.data.objects.remove(o)
    V = lambda x, f, z: Vector((x, -f, z))
    BONES = {"root": (None, V(0, 0, 0), V(0, 0, 2)), "body": ("root", V(0, 0, 2), V(0, 0, 6)), "head": ("body", V(0, -0.8, 7), V(0, -0.8, 12)), "jaw": ("head", V(0, 1.2, 7.9), V(0, 7, 6.3)), "tail": ("body", V(0, -5.4, 5), V(0, -8.2, 6))}
    for s, n in ((1, "L"), (-1, "R")):
        BONES["arm" + n] = ("body", V(s * 4.9, 0.2, 8.4), V(s * 7.4, 0.7, 9)); BONES["hand" + n] = ("arm" + n, V(s * 7.4, 0.7, 9), V(s * 9, 1, 8.6)); BONES["foot" + n] = ("root", V(s * 4.3, 5.2, 1.2), V(s * 5, 7.2, 1.3))
    ad = bpy.data.armatures.new("rig"); arm = bpy.data.objects.new("rig", ad); sc.collection.objects.link(arm); only(arm); bpy.ops.object.mode_set(mode="EDIT")
    for n, (up, a, b) in BONES.items(): e = ad.edit_bones.new(n); e.head, e.tail = a, b; e.roll = 0; e.parent = ad.edit_bones[up] if up else None
    bpy.ops.object.mode_set(mode="OBJECT")
    p = np.empty(len(lo.data.vertices) * 3, np.float32); lo.data.vertices.foreach_get("co", p); p = p.reshape(-1, 3); x, f, z = p[:, 0], -p[:, 1], p[:, 2]
    part = np.empty(len(p), np.int32); lo.data.attributes["part"].data.foreach_get("value", part); names = list(sc["parts"]); is_ = lambda *n: np.isin(part, [names.index(k) for k in n])
    sm = lambda v, a, b: (lambda k: k * k * (3 - 2 * k))(np.clip((v - a) / (b - a), 0, 1)); W = {n: np.zeros(len(p)) for n in BONES}
    soft = is_("flesh", "skin")
    up = sm(z, 5.2, 8.2); side = sm(np.abs(x), 5.0, 6.6) * sm(z, 7.0, 7.9); tail = sm(-f, 5.6, 7.2) * sm(z, 3.5, 4.3); chin = sm(f, 3.2, 5.2) * sm(z, 4.6, 5.6) * sm(z, 7.6, 6.6)  # the skin under the jaw goes with it
    low = sm(z, 0.6, 2.4)
    W["head"] = np.where(soft, up * (1 - side) * (1 - chin * 0.7), 0); W["jaw"] = np.where(soft, chin * 0.7 * (1 - side), 0); W["tail"] = np.where(soft, tail * (1 - up), 0)
    for s, n in ((1, "L"), (-1, "R")): W["arm" + n] = np.where(soft & (x * s > 0), side, 0)
    W["body"] = np.where(soft, np.clip(1 - sum(W[k] for k in W), 0, 1), 0); W["root"] = W["body"] * (1 - low); W["body"] = W["body"] * low
    W["head"][is_("skull", "eyes")] = 1; W["jaw"][is_("jaw", "jawbits")] = 1
    for n in "LR":
        h = is_("hand" + n); k = sm(np.abs(x), 6.9, 7.7); W["hand" + n][h] = k[h]; W["arm" + n][h] = 1 - k[h]; W["foot" + n][is_("foot" + n)] = 1
    for n, w in W.items():
        g = lo.vertex_groups.new(name=n)
        for lv in np.unique(np.round(w[w > 0.01], 2)): g.add(np.nonzero(np.abs(w - lv) < 0.005)[0].tolist(), float(lv), "REPLACE")
    lo.parent = arm; lo.modifiers.new("rig", "ARMATURE").object = arm; lo.data.attributes.remove(lo.data.attributes["part"])

    for b in arm.pose.bones: b.rotation_mode = "XYZ"
    rest = {n: arm.data.bones[n].matrix_local.to_3x3() for n in BONES}; sc.render.fps = 30
    def key(at, bone, turn=(0, 0, 0), move=(0, 0, 0), size=(1, 1, 1)):
        """turn: degrees around the world's own axes: (nod forward, lean to its left, look to its left)."""
        b = arm.pose.bones[bone]; m = rest[bone]; r = Euler([math.radians(v) for v in turn], "XYZ").to_matrix()
        b.rotation_euler = (m.inverted() @ r @ m).to_euler("XYZ"); b.location = m.inverted() @ Vector(move); b.scale = size
        for c in ("rotation_euler", "location", "scale"): b.keyframe_insert(c, frame=at * 30)
    arm.animation_data_create()
    def clip(name, keys, end):
        a = bpy.data.actions.new(name); a.use_fake_user = True; arm.animation_data.action = a
        for b in arm.pose.bones: b.rotation_euler = (0, 0, 0); b.location = (0, 0, 0); b.scale = (1, 1, 1)
        for bone in BONES:
            if bone not in keys: key(0, bone); key(end, bone)
        for bone, ks in keys.items():
            for k in ks: key(k[0], bone, *k[1:])
        for t in arm.animation_data.nla_tracks: t.mute = True
    o = (0, 0, 0); N = lambda *a: a
    clip("idle", {  # breathes slowly, then a joint jumps as if something pulled a string
        "body": [N(0, o, o, (1, 1, 1)), N(1.6, (-1, 0, 0), o, (1.022, 1.0, 1.03)), N(3.2, o, o, (1, 1, 1)), N(4.8, (-1, 0, 0), o, (1.022, 1.0, 1.03)), N(6.4, o, o, (1, 1, 1))],
        "head": [N(0), N(1.9, (1, 0, 2)), N(1.98, (-3, 7, 9)), N(2.1, (0, 5, 7)), N(3.4, (1, 5, 6)), N(3.46, (4, -4, -6)), N(3.52, (1, 6, 3)), N(3.6, (0, -2, -5)), N(5.4, (1, -1, -4)), N(5.47, (-2, 3, 2)), N(6.4)],
        "jaw": [N(0), N(1.95, (3, 0, 0)), N(2.05, (11, 0, 0)), N(2.14, (2, 0, 0)), N(2.22, (8, 0, 0)), N(2.4, (2, 0, 0)), N(4.2, (5, 0, 0)), N(6.4)],
        "armL": [N(0), N(2.6, (0, -3, 0)), N(2.67, (0, 9, 5)), N(2.8, (0, -2, 0)), N(6.4)], "handL": [N(0), N(2.6), N(2.68, (24, 0, 0)), N(2.76, (-8, 0, 0)), N(2.9, (10, 0, 0)), N(6.4)],
        "armR": [N(0), N(4.4, (0, 3, 0)), N(4.46, (0, -10, -4)), N(4.52, (0, 4, 0)), N(4.58, (0, -7, 0)), N(4.8), N(6.4)], "handR": [N(0), N(4.4, (8, 0, 0)), N(4.5, (-16, 0, 0)), N(4.62, (20, 0, 0)), N(5, (4, 0, 0)), N(6.4)],
        "tail": [N(0), N(3.0, (0, 0, 4)), N(3.05, (0, 0, -14)), N(3.12, (0, 0, 10)), N(3.3), N(6.4)], "footL": [N(0), N(5.7), N(5.76, (0, 6, 0)), N(5.84, (0, -4, 0)), N(5.95), N(6.4)]}, 6.4)
    clip("tilt", {  # slowly puts its head on one side, further than a neck should go
        "head": [N(0), N(1.2, (0, 9, 2)), N(1.26, (2, 12, 3)), N(2.6, (3, 21, 6)), N(2.66, (3, 27, 7)), N(4, (4, 29, 8))], "body": [N(0), N(4, (3, 5, 0))], "jaw": [N(0), N(2.6, (4, 0, 0)), N(4, (14, 0, 0))], "handL": [N(0), N(4, (14, 0, 0))], "handR": [N(0), N(4, (14, 0, 0))]}, 4)
    clip("lunge", {  # pulls back, then the whole mouth comes at you
        "root": [N(0), N(0.3, (-7, 0, 0), (0, 0.9, 0)), N(0.52, (13, 0, 0), (0, -2.6, 0.2)), N(0.7, (11, 0, 0), (0, -2.3, 0)), N(1.6, (11, 0, 0), (0, -2.3, 0))], "head": [N(0), N(0.3, (-10, 0, 0)), N(0.5, (-9, 0, 0)), N(1.6, (-12, 0, 0))],
        "jaw": [N(0), N(0.28, (4, 0, 0)), N(0.5, (41, 0, 0)), N(0.62, (37, 0, 0)), N(0.72, (41, 0, 0)), N(1.6, (40, 0, 0))], "armL": [N(0), N(0.3, (0, -22, -14)), N(0.55, (0, 6, 30)), N(1.6, (0, 4, 28))], "armR": [N(0), N(0.3, (0, 22, 14)), N(0.55, (0, -6, -30)), N(1.6, (0, -4, -28))], "handL": [N(0), N(0.5, (-30, 0, 0)), N(1.6, (-24, 0, 0))], "handR": [N(0), N(0.5, (-30, 0, 0)), N(1.6, (-24, 0, 0))]}, 1.6)
    clip("step", {  # rolls its weight from one side to the other. A foot lands at 0.9 and at 2.1
        "root": [N(0), N(0.45, (2, 9, 5), (0.5, 0, 0.5)), N(0.9, (-2, -3, 7), (-0.1, 0, 0)), N(1.2, o, o), N(1.65, (2, -9, -5), (-0.5, 0, 0.5)), N(2.1, (-2, 3, -7), (0.1, 0, 0)), N(2.4)],
        "body": [N(0), N(0.9, o, o, (1, 1, 1)), N(0.98, (2, 0, 0), o, (1.035, 0.95, 1.035)), N(1.25), N(2.1), N(2.18, (2, 0, 0), o, (1.035, 0.95, 1.035)), N(2.4)], "head": [N(0), N(0.45, (0, -7, -4)), N(0.95, (6, 3, -3)), N(1.2), N(1.65, (0, 7, 4)), N(2.15, (6, -3, 3)), N(2.4)],
        "jaw": [N(0), N(0.9, (2, 0, 0)), N(1.0, (13, 0, 0)), N(1.2, (3, 0, 0)), N(2.1, (2, 0, 0)), N(2.2, (13, 0, 0)), N(2.4)], "footR": [N(0), N(0.5, (-24, 0, 0), (0, -0.6, 1.3)), N(0.9), N(2.4)], "footL": [N(0), N(1.2), N(1.7, (-24, 0, 0), (0, -0.6, 1.3)), N(2.1), N(2.4)],
        "armL": [N(0), N(0.5, (0, -12, 0)), N(1.0, (0, 9, 0)), N(1.7, (0, 5, 0)), N(2.4)], "armR": [N(0), N(0.5, (0, -5, 0)), N(1.7, (0, 12, 0)), N(2.2, (0, -9, 0)), N(2.4)]}, 2.4)
    only(lo, arm); GLB = "/hatchling-burning.glb" if sc.get("burning") else "/hatchling.glb"  # phase 2 borrows the animations
    bpy.ops.export_scene.gltf(filepath=out + GLB, export_animations=not sc.get("burning"), use_selection=True, export_animation_mode="ACTIONS", export_tangents=True, export_materials="EXPORT", export_image_format="NONE", export_force_sampling=True, export_frame_step=2, export_optimize_animation_size=True, export_vertex_color="NONE")
    arm.animation_data.action = bpy.data.actions["idle"]; bpy.ops.wm.save_as_mainfile(filepath=out + "/rig.blend"); print("## saved", os.path.getsize(out + GLB))
