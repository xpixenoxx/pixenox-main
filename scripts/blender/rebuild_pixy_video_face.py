"""
rebuild_pixy_video_face.py — Blender 5.2+
─────────────────────────────────────────────────────────────────────────────
Rebuilds Pixy's entire facial structure from the reference video:
1. Smooths Pixy_Body's narrow mouth-pit dent and eye-socket rim ripples (front
   face only — arms, hands, torso, and feet stay untouched).
2. Rebuilds Pixy_Eyelids as real 3D glossy thickened curved upper & lower eyelid
   shells that naturally hood the top of the irises at rest and sweep smoothly
   closed with a specular crease on blink/wink/smize.
3. Rebuilds Pixy_Lips, Pixy_Teeth, Pixy_MouthCavity, and Pixy_Tongue with wide
   Pixar D-smile proportions, plump sculpted 3D lip cushions, and a clean curved
   upper-teeth arch (zero shape-key stacking, zero white teeth leak at rest).
4. Renders 4 closeup verification frames (welcome, viseme_aa, viseme_oh,
   closed + blink) to verify geometry and materials.
"""

import os
import math
import bpy
import bmesh
from mathutils import Euler, Vector

SRC_GLB = r"C:/Users/USHARANI/.gemini/antigravity/brain/30ef8ce6-84a9-4192-98d9-e5d1cd64d8fa/scratch/pixy-studio.with-hands.backup.glb"
GLB_PATH = r"c:\Users\USHARANI\Downloads\pixenox-main\public\models\pixy-studio.glb"
PANEL_DIR = r"C:/Users/USHARANI/.gemini/antigravity/brain/30ef8ce6-84a9-4192-98d9-e5d1cd64d8fa/scratch/video_study"

EYE_CX = 0.1058
EYE_CY = -0.1423
EYE_CZ = 0.1500
EYE_RX = 0.0397
EYE_RY = 0.0288
EYE_RZ = 0.0450

MOUTH_CENTER_Z = 0.0885

# Exact 17 mouth shape keys expected by PixyStudioStage.tsx (plus Basis)
MOUTH_SPECS = {
    "Basis": dict(
        rx=0.034, rz_top=0.0002, rz_bot=0.0002, curve=0.0075, skew=0.0,
        lip_r=0.0028, open_amt=0.0, teeth_amt=0.0, y_offset=0.0,
    ),
    "mouth_smile": dict(
        rx=0.038, rz_top=0.0003, rz_bot=0.0003, curve=0.0095, skew=0.0,
        lip_r=0.0029, open_amt=0.0, teeth_amt=0.0, y_offset=0.0,
    ),
    "smile_corners": dict(
        rx=0.042, rz_top=0.0004, rz_bot=0.0004, curve=0.0115, skew=0.0,
        lip_r=0.0029, open_amt=0.0, teeth_amt=0.0, y_offset=0.0,
    ),
    "mouth_welcome": dict(
        rx=0.043, rz_top=0.0014, rz_bot=0.0078, curve=0.0105, skew=0.0,
        lip_r=0.0031, open_amt=0.68, teeth_amt=0.82, y_offset=0.0,
    ),
    "mouth_joy_grin": dict(
        rx=0.047, rz_top=0.0020, rz_bot=0.0145, curve=0.0118, skew=0.0,
        lip_r=0.0032, open_amt=0.95, teeth_amt=0.98, y_offset=0.0,
    ),
    "mouth_hurray": dict(
        rx=0.050, rz_top=0.0028, rz_bot=0.0175, curve=0.0125, skew=0.0,
        lip_r=0.0033, open_amt=1.00, teeth_amt=1.00, y_offset=0.0,
    ),
    "smirk_corner_R": dict(
        rx=0.036, rz_top=0.0003, rz_bot=0.0003, curve=0.0050, skew=-0.0080,
        lip_r=0.0029, open_amt=0.0, teeth_amt=0.0, y_offset=0.0,
    ),
    "smirk_corner_L": dict(
        rx=0.036, rz_top=0.0003, rz_bot=0.0003, curve=0.0050, skew=0.0080,
        lip_r=0.0029, open_amt=0.0, teeth_amt=0.0, y_offset=0.0,
    ),
    "mouth_flirty_R": dict(
        rx=0.038, rz_top=0.0004, rz_bot=0.0004, curve=0.0062, skew=-0.0095,
        lip_r=0.0029, open_amt=0.0, teeth_amt=0.0, y_offset=0.0,
    ),
    "mouth_flirty_L": dict(
        rx=0.038, rz_top=0.0004, rz_bot=0.0004, curve=0.0062, skew=0.0095,
        lip_r=0.0029, open_amt=0.0, teeth_amt=0.0, y_offset=0.0,
    ),
    "mouth_curious_ooh": dict(
        rx=0.018, rz_top=0.0075, rz_bot=0.0105, curve=0.0010, skew=0.0,
        lip_r=0.0032, open_amt=0.72, teeth_amt=0.25, y_offset=-0.0004,
    ),
    "mouth_worried_oops": dict(
        rx=0.030, rz_top=0.0020, rz_bot=0.0040, curve=-0.0065, skew=0.0,
        lip_r=0.0029, open_amt=0.40, teeth_amt=0.0, y_offset=0.0,
    ),
    "viseme_aa": dict(
        rx=0.045, rz_top=0.0024, rz_bot=0.0168, curve=0.0075, skew=0.0,
        lip_r=0.0032, open_amt=1.00, teeth_amt=0.95, y_offset=-0.0004,
    ),
    "viseme_oh": dict(
        rx=0.019, rz_top=0.0082, rz_bot=0.0122, curve=0.0010, skew=0.0,
        lip_r=0.0033, open_amt=0.88, teeth_amt=0.30, y_offset=-0.0006,
    ),
    "viseme_ee": dict(
        rx=0.046, rz_top=0.0016, rz_bot=0.0088, curve=0.0102, skew=0.0,
        lip_r=0.0030, open_amt=0.78, teeth_amt=0.95, y_offset=0.0,
    ),
    "viseme_mbp": dict(
        rx=0.034, rz_top=0.0002, rz_bot=0.0002, curve=0.0050, skew=0.0,
        lip_r=0.0027, open_amt=0.0, teeth_amt=0.0, y_offset=0.0004,
    ),
    "viseme_fv": dict(
        rx=0.038, rz_top=0.0018, rz_bot=0.0052, curve=0.0062, skew=0.0,
        lip_r=0.0030, open_amt=0.52, teeth_amt=0.92, y_offset=0.0002,
    ),
    "viseme_th_l": dict(
        rx=0.041, rz_top=0.0022, rz_bot=0.0108, curve=0.0075, skew=0.0,
        lip_r=0.0031, open_amt=0.80, teeth_amt=0.94, y_offset=0.0,
    ),
}

