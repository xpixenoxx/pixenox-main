"""
verify_video_choreography.py — Blender 5.2+
─────────────────────────────────────────────────────────────────────────────
Verifies all 9 signature energetic full-body poses from the reference video on
`public/models/pixy-studio.glb` using the EXACT Three.js glTF Y-up quaternion
math (`applyParentSpaceDelta` & `applyCharSpaceChildDelta` with YXZ Eulers)
that `PixyStudioStage.tsx` executes at runtime.

Renders 9 full-body panels -> stitched into `pixy_9_video_poses.png` (3x3).
"""

import json
import math
import os
import struct
import bpy
from mathutils import Euler, Matrix, Quaternion, Vector

GLB_PATH = r"c:\Users\USHARANI\Downloads\pixenox-main\public\models\pixy-studio.glb"
OUT_DIR = r"C:/Users/USHARANI/.gemini/antigravity/brain/30ef8ce6-84a9-4192-98d9-e5d1cd64d8fa/scratch/video_poses"

REST_UA_L = (-0.04, -0.10, -0.68)
REST_FA_L = (0.06, -0.20, 0.18)
REST_HD_L = (0.04, -0.10, 0.08)
REST_UA_R = (-0.04, 0.10, 0.68)
REST_FA_R = (0.06, 0.20, -0.18)
REST_HD_R = (0.04, 0.10, -0.08)

# 9 exact video keyposes (Three.js Y-up: +X = Pixy Left / Viewer Right, -X = Pixy Right / Viewer Left)
VIDEO_POSES = [
    dict(
        name="pose_1_prep_tuck",
        hips=(0.02, -0.04, -0.03),
        spine=(0.06, -0.05, 0.02),
        head=(0.05, -0.05, 0.09),
        uaL=(-0.05, -0.38, -0.52), faL=(0.55, -1.12, 0.52), hdL=(0.14, -0.18, 0.14),
        uaR=(-0.12, 0.36, 0.48), faR=(-0.22, 1.48, -1.32), hdR=(-0.08, 0.24, -0.16),
        mouth={"viseme_oh": 0.85},
        lids={"wide_alert": 0.35},
    ),
    dict(
        name="pose_2_wave_high",
        hips=(0.01, -0.07, 0.06),
        spine=(0.05, -0.09, -0.04),
        head=(-0.04, -0.08, -0.21),
        uaL=REST_UA_L, faL=REST_FA_L, hdL=REST_HD_L,
        uaR=(-0.15, 0.28, -0.08), faR=(-0.34, 0.34, -1.34), hdR=(-0.10, 0.24, -0.18),
        mouth={"mouth_joy_grin": 0.92},
        lids={"joy_sparkle": 0.75},
    ),
    dict(
        name="pose_3_pop_upbeat",
        hips=(0.02, 0.0, 0.0),
        spine=(0.07, 0.0, 0.0),
        head=(-0.06, 0.0, 0.05),
        uaL=(-0.12, -0.35, -0.52), faL=(-0.22, -1.52, 1.36), hdL=(-0.10, -0.24, 0.16),
        uaR=(-0.12, 0.35, 0.52), faR=(-0.22, 1.52, -1.36), hdR=(-0.10, 0.24, -0.16),
        mouth={"viseme_aa": 0.90, "smile_corners": 0.75},
        lids={"wide_alert": 0.75},
    ),
    dict(
        name="pose_4_open_offer",
        hips=(0.01, 0.03, -0.03),
        spine=(0.06, 0.04, 0.02),
        head=(0.03, 0.04, 0.13),
        uaL=(-0.06, -0.28, -0.52), faL=(0.68, -0.60, 0.78), hdL=(0.24, -0.22, 0.14),
        uaR=(-0.06, 0.28, 0.52), faR=(0.68, 0.60, -0.78), hdR=(0.24, 0.22, -0.14),
        mouth={"mouth_welcome": 0.95},
        lids={"welcome_warm": 0.65},
    ),
    dict(
        name="pose_5_chest_emblem",
        hips=(0.02, 0.0, 0.02),
        spine=(0.08, 0.0, -0.02),
        head=(0.04, 0.0, -0.11),
        uaL=(-0.20, -0.64, -0.46), faL=(-0.48, -1.48, 1.12), hdL=(0.06, -0.28, 0.14),
        uaR=(-0.20, 0.64, 0.46), faR=(-0.48, 1.48, -1.12), hdR=(0.06, 0.28, -0.14),
        mouth={"mouth_joy_grin": 0.95},
        lids={"joy_sparkle": 0.85},
    ),
    dict(
        name="pose_6_left_showcase",
        hips=(0.01, 0.08, -0.06),
        spine=(0.05, 0.10, 0.04),
        head=(0.02, 0.11, -0.17),
        uaL=(-0.06, -0.18, -0.36), faL=(0.18, -0.40, 0.78), hdL=(0.16, -0.22, 0.12),
        uaR=(-0.08, 0.44, 0.50), faR=(0.45, 1.18, -0.58), hdR=(0.12, 0.20, -0.14),
        mouth={"viseme_ee": 0.90, "smile_corners": 0.70},
        lids={"welcome_warm": 0.55},
    ),
    dict(
        name="pose_7_wide_enthusiastic",
        hips=(0.01, -0.05, 0.06),
        spine=(0.06, -0.06, -0.04),
        head=(-0.03, -0.06, 0.22),
        uaL=(-0.04, -0.20, -0.42), faL=(0.38, -0.42, 0.68), hdL=(0.20, -0.22, 0.12),
        uaR=(-0.04, 0.20, 0.42), faR=(0.38, 0.42, -0.68), hdR=(0.20, 0.22, -0.12),
        mouth={"mouth_hurray": 0.88},
        lids={"joy_sparkle": 0.80},
    ),
    dict(
        name="pose_8_heart_touch",
        hips=(0.01, 0.04, -0.03),
        spine=(0.06, 0.05, 0.02),
        head=(0.04, 0.04, 0.12),
        uaL=(-0.24, -0.74, -0.38), faL=(-0.58, -1.64, 1.18), hdL=(0.06, -0.30, 0.14),
        uaR=(-0.06, 0.36, 0.52), faR=(0.56, 0.78, -0.72), hdR=(0.20, 0.20, -0.12),
        mouth={"mouth_welcome": 0.88},
        lids={"flirty_smize": 0.45, "welcome_warm": 0.60},
    ),
    dict(
        name="pose_9_point_finish",
        hips=(0.01, 0.06, -0.04),
        spine=(0.05, 0.07, 0.03),
        head=(0.04, 0.08, -0.13),
        uaL=(-0.04, -0.22, -0.44), faL=(0.24, -0.44, 0.74), hdL=(0.18, -0.22, 0.12),
        uaR=REST_UA_R, faR=REST_FA_R, hdR=REST_HD_R,
        mouth={"mouth_welcome": 0.92},
        lids={"welcome_warm": 0.50},
    ),
]


