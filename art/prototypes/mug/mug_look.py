# PROTOTYPE (look test, issue #5). Throwaway: answers "what should the miniature look be?"
# Run: blender -b -P art/prototypes/mug/mug_look.py
import bpy, bmesh, math, os, random
from mathutils import Vector, noise

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
os.makedirs(OUT, exist_ok=True)
R, H = 0.068, 0.152  # metres: the game mug is 3.4 x 3.8 units, 1 unit = 4 cm


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    return bpy.context.scene


def lin(hexs):
    c = [int(hexs[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1]


# ---------- the print: public/textures/mug.png, aged like art.mugBand()/worn() in the web game ----------
def make_label():
    import numpy as np
    reset()
    src = bpy.data.images.load(os.path.join(OUT, "..", "..", "..", "..", "public", "textures", "mug.png"))
    sw, sh = src.size
    px = np.empty(sw * sh * 4, np.float32); src.pixels.foreach_get(px); px = px.reshape(sh, sw, 4)[::-1]
    W, Hh = 2048, 683                      # the band, 3:1 like the original 1536x512
    ph = 560; pw = int(ph * .85 * sw / sh)  # stretched a little around the mug
    pic = px[np.arange(ph) * sh // ph][:, np.arange(pw) * sw // pw, :3]
    grey = pic @ np.array([.2126, .7152, .0722], np.float32)
    pic = grey[..., None] + (pic - grey[..., None]) * .6  # saturate(.6)

    rng = random.Random(11); n = 640
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32); keep = np.ones((n, n), np.float32)
    def rub(x, y, size, k): keep[:] *= 1 - k * np.clip(1 - np.hypot(xx - x, yy - y) / size, 0, 1)
    for i in range(90):
        t, d, side = rng.random() * n, rng.random() * 26, i % 4
        rub(t if side < 2 else d if side == 2 else n - d, d if side == 0 else n - d if side == 1 else t, 30 + rng.random() * 55, .75)
    for i in range(26): rub(rng.random() * n, rng.random() * n, 25 + rng.random() * 80, .12 + rng.random() * .3)
    rub(n * .2, n * .95, 260, .8)  # one corner is almost gone
    for i in range(70):  # fine scratches
        x, y, a, l = rng.random() * n, rng.random() * n, -.5 + rng.random() * .7, 10 + rng.random() * 80
        k, wid = .2 + rng.random() * .5, .6 + rng.random() * 1.8
        for s_ in np.linspace(0, l, int(l * 2)):
            cx, cy = int(x + math.cos(a) * s_), int(y + math.sin(a) * s_)
            if 0 <= cx < n - 2 and 0 <= cy < n - 2:
                m = max(1, round(wid)); keep[cy:cy + m, cx:cx + m] = np.minimum(keep[cy:cy + m, cx:cx + m], 1 - k)
    alpha = keep[np.arange(ph) * n // ph][:, np.arange(pw) * n // pw] * .85  # a touch stronger than the web game, to survive 3D light

    out = np.zeros((Hh, W, 4), np.float32)
    for cx in (W // 4, W * 3 // 4):
        x0, y0 = cx - pw // 2, (Hh - ph) // 2
        out[y0:y0 + ph, x0:x0 + pw, :3] = pic; out[y0:y0 + ph, x0:x0 + pw, 3] = alpha
    img = bpy.data.images.new("label", W, Hh, alpha=True)
    img.pixels.foreach_set(out[::-1].ravel()); img.filepath_raw = os.path.join(OUT, "label.png"); img.file_format = "PNG"; img.save()


# ---------- geometry ----------
PROFILE = [(0, .004), (.050, .004), (.054, 0), (.062, .001), (.066, .004), (R, .012), (R, H - .006), (R - .002, H - .0015),
           (R - .0045, H), (R - .007, H - .0015), (R - .009, H - .006), (R - .009, .016), (R - .016, .012), (0, .012)]
SEG = 160


def obj(name, bm, mat):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.materials.append(mat)
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    return o


def lumpy(v, amount):
    if not amount: return v
    n = noise.noise(v * 38) * amount + noise.noise(v * 110) * amount * .3
    d = Vector((v.x, v.y, 0))
    return v + (d.normalized() if d.length > 1e-5 else Vector((0, 0, 1))) * n


def cup(mat, wobble=0.0):
    pts = []
    for (r0, z0), (r1, z1) in zip(PROFILE, PROFILE[1:]):  # subdivide so chips and lumps have vertices
        n = max(1, int(math.hypot(r1 - r0, z1 - z0) / .0025))
        pts += [(r0 + (r1 - r0) * i / n, z0 + (z1 - z0) * i / n) for i in range(n)]
    pts.append(PROFILE[-1])
    bm = bmesh.new(); uv = bm.loops.layers.uv.new("print")
    rings = [[bm.verts.new(lumpy(Vector((r * math.cos(a), r * math.sin(a), z)), wobble)) for a in
              (math.tau * i / SEG for i in range(SEG))] for r, z in pts]
    outer_top = max(i for i, (r, z) in enumerate(pts) if r > R - .0021 and z > H - .007)
    for j in range(len(rings) - 1):
        for i in range(SEG):
            k = (i + 1) % SEG
            f = bm.faces.new((rings[j][i], rings[j][k], rings[j + 1][k], rings[j + 1][i]))
            for loop, (col, row) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                # u = 0.25 faces the camera (-Y), so the handle sits at +X. v covers the printed band only
                u = col / SEG + .5 - (1 if i / SEG >= .5 else 0)  # whole face shifts, so no seam smear
                z = pts[row][1]
                loop[uv].uv = (u, (z - .017) / .122 if j < outer_top else -1)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj("cup", bm, mat)


def handle(mat, thick, flat, wobble=0.0):
    cu = bpy.data.curves.new("h", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = thick; cu.bevel_resolution = 8; cu.resolution_u = 32
    sp = cu.splines.new("BEZIER")
    pts = [(R - .004, H * .80), (R + .030, H * .78), (R + .043, H * .52), (R + .026, H * .25), (R - .004, H * .22)]
    sp.bezier_points.add(len(pts) - 1)
    for p, (x, z) in zip(sp.bezier_points, pts):
        p.co = (x, 0, z); p.handle_left_type = p.handle_right_type = "AUTO"
        if wobble: p.co.z += random.uniform(-wobble, wobble) * 2
    o = bpy.data.objects.new("handle", cu); bpy.context.scene.collection.objects.link(o)
    o.scale.y = flat; o.data.materials.append(mat)
    return o


def coffee(wobble=0.0):
    m = mat("coffee", "1a0b04", .06)
    bm = bmesh.new()
    vs = [bm.verts.new((math.cos(a) * (R - .0085), math.sin(a) * (R - .0085), H - .028)) for a in (math.tau * i / SEG for i in range(SEG))]
    bm.faces.new(vs)
    return obj("coffee", bm, m)


# ---------- materials ----------
def mat(name, col, rough):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = lin(col); b.inputs["Roughness"].default_value = rough
    return m


class Graph:
    def __init__(self, m):
        self.t = m.node_tree; self.b = self.t.nodes["Principled BSDF"]
        self.pos = self.node("ShaderNodeTexCoord").outputs["Object"]

    def node(self, kind, **props):
        n = self.t.nodes.new(kind)
        for k, v in props.items(): setattr(n, k, v)
        return n

    def link(self, a, b): self.t.links.new(a, b)

    def noise(self, scale, detail=6, rough=.6, stretch=None):
        n = self.node("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = detail; n.inputs["Roughness"].default_value = rough
        src = self.pos
        if stretch:
            mp = self.node("ShaderNodeMapping"); mp.inputs["Scale"].default_value = stretch
            self.link(self.pos, mp.inputs["Vector"]); src = mp.outputs["Vector"]
        self.link(src, n.inputs["Vector"])
        return n.outputs["Fac"]

    def ramp(self, src, lo, hi, a=0.0, b=1.0):
        n = self.node("ShaderNodeMapRange", clamp=True)
        for i, v in ((1, lo), (2, hi), (3, a), (4, b)): n.inputs[i].default_value = v
        self.link(src, n.inputs[0])
        return n.outputs[0]

    def mix(self, fac, a, b):
        n = self.node("ShaderNodeMix", data_type="RGBA")
        for idx, v in ((0, fac), (6, a), (7, b)):
            if isinstance(v, bpy.types.NodeSocket): self.link(v, n.inputs[idx])
            else: n.inputs[idx].default_value = v
        return n.outputs[2]

    def math(self, op, a, b):
        n = self.node("ShaderNodeMath", operation=op)
        for i, v in enumerate((a, b)):
            if isinstance(v, bpy.types.NodeSocket): self.link(v, n.inputs[i])
            else: n.inputs[i].default_value = v
        return n.outputs[0]

    def bump(self, height, strength, dist, normal=None):
        n = self.node("ShaderNodeBump"); n.inputs["Strength"].default_value = strength; n.inputs["Distance"].default_value = dist
        self.link(height, n.inputs["Height"])
        if normal: self.link(normal, n.inputs["Normal"])
        return n.outputs["Normal"]

    def label(self, base, ink=1.0, fade=None):
        t = self.node("ShaderNodeTexImage", extension="CLIP")
        t.image = bpy.data.images.load(os.path.join(OUT, "label.png"), check_existing=True)
        uv = self.node("ShaderNodeUVMap", uv_map="print"); self.link(uv.outputs["UV"], t.inputs["Vector"])
        a = self.math("MULTIPLY", t.outputs["Alpha"], ink)
        if fade: a = self.math("MULTIPLY", a, fade)
        inked = self.node("ShaderNodeMix", data_type="RGBA", blend_type="MULTIPLY")  # like ink on the glaze
        inked.inputs[0].default_value = 1.0
        if isinstance(base, bpy.types.NodeSocket): self.link(base, inked.inputs[6])
        else: inked.inputs[6].default_value = base
        self.link(t.outputs["Color"], inked.inputs[7])
        return self.mix(a, base, inked.outputs[2])


def mat_clean():  # A: new glazed stoneware
    m = mat("clean", "e6ddc9", .16); g = Graph(m)
    col = g.mix(g.ramp(g.noise(700, 2), .66, .72), lin("e6ddc9"), lin("8d7a62"))  # iron speckles
    g.link(g.label(col), g.b.inputs["Base Color"])
    prints = g.ramp(g.noise(55, 5), .55, .72, .13, .32)  # faint finger smears
    g.link(prints, g.b.inputs["Roughness"])
    g.link(g.bump(g.noise(45, 2), .12, .002), g.b.inputs["Normal"])
    g.b.inputs["Coat Weight"].default_value = .5; g.b.inputs["Coat Roughness"].default_value = .05
    return m


def mat_worn():  # B: a mug nobody has washed in months
    m = mat("worn", "cfc3a6", .2); g = Graph(m)
    stain = g.ramp(g.noise(28, 8, .68), .5, .74, 0, .8)
    col = g.mix(stain, lin("cfc3a6"), lin("8a6a42"))
    drips = g.math("MULTIPLY", g.ramp(g.noise(1, 5, .6, (95, 95, 7)), .56, .64), g.ramp(g.noise(9, 3), .4, .6))
    col = g.mix(drips, col, lin("3b1e0a"))
    col = g.label(col, 1.0, g.ramp(g.noise(160, 6, .7), .34, .52, .3, 1))  # print rubbed away in patches
    vor = g.node("ShaderNodeTexVoronoi", feature="DISTANCE_TO_EDGE"); vor.inputs["Scale"].default_value = 90; g.link(g.pos, vor.inputs["Vector"])
    craze = g.ramp(vor.outputs["Distance"], .0, .035, 1, 0)
    col = g.mix(g.math("MULTIPLY", craze, g.ramp(g.noise(20, 4), .48, .68, 0, .55)), col, lin("4a3620"))
    sep = g.node("ShaderNodeSeparateXYZ"); g.link(g.pos, sep.inputs[0])
    edge = g.math("ADD", g.ramp(sep.outputs["Z"], H - .012, H, 0, .17), g.ramp(sep.outputs["Z"], .016, 0, 0, .14))
    chip = g.ramp(g.math("ADD", g.noise(75, 7, .65), edge), .70, .715)  # down to the raw clay at rim and foot
    col = g.mix(chip, col, lin("6d4a33"))
    g.link(col, g.b.inputs["Base Color"])
    rough = g.ramp(g.noise(40, 6), .42, .66, .12, .55)
    g.link(g.math("ADD", rough, g.math("MULTIPLY", chip, .6)), g.b.inputs["Roughness"])
    n = g.bump(g.math("MULTIPLY", chip, -1.0), 1.0, .0016)
    g.link(g.bump(g.math("MULTIPLY", craze, -1.0), .25, .0004, n), g.b.inputs["Normal"])
    return m


def mat_clay():  # C: hand-made miniature, brush paint over clay
    m = mat("clay", "d8c9a8", .72); g = Graph(m)
    brush = g.noise(1, 7, .65, (38, 38, 210))
    col = g.mix(g.ramp(brush, .38, .64), lin("c7b48e"), lin("e8dcc0"))
    col = g.mix(g.ramp(g.noise(17, 4), .56, .7), col, lin("b9714c"))  # clay showing through
    g.link(g.label(col, 1.0, g.ramp(brush, .3, .5, .7, 1)), g.b.inputs["Base Color"])
    n = g.bump(brush, .5, .0022)
    g.link(g.bump(g.noise(120, 5), .35, .0018, n), g.b.inputs["Normal"])
    return m


def mat_desk():
    m = mat("desk", "3a2416", .45); g = Graph(m)
    grain = g.noise(1, 8, .65, (3, 60, 3))
    g.link(g.mix(g.ramp(grain, .35, .65), lin("1d1009"), lin("4d301c")), g.b.inputs["Base Color"])
    g.link(g.ramp(g.noise(14, 6), .35, .65, .3, .6), g.b.inputs["Roughness"])
    g.link(g.bump(grain, .3, .002), g.b.inputs["Normal"])
    return m


# ---------- scene ----------
def build():
    sc = reset(); random.seed(3)
    sc.render.engine = "CYCLES"; sc.cycles.samples = 160; sc.cycles.use_denoising = True
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"; prefs.get_devices()
    for d in prefs.devices: d.use = d.type == "OPTIX"
    sc.cycles.device = "GPU"
    sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"
    sc.world = bpy.data.worlds.new("w"); sc.world.use_nodes = True
    bg = sc.world.node_tree.nodes["Background"]; bg.inputs["Color"].default_value = lin("1a2430"); bg.inputs["Strength"].default_value = .25

    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=2)
    obj("desk", bm, mat_desk())

    for i, (m, wobble, thick, flat) in enumerate(((mat_clean(), 0, .0085, 1.35), (mat_worn(), .0004, .0085, 1.35), (mat_clay(), .0032, .0115, 1.15))):
        parts = [cup(m, wobble), handle(m, thick, flat, .003 if wobble > .002 else 0), coffee()]
        root = bpy.data.objects.new(f"mug{i}", None); sc.collection.objects.link(root)
        for p in parts: p.parent = root
        root.location.x = (i - 1) * .30; root.rotation_euler.z = math.radians(9)
        # the duck's light: low, warm, to one side
        lamp = bpy.data.lights.new(f"duck{i}", "POINT"); lamp.color = lin("ffb26b")[:3]; lamp.energy = 1.1; lamp.shadow_soft_size = .022
        lo = bpy.data.objects.new(f"duck{i}", lamp); sc.collection.objects.link(lo); lo.location = (root.location.x - .19, -.16, .17)
    spill = bpy.data.objects.new("spill", lamp); sc.collection.objects.link(spill); spill.location = (.41, -.16, .17)  # so the right mug gets the same neighbour light as the others
    moon = bpy.data.lights.new("moon", "SUN"); moon.color = lin("8fb4c8")[:3]; moon.energy = .22; moon.angle = .1
    mo = bpy.data.objects.new("moon", moon); sc.collection.objects.link(mo); mo.rotation_euler = (math.radians(-55), math.radians(35), 0)
    return sc


def shoot(sc, name, elevation, distance, lens, res):
    cam = bpy.data.cameras.new(name); cam.lens = lens
    co = bpy.data.objects.new(name, cam); sc.collection.objects.link(co)
    target = Vector((0, 0, H * .5))
    e = math.radians(elevation)
    co.location = target + Vector((0, -math.cos(e), math.sin(e))) * distance
    co.rotation_euler = (target - co.location).to_track_quat("-Z", "Y").to_euler()
    cam.dof.use_dof = True; cam.dof.focus_distance = distance - R; cam.dof.aperture_fstop = 2.8
    sc.camera = co; sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.filepath = os.path.join(OUT, name + ".png")
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    make_label()
    scene = build()
    shoot(scene, "closeup", 17, 1.75, 70, (2100, 900))
    shoot(scene, "game_view", 43, 2.6, 75, (1600, 900))  # the game looks down at 43 degrees
    print("LOOK TEST DONE")