# Exact 11 eyelid shape keys expected by PixyStudioStage.tsx (plus Basis)
# Parameterized as (up_center, up_outer, up_inner, lo_center, lo_outer, lo_inner) in degrees
LID_SPECS_DEFAULT = dict(
    up_c=23.0, up_out=12.0, up_in=15.0,
    lo_c=-50.0, lo_out=-43.0, lo_in=-45.0,
)

LID_SPECS = {
    "Basis": (LID_SPECS_DEFAULT, LID_SPECS_DEFAULT),
    "blink": (
        dict(up_c=-34.0, up_out=-26.0, up_in=-26.0, lo_c=-30.0, lo_out=-24.0, lo_in=-24.0),
        dict(up_c=-34.0, up_out=-26.0, up_in=-26.0, lo_c=-30.0, lo_out=-24.0, lo_in=-24.0),
    ),
    "wink_L": (
        dict(up_c=-33.0, up_out=-25.0, up_in=-25.0, lo_c=-29.0, lo_out=-23.0, lo_in=-23.0),
        dict(up_c=26.0, up_out=15.0, up_in=18.0, lo_c=-40.0, lo_out=-40.0, lo_in=-42.0),
    ),
    "wink_R": (
        dict(up_c=26.0, up_out=15.0, up_in=18.0, lo_c=-40.0, lo_out=-40.0, lo_in=-42.0),
        dict(up_c=-33.0, up_out=-25.0, up_in=-25.0, lo_c=-29.0, lo_out=-23.0, lo_in=-23.0),
    ),
    "wide_alert": (
        dict(up_c=46.0, up_out=34.0, up_in=37.0, lo_c=-56.0, lo_out=-48.0, lo_in=-50.0),
        dict(up_c=46.0, up_out=34.0, up_in=37.0, lo_c=-56.0, lo_out=-48.0, lo_in=-50.0),
    ),
    "flirty_smize": (
        dict(up_c=5.0, up_out=-2.0, up_in=2.0, lo_c=-44.0, lo_out=-40.0, lo_in=-42.0),
        dict(up_c=5.0, up_out=-2.0, up_in=2.0, lo_c=-44.0, lo_out=-40.0, lo_in=-42.0),
    ),
    "welcome_warm": (
        dict(up_c=26.0, up_out=15.0, up_in=18.0, lo_c=-39.0, lo_out=-40.0, lo_in=-42.0),
        dict(up_c=26.0, up_out=15.0, up_in=18.0, lo_c=-39.0, lo_out=-40.0, lo_in=-42.0),
    ),
    "joy_sparkle": (
        dict(up_c=33.0, up_out=21.0, up_in=24.0, lo_c=-37.0, lo_out=-39.0, lo_in=-41.0),
        dict(up_c=33.0, up_out=21.0, up_in=24.0, lo_c=-37.0, lo_out=-39.0, lo_in=-41.0),
    ),
    "hurray_star": (
        dict(up_c=43.0, up_out=31.0, up_in=34.0, lo_c=-41.0, lo_out=-42.0, lo_in=-44.0),
        dict(up_c=43.0, up_out=31.0, up_in=34.0, lo_c=-41.0, lo_out=-42.0, lo_in=-44.0),
    ),
    "squint_budget": (
        dict(up_c=10.0, up_out=18.0, up_in=1.0, lo_c=-42.0, lo_out=-41.0, lo_in=-38.0),
        dict(up_c=10.0, up_out=18.0, up_in=1.0, lo_c=-42.0, lo_out=-41.0, lo_in=-38.0),
    ),
    "worried_lid": (
        dict(up_c=22.0, up_out=10.0, up_in=38.0, lo_c=-50.0, lo_out=-44.0, lo_in=-46.0),
        dict(up_c=22.0, up_out=10.0, up_in=38.0, lo_c=-50.0, lo_out=-44.0, lo_in=-46.0),
    ),
    "happy_delight": (
        dict(up_c=24.0, up_out=14.0, up_in=17.0, lo_c=-36.0, lo_out=-38.0, lo_in=-40.0),
        dict(up_c=24.0, up_out=14.0, up_in=17.0, lo_c=-36.0, lo_out=-38.0, lo_in=-40.0),
    ),
}


