"""
update_pixy_hands.py — Blender 5.2+
─────────────────────────────────────────────────────────────────────
Replaces Pixy's bulky flat paddle hands with sleek, plump Pixar/chibi 4-digit hands
(rounded opposing thumb + 3 cute tapered curved fingers) matching the reference video,
welded seamlessly at the wrist with zero cuff/ridge seam while gently slenderizing the
outer forearms and preserving every face/mouth morph key, bone transform, and material.

Also renders `pixy_hands_closeup.png` and `pixy_poses_sheet.png` for visual verification.
"""

import bpy
import bmesh
import math
from mathutils import Euler, Vector

SRC_GLB = r"C:/Users/USHARANI/.gemini/antigravity/brain/30ef8ce6-84a9-4192-98d9-e5d1cd64d8fa/scratch/pixy-studio.pre-hands.backup.glb"
GLB_PATH = r"c:\Users\USHARANI\Downloads\pixenox-main\public\models\pixy-studio.glb"
CLOSEUP_PNG = r"C:/Users/USHARANI/.gemini/antigravity/brain/30ef8ce6-84a9-4192-98d9-e5d1cd64d8fa/scratch/pixy_hands_closeup.png"
POSES_PNG = r"C:/Users/USHARANI/.gemini/antigravity/brain/30ef8ce6-84a9-4192-98d9-e5d1cd64d8fa/scratch/pixy_poses_sheet.png"

WRIST_S = 0.066  # Distance along axis from Forearm_L/R head where sculpted palm starts


def clamp(v, lo, hi):
    return max(lo, min(hi, v))


def smoothstep(edge0, edge1, x):
    t = clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def add_chain_balls(mball_data, wrist_pos, e_along, e_palm, e_up, pts_uvwr, stiffness=1.2):
    """Add tightly interpolated metaball spheres along a polyline of (u, v, w, r)."""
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
    """
    Build a smooth, plump Pixar-style 4-digit chibi left hand (opposing thumb + 3
    softly rounded fingers with clean gentle separation matching the reference video),
    with a flush open wrist collar ready to bridge cleanly onto the trimmed forearm.
    """
    mball = bpy.data.metaballs.new("PixyHandMeta")
    mball.resolution = 0.0019
    mball.render_resolution = 0.0019
    mball.threshold = 0.60

    # 1) Smooth continuous wrist-to-palm base (extends behind u=0 so slicing at u=0.005 gives a clean circular wrist rim!)
    add_chain_balls(
        mball,
        wrist_pos,
        e_along,
        e_palm,
        e_up,
        [
            (-0.010, 0.000, 0.000, 0.0238),
            (0.004, 0.0005, 0.000, 0.0235),
            (0.016, 0.0014, 0.000, 0.0230),
        ],
        stiffness=1.35,
    )

    # 2) Plump compact chibi palm (~0.046m wide, softly cupped toward +v palm side)
    palm_rows = [
        (0.020, 0.0020, 0.0090, 0.0192),
        (0.020, 0.0012, 0.0000, 0.0202),
        (0.020, 0.0020, -0.0090, 0.0188),
        (0.032, 0.0032, 0.0120, 0.0176),
        (0.033, 0.0015, 0.0000, 0.0188),
        (0.032, 0.0032, -0.0120, 0.0172),
        (0.040, 0.0038, 0.0132, 0.0152),
        (0.041, 0.0024, 0.0000, 0.0160),
        (0.040, 0.0038, -0.0132, 0.0148),
    ]
    for u, v, w, r in palm_rows:
        elem = mball.elements.new(type='BALL')
        elem.co = wrist_pos + e_along * u + e_palm * v + e_up * w
        elem.radius = r
        elem.stiffness = 1.25

    # 3) Plump cute opposing Thumb (+w radial side, angled softly forward toward palm)
    add_chain_balls(
        mball,
        wrist_pos,
        e_along,
        e_palm,
        e_up,
        [
            (0.019, 0.006, 0.015, 0.0140),
            (0.030, 0.012, 0.023, 0.0128),
            (0.040, 0.017, 0.028, 0.0115),
            (0.048, 0.020, 0.030, 0.0102),
        ],
        stiffness=1.18,
    )

    # 4) Three plump, cute, gently curled chibi fingers (clean rounded separation, zero spidery gap!)
    # Index (+w)
    add_chain_balls(
        mball,
        wrist_pos,
        e_along,
        e_palm,
        e_up,
        [
            (0.041, 0.003, 0.0152, 0.0122),
            (0.053, 0.007, 0.0168, 0.0114),
            (0.063, 0.013, 0.0176, 0.0104),
            (0.071, 0.019, 0.0178, 0.0095),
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
            (0.043, 0.002, 0.0000, 0.0125),
            (0.056, 0.006, 0.0000, 0.0116),
            (0.067, 0.013, 0.0000, 0.0106),
            (0.076, 0.020, 0.0000, 0.0097),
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
            (0.040, 0.003, -0.0152, 0.0118),
            (0.051, 0.007, -0.0168, 0.0110),
            (0.060, 0.013, -0.0176, 0.0102),
            (0.067, 0.019, -0.0178, 0.0093),
        ],
        stiffness=1.08,
    )

    mball_obj = bpy.data.objects.new("PixyHandMetaObj", mball)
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

    # Smooth & decimate cleanly to ~2,200 triangles
    smooth_mod = hand_obj.modifiers.new(name="SmoothHand", type='SMOOTH')
    smooth_mod.factor = 0.35
    smooth_mod.iterations = 3
    bpy.ops.object.modifier_apply(modifier=smooth_mod.name)

    tri_count = len(hand_obj.data.polygons)
    if tri_count > 2300:
        dec_mod = hand_obj.modifiers.new(name="DecimateHand", type='DECIMATE')
        dec_mod.ratio = 2100.0 / tri_count
        bpy.ops.object.modifier_apply(modifier=dec_mod.name)

    # Slice off back of wrist collar (u < 0.005) so hand ends in a crisp open circular wrist loop!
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


