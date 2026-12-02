"""
update_pixy_mouth_video.py — Blender 5.2+
─────────────────────────────────────────────────────────────────────
Rebuilds Pixy's mouth meshes (Pixy_Lips, Pixy_MouthCavity, Pixy_Tongue,
Pixy_Teeth) from pixy-studio.with-hands.backup.glb so our sculpted 4-digit
hands, Pixy_Body, Pixy_Rig, and all shape keys remain intact while matching
the wider Pixar D-smile and pearly upper-teeth gleam of the reference video.
"""

import bpy
import bmesh
import math
from mathutils import Euler, Vector

SRC_GLB = r"C:/Users/USHARANI/.gemini/antigravity/brain/30ef8ce6-84a9-4192-98d9-e5d1cd64d8fa/scratch/pixy-studio.with-hands.backup.glb"
GLB_PATH = r"c:\Users\USHARANI\Downloads\pixenox-main\public\models\pixy-studio.glb"
VERIFY_PNG = r"C:/Users/USHARANI/.gemini/antigravity/brain/30ef8ce6-84a9-4192-98d9-e5d1cd64d8fa/scratch/pixy_video_face_verify.png"

MOUTH_CENTER_Z = 0.0875

SHAPE_SPECS = {
    "Basis": dict(
        rx=0.0245, rz_top=0.0004, rz_bot=0.0004, curve=0.0045, skew=0.0,
        lip_r=0.0015, open_amt=0.0, teeth_amt=0.0, y_offset=0.0,
    ),
    "mouth_smile": dict(
        rx=0.0265, rz_top=0.0005, rz_bot=0.0005, curve=0.0062, skew=0.0,
        lip_r=0.0015, open_amt=0.0, teeth_amt=0.0, y_offset=0.0,
    ),
    "smile_corners": dict(
        rx=0.0285, rz_top=0.0006, rz_bot=0.0006, curve=0.0072, skew=0.0,
        lip_r=0.0015, open_amt=0.0, teeth_amt=0.0, y_offset=0.0,
    ),
    "mouth_welcome": dict(
        rx=0.0275, rz_top=0.0006, rz_bot=0.0018, curve=0.0072, skew=0.0,
        lip_r=0.0015, open_amt=0.22, teeth_amt=0.35, y_offset=0.0,
    ),
    "mouth_joy_grin": dict(
        rx=0.0310, rz_top=0.0010, rz_bot=0.0096, curve=0.0078, skew=0.0,
        lip_r=0.0016, open_amt=0.92, teeth_amt=0.95, y_offset=0.0,
    ),
    "mouth_hurray": dict(
        rx=0.0330, rz_top=0.0014, rz_bot=0.0112, curve=0.0085, skew=0.0,
        lip_r=0.0016, open_amt=1.0, teeth_amt=1.0, y_offset=0.0,
    ),
    "smirk_corner_R": dict(
        rx=0.0245, rz_top=0.0004, rz_bot=0.0004, curve=0.0032, skew=-0.0068,
        lip_r=0.0015, open_amt=0.0, teeth_amt=0.0, y_offset=0.0,
    ),
    "smirk_corner_L": dict(
        rx=0.0245, rz_top=0.0004, rz_bot=0.0004, curve=0.0032, skew=0.0068,
        lip_r=0.0015, open_amt=0.0, teeth_amt=0.0, y_offset=0.0,
    ),
    "mouth_flirty_R": dict(
        rx=0.0260, rz_top=0.0005, rz_bot=0.0005, curve=0.0040, skew=-0.0082,
        lip_r=0.0015, open_amt=0.0, teeth_amt=0.0, y_offset=0.0,
    ),
    "mouth_flirty_L": dict(
        rx=0.0260, rz_top=0.0005, rz_bot=0.0005, curve=0.0040, skew=0.0082,
        lip_r=0.0015, open_amt=0.0, teeth_amt=0.0, y_offset=0.0,
    ),
    "mouth_curious_ooh": dict(
        rx=0.0180, rz_top=0.0048, rz_bot=0.0062, curve=0.0015, skew=0.0,
        lip_r=0.0015, open_amt=0.55, teeth_amt=0.22, y_offset=-0.0004,
    ),
    "mouth_worried_oops": dict(
        rx=0.0220, rz_top=0.0018, rz_bot=0.0024, curve=-0.0050, skew=0.0,
        lip_r=0.0015, open_amt=0.32, teeth_amt=0.0, y_offset=0.0,
    ),
    "viseme_aa": dict(
        rx=0.0270, rz_top=0.0018, rz_bot=0.0102, curve=0.0048, skew=0.0,
        lip_r=0.0016, open_amt=1.0, teeth_amt=0.90, y_offset=-0.0004,
    ),
    "viseme_oh": dict(
        rx=0.0155, rz_top=0.0080, rz_bot=0.0095, curve=0.0010, skew=0.0,
        lip_r=0.0016, open_amt=0.88, teeth_amt=0.40, y_offset=-0.0006,
    ),
    "viseme_ee": dict(
        rx=0.0310, rz_top=0.0012, rz_bot=0.0060, curve=0.0068, skew=0.0,
        lip_r=0.0015, open_amt=0.80, teeth_amt=0.88, y_offset=0.0,
    ),
    "viseme_mbp": dict(
        rx=0.0255, rz_top=0.0003, rz_bot=0.0003, curve=0.0032, skew=0.0,
        lip_r=0.0014, open_amt=0.0, teeth_amt=0.0, y_offset=0.0005,
    ),
    "viseme_fv": dict(
        rx=0.0265, rz_top=0.0012, rz_bot=0.0032, curve=0.0045, skew=0.0,
        lip_r=0.0015, open_amt=0.42, teeth_amt=0.82, y_offset=0.0002,
    ),
    "viseme_th_l": dict(
        rx=0.0255, rz_top=0.0018, rz_bot=0.0066, curve=0.0048, skew=0.0,
        lip_r=0.0015, open_amt=0.72, teeth_amt=0.82, y_offset=0.0,
    ),
}


