# PROTOTYPE (issue #6). Imports the baked mugs into ue/MugTest, lights them and takes a screenshot.
# Run: UnrealEditor.exe ue/MugTest.uproject -ExecCmds="py <this file>"   (delete ue/Content first; -ExecutePythonScript quits before the screenshot)
import math, os, traceback
import unreal

HERE = os.path.dirname(os.path.abspath(__file__))
EXP = os.path.join(HERE, "out", "export")
SHOT = os.path.join(HERE, "out", "unreal.png").replace("\\", "/")
tools = unreal.AssetToolsHelpers.get_asset_tools()
mel = unreal.MaterialEditingLibrary
eal = unreal.EditorAssetLibrary


def log(*a): unreal.log("MUGTEST " + " ".join(str(x) for x in a))


def bring_in(path):
    t = unreal.AssetImportTask()
    t.filename, t.destination_path = path, "/Game/Mug"
    t.automated = t.save = t.replace_existing = True
    tools.import_asset_tasks([t])
    name = os.path.splitext(os.path.basename(path))[0]
    asset = unreal.load_asset(f"/Game/Mug/{name}")
    assert asset, "did not import " + path
    return asset


def material(name, textures):
    path = f"/Game/Mug/{name}"
    if eal.does_asset_exist(path): eal.delete_asset(path)
    m = tools.create_asset(name, "/Game/Mug", unreal.Material, unreal.MaterialFactoryNew())
    for i, (tex, prop, sampler, pin) in enumerate(textures):
        n = mel.create_material_expression(m, unreal.MaterialExpressionTextureSample, -420, i * 280)
        n.texture, n.sampler_type = tex, sampler
        assert mel.connect_material_property(n, pin, prop), f"{name}: could not connect {prop}"
    mel.recompile_material(m); eal.save_loaded_asset(m)
    return m


def flat(name, colour, rough):
    path = f"/Game/Mug/{name}"
    if eal.does_asset_exist(path): eal.delete_asset(path)
    m = tools.create_asset(name, "/Game/Mug", unreal.Material, unreal.MaterialFactoryNew())
    c = mel.create_material_expression(m, unreal.MaterialExpressionConstant3Vector, -400, 0)
    c.constant = unreal.LinearColor(*colour, 1)
    r = mel.create_material_expression(m, unreal.MaterialExpressionConstant, -400, 200); r.r = rough
    mel.connect_material_property(c, "", unreal.MaterialProperty.MP_BASE_COLOR)
    mel.connect_material_property(r, "", unreal.MaterialProperty.MP_ROUGHNESS)
    mel.recompile_material(m); eal.save_loaded_asset(m)
    return m


def import_all():
    meshes = []
    for name in ("MugClean", "MugWorn"):
        base = bring_in(os.path.join(EXP, f"T_{name}_BaseColor.png"))
        rough = bring_in(os.path.join(EXP, f"T_{name}_Roughness.png"))
        normal = bring_in(os.path.join(EXP, f"T_{name}_Normal.png"))
        rough.set_editor_property("srgb", False)
        rough.set_editor_property("compression_settings", unreal.TextureCompressionSettings.TC_MASKS)
        normal.set_editor_property("compression_settings", unreal.TextureCompressionSettings.TC_NORMALMAP)
        normal.set_editor_property("srgb", False)
        normal.set_editor_property("flip_green_channel", True)  # Blender bakes OpenGL normals, Unreal wants DirectX
        for t in (rough, normal): eal.save_loaded_asset(t)
        mat = material("M_" + name, (
            (base, unreal.MaterialProperty.MP_BASE_COLOR, unreal.MaterialSamplerType.SAMPLERTYPE_COLOR, "RGB"),
            (rough, unreal.MaterialProperty.MP_ROUGHNESS, unreal.MaterialSamplerType.SAMPLERTYPE_MASKS, "R"),
            (normal, unreal.MaterialProperty.MP_NORMAL, unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL, "RGB")))
        mesh = bring_in(os.path.join(EXP, f"SM_{name}.fbx"))
        mesh.set_material(0, mat); eal.save_loaded_asset(mesh)
        e = mesh.get_bounds().box_extent
        log(name, "size in cm", round(e.x * 2, 2), round(e.y * 2, 2), round(e.z * 2, 2))
        meshes.append(mesh)
    return meshes