def sculpt_and_attach_hands():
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

    # Step A: Smooth continuous slenderizing of outer arms + clean trim at WRIST_S (zero sleeve ridge!)
    bm = bmesh.new()
    bm.from_mesh(body_obj.data)
    bm.verts.ensure_lookup_table()
    deform_layer = bm.verts.layers.deform.active

    vg_idx_to_name = {g.index: g.name for g in body_obj.vertex_groups}
    arm_l_groups = {"UpperArm_L", "Forearm_L", "Hand_L"}
    arm_r_groups = {"UpperArm_R", "Forearm_R", "Hand_R"}

    to_delete = []
    for v in bm.verts:
        if abs(v.co.x) <= 0.125:
            continue

        dvert = v[deform_layer] if deform_layer else {}
        w_l = sum(dvert[k] for k in dvert.keys() if vg_idx_to_name.get(k) in arm_l_groups)
        w_r = sum(dvert[k] for k in dvert.keys() if vg_idx_to_name.get(k) in arm_r_groups)

        if w_l > 0.45 and v.co.x > 0.125:
            rel = v.co - fa_l_head
            s = rel.dot(axis_l)
            if s > WRIST_S and v.co.x > 0.230:
                to_delete.append(v)
                continue
            # Continuous gentle taper along arm to r ≈ 0.023 matching wrist collar
            t_arm = smoothstep(0.125, 0.255, v.co.x)
            scale_r = 1.0 - 0.14 * t_arm
            proj = fa_l_head + axis_l * s
            v.co = proj + (v.co - proj) * scale_r

        elif w_r > 0.45 and v.co.x < -0.125:
            rel = v.co - fa_r_head
            s = rel.dot(axis_r)
            if s > WRIST_S and v.co.x < -0.230:
                to_delete.append(v)
                continue
            t_arm = smoothstep(0.125, 0.255, -v.co.x)
            scale_r = 1.0 - 0.14 * t_arm
            proj = fa_r_head + axis_r * s
            v.co = proj + (v.co - proj) * scale_r

    print(f"Deleting {len(to_delete)} old bulky mitten vertices...")
    bmesh.ops.delete(bm, geom=to_delete, context='VERTS')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(body_obj.data)
    bm.free()
    body_obj.data.update()

    # Step B: Build sculpted chibi left hand & mirrored right hand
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

    # Step C: Assign smooth normalized vertex-group skinning before joining
    for side, h_obj, w_pos, ax in (
        ("L", hand_l_obj, wrist_pos_l, axis_l),
        ("R", hand_r_obj, wrist_pos_r, axis_r),
    ):
        fa_vg = h_obj.vertex_groups.new(name=f"Forearm_{side}")
        hd_vg = h_obj.vertex_groups.new(name=f"Hand_{side}")
        for v in h_obj.data.vertices:
            u = (v.co - w_pos).dot(ax)
            t_w = smoothstep(0.004, 0.026, u)
            w_hd = clamp(0.15 + 0.85 * t_w, 0.0, 1.0)
            w_fa = 1.0 - w_hd
            if w_fa > 0.0001:
                fa_vg.add([v.index], w_fa, 'REPLACE')
            if w_hd > 0.0001:
                hd_vg.add([v.index], w_hd, 'REPLACE')

    # Join hands into Pixy_Body
    bpy.ops.object.select_all(action='DESELECT')
    hand_l_obj.select_set(True)
    hand_r_obj.select_set(True)
    body_obj.select_set(True)
    bpy.context.view_layer.objects.active = body_obj
    bpy.ops.object.join()

    # Step D: Bridge open wrist loops on both Left & Right sides -> 100% continuous seamless mesh!
    bm = bmesh.new()
    bm.from_mesh(body_obj.data)
    bm.edges.ensure_lookup_table()
    deform_layer = bm.verts.layers.deform.active

    for side, x_min, x_max, w_pos, ax in (
        ("L", 0.22, 0.30, wrist_pos_l, axis_l),
        ("R", -0.30, -0.22, wrist_pos_r, axis_r),
    ):
        wrist_boundary = [
            e for e in bm.edges
            if e.is_boundary and x_min <= e.verts[0].co.x <= x_max
        ]
        print(f"Wrist {side} boundary edges to bridge: {len(wrist_boundary)}")
        if len(wrist_boundary) >= 6:
            res = bmesh.ops.bridge_loops(bm, edges=wrist_boundary)
            # Identify ring vertices around wrist boundary for local smoothing & seamless weight blend
            fa_idx = body_obj.vertex_groups[f"Forearm_{side}"].index
            hd_idx = body_obj.vertex_groups[f"Hand_{side}"].index
            seam_verts = set()
            for v in bm.verts:
                rel = v.co - w_pos
                u = rel.dot(ax)
                rad = (rel - ax * u).length
                if abs(u - 0.002) < 0.012 and rad < 0.045 and ((v.co.x > 0) == (side == "L")):
                    seam_verts.add(v)
            for _ in range(3):
                bmesh.ops.smooth_vert(bm, verts=list(seam_verts), factor=0.45, use_axis_x=True, use_axis_y=True, use_axis_z=True)
            for v in seam_verts:
                u = (v.co - w_pos).dot(ax)
                t_w = smoothstep(-0.008, 0.022, u)
                dvert = v[deform_layer]
                dvert.clear()
                if 1.0 - t_w > 0.001:
                    dvert[fa_idx] = 1.0 - t_w
                if t_w > 0.001:
                    dvert[hd_idx] = t_w

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(body_obj.data)
    bm.free()

    for p in body_obj.data.polygons:
        p.use_smooth = True
    bpy.ops.object.vertex_group_normalize_all(lock_active=False)
    body_obj.data.update()

    bpy.ops.object.select_all(action='DESELECT')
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
    print(f"Exported seamless sculpted-hands GLB -> {GLB_PATH}")
    return body_obj, rig_obj