def smooth_body_face(body_obj):
    """Fill the 2.5cm narrow mouth-pit dent and polish eye socket rim ripples."""
    bm = bmesh.new()
    bm.from_mesh(body_obj.data)
    bm.verts.ensure_lookup_table()
    bm.edges.ensure_lookup_table()

    # 1) Smoothly fill/re-contour the narrow mouth-pit depression on front face
    mouth_interior = []
    for v in bm.verts:
        if v.co.y >= -0.145:
            continue
        r = math.sqrt((v.co.x / 0.072) ** 2 + ((v.co.z - 0.088) / 0.040) ** 2)
        if r < 1.0:
            dz = v.co.z - 0.088
            y_smooth = -0.1960 - 0.48 * dz + 2.2 * (v.co.x ** 2) + 3.0 * (dz ** 2)
            bed = 0.0012 * math.exp(-((v.co.x / 0.044) ** 2) - ((dz / 0.015) ** 2))
            target_y = y_smooth + bed
            w = 0.5 * (1.0 + math.cos(math.pi * r))
            v.co.y = v.co.y * (1.0 - w) + target_y * w
            if r < 0.88:
                mouth_interior.append(v)

    for _ in range(5):
        new_ys = {}
        for v in mouth_interior:
            nbrs = [e.other_vert(v) for e in v.link_edges]
            if nbrs:
                avg_y = sum(n.co.y for n in nbrs) / len(nbrs)
                new_ys[v.index] = v.co.y * 0.40 + avg_y * 0.60
        for v in mouth_interior:
            if v.index in new_ys:
                v.co.y = new_ys[v.index]

    # 2) Polish jagged eye socket rims without altering eye opening radius
    rim_verts = []
    for v in bm.verts:
        if v.co.y >= -0.135:
            continue
        for cx in (EYE_CX, -EYE_CX):
            d = math.sqrt((v.co.x - cx) ** 2 + (v.co.z - EYE_CZ) ** 2)
            if 0.033 <= d <= 0.058:
                rim_verts.append(v)
                break

    for _ in range(4):
        updates = {}
        for v in rim_verts:
            nbrs = [e.other_vert(v) for e in v.link_edges]
            if nbrs:
                avg = sum((n.co for n in nbrs), Vector((0.0, 0.0, 0.0))) / len(nbrs)
                updates[v.index] = v.co.lerp(avg, 0.36)
        for v in rim_verts:
            if v.index in updates:
                v.co = updates[v.index]

    boundary_edges = sum(1 for e in bm.edges if e.is_boundary)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(body_obj.data)
    bm.free()

    for p in body_obj.data.polygons:
        p.use_smooth = True
    body_obj.data.update()

    # Check foot verts don't carry arm weights (regression guard)
    arm_vg_indices = {
        vg.index for vg in body_obj.vertex_groups
        if any(tok in vg.name for tok in ("UpperArm", "Forearm", "Hand"))
    }
    foot_arm_verts = 0
    for v in body_obj.data.vertices:
        if v.co.z < -0.35:
            if any(g.group in arm_vg_indices and g.weight > 0.01 for g in v.groups):
                foot_arm_verts += 1

    print(f"Pixy_Body smoothed: boundary_edges={boundary_edges}, foot_arm_verts={foot_arm_verts}")


