"""
update_pixy_face.py — Blender 5.2+
─────────────────────────────────────────────────────────────────────
Rebuilds Pixy's mouth meshes (Pixy_Lips, Pixy_MouthCavity, Pixy_Tongue,
Pixy_Teeth) with sleek, video-matched proportions and centered, artifact-free
expression + 6-viseme shape keys conformed cleanly to Pixy_Body's face pocket.

Preserves:
- All object names, hierarchy under Pixy_Rig, ARMATURE modifiers, Head skinning
- All 17 shape key names expected by PixyStudioStage.tsx
- Pixy_Body, Pixy_Eyeball_L/R, Pixy_Rig, and all limb/body animations intact
"""

import bpy
import bmesh
import math
from mathutils import Vector

SRC_GLB = r"C:/Users/USHARANI/.gemini/antigravity/brain/65821b46-679c-4d22-a61a-ef040d92801f/scratch/pixy-studio.backup.glb"
GLB_PATH = r"c:\Users\USHARANI\Downloads\pixenox-main\public\models\pixy-studio.glb"

MOUTH_CENTER_Z = 0.0825

# Parameterized mouth shape specs:
#   rx        : half-width of mouth loop
#   rz_top    : upper lip half-height from centerline
#   rz_bot    : lower lip half-height from centerline
#   curve     : smile curvature (+ = corners up / smile, - = corners down / worried)
#   skew      : asymmetric corner lift (+ = +X side up [Pixy L], - = -X side up [Pixy R])
#   lip_r     : cross-section tube radius
#   open_amt  : 0..1 opening visibility for cavity/tongue
#   teeth_amt : 0..1 upper teeth gleam visibility (only for wide speech/grin)
#   y_offset  : extra forward/back tweak
SHAPE_SPECS = {
    "Basis": dict(
        rx=0.022, rz_top=0.0005, rz_bot=0.0005, curve=0.0018, skew=0.0,
        lip_r=0.0017, open_amt=0.0, teeth_amt=0.0, y_offset=0.0,
    ),
    "mouth_smile": dict(
        rx=0.025, rz_top=0.0006, rz_bot=0.0006, curve=0.0045, skew=0.0,
        lip_r=0.0018, open_amt=0.0, teeth_amt=0.0, y_offset=0.0,
    ),
    "smile_corners": dict(
        rx=0.026, rz_top=0.0008, rz_bot=0.0008, curve=0.0065, skew=0.0,
        lip_r=0.0018, open_amt=0.0, teeth_amt=0.0, y_offset=0.0,
    ),
    # Cute video-matched curved upward smile (◡)
    "mouth_welcome": dict(
        rx=0.024, rz_top=0.0005, rz_bot=0.0006, curve=0.0085, skew=0.0,
        lip_r=0.0019, open_amt=0.0, teeth_amt=0.0, y_offset=0.0,
    ),
    # Joyful open happy grin (◡ D-smile)
    "mouth_joy_grin": dict(
        rx=0.027, rz_top=0.0014, rz_bot=0.0110, curve=0.0085, skew=0.0,
        lip_r=0.0019, open_amt=0.85, teeth_amt=0.0, y_offset=0.0,
    ),
    # Celebratory open hurray smile
    "mouth_hurray": dict(
        rx=0.030, rz_top=0.0024, rz_bot=0.0135, curve=0.0095, skew=0.0,
        lip_r=0.0020, open_amt=1.0, teeth_amt=0.0, y_offset=0.0,
    ),
    # Sleek asymmetric cheeky smirks (Pixy R = -X [screen left], Pixy L = +X [screen right])
    "smirk_corner_R": dict(
        rx=0.023, rz_top=0.0005, rz_bot=0.0005, curve=0.0020, skew=-0.0075,
        lip_r=0.0018, open_amt=0.0, teeth_amt=0.0, y_offset=0.0,
    ),
    "smirk_corner_L": dict(
        rx=0.023, rz_top=0.0005, rz_bot=0.0005, curve=0.0020, skew=0.0075,
        lip_r=0.0018, open_amt=0.0, teeth_amt=0.0, y_offset=0.0,
    ),
    "mouth_flirty_R": dict(
        rx=0.024, rz_top=0.0006, rz_bot=0.0006, curve=0.0024, skew=-0.0095,
        lip_r=0.0019, open_amt=0.0, teeth_amt=0.0, y_offset=0.0,
    ),
    "mouth_flirty_L": dict(
        rx=0.024, rz_top=0.0006, rz_bot=0.0006, curve=0.0024, skew=0.0095,
        lip_r=0.0019, open_amt=0.0, teeth_amt=0.0, y_offset=0.0,
    ),
    # Centered vertical rounded-O "ooh" mouth matching attached video!
    "mouth_curious_ooh": dict(
        rx=0.0110, rz_top=0.0125, rz_bot=0.0135, curve=0.0, skew=0.0,
        lip_r=0.0020, open_amt=0.90, teeth_amt=0.0, y_offset=-0.0010,
    ),
    # Cute tight worried frown/wobble matching sad/oops video state
    "mouth_worried_oops": dict(
        rx=0.019, rz_top=0.0022, rz_bot=0.0025, curve=-0.0058, skew=0.0,
        lip_r=0.0018, open_amt=0.32, teeth_amt=0.0, y_offset=0.0,
    ),
    # 6 clean FACS speech visemes
    "viseme_aa": dict(
        rx=0.021, rz_top=0.0050, rz_bot=0.0130, curve=0.0015, skew=0.0,
        lip_r=0.0020, open_amt=1.0, teeth_amt=0.0, y_offset=-0.0006,
    ),
    "viseme_oh": dict(
        rx=0.0125, rz_top=0.0120, rz_bot=0.0130, curve=0.0, skew=0.0,
        lip_r=0.0021, open_amt=0.92, teeth_amt=0.0, y_offset=-0.0010,
    ),
    "viseme_ee": dict(
        rx=0.0285, rz_top=0.0030, rz_bot=0.0068, curve=0.0050, skew=0.0,
        lip_r=0.0019, open_amt=0.72, teeth_amt=0.0, y_offset=0.0,
    ),
    "viseme_mbp": dict(
        rx=0.0235, rz_top=0.0003, rz_bot=0.0003, curve=0.0005, skew=0.0,
        lip_r=0.0015, open_amt=0.0, teeth_amt=0.0, y_offset=0.0008,
    ),
    "viseme_fv": dict(
        rx=0.0225, rz_top=0.0018, rz_bot=0.0032, curve=0.0012, skew=0.0,
        lip_r=0.0017, open_amt=0.35, teeth_amt=0.0, y_offset=0.0004,
    ),
    "viseme_th_l": dict(
        rx=0.0205, rz_top=0.0038, rz_bot=0.0072, curve=0.0018, skew=0.0,
        lip_r=0.0019, open_amt=0.68, teeth_amt=0.0, y_offset=0.0,
    ),
}