def stage(meshes):
    level = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
    actors = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
    level.new_level("/Game/Mug/L_MugTest")

    def place(asset_or_class, loc, rot=unreal.Rotator()):
        if isinstance(asset_or_class, unreal.StaticMesh): return actors.spawn_actor_from_object(asset_or_class, unreal.Vector(*loc), rot)
        return actors.spawn_actor_from_class(asset_or_class, unreal.Vector(*loc), rot)

    floor = place(unreal.load_asset("/Engine/BasicShapes/Plane"), (0, 0, 0))
    floor.set_actor_scale3d(unreal.Vector(4, 4, 1))
    floor.static_mesh_component.set_material(0, flat("M_Desk", (0.035, 0.015, 0.007), 0.45))
    # Camera looks along +Y here (Blender's front is -Y, which arrives in Unreal as +Y), so the print faces -... see the screenshot
    for i, mesh in enumerate(meshes):
        x = (i - 0.5) * 30
        place(mesh, (x, 0, 0), unreal.Rotator(roll=0, pitch=0, yaw=9 * -1))
        lamp = place(unreal.PointLight, (x - 19, 16, 17))
        c = lamp.point_light_component
        c.set_mobility(unreal.ComponentMobility.MOVABLE)
        c.set_editor_property("intensity_units", unreal.LightUnits.CANDELAS)
        c.set_intensity(0.18)
        c.set_light_color(unreal.LinearColor(1.0, 0.45, 0.15, 1))
        c.set_attenuation_radius(200); c.set_editor_property("source_radius", 2.2)
    spill = place(unreal.PointLight, (26, 16, 17)).point_light_component  # the neighbour light the left mug gets for free
    spill.set_mobility(unreal.ComponentMobility.MOVABLE); spill.set_editor_property("intensity_units", unreal.LightUnits.CANDELAS)
    spill.set_intensity(0.08); spill.set_light_color(unreal.LinearColor(1.0, 0.45, 0.15, 1)); spill.set_attenuation_radius(200)
    e = math.radians(35)
    dist, target = 110, unreal.Vector(0, 0, 7.6)
    cam = place(unreal.CameraActor, (0, dist * math.cos(e), target.z + dist * math.sin(e)), unreal.Rotator(roll=0, pitch=-35, yaw=-90))
    cc = cam.camera_component
    cc.set_field_of_view(34)
    s = cc.get_editor_property("post_process_settings")
    for key, value in (("auto_exposure_method", unreal.AutoExposureMethod.AEM_MANUAL), ("auto_exposure_apply_physical_camera_exposure", False), ("auto_exposure_bias", 0.0)):
        s.set_editor_property("override_" + key, True); s.set_editor_property(key, value)
    cc.set_editor_property("post_process_settings", s)
    level.save_current_level()
    return cam


try:
    camera = stage(import_all())
    ticks, task = [0], [None]

    def tick(dt):
        ticks[0] += 1
        if ticks[0] == 600: task[0] = unreal.AutomationLibrary.take_high_res_screenshot(1600, 900, SHOT, camera=camera, delay=3.0)
        if ticks[0] > 900 and (os.path.exists(SHOT) or ticks[0] > 4000):
            log("screenshot exists", os.path.exists(SHOT))
            unreal.unregister_slate_post_tick_callback(handle)
            unreal.SystemLibrary.quit_editor()

    if os.path.exists(SHOT): os.remove(SHOT)
    handle = unreal.register_slate_post_tick_callback(tick)
except Exception:
    log("FAILED", traceback.format_exc())
    unreal.SystemLibrary.quit_editor()