def sample_body_y(body_obj, x, z):
    """Raycast front face of smoothed Pixy_Body."""
    hit, loc, _, _ = body_obj.ray_cast((x, -1.0, z), (0.0, 1.0, 0.0))
    if hit:
        return loc.y
    dz = z - 0.088
    return -0.1945 - 0.48 * dz + 2.2 * (x ** 2) + 3.0 * (dz ** 2)


def smooth_body_y(body_obj, x, z):
    """5-tap smoothed body surface depth so wide lips hug cheeks cleanly."""
    eps = 0.0022
    ys = [
        sample_body_y(body_obj, x, z),
        sample_body_y(body_obj, x - eps, z),
        sample_body_y(body_obj, x + eps, z),
        sample_body_y(body_obj, x, z - eps),
        sample_body_y(body_obj, x, z + eps),
    ]
    return sum(ys) / len(ys)


def eval_lid_lat_deg(u, c_deg, out_deg, in_deg):
    """Smooth quadratic eyelid curve from outer temple (u=-1) through center (u=0) to inner nose (u=+1)."""
    if u < 0.0:
        t = -u
        return c_deg * (1.0 - t * t) + out_deg * (t * t)
    t = u
    return c_deg * (1.0 - t * t) + in_deg * (t * t)


def ellipsoid_point(cx, eye_sign, lon, lat_rad, off):
    """Point on eye-centered shell offset outward from eyeball.
    eye_sign = +1 for Left eye (+X), -1 for Right eye (-X).
    lon > 0 moves toward inner nose bridge; lon < 0 moves toward outer temple.
    """
    cos_lat = math.cos(lat_rad)
    px = cx - eye_sign * (EYE_RX + off) * cos_lat * math.sin(lon)
    py = EYE_CY - (EYE_RY + off) * cos_lat * math.cos(lon)
    pz = EYE_CZ + (EYE_RZ + off) * math.sin(lat_rad)
    return Vector((px, py, pz))


def build_eyelid_positions(spec_pair, n_cols=24):
    """Builds vertices for Upper+Lower 3D thickened curved eyelid shells for both eyes.
    Per lid: 8 profile stations along U (k=0..4 outer shell, k=5..6 rounded front rim, k=7 inner tuck).
    """
    pts = []
    max_lon = math.radians(86.0)

    for eye_idx, (cx, eye_sign) in enumerate(((EYE_CX, 1.0), (-EYE_CX, -1.0))):
        spec = spec_pair[eye_idx]

        # 1) Upper Eyelid (8 rows x n_cols) — overlaps slightly over lower lid on blink
        for k in range(8):
            for ic in range(n_cols):
                u = (ic / (n_cols - 1)) * 2.0 - 1.0
                lon = u * max_lon
                edge_deg = eval_lid_lat_deg(u, spec["up_c"], spec["up_out"], spec["up_in"])
                top_deg = 84.0
                if edge_deg > top_deg - 4.0:
                    edge_deg = top_deg - 4.0

                if k <= 4:
                    frac = k / 4.0
                    lat_deg = top_deg + (edge_deg - top_deg) * frac
                    off = 0.0033 - 0.0002 * frac
                elif k == 5:
                    lat_deg = edge_deg - 0.5
                    off = 0.0024
                elif k == 6:
                    lat_deg = edge_deg - 1.4
                    off = 0.0011
                else:
                    lat_deg = min(top_deg - 2.0, edge_deg + 8.0)
                    off = 0.0008

                pts.append(ellipsoid_point(cx, eye_sign, lon, math.radians(lat_deg), off))

        # 2) Lower Eyelid (8 rows x n_cols) — tucked slightly closer than upper lid
        for k in range(8):
            for ic in range(n_cols):
                u = (ic / (n_cols - 1)) * 2.0 - 1.0
                lon = u * max_lon
                edge_deg = eval_lid_lat_deg(u, spec["lo_c"], spec["lo_out"], spec["lo_in"])
                bot_deg = -86.0
                if edge_deg < bot_deg + 4.0:
                    edge_deg = bot_deg + 4.0

                if k <= 4:
                    frac = k / 4.0
                    lat_deg = bot_deg + (edge_deg - bot_deg) * frac
                    off = 0.0027 - 0.0002 * frac
                elif k == 5:
                    lat_deg = edge_deg + 0.6
                    off = 0.0018
                elif k == 6:
                    lat_deg = edge_deg + 1.4
                    off = 0.0008
                else:
                    lat_deg = max(bot_deg + 2.0, edge_deg - 6.0)
                    off = 0.0006

                pts.append(ellipsoid_point(cx, eye_sign, lon, math.radians(lat_deg), off))

    return pts