def sample_body_y(body_obj, x, z):
    """Raycast front face of Pixy_Body cleanly, with smooth pocket fallback."""
    hit, loc, _, _ = body_obj.ray_cast((x, -1.0, z), (0.0, 1.0, 0.0))
    if hit:
        return loc.y
    return -0.172 - 10.0 * (x * x) - 8.0 * ((z - MOUTH_CENTER_Z) ** 2)


def smooth_body_y(body_obj, x, z):
    """5-tap smoothed surface depth so lip curves glide smoothly across the pocket."""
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
    # Never sink behind raw surface
    return min(raw, avg)


def mouth_centerline_point(body_obj, theta, spec):
    """
    Parametric closed loop theta in [0, 2*pi):
      theta = 0       -> +X corner (Pixy L)
      theta = pi/2    -> top center
      theta = pi      -> -X corner (Pixy R)
      theta = 3*pi/2  -> bottom center
    Returns (pos: Vector, out_dir: Vector) where out_dir points radially away
    from the mouth center in the X-Z plane.
    """
    c = math.cos(theta)
    s = math.sin(theta)
    rx = spec["rx"]
    rz = spec["rz_top"] if s >= 0.0 else spec["rz_bot"]

    # Superellipse exponent: rounder for "ooh"/"aa", wider tapered corners for smiles
    is_round = rx < 0.016
    px = math.copysign(abs(c) ** (0.95 if is_round else 0.85), c) * rx
    pz_base = math.copysign(abs(s) ** (0.95 if is_round else 1.05), s) * rz

    nx = px / max(rx, 1e-4)  # -1..+1 across width
    # Parabolic smile/frown bend + one-sided upward smirk (never tilts the opposite corner down)
    bend = spec["curve"] * (nx * nx - 0.35)
    sk = spec["skew"]
    if sk < 0.0:
        # Lift -X corner (Pixy R / screen left) while keeping +X corner poised
        t_side = max(0.0, -nx)
        asym = (-sk) * (t_side * t_side)
    elif sk > 0.0:
        # Lift +X corner (Pixy L / screen right) while keeping -X corner poised
        t_side = max(0.0, nx)
        asym = sk * (t_side * t_side)
    else:
        asym = 0.0

    pz = MOUTH_CENTER_Z + pz_base + bend + asym

    # Smooth surface-hugging Y with slight clearance in front of pocket floor
    surf_y = smooth_body_y(body_obj, px, pz)
    # Taper corner depth gently so corners tuck neatly into the face
    corner_tuck = 0.0005 * (nx * nx)
    py = surf_y - 0.0020 + corner_tuck + spec["y_offset"]

    # Radial outward direction in X-Z for cross-section ring
    # Use finite difference tangent to get exact normal in X-Z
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
    # Outward normal in X-Z (rotate CCW tangent by -90 deg -> (tz, -tx))
    ox = tz / tlen
    oz = -tx / tlen
    return Vector((px, py, pz)), Vector((ox, 0.0, oz))


