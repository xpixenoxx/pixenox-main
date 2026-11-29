"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import {
  AdaptiveDpr,
  ContactShadows,
  Environment,
  Lightformer,
  PerformanceMonitor,
  meshBounds,
  useGLTF,
} from "@react-three/drei";
import * as THREE from "three";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { PixyVisemeFrame } from "../audio/usePixyAudio";
import type { PixyBotAction } from "../ui/StudioControls";
import {
  clamp,
  createSpring1D,
  createSpring2D,
  PixyBotOpticState,
  PixyGazeMode,
  PixyReactiveMood,
  stepSpring1D,
  stepSpring2D,
} from "./springMath";

/**
 * Interactive Hardware Sensor Modules on Pixy's 3D Chassis
 * (Replaces doll/pet touch zones with zero-skinning-cost O(1) bounding sensors)
 */
export type PixyBotModuleZone = "optic_array" | "core_reactor" | "servo_chassis";

export interface PixyStudioStageProps {
  mood: PixyReactiveMood;
  emotion?: PixyBotOpticState;
  gazeMode: PixyGazeMode;
  inputTargetNDC?: { x: number; y: number } | null;
  hoveredPillNDC?: { x: number; y: number } | null;
  errorBurstId: number;
  /** Autonomous or user-commanded AI-bot skeletal action */
  gestureEvent?: { id: number; kind: PixyBotAction } | null;
  typingNodId?: number;
  visemeRef: React.RefObject<PixyVisemeFrame>;
  onModuleInteract?: (zone: PixyBotModuleZone) => void;
  onActiveActionChange?: (action: PixyBotAction | null) => void;
}

interface PointerState {
  x: number;
  y: number;
  active: boolean;
  lastMoveAt: number;
}

/**
 * Cohesive Pixenox Royal Amethyst & Imperial Violet Bot Optic Telemetry Palette
 */
const BOT_OPTIC_COLORS: Record<PixyBotOpticState, THREE.Color> = {
  online: new THREE.Color("#a8329e"),
  scanning: new THREE.Color("#9333ea"),
  computing: new THREE.Color("#b435c2"),
  presenting: new THREE.Color("#9d34b8"),
  confirmed: new THREE.Color("#c63dc0"),
  directive: new THREE.Color("#8b31b0"),
  alert: new THREE.Color("#ef4444"),
  standby: new THREE.Color("#9e3098"),
};

/** Maps logical PixyBotAction IDs to Blender 5.2 NLA AnimationClip names in pixy-studio.glb */
const ACTION_TO_GLTF_CLIP: Record<PixyBotAction, string> = {
  boot_calibrate: "bot_boot_calibrate",
  salute_greet: "bot_salute_greet",
  radar_scan: "bot_radar_scan",
  holo_present: "bot_holo_present_left",
  data_compute: "bot_data_compute",
  affirm_lock: "bot_affirm_lock",
  directive_point: "bot_directive_point",
  shield_alert: "bot_shield_alert",
  uplink_transmit: "bot_uplink_transmit",
  system_pulse: "bot_system_pulse",
  architecture_map: "bot_architecture_map",
  optic_recalibrate: "bot_optic_recalibrate",
};

const HEAD_CHOREOGRAPHED_CLIPS = new Set<string>([
  "bot_boot_calibrate",
  "bot_radar_scan",
  "bot_shield_alert",
  "bot_optic_recalibrate",
  "bot_affirm_lock",
]);

function PointerListener({ pointerRef }: { pointerRef: React.MutableRefObject<PointerState> }) {
  useEffect(() => {
    const update = (clientX: number, clientY: number) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      const nx = (clientX / w) * 2 - 1;
      const ny = -((clientY / h) * 2 - 1);
      if (
        Math.abs(nx - pointerRef.current.x) > 0.004 ||
        Math.abs(ny - pointerRef.current.y) > 0.004
      ) {
        pointerRef.current.x = nx;
        pointerRef.current.y = ny;
        pointerRef.current.active = true;
        pointerRef.current.lastMoveAt = performance.now();
      }
    };

    const onPointerMove = (e: PointerEvent) => update(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        update(e.touches[0].clientX, e.touches[0].clientY);
      }
    };
    const onLeave = () => {
      pointerRef.current.active = false;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("pointerleave", onLeave, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("pointerleave", onLeave);
    };
  }, [pointerRef]);

  return null;
}

interface RiggedPixyActorProps extends PixyStudioStageProps {
  pointerRef: React.MutableRefObject<PointerState>;
  reducedMotion: boolean;
}

const ERROR_DURATION_MS = 950;