def setup_studio_render_scene(res_x=960, res_y=540):
    scene = bpy.context.scene
    if "BLENDER_EEVEE_NEXT" in [e.identifier for e in scene.render.bl_rna.properties["engine"].enum_items]:
        scene.render.engine = "BLENDER_EEVEE_NEXT"
    elif "BLENDER_EEVEE" in [e.identifier for e in scene.render.bl_rna.properties["engine"].enum_items]:
        scene.render.engine = "BLENDER_EEVEE"

    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100

    # Hide runtime-superseded helper meshes during preview render (does NOT affect already-exported GLB!)
    for obj in bpy.data.objects:
        if any(k in obj.name for k in ("Pixy_Brows", "Pixy_Eyelids", "Pixy_Iris", "Pixy_Catchlight", "Pixy_Teeth")):
            obj.hide_render = True

    world = bpy.data.worlds.new("PixyStudioWorld")
    scene.world = world
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.045, 0.018, 0.085, 1.0)
        bg.inputs[1].default_value = 1.2

    def add_area(name, loc, rot_deg, energy, color, size=2.5):
        ldata = bpy.data.lights.new(name=name, type='AREA')
        ldata.energy = energy
        ldata.color = color
        ldata.size = size
        lobj = bpy.data.objects.new(name, ldata)
        lobj.location = loc
        lobj.rotation_euler = Euler(tuple(math.radians(a) for a in rot_deg), 'XYZ')
        bpy.context.collection.objects.link(lobj)

    add_area("KeyLight", (0.6, -2.6, 1.4), (62, 0, 12), 185, (0.94, 0.90, 1.0), 2.4)
    add_area("LeftRim", (-1.8, 0.4, 0.5), (78, 0, -108), 250, (0.85, 0.65, 1.0), 2.0)
    add_area("RightRim", (1.8, 0.4, 0.5), (78, 0, 108), 270, (0.72, 0.35, 1.0), 2.0)
    add_area("UnderGlow", (0.0, -0.8, -1.1), (-145, 0, 0), 95, (0.58, 0.22, 0.95), 2.2)

    body_obj = bpy.data.objects.get("Pixy_Body")
    if body_obj and body_obj.data.materials:
        mat = body_obj.data.materials[0]
        bsdf = mat.node_tree.nodes.get("Principled BSDF")
        if bsdf:
            bsdf.inputs["Base Color"].default_value = (0.025, 0.012, 0.045, 1.0)
            if "Roughness" in bsdf.inputs:
                bsdf.inputs["Roughness"].default_value = 0.20
            if "Coat Weight" in bsdf.inputs:
                bsdf.inputs["Coat Weight"].default_value = 0.85
            if "Coat Roughness" in bsdf.inputs:
                bsdf.inputs["Coat Roughness"].default_value = 0.14

    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_data.lens = 45
    cam_obj = bpy.data.objects.new("PreviewCam", cam_data)
    cam_obj.location = (0.0, -1.85, -0.04)
    cam_obj.rotation_euler = Euler((math.radians(90), 0.0, 0.0), 'XYZ')
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj
    return cam_obj