def rebuild_eyelids_mesh(rig_obj, n_cols=24):
    """Deletes old Pixy_Eyelids and builds new 3D curved glossy eyelids rigged 100% to Head."""
    old = bpy.data.objects.get("Pixy_Eyelids")
    mats = list(old.data.materials) if old and old.data.materials else []
    if old:
        bpy.data.objects.remove(old, do_unlink=True)

    mesh_data = bpy.data.meshes.new("Pixy_Eyelids_Mesh")
    obj = bpy.data.objects.new("Pixy_Eyelids", mesh_data)
    bpy.context.collection.objects.link(obj)
    obj.parent = rig_obj
    for mat in mats:
        obj.data.materials.append(mat)

    arm_mod = obj.modifiers.new(name="Armature", type='ARMATURE')
    arm_mod.object = rig_obj

    bm = bmesh.new()
    pts = build_eyelid_positions(LID_SPECS["Basis"], n_cols=n_cols)
    verts = [bm.verts.new(p) for p in pts]

    stride = 8 * n_cols
    face_is_outer = []
    for strip_idx in range(4):
        base = strip_idx * stride
        is_upper = (strip_idx % 2 == 0)
        is_left = (strip_idx < 2)
        for k in range(7):
            for ic in range(n_cols - 1):
                v00 = verts[base + k * n_cols + ic]
                v10 = verts[base + k * n_cols + (ic + 1)]
                v11 = verts[base + (k + 1) * n_cols + (ic + 1)]
                v01 = verts[base + (k + 1) * n_cols + ic]
                # Winding: Left upper & Right lower share normal sense; opposite for mirrored strips
                if is_upper == is_left:
                    f = bm.faces.new((v00, v01, v11, v10))
                else:
                    f = bm.faces.new((v00, v10, v11, v01))
                face_is_outer.append(k < 6)

    bm.faces.ensure_lookup_table()
    for idx, f in enumerate(bm.faces):
        fc = f.calc_center_median()
        eye_c = Vector((EYE_CX if fc.x >= 0 else -EYE_CX, EYE_CY, EYE_CZ))
        outward = (fc - eye_c).normalized()
        f.normal_update()
        want_outward = face_is_outer[idx]
        if (want_outward and f.normal.dot(outward) < 0.0) or (not want_outward and f.normal.dot(outward) > 0.0):
            f.normal_flip()

    bm.to_mesh(obj.data)
    bm.free()

    for p in obj.data.polygons:
        p.use_smooth = True

    head_vg = obj.vertex_groups.new(name="Head")
    head_vg.add(list(range(len(obj.data.vertices))), 1.0, 'REPLACE')

    basis_kb = obj.shape_key_add(name="Basis", from_mix=False)
    for i, co in enumerate(pts):
        basis_kb.data[i].co = co

    for key_name, spec_pair in LID_SPECS.items():
        if key_name == "Basis":
            continue
        kb = obj.shape_key_add(name=key_name, from_mix=False)
        kb.value = 0.0
        k_pts = build_eyelid_positions(spec_pair, n_cols=n_cols)
        for i, co in enumerate(k_pts):
            kb.data[i].co = co

    obj.data.update()
    print(f"Rebuilt Pixy_Eyelids: verts={len(obj.data.vertices)}, shape_keys={len(obj.data.shape_keys.key_blocks)}")
    return obj


def mouth_centerline_point(body_obj, theta, spec):
    """Returns (Vector_center, tangent, minor_r) along lip loop parameter theta in [0, 2*pi)."""
    rx = spec["rx"]
    c = math.cos(theta)
    s = math.sin(theta)
    px = rx * c
    nx = max(-1.0, min(1.0, c))

    rz = spec["rz_top"] if s >= 0.0 else spec["rz_bot"]
    smile_bend = spec["curve"] * (nx * nx - 0.35)
    skew_lift = spec["skew"] * nx * abs(nx)
    pz = MOUTH_CENTER_Z + rz * s + smile_bend + skew_lift

    surf_y = smooth_body_y(body_obj, px, pz)
    # Sit proudly 3.0mm in front of smoothed cheek surface so plump glossy lips catch crisp highlights
    py = surf_y - 0.0030 + spec["y_offset"]

    # Analytic approximate tangent for tube ring orientation
    dt = 0.02
    c2 = math.cos(theta + dt)
    s2 = math.sin(theta + dt)
    rz2 = spec["rz_top"] if s2 >= 0.0 else spec["rz_bot"]
    pz2 = MOUTH_CENTER_Z + rz2 * s2 + spec["curve"] * (c2 * c2 - 0.35) + spec["skew"] * c2 * abs(c2)
    px2 = rx * c2
    py2 = smooth_body_y(body_obj, px2, pz2) - 0.0030 + spec["y_offset"]
    tang = Vector((px2 - px, py2 - py, pz2 - pz))
    if tang.length < 1e-6:
        tang = Vector((1.0, 0.0, 0.0))
    tang.normalize()

    corner_factor = max(0.32, abs(s) ** 0.72)
    # Slightly fuller bottom/top middle lip roll matching Pixar video silhouette
    minor_r = spec["lip_r"] * (0.45 + 0.62 * corner_factor)
    return Vector((px, py, pz)), tang, minor_r