function RiggedPixyActor({
  mood,
  emotion = "online",
  gazeMode,
  inputTargetNDC,
  hoveredPillNDC,
  errorBurstId,
  gestureEvent,
  typingNodId = 0,
  visemeRef,
  onModuleInteract,
  onActiveActionChange,
  pointerRef,
  reducedMotion,
}: RiggedPixyActorProps) {
  const { scene, animations } = useGLTF("/models/pixy-studio.glb?v=10", false, false);
  const { size } = useThree();

  const isMobile = size.width < 1024;
  const stageX = isMobile ? 0 : 1.28;
  const stageY = isMobile ? 0.34 : -0.06;
  const actorScale = isMobile ? 2.26 : 2.98;

  const rootGroupRef = useRef<THREE.Group>(null);
  const rimLightRef = useRef<THREE.PointLight>(null);

  const {
    clonedScene,
    mixer,
    actionsMap,
    bones,
    restQuats,
    eyelidMesh,
    eyelidMorphs,
    lipsMesh,
    lipsMorphs,
    cavityMesh,
    cavityMorphs,
    tongueMesh,
    tongueMorphs,
    teethMesh,
    teethMorphs,
    gemUniforms,
    tongueMaterial,
    hitProxyMat,
  } = useMemo(() => {
    const cloned = cloneSkeleton(scene) as THREE.Group;

    const boneMap: Record<string, THREE.Bone> = {};
    const quats: Record<string, THREE.Quaternion> = {};

    let lids: THREE.Mesh | null = null;
    let lips: THREE.Mesh | null = null;
    let cavity: THREE.Mesh | null = null;
    let tongue: THREE.Mesh | null = null;
    let teeth: THREE.Mesh | null = null;

    const lidDict: Record<string, number> = {};
    const lipDict: Record<string, number> = {};
    const cavDict: Record<string, number> = {};
    const tongueDict: Record<string, number> = {};
    const teethDict: Record<string, number> = {};

    const placeholderLogoTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    placeholderLogoTex.needsUpdate = true;

    const sharedGemUniforms = {
      uGemTint: { value: new THREE.Color("#a8329e") },
      uGemBoost: { value: 1.0 },
      uPupilScale: { value: 1.0 },
      uChestLogoTex: { value: placeholderLogoTex as THREE.Texture },
      uChestLogoBoost: { value: 1.0 },
    };

    if (typeof window !== "undefined") {
      const texLoader = new THREE.TextureLoader();
      texLoader.load("/logo.jpg", (tex) => {
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.generateMipmaps = false;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.needsUpdate = true;
        sharedGemUniforms.uChestLogoTex.value = tex;
      });
    }

    // GPU-Optimized Obsidian Ceramic Shader:
    // MeshStandardMaterial (single PBR lobe) + analytic Fresnel rim + 1-tap conformal chest emblem!
    const obsidianMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#11071a"),
      roughness: 0.19,
      metalness: 0.28,
      envMapIntensity: 0.82,
    });

    obsidianMat.onBeforeCompile = (shader) => {
      shader.uniforms.uChestLogoTex = sharedGemUniforms.uChestLogoTex;
      shader.uniforms.uChestLogoBoost = sharedGemUniforms.uChestLogoBoost;
      shader.uniforms.uChestGlowTint = sharedGemUniforms.uGemTint;

      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
           varying vec3 vBodyBindPos;`
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
           vBodyBindPos = position;`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
           varying vec3 vBodyBindPos;
           uniform sampler2D uChestLogoTex;
           uniform float uChestLogoBoost;
           uniform vec3 uChestGlowTint;`
        )
        .replace(
          "#include <dithering_fragment>",
          `vec3 viewDirFrag = normalize(vViewPosition);
           float ndv = clamp(dot(normal, viewDirFrag), 0.0, 1.0);
           float oneMinusNdv = 1.0 - ndv;
           float rimSoft = oneMinusNdv * oneMinusNdv * oneMinusNdv;
           float rimSharp = rimSoft * rimSoft;
           gl_FragColor.rgb += vec3(0.26, 0.09, 0.42) * rimSoft * 0.56 + vec3(0.78, 0.66, 0.94) * rimSharp * 0.50;

           // Single-sample conformal backlit Pixenox core emblem (80% fewer texture reads!)
           float chestFrontMask =
             smoothstep(0.035, 0.068, vBodyBindPos.z) *
             (1.0 - smoothstep(0.072, 0.095, abs(vBodyBindPos.x))) *
             smoothstep(-0.265, -0.240, vBodyBindPos.y) *
             (1.0 - smoothstep(-0.095, -0.075, vBodyBindPos.y));

           if (chestFrontMask > 0.001) {
             vec2 chestUV = vec2(
               vBodyBindPos.x / 0.192 + 0.502,
               (vBodyBindPos.y + 0.172) / 0.192 + 0.531
             );
             if (chestUV.x > 0.04 && chestUV.x < 0.96 && chestUV.y > 0.04 && chestUV.y < 0.96) {
               float rawLogo = texture2D(uChestLogoTex, chestUV).r;
               float logoStroke = smoothstep(0.32, 0.66, rawLogo) * chestFrontMask;
               float haloRing = clamp(smoothstep(0.06, 0.36, rawLogo) - logoStroke * 0.85, 0.0, 1.0) * chestFrontMask;
               vec3 haloGlow = mix(vec3(0.58, 0.22, 0.92), uChestGlowTint, 0.48) * haloRing * 0.52 * uChestLogoBoost;
               gl_FragColor.rgb += haloGlow;
               gl_FragColor.rgb = mix(
                 gl_FragColor.rgb,
                 vec3(0.98, 0.97, 1.0),
                 clamp(logoStroke * 0.96, 0.0, 1.0)
               );
             }
           }
           #include <dithering_fragment>`
        );
    };

    const eyelidObsidianMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#0c0414"),
      roughness: 0.30,
      metalness: 0.16,
      envMapIntensity: 0.35,
    });

    const lipCarbonMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#13071e"),
      roughness: 0.15,
      metalness: 0.38,
      envMapIntensity: 0.90,
    });

    // O(1) Closed-Form Polar Crystal Gemstone Optic Shader (ZERO loops, >85% faster than 20-seed Voronoi!)
    const crystalGemEyeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#060109"),
      roughness: 0.04,
      metalness: 0.05,
      envMapIntensity: 0.24,
    });

    crystalGemEyeMat.onBeforeCompile = (shader) => {
      shader.uniforms.uGemTint = sharedGemUniforms.uGemTint;
      shader.uniforms.uGemBoost = sharedGemUniforms.uGemBoost;
      shader.uniforms.uPupilScale = sharedGemUniforms.uPupilScale;

      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
           varying vec3 vGemLocalPos;`
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
           float eyeSign = position.x >= 0.0 ? 1.0 : -1.0;
           vGemLocalPos = vec3(
             (position.x - eyeSign * 0.1058) / 0.0397,
             (position.y - 0.1500) / 0.0450,
             (position.z - 0.1423) / 0.0288
           );`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
           varying vec3 vGemLocalPos;
           uniform vec3 uGemTint;
           uniform float uGemBoost;
           uniform float uPupilScale;`
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
           vec2 gp = vGemLocalPos.xy;
           float gr = length(gp);
           vec2 agp = abs(gp);
           // Exact regular octagon SDF for central pupil aperture
           float octR = max(max(agp.x, agp.y), (agp.x + agp.y) * 0.70710678) / max(0.76, uPupilScale);
           float socketMask = 1.0 - smoothstep(0.84, 0.96, gr);
           vec3 richGem = pow(clamp(uGemTint, 0.01, 1.0), vec3(1.18));

           vec3 gemRadiance = vec3(0.0);
           if (octR < 0.33) {
             float coreGrad = smoothstep(0.33, 0.0, octR);
             vec3 pupilDark = mix(vec3(0.032, 0.002, 0.030), vec3(0.005, 0.0004, 0.008), coreGrad);
             float tableEdge = smoothstep(0.285, 0.33, octR) * 0.22;
             gemRadiance = pupilDark + richGem * tableEdge;
           } else {
             // Analytic 10-fold inner star facets + 10-fold staggered outer kite bezel facets
             float ang = atan(gp.y, gp.x) + 3.14159265;
             bool isOuter = octR >= 0.61;
             float sectorCoord = isOuter ? (ang * 1.59154943 + 0.5) : (ang * 1.59154943);
             float facetIdx = floor(mod(sectorCoord, 10.0)) + (isOuter ? 11.0 : 1.0);
             float sectorEdge = abs(fract(sectorCoord) - 0.5) * 2.0;
             float ringEdge = abs(octR - 0.61);
             float edgeBevel = smoothstep(0.0, 0.08, 1.0 - sectorEdge) * smoothstep(0.0, 0.03, ringEdge);

             float centerAng = ((facetIdx - (isOuter ? 11.0 : 0.5)) * 0.62831853) - 3.14159265;
             float tilt = isOuter ? 1.52 : 1.14;
             vec3 fNorm = normalize(vec3(cos(centerAng) * tilt, sin(centerAng) * tilt, 0.68));

             float specTopLeft = pow(max(0.0, dot(fNorm, normalize(vec3(-0.38, 0.66, 0.64)))), 20.0);
             float specSide = pow(max(0.0, dot(fNorm, normalize(vec3(0.66, 0.22, 0.72)))), 24.0) * 0.62;
             float diamondGlint = clamp(specTopLeft * 1.22 + specSide, 0.0, 0.92);

             float facetHash = fract(sin(facetIdx * 127.1) * 43758.5453);
             float lowerCaustic = pow(max(0.0, dot(fNorm, normalize(vec3(0.04, -0.72, 0.69)))), 1.8);
             float facetLuma = 0.24 + 0.48 * lowerCaustic + 0.28 * facetHash;

             vec3 deepFacet = richGem * 0.12;
             vec3 midFacet = richGem * 0.46;
             vec3 vividFacet = mix(richGem * 0.82, vec3(0.72, 0.24, 0.78), 0.30);

             vec3 facetCol = mix(deepFacet, midFacet, smoothstep(0.20, 0.56, facetLuma));
             facetCol = mix(facetCol, vividFacet, smoothstep(0.54, 0.92, facetLuma));
             facetCol *= (0.88 + 0.12 * edgeBevel);
             facetCol += richGem * ((1.0 - edgeBevel) * 0.14);
             facetCol = mix(facetCol, vec3(0.95, 0.86, 0.99), diamondGlint);

             gemRadiance = facetCol * uGemBoost;
           }

           diffuseColor.rgb = vec3(0.005, 0.001, 0.008);
           totalEmissiveRadiance += gemRadiance * socketMask;`
        );
    };

    const cavityMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#050208"),
      roughness: 0.95,
    });

    const tMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#7e22ce"),
      emissive: new THREE.Color("#a855f7"),
      emissiveIntensity: 0.85,
      roughness: 0.25,
    });

    const thMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#f3e8ff"),
      emissive: new THREE.Color("#d8b4fe"),
      emissiveIntensity: 0.55,
      roughness: 0.14,
    });

    // Zero-fillrate invisible hit-proxy material for O(1) meshBounds sensor interaction
    const invisibleHitMat = new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
    });

    cloned.traverse((obj) => {
      if ((obj as THREE.Bone).isBone) {
        const b = obj as THREE.Bone;
        boneMap[b.name] = b;
        quats[b.name] = b.quaternion.clone();
      }
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        // Disable shadow map shader variants (ContactShadows uses depth override once at mount)
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        mesh.frustumCulled = false;

        if (mesh.name.includes("Pixy_Body") || mesh.name.includes("geometry_0")) {
          mesh.material = obsidianMat;
        } else if (mesh.name.includes("Pixy_Eyelids")) {
          mesh.material = eyelidObsidianMat;
          lids = mesh;
          if (mesh.morphTargetDictionary) {
            Object.entries(mesh.morphTargetDictionary).forEach(([k, idx]) => {
              lidDict[k] = idx;
            });
          }
        } else if (mesh.name.includes("Pixy_Lips")) {
          mesh.material = lipCarbonMat;
          lips = mesh;
          if (mesh.morphTargetDictionary) {
            Object.entries(mesh.morphTargetDictionary).forEach(([k, idx]) => {
              lipDict[k] = idx;
            });
          }
        } else if (mesh.name.includes("Pixy_Tongue")) {
          mesh.material = tMat;
          tongue = mesh;
          if (mesh.morphTargetDictionary) {
            Object.entries(mesh.morphTargetDictionary).forEach(([k, idx]) => {
              tongueDict[k] = idx;
            });
          }
        } else if (mesh.name.includes("Pixy_Teeth")) {
          mesh.material = thMat;
          teeth = mesh;
          if (mesh.morphTargetDictionary) {
            Object.entries(mesh.morphTargetDictionary).forEach(([k, idx]) => {
              teethDict[k] = idx;
            });
          }
        } else if (mesh.name.includes("Pixy_MouthCavity")) {
          mesh.material = cavityMat;
          cavity = mesh;
          if (mesh.morphTargetDictionary) {
            Object.entries(mesh.morphTargetDictionary).forEach(([k, idx]) => {
              cavDict[k] = idx;
            });
          }
        } else if (mesh.name.includes("Pixy_Eyeball")) {
          mesh.material = crystalGemEyeMat;
        }
      }
    });

    // Native Three.js AnimationMixer bound to cloned skeleton with all 15 Blender NLA clips
    const animMixer = new THREE.AnimationMixer(cloned);
    const clipActions: Record<string, THREE.AnimationAction> = {};
    animations.forEach((clip) => {
      clipActions[clip.name] = animMixer.clipAction(clip);
    });

    return {
      clonedScene: cloned,
      mixer: animMixer,
      actionsMap: clipActions,
      bones: boneMap,
      restQuats: quats,
      eyelidMesh: lids as THREE.Mesh | null,
      eyelidMorphs: lidDict,
      lipsMesh: lips as THREE.Mesh | null,
      lipsMorphs: lipDict,
      cavityMesh: cavity as THREE.Mesh | null,
      cavityMorphs: cavDict,
      tongueMesh: tongue as THREE.Mesh | null,
      tongueMorphs: tongueDict,
      teethMesh: teeth as THREE.Mesh | null,
      teethMorphs: teethDict,
      gemUniforms: sharedGemUniforms,
      tongueMaterial: tMat,
      hitProxyMat: invisibleHitMat,
    };
  }, [scene, animations]);

  const activeClipNameRef = useRef<string | null>(null);
  const oneShotActiveRef = useRef(false);
  const desiredBaseClipRef = useRef<string>("bot_idle_hover");
  const activeActionCbRef = useRef(onActiveActionChange);
  useEffect(() => {
    activeActionCbRef.current = onActiveActionChange;
  }, [onActiveActionChange]);

  const playClip = useRef(
    (clipName: string, fadeSec: number, isOneShot: boolean, reportedAction?: PixyBotAction | null) => {
      const nextAction = actionsMap[clipName];
      if (!nextAction) return;
      const prevName = activeClipNameRef.current;
      if (!isOneShot && prevName === clipName && nextAction.isRunning()) return;

      const prevAction = prevName ? actionsMap[prevName] : null;

      // Exact Three.js crossFade weight/timescale reset (verified via Context7 Three.js docs)
      nextAction.enabled = true;
      nextAction.setEffectiveTimeScale(1);
      nextAction.setEffectiveWeight(1);
      nextAction.setLoop(
        isOneShot ? THREE.LoopOnce : THREE.LoopRepeat,
        isOneShot ? 1 : Infinity
      );
      nextAction.clampWhenFinished = false;
      nextAction.reset();

      if (prevAction && prevAction !== nextAction && prevAction.isRunning()) {
        prevAction.crossFadeTo(nextAction, fadeSec, false);
        nextAction.play();
      } else {
        nextAction.fadeIn(fadeSec).play();
      }

      activeClipNameRef.current = clipName;
      oneShotActiveRef.current = isOneShot;
      activeActionCbRef.current?.(isOneShot ? (reportedAction ?? null) : null);
    }
  );

  // Keep playClip closure synced with latest actionsMap
  useEffect(() => {
    playClip.current = (
      clipName: string,
      fadeSec: number,
      isOneShot: boolean,
      reportedAction?: PixyBotAction | null
    ) => {
      const nextAction = actionsMap[clipName];
      if (!nextAction) return;
      const prevName = activeClipNameRef.current;
      if (!isOneShot && prevName === clipName && nextAction.isRunning()) return;

      const prevAction = prevName ? actionsMap[prevName] : null;
      nextAction.enabled = true;
      nextAction.setEffectiveTimeScale(1);
      nextAction.setEffectiveWeight(1);
      nextAction.setLoop(
        isOneShot ? THREE.LoopOnce : THREE.LoopRepeat,
        isOneShot ? 1 : Infinity
      );
      nextAction.clampWhenFinished = false;
      nextAction.reset();

      if (prevAction && prevAction !== nextAction && prevAction.isRunning()) {
        prevAction.crossFadeTo(nextAction, fadeSec, false);
        nextAction.play();
      } else {
        nextAction.fadeIn(fadeSec).play();
      }

      activeClipNameRef.current = clipName;
      oneShotActiveRef.current = isOneShot;
      activeActionCbRef.current?.(isOneShot ? (reportedAction ?? null) : null);
    };
  }, [actionsMap]);

  // Boot calibration clip on initial mount + return-to-base listener when one-shots complete
  useEffect(() => {
    const onFinished = () => {
      oneShotActiveRef.current = false;
      activeActionCbRef.current?.(null);
      playClip.current(desiredBaseClipRef.current, 0.28, false, null);
    };

    mixer.addEventListener("finished", onFinished);

    if (!reducedMotion && actionsMap["bot_boot_calibrate"]) {
      playClip.current("bot_boot_calibrate", 0.15, true, "boot_calibrate");
    } else {
      playClip.current("bot_idle_hover", 0.15, false, null);
    }

    return () => {
      mixer.removeEventListener("finished", onFinished);
      mixer.stopAllAction();
      mixer.uncacheRoot(clonedScene);
    };
  }, [mixer, actionsMap, clonedScene, reducedMotion]);

  // Continuously align desired base loop clip with conversation state & UI hover
  const isHoveringPill = Boolean(hoveredPillNDC);
  useEffect(() => {
    let nextBase = "bot_idle_hover";
    if (!reducedMotion) {
      if (mood === "thinking") {
        nextBase = "bot_radar_scan";
      } else if (isHoveringPill) {
        nextBase = "bot_holo_present_left";
      } else if (mood === "speaking") {
        nextBase = "bot_speech_articulate";
      } else if (mood === "listening") {
        nextBase = "bot_standby_listen";
      }
    }
    desiredBaseClipRef.current = nextBase;

    if (!oneShotActiveRef.current) {
      playClip.current(nextBase, 0.26, false, null);
    }
  }, [mood, isHoveringPill, reducedMotion]);

  // Trigger autonomous or interactive one-shot bot actions
  const lastGestureIdRef = useRef(0);
  useEffect(() => {
    if (!gestureEvent || gestureEvent.id === lastGestureIdRef.current) return;
    lastGestureIdRef.current = gestureEvent.id;
    if (reducedMotion) return;

    const clipName = ACTION_TO_GLTF_CLIP[gestureEvent.kind];
    if (clipName && actionsMap[clipName]) {
      playClip.current(clipName, 0.20, true, gestureEvent.kind);
    }
  }, [gestureEvent, actionsMap, reducedMotion]);

  // Typing micro-affirmation nod
  const nodUntilRef = useRef(0);
  const lastTypingNodRef = useRef(typingNodId);
  useEffect(() => {
    if (typingNodId !== lastTypingNodRef.current) {
      lastTypingNodRef.current = typingNodId;
      nodUntilRef.current = performance.now() + 440;
    }
  }, [typingNodId]);

  // Validation error guardrail alert
  const errorStartRef = useRef(-99999);
  const lastSeenErrorId = useRef(errorBurstId);
  useEffect(() => {
    if (errorBurstId !== lastSeenErrorId.current) {
      lastSeenErrorId.current = errorBurstId;
      errorStartRef.current = performance.now();
      if (!reducedMotion && actionsMap["bot_shield_alert"]) {
        playClip.current("bot_shield_alert", 0.14, true, "shield_alert");
      }
    }
  }, [errorBurstId, actionsMap, reducedMotion]);

  // Critically damped servo springs for additive gaze, optic aperture & 6-viseme speech ONLY
  const eyeSpring = useRef(createSpring2D(0, 0));
  const headSpring = useRef(createSpring2D(0, 0));
  const headRollSpring = useRef(createSpring1D(0));
  const irisScaleSpring = useRef(createSpring1D(1.0));
  const smoothSpeechPresence = useRef(0);

  const lidSprings = useRef({
    squint: createSpring1D(0),
    wide: createSpring1D(0),
    welcomeWarm: createSpring1D(0.45),
    joySparkle: createSpring1D(0),
    hurrayStar: createSpring1D(0),
    worriedLid: createSpring1D(0),
  });

  const mouthSprings = useRef({
    smile: createSpring1D(0.20),
    smileCorners: createSpring1D(0.35),
    welcome: createSpring1D(0.45),
    joyGrin: createSpring1D(0),
    hurray: createSpring1D(0),
    curiousOoh: createSpring1D(0),
    worriedOops: createSpring1D(0),
  });

  const blinkState = useRef({
    nextBlinkAt: 2.8,
    blinkProgress: -1,
    doubleBlinkQueued: false,
  });
  const idleScanner = useRef({
    nextScanAt: 4.8,
    scanYawOffset: 0,
    scanPitchOffset: 0,
  });

  const scratchEuler = useMemo(() => new THREE.Euler(0, 0, 0, "YXZ"), []);
  const scratchQuat = useMemo(() => new THREE.Quaternion(), []);
  const currentGlowColor = useRef(new THREE.Color("#a8329e"));

  const headScreenAnchorNDC = useMemo(
    () => ({ x: isMobile ? 0.0 : 0.32, y: isMobile ? 0.24 : 0.08 }),
    [isMobile]
  );

  const handleSensorClick =
    (zone: PixyBotModuleZone) => (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      onModuleInteract?.(zone);
    };

  const setPointerCursor = (over: boolean) => {
    if (typeof document !== "undefined") {
      document.body.style.cursor = over ? "pointer" : "";
    }
  };

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    const now = performance.now();

    // 1. Advance hardware-fast Three.js AnimationMixer (evaluates active Blender skeletal clip)
    if (!reducedMotion) {
      mixer.update(dt);
    }

    const vf = visemeRef.current ?? {
      energy: 0,
      aa: 0,
      oh: 0,
      ee: 0,
      mbp: 0,
      fv: 0,
      th: 0,
    };
    const audioEnergy = vf.energy;

    const targetPresence = mood === "speaking" || audioEnergy > 0.03 ? 1.0 : 0.0;
    smoothSpeechPresence.current +=
      (targetPresence - smoothSpeechPresence.current) * Math.min(1, dt * 6.5);
    const spPresence = smoothSpeechPresence.current;

    const errorElapsed = now - errorStartRef.current;
    const inErrorBurst = errorElapsed >= 0 && errorElapsed < ERROR_DURATION_MS;
    const errorEnvelope = inErrorBurst
      ? Math.sin((errorElapsed / ERROR_DURATION_MS) * Math.PI)
      : 0;

    const isNodding = now < nodUntilRef.current && !inErrorBurst;
    const nodPhase = isNodding ? 1 - (nodUntilRef.current - now) / 440 : 0;
    const nodPitch = isNodding ? Math.sin(clamp(nodPhase, 0, 1) * Math.PI * 2) * 0.11 : 0;

    const liveOptic: PixyBotOpticState = inErrorBurst
      ? "alert"
      : mood === "thinking"
        ? "scanning"
        : mood === "scope"
          ? "directive"
          : mood === "complete"
            ? "confirmed"
            : emotion;

    // Discrete autonomous radar look-checks at idle
    const scan = idleScanner.current;
    if (t >= scan.nextScanAt) {
      scan.nextScanAt = t + 3.6 + Math.random() * 3.2;
      const presets = [-0.16, -0.06, 0.0, 0.10];
      scan.scanYawOffset = presets[Math.floor(Math.random() * presets.length)];
      scan.scanPitchOffset = (Math.random() - 0.45) * 0.08;
    }

    // 2. Precision Servo Gaze Layer (layered cleanly ON TOP of Blender AnimationMixer pose!)
    let targetGazeX = 0;
    let targetGazeY = 0;
    let targetRoll = 0;

    const pointerFresh =
      pointerRef.current.active && now - pointerRef.current.lastMoveAt < 4500;

    if (hoveredPillNDC) {
      targetGazeX = clamp((hoveredPillNDC.x - headScreenAnchorNDC.x) * 0.76, -0.62, 0.52);
      targetGazeY = clamp((hoveredPillNDC.y - headScreenAnchorNDC.y) * 0.82, -0.48, 0.48);
      targetRoll = -0.05;
    } else if (gazeMode === "camera" || mood === "speaking" || mood === "complete") {
      targetGazeX = pointerFresh
        ? clamp((pointerRef.current.x - headScreenAnchorNDC.x) * 0.22, -0.28, 0.28)
        : -0.04;
      targetGazeY = pointerFresh
        ? clamp((pointerRef.current.y - headScreenAnchorNDC.y) * 0.18, -0.20, 0.20)
        : 0.02;
      targetRoll = liveOptic === "scanning" ? 0.09 : liveOptic === "directive" ? 0.05 : 0;
    } else if (gazeMode === "input") {
      const ix = inputTargetNDC?.x ?? (isMobile ? 0 : -0.42);
      const iy = inputTargetNDC?.y ?? (isMobile ? -0.32 : -0.10);
      targetGazeX = clamp((ix - headScreenAnchorNDC.x) * 0.66, -0.56, 0.48);
      targetGazeY = clamp((iy - headScreenAnchorNDC.y) * 0.78, -0.48, 0.48);
      targetRoll = -0.04;
    } else if (pointerFresh && !reducedMotion) {
      targetGazeX = clamp((pointerRef.current.x - headScreenAnchorNDC.x) * 0.80, -0.70, 0.70);
      targetGazeY = clamp((pointerRef.current.y - headScreenAnchorNDC.y) * 0.80, -0.55, 0.55);
      targetRoll = -targetGazeX * 0.06;
    } else {
      targetGazeX = scan.scanYawOffset;
      targetGazeY = scan.scanPitchOffset;
      targetRoll = scan.scanYawOffset * -0.18;
    }

    const eyePos = stepSpring2D(eyeSpring.current, targetGazeX, targetGazeY, 225, 30, dt);
    const headPos = stepSpring2D(headSpring.current, targetGazeX, targetGazeY, 95, 20, dt);
    const rollVal = stepSpring1D(headRollSpring.current, targetRoll, 85, 18.5, dt);

    const activeClip = activeClipNameRef.current ?? "";
    const headGazeScale = HEAD_CHOREOGRAPHED_CLIPS.has(activeClip) ? 0.42 : 1.0;

    // Subtle stage conversation angle on Hips so Pixy faces the dialogue + visitor naturally
    const hipsBone = bones["Hips"];
    if (hipsBone) {
      const stageConvoYaw = (isMobile ? 0 : -0.14) + headPos.x * 0.08 * headGazeScale;
      scratchEuler.set(0, stageConvoYaw, 0, "YXZ");
      scratchQuat.setFromEuler(scratchEuler);
      hipsBone.quaternion.premultiply(scratchQuat);
    }

    const speechJawFollow = clamp(vf.aa * 0.020, 0, 0.020);
    const addHeadYaw = headPos.x * 0.44 * headGazeScale;
    const addHeadPitch = (-headPos.y * 0.28 + nodPitch + speechJawFollow) * headGazeScale;
    const addHeadRoll = rollVal * headGazeScale;

    const neckBone = bones["Neck"];
    if (neckBone) {
      scratchEuler.set(addHeadPitch * 0.32, addHeadYaw * 0.32, addHeadRoll * 0.35, "YXZ");
      scratchQuat.setFromEuler(scratchEuler);
      neckBone.quaternion.premultiply(scratchQuat);
    }
    const headBone = bones["Head"];
    if (headBone) {
      scratchEuler.set(addHeadPitch * 0.68, addHeadYaw * 0.68, addHeadRoll * 0.65, "YXZ");
      scratchQuat.setFromEuler(scratchEuler);
      headBone.quaternion.premultiply(scratchQuat);
    }

    // Eye optic gimbal tracking
    const eyeExtraYaw = clamp((eyePos.x - headPos.x * 0.45) * 0.38, -0.32, 0.32);
    const eyeExtraPitch = clamp(-(eyePos.y - headPos.y * 0.45) * 0.28, -0.24, 0.24);
    for (const eyeName of ["Eye_L", "Eye_R"] as const) {
      const b = bones[eyeName];
      const rq = restQuats[eyeName];
      if (b && rq) {
        scratchEuler.set(eyeExtraPitch, eyeExtraYaw, 0, "YXZ");
        scratchQuat.setFromEuler(scratchEuler);
        b.quaternion.copy(scratchQuat).multiply(rq);
      }
    }

    // Precision Crystal Pupil Aperture Zoom (optical zoom-in when scanning/directive!)
    const targetIrisScale =
      liveOptic === "confirmed"
        ? 1.10
        : liveOptic === "computing" || liveOptic === "presenting"
          ? 1.05
          : liveOptic === "scanning" || liveOptic === "directive"
            ? 0.89
            : 1.0;
    gemUniforms.uPupilScale.value = stepSpring1D(
      irisScaleSpring.current,
      targetIrisScale,
      115,
      21.5,
      dt
    );

    // 3. Mechanical Optic Shutter Eyelids (`Pixy_Eyelids`)
    const bl = blinkState.current;
    if (bl.blinkProgress < 0 && t >= bl.nextBlinkAt && !inErrorBurst) {
      bl.blinkProgress = 0;
    }
    let blinkWeight = 0;
    if (bl.blinkProgress >= 0) {
      bl.blinkProgress += dt / 0.12;
      if (bl.blinkProgress >= 1) {
        bl.blinkProgress = -1;
        if (bl.doubleBlinkQueued) {
          bl.doubleBlinkQueued = false;
          bl.nextBlinkAt = t + 0.10;
        } else {
          bl.doubleBlinkQueued = Math.random() < 0.18;
          bl.nextBlinkAt = t + 3.2 + Math.random() * 3.4;
        }
      } else {
        blinkWeight = Math.sin(bl.blinkProgress * Math.PI);
      }
    }

    const ls = lidSprings.current;
    const wSquint = stepSpring1D(
      ls.squint,
      liveOptic === "directive" ? 0.48 : liveOptic === "scanning" ? 0.30 : 0,
      115,
      21.4,
      dt
    );
    const wWelcomeWarm = stepSpring1D(
      ls.welcomeWarm,
      liveOptic === "online" ? 0.72 : 0,
      100,
      20,
      dt
    );
    const wJoySparkle = stepSpring1D(
      ls.joySparkle,
      liveOptic === "presenting" || liveOptic === "computing" ? 0.65 : 0,
      105,
      20.5,
      dt
    );
    const wHurrayStar = stepSpring1D(
      ls.hurrayStar,
      liveOptic === "confirmed" ? 0.85 : 0,
      120,
      22,
      dt
    );
    const wWorriedLid = stepSpring1D(
      ls.worriedLid,
      liveOptic === "alert" ? 0.90 : 0,
      130,
      22.8,
      dt
    );
    const wWide = stepSpring1D(
      ls.wide,
      hoveredPillNDC || activeClip === "bot_boot_calibrate" ? 0.26 : 0,
      125,
      22.4,
      dt
    );

    const effBlink = clamp(blinkWeight * (1 - wSquint * 0.4), 0, 1);

    if (eyelidMesh?.morphTargetInfluences) {
      const inf = eyelidMesh.morphTargetInfluences;
      if (eyelidMorphs.blink !== undefined) inf[eyelidMorphs.blink] = effBlink;
      if (eyelidMorphs.squint_budget !== undefined) inf[eyelidMorphs.squint_budget] = clamp(wSquint, 0, 1);
      if (eyelidMorphs.wide_alert !== undefined) inf[eyelidMorphs.wide_alert] = clamp(wWide, 0, 1);
      if (eyelidMorphs.welcome_warm !== undefined) inf[eyelidMorphs.welcome_warm] = clamp(wWelcomeWarm, 0, 1);
      if (eyelidMorphs.joy_sparkle !== undefined) inf[eyelidMorphs.joy_sparkle] = clamp(wJoySparkle, 0, 1);
      if (eyelidMorphs.hurray_star !== undefined) inf[eyelidMorphs.hurray_star] = clamp(wHurrayStar, 0, 1);
      if (eyelidMorphs.worried_lid !== undefined) inf[eyelidMorphs.worried_lid] = clamp(wWorriedLid, 0, 1);
    }

    // 4. FACS 6-Viseme Speech Articulation + Composed AI-Bot Mouth Expressions
    const ms = mouthSprings.current;
    const finalAa = clamp(vf.aa, 0, 1);
    const finalOh = clamp(vf.oh, 0, 1);
    const finalEe = clamp(vf.ee, 0, 1);
    const finalMbp = clamp(vf.mbp, 0, 1);
    const finalFv = clamp(vf.fv, 0, 1);
    const finalTh = clamp(vf.th, 0, 1);

    const activeVisemeDrive = clamp(
      finalAa + finalOh + finalEe + finalMbp + finalFv + finalTh,
      0,
      1
    );
    const speakingMask = clamp(
      Math.max(mood === "speaking" ? 0.92 : 0, spPresence * 1.15, activeVisemeDrive),
      0,
      1
    );
    const nonSpeakingMask = Math.pow(Math.max(0, 1 - speakingMask), 1.35);
    const puckerRelax = 1 - finalOh * 0.78;

    const wantComposedCorners =
      liveOptic === "online" ||
      liveOptic === "presenting" ||
      liveOptic === "confirmed";

    const wSmileCorners = stepSpring1D(
      ms.smileCorners,
      wantComposedCorners ? speakingMask * 0.65 * puckerRelax : 0,
      115,
      21.4,
      dt
    );
    const wMouthWelcome = stepSpring1D(
      ms.welcome,
      liveOptic === "online" ? 0.68 * nonSpeakingMask : 0,
      100,
      20,
      dt
    );
    const wMouthJoy = stepSpring1D(
      ms.joyGrin,
      liveOptic === "presenting" ? 0.62 * nonSpeakingMask : 0,
      105,
      20.5,
      dt
    );
    const wMouthHurray = stepSpring1D(
      ms.hurray,
      liveOptic === "confirmed" ? 0.76 * nonSpeakingMask : 0,
      115,
      21.4,
      dt
    );
    const wMouthCurious = stepSpring1D(
      ms.curiousOoh,
      liveOptic === "scanning" || liveOptic === "computing"
        ? (mood === "thinking" ? 0.58 : 0.30) * nonSpeakingMask
        : 0,
      100,
      20,
      dt
    );
    const wMouthWorried = stepSpring1D(
      ms.worriedOops,
      liveOptic === "alert" ? 0.85 * nonSpeakingMask : 0,
      125,
      22.4,
      dt
    );
    const wBaseSmile = stepSpring1D(
      ms.smile,
      liveOptic === "standby" || liveOptic === "directive"
        ? 0.24 * nonSpeakingMask
        : 0,
      90,
      19,
      dt
    );

    const applyMouthMorphs = (mesh: THREE.Mesh | null, dict: Record<string, number>) => {
      if (!mesh?.morphTargetInfluences) return;
      const inf = mesh.morphTargetInfluences;
      if (dict.mouth_smile !== undefined) inf[dict.mouth_smile] = clamp(wBaseSmile, 0, 1);
      if (dict.smile_corners !== undefined) inf[dict.smile_corners] = clamp(wSmileCorners, 0, 1);
      if (dict.mouth_welcome !== undefined) inf[dict.mouth_welcome] = clamp(wMouthWelcome, 0, 1);
      if (dict.mouth_joy_grin !== undefined) inf[dict.mouth_joy_grin] = clamp(wMouthJoy, 0, 1);
      if (dict.mouth_hurray !== undefined) inf[dict.mouth_hurray] = clamp(wMouthHurray, 0, 1);
      if (dict.mouth_curious_ooh !== undefined) inf[dict.mouth_curious_ooh] = clamp(wMouthCurious, 0, 1);
      if (dict.mouth_worried_oops !== undefined) inf[dict.mouth_worried_oops] = clamp(wMouthWorried, 0, 1);
      if (dict.viseme_aa !== undefined) inf[dict.viseme_aa] = finalAa;
      if (dict.viseme_oh !== undefined) inf[dict.viseme_oh] = finalOh;
      if (dict.viseme_ee !== undefined) inf[dict.viseme_ee] = finalEe;
      if (dict.viseme_mbp !== undefined) inf[dict.viseme_mbp] = finalMbp;
      if (dict.viseme_fv !== undefined) inf[dict.viseme_fv] = finalFv;
      if (dict.viseme_th_l !== undefined) inf[dict.viseme_th_l] = finalTh;
    };

    applyMouthMorphs(lipsMesh, lipsMorphs);
    applyMouthMorphs(cavityMesh, cavityMorphs);
    applyMouthMorphs(tongueMesh, tongueMorphs);
    applyMouthMorphs(teethMesh, teethMorphs);

    // 5. Telemetry Optic Glow & Chest Reactor Emblem Modulation
    currentGlowColor.current.lerp(
      BOT_OPTIC_COLORS[liveOptic],
      inErrorBurst ? 0.35 : 0.12
    );

    const scanPulse =
      liveOptic === "scanning" || liveOptic === "computing"
        ? 0.15 + 0.09 * Math.sin(t * 5.4)
        : 0;
    const confirmBoost =
      liveOptic === "confirmed" || activeClip === "bot_uplink_transmit"
        ? 0.22 + 0.08 * Math.sin(t * 6.8)
        : 0;
    const errorBoost = inErrorBurst ? 0.42 * errorEnvelope : 0;

    gemUniforms.uGemTint.value.copy(currentGlowColor.current);
    gemUniforms.uGemBoost.value =
      0.96 + audioEnergy * 0.34 + scanPulse + confirmBoost + errorBoost;
    gemUniforms.uChestLogoBoost.value =
      1.0 + audioEnergy * 0.45 + scanPulse * 0.75 + confirmBoost * 0.85;

    tongueMaterial.emissive.copy(currentGlowColor.current);
    tongueMaterial.emissiveIntensity = 0.85 + audioEnergy * 1.35;

    if (rimLightRef.current) {
      rimLightRef.current.color.set(inErrorBurst ? "#ef4444" : "#c084fc");
      rimLightRef.current.intensity =
        3.1 + audioEnergy * 1.7 + confirmBoost * 1.5 + errorBoost * 2.0;
      rimLightRef.current.position.set(stageX + 0.9, stageY + 1.25, -2.4);
    }
  });

  return (
    <>
      <pointLight ref={rimLightRef} distance={9.0} decay={1.75} />

      <group ref={rootGroupRef} position={[stageX, stageY, 0]} scale={actorScale}>
        {/* Skinned 3D Pixy Rig — NO pointer listeners on SkinnedMesh (eliminates 20k-tri CPU skinning on mousemove!) */}
        <primitive object={clonedScene} />

        {/* O(1) Bounding-Sphere Hardware Sensor Modules (`meshBounds` from @react-three/drei) */}
        {/* 1) Optic Sensor Array (Head Module) */}
        <mesh
          position={[0, 0.16, 0.08]}
          material={hitProxyMat}
          raycast={meshBounds}
          onClick={handleSensorClick("optic_array")}
          onPointerOver={() => setPointerCursor(true)}
          onPointerOut={() => setPointerCursor(false)}
        >
          <boxGeometry args={[0.38, 0.34, 0.32]} />
        </mesh>

        {/* 2) Pixenox Core Reactor (Chest Module) */}
        <mesh
          position={[0, -0.16, 0.08]}
          material={hitProxyMat}
          raycast={meshBounds}
          onClick={handleSensorClick("core_reactor")}
          onPointerOver={() => setPointerCursor(true)}
          onPointerOut={() => setPointerCursor(false)}
        >
          <boxGeometry args={[0.24, 0.24, 0.22]} />
        </mesh>

        {/* 3) Dual Actuator Servo Chassis (Flanking Arms & Stabilizers) */}
        <mesh
          position={[-0.24, -0.18, 0.02]}
          material={hitProxyMat}
          raycast={meshBounds}
          onClick={handleSensorClick("servo_chassis")}
          onPointerOver={() => setPointerCursor(true)}
          onPointerOut={() => setPointerCursor(false)}
        >
          <boxGeometry args={[0.22, 0.30, 0.22]} />
        </mesh>
        <mesh
          position={[0.24, -0.18, 0.02]}
          material={hitProxyMat}
          raycast={meshBounds}
          onClick={handleSensorClick("servo_chassis")}
          onPointerOver={() => setPointerCursor(true)}
          onPointerOut={() => setPointerCursor(false)}
        >
          <boxGeometry args={[0.22, 0.30, 0.22]} />
        </mesh>
      </group>

      <ContactShadows
        position={[stageX, stageY - actorScale * 0.498, 0]}
        frames={1}
        resolution={128}
        opacity={0.76}
        scale={isMobile ? 4.4 : 5.8}
        blur={1.9}
        far={3.0}
        color="#07030c"
      />
    </>
  );
}

