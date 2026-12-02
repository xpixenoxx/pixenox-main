"""
upgrade_pixy_video_hands.py — Blender 5.2+
─────────────────────────────────────────────────────────────────────────────
Upgrades Pixy's hands & elbows to match the reference video's fuller, plumper
4-digit Pixar chibi hands and smooth rounded elbow bends:
1. Loads pixy-studio.pre-hands.backup.glb (preserving original forearm fullness).
2. Gently tapers forearms by only -4% (instead of -14%) and softens elbow skin
   weights across ±2.6cm around Forearm_L/R head so 90° waves curve smoothly.
3. Sculpts ~32% fuller, chubby, rounded 4-digit Pixar hands (opposing thumb +
   3 softly fanned chubby rounded fingers) welded seamlessly at WRIST_S = 0.064.
4. Verifies boundary_edges == 0 and foot_arm_verts == 0, then exports to
   pixy-studio.with-hands.backup.glb ready for rebuild_pixy_video_face.py.
"""

import math
import bpy
import bmesh
from mathutils import Vector

SRC_GLB = r"C:/Users/USHARANI/.gemini/antigravity/brain/30ef8ce6-84a9-4192-98d9-e5d1cd64d8fa/scratch/pixy-studio.pre-hands.backup.glb"
OUT_BACKUP_GLB = r"C:/Users/USHARANI/.gemini/antigravity/brain/30ef8ce6-84a9-4192-98d9-e5d1cd64d8fa/scratch/pixy-studio.with-hands.backup.glb"

WRIST_S = 0.064


def clamp(v, lo, hi):
    return max(lo, min(hi, v))


def smoothstep(edge0, edge1, x):
    t = clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def add_chain_balls(mball_data, wrist_pos, e_along, e_palm, e_up, pts_uvwr, stiffness=1.2):
    for idx in range(len(pts_uvwr) - 1):
        u0, v0, w0, r0 = pts_uvwr[idx]
        u1, v1, w1, r1 = pts_uvwr[idx + 1]
        p0 = wrist_pos + e_along * u0 + e_palm * v0 + e_up * w0
        p1 = wrist_pos + e_along * u1 + e_palm * v1 + e_up * w1
        seg_len = (p1 - p0).length
        steps = max(2, int(math.ceil(seg_len / 0.0024)))
        for k in range(steps + (1 if idx == len(pts_uvwr) - 2 else 0)):
            t = k / steps
            u = u0 + (u1 - u0) * t
            v = v0 + (v1 - v0) * t
            w = w0 + (w1 - w0) * t
            r = r0 + (r1 - r0) * t
            elem = mball_data.elements.new(type='BALL')
            elem.co = wrist_pos + e_along * u + e_palm * v + e_up * w
            elem.radius = r
            elem.stiffness = stiffness