def build_lips_positions(body_obj, spec, n_u=64, n_v=14):
    pts = []
    forward = Vector((0.0, -1.0, 0.0))
    for iu in range(n_u):
        theta = (2.0 * math.pi * iu) / n_u
        c_pt, tang, r = mouth_centerline_point(body_obj, theta, spec)
        normal = tang.cross(forward)
        if normal.length < 1e-5:
            normal = Vector((0.0, 0.0, 1.0))
        normal.normalize()
        binorm = normal.cross(tang).normalized()
        for iv in range(n_v):
            phi = (2.0 * math.pi * iv) / n_v
            # Slightly flattened oval cross-section along Y so lips cushion naturally onto face
            off = normal * (math.cos(phi) * r) + binorm * (math.sin(phi) * r * 0.85)
            pts.append(c_pt + off)
    return pts


def build_cavity_positions(body_obj, spec, n_u=48, n_rings=3):
    pts = []
    open_amt = spec["open_amt"]
    scale_in = 0.02 if open_amt < 0.05 else 1.0
    cz_mid = MOUTH_CENTER_Z + (spec["rz_top"] - spec["rz_bot"]) * 0.40 + spec["curve"] * (-0.35)
    base_y = smooth_body_y(body_obj, 0.0, cz_mid)
    if open_amt < 0.05:
        base_y += 0.0040

    pts.append(Vector((0.0, base_y - 0.0006 + spec["y_offset"], cz_mid)))
    for ir in range(1, n_rings + 1):
        frac = (ir / n_rings) * scale_in
        for iu in range(n_u):
            theta = (2.0 * math.pi * iu) / n_u
            c_pt, _, _ = mouth_centerline_point(body_obj, theta, spec)
            px = c_pt.x * frac
            pz = cz_mid + (c_pt.z - cz_mid) * frac
            surf_y = smooth_body_y(body_obj, px, pz)
            py = surf_y - (0.0006 + 0.0005 * (ir / n_rings)) + spec["y_offset"]
            if open_amt < 0.05:
                py += 0.0040
            pts.append(Vector((px, py, pz)))
    return pts


def build_tongue_positions(body_obj, spec, n_u=24, n_rings=2):
    pts = []
    open_amt = spec["open_amt"]
    is_tight_o = spec["rx"] < 0.022
    vis = 0.0 if (is_tight_o or open_amt < 0.45) else open_amt
    rx = max(0.0002, spec["rx"] * 0.44 * vis)
    rz = max(0.0002, spec["rz_bot"] * 0.44 * vis)
    cz_center = MOUTH_CENTER_Z - spec["rz_bot"] * 0.34 * vis + spec["curve"] * 0.08
    base_y = smooth_body_y(body_obj, 0.0, cz_center) - 0.0012 + spec["y_offset"]
    if vis < 0.15:
        base_y += 0.0055

    pts.append(Vector((0.0, base_y - 0.0001 * vis, cz_center)))
    for ir in range(1, n_rings + 1):
        frac = ir / n_rings
        for iu in range(n_u):
            theta = (2.0 * math.pi * iu) / n_u
            px = math.cos(theta) * rx * frac
            pz = cz_center + math.sin(theta) * rz * frac
            py = base_y + 0.0003 * frac
            pts.append(Vector((px, py, pz)))
    return pts