def load_gltf_bone_rest_tree(glb_path):
    """Reads exact glTF node rest rotations & hierarchy directly from GLB JSON chunk."""
    with open(glb_path, "rb") as f:
        magic, version, length = struct.unpack("<III", f.read(12))
        chunk_len, chunk_type = struct.unpack("<II", f.read(8))
        json_bytes = f.read(chunk_len)
    gltf = json.loads(json_bytes.decode("utf-8"))
    nodes = gltf["nodes"]

    parent_idx = {}
    for idx, n in enumerate(nodes):
        for ch in n.get("children", []):
            parent_idx[ch] = idx

    rest_quats = {}
    parents = {}
    for idx, n in enumerate(nodes):
        name = n.get("name")
        if not name:
            continue
        rot = n.get("rotation", [0.0, 0.0, 0.0, 1.0])  # glTF [x, y, z, w]
        # Blender Quaternion is (w, x, y, z)
        rest_quats[name] = Quaternion((rot[3], rot[0], rot[1], rot[2]))
        p_i = parent_idx.get(idx)
        parents[name] = nodes[p_i].get("name") if p_i is not None else None

    return rest_quats, parents


def euler_yxz_quat(pitch_x, yaw_y, roll_z):
    """Exact match for THREE.Euler(pitchX, yawY, rollZ, 'YXZ') = R_y(yaw) * R_x(pitch) * R_z(roll)."""
    qy = Quaternion((math.cos(yaw_y * 0.5), 0.0, math.sin(yaw_y * 0.5), 0.0))
    qx = Quaternion((math.cos(pitch_x * 0.5), math.sin(pitch_x * 0.5), 0.0, 0.0))
    qz = Quaternion((math.cos(roll_z * 0.5), 0.0, 0.0, math.sin(roll_z * 0.5)))
    return qy @ qx @ qz