def sample_body_y(body_obj, x, z):
    """Raycast front face of Pixy_Body cleanly, with smooth pocket fallback."""
    hit, loc, _, _ = body_obj.ray_cast((x, -1.0, z), (0.0, 1.0, 0.0))
    if hit:
        return loc.y
    return -0.172 - 10.0 * (x * x) - 8.0 * ((z - MOUTH_CENTER_Z) ** 2)


def smooth_body_y(body_obj, x, z):
    """5-tap smoothed surface depth so wider smile curves hug the face seamlessly."""
    eps = 0.0025
    ys = [
        sample_body_y(body_obj, x, z),
        sample_body_y(body_obj, x - eps, z),
        sample_body_y(body_obj, x + eps, z),
        sample_body_y(body_obj, x, z - eps),
        sample_body_y(body_obj, x, z + eps),
    ]
    raw = sample_body_y(body_obj, x, z)
    avg = sum(ys) / len(ys)
    return min(raw, avg)


def mouth_centerline_point(body_obj, theta, spec):
    c = math.cos(theta)
    s = math.sin(theta)
    rx = spec["rx"]
    rz = spec["rz_top"] if s >= 0.0 else spec["rz_bot"]

    is_round = rx < 0.022
    px = math.copysign(abs(c) ** (0.95 if is_round else 0.85), c) * rx
    pz_base = math.copysign(abs(s) ** (0.95 if is_round else 1.05), s) * rz

    nx = px / max(rx, 1e-4)
    bend = spec["curve"] * (nx * nx - 0.35)
    sk = spec["skew"]
    if sk < 0.0:
        t_side = max(0.0, -nx)
        asym = (-sk) * (t_side * t_side)
    elif sk > 0.0:
        t_side = max(0.0, nx)
        asym = sk * (t_side * t_side)
    else:
        asym = 0.0

    pz = MOUTH_CENTER_Z + pz_base + bend + asym

    surf_y = smooth_body_y(body_obj, px, pz)
    corner_tuck = 0.0006 * (nx * nx)
    py = surf_y - 0.0020 + corner_tuck + spec["y_offset"]

    dt = 0.02
    c2 = math.cos(theta + dt)
    s2 = math.sin(theta + dt)
    rz2 = spec["rz_top"] if s2 >= 0.0 else spec["rz_bot"]
    px2 = math.copysign(abs(c2) ** (0.95 if is_round else 0.85), c2) * rx
    pz2_base = math.copysign(abs(s2) ** (0.95 if is_round else 1.05), s2) * rz2
    nx2 = px2 / max(rx, 1e-4)
    if sk < 0.0:
        t_side2 = max(0.0, -nx2)
        asym2 = (-sk) * (t_side2 * t_side2)
    elif sk > 0.0:
        t_side2 = max(0.0, nx2)
        asym2 = sk * (t_side2 * t_side2)
    else:
        asym2 = 0.0
    pz2 = MOUTH_CENTER_Z + pz2_base + spec["curve"] * (nx2 * nx2 - 0.35) + asym2

    tx = px2 - px
    tz = pz2 - pz
    tlen = math.hypot(tx, tz) or 1.0
    ox = tz / tlen
    oz = -tx / tlen
    return Vector((px, py, pz)), Vector((ox, 0.0, oz))


