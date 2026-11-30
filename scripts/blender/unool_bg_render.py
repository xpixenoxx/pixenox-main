"""
unool_bg_render.py — Blender 3.6+ / 4.x
─────────────────────────────────────────────────────────────────────
PURPOSE
  Renders a ~6-second looping background video for the Unool slide.
  Aesthetic: dark deep-space/ocean blue, subtle particle nebula,
  floating social-feed cards, edge glow lines — cinematic, moody.

HOW TO USE
  1. Open Blender (any recent version ≥ 3.6).
  2. In the Scripting workspace, open this file and click Run Script.
  3. Wait ~5–15 min for the render (depends on GPU/CPU).
  4. Output: //unool-bg-frames/####.png  (next to your .blend file)
  5. After rendering, combine frames into an MP4:
       ffmpeg -r 30 -i unool-bg-frames/%04d.png \
              -vcodec libx264 -crf 20 -pix_fmt yuv420p \
              -movflags faststart unool-bg.mp4
  6. Drop  unool-bg.mp4  into  public/videos/  of your Next.js project.

QUICK RENDER (lower quality preview):
  Change RENDER_SAMPLES to 32 and RESOLUTION to (960, 540).
─────────────────────────────────────────────────────────────────────
"""

import bpy
import math
import random

# ── Config ──────────────────────────────────────────────────────────
RENDER_SAMPLES   = 128          # 32 for fast preview, 256 for final
RESOLUTION       = (1920, 1080)
FPS              = 30
DURATION_SECONDS = 6            # loops seamlessly
OUTPUT_PATH      = "//unool-bg-frames/"
RENDER_ENGINE    = "CYCLES"     # or "BLENDER_EEVEE_NEXT"

TOTAL_FRAMES = DURATION_SECONDS * FPS

# ── Palette ──────────────────────────────────────────────────────────
COL_DEEP_BG   = (0.016, 0.031, 0.118, 1)   # #04081e
COL_NEBULA_1  = (0.055, 0.133, 0.290, 1)   # #0d2249
COL_CYAN      = (0.133, 0.827, 0.937, 1)   # #22d3ee
COL_VIOLET    = (0.655, 0.545, 0.980, 1)   # #a78bfa
COL_WHITE     = (1,     1,     1,     1)
COL_CARD_BG   = (0.051, 0.102, 0.290, 1)   # #0d1a4a


def clear_scene():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    for col in bpy.data.collections:
        bpy.data.collections.remove(col)


def set_render_settings():
    scene = bpy.context.scene
    scene.render.engine        = RENDER_ENGINE
    scene.render.resolution_x  = RESOLUTION[0]
    scene.render.resolution_y  = RESOLUTION[1]
    scene.render.resolution_percentage = 100
    scene.render.fps           = FPS
    scene.frame_start          = 1
    scene.frame_end            = TOTAL_FRAMES
    scene.render.filepath      = OUTPUT_PATH
    scene.render.image_settings.file_format = 'PNG'

    if RENDER_ENGINE == 'CYCLES':
        scene.cycles.samples   = RENDER_SAMPLES
        scene.cycles.use_denoising = True
        # Try GPU
        try:
            prefs = bpy.context.preferences.addons['cycles'].preferences
            prefs.compute_device_type = 'CUDA'
            prefs.get_devices()
            scene.cycles.device = 'GPU'
        except Exception:
            pass
    else:  # EEVEE
        scene.eevee.taa_render_samples = RENDER_SAMPLES


def world_background():
    world = bpy.data.worlds.get("World") or bpy.data.worlds.new("World")
    bpy.context.scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()

    bg    = nt.nodes.new('ShaderNodeBackground')
    out   = nt.nodes.new('ShaderNodeOutputWorld')
    coord = nt.nodes.new('ShaderNodeTexCoord')
    grad  = nt.nodes.new('ShaderNodeTexGradient')
    mix   = nt.nodes.new('ShaderNodeMixRGB')

    bg.inputs['Color'].default_value  = COL_DEEP_BG
    bg.inputs['Strength'].default_value = 1.0
    mix.inputs['Color1'].default_value  = COL_DEEP_BG
    mix.inputs['Color2'].default_value  = COL_NEBULA_1
    mix.blend_type = 'MIX'
    mix.inputs['Fac'].default_value = 0.35

    nt.links.new(coord.outputs['Generated'], grad.inputs['Vector'])
    nt.links.new(grad.outputs['Color'],      mix.inputs['Fac'])
    nt.links.new(mix.outputs['Color'],       bg.inputs['Color'])
    nt.links.new(bg.outputs['Background'],   out.inputs['Surface'])