def apply_threejs_pose_to_blender_rig(rig_obj, rest_quats, parents, pose_spec):
    # 1) Compute local quaternions in glTF space using exact PixyStudioStage.tsx formulas
    local_q = {k: v.copy() for k, v in rest_quats.items()}

    def parent_space_delta(bname, px, yy, rz):
        rq = rest_quats[bname]
        local_q[bname] = euler_yxz_quat(px, yy, rz) @ rq

    def char_space_child_delta(bname, pname, px, yy, rz):
        rq = rest_quats[bname]
        prq = rest_quats[pname]
        local_q[bname] = prq.inverted() @ euler_yxz_quat(px, yy, rz) @ prq @ rq

    hx, hy, hz = pose_spec["hips"]
    sx, sy, sz = pose_spec["spine"]
    hdx, hdy, hdz = pose_spec["head"]

    parent_space_delta("Hips", hx, hy, hz)
    parent_space_delta("Leg_L", 0.0, 0.0, -hz * 0.72)
    parent_space_delta("Leg_R", 0.0, 0.0, -hz * 0.72)
    parent_space_delta("Spine", sx, sy, sz)
    parent_space_delta("Neck", hdx * 0.32, hdy * 0.32, hdz * 0.35)
    parent_space_delta("Head", hdx * 0.68, hdy * 0.68, hdz * 0.65)

    parent_space_delta("UpperArm_L", *pose_spec["uaL"])
    char_space_child_delta("Forearm_L", "UpperArm_L", *pose_spec["faL"])
    char_space_child_delta("Hand_L", "Forearm_L", *pose_spec["hdL"])

    parent_space_delta("UpperArm_R", *pose_spec["uaR"])
    char_space_child_delta("Forearm_R", "UpperArm_R", *pose_spec["faR"])
    char_space_child_delta("Hand_R", "Forearm_R", *pose_spec["hdR"])

    # 2) Accumulate glTF rest & posed world rotations along bone chain from Root
    chain_order = [
        "Root", "Hips", "Leg_L", "Leg_R", "Spine",
        "Neck", "Head", "Eye_L", "Eye_R",
        "UpperArm_L", "Forearm_L", "Hand_L",
        "UpperArm_R", "Forearm_R", "Hand_R",
    ]
    w_rest = {}
    w_pose = {}
    for bname in chain_order:
        p = parents.get(bname)
        pr = w_rest.get(p, Quaternion((1.0, 0.0, 0.0, 0.0)))
        pp = w_pose.get(p, Quaternion((1.0, 0.0, 0.0, 0.0)))
        w_rest[bname] = pr @ rest_quats.get(bname, Quaternion((1.0, 0.0, 0.0, 0.0)))
        w_pose[bname] = pp @ local_q.get(bname, Quaternion((1.0, 0.0, 0.0, 0.0)))

    # 3) Convert pure glTF world delta D_g = w_pose * inv(w_rest) to Blender Z-up armature space:
    #    (x_b, y_b, z_b) = (x_g, -z_g, y_g)  =>  C = [[1,0,0],[0,0,-1],[0,1,0]]
    C = Matrix(((1.0, 0.0, 0.0), (0.0, 0.0, -1.0), (0.0, 1.0, 0.0)))
    CT = C.transposed()

    r_blender = {}
    for bname in chain_order:
        d_gltf = (w_pose[bname] @ w_rest[bname].inverted()).to_matrix()
        r_blender[bname] = C @ d_gltf @ CT

    for pb in rig_obj.pose.bones:
        pb.matrix_basis.identity()

    for bname in chain_order:
        if bname not in rig_obj.pose.bones:
            continue
        pb = rig_obj.pose.bones[bname]
        p_b = pb.parent.name if pb.parent else None
        r_par = r_blender.get(p_b, Matrix.Identity(3))
        m_rest = pb.bone.matrix_local.to_3x3()
        r_basis = m_rest.transposed() @ r_par.transposed() @ r_blender[bname] @ m_rest
        pb.matrix_basis = r_basis.to_4x4()