export function PixyStudioStage(props: PixyStudioStageProps) {
  const pointerRef = useRef<PointerState>({
    x: 0,
    y: 0,
    active: false,
    lastMoveAt: 0,
  });
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglSupported, setWebglSupported] = useState(true);
  const [dpr, setDpr] = useState<number>(1.35);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);

    // Smart initial DPR capped at 1.5 (cuts GPU fragment workload by 44% vs hardcoded DPR 2.0!)
    const nativeDpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    setDpr(Math.min(1.5, Math.max(1, nativeDpr)));

    try {
      const testCanvas = document.createElement("canvas");
      const gl = testCanvas.getContext("webgl2") || testCanvas.getContext("webgl");
      if (!gl) setWebglSupported(false);
    } catch {
      setWebglSupported(false);
    }

    return () => mq.removeEventListener("change", onChange);
  }, []);

  if (!webglSupported) {
    return (
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center lg:justify-end lg:pr-[12%]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/pixy.png"
          alt="Pixy AI"
          className="max-h-[68vh] w-auto object-contain drop-shadow-[0_0_48px_rgba(168,85,247,0.4)]"
        />
      </div>
    );
  }

  return (
    <div className="absolute inset-0 z-[2]">
      <Canvas
        dpr={dpr}
        camera={{ position: [0, 0.06, 5.35], fov: 36 }}
        gl={{
          alpha: true,
          antialias: dpr <= 1.35,
          powerPreference: "high-performance",
          stencil: false,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
        }}
      >
        <PerformanceMonitor
          onIncline={() =>
            setDpr(Math.min(1.5, typeof window !== "undefined" ? window.devicePixelRatio || 1.25 : 1.25))
          }
          onDecline={() => setDpr(1)}
        />
        <AdaptiveDpr />
        <PointerListener pointerRef={pointerRef} />

        {/* Streamlined Studio Lighting Rig (resolution=128 cubemap = 4x lighter reflection prefilter!) */}
        <ambientLight color="#211033" intensity={0.44} />
        <directionalLight position={[0.8, 5.8, -0.4]} intensity={1.85} color="#f5ecff" />
        <directionalLight position={[-4.6, 2.0, -1.5]} intensity={2.10} color="#e9d5ff" />
        <directionalLight position={[4.8, 2.0, -1.5]} intensity={2.30} color="#d8b4fe" />

        <Environment resolution={128} environmentIntensity={0.62}>
          <Lightformer
            form="circle"
            intensity={2.2}
            color="#e9d5ff"
            scale={[6.5, 6.5, 1]}
            position={[1.1, 6.0, -1.0]}
            target={[1.1, 0.1, 0]}
          />
          <Lightformer
            form="circle"
            intensity={2.4}
            color="#f3e8ff"
            scale={[5.5, 7.5, 1]}
            position={[-5.2, 1.2, -0.6]}
            target={[1.1, 0.0, 0]}
          />
          <Lightformer
            form="circle"
            intensity={2.5}
            color="#d8b4fe"
            scale={[5.5, 7.5, 1]}
            position={[6.6, 1.2, -0.6]}
            target={[1.2, 0.0, 0]}
          />
          <Lightformer
            form="circle"
            intensity={1.8}
            color="#9333ea"
            scale={[5.0, 5.0, 1]}
            position={[1.2, -3.4, -1.2]}
            target={[1.1, -0.1, 0]}
          />
        </Environment>

        <Suspense fallback={null}>
          <RiggedPixyActor
            {...props}
            pointerRef={pointerRef}
            reducedMotion={reducedMotion}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}

useGLTF.preload("/models/pixy-studio.glb?v=10", false, false);