def build_lips_positions(body_obj, spec, n_u=64, n_v=16):
    pts = []
    r_base = spec["lip_r"]
    for iu in range(n_u):
        theta = (2.0 * math.pi * iu) / n_u
        center, out_xz = mouth_centerline_point(body_obj, theta, spec)
        corner_factor = 1.0 - 0.28 * (abs(math.cos(theta)) ** 3)
        r = r_base * corner_factor
        for iv in range(n_v):
            phi = (2.0 * math.pi * iv) / n_v
            rad_off = math.cos(phi) * r
            depth_off = math.sin(phi) * r * 0.62
            v = center + out_xz * rad_off + Vector((0.0, depth_off, 0.0))
            pts.append(v)
    return pts


def build_cavity_positions(body_obj, spec, n_u=48, n_rings=3):
    pts = []
    open_amt = spec["open_amt"]
    scale = 0.08 + 0.92 * open_amt
    center_y = smooth_body_y(body_obj, 0.0, MOUTH_CENTER_Z) - 0.0005 + spec["y_offset"]
    if open_amt < 0.05:
        center_y += 0.0042
    pts.append(Vector((0.0, center_y, MOUTH_CENTER_Z)))

    for ir in range(1, n_rings + 1):
        frac = (ir / n_rings) * scale
        for iu in range(n_u):
            theta = (2.0 * math.pi * iu) / n_u
            p, _ = mouth_centerline_point(body_obj, theta, spec)
            cx = p.x * frac * 0.98
            cz = MOUTH_CENTER_Z + (p.z - MOUTH_CENTER_Z) * frac * 0.96
            cy = p.y + 0.0008 + (0.0032 if open_amt < 0.05 else 0.0006 * (1.0 - frac))
            pts.append(Vector((cx, cy, cz)))
    return pts


def build_tongue_positions(body_obj, spec, n_u=24, n_rings=2):
    pts = []
    open_amt = spec["open_amt"]
    is_tight_o = spec["rx"] < 0.022
    vis = 0.0 if is_tight_o else open_amt
    rx = max(0.0002, spec["rx"] * 0.48 * vis)
    rz = max(0.0002, spec["rz_bot"] * 0.48 * vis)
    cz_center = MOUTH_CENTER_Z - spec["rz_bot"] * 0.30 * vis + spec["curve"] * 0.10
    base_y = smooth_body_y(body_obj, 0.0, cz_center) - 0.0004 + spec["y_offset"]
    if vis < 0.15:
        base_y += 0.0052

    pts.append(Vector((0.0, base_y - 0.0001 * vis, cz_center)))
    for ir in range(1, n_rings + 1):
        frac = ir / n_rings
        for iu in range(n_u):
            theta = (2.0 * math.pi * iu) / n_u
            px = math.cos(theta) * rx * frac
            pz = cz_center + math.sin(theta) * rz * frac
            py = base_y + 0.0006 * frac
            pts.append(Vector((px, py, pz)))
    return pts