def build_lips_positions(body_obj, spec, n_u=64, n_v=16):
    pts = []
    r_base = spec["lip_r"]
    for iu in range(n_u):
        theta = (2.0 * math.pi * iu) / n_u
        center, out_xz = mouth_centerline_point(body_obj, theta, spec)
        # Subtle pinch/taper at mouth corners for clean organic silhouette
        corner_factor = 1.0 - 0.28 * (abs(math.cos(theta)) ** 3)
        r = r_base * corner_factor
        for iv in range(n_v):
            phi = (2.0 * math.pi * iv) / n_v
            # Sleek slightly flattened ribbon cross-section (0.62 depth vs 1.0 radial)
            rad_off = math.cos(phi) * r
            depth_off = math.sin(phi) * r * 0.62
            v = center + out_xz * rad_off + Vector((0.0, depth_off, 0.0))
            pts.append(v)
    return pts


def build_cavity_positions(body_obj, spec, n_u=48, n_rings=3):
    """Disk-grid filling the inside of the mouth loop, collapsed cleanly when closed."""
    pts = []
    open_amt = spec["open_amt"]
    scale = 0.10 + 0.90 * open_amt
    # Center vertex first
    center_y = smooth_body_y(body_obj, 0.0, MOUTH_CENTER_Z) - 0.0007 + spec["y_offset"]
    if open_amt < 0.05:
        center_y += 0.0038  # tuck behind lip seam when closed
    pts.append(Vector((0.0, center_y, MOUTH_CENTER_Z)))

    for ir in range(1, n_rings + 1):
        frac = (ir / n_rings) * scale
        for iu in range(n_u):
            theta = (2.0 * math.pi * iu) / n_u
            p, _ = mouth_centerline_point(body_obj, theta, spec)
            cx = p.x * frac * 0.98
            cz = MOUTH_CENTER_Z + (p.z - MOUTH_CENTER_Z) * frac * 0.96
            cy = p.y + 0.0008 + (0.0028 if open_amt < 0.05 else 0.0006 * (1.0 - frac))
            pts.append(Vector((cx, cy, cz)))
    return pts