def emissive_material(name, color, strength=4.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    em  = nt.nodes.new('ShaderNodeEmission')
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    em.inputs['Color'].default_value   = color
    em.inputs['Strength'].default_value = strength
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return mat


def glass_card_material(name, base_color, opacity=0.18):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.blend_method = 'BLEND'
    nt = mat.node_tree
    nt.nodes.clear()
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    out  = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf.inputs['Base Color'].default_value     = base_color
    bsdf.inputs['Alpha'].default_value          = opacity
    bsdf.inputs['Roughness'].default_value      = 0.08
    bsdf.inputs['Specular IOR Level'].default_value = 0.5
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
    return mat


def add_particle_system():
    """Floating point-lights as a simple icosphere emitter."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.04)
    dot = bpy.context.active_object
    dot.name = "ParticleDot"
    dot.data.materials.append(emissive_material("DotMat", COL_CYAN, 6.0))

    # Emitter plane
    bpy.ops.mesh.primitive_plane_add(size=24, location=(0, 0, 0))
    emitter = bpy.context.active_object
    emitter.name = "ParticleEmitter"
    emitter.hide_render = True

    ps_mod = emitter.modifiers.new("ParticleSystem", 'PARTICLE_SYSTEM')
    ps = ps_mod.particle_system.settings
    ps.count              = 180
    ps.lifetime           = TOTAL_FRAMES
    ps.frame_start        = 1
    ps.frame_end          = 1
    ps.emit_from          = 'FACE'
    ps.physics_type       = 'NEWTON'
    ps.effector_weights.gravity = 0
    ps.normal_factor      = 0.0
    ps.render_type        = 'OBJECT'
    ps.instance_object    = dot
    ps.particle_size      = 0.06
    ps.size_random        = 0.5
    # Slow drift
    ps.factor_random      = 0.5


def add_floating_cards():
    """3 glass-effect rectangular cards that drift and fade."""
    card_mat = glass_card_material("CardMat", COL_CARD_BG, 0.22)
    glow_mat = emissive_material("CardEdgeGlow", COL_CYAN, 1.5)

    positions = [(-3.5, 2.5, 0.8), (0.6, 3.1, 0.3), (4.0, 2.0, 1.1)]
    for i, pos in enumerate(positions):
        bpy.ops.mesh.primitive_plane_add(size=1, location=pos)
        card = bpy.context.active_object
        card.name = f"Card_{i}"
        card.scale = (2.2, 1.3, 1.0)
        card.data.materials.append(card_mat)

        # Animate: gentle float
        for frame in range(1, TOTAL_FRAMES + 1):
            t = frame / TOTAL_FRAMES
            card.location.z = pos[2] + 0.18 * math.sin(2 * math.pi * t + i * 1.2)
            card.rotation_euler.y = 0.06 * math.sin(2 * math.pi * t * 0.7 + i)
            card.keyframe_insert("location",        frame=frame)
            card.keyframe_insert("rotation_euler",  frame=frame)

        # Bezier interpolation for smooth loop
        if card.animation_data:
            for fc in card.animation_data.action.fcurves:
                for kp in fc.keyframe_points:
                    kp.interpolation = 'BEZIER'


def add_edge_lines():
    """Glowing horizontal grid/edge lines like a HUD overlay."""
    glow = emissive_material("EdgeLine", COL_CYAN, 0.8)
    for y in [-1.5, 0.0, 1.5]:
        bpy.ops.mesh.primitive_cylinder_add(radius=0.008, depth=14, location=(0, y, -0.2))
        obj = bpy.context.active_object
        obj.name = f"EdgeLine_y{y}"
        obj.rotation_euler.x = math.pi / 2
        obj.data.materials.append(glow)


def add_camera():
    bpy.ops.object.camera_add(location=(0, -11, 2.5))
    cam = bpy.context.active_object
    cam.name = "MainCamera"
    cam.data.lens = 50
    cam.rotation_euler = (math.radians(78), 0, 0)
    bpy.context.scene.camera = cam

    # Slow dolly push
    cam.location.y = -11
    cam.keyframe_insert("location", frame=1)
    cam.location.y = -10.2
    cam.keyframe_insert("location", frame=TOTAL_FRAMES)
    if cam.animation_data:
        for fc in cam.animation_data.action.fcurves:
            for kp in fc.keyframe_points:
                kp.interpolation = 'LINEAR'


def add_key_light():
    bpy.ops.object.light_add(type='AREA', location=(4, -6, 6))
    light = bpy.context.active_object
    light.name = "KeyLight"
    light.data.energy = 120
    light.data.color  = COL_CYAN[:3]
    light.data.size   = 4

    bpy.ops.object.light_add(type='POINT', location=(-5, 3, 2))
    rim = bpy.context.active_object
    rim.name = "RimLight"
    rim.data.energy = 60
    rim.data.color  = COL_VIOLET[:3]


# ── Main ─────────────────────────────────────────────────────────────
print("=== Unool BG Render Script — Setting up scene ===")
clear_scene()
set_render_settings()
world_background()
add_camera()
add_key_light()
add_particle_system()
add_floating_cards()
add_edge_lines()

print("=== Scene ready. Starting render... ===")
print(f"Output: {OUTPUT_PATH}")
print(f"Frames: 1 – {TOTAL_FRAMES}  ({DURATION_SECONDS}s @ {FPS}fps)")
print("After rendering, run:")
print(f"  ffmpeg -r {FPS} -i unool-bg-frames/%04d.png -vcodec libx264 -crf 20 -pix_fmt yuv420p -movflags faststart public/videos/unool-bg.mp4")

bpy.ops.render.render(animation=True)
print("=== Render complete! ===")