def build_teeth_positions(body_obj, spec, n_x=12, n_z=4):
    """Pearly-white curved upper-teeth crescent inside open D-smiles; micro-tucked when closed."""
    pts = []
    ta = spec["teeth_amt"]
    is_closed = ta < 0.08
    if is_closed:
        surf_c = smooth_body_y(body_obj, 0.0, MOUTH_CENTER_Z)
        for iz in range(n_z):
            vz = iz / max(1, n_z - 1)
            for ix in range(n_x):
                ux = (ix / max(1, n_x - 1)) * 2.0 - 1.0
                pts.append(Vector((ux * 0.0002, surf_c + 0.0004, MOUTH_CENTER_Z - vz * 0.0002)))
        return pts

    rx = max(0.0005, spec["rx"] * 0.56 * ta)
    rz = min(0.0030 * ta, max(0.0010, (spec["rz_top"] + spec["rz_bot"]) * 0.30))

    for iz in range(n_z):
        vz = iz / max(1, n_z - 1)
        for ix in range(n_x):
            ux = (ix / max(1, n_x - 1)) * 2.0 - 1.0
            px = ux * rx
            nx_lip = px / max(spec["rx"], 1e-4)
            bend_top = spec["curve"] * (nx_lip * nx_lip - 0.35)
            z_top_lip = MOUTH_CENTER_Z + spec["rz_top"] * 0.72 + bend_top
            taper = max(0.12, 1.0 - 0.85 * (ux * ux))
            pz = z_top_lip - vz * rz * taper
            surf_y = smooth_body_y(body_obj, px, pz)
            py = surf_y - 0.0012 + spec["y_offset"]
            pts.append(Vector((px, py, pz)))
    return pts


def replace_mesh_with_shape_keys(obj, body_obj, mesh_builder, topo_builder):
    if obj.data.shape_keys:
        obj.shape_key_clear()

    bm = topo_builder(body_obj)
    bm.to_mesh(obj.data)
    bm.free()

    for p in obj.data.polygons:
        p.use_smooth = True

    head_vg = obj.vertex_groups.get("Head") or obj.vertex_groups.new(name="Head")
    all_idx = list(range(len(obj.data.vertices)))
    for vg in obj.vertex_groups:
        vg.remove(all_idx)
    head_vg.add(all_idx, 1.0, 'REPLACE')

    basis_kb = obj.shape_key_add(name="Basis", from_mix=False)
    basis_pts = mesh_builder(body_obj, SHAPE_SPECS["Basis"])
    for i, co in enumerate(basis_pts):
        basis_kb.data[i].co = co

    for key_name, spec in SHAPE_SPECS.items():
        if key_name == "Basis":
            continue
        kb = obj.shape_key_add(name=key_name, from_mix=False)
        kb.value = 0.0
        pts = mesh_builder(body_obj, spec)
        for i, co in enumerate(pts):
            kb.data[i].co = co

    obj.data.update()