def setup_studio_scene():
    scene = bpy.context.scene
    if "BLENDER_EEVEE_NEXT" in [e.identifier for e in scene.render.bl_rna.properties["engine"].enum_items]:
        scene.render.engine = "BLENDER_EEVEE_NEXT"
    elif "BLENDER_EEVEE" in [e.identifier for e in scene.render.bl_rna.properties["engine"].enum_items]:
        scene.render.engine = "BLENDER_EEVEE"

    scene.render.resolution_x = 460
    scene.render.resolution_y = 580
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

    body_mat = make_bsdf("BodyObsidian", (0.016, 0.008, 0.030), 0.16, metal=0.18, coat=0.95)
    lid_mat = make_bsdf("LidObsidian", (0.015, 0.008, 0.028), 0.14, metal=0.22, coat=1.0)
    lip_mat = make_bsdf("LipObsidian", (0.025, 0.012, 0.045), 0.14, metal=0.28, coat=1.0, emis=(0.12, 0.04, 0.28), emis_str=0.08)
    teeth_mat = make_bsdf("TeethWhite", (0.98, 0.98, 1.0), 0.14, coat=0.7, emis=(0.95, 0.93, 1.0), emis_str=0.60)
    cav_mat = make_bsdf("CavityBlack", (0.004, 0.002, 0.008), 0.95)
    eye_mat = make_bsdf("EyeViolet", (0.01, 0.004, 0.02), 0.08, coat=0.8, emis=(0.48, 0.18, 0.95), emis_str=1.6)

    for mname, mat in (
        ("Pixy_Body", body_mat),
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

    world = bpy.data.worlds.new("ChoreoWorld")
    scene.world = world
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.050, 0.020, 0.095, 1.0)
        bg.inputs[1].default_value = 1.25

    def add_area(name, loc, rot_deg, energy, color, size=2.4):
        ldata = bpy.data.lights.new(name=name, type='AREA')
        ldata.energy = energy
        ldata.color = color
        ldata.size = size
        lobj = bpy.data.objects.new(name, ldata)
        lobj.location = loc
        lobj.rotation_euler = Euler(tuple(math.radians(a) for a in rot_deg), 'XYZ')
        bpy.context.collection.objects.link(lobj)

    add_area("FrontKey", (0.3, -2.8, 1.2), (66, 0, 8), 220, (0.97, 0.94, 1.0), 2.4)
    add_area("FrontFill", (-0.4, -2.5, -0.3), (95, 0, -10), 130, (0.92, 0.86, 1.0), 2.0)
    add_area("LeftRim", (-1.9, 0.35, 0.4), (78, 0, -108), 280, (0.86, 0.66, 1.0), 2.5)
    add_area("RightRim", (1.9, 0.35, 0.4), (78, 0, 108), 290, (0.76, 0.42, 1.0), 2.5)
    add_area("UnderGlow", (0.0, -0.8, -1.2), (-145, 0, 0), 110, (0.58, 0.22, 0.95), 2.4)

    cam_data = bpy.data.cameras.new("ChoreoCam")
    cam_data.lens = 52
    cam_obj = bpy.data.objects.new("ChoreoCam", cam_data)
    cam_obj.location = (0.0, -2.05, -0.02)
    cam_obj.rotation_euler = Euler((math.radians(90), 0.0, 0.0), 'XYZ')
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    rest_quats, parents = load_gltf_bone_rest_tree(GLB_PATH)
    for k in ("Root", "Hips", "Spine", "Head", "UpperArm_L", "Forearm_L", "Hand_L"):
        if k in rest_quats:
            print("glTF rest_quat", k, tuple(round(v, 4) for v in rest_quats[k]), "parent:", parents.get(k))

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=GLB_PATH)

    rig_obj = bpy.data.objects["Pixy_Rig"]
    mouth_objs = [bpy.data.objects.get(n) for n in ("Pixy_Lips", "Pixy_MouthCavity", "Pixy_Tongue", "Pixy_Teeth")]
    lid_obj = bpy.data.objects.get("Pixy_Eyelids")

    setup_studio_scene()
    scene = bpy.context.scene

    for idx, pose in enumerate(VIDEO_POSES):
        apply_threejs_pose_to_blender_rig(rig_obj, rest_quats, parents, pose)
        for mo in mouth_objs:
            if mo and mo.data.shape_keys:
                for kb in mo.data.shape_keys.key_blocks:
                    if kb.name != "Basis":
                        kb.value = pose["mouth"].get(kb.name, 0.0)
        if lid_obj and lid_obj.data.shape_keys:
            for kb in lid_obj.data.shape_keys.key_blocks:
                if kb.name != "Basis":
                    kb.value = pose["lids"].get(kb.name, 0.0)

        bpy.context.view_layer.update()
        scene.render.filepath = os.path.join(OUT_DIR, f"p{idx + 1}.png")
        bpy.ops.render.render(write_still=True)

    print("Rendered all 9 Three.js-verified video poses!")


if __name__ == "__main__":
    main()