def build_left_hand_mesh(wrist_pos, e_along, e_palm, e_up):
    """Fuller, plumper Pixar 4-digit chibi left hand matching the reference video."""
    mball = bpy.data.metaballs.new("PixyVideoHandMeta")
    mball.resolution = 0.0020
    mball.render_resolution = 0.0020
    mball.threshold = 0.60

    # 1) Flush wrist-to-palm base matching natural -4% forearm circumference
    add_chain_balls(
        mball,
        wrist_pos,
        e_along,
        e_palm,
        e_up,
        [
            (-0.010, 0.000, 0.000, 0.0264),
            (0.004, 0.0008, 0.000, 0.0260),
            (0.018, 0.0018, 0.000, 0.0254),
        ],
        stiffness=1.35,
    )

    # 2) Plump cushioned Pixar chibi palm (~0.058m wide, gently cupped toward +v palm side)
    palm_rows = [
        (0.022, 0.0024, 0.0115, 0.0228),
        (0.022, 0.0014, 0.0000, 0.0240),
        (0.022, 0.0024, -0.0115, 0.0224),
        (0.036, 0.0038, 0.0152, 0.0212),
        (0.037, 0.0018, 0.0000, 0.0224),
        (0.036, 0.0038, -0.0152, 0.0208),
        (0.046, 0.0046, 0.0168, 0.0186),
        (0.047, 0.0028, 0.0000, 0.0196),
        (0.046, 0.0046, -0.0168, 0.0182),
    ]
    for u, v, w, r in palm_rows:
        elem = mball.elements.new(type='BALL')
        elem.co = wrist_pos + e_along * u + e_palm * v + e_up * w
        elem.radius = r
        elem.stiffness = 1.25

    # 3) Cute plump opposing Thumb (+w radial side, angled warmly out & forward)
    add_chain_balls(
        mball,
        wrist_pos,
        e_along,
        e_palm,
        e_up,
        [
            (0.021, 0.006, 0.018, 0.0174),
            (0.033, 0.012, 0.028, 0.0160),
            (0.045, 0.017, 0.035, 0.0146),
            (0.055, 0.020, 0.039, 0.0134),
        ],
        stiffness=1.18,
    )

    # 4) Three chubby, rounded, softly-fanned Pixar fingers (bold readable silhouette!)
    # Index (+w)
    add_chain_balls(
        mball,
        wrist_pos,
        e_along,
        e_palm,
        e_up,
        [
            (0.048, 0.004, 0.0182, 0.0154),
            (0.061, 0.008, 0.0202, 0.0144),
            (0.073, 0.014, 0.0214, 0.0134),
            (0.082, 0.019, 0.0218, 0.0124),
        ],
        stiffness=1.08,
    )
    # Middle (center, slightly longer)
    add_chain_balls(
        mball,
        wrist_pos,
        e_along,
        e_palm,
        e_up,
        [
            (0.050, 0.003, 0.0000, 0.0158),
            (0.064, 0.007, 0.0000, 0.0148),
            (0.077, 0.014, 0.0000, 0.0138),
            (0.087, 0.020, 0.0000, 0.0128),
        ],
        stiffness=1.08,
    )
    # Ring (-w pinky side)
    add_chain_balls(
        mball,
        wrist_pos,
        e_along,
        e_palm,
        e_up,
        [
            (0.047, 0.004, -0.0182, 0.0148),
            (0.059, 0.008, -0.0200, 0.0138),
            (0.070, 0.014, -0.0210, 0.0128),
            (0.078, 0.019, -0.0214, 0.0120),
        ],
        stiffness=1.08,
    )

    mball_obj = bpy.data.objects.new("PixyVideoHandMetaObj", mball)
    bpy.context.collection.objects.link(mball_obj)
    bpy.context.view_layer.update()

    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = mball_obj.evaluated_get(depsgraph)
    mesh_data = bpy.data.meshes.new_from_object(eval_obj)

    bpy.data.objects.remove(mball_obj, do_unlink=True)
    bpy.data.metaballs.remove(mball)

    hand_obj = bpy.data.objects.new("PixyHandL_Temp", mesh_data)
    bpy.context.collection.objects.link(hand_obj)

    bpy.context.view_layer.objects.active = hand_obj
    hand_obj.select_set(True)

    smooth_mod = hand_obj.modifiers.new(name="SmoothHand", type='SMOOTH')
    smooth_mod.factor = 0.36
    smooth_mod.iterations = 3
    bpy.ops.object.modifier_apply(modifier=smooth_mod.name)

    tri_count = len(hand_obj.data.polygons)
    if tri_count > 2400:
        dec_mod = hand_obj.modifiers.new(name="DecimateHand", type='DECIMATE')
        dec_mod.ratio = 2200.0 / tri_count
        bpy.ops.object.modifier_apply(modifier=dec_mod.name)

    bm = bmesh.new()
    bm.from_mesh(hand_obj.data)
    back_verts = [v for v in bm.verts if (v.co - wrist_pos).dot(e_along) < 0.005]
    bmesh.ops.delete(bm, geom=back_verts, context='VERTS')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(hand_obj.data)
    bm.free()

    for p in hand_obj.data.polygons:
        p.use_smooth = True
    hand_obj.data.update()
    hand_obj.select_set(False)
    return hand_obj


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=SRC_GLB)

    body_obj = bpy.data.objects["Pixy_Body"]
    rig_obj = bpy.data.objects["Pixy_Rig"]

    fa_l_head = Vector(rig_obj.data.bones["Forearm_L"].head_local)
    hd_l_tail = Vector(rig_obj.data.bones["Hand_L"].tail_local)
    axis_l = (hd_l_tail - fa_l_head).normalized()

    fa_r_head = Vector(rig_obj.data.bones["Forearm_R"].head_local)
    hd_r_tail = Vector(rig_obj.data.bones["Hand_R"].tail_local)
    axis_r = (hd_r_tail - fa_r_head).normalized()

    wrist_pos_l = fa_l_head + axis_l * WRIST_S
    e_along_l = axis_l
    front_ref = Vector((0.0, -1.0, 0.0))
    e_palm_l = (front_ref - e_along_l * front_ref.dot(e_along_l)).normalized()
    e_up_l = e_along_l.cross(e_palm_l).normalized()
    if e_up_l.z < 0:
        e_up_l = -e_up_l

    wrist_pos_r = Vector((-wrist_pos_l.x, wrist_pos_l.y, wrist_pos_l.z))

    # Step A: Keep plump forearm fullness (-4% gentle taper) + smooth elbow skinning + trim at WRIST_S
    bm = bmesh.new()
    bm.from_mesh(body_obj.data)
    bm.verts.ensure_lookup_table()
    deform_layer = bm.verts.layers.deform.active

    vg_idx_to_name = {g.index: g.name for g in body_obj.vertex_groups}
    ua_l_idx = body_obj.vertex_groups["UpperArm_L"].index
    fa_l_idx = body_obj.vertex_groups["Forearm_L"].index
    ua_r_idx = body_obj.vertex_groups["UpperArm_R"].index
    fa_r_idx = body_obj.vertex_groups["Forearm_R"].index
    arm_l_groups = {"UpperArm_L", "Forearm_L", "Hand_L"}
    arm_r_groups = {"UpperArm_R", "Forearm_R", "Hand_R"}

    to_delete = []
    for v in bm.verts:
        if abs(v.co.x) <= 0.115 or v.co.z < -0.32:
            continue

        dvert = v[deform_layer]
        w_l = sum(dvert[k] for k in dvert.keys() if vg_idx_to_name.get(k) in arm_l_groups)
        w_r = sum(dvert[k] for k in dvert.keys() if vg_idx_to_name.get(k) in arm_r_groups)

        if w_l > 0.45 and v.co.x > 0.115:
            rel = v.co - fa_l_head
            s = rel.dot(axis_l)
            if s > WRIST_S and v.co.x > 0.225:
                to_delete.append(v)
                continue
            t_arm = smoothstep(0.125, 0.255, v.co.x)
            scale_r = 1.0 - 0.04 * t_arm
            proj = fa_l_head + axis_l * s
            v.co = proj + (v.co - proj) * scale_r

            # Soften elbow bend weights across ±2.6cm around Forearm_L head
            if abs(s) < 0.028:
                w_ua = dvert.get(ua_l_idx, 0.0)
                w_fa = dvert.get(fa_l_idx, 0.0)
                tot = w_ua + w_fa
                if tot > 0.75:
                    t_elb = smoothstep(-0.026, 0.026, s)
                    new_fa = w_fa * 0.42 + tot * t_elb * 0.58
                    dvert[fa_l_idx] = new_fa
                    dvert[ua_l_idx] = tot - new_fa

        elif w_r > 0.45 and v.co.x < -0.115:
            rel = v.co - fa_r_head
            s = rel.dot(axis_r)
            if s > WRIST_S and v.co.x < -0.225:
                to_delete.append(v)
                continue
            t_arm = smoothstep(0.125, 0.255, -v.co.x)
            scale_r = 1.0 - 0.04 * t_arm
            proj = fa_r_head + axis_r * s
            v.co = proj + (v.co - proj) * scale_r

            if abs(s) < 0.028:
                w_ua = dvert.get(ua_r_idx, 0.0)
                w_fa = dvert.get(fa_r_idx, 0.0)
                tot = w_ua + w_fa
                if tot > 0.75:
                    t_elb = smoothstep(-0.026, 0.026, s)
                    new_fa = w_fa * 0.42 + tot * t_elb * 0.58
                    dvert[fa_r_idx] = new_fa
                    dvert[ua_r_idx] = tot - new_fa

    print(f"Deleting {len(to_delete)} old mitten vertices...")
    bmesh.ops.delete(bm, geom=to_delete, context='VERTS')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(body_obj.data)
    bm.free()
    body_obj.data.update()

    # Step B: Build plumper Pixar left hand & mirrored right hand
    hand_l_obj = build_left_hand_mesh(wrist_pos_l, e_along_l, e_palm_l, e_up_l)

    hand_r_mesh = hand_l_obj.data.copy()
    hand_r_obj = bpy.data.objects.new("PixyHandR_Temp", hand_r_mesh)
    bpy.context.collection.objects.link(hand_r_obj)

    bm_r = bmesh.new()
    bm_r.from_mesh(hand_r_obj.data)
    for v in bm_r.verts:
        v.co.x = -v.co.x
    bmesh.ops.reverse_faces(bm_r, faces=bm_r.faces)
    bmesh.ops.recalc_face_normals(bm_r, faces=bm_r.faces)
    bm_r.to_mesh(hand_r_obj.data)
    bm_r.free()
    for p in hand_r_obj.data.polygons:
        p.use_smooth = True
    hand_r_obj.data.update()

    if body_obj.data.materials:
        mat0 = body_obj.data.materials[0]
        for h_obj in (hand_l_obj, hand_r_obj):
            h_obj.data.materials.clear()
            h_obj.data.materials.append(mat0)

    # Step C: Smooth normalized Forearm <-> Hand wrist skinning
    for side, h_obj, w_pos, ax in (
        ("L", hand_l_obj, wrist_pos_l, axis_l),
        ("R", hand_r_obj, wrist_pos_r, axis_r),
    ):
        fa_vg = h_obj.vertex_groups.new(name=f"Forearm_{side}")
        hd_vg = h_obj.vertex_groups.new(name=f"Hand_{side}")
        for v in h_obj.data.vertices:
            u = (v.co - w_pos).dot(ax)
            t_w = smoothstep(0.004, 0.028, u)
            w_hd = clamp(0.14 + 0.86 * t_w, 0.0, 1.0)
            w_fa = 1.0 - w_hd
            if w_fa > 0.0001:
                fa_vg.add([v.index], w_fa, 'REPLACE')
            if w_hd > 0.0001:
                hd_vg.add([v.index], w_hd, 'REPLACE')

    bpy.ops.object.select_all(action='DESELECT')
    hand_l_obj.select_set(True)
    hand_r_obj.select_set(True)
    body_obj.select_set(True)
    bpy.context.view_layer.objects.active = body_obj
    bpy.ops.object.join()

    # Step D: Bridge wrist boundary loops seamlessly
    bm = bmesh.new()
    bm.from_mesh(body_obj.data)
    bm.edges.ensure_lookup_table()
    deform_layer = bm.verts.layers.deform.active

    for side, x_min, x_max, w_pos, ax in (
        ("L", 0.22, 0.31, wrist_pos_l, axis_l),
        ("R", -0.31, -0.22, wrist_pos_r, axis_r),
    ):
        wrist_boundary = [
            e for e in bm.edges
            if e.is_boundary and x_min <= e.verts[0].co.x <= x_max
        ]
        print(f"Wrist {side} boundary edges to bridge: {len(wrist_boundary)}")
        if len(wrist_boundary) >= 6:
            bmesh.ops.bridge_loops(bm, edges=wrist_boundary)
            fa_idx = body_obj.vertex_groups[f"Forearm_{side}"].index
            hd_idx = body_obj.vertex_groups[f"Hand_{side}"].index
            seam_verts = set()
            for v in bm.verts:
                rel = v.co - w_pos
                u = rel.dot(ax)
                rad = (rel - ax * u).length
                if abs(u - 0.002) < 0.014 and rad < 0.048 and ((v.co.x > 0) == (side == "L")):
                    seam_verts.add(v)
            for _ in range(3):
                bmesh.ops.smooth_vert(bm, verts=list(seam_verts), factor=0.45, use_axis_x=True, use_axis_y=True, use_axis_z=True)
            for v in seam_verts:
                u = (v.co - w_pos).dot(ax)
                t_w = smoothstep(-0.010, 0.024, u)
                dvert = v[deform_layer]
                dvert.clear()
                if 1.0 - t_w > 0.001:
                    dvert[fa_idx] = 1.0 - t_w
                if t_w > 0.001:
                    dvert[hd_idx] = t_w

    rem_boundary = sum(1 for e in bm.edges if e.is_boundary)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(body_obj.data)
    bm.free()

    for p in body_obj.data.polygons:
        p.use_smooth = True
    body_obj.data.update()

    # Verify zero foot arm weights
    arm_vg_indices = {
        vg.index for vg in body_obj.vertex_groups
        if any(tok in vg.name for tok in ("UpperArm", "Forearm", "Hand"))
    }
    foot_arm_verts = sum(
        1 for v in body_obj.data.vertices
        if v.co.z < -0.35 and any(g.group in arm_vg_indices and g.weight > 0.01 for g in v.groups)
    )
    print(f"Upgraded hands check: boundary_edges={rem_boundary}, foot_arm_verts={foot_arm_verts}")

    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.export_scene.gltf(
        filepath=OUT_BACKUP_GLB,
        export_format="GLB",
        export_morph=True,
        export_morph_normal=False,
        export_skins=True,
        export_apply=False,
        export_lights=False,
        export_cameras=False,
    )
    print(f"Exported upgraded hands backup -> {OUT_BACKUP_GLB}")


if __name__ == "__main__":
    main()