def build_tongue_positions(body_obj, spec, n_u=24, n_rings=2):
    """Smooth glowing vocal core inside the lower-middle mouth cavity (only for wide speech/grin)."""
    pts = []
    open_amt = spec["open_amt"]
    # Keep tucked inside dark cavity for tight 'ooh' shapes; rise cleanly for wide speech/grin
    is_tight_o = spec["rx"] < 0.015
    vis = 0.0 if is_tight_o else open_amt
    rx = max(0.0002, spec["rx"] * 0.52 * vis)
    rz = max(0.0002, spec["rz_bot"] * 0.52 * vis)
    cz_center = MOUTH_CENTER_Z - spec["rz_bot"] * 0.28 * vis + spec["curve"] * 0.15
    base_y = smooth_body_y(body_obj, 0.0, cz_center) - 0.0006 + spec["y_offset"]
    if vis < 0.15:
        base_y += 0.0045  # cleanly tucked behind dark cavity when closed or 'ooh'

    pts.append(Vector((0.0, base_y - 0.0002 * vis, cz_center)))
    for ir in range(1, n_rings + 1):
        frac = ir / n_rings
        for iu in range(n_u):
            theta = (2.0 * math.pi * iu) / n_u
            px = math.cos(theta) * rx * frac
            pz = cz_center + math.sin(theta) * rz * frac
            py = base_y + 0.0005 * frac
            pts.append(Vector((px, py, pz)))
    return pts


def build_teeth_positions(body_obj, spec, n_x=12, n_z=4):
    """Subtle curved upper gleam tucked high inside wide speech openings; hidden otherwise."""
    pts = []
    ta = spec["teeth_amt"]
    rx = max(0.0002, spec["rx"] * 0.52 * ta)
    rz = max(0.0001, 0.0022 * ta)
    z_top = MOUTH_CENTER_Z + max(0.0015, spec["rz_top"] * 0.72)
    base_y = smooth_body_y(body_obj, 0.0, z_top) - 0.0010 + spec["y_offset"]
    if ta < 0.05:
        base_y += 0.0045  # deeply tucked away when not wide open

    for iz in range(n_z):
        vz = iz / max(1, n_z - 1)
        for ix in range(n_x):
            ux = (ix / max(1, n_x - 1)) * 2.0 - 1.0
            px = ux * rx
            pz = z_top - vz * rz + 0.0008 * (ux * ux) * ta
            py = base_y + 0.0018 * (ux * ux)
            pts.append(Vector((px, py, pz)))
    return pts


def replace_mesh_with_shape_keys(obj, body_obj, mesh_builder, topo_builder):
    """Rebuilds obj's mesh topology cleanly while preserving Armature skinning & shape keys."""
    if obj.data.shape_keys:
        obj.shape_key_clear()

    bm = topo_builder(body_obj)
    bm.to_mesh(obj.data)
    bm.free()

    for p in obj.data.polygons:
        p.use_smooth = True

    # Ensure Head vertex group has weight 1.0 for every vertex so skinning follows Head bone!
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
        # Inner triangle fan
        for iu in range(n_u):
            iu_next = (iu + 1) % n_u
            bm.faces.new((center, verts[1 + iu], verts[1 + iu_next]))
        # Outer quad rings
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

    # Ensure Pixy_Eyelids stays cleanly recessed in Basis behind the eyeballs
    lids = bpy.data.objects.get("Pixy_Eyelids")
    if lids and lids.data.shape_keys:
        for v in lids.data.shape_keys.key_blocks[0].data:
            if v.co.y < -0.130:
                v.co.y = -0.130

    # Export updated GLB cleanly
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
    print("Successfully updated pixy-studio.glb mouth topology & shape keys!")


if __name__ == "__main__":
    main()