def build_teeth_positions(body_obj, spec, n_x=20, n_z=5):
    """Curved 3D pearly-white upper-teeth arch spanning 86% of upper mouth opening;
    collapsed cleanly behind mouth at surf_c + 0.0015 when teeth_amt == 0."""
    pts = []
    ta = spec["teeth_amt"]
    if ta < 0.08:
        surf_c = smooth_body_y(body_obj, 0.0, MOUTH_CENTER_Z)
        for iz in range(n_z):
            vz = iz / max(1, n_z - 1)
            for ix in range(n_x):
                ux = (ix / max(1, n_x - 1)) * 2.0 - 1.0
                pts.append(Vector((ux * 0.0002, surf_c + 0.0015, MOUTH_CENTER_Z - vz * 0.0002)))
        return pts

    rx = max(0.001, spec["rx"] * 0.82 * ta)
    mouth_h = spec["rz_top"] + spec["rz_bot"]
    tooth_h = min(0.0062, max(0.0025, 0.44 * mouth_h)) * ta

    for iz in range(n_z):
        vz = iz / max(1, n_z - 1)
        for ix in range(n_x):
            ux = (ix / max(1, n_x - 1)) * 2.0 - 1.0
            px = ux * rx
            nx_lip = px / max(spec["rx"], 1e-4)
            bend_top = spec["curve"] * (nx_lip * nx_lip - 0.35)
            z_top = MOUTH_CENTER_Z + spec["rz_top"] * 0.85 + bend_top - 0.0004
            taper = max(0.22, 1.0 - 0.72 * (ux * ux))
            pz = z_top - vz * tooth_h * taper
            surf_y = smooth_body_y(body_obj, px, pz)
            # Subtle 0.4mm curve rounding at bottom biting edge
            round_push = 0.0004 * math.sin(vz * math.pi)
            py = surf_y - 0.0019 - round_push + spec["y_offset"]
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
    basis_pts = mesh_builder(body_obj, MOUTH_SPECS["Basis"])
    for i, co in enumerate(basis_pts):
        basis_kb.data[i].co = co

    for key_name, spec in MOUTH_SPECS.items():
        if key_name == "Basis":
            continue
        kb = obj.shape_key_add(name=key_name, from_mix=False)
        kb.value = 0.0
        pts = mesh_builder(body_obj, spec)
        for i, co in enumerate(pts):
            kb.data[i].co = co

    obj.data.update()


def topo_lips(body_obj, n_u=64, n_v=14):
    bm = bmesh.new()
    pts = build_lips_positions(body_obj, MOUTH_SPECS["Basis"], n_u, n_v)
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
        pts = pts_func(body_obj, MOUTH_SPECS["Basis"], n_u, n_rings)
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


def topo_teeth(body_obj, n_x=20, n_z=5):
    bm = bmesh.new()
    pts = build_teeth_positions(body_obj, MOUTH_SPECS["Basis"], n_x, n_z)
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


def setup_preview_materials_and_lights():
    scene = bpy.context.scene
    if "BLENDER_EEVEE_NEXT" in [e.identifier for e in scene.render.bl_rna.properties["engine"].enum_items]:
        scene.render.engine = "BLENDER_EEVEE_NEXT"
    elif "BLENDER_EEVEE" in [e.identifier for e in scene.render.bl_rna.properties["engine"].enum_items]:
        scene.render.engine = "BLENDER_EEVEE"

    scene.render.resolution_x = 480
    scene.render.resolution_y = 480
    scene.render.resolution_percentage = 100

    for obj in bpy.data.objects:
        if any(k in obj.name for k in ("Pixy_Brows", "Pixy_Iris", "Pixy_Catchlight")):
            obj.hide_render = True
        if any(k in obj.name for k in ("Pixy_Eyelids", "Pixy_Teeth", "Pixy_Lips", "Pixy_MouthCavity")):
            obj.hide_render = False

    def make_bsdf(name, base, rough, metal=0.0, coat=0.0, emis=None, emis_str=0.0):
        mat = bpy.data.materials.new(name)
        bsdf = mat.node_tree.nodes.get("Principled BSDF")
        if bsdf:
            bsdf.inputs["Base Color"].default_value = (*base, 1.0)
            if "Roughness" in bsdf.inputs:
                bsdf.inputs["Roughness"].default_value = rough
            if "Metallic" in bsdf.inputs:
                bsdf.inputs["Metallic"].default_value = metal
            if "Coat Weight" in bsdf.inputs:
                bsdf.inputs["Coat Weight"].default_value = coat
            if emis and "Emission Color" in bsdf.inputs:
                bsdf.inputs["Emission Color"].default_value = (*emis, 1.0)
                bsdf.inputs["Emission Strength"].default_value = emis_str
        return mat

    lid_mat = make_bsdf("PreviewLid", (0.015, 0.008, 0.028), 0.14, metal=0.22, coat=1.0)
    lip_mat = make_bsdf("PreviewLip", (0.025, 0.012, 0.045), 0.14, metal=0.28, coat=1.0, emis=(0.12, 0.04, 0.28), emis_str=0.08)
    teeth_mat = make_bsdf("PreviewTeeth", (0.98, 0.98, 1.0), 0.14, coat=0.7, emis=(0.95, 0.93, 1.0), emis_str=0.55)
    cav_mat = make_bsdf("PreviewCavity", (0.004, 0.002, 0.008), 0.95)
    eye_mat = make_bsdf("PreviewEye", (0.01, 0.004, 0.02), 0.08, coat=0.8, emis=(0.45, 0.16, 0.92), emis_str=1.6)

    for mname, mat in (
        ("Pixy_Eyelids", lid_mat),
        ("Pixy_Lips", lip_mat),
        ("Pixy_Teeth", teeth_mat),
        ("Pixy_MouthCavity", cav_mat),
        ("Pixy_Eyeball_L", eye_mat),
        ("Pixy_Eyeball_R", eye_mat),
    ):
        o = bpy.data.objects.get(mname)
        if o:
            o.data.materials.clear()
            o.data.materials.append(mat)

    world = bpy.data.worlds.new("VerifyWorld")
    scene.world = world
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.045, 0.018, 0.085, 1.0)
        bg.inputs[1].default_value = 1.2

    def add_area(name, loc, rot_deg, energy, color, size=2.0):
        ldata = bpy.data.lights.new(name=name, type='AREA')
        ldata.energy = energy
        ldata.color = color
        ldata.size = size
        lobj = bpy.data.objects.new(name, ldata)
        lobj.location = loc
        lobj.rotation_euler = Euler(tuple(math.radians(a) for a in rot_deg), 'XYZ')
        bpy.context.collection.objects.link(lobj)

    add_area("FrontKey", (0.25, -2.2, 1.1), (62, 0, 8), 185, (0.97, 0.94, 1.0), 1.8)
    add_area("FrontLipSpec", (0.35, -2.1, -0.35), (96, 0, 10), 115, (0.94, 0.88, 1.0), 1.4)
    add_area("LeftRim", (-1.5, 0.25, 0.45), (78, 0, -108), 210, (0.85, 0.65, 1.0), 2.2)
    add_area("RightRim", (1.5, 0.25, 0.45), (78, 0, 108), 220, (0.72, 0.35, 1.0), 2.2)

    cam_data = bpy.data.cameras.new("VerifyCam")
    cam_data.lens = 68
    cam_obj = bpy.data.objects.new("VerifyCam", cam_data)
    cam_obj.location = (0.0, -0.92, 0.14)
    cam_obj.rotation_euler = Euler((math.radians(90), 0.0, 0.0), 'XYZ')
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj


