# PROTOTYPE (issue #6). Bakes the clean and worn mugs to textures and exports FBX for Unreal.
# Run: blender -b -P art/prototypes/mug/bake_mugs.py   (after mug_look.py has made out/label.png)
import bpy, bmesh, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
import mug_look as m

EXP = os.path.join(HERE, "out", "export"); os.makedirs(EXP, exist_ok=True)
for name, make, wobble in (("MugClean", m.mat_clean, 0), ("MugWorn", m.mat_worn, .0004)):
    sc = m.reset(); sc.render.engine = "CYCLES"; sc.cycles.samples = 16
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"; prefs.get_devices()
    for d in prefs.devices: d.use = d.type == "OPTIX"
    sc.cycles.device = "GPU"
    mt = make()
    body = m.cup(mt, wobble); grip = m.handle(mt, .0085, 1.35); drink = m.coffee()
    bpy.ops.object.select_all(action="DESELECT")
    grip.select_set(True); bpy.context.view_layer.objects.active = grip
    bpy.ops.object.convert(target="MESH")
    grip = bpy.context.object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    while grip.data.uv_layers: grip.data.uv_layers.remove(grip.data.uv_layers[0])
    for o in (body, grip, drink): o.select_set(True)
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    mug = bpy.context.object; mug.name = "SM_" + name

    uv = mug.data.uv_layers.new(name="bake"); mug.data.uv_layers.active = uv
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.004)
    bpy.ops.object.mode_set(mode="OBJECT")

    for suffix, kind, data in (("BaseColor", "DIFFUSE", False), ("Roughness", "ROUGHNESS", True), ("Normal", "NORMAL", True)):
        img = bpy.data.images.new(f"T_{name}_{suffix}", 2048, 2048, alpha=False)
        if data: img.colorspace_settings.name = "Non-Color"
        for slot in mug.data.materials:
            nodes = slot.node_tree.nodes
            n = nodes.new("ShaderNodeTexImage"); n.image = img; nodes.active = n
        kw = {"pass_filter": {"COLOR"}} if kind == "DIFFUSE" else {}
        bpy.ops.object.bake(type=kind, margin=8, **kw)
        img.filepath_raw = os.path.join(EXP, img.name + ".png"); img.file_format = "PNG"; img.save()

    mug.data.uv_layers.remove(mug.data.uv_layers["print"])
    mug.data.materials.clear(); mug.data.materials.append(bpy.data.materials.new("M_" + name))
    for p in mug.data.polygons: p.material_index = 0
    bpy.ops.export_scene.fbx(filepath=os.path.join(EXP, f"SM_{name}.fbx"), use_selection=True, mesh_smooth_type="FACE", use_tspace=True, add_leaf_bones=False, object_types={"MESH"})
    print("BAKED", name, [round(v, 4) for v in mug.dimensions], len(mug.data.polygons), "faces")