def set_arm_pose(rig_obj, bone_deltas):
    """Exact replica of Three.js PixyStudioStage applyParentSpaceDelta & applyCharSpaceChildDelta."""
    # Convert Three.js Euler(pitchX, yawY, rollZ, 'YXZ') in character space (+X right, +Y up, +Z front)
    # into Blender armature space (+X right, -Y front, +Z up)
    for pbone in rig_obj.pose.bones:
        pbone.rotation_mode = 'QUATERNION'
        pbone.rotation_quaternion = (1.0, 0.0, 0.0, 0.0)

    def three_euler_to_bl_quat(px, py, pz):
        # Three.js YXZ extrinsic = Euler((px, py, pz), 'YXZ') in (+X, +Y, +Z)
        # Map Three axes -> Blender: x->x, y->z, z->-y
        q_t = Euler((px, py, pz), 'YXZ').to_quaternion()
        # Basis change matrix M where M * v_three = v_bl -> (x, -z, y)
        return type(q_t)((q_t.w, q_t.x, -q_t.z, q_t.y))

    for bname in ("UpperArm_L", "Forearm_L", "Hand_L", "UpperArm_R", "Forearm_R", "Hand_R"):
        if bname not in bone_deltas:
            continue
        pb = rig_obj.pose.bones.get(bname)
        if not pb:
            continue
        px, py, pz = bone_deltas[bname]
        q_delta_char = three_euler_to_bl_quat(px, py, pz)
        # Since all bones descend from Spine (rest identity in char space), apply in char space:
        rq = pb.bone.matrix_local.to_quaternion()
        pb.rotation_quaternion = rq.inverted() @ q_delta_char @ rq


def render_verifications(rig_obj):
    cam = setup_studio_render_scene(960, 640)

    # 1) Video 00:00 frame: Right hand raised in friendly wave + Left arm relaxed smoothly down at side!
    set_arm_pose(rig_obj, {
        "UpperArm_R": (0.04, 0.34, 0.34),
        "Forearm_R": (-0.28, 0.24, -0.78),
        "Hand_R": (-0.18, 0.22, -0.10),
        "UpperArm_L": (0.04, -0.10, -0.68),
        "Forearm_L": (0.06, -0.20, 0.18),
        "Hand_L": (0.04, -0.10, 0.08),
    })
    bpy.context.view_layer.update()
    cam.location = (0.0, -1.75, -0.05)
    bpy.context.scene.render.filepath = CLOSEUP_PNG
    bpy.ops.render.render(write_still=True)

    # 2) Video 00:05 frame: Tucked elbows + both cupped hands offered warmly forward!
    set_arm_pose(rig_obj, {
        "UpperArm_L": (0.14, -0.26, -0.50),
        "Forearm_L": (0.18, -0.58, 0.86),
        "Hand_L": (0.28, -0.22, 0.16),
        "UpperArm_R": (0.14, 0.26, 0.50),
        "Forearm_R": (0.18, 0.58, -0.86),
        "Hand_R": (0.28, 0.22, -0.16),
    })
    bpy.context.view_layer.update()
    cam.location = (0.0, -1.45, -0.16)
    bpy.context.scene.render.filepath = POSES_PNG
    bpy.ops.render.render(write_still=True)


def main():
    _, rig_obj = sculpt_and_attach_hands()
    render_verifications(rig_obj)


if __name__ == "__main__":
    main()