def render_4_poses():
    os.makedirs(PANEL_DIR, exist_ok=True)
    setup_preview_materials_and_lights()
    scene = bpy.context.scene

    mouth_objs = [bpy.data.objects.get(n) for n in ("Pixy_Lips", "Pixy_MouthCavity", "Pixy_Tongue", "Pixy_Teeth")]
    lid_obj = bpy.data.objects.get("Pixy_Eyelids")

    poses = [
        ("panel_1_welcome.png", {"mouth_welcome": 1.0}, {}),
        ("panel_2_viseme_aa.png", {"viseme_aa": 1.0}, {"wide_alert": 0.75}),
        ("panel_3_viseme_oh.png", {"viseme_oh": 1.0}, {"flirty_smize": 0.85}),
        ("panel_4_closed_blink.png", {}, {"blink": 1.0}),
    ]

    for fname, mouth_w, lid_w in poses:
        for mo in mouth_objs:
            if mo and mo.data.shape_keys:
                for kb in mo.data.shape_keys.key_blocks:
                    if kb.name != "Basis":
                        kb.value = mouth_w.get(kb.name, 0.0)
        if lid_obj and lid_obj.data.shape_keys:
            for kb in lid_obj.data.shape_keys.key_blocks:
                if kb.name != "Basis":
                    kb.value = lid_w.get(kb.name, 0.0)

        scene.render.filepath = os.path.join(PANEL_DIR, fname)
        bpy.ops.render.render(write_still=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=SRC_GLB)

    rig_obj = bpy.data.objects["Pixy_Rig"]
    body_obj = bpy.data.objects["Pixy_Body"]

    # 1) Smooth body mouth pit & eye socket rim ripples
    smooth_body_face(body_obj)

    # 2) Rebuild real 3D glossy sculpted curved eyelids with 11 shape keys
    rebuild_eyelids_mesh(rig_obj, n_cols=24)

    # 3) Rebuild video-proportioned plump lips, black cavity, shadow tongue, pearly upper teeth
    replace_mesh_with_shape_keys(
        bpy.data.objects["Pixy_Lips"],
        body_obj,
        lambda b, s: build_lips_positions(b, s, 64, 14),
        lambda b: topo_lips(b, 64, 14),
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
        lambda b, s: build_teeth_positions(b, s, 20, 5),
        lambda b: topo_teeth(b, 20, 5),
    )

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
    print(f"Successfully exported video-matched face GLB -> {GLB_PATH}")

    import sys
    if "--skip-render" not in sys.argv:
        render_4_poses()


if __name__ == "__main__":
    main()