def topo_lips(body_obj, n_u=64, n_v=16):
    bm = bmesh.new()
    pts = build_lips_positions(body_obj, SHAPE_SPECS["Basis"], n_u, n_v)
    verts = [bm.verts.new(p) for p in pts]
    for iu in range(n_u):
        iu_next = (iu + 1) % n_u
        for iv in range(n_v):
            iv_next = (iv + 1) % n_v
            v00 = verts[iu * n_v + iv]
            v10 = verts[iu_next * n_v + iv]
            v11 = verts[iu_next * n_v + iv_next]
            v01 = verts[iu * n_v + iv_next]
            bm.faces.new((v00, v10, v11, v01))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def topo_fan(pts_func, n_u, n_rings):
    def _builder(body_obj):
        bm = bmesh.new()
        pts = pts_func(body_obj, SHAPE_SPECS["Basis"], n_u, n_rings)
        verts = [bm.verts.new(p) for p in pts]
        center = verts[0]
        for iu in range(n_u):
            iu_next = (iu + 1) % n_u
            bm.faces.new((center, verts[1 + iu], verts[1 + iu_next]))
        for ir in range(1, n_rings):
            off0 = 1 + (ir - 1) * n_u
            off1 = 1 + ir * n_u
            for iu in range(n_u):
                iu_next = (iu + 1) % n_u
                bm.faces.new((
                    verts[off0 + iu],
                    verts[off1 + iu],
                    verts[off1 + iu_next],
                    verts[off0 + iu_next],
                ))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        return bm
    return _builder


def topo_teeth(body_obj, n_x=12, n_z=4):
    bm = bmesh.new()
    pts = build_teeth_positions(body_obj, SHAPE_SPECS["Basis"], n_x, n_z)
    verts = [bm.verts.new(p) for p in pts]
    for iz in range(n_z - 1):
        for ix in range(n_x - 1):
            v00 = verts[iz * n_x + ix]
            v10 = verts[iz * n_x + (ix + 1)]
            v11 = verts[(iz + 1) * n_x + (ix + 1)]
            v01 = verts[(iz + 1) * n_x + ix]
            bm.faces.new((v00, v01, v11, v10))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def render_face_verify():
    scene = bpy.context.scene
    if "BLENDER_EEVEE_NEXT" in [e.identifier for e in scene.render.bl_rna.properties["engine"].enum_items]:
        scene.render.engine = "BLENDER_EEVEE_NEXT"
    elif "BLENDER_EEVEE" in [e.identifier for e in scene.render.bl_rna.properties["engine"].enum_items]:
        scene.render.engine = "BLENDER_EEVEE"

    scene.render.resolution_x = 800
    scene.render.resolution_y = 600
    scene.render.resolution_percentage = 100

    for obj in bpy.data.objects:
        if any(k in obj.name for k in ("Pixy_Brows", "Pixy_Eyelids", "Pixy_Iris", "Pixy_Catchlight")):
            obj.hide_render = True
        if "Pixy_Teeth" in obj.name:
            obj.hide_render = False

    # Activate Pixar D-smile (`mouth_joy_grin` 0.90) to verify compact smile & curved upper teeth
    for mname in ("Pixy_Lips", "Pixy_MouthCavity", "Pixy_Tongue", "Pixy_Teeth"):
        mobj = bpy.data.objects.get(mname)
        if mobj and mobj.data.shape_keys:
            kbs = mobj.data.shape_keys.key_blocks
            if "mouth_joy_grin" in kbs:
                kbs["mouth_joy_grin"].value = 0.90

    world = bpy.data.worlds.new("VerifyWorld")
    scene.world = world
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.045, 0.018, 0.085, 1.0)
        bg.inputs[1].default_value = 1.2

    def add_area(name, loc, rot_deg, energy, color):
        ldata = bpy.data.lights.new(name=name, type='AREA')
        ldata.energy = energy
        ldata.color = color
        ldata.size = 2.0
        lobj = bpy.data.objects.new(name, ldata)
        lobj.location = loc
        lobj.rotation_euler = Euler(tuple(math.radians(a) for a in rot_deg), 'XYZ')
        bpy.context.collection.objects.link(lobj)

    add_area("KeyLight", (0.4, -2.0, 1.0), (65, 0, 10), 165, (0.95, 0.92, 1.0))
    add_area("LeftRim", (-1.5, 0.3, 0.4), (78, 0, -108), 210, (0.85, 0.65, 1.0))
    add_area("RightRim", (1.5, 0.3, 0.4), (78, 0, 108), 220, (0.72, 0.35, 1.0))

    # Color cavity deep near-black, teeth pure pearly white, lips glossy black obsidian
    cav_obj = bpy.data.objects.get("Pixy_MouthCavity")
    if cav_obj:
        cmat = bpy.data.materials.new("PreviewCavity")
        bsdf = cmat.node_tree.nodes.get("Principled BSDF")
        if bsdf:
            bsdf.inputs["Base Color"].default_value = (0.01, 0.004, 0.02, 1.0)
            if "Roughness" in bsdf.inputs:
                bsdf.inputs["Roughness"].default_value = 0.95
        cav_obj.data.materials.clear()
        cav_obj.data.materials.append(cmat)

    teeth_obj = bpy.data.objects.get("Pixy_Teeth")
    if teeth_obj:
        tmat = bpy.data.materials.new("PreviewTeeth")
        tmat.diffuse_color = (0.96, 0.95, 1.0, 1.0)
        bsdf = tmat.node_tree.nodes.get("Principled BSDF")
        if bsdf:
            bsdf.inputs["Base Color"].default_value = (0.96, 0.95, 1.0, 1.0)
            if "Emission Color" in bsdf.inputs:
                bsdf.inputs["Emission Color"].default_value = (0.90, 0.88, 1.0, 1.0)
                bsdf.inputs["Emission Strength"].default_value = 0.35
        teeth_obj.data.materials.clear()
        teeth_obj.data.materials.append(tmat)

    lips_obj = bpy.data.objects.get("Pixy_Lips")
    if lips_obj:
        lmat = bpy.data.materials.new("PreviewLips")
        bsdf = lmat.node_tree.nodes.get("Principled BSDF")
        if bsdf:
            bsdf.inputs["Base Color"].default_value = (0.04, 0.02, 0.07, 1.0)
            if "Roughness" in bsdf.inputs:
                bsdf.inputs["Roughness"].default_value = 0.2
        lips_obj.data.materials.clear()
        lips_obj.data.materials.append(lmat)

    cam_data = bpy.data.cameras.new("VerifyCam")
    cam_data.lens = 55
    cam_obj = bpy.data.objects.new("VerifyCam", cam_data)
    cam_obj.location = (0.0, -1.25, 0.04)
    cam_obj.rotation_euler = Euler((math.radians(90), 0.0, 0.0), 'XYZ')
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    scene.render.filepath = VERIFY_PNG
    bpy.ops.render.render(write_still=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=SRC_GLB)

    body_obj = bpy.data.objects["Pixy_Body"]

    replace_mesh_with_shape_keys(
        bpy.data.objects["Pixy_Lips"],
        body_obj,
        lambda b, s: build_lips_positions(b, s, 64, 16),
        lambda b: topo_lips(b, 64, 16),
    )
    replace_mesh_with_shape_keys(
        bpy.data.objects["Pixy_MouthCavity"],
        body_obj,
        lambda b, s: build_cavity_positions(b, s, 48, 3),
        topo_fan(build_cavity_positions, 48, 3),
    )
    replace_mesh_with_shape_keys(
        bpy.data.objects["Pixy_Tongue"],
        body_obj,
        lambda b, s: build_tongue_positions(b, s, 24, 2),
        topo_fan(build_tongue_positions, 24, 2),
    )
    replace_mesh_with_shape_keys(
        bpy.data.objects["Pixy_Teeth"],
        body_obj,
        lambda b, s: build_teeth_positions(b, s, 12, 4),
        lambda b: topo_teeth(b, 12, 4),
    )

    lids = bpy.data.objects.get("Pixy_Eyelids")
    if lids and lids.data.shape_keys:
        for v in lids.data.shape_keys.key_blocks[0].data:
            if v.co.y < -0.130:
                v.co.y = -0.130

    bpy.ops.export_scene.gltf(
        filepath=GLB_PATH,
        export_format="GLB",
        export_morph=True,
        export_morph_normal=False,
        export_skins=True,
        export_apply=False,
        export_lights=False,
        export_cameras=False,
    )
    print(f"Successfully exported video-matched mouth GLB -> {GLB_PATH}")

    render_face_verify()


if __name__ == "__main__":
    main()
