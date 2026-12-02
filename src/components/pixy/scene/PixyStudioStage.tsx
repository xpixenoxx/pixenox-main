"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, meshBounds, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { PixyVisemeFrame } from "../audio/usePixyAudio";
import type { PixyAutonomousGesture } from "../ui/StudioControls";
import { PixyNameTablet } from "./PixyNameTablet";
import { PixyServicesTablet } from "./PixyServicesTablet";
import {
  DualTabletValidationResult,
  PixyDualFieldTablet,
} from "./PixyDualFieldTablet";
import { PixyNotesTablet, PixyNotesTabletMode } from "./PixyNotesTablet";
import {
  clamp,
  createSpring1D,
  createSpring2D,
  PixyComputingStyle,
  PixyEmotion,
  PixyGazeMode,
  PixyReactiveMood,
  PixySpeechGestureStyle,
  stepSpring1D,
  stepSpring2D,
} from "./springMath";

export type PixyTouchZone = "crown_pet" | "face_boop" | "belly_tickle";

export interface PixyStudioStageProps {
  mood: PixyReactiveMood;
  emotion?: PixyEmotion;
  gazeMode: PixyGazeMode;
  /** Context-matched conversational hand-gesture choreography while Pixy speaks to the user */
  speechStyle?: PixySpeechGestureStyle;
  /** Context-matched interactive bot action while "PIXY IS COMPUTING" is shown between lines/steps */
  computingStyle?: PixyComputingStyle;
  /** When true, Pixy holds up the obsidian-glass Services Tablet and presents the arenas */
  showServicesTablet?: boolean;
  /** When true, the Services Tablet screen is mounted */
  servicesInteractive?: boolean;
  servicesDisabled?: boolean;
  wildcardRejectCount?: number;
  onSelectService?: (serviceTitle: string) => void;
  onServiceHoverSfx?: () => void;
  /** When true, Pixy holds up the obsidian-glass Tablet and points to the Name input */
  showNameTablet?: boolean;
  nameTabletInteractive?: boolean;
  nameInitialValue?: string;
  nameErrorMessage?: string | null;
  validateName?: (val: string) => string | null;
  onNameFocusChange?: (focused: boolean, ndc: { x: number; y: number } | null) => void;
  onNameTypingPulse?: () => void;
  onNameValidationError?: (msg: string) => void;
  onNameClearError?: () => void;
  onNameHoverSfx?: () => void;
  onNameSubmit?: (val: string) => void;
  /** When true, Pixy holds up the obsidian-glass Tablet for Company & Role */
  showCompanyTablet?: boolean;
  companyTabletInteractive?: boolean;
  companyInitialValue?: string;
  roleInitialValue?: string;
  companyErrorMessage?: string | null;
  validateCompany?: (company: string, role: string) => DualTabletValidationResult;
  onCompanyFocusChange?: (focused: boolean, ndc: { x: number; y: number } | null) => void;
  onCompanyTypingPulse?: () => void;
  onCompanyValidationError?: (msg: string) => void;
  onCompanyClearError?: () => void;
  onCompanyHoverSfx?: () => void;
  onCompanySubmit?: (company: string, role: string) => void;
  /** When true, Pixy holds up the obsidian-glass Tablet for Email & Phone */
  showEmailTablet?: boolean;
  emailTabletInteractive?: boolean;
  emailInitialValue?: string;
  phoneInitialValue?: string;
  emailErrorMessage?: string | null;
  validateEmail?: (email: string, phone: string) => DualTabletValidationResult;
  onEmailFocusChange?: (focused: boolean, ndc: { x: number; y: number } | null) => void;
  onEmailTypingPulse?: () => void;
  onEmailValidationError?: (msg: string) => void;
  onEmailClearError?: () => void;
  onEmailHoverSfx?: () => void;
  onEmailSubmit?: (email: string, phone: string) => void;
  /** When true, Pixy holds up the Notes/Check Tablet facing Pixy during the computing gap */
  showNotesTablet?: boolean;
  notesTabletMode?: PixyNotesTabletMode;
  inputTargetNDC?: { x: number; y: number } | null;
  hoveredPillNDC?: { x: number; y: number } | null;
  errorBurstId: number;
  /** Autonomous context-driven AI-bot gesture pushed from conversation state */
  gestureEvent?: { id: number; kind: PixyAutonomousGesture } | null;
  typingNodId?: number;
  visemeRef: React.RefObject<PixyVisemeFrame>;
  onTouchZone?: (zone: PixyTouchZone) => void;
}

interface PointerState {
  x: number;
  y: number;
  active: boolean;
  lastMoveAt: number;
}

/**
 * Cohesive Pixenox Royal Amethyst & Imperial Violet Gem Palette
 * (Rich saturated jewel tones — never pale cyan/whitewashed, harmonized with Pixenox #2e1065/#8b5cf6 brand).
 */
const BOT_OPTIC_COLORS: Record<PixyEmotion, THREE.Color> = {
  welcoming: new THREE.Color("#a8329e"),
  flirty: new THREE.Color("#b833a8"),
  joy: new THREE.Color("#c038b5"),
  spin: new THREE.Color("#9d34b8"),
  hurray: new THREE.Color("#cc3ec0"),
  curious: new THREE.Color("#9333ea"),
  sassy: new THREE.Color("#a22cb0"),
  oops: new THREE.Color("#ef4444"),
  neutral: new THREE.Color("#a6329c"),
};

function PointerListener({ pointerRef }: { pointerRef: React.MutableRefObject<PointerState> }) {
  useEffect(() => {
    const update = (clientX: number, clientY: number) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      const nx = (clientX / w) * 2 - 1;
      const ny = -((clientY / h) * 2 - 1);
      if (
        Math.abs(nx - pointerRef.current.x) > 0.003 ||
        Math.abs(ny - pointerRef.current.y) > 0.003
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

const ERROR_DURATION_MS = 860;
const DRAMATIC_REJECT_DURATION_MS = 1850;
const WINK_DURATION_MS = 540; // Snappy cheeky chevron wink matching reference motion!

function evalWinkCurve(phase01: number): number {
  if (phase01 <= 0 || phase01 >= 1) return 0;
  if (phase01 < 0.16) {
    const u = phase01 / 0.16;
    return u * u * (3 - 2 * u);
  }
  if (phase01 < 0.64) {
    return 1.0;
  }
  const u = (1.0 - phase01) / 0.36;
  return u * u * (3 - 2 * u);
}

function RiggedPixyActor({
  mood,
  emotion = "welcoming",
  gazeMode,
  speechStyle = "greet_open",
  computingStyle = "chin_ponder",
  showServicesTablet = false,
  servicesInteractive = false,
  servicesDisabled = false,
  wildcardRejectCount = 0,
  onSelectService,
  onServiceHoverSfx,
  showNameTablet = false,
  nameTabletInteractive = false,
  nameInitialValue = "",
  nameErrorMessage = null,
  validateName,
  onNameFocusChange,
  onNameTypingPulse,
  onNameValidationError,
  onNameClearError,
  onNameHoverSfx,
  onNameSubmit,
  showCompanyTablet = false,
  companyTabletInteractive = false,
  companyInitialValue = "",
  roleInitialValue = "",
  companyErrorMessage = null,
  validateCompany,
  onCompanyFocusChange,
  onCompanyTypingPulse,
  onCompanyValidationError,
  onCompanyClearError,
  onCompanyHoverSfx,
  onCompanySubmit,
  showEmailTablet = false,
  emailTabletInteractive = false,
  emailInitialValue = "",
  phoneInitialValue = "",
  emailErrorMessage = null,
  validateEmail,
  onEmailFocusChange,
  onEmailTypingPulse,
  onEmailValidationError,
  onEmailClearError,
  onEmailHoverSfx,
  onEmailSubmit,
  showNotesTablet = false,
  notesTabletMode = "note",
  inputTargetNDC,
  hoveredPillNDC,
  errorBurstId,
  gestureEvent,
  typingNodId = 0,
  visemeRef,
  onTouchZone,
  pointerRef,
  reducedMotion,
}: RiggedPixyActorProps) {
  const { scene } = useGLTF("/models/pixy-studio.glb?v=10", false, false);
  const { size } = useThree();

  // Bold, commanding hero scale on stage (~86% viewport height, cleanly clearing top nav & grounded on floor!)
  const isMobile = size.width < 1024;
  const stageX = isMobile ? 0 : 1.28;
  const stageY = isMobile ? 0.34 : -0.06;
  const actorScale = isMobile ? 2.26 : 2.98;

  const rootGroupRef = useRef<THREE.Group>(null);
  const rimLightRef = useRef<THREE.PointLight>(null);

  const {
    clonedScene,
    bones,
    restQuats,
    invRestQuats,
    browsMesh,
    browsMorphs,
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
    lipMaterial,
  } = useMemo(() => {
    const cloned = cloneSkeleton(scene) as THREE.Group;

    const boneMap: Record<string, THREE.Bone> = {};
    const quats: Record<string, THREE.Quaternion> = {};
    const invQuats: Record<string, THREE.Quaternion> = {};

    let brows: THREE.Mesh | null = null;
    let lids: THREE.Mesh | null = null;
    let lips: THREE.Mesh | null = null;
    let cavity: THREE.Mesh | null = null;
    let tongue: THREE.Mesh | null = null;
    let teeth: THREE.Mesh | null = null;

    const browDict: Record<string, number> = {};
    const lidDict: Record<string, number> = {};
    const lipDict: Record<string, number> = {};
    const cavDict: Record<string, number> = {};
    const tongueDict: Record<string, number> = {};
    const teethDict: Record<string, number> = {};

    // Placeholder 1x1 black texture swapped seamlessly once /logo.jpg decodes (no Suspense error risk!)
    const placeholderLogoTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    placeholderLogoTex.needsUpdate = true;

    // Shared reactive uniforms for Pixy's Faceted Crystal Gem Eyes & Backlit Chest Pixenox Emblem
    const sharedGemUniforms = {
      uGemTint: { value: new THREE.Color("#a8329e") },
      uGemBoost: { value: 1.0 },
      uPupilScale: { value: 1.0 },
      uEyeGazeL: { value: new THREE.Vector2(0, 0) },
      uEyeGazeR: { value: new THREE.Vector2(0, 0) },
      uEyeWide: { value: 0.0 },
      uEyeBlink: { value: 0.0 },
      uEyeHappy: { value: 0.0 },
      uEyeWarm: { value: 0.0 },
      uEyeHalfLid: { value: 0.0 },
      uEyeHalfBlink: { value: 0.0 },
      uEyeSassy: { value: 0.0 },
      uEyeWorried: { value: 0.0 },
      uEyeWinkL: { value: 0.0 },
      uEyeWinkR: { value: 0.0 },
      uEyeQuiver: { value: 0.0 },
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

    // Silky Smoked-Amethyst Obsidian Ceramic Chassis + Conformal Backlit Pixenox Chest Emblem!
    const obsidianMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#11071a"),
      roughness: 0.21,
      metalness: 0.22,
      ior: 1.56,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
      sheen: 0.65,
      sheenRoughness: 0.32,
      sheenColor: new THREE.Color("#5b21b6"),
      specularIntensity: 0.9,
      specularColor: new THREE.Color("#e9d5ff"),
      envMapIntensity: 0.68,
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
          `// 1) Continuous view-space Fresnel silhouette rim so horns, cheeks, arms & hands read with silky luxury!
           vec3 viewDirFrag = normalize(vViewPosition);
           float ndv = clamp(dot(normal, viewDirFrag), 0.0, 1.0);
           float rimSoft = pow(1.0 - ndv, 2.8);
           float rimSharp = pow(1.0 - ndv, 5.5);
           vec3 plumRim = vec3(0.26, 0.09, 0.42) * rimSoft * 0.55;
           vec3 pearlRim = vec3(0.78, 0.66, 0.94) * rimSharp * 0.48;
           gl_FragColor.rgb += plumRim + pearlRim;

           // 2) Crisp, High-Contrast Conformal Pixenox Emblem on Front Chest (moves 100% with Spine skinning!)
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
               float logoStroke = smoothstep(0.30, 0.66, rawLogo) * chestFrontMask;

               // Soft 4-tap backlit royal-amethyst halo framing the crisp platinum-white Pixenox mark
               float h1 = texture2D(uChestLogoTex, chestUV + vec2(0.014, 0.0)).r;
               float h2 = texture2D(uChestLogoTex, chestUV - vec2(0.014, 0.0)).r;
               float h3 = texture2D(uChestLogoTex, chestUV + vec2(0.0, 0.014)).r;
               float h4 = texture2D(uChestLogoTex, chestUV - vec2(0.0, 0.014)).r;
               float haloRing = clamp((h1 + h2 + h3 + h4) * 0.28 - logoStroke * 0.65, 0.0, 1.0) * chestFrontMask;

               vec3 haloGlow = mix(vec3(0.58, 0.22, 0.92), uChestGlowTint, 0.45) * haloRing * 0.46 * uChestLogoBoost;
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

    // Clean Recessed Orbital Socket / Eyelid Material (no messy specular blotches around the eyes!)
    const eyelidObsidianMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#0c0414"),
      roughness: 0.32,
      metalness: 0.14,
      ior: 1.5,
      clearcoat: 0.35,
      clearcoatRoughness: 0.28,
      envMapIntensity: 0.32,
    });

    // Sleek Smoked-Amethyst Mouth Rim with subtle luminous orchid outline (matches video charm cleanly!)
    const lipCarbonMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#140721"),
      emissive: new THREE.Color("#a8329e"),
      emissiveIntensity: 0.42,
      roughness: 0.28,
      metalness: 0.16,
      ior: 1.52,
      clearcoat: 0.35,
      clearcoatRoughness: 0.25,
      specularColor: new THREE.Color("#d8b4fe"),
      envMapIntensity: 0.32,
    });

    const crystalGemEyeMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#060109"),
      roughness: 0.08,
      metalness: 0.02,
      ior: 1.77, // Corundum / Sapphire-Amethyst crystal refractive index
      clearcoat: 0.72,
      clearcoatRoughness: 0.06,
      envMapIntensity: 0.16,
    });

    crystalGemEyeMat.customProgramCacheKey = () => "pixy-crystal-gem-v10";

    crystalGemEyeMat.onBeforeCompile = (shader) => {
      shader.uniforms.uGemTint = sharedGemUniforms.uGemTint;
      shader.uniforms.uGemBoost = sharedGemUniforms.uGemBoost;
      shader.uniforms.uPupilScale = sharedGemUniforms.uPupilScale;
      shader.uniforms.uEyeGazeL = sharedGemUniforms.uEyeGazeL;
      shader.uniforms.uEyeGazeR = sharedGemUniforms.uEyeGazeR;
      shader.uniforms.uEyeWide = sharedGemUniforms.uEyeWide;
      shader.uniforms.uEyeBlink = sharedGemUniforms.uEyeBlink;
      shader.uniforms.uEyeHappy = sharedGemUniforms.uEyeHappy;
      shader.uniforms.uEyeWarm = sharedGemUniforms.uEyeWarm;
      shader.uniforms.uEyeHalfLid = sharedGemUniforms.uEyeHalfLid;
      shader.uniforms.uEyeHalfBlink = sharedGemUniforms.uEyeHalfBlink;
      shader.uniforms.uEyeSassy = sharedGemUniforms.uEyeSassy;
      shader.uniforms.uEyeWorried = sharedGemUniforms.uEyeWorried;
      shader.uniforms.uEyeWinkL = sharedGemUniforms.uEyeWinkL;
      shader.uniforms.uEyeWinkR = sharedGemUniforms.uEyeWinkR;
      shader.uniforms.uEyeQuiver = sharedGemUniforms.uEyeQuiver;

      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
           varying vec3 vGemLocalPos;
           varying float vEyeSide;`
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
           float eyeSign = position.x >= 0.0 ? 1.0 : -1.0;
           vEyeSide = eyeSign;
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
           varying float vEyeSide;
           uniform vec3 uGemTint;
           uniform float uGemBoost;
           uniform float uPupilScale;
           uniform vec2 uEyeGazeL;
           uniform vec2 uEyeGazeR;
           uniform float uEyeWide;
           uniform float uEyeBlink;
           uniform float uEyeHappy;
           uniform float uEyeWarm;
           uniform float uEyeHalfLid;
           uniform float uEyeHalfBlink;
           uniform float uEyeSassy;
           uniform float uEyeWorried;
           uniform float uEyeWinkL;
           uniform float uEyeWinkR;
           uniform float uEyeQuiver;

           float sdEyeSeg(vec2 p, vec2 a, vec2 b) {
             vec2 pa = p - a, ba = b - a;
             float h = clamp(dot(pa, ba) / max(1e-5, dot(ba, ba)), 0.0, 1.0);
             return length(pa - ba * h);
           }`
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
           vec2 gp = vGemLocalPos.xy;
           float gr = length(gp);
           float socketMask = 1.0 - smoothstep(0.86, 0.97, gr);

           // innerX > 0 always points toward nose bridge; < 0 toward outer temple
           float innerX = -vEyeSide * gp.x;
           float winkVal = vEyeSide > 0.0 ? uEyeWinkL : uEyeWinkR;
           float otherWink = vEyeSide > 0.0 ? uEyeWinkR : uEyeWinkL;
           vec2 eyeGaze = vEyeSide > 0.0 ? uEyeGazeL : uEyeGazeR;

           vec2 qgp = gp + vec2(uEyeQuiver * 0.028, 0.0);

           // 1) Dynamic Video-Matched Open / Sculpted Eye Aperture (squash/stretch + lid cuts)
           float blinkSquash = clamp(uEyeBlink * 1.25, 0.0, 1.0);
           float happySquash = clamp(uEyeHappy * 1.15, 0.0, 1.0);
           float rx = mix(0.76, 0.85, uEyeWide) * (1.0 + 0.08 * blinkSquash) * (1.0 - 0.03 * uEyeHalfLid);
           float ry = mix(0.78, 0.91, uEyeWide) * (1.0 - 0.78 * blinkSquash) * (1.0 - 0.70 * happySquash);
           float cy = -0.20 * blinkSquash + 0.12 * happySquash - 0.04 * uEyeHalfLid;

           vec2 ep = vec2(qgp.x / max(0.25, rx), (qgp.y - cy) / max(0.10, ry));
           float dOval = length(ep) - 1.0;

           // Upper eyelid shaping: flat Half-Lid, inward Sassy wedge (\\ /), outer-droop Worried (/ \\)
           float halfCeil = mix(0.95, 0.14, uEyeHalfLid);
           halfCeil = mix(halfCeil, -0.02, uEyeHalfBlink);
           float sassyCeil = mix(0.95, 0.18 - 0.40 * innerX, uEyeSassy);
           float worriedCeil = mix(0.95, 0.18 + 0.36 * innerX, uEyeWorried);
           float topCeil = min(halfCeil, min(sassyCeil, worriedCeil));
           float dTop = (qgp.y - topCeil) * 1.45;

           // Lower cheek lift: warm welcoming smize / opposite-eye happy dome during wink / half-lid blink
           float warmLift = max(uEyeWarm * 0.72, otherWink);
           float botFloor = -0.82 + (0.68 * warmLift) * (1.0 - 0.34 * qgp.x * qgp.x);
           botFloor = mix(botFloor, -0.09, uEyeHalfBlink);
           botFloor = max(botFloor, mix(-0.88, -0.44 + 0.12 * innerX, uEyeSassy));
           float dBot = (botFloor - qgp.y) * 1.45;

           float dOpen = max(dOval, max(dTop, dBot));
           float arcBlend = clamp(
             max(max(smoothstep(0.42, 0.84, uEyeBlink), smoothstep(0.38, 0.80, uEyeHappy)),
                 max(smoothstep(0.45, 0.84, uEyeHalfBlink), smoothstep(0.24, 0.60, winkVal))),
             0.0, 1.0
           );
           float openMask = (1.0 - smoothstep(-0.07, 0.04, dOpen)) * (1.0 - arcBlend) * socketMask;

           // Keep jewel color deeply saturated in linear space so ACES never washes it out to pale white/blue!
           vec3 richGem = pow(clamp(uGemTint, 0.01, 1.0), vec3(1.18));

           // 2) Brilliant-Cut 10-Fold Voronoi Crystal Facets + Gaze-Tracked Octagonal Pupil
           float pupilDrop = -0.18 * max(uEyeHalfLid, max(uEyeSassy, uEyeWorried)) + 0.12 * otherWink;
           vec2 gpFacet = (qgp - vec2(0.0, cy * 0.45 + pupilDrop)) - eyeGaze * 0.28;
           float fr = length(gpFacet);
           float d1 = (fr / max(0.72, uPupilScale)) * 1.02;
           float d2 = 99.0;
           vec2 bestSeed = vec2(0.0);
           float bestId = 0.0;

           for (int i = 0; i < 10; i++) {
             float fi = float(i);
             float a1 = fi * 0.62831853;
             vec2 s1 = vec2(cos(a1), sin(a1)) * 0.50;
             float dist1 = length(gpFacet - s1);
             if (dist1 < d1) {
               d2 = d1;
               d1 = dist1;
               bestSeed = s1;
               bestId = fi + 1.0;
             } else if (dist1 < d2) {
               d2 = dist1;
             }

             float a2 = (fi + 0.5) * 0.62831853;
             vec2 s2 = vec2(cos(a2), sin(a2)) * 0.77;
             float dist2 = length(gpFacet - s2);
             if (dist2 < d1) {
               d2 = d1;
               d1 = dist2;
               bestSeed = s2;
               bestId = fi + 11.0;
             } else if (dist2 < d2) {
               d2 = dist2;
             }
           }

           float edgeBevel = smoothstep(0.0, 0.026, d2 - d1);

           vec3 gemRadiance = vec3(0.0);
           if (bestId < 0.5) {
             // Deep velvet-plum octagonal pupil center (#260622)
             float coreGrad = smoothstep(0.34, 0.0, fr);
             vec3 pupilDark = mix(vec3(0.032, 0.002, 0.030), vec3(0.005, 0.0004, 0.008), coreGrad);
             float tableEdge = (1.0 - smoothstep(0.0, 0.028, d2 - d1)) * 0.16;
             gemRadiance = pupilDark + richGem * tableEdge;
           } else {
             // Flat-shaded polygonal crystal facet normal -> crisp cut-amethyst facets!
             float facetHash = fract(sin(bestId * 127.1) * 43758.5453);
             float tilt = bestId > 10.5 ? 1.55 : 1.15;
             vec3 fNorm = normalize(vec3(bestSeed * tilt, 0.68));

             // Sharp diamond-cut white-lilac glint ONLY on the 2 upper-left / side catchlight facets!
             float specTopLeft = pow(max(0.0, dot(fNorm, normalize(vec3(-0.38, 0.66, 0.64)))), 22.0);
             float specSide = pow(max(0.0, dot(fNorm, normalize(vec3(0.66, 0.22, 0.72)))), 26.0) * 0.65;
             float diamondGlint = clamp(specTopLeft * 1.25 + specSide, 0.0, 0.92);

             // Rich deep-amethyst to vivid-orchid internal caustic glow (clamped below blowout!)
             float lowerCaustic = pow(max(0.0, dot(fNorm, normalize(vec3(0.04, -0.72, 0.69)))), 1.8);
             float facetLuma = 0.24 + 0.48 * lowerCaustic + 0.28 * facetHash;

             vec3 deepFacet = richGem * 0.12;
             vec3 midFacet = richGem * 0.46;
             vec3 vividFacet = mix(richGem * 0.82, vec3(0.72, 0.24, 0.78), 0.30);

             vec3 facetCol = mix(deepFacet, midFacet, smoothstep(0.20, 0.56, facetLuma));
             facetCol = mix(facetCol, vividFacet, smoothstep(0.54, 0.92, facetLuma));

             // Subtle crystal ridge definition + crisp top-left diamond facet reflection
             float ridgeLine = (1.0 - edgeBevel) * 0.14;
             facetCol *= (0.88 + 0.12 * edgeBevel);
             facetCol += richGem * ridgeLine;
             facetCol = mix(facetCol, vec3(0.95, 0.86, 0.99), diamondGlint);

             gemRadiance = facetCol * uGemBoost;
           }

           // Subtle luminous bevel along shaped eyelid aperture edge
           float apertureRim = smoothstep(-0.14, -0.03, dOpen) * (1.0 - smoothstep(-0.03, 0.03, dOpen)) * (1.0 - arcBlend) * socketMask;
           gemRadiance += mix(richGem * 0.55, vec3(0.86, 0.52, 0.96), 0.45) * apertureRim * 0.42;

           // 3) Luminous Expressive Video-Matched Eye Arcs (Blink U, Happy ^, Slit -, Cheeky < / >)
           // 3a) Blink / Calm Downward U-arc
           float xU = clamp(qgp.x / 0.74, -1.0, 1.0);
           float yU = -0.22 + 0.34 * xU * xU;
           float dU = length(vec2(qgp.x - xU * 0.74, qgp.y - yU));
           float tU = 0.096 * (1.0 - 0.50 * xU * xU);
           float mBlinkArc = (1.0 - smoothstep(tU - 0.028, tU + 0.028, dU)) * smoothstep(0.42, 0.84, uEyeBlink);
           float cBlink = 1.0 - clamp(dU / max(0.02, tU), 0.0, 1.0);

           // 3b) Happy / Delighted Upward Crescent Arc
           float xH = clamp(qgp.x / 0.76, -1.0, 1.0);
           float yH = 0.26 - 0.46 * xH * xH;
           float dH = length(vec2(qgp.x - xH * 0.76, qgp.y - yH));
           float tH = 0.118 * (1.0 - 0.50 * xH * xH);
           float mHappyArc = (1.0 - smoothstep(tH - 0.028, tH + 0.028, dH)) * smoothstep(0.38, 0.80, uEyeHappy);
           float cHappy = 1.0 - clamp(dH / max(0.02, tH), 0.0, 1.0);

           // 3c) Half-Lid Periodic Blink Horizontal Slit
           float xS = clamp(qgp.x / 0.72, -1.0, 1.0);
           float dS = length(vec2(qgp.x - xS * 0.72, qgp.y + 0.05));
           float tS = 0.070 * (1.0 - 0.36 * xS * xS);
           float mSlitArc = (1.0 - smoothstep(tS - 0.024, tS + 0.024, dS)) * smoothstep(0.45, 0.84, uEyeHalfBlink);
           float cSlit = 1.0 - clamp(dS / max(0.02, tS), 0.0, 1.0);

           // 3d) Cheeky Inward Chevron Wink (< / >)
           vec2 chevP = vec2(innerX, qgp.y);
           float dChev = min(
             sdEyeSeg(chevP, vec2(0.34, 0.0), vec2(-0.38, 0.34)),
             sdEyeSeg(chevP, vec2(0.34, 0.0), vec2(-0.38, -0.34))
           );
           float mWinkArc = (1.0 - smoothstep(0.068, 0.115, dChev)) * smoothstep(0.24, 0.60, winkVal);
           float cWink = 1.0 - clamp(dChev / 0.112, 0.0, 1.0);

           float arcMask = clamp(max(max(mBlinkArc, mHappyArc), max(mSlitArc, mWinkArc)), 0.0, 1.0) * socketMask;
           float arcCore = max(max(cBlink * mBlinkArc, cHappy * mHappyArc), max(cSlit * mSlitArc, cWink * mWinkArc));
           vec3 arcColor = mix(richGem * 0.72, vec3(0.92, 0.62, 0.99), smoothstep(0.15, 0.85, arcCore)) * (0.95 + 0.25 * uGemBoost);

           diffuseColor.rgb = vec3(0.005, 0.001, 0.008);
           totalEmissiveRadiance += gemRadiance * openMask + arcColor * arcMask;`
        );
    };

    const cavityMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#050208"),
      emissive: new THREE.Color("#000000"),
      emissiveIntensity: 0.0,
      roughness: 0.95,
    });

    // Deep Amethyst-Orchid Vocal Core inside mouth when speaking
    const tMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#7e22ce"),
      emissive: new THREE.Color("#a855f7"),
      emissiveIntensity: 0.85,
      roughness: 0.25,
    });

    // Crisp Lilac-Silver vocal bar / teeth gleam
    const thMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#f3e8ff"),
      emissive: new THREE.Color("#d8b4fe"),
      emissiveIntensity: 0.55,
      roughness: 0.14,
    });

    cloned.traverse((obj) => {
      if ((obj as THREE.Bone).isBone) {
        const b = obj as THREE.Bone;
        boneMap[b.name] = b;
        quats[b.name] = b.quaternion.clone();
        invQuats[b.name] = b.quaternion.clone().invert();
      }
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;

        if (mesh.name.includes("Pixy_Body")) {
          mesh.material = obsidianMat;
        } else if (mesh.name.includes("Pixy_Brows")) {
          // Hide floating sticker brow strips so Pixy's head has the exact seamless liquid-chrome crown of Image 2
          mesh.visible = false;
          brows = mesh;
          if (mesh.morphTargetDictionary) {
            Object.entries(mesh.morphTargetDictionary).forEach(([k, idx]) => {
              browDict[k] = idx;
            });
          }
        } else if (mesh.name.includes("Pixy_Eyelids")) {
          // Superseded by video-matched SDF + Crystal Gemstone eyelid/arc shader on Pixy_Eyeball_L/R
          mesh.visible = false;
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
          // Keep teeth hidden for clean sleek bot mouth aesthetics matching the reference video
          mesh.visible = false;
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
        } else if (mesh.name.includes("Pixy_Iris") || mesh.name.includes("Pixy_Catchlight")) {
          // Superseded by full-socket Brilliant-Cut Crystal Gemstone shader on Pixy_Eyeball_L/R
          mesh.visible = false;
        }
      }
    });

    return {
      clonedScene: cloned,
      bones: boneMap,
      restQuats: quats,
      invRestQuats: invQuats,
      browsMesh: brows as THREE.Mesh | null,
      browsMorphs: browDict,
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
      lipMaterial: lipCarbonMat,
    };
  }, [scene]);

  // Exact perspective angle from Pixy (stageX, 0) straight into the camera lens at (0, 5.35)
  // so Pixy appears 100% dead-straight front-facing to the user on screen!
  const cameraFacingYaw = Math.atan2(-stageX, 5.35);

  // Snappy precision servo springs (fast, clean robotic lock-in with zero wobble!)
  const eyeSpring = useRef(createSpring2D(0, 0));
  const headSpring = useRef(createSpring2D(0, 0));
  const torsoSpring = useRef(createSpring2D(0, 0));
  const headRollSpring = useRef(createSpring1D(0));
  const torsoBankSpring = useRef(createSpring1D(0));
  const torsoYawSpring = useRef(createSpring1D(cameraFacingYaw));
  const spinSpring = useRef(createSpring1D(0));
  const spinTargetRef = useRef(0);
  const entranceYSpring = useRef(createSpring1D(-0.22)); // Anti-gravity hover rise onto stage -> 0!
  const irisScaleSpring = useRef(createSpring1D(1.10));

  const hitProxyMat = useMemo(
    () => new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
    []
  );

  const browSprings = useRef({
    welcome: createSpring1D(0.45),
    joy: createSpring1D(0),
    hurray: createSpring1D(0),
    flirtyR: createSpring1D(0),
    flirtyL: createSpring1D(0),
    curious: createSpring1D(0),
    sassy: createSpring1D(0),
    worried: createSpring1D(0),
  });

  const lidSprings = useRef({
    squint: createSpring1D(0),
    happyCrescent: createSpring1D(0),
    wide: createSpring1D(0),
    opticFocus: createSpring1D(0),
    welcomeWarm: createSpring1D(0.45),
    joySparkle: createSpring1D(0),
    hurrayStar: createSpring1D(0),
    worriedLid: createSpring1D(0),
  });

  const mouthSprings = useRef({
    smile: createSpring1D(0.15),
    smileCorners: createSpring1D(0.4),
    smirkCornerR: createSpring1D(0),
    smirkCornerL: createSpring1D(0),
    welcome: createSpring1D(0.45),
    wittyR: createSpring1D(0),
    wittyL: createSpring1D(0),
    joyGrin: createSpring1D(0),
    hurray: createSpring1D(0),
    curiousOoh: createSpring1D(0),
    worriedOops: createSpring1D(0),
  });

  const smoothSpeechPresence = useRef(0);

  // Neutral balanced AI-bot arm stance (comfortable symmetric arms clear of torso, zero hip-sass!)
  const uaLSpring = useRef({ x: createSpring1D(0), y: createSpring1D(-0.14), z: createSpring1D(-0.56) });
  const faLSpring = useRef({ x: createSpring1D(0), y: createSpring1D(-0.28), z: createSpring1D(0.10) });
  const hdLSpring = useRef({ x: createSpring1D(0), y: createSpring1D(-0.10), z: createSpring1D(0.04) });

  const uaRSpring = useRef({ x: createSpring1D(0), y: createSpring1D(0.14), z: createSpring1D(0.56) });
  const faRSpring = useRef({ x: createSpring1D(0), y: createSpring1D(0.28), z: createSpring1D(-0.10) });
  const hdRSpring = useRef({ x: createSpring1D(0), y: createSpring1D(0.10), z: createSpring1D(-0.04) });

  // Autonomous AI-Bot Action Timers
  const showupStartRef = useRef(-99999);
  const waveUntilRef = useRef(0);
  const winkStartRef = useRef(-99999);
  const winkSideRef = useRef<"L" | "R">("R");
  const browSideRef = useRef<"L" | "R">("R");
  const presentTextUntilRef = useRef(0);
  const inviteInputUntilRef = useRef(0);
  const blueprintUntilRef = useRef(0);
  const calibrateUntilRef = useRef(0);
  const synthesizeUntilRef = useRef(0);
  const affirmUntilRef = useRef(0);
  const checkinStartRef = useRef(-99999);
  const hurrayUntilRef = useRef(0);
  const vibeUntilRef = useRef(0);
  const nodUntilRef = useRef(0);
  const sensorPerkUntilRef = useRef(0);
  const lastPerkSoundAtRef = useRef(0);
  const isHoveringPixyRef = useRef(false);

  // Services Tablet hover state & synchronized refs
  const [hoveredServiceId, setHoveredServiceId] = useState<string | null>(null);
  const [hoveredServiceNDC, setHoveredServiceNDC] = useState<{ x: number; y: number } | null>(null);
  const dramaticRejectStartRef = useRef<number>(-99999);
  const torsoYawRef = useRef<number>(cameraFacingYaw);
  const audioEnergyRef = useRef<number>(0);

  // Hand-held 3D Tablet Stylus Pen refs & scratch math (zero per-frame allocations)
  const penGroupRef = useRef<THREE.Group>(null);
  const penTargetRef = useRef<THREE.Group>(null);
  const penScaleSpring = useRef(createSpring1D(0));
  const penHandWorld = useMemo(() => new THREE.Vector3(), []);
  const penTargetWorld = useMemo(() => new THREE.Vector3(), []);
  const penDir = useMemo(() => new THREE.Vector3(), []);
  const penNegY = useMemo(() => new THREE.Vector3(0, -1, 0), []);
  const penQuat = useMemo(() => new THREE.Quaternion(), []);

  const { penBodyMat, penAccentMat, penTipMat } = useMemo(() => {
    const body = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#1e1b2e"),
      roughness: 0.2,
      metalness: 0.78,
      clearcoat: 0.88,
    });
    const accent = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#c4b5fd"),
      emissive: new THREE.Color("#a855f7"),
      emissiveIntensity: 0.95,
      roughness: 0.25,
      metalness: 0.6,
    });
    const tip = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e0f2fe"),
      emissive: new THREE.Color("#67e8f9"),
      emissiveIntensity: 1.45,
      roughness: 0.15,
    });
    return { penBodyMat: body, penAccentMat: accent, penTipMat: tip };
  }, []);

  useEffect(() => {
    return () => {
      penBodyMat.dispose();
      penAccentMat.dispose();
      penTipMat.dispose();
    };
  }, [penBodyMat, penAccentMat, penTipMat]);

  useEffect(() => {
    if (!showServicesTablet) {
      setHoveredServiceId(null);
      setHoveredServiceNDC(null);
    }
  }, [showServicesTablet]);

  // Trigger autonomous "Showing Up" entrance choreography on initial stage mount!
  useEffect(() => {
    const now = performance.now();
    showupStartRef.current = now;
    waveUntilRef.current = now + 1850;
    nodUntilRef.current = now + 720;
  }, []);

  const lastEmotionRef = useRef<PixyEmotion>(emotion);
  useEffect(() => {
    if (emotion !== lastEmotionRef.current) {
      if (emotion === "flirty" || emotion === "sassy") {
        browSideRef.current = browSideRef.current === "R" ? "L" : "R";
      }
      lastEmotionRef.current = emotion;
    }
  }, [emotion]);

  const lastGestureIdRef = useRef(0);
  useEffect(() => {
    if (!gestureEvent || gestureEvent.id === lastGestureIdRef.current) return;
    lastGestureIdRef.current = gestureEvent.id;
    const now = performance.now();

    if (gestureEvent.kind === "showup") {
      // Re-run smooth anti-gravity stage arrival + salute wave facing dead-straight at user!
      entranceYSpring.current.value = -0.20;
      showupStartRef.current = now;
      waveUntilRef.current = now + 1850;
      nodUntilRef.current = now + 680;
    } else if (gestureEvent.kind === "wave") {
      waveUntilRef.current = now + 2100;
      nodUntilRef.current = now + 560;
    } else if (gestureEvent.kind === "wink") {
      winkSideRef.current = browSideRef.current;
      winkStartRef.current = now;
      nodUntilRef.current = now + 520;
    } else if (gestureEvent.kind === "present_text") {
      presentTextUntilRef.current = now + 2050;
    } else if (gestureEvent.kind === "invite_input") {
      inviteInputUntilRef.current = now + 2450;
      nodUntilRef.current = now + 520;
    } else if (gestureEvent.kind === "blueprint_frame") {
      blueprintUntilRef.current = now + 2350;
    } else if (gestureEvent.kind === "scope_calibrate") {
      calibrateUntilRef.current = now + 2250;
    } else if (gestureEvent.kind === "data_synthesize") {
      synthesizeUntilRef.current = now + 2350;
    } else if (gestureEvent.kind === "affirm_lock") {
      affirmUntilRef.current = now + 1350;
      nodUntilRef.current = now + 560;
    } else if (gestureEvent.kind === "checkin_ping") {
      checkinStartRef.current = now;
    } else if (gestureEvent.kind === "dramatic_reject") {
      dramaticRejectStartRef.current = now;
      browSideRef.current = browSideRef.current === "R" ? "L" : "R";
    } else if (gestureEvent.kind === "hurray" || gestureEvent.kind === "uplink_boost") {
      hurrayUntilRef.current = now + 2450;
    } else if (gestureEvent.kind === "vibe") {
      vibeUntilRef.current = now + 2200;
    } else if (gestureEvent.kind === "nod") {
      nodUntilRef.current = now + 560;
    }
  }, [gestureEvent]);

  const lastTypingNodRef = useRef(typingNodId);
  useEffect(() => {
    if (typingNodId !== lastTypingNodRef.current) {
      lastTypingNodRef.current = typingNodId;
      nodUntilRef.current = performance.now() + 460;
    }
  }, [typingNodId]);

  const errorStartRef = useRef(-99999);
  const lastSeenErrorId = useRef(errorBurstId);
  useEffect(() => {
    if (errorBurstId !== lastSeenErrorId.current) {
      lastSeenErrorId.current = errorBurstId;
      errorStartRef.current = performance.now();
    }
  }, [errorBurstId]);

  const blinkState = useRef({
    nextBlinkAt: 2.6,
    blinkProgress: -1,
    doubleBlinkQueued: false,
  });
  const halfBlinkState = useRef({
    nextBlinkAt: 2.2,
    blinkProgress: -1,
  });
  const idleScanner = useRef({
    nextScanAt: 5.5,
    scanYawOffset: 0,
    scanPitchOffset: 0,
  });

  const scratchEuler = useMemo(() => new THREE.Euler(0, 0, 0, "YXZ"), []);
  const scratchQuat = useMemo(() => new THREE.Quaternion(), []);
  const scratchLocalQuat = useMemo(() => new THREE.Quaternion(), []);
  const currentGlowColor = useRef(new THREE.Color("#8b5cf6"));

  const headScreenAnchorNDC = useMemo(
    () => ({ x: isMobile ? 0.0 : 0.32, y: isMobile ? 0.24 : 0.08 }),
    [isMobile]
  );

  // Direct AI-Bot Sensor Interactions on Pixy
  const handlePixyPointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!rootGroupRef.current) return;
    const localY = (e.point.y - stageY) / actorScale;
    if (localY > 0.18) {
      const now = performance.now();
      sensorPerkUntilRef.current = now + 480;
      if (now - lastPerkSoundAtRef.current > 2200) {
        lastPerkSoundAtRef.current = now;
        onTouchZone?.("crown_pet");
      }
    }
  };

  const handlePixyClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const localY = (e.point.y - stageY) / actorScale;
    const now = performance.now();
    if (localY > -0.04) {
      browSideRef.current = browSideRef.current === "R" ? "L" : "R";
      winkSideRef.current = browSideRef.current;
      winkStartRef.current = now;
      nodUntilRef.current = now + 500;
      onTouchZone?.("face_boop");
    } else {
      blueprintUntilRef.current = now + 2200;
      nodUntilRef.current = now + 520;
      onTouchZone?.("belly_tickle");
    }
  };

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    const now = performance.now();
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
    audioEnergyRef.current = audioEnergy;

    const targetPresence = mood === "speaking" || audioEnergy > 0.03 ? 1.0 : 0.0;
    smoothSpeechPresence.current +=
      (targetPresence - smoothSpeechPresence.current) * Math.min(1, dt * 6.5);
    const spPresence = smoothSpeechPresence.current;

    const errorElapsed = now - errorStartRef.current;
    const inErrorBurst = errorElapsed >= 0 && errorElapsed < ERROR_DURATION_MS;
    const errorPhase = inErrorBurst ? errorElapsed / ERROR_DURATION_MS : 0;
    const errorEnvelope = inErrorBurst ? Math.sin(errorPhase * Math.PI) : 0;

    const dramaticElapsed = now - dramaticRejectStartRef.current;
    const isDramaticReject =
      !inErrorBurst && dramaticElapsed >= 0 && dramaticElapsed < DRAMATIC_REJECT_DURATION_MS;
    const dramaticPhase = isDramaticReject ? dramaticElapsed / DRAMATIC_REJECT_DURATION_MS : 0;
    const dramaticEnv = isDramaticReject ? Math.sin(dramaticPhase * Math.PI) : 0;

    const winkElapsed = now - winkStartRef.current;
    const isWinking = !inErrorBurst && winkElapsed >= 0 && winkElapsed < WINK_DURATION_MS;
    const winkCurve = isWinking ? evalWinkCurve(winkElapsed / WINK_DURATION_MS) : 0;

    const showupElapsed = now - showupStartRef.current;
    const isShowingUp = !inErrorBurst && showupElapsed >= 0 && showupElapsed < 1750;
    const showupPhase = isShowingUp ? showupElapsed / 1750 : 1;

    const checkinElapsed = now - checkinStartRef.current;
    const isCheckingIn = !inErrorBurst && checkinElapsed >= 0 && checkinElapsed < 3400;
    const checkinPhase = isCheckingIn ? checkinElapsed / 3400 : 0;

    const isHurray = now < hurrayUntilRef.current && !inErrorBurst;
    const isVibing = now < vibeUntilRef.current && !inErrorBurst && !isHurray;
    const isPresentingText = now < presentTextUntilRef.current && !inErrorBurst;
    const isInvitingInput = now < inviteInputUntilRef.current && !inErrorBurst;
    const isBlueprinting = now < blueprintUntilRef.current && !inErrorBurst;
    const isCalibrating = now < calibrateUntilRef.current && !inErrorBurst;
    const isSynthesizing = now < synthesizeUntilRef.current && !inErrorBurst;
    const isAffirming = now < affirmUntilRef.current && !inErrorBurst;
    const isSensorPerked = now < sensorPerkUntilRef.current && !inErrorBurst;
    const isWaving =
      now < waveUntilRef.current &&
      !inErrorBurst &&
      !isHurray &&
      !isVibing &&
      !isCheckingIn &&
      mood !== "thinking";
    const isNodding = now < nodUntilRef.current && !inErrorBurst;

    const liveEmotion: PixyEmotion = inErrorBurst
      ? "oops"
      : isDramaticReject
        ? dramaticPhase < 0.62
          ? "sassy"
          : "flirty"
        : isHurray
          ? "hurray"
          : isCheckingIn
            ? "curious"
            : isSensorPerked
              ? "joy"
              : mood === "thinking"
                ? computingStyle === "budget_abacus"
                  ? "sassy"
                  : "curious"
                : mood === "budget"
                  ? "sassy"
                  : emotion;

    // Autonomous Bot Idle Micro-Scanner (crisp discrete look-checks like Astro Bot / Vector!)
    const scan = idleScanner.current;
    if (t >= scan.nextScanAt) {
      scan.nextScanAt = t + 3.8 + Math.random() * 3.5;
      const presets = [-0.18, -0.06, 0.0, 0.12];
      scan.scanYawOffset = presets[Math.floor(Math.random() * presets.length)];
      scan.scanPitchOffset = (Math.random() - 0.45) * 0.10;
    }

    // -------------------------------------------------------
    // 1. TURN-BASED ORIENTATION (Perspective-Corrected to Camera Lens at [0, 0.06, 5.35]):
    //    - Talking (`mood === "speaking"`): `cameraFacingYaw` = DEAD-STRAIGHT face towards the user!
    //    - User Input (`gazeMode === "input"`): Turns further left towards the input / options!
    //    - 10s Check-In (`isCheckingIn`): `cameraFacingYaw` = DEAD-STRAIGHT face towards the user!
    // -------------------------------------------------------
    let targetGazeX = 0;
    let targetGazeY = -0.04; // Aligns Pixy's eye height (+0.39) straight into camera lens (+0.06)
    let targetRoll = 0;
    let torsoForwardLean = 0;
    let stageConvoYawTarget = cameraFacingYaw;

    const pointerFresh =
      pointerRef.current.active && now - pointerRef.current.lastMoveAt < 4500;

    if (isCheckingIn || gazeMode === "user_checkin") {
      // 10-Second User Inactivity Check-In (kept 100% intact!):
      if (isCheckingIn && checkinPhase > 0.80) {
        targetGazeX = isMobile ? 0 : -0.42;
        targetGazeY = isMobile ? -0.28 : -0.14;
        targetRoll = -0.06;
        torsoForwardLean = 0.05;
        stageConvoYawTarget = cameraFacingYaw - (isMobile ? 0 : 0.16);
      } else {
        targetGazeX = 0.0;
        targetGazeY = -0.04;
        targetRoll = isCheckingIn && checkinPhase > 0.44 ? -0.13 : 0.16;
        torsoForwardLean = 0.068;
        stageConvoYawTarget = cameraFacingYaw; // Dead-straight at user!
      }
    } else if (isSensorPerked) {
      targetGazeX = clamp((pointerRef.current.x - headScreenAnchorNDC.x) * 0.35, -0.32, 0.32);
      targetGazeY = 0.06;
      targetRoll = 0.09;
      stageConvoYawTarget = cameraFacingYaw;
    } else if (isHurray) {
      targetGazeX = 0.0;
      targetGazeY = 0.06;
      targetRoll = 0.0;
      torsoForwardLean = -0.04;
      stageConvoYawTarget = cameraFacingYaw;
    } else if (isDramaticReject) {
      // Dramatic & flirty wildcard refusal: theatrical lean-back + sassy head tilt toward user!
      stageConvoYawTarget = cameraFacingYaw;
      torsoForwardLean = -0.045 * dramaticEnv;
      targetGazeX = 0.0;
      targetGazeY = 0.02 + audioEnergy * 0.02;
      targetRoll = dramaticPhase < 0.55 ? -0.145 * dramaticEnv : 0.115 * dramaticEnv;
    } else if (showServicesTablet) {
      // SERVICES TABLET PRESENTATION (matches Name Tablet):
      // Pixy faces the user with a charming playful tilt while holding & presenting the Services Tablet!
      stageConvoYawTarget = cameraFacingYaw;
      torsoForwardLean = 0.038;
      if (hoveredServiceNDC) {
        targetGazeX = clamp((hoveredServiceNDC.x - headScreenAnchorNDC.x) * 0.50, -0.42, 0.42);
        targetGazeY = clamp((hoveredServiceNDC.y - headScreenAnchorNDC.y) * 0.52, -0.36, 0.30);
        targetRoll = -targetGazeX * 0.12;
      } else if (mood === "speaking") {
        targetGazeX = 0.0;
        targetGazeY = -0.04 + audioEnergy * 0.02;
        targetRoll = 0.085;
      } else {
        targetGazeX = 0.16;
        targetGazeY = -0.10;
        targetRoll = 0.095;
      }
    } else if (showNameTablet || showCompanyTablet || showEmailTablet) {
      // FORM TABLET PRESENTATION (Name / Company+Role / Email+Phone):
      // Pixy faces the user with a charming playful tilt while holding & pointing to the Tablet!
      stageConvoYawTarget = cameraFacingYaw;
      torsoForwardLean = 0.038;
      if (mood === "speaking") {
        targetGazeX = 0.0;
        targetGazeY = -0.04 + audioEnergy * 0.02;
        targetRoll = 0.085;
      } else {
        targetGazeX = 0.16;
        targetGazeY = -0.10;
        targetRoll = 0.095;
      }
    } else if (mood === "thinking") {
      // CONTEXT-AWARE BOT COMPUTING ORIENTATION ("PIXY IS COMPUTING" both on turn load & line-to-line):
      // Keeps torso centered straight towards the user (`cameraFacingYaw`) while head & eyes match `computingStyle`!
      stageConvoYawTarget = cameraFacingYaw;
      if (computingStyle === "chin_ponder") {
        // Finger-on-chin contemplation: thoughtful head tilt + upward pondering eyes, with periodic glance at user!
        const glanceUser = Math.sin(t * 1.15) > 0.76;
        targetGazeX = glanceUser ? 0.0 : (Math.sin(t * 1.6) > 0 ? -0.16 : 0.16);
        targetGazeY = glanceUser ? -0.04 : 0.15;
        targetRoll = 0.115;
        torsoForwardLean = 0.035;
      } else if (computingStyle === "tablet_note") {
        // Noting down user's left-side conversation input with tablet pen onto Pixy-facing tablet!
        const glanceUser = Math.sin(t * 1.45) > 0.86;
        const scanX = Math.sin(t * 6.0) * 0.06;
        targetGazeX = glanceUser ? 0.0 : 0.14 + scanX;
        targetGazeY = glanceUser ? -0.04 : -0.27;
        targetRoll = glanceUser ? 0.04 : 0.105;
        torsoForwardLean = 0.056;
      } else if (computingStyle === "tablet_check") {
        // Observing/noticing the input the user just entered in the tablet (tab faces Pixy)!
        const glanceUser = Math.sin(t * 1.55) > 0.82;
        const readSweep = Math.sin(t * 3.8) * 0.05;
        targetGazeX = glanceUser ? 0.0 : 0.13 + readSweep;
        targetGazeY = glanceUser ? -0.04 : -0.26;
        targetRoll = glanceUser ? 0.04 : 0.125;
        torsoForwardLean = 0.052;
      } else if (computingStyle === "holo_wrist_scan") {
        // Reading left wrist holo-console, periodically flicking eyes up to check the user!
        const checkUser = Math.sin(t * 1.75) > 0.72;
        targetGazeX = checkUser ? 0.0 : 0.05 + Math.sin(t * 3.2) * 0.08;
        targetGazeY = checkUser ? -0.04 : -0.24;
        targetRoll = 0.06;
        torsoForwardLean = 0.05;
      } else if (computingStyle === "temple_eureka") {
        // Hand at temple/cheek sharpening next insight: intrigued opposite head-cock + stepped skyward scan!
        const glanceUser = Math.sin(t * 1.3) > 0.75;
        targetGazeX = glanceUser ? 0.0 : Math.round(Math.sin(t * 2.1) * 1.2) * 0.14;
        targetGazeY = glanceUser ? -0.04 : 0.14;
        targetRoll = -0.11;
        torsoForwardLean = 0.03;
      } else if (computingStyle === "budget_abacus") {
        // Weighing engineering scope vs timeline: rhythmic micro head-tilts & crisp left-right comparison!
        targetGazeX = Math.sin(t * 2.6) * 0.12;
        targetGazeY = 0.03;
        targetRoll = Math.sin(t * 3.4) * 0.085;
        torsoForwardLean = 0.04;
      } else if (computingStyle === "architect_draft") {
        // Eyes & head actively follow Pixy's own sketching right hand across mid-air!
        const draftX = Math.round(Math.sin(t * 2.2) * 1.3) * 0.15;
        const draftY = Math.cos(t * 2.2) * 0.10;
        targetGazeX = -0.08 + draftX;
        targetGazeY = 0.06 + draftY;
        targetRoll = -0.06;
        torsoForwardLean = 0.035;
      } else {
        // "uplink_encrypt": Focused chest-core packet verification + reassuring upward glance at user!
        const checkUser = Math.sin(t * 2.0) > 0.55;
        targetGazeX = 0.0;
        targetGazeY = checkUser ? -0.04 : -0.18;
        targetRoll = 0.04;
        torsoForwardLean = 0.045;
      }
    } else if (
      mood === "speaking" ||
      gazeMode === "camera" ||
      mood === "delighted" ||
      isWaving ||
      isWinking
    ) {
      // WHILE TALKING TO THE USER:
      // Lock Hips & Gaze 100% straight along the camera ray (`cameraFacingYaw`, `targetGazeX = 0`)
      // with zero cursor pull so Pixy faces DEAD-STRAIGHT towards the user!
      stageConvoYawTarget = cameraFacingYaw;
      targetGazeX = 0.0;
      targetGazeY = -0.04 + audioEnergy * 0.02;
      torsoForwardLean = 0.035 + audioEnergy * 0.025;

      if (speechStyle === "curious_inquire" || liveEmotion === "curious") {
        targetRoll = 0.09 + Math.sin(t * 1.8) * 0.025;
      } else if (speechStyle === "precision_weigh") {
        targetRoll = Math.sin(t * 3.2) * 0.06;
      } else if (
        speechStyle === "witty_aside" ||
        liveEmotion === "sassy" ||
        liveEmotion === "flirty"
      ) {
        targetRoll = browSideRef.current === "R" ? -0.07 : 0.07;
      } else if (isWaving) {
        targetRoll = 0.06;
      } else {
        targetRoll = Math.sin(t * 1.5) * 0.035;
      }
    } else if (gazeMode === "input" || hoveredPillNDC) {
      // WHILE USER IS GIVING INPUT / CHOOSING OPTIONS:
      // Rotate left from `cameraFacingYaw` towards the input / options column!
      stageConvoYawTarget = cameraFacingYaw - (isMobile ? 0 : 0.18);
      torsoForwardLean = 0.058;

      if (hoveredPillNDC) {
        targetGazeX = clamp((hoveredPillNDC.x - headScreenAnchorNDC.x) * 0.62, -0.54, 0.45);
        targetGazeY = clamp((hoveredPillNDC.y - headScreenAnchorNDC.y) * 0.80, -0.48, 0.48);
        targetRoll = -0.06;
      } else {
        const ix = inputTargetNDC?.x ?? (isMobile ? 0 : -0.46);
        const iy = inputTargetNDC?.y ?? (isMobile ? -0.32 : -0.14);
        targetGazeX = clamp((ix - headScreenAnchorNDC.x) * 0.58, -0.52, 0.45);
        targetGazeY = clamp((iy - headScreenAnchorNDC.y) * 0.78, -0.48, 0.48);
        targetRoll = -0.06;
      }
    } else if (pointerFresh && !reducedMotion) {
      stageConvoYawTarget = cameraFacingYaw;
      targetGazeX = clamp((pointerRef.current.x - headScreenAnchorNDC.x) * 0.72, -0.62, 0.62);
      targetGazeY = clamp((pointerRef.current.y - headScreenAnchorNDC.y) * 0.78, -0.55, 0.55);
      targetRoll = -targetGazeX * 0.07;
      if (isHoveringPixyRef.current) torsoForwardLean = 0.04;
    } else {
      stageConvoYawTarget = cameraFacingYaw;
      targetGazeX = scan.scanYawOffset;
      targetGazeY = -0.04 + scan.scanPitchOffset;
      targetRoll = scan.scanYawOffset * -0.22;
    }

    if (isVibing) targetRoll = Math.sin(t * 5.6) * 0.08;

    // Snappier critically damped bot servo tracking!
    const eyePos = stepSpring2D(eyeSpring.current, targetGazeX, targetGazeY, 225, 30, dt);
    const headPos = stepSpring2D(headSpring.current, targetGazeX, targetGazeY, 90, 19, dt);
    const torsoPos = stepSpring2D(torsoSpring.current, targetGazeX, targetGazeY, 36, 12, dt);
    const rollVal = stepSpring1D(headRollSpring.current, targetRoll, 81, 18, dt);
    const spinYaw = stepSpring1D(spinSpring.current, spinTargetRef.current, 54, 15, dt);
    const entranceOffsetY = stepSpring1D(entranceYSpring.current, 0, 48, 14, dt);

    const errorHeadShakeYaw =
      inErrorBurst && !reducedMotion
        ? Math.sin(errorPhase * Math.PI * 6.0) * errorEnvelope * 0.38
        : 0;
    const errorHeadDipPitch =
      inErrorBurst && !reducedMotion ? errorEnvelope * 0.10 : 0;

    const dramaticHeadShakeYaw =
      isDramaticReject && !reducedMotion
        ? Math.sin(dramaticPhase * Math.PI * 4.5) * dramaticEnv * 0.24
        : 0;
    const dramaticHeadTiltPitch =
      isDramaticReject && !reducedMotion ? -0.08 * dramaticEnv : 0;

    const nodPhase = isNodding ? 1 - (nodUntilRef.current - now) / 560 : 0;
    const nodPitch = isNodding ? Math.sin(clamp(nodPhase, 0, 1) * Math.PI * 2) * 0.14 : 0;

    // -------------------------------------------------------
    // 2. ANTI-GRAVITY BOT HOVER, ENTRANCE GLIDE & BALANCED STANCE
    // -------------------------------------------------------
    if (rootGroupRef.current) {
      let hoverY = Math.sin(t * 1.35) * 0.008;
      if (isHurray) {
        hoverY = 0.052 + Math.sin(t * 7.2) * 0.022;
      } else if (isCheckingIn) {
        hoverY = 0.020 + Math.sin(t * 3.8) * 0.010;
      } else if (isVibing) {
        hoverY = Math.abs(Math.sin(t * 5.6)) * 0.026;
      }

      rootGroupRef.current.position.set(
        stageX,
        stageY + (reducedMotion ? 0 : hoverY + entranceOffsetY),
        0
      );
      rootGroupRef.current.rotation.y = reducedMotion ? 0 : spinYaw;
      rootGroupRef.current.scale.setScalar(actorScale);
    }

    const applyParentSpaceDelta = (
      boneName: string,
      pitchX: number,
      yawY: number,
      rollZ: number
    ) => {
      const b = bones[boneName];
      const rq = restQuats[boneName];
      if (!b || !rq) return;
      scratchEuler.set(pitchX, yawY, rollZ, "YXZ");
      scratchQuat.setFromEuler(scratchEuler);
      b.quaternion.copy(scratchQuat).multiply(rq);
    };

    const applyCharSpaceChildDelta = (
      boneName: string,
      parentBoneName: string,
      pitchX: number,
      yawY: number,
      rollZ: number
    ) => {
      const b = bones[boneName];
      const rq = restQuats[boneName];
      const parentRq = restQuats[parentBoneName];
      const parentInvRq = invRestQuats[parentBoneName];
      if (!b || !rq || !parentRq || !parentInvRq) return;

      scratchEuler.set(pitchX, yawY, rollZ, "YXZ");
      scratchQuat.setFromEuler(scratchEuler);
      scratchLocalQuat
        .copy(parentInvRq)
        .multiply(scratchQuat)
        .multiply(parentRq)
        .multiply(rq);
      b.quaternion.copy(scratchLocalQuat);
    };

    const spinVelocityBank = clamp(-spinSpring.current.velocity * 0.022, -0.12, 0.12);
    const targetBank = isVibing ? Math.sin(t * 5.6) * 0.04 : spinVelocityBank;
    const targetTorsoYaw = stageConvoYawTarget + (isVibing ? Math.cos(t * 5.6) * 0.06 : 0);

    const torsoBank = stepSpring1D(torsoBankSpring.current, reducedMotion ? 0 : targetBank, 64, 16, dt);
    const torsoYaw = stepSpring1D(torsoYawSpring.current, reducedMotion ? stageConvoYawTarget : targetTorsoYaw, 56, 15, dt);
    torsoYawRef.current = torsoYaw;

    applyParentSpaceDelta("Hips", 0, torsoYaw, torsoBank);
    applyParentSpaceDelta("Leg_L", isHurray || isShowingUp ? 0.06 : 0, 0, -torsoBank * 0.5);
    applyParentSpaceDelta("Leg_R", isHurray || isShowingUp ? 0.06 : 0, 0, -torsoBank * 0.5);

    const spineForwardPitch = torsoForwardLean - torsoPos.y * 0.04;
    applyParentSpaceDelta(
      "Spine",
      spineForwardPitch,
      torsoPos.x * 0.14 + (mood === "thinking" ? 0.05 : 0),
      -torsoPos.x * 0.025
    );

    const speechJawFollow = clamp(vf.aa * 0.026 + audioEnergy * 0.042, 0, 0.065);
    const totalHeadYaw = headPos.x * 0.46 + errorHeadShakeYaw + dramaticHeadShakeYaw;
    const totalHeadPitch =
      -headPos.y * 0.30 + errorHeadDipPitch + dramaticHeadTiltPitch + nodPitch + speechJawFollow;
    applyParentSpaceDelta("Neck", totalHeadPitch * 0.32, totalHeadYaw * 0.32, rollVal * 0.35);
    applyParentSpaceDelta("Head", totalHeadPitch * 0.68, totalHeadYaw * 0.68, rollVal * 0.65);

    const eyeExtraYaw = clamp((eyePos.x - headPos.x * 0.45) * 0.38, -0.32, 0.32);
    const eyeExtraPitch = clamp(-(eyePos.y - headPos.y * 0.45) * 0.28, -0.24, 0.24);
    applyParentSpaceDelta("Eye_L", eyeExtraPitch, eyeExtraYaw, 0);
    applyParentSpaceDelta("Eye_R", eyeExtraPitch, eyeExtraYaw, 0);

    const targetIrisScale =
      isCheckingIn
        ? 1.09
        : liveEmotion === "hurray"
          ? 1.12
          : liveEmotion === "joy" || liveEmotion === "spin"
            ? 1.07
            : liveEmotion === "curious"
              ? 0.90
              : 1.0;
    const irisScale = stepSpring1D(irisScaleSpring.current, targetIrisScale, 110, 21, dt);
    gemUniforms.uPupilScale.value = irisScale;

    // -------------------------------------------------------
    // 3. CONTEXTUAL AI-BOT ARM & HAND CHOREOGRAPHY
    // -------------------------------------------------------
    let tUaL = { x: 0.0, y: -0.15, z: -0.56 };
    let tFaL = { x: 0.0, y: -0.30, z: 0.12 };
    let tHdL = { x: 0.0, y: -0.10, z: 0.05 };

    let tUaR = { x: 0.0, y: 0.15, z: 0.56 };
    let tFaR = { x: 0.0, y: 0.30, z: -0.12 };
    let tHdR = { x: 0.0, y: 0.10, z: -0.05 };

    if (!reducedMotion) {
      if (inErrorBurst) {
        // Robotic "Halt / Recalibrate Input" palm-stop signal
        const wag = Math.sin(errorPhase * Math.PI * 6.0) * errorEnvelope;
        tUaR = { x: 0.12, y: 0.58 * errorEnvelope + 0.15, z: 0.22 };
        tFaR = { x: 0.15, y: 0.68 * errorEnvelope + 0.25, z: -0.92 * errorEnvelope + wag * 0.26 };
        tHdR = { x: 0.0, y: wag * 0.22, z: wag * 0.32 };

        tUaL = { x: 0.0, y: -0.22, z: -0.48 };
        tFaL = { x: 0.0, y: -0.38, z: 0.22 };
      } else if (isShowingUp && showupPhase < 0.38) {
        // Phase 1 of "Showing Up": Aerodynamic hover-glide stabilizer tuck as Pixy rises onto stage!
        tUaL = { x: 0.18, y: -0.06, z: -0.42 };
        tFaL = { x: 0.12, y: -0.22, z: 0.22 };
        tHdL = { x: 0.0, y: -0.08, z: 0.06 };

        tUaR = { x: 0.18, y: 0.06, z: 0.42 };
        tFaR = { x: 0.12, y: 0.22, z: -0.22 };
        tHdR = { x: 0.0, y: 0.08, z: -0.06 };
      } else if (isCheckingIn) {
        // 10-Second User Inactivity Check-In Choreography:
        // Beat 1: Friendly "Hello? Still there?" wave right at the camera
        // Beat 2: Inquisitive dual open-palm bot shrug ("Anybody home?")
        // Beat 3: Helpful open-hand gesture toward the prompt on the left
        if (checkinPhase < 0.46) {
          const waveOsc = Math.sin(t * 8.4);
          tUaR = { x: -0.20, y: 0.34, z: -0.12 };
          tFaR = { x: -0.16, y: 0.34, z: -1.12 + waveOsc * 0.28 };
          tHdR = { x: 0.0, y: 0.10, z: waveOsc * 0.24 };

          tUaL = { x: 0.02, y: -0.20, z: -0.50 };
          tFaL = { x: 0.04, y: -0.36, z: 0.20 };
        } else if (checkinPhase < 0.80) {
          const breathe = Math.sin(t * 4.2) * 0.05;
          tUaL = { x: 0.10, y: -0.36, z: -0.26 + breathe };
          tFaL = { x: 0.16, y: -0.46, z: 0.54 };
          tHdL = { x: 0.20, y: -0.18, z: 0.18 };

          tUaR = { x: 0.10, y: 0.36, z: 0.26 - breathe };
          tFaR = { x: 0.16, y: 0.46, z: -0.54 };
          tHdR = { x: 0.20, y: 0.18, z: -0.18 };
        } else {
          // Point cleanly toward the waiting input/options on the left
          tUaR = { x: -0.12, y: 0.34, z: 0.16 };
          tFaR = { x: -0.16, y: 0.28, z: -0.38 };
          tHdR = { x: -0.14, y: 0.20, z: 0.08 };
        }
      } else if (isHurray) {
        // Executive Uplink Boost / Twin Victory Lift!
        const pump = Math.sin(t * 7.8);
        tUaL = { x: -0.14, y: -0.24, z: 0.42 + pump * 0.10 };
        tFaL = { x: -0.12, y: -0.30, z: 0.90 + pump * 0.15 };
        tHdL = { x: 0.0, y: 0.0, z: 0.12 };

        tUaR = { x: -0.14, y: 0.24, z: -0.42 - pump * 0.10 };
        tFaR = { x: -0.12, y: 0.30, z: -0.90 - pump * 0.15 };
        tHdR = { x: 0.0, y: 0.0, z: -0.12 };
      } else if (isDramaticReject) {
        // Dramatic & flirty "oh no, we are NOT into that" wave-off while left hand keeps holding tablet
        const wag = Math.sin(dramaticPhase * Math.PI * 5.0) * dramaticEnv;
        if (showServicesTablet || showNameTablet || showCompanyTablet || showEmailTablet) {
          const holdBob = Math.sin(t * 2.1) * 0.012;
          tUaL = { x: -0.55, y: -0.35, z: -0.10 + holdBob };
          tFaL = { x: -0.25, y: -0.78, z: 0.58 };
          tHdL = { x: -0.40, y: -0.25, z: 0.15 };
        } else {
          tUaL = { x: 0.08, y: -0.32, z: -0.44 };
          tFaL = { x: 0.12, y: -0.46, z: 0.36 };
          tHdL = { x: 0.08, y: -0.14, z: 0.10 };
        }
        tUaR = { x: -0.14, y: 0.56 * dramaticEnv + 0.25, z: -0.16 };
        tFaR = { x: -0.12, y: 0.72 * dramaticEnv + 0.32, z: -0.96 * dramaticEnv + wag * 0.30 };
        tHdR = { x: -0.08, y: wag * 0.26, z: wag * 0.34 };
      } else if (showServicesTablet || showNameTablet || showCompanyTablet || showEmailTablet) {
        // =========================================================================
        // HANDHELD TABLET POSE (Name, Services, Company+Role, Email+Phone Tabs):
        // Left hand (viewer's right) grips top bezel of Tablet;
        // Right hand (viewer's left) reaches across chest to present & point!
        // =========================================================================
        const holdBob = Math.sin(t * 2.1) * 0.015;
        const pointPulse = Math.sin(t * 3.4) * 0.025;
        tUaL = { x: -0.55, y: -0.35, z: -0.10 + holdBob };
        tFaL = { x: -0.25, y: -0.78, z: 0.58 };
        tHdL = { x: -0.40, y: -0.25, z: 0.15 };

        tUaR = { x: -0.05, y: 1.15, z: -0.20 + pointPulse };
        tFaR = { x: 0.0, y: 1.38, z: -0.58 - pointPulse * 0.6 };
        tHdR = { x: 0.02, y: 0.55, z: -0.30 + pointPulse * 0.4 };
      } else if (mood === "thinking") {
        // =========================================================================
        // 6 IK-CALIBRATED CONTEXTUAL COMPUTING ACTIONS ("PIXY IS COMPUTING")
        // Verified in Blender 5.2 + FK math for zero mesh clipping!
        // =========================================================================
        if (computingStyle === "chin_ponder") {
          // 1) CHIN PONDER (Classic Thinking Pose):
          //    Right hand/finger rests cleanly on Pixy's chin with subtle thoughtful finger-tap,
          //    while left arm folds across lower chest!
          const tapOsc = Math.sin(t * 5.2);
          tUaR = { x: -0.12, y: 1.28, z: -0.45 };
          tFaR = { x: 0.24, y: 0.51, z: -0.90 + tapOsc * 0.035 };
          tHdR = { x: -0.26, y: 0.16, z: -0.22 + tapOsc * 0.07 };

          tUaL = { x: 0.29, y: -1.31, z: -0.46 };
          tFaL = { x: 0.53, y: -0.85, z: 1.09 };
          tHdL = { x: -0.14, y: -0.10, z: 0.14 };
        } else if (computingStyle === "tablet_note") {
          // NOTING WITH TABLET PEN (left-side conversation inputs):
          // Left hand holds the tablet turned toward Pixy; right hand holds & scribbles with the 3D tablet pen!
          const holdBob = Math.sin(t * 2.1) * 0.012;
          const writeX = Math.sin(t * 6.0) * 0.065;
          const writeY = Math.cos(t * 4.4) * 0.04;
          const jotTap = Math.sin(t * 10.5) * 0.032;

          tUaL = { x: -0.52, y: -0.32, z: -0.10 + holdBob };
          tFaL = { x: -0.24, y: -0.74, z: 0.56 };
          tHdL = { x: -0.34, y: -0.22, z: 0.14 };

          tUaR = { x: -0.14, y: 1.02 + writeX * 0.55, z: -0.22 + writeY * 0.5 };
          tFaR = { x: 0.08 + jotTap * 0.3, y: 1.24 + writeX * 1.05, z: -0.58 + writeY + jotTap * 0.5 };
          tHdR = { x: -0.14 + jotTap, y: 0.38 + writeX * 0.75, z: -0.24 + writeY * 0.7 };
        } else if (computingStyle === "tablet_check") {
          // CHECKING TABLET (tablet inputs: Name, Services, Company+Role, Email+Phone):
          // Left hand holds up the tablet while right hand rests thoughtfully on chin as Pixy checks it!
          const holdBob = Math.sin(t * 2.1) * 0.012;
          const tapOsc = Math.sin(t * 4.6);

          tUaL = { x: -0.55, y: -0.35, z: -0.10 + holdBob };
          tFaL = { x: -0.25, y: -0.78, z: 0.58 };
          tHdL = { x: -0.40, y: -0.25, z: 0.15 };

          tUaR = { x: -0.12, y: 1.28, z: -0.45 };
          tFaR = { x: 0.24, y: 0.51, z: -0.90 + tapOsc * 0.03 };
          tHdR = { x: -0.26, y: 0.16, z: -0.22 + tapOsc * 0.05 };
        } else if (computingStyle === "holo_wrist_scan") {
          // 2) HOLO WRIST SCAN (System Telemetry / Diagnostics):
          //    Left forearm held horizontally like a wrist console while right hand swipes & taps over it!
          const swipe = Math.sin(t * 4.8);
          const tap = Math.cos(t * 7.2);
          tUaL = { x: 0.44, y: -1.23, z: -0.18 };
          tFaL = { x: 0.21, y: -0.90, z: 1.01 };
          tHdL = { x: -0.12, y: -0.08, z: 0.14 };

          tUaR = { x: -0.35, y: 0.94 + swipe * 0.12, z: 0.19 };
          tFaR = { x: 0.53, y: 0.93 + swipe * 0.14, z: -0.73 + tap * 0.06 };
          tHdR = { x: -0.16 + tap * 0.08, y: 0.12, z: -0.16 };
        } else if (computingStyle === "temple_eureka") {
          // 3) TEMPLE EUREKA (Sharpening Next Question / Synthesizing Follow-Up):
          //    Right hand raised beside cheek/temple with rhythmic analytical finger-taps!
          const templeTap = Math.sin(t * 5.6);
          tUaR = { x: -0.37, y: 0.98, z: -0.80 };
          tFaR = { x: -0.10, y: 0.66, z: -0.62 + templeTap * 0.045 };
          tHdR = { x: -0.06, y: 0.04, z: -0.14 + templeTap * 0.08 };

          tUaL = { x: 0.14, y: -0.52, z: -0.44 };
          tFaL = { x: 0.18, y: -0.56, z: 0.48 };
          tHdL = { x: 0.04, y: -0.12, z: 0.10 };
        } else if (computingStyle === "budget_abacus") {
          // 4) BUDGET / TIMELINE ABACUS (Scope, Investment & Launch Velocity Calculation):
          //    Both hands raised in front of chest alternating like precision balance scales!
          const abacusOsc = Math.sin(t * 5.8) * 0.11;
          tUaL = { x: 0.16, y: -0.56, z: -0.24 + abacusOsc };
          tFaL = { x: 0.18, y: -0.76, z: 0.76 + abacusOsc * 0.7 };
          tHdL = { x: 0.16, y: -0.14, z: 0.14 + abacusOsc * 0.5 };

          tUaR = { x: 0.16, y: 0.56, z: 0.24 + abacusOsc };
          tFaR = { x: 0.18, y: 0.76, z: -0.76 + abacusOsc * 0.7 };
          tHdR = { x: 0.16, y: 0.14, z: -0.14 + abacusOsc * 0.5 };
        } else if (computingStyle === "architect_draft") {
          // 5) ARCHITECT DRAFT (System Architecture / Venture Blueprinting):
          //    Right hand sketches 3 discrete mid-air system nodes while left hand anchors the lower holo-frame!
          const nodeX = Math.round(Math.sin(t * 2.2) * 1.3) * 0.14;
          const nodeY = Math.cos(t * 2.2) * 0.12;
          tUaR = { x: -0.16, y: 0.52 - nodeX, z: -0.08 - nodeY };
          tFaR = { x: -0.10, y: 0.48 - nodeX * 0.8, z: -0.84 - nodeY * 0.7 };
          tHdR = { x: 0.10, y: 0.16, z: -0.16 };

          tUaL = { x: 0.20, y: -0.78, z: -0.32 };
          tFaL = { x: 0.24, y: -0.72, z: 0.74 };
          tHdL = { x: 0.12, y: -0.14, z: 0.16 };
        } else {
          // 6) UPLINK ENCRYPT (Finalizing Lead Packet / Dispatching to Pixenox):
          //    Both hands converge around Pixy's glowing chest emblem, pulsing as the brief encrypts!
          const pulse = Math.sin(t * 5.4) * 0.06;
          tUaL = { x: 0.30, y: -0.98, z: -0.26 };
          tFaL = { x: 0.24, y: -0.84 + pulse, z: 0.92 };
          tHdL = { x: 0.08, y: -0.14, z: 0.16 };

          tUaR = { x: 0.30, y: 0.98, z: 0.26 };
          tFaR = { x: 0.24, y: 0.84 - pulse, z: -0.92 };
          tHdR = { x: 0.08, y: 0.14, z: -0.16 };
        }
      } else if (isBlueprinting) {
        // Wide Dual-Arm System Architecture Blueprint Framing!
        const spanOsc = Math.sin(t * 3.2) * 0.05;
        tUaL = { x: 0.12, y: -0.30, z: -0.14 + spanOsc };
        tFaL = { x: 0.16, y: -0.42, z: 0.56 };
        tHdL = { x: 0.18, y: -0.16, z: 0.22 };

        tUaR = { x: 0.12, y: 0.30, z: 0.14 - spanOsc };
        tFaR = { x: 0.16, y: 0.42, z: -0.56 };
        tHdR = { x: 0.18, y: 0.16, z: -0.22 };
      } else if (isCalibrating) {
        // Precision Two-Hand Scope / Timeline Balance Calibration!
        const scaleOsc = Math.sin(t * 4.4) * 0.12;
        tUaL = { x: 0.08, y: -0.40, z: -0.30 + scaleOsc };
        tFaL = { x: 0.14, y: -0.60, z: 0.64 + scaleOsc * 0.5 };
        tHdL = { x: 0.22, y: -0.18, z: 0.14 };

        tUaR = { x: 0.08, y: 0.40, z: 0.30 + scaleOsc };
        tFaR = { x: 0.14, y: 0.60, z: -0.64 + scaleOsc * 0.5 };
        tHdR = { x: 0.22, y: 0.18, z: -0.14 };
      } else if (isSynthesizing) {
        // Dual-Forearm Holo-Core Matrix Synthesis!
        const synthOsc = Math.cos(t * 4.8) * 0.10;
        tUaL = { x: 0.10, y: -0.48, z: -0.26 };
        tFaL = { x: 0.16, y: -0.74, z: 0.74 + synthOsc };
        tHdL = { x: 0.18, y: -0.24, z: 0.20 };

        tUaR = { x: 0.10, y: 0.48, z: 0.26 };
        tFaR = { x: 0.16, y: 0.74, z: -0.74 + synthOsc };
        tHdR = { x: 0.18, y: 0.24, z: -0.20 };
      } else if (isAffirming) {
        // Crisp Executive Spec-Locked Check Gesture!
        tUaR = { x: -0.08, y: 0.44, z: 0.24 };
        tFaR = { x: -0.08, y: 0.68, z: -0.78 };
        tHdR = { x: 0.0, y: 0.18, z: -0.18 };

        tUaL = { x: 0.0, y: -0.18, z: -0.52 };
        tFaL = { x: 0.0, y: -0.34, z: 0.18 };
      } else if (isWaving) {
        // Precision AI-Bot Protocol Salute & Greeting Wave facing the user!
        const waveOsc = Math.sin(t * 8.0);
        tUaR = { x: -0.22, y: 0.26, z: -0.18 };
        tFaR = { x: -0.18, y: 0.30, z: -1.16 + waveOsc * 0.28 };
        tHdR = { x: 0.0, y: 0.08, z: waveOsc * 0.24 };

        tUaL = { x: 0.0, y: -0.18, z: -0.52 };
        tFaL = { x: 0.0, y: -0.34, z: 0.18 };
      } else if (isWinking) {
        tUaR = { x: -0.12, y: 0.38 * winkCurve + 0.16, z: 0.32 - 0.18 * winkCurve };
        tFaR = { x: -0.10, y: 0.55 * winkCurve + 0.30, z: -0.68 * winkCurve - 0.14 };
        tHdR = { x: 0.0, y: 0.14, z: -0.16 * winkCurve };

        tUaL = { x: 0.0, y: -0.16, z: -0.54 };
        tFaL = { x: 0.0, y: -0.32, z: 0.14 };
      } else if (spPresence > 0.04) {
        // =========================================================================
        // 7 PROSODY-DRIVEN CONTEXTUAL SPEECH GESTURE STYLES (FACING THE USER!)
        // Coupled live to syllable energy (`beat`) so Pixy talks WITH its hands!
        // =========================================================================
        const p = spPresence;
        const beat = clamp(audioEnergy * 1.18 + vf.aa * 0.36, 0, 1);

        if (speechStyle === "vision_frame" || isBlueprinting) {
          // 1) VISION FRAME (AI Systems, Architecture, Engenox, GEO/AEO, Scale):
          //    Both hands rise & sculpt a wide 3D architectural horizon in mid-air, expanding on stressed words!
          const span = Math.sin(t * 2.5) * 0.14 + beat * 0.18;
          const lift = Math.cos(t * 1.8) * 0.08 + beat * 0.12;

          tUaL = {
            x: 0.14 * p,
            y: -0.15 + p * (-0.22 + span * 0.45),
            z: -0.56 + p * (0.40 + lift),
          };
          tFaL = {
            x: 0.18 * p,
            y: -0.30 + p * (-0.18 + span * 0.55),
            z: 0.12 + p * (0.52 + beat * 0.18),
          };
          tHdL = { x: 0.22 * p, y: -0.16 * p, z: (0.22 + beat * 0.14) * p };

          tUaR = {
            x: 0.14 * p,
            y: 0.15 + p * (0.22 - span * 0.45),
            z: 0.56 + p * (-0.40 - lift),
          };
          tFaR = {
            x: 0.18 * p,
            y: 0.30 + p * (0.18 - span * 0.55),
            z: -0.12 + p * (-0.52 - beat * 0.18),
          };
          tHdR = { x: 0.22 * p, y: 0.16 * p, z: (-0.22 - beat * 0.14) * p };
        } else if (speechStyle === "precision_weigh" || isCalibrating) {
          // 2) PRECISION WEIGH (Budget, Scope, Investment, Launch Timeline):
          //    Expressive two-hand alternating balance scale — weighing scope vs. velocity!
          const weigh = Math.sin(t * 3.3);
          const accent = beat * 0.16;

          tUaL = {
            x: 0.10 * p,
            y: -0.15 + p * -0.30,
            z: -0.56 + p * (0.28 + weigh * 0.16 + accent * 0.4),
          };
          tFaL = {
            x: 0.16 * p,
            y: -0.30 + p * -0.34,
            z: 0.12 + p * (0.58 + weigh * 0.22 + accent),
          };
          tHdL = { x: 0.26 * p, y: -0.18 * p, z: (0.14 + weigh * 0.12) * p };

          tUaR = {
            x: 0.10 * p,
            y: 0.15 + p * 0.30,
            z: 0.56 + p * (-0.28 + weigh * 0.16 - accent * 0.4),
          };
          tFaR = {
            x: 0.16 * p,
            y: 0.30 + p * 0.34,
            z: -0.12 + p * (-0.58 + weigh * 0.22 - accent),
          };
          tHdR = { x: 0.26 * p, y: 0.18 * p, z: (-0.14 + weigh * 0.12) * p };
        } else if (speechStyle === "witty_aside") {
          // 3) WITTY ASIDE (Sharp dry wit, skipping corporate fluff, punchy observations):
          //    Charismatic right-hand keynote emphasis beat while left hand stays composed!
          const cadence = Math.sin(t * 2.9);
          tUaR = {
            x: -0.14 * p,
            y: 0.15 + p * (0.36 + cadence * 0.08),
            z: 0.56 + p * (-0.36 - beat * 0.16),
          };
          tFaR = {
            x: -0.16 * p,
            y: 0.30 + p * (0.38 + cadence * 0.10),
            z: -0.12 + p * (-0.68 - beat * 0.24 - Math.max(0, cadence) * 0.12),
          };
          tHdR = {
            x: 0.12 * p,
            y: (0.16 + beat * 0.12) * p,
            z: (-0.18 - beat * 0.20) * p,
          };

          tUaL = {
            x: 0.04 * p,
            y: -0.15 + p * -0.10,
            z: -0.56 + p * (0.08 + beat * 0.05),
          };
          tFaL = {
            x: 0.06 * p,
            y: -0.30 + p * -0.14,
            z: 0.12 + p * (0.20 + beat * 0.08),
          };
        } else if (speechStyle === "insight_build" || isSynthesizing) {
          // 4) INSIGHT BUILD (How We Operate, Culture, Dissecting Problems):
          //    Progressive "connecting nodes / stacking layers" in front of core!
          const stepLayer = Math.sin(t * 2.6);
          const cross = Math.cos(t * 2.1);

          tUaL = {
            x: 0.12 * p,
            y: -0.15 + p * (-0.34 - cross * 0.08),
            z: -0.56 + p * (0.32 + stepLayer * 0.12 + beat * 0.10),
          };
          tFaL = {
            x: 0.18 * p,
            y: -0.30 + p * (-0.44 - cross * 0.10),
            z: 0.12 + p * (0.64 - stepLayer * 0.16 + beat * 0.18),
          };
          tHdL = { x: 0.20 * p, y: -0.22 * p, z: (0.18 + beat * 0.14) * p };

          tUaR = {
            x: 0.12 * p,
            y: 0.15 + p * (0.34 + cross * 0.08),
            z: 0.56 + p * (-0.32 + stepLayer * 0.12 - beat * 0.10),
          };
          tFaR = {
            x: 0.18 * p,
            y: 0.30 + p * (0.44 + cross * 0.10),
            z: -0.12 + p * (-0.64 - stepLayer * 0.16 - beat * 0.18),
          };
          tHdR = { x: 0.20 * p, y: 0.22 * p, z: (-0.18 - beat * 0.14) * p };
        } else if (speechStyle === "curious_inquire") {
          // 5) CURIOUS INQUIRE (Asking Name, Company/Role, or raw Project Idea):
          //    Engaged alternating lead-hand -> open dual-palm "tell me everything" gesture toward user!
          const phase = Math.sin(t * 2.2);
          const dualOpen = clamp(0.5 + 0.5 * Math.cos(t * 1.7), 0.25, 1.0);

          tUaR = {
            x: 0.08 * p,
            y: 0.15 + p * (0.30 + 0.10 * phase),
            z: 0.56 + p * (-0.30 - beat * 0.15),
          };
          tFaR = {
            x: 0.16 * p,
            y: 0.30 + p * (0.28 + 0.12 * phase),
            z: -0.12 + p * (-0.54 - beat * 0.22),
          };
          tHdR = { x: 0.24 * p, y: 0.18 * p, z: (-0.18 - beat * 0.16) * p };

          tUaL = {
            x: 0.08 * p * dualOpen,
            y: -0.15 + p * dualOpen * (-0.28 + 0.08 * phase),
            z: -0.56 + p * dualOpen * (0.28 + beat * 0.14),
          };
          tFaL = {
            x: 0.16 * p * dualOpen,
            y: -0.30 + p * dualOpen * (-0.26 + 0.10 * phase),
            z: 0.12 + p * dualOpen * (0.50 + beat * 0.20),
          };
          tHdL = { x: 0.22 * p * dualOpen, y: -0.16 * p, z: (0.16 + beat * 0.14) * p };
        } else if (speechStyle === "triumph_lock") {
          // 6) TRIUMPH LOCK (Brief Locked In / Complete):
          //    Confident core-to-user presentation with upbeat syllable energy!
          const lift = Math.sin(t * 3.0) * 0.10 + beat * 0.18;
          tUaL = { x: -0.06 * p, y: -0.15 + p * -0.26, z: -0.56 + p * (0.44 + lift) };
          tFaL = { x: 0.10 * p, y: -0.30 + p * -0.28, z: 0.12 + p * (0.66 + lift) };
          tHdL = { x: 0.16 * p, y: -0.14 * p, z: (0.20 + beat * 0.14) * p };

          tUaR = { x: -0.06 * p, y: 0.15 + p * 0.26, z: 0.56 + p * (-0.44 - lift) };
          tFaR = { x: 0.10 * p, y: 0.30 + p * 0.28, z: -0.12 + p * (-0.66 - lift) };
          tHdR = { x: 0.16 * p, y: 0.14 * p, z: (-0.20 - beat * 0.14) * p };
        } else {
          // 7) GREET OPEN (Default warm studio host speech facing user):
          const arcA = Math.sin(t * 2.1);
          const arcB = Math.cos(t * 1.65 + 0.8);

          tUaR = {
            x: -0.08 * p,
            y: 0.15 + p * (0.30 + 0.12 * arcA),
            z: 0.56 + p * (-0.30 - beat * 0.16 - 0.10 * Math.max(0, arcA)),
          };
          tFaR = {
            x: 0.10 * p,
            y: 0.30 + p * (0.32 + 0.14 * arcB),
            z: -0.12 + p * (-0.54 - beat * 0.22 - 0.14 * arcB),
          };
          tHdR = {
            x: 0.18 * p,
            y: 0.10 + p * (0.14 + 0.08 * arcA),
            z: -0.05 + p * (-0.14 - beat * 0.14 + 0.12 * arcA),
          };

          tUaL = {
            x: 0.08 * p,
            y: -0.15 + p * (-0.28 + 0.10 * arcA),
            z: -0.56 + p * (0.26 + beat * 0.14 + 0.10 * Math.max(0, -arcA)),
          };
          tFaL = {
            x: 0.12 * p,
            y: -0.30 + p * (-0.30 - 0.12 * arcB),
            z: 0.12 + p * (0.50 + beat * 0.20 - 0.14 * arcA),
          };
          tHdL = {
            x: 0.18 * p,
            y: -0.10 + p * (-0.12 - 0.08 * arcB),
            z: 0.05 + p * (0.14 + beat * 0.14 - 0.12 * arcB),
          };
        }
      } else if (gazeMode === "input" || hoveredPillNDC || isInvitingInput) {
        // WHILE USER IS GIVING INPUT / CHOOSING OPTIONS:
        // Right as controls unlock (`isInvitingInput`), sweep left-side hand (`UpperArm_R`)
        // open-palm toward the input/options ("after you!"), then hold an engaged input-watching stance!
        if (isInvitingInput || hoveredPillNDC) {
          const inviteArc = Math.sin(t * 3.2) * 0.06;
          tUaR = { x: -0.10, y: 0.36, z: 0.16 + inviteArc };
          tFaR = { x: -0.14, y: 0.30, z: -0.44 - inviteArc * 0.5 };
          tHdR = { x: -0.14, y: 0.22, z: 0.10 };

          tUaL = { x: 0.04, y: -0.20, z: -0.50 };
          tFaL = { x: 0.06, y: -0.36, z: 0.20 };
        } else {
          // Engaged Active-Intake Stance turned toward the user's input
          const listenBreath = Math.sin(t * 1.8) * 0.025;
          tUaL = { x: 0.05, y: -0.24, z: -0.48 + listenBreath };
          tFaL = { x: 0.08, y: -0.40, z: 0.26 };
          tHdL = { x: 0.04, y: -0.12, z: 0.08 };

          tUaR = { x: 0.02, y: 0.28, z: 0.42 - listenBreath };
          tFaR = { x: 0.04, y: 0.42, z: -0.32 };
          tHdR = { x: -0.04, y: 0.14, z: -0.06 };
        }
      } else if (isVibing) {
        const pulse = Math.sin(t * 5.6);
        tUaL = { x: 0.08, y: -0.36, z: -0.34 + pulse * 0.14 };
        tFaL = { x: 0.0, y: -0.62, z: 0.68 - pulse * 0.22 };
        tHdL = { x: 0.0, y: -0.12, z: pulse * 0.18 };

        tUaR = { x: 0.08, y: 0.36, z: 0.34 + pulse * 0.14 };
        tFaR = { x: 0.0, y: 0.62, z: -0.68 - pulse * 0.22 };
        tHdR = { x: 0.0, y: 0.12, z: pulse * 0.18 };
      } else {
        // Calm stabilized bot hover idle
        const hoverArm = Math.sin(t * 1.65) * 0.025;
        tUaL = { x: 0.0, y: -0.15, z: -0.55 + hoverArm };
        tFaL = { x: 0.0, y: -0.30, z: 0.14 };
        tHdL = { x: 0.0, y: -0.10, z: 0.05 };

        tUaR = { x: 0.0, y: 0.15, z: 0.55 - hoverArm };
        tFaR = { x: 0.0, y: 0.30, z: -0.14 };
        tHdR = { x: 0.0, y: 0.10, z: -0.05 };
      }
    }

    const stepArm3 = (
      sp: { x: ReturnType<typeof createSpring1D>; y: ReturnType<typeof createSpring1D>; z: ReturnType<typeof createSpring1D> },
      tgt: { x: number; y: number; z: number },
      stiff: number,
      damp: number
    ) => ({
      x: stepSpring1D(sp.x, tgt.x, stiff, damp, dt),
      y: stepSpring1D(sp.y, tgt.y, stiff, damp, dt),
      z: stepSpring1D(sp.z, tgt.z, stiff, damp, dt),
    });

    // Snappier arm servo response so prosody hand beats land crisply on spoken words!
    const uaL = stepArm3(uaLSpring.current, tUaL, 84, 18);
    const faL = stepArm3(faLSpring.current, tFaL, 108, 20.5);
    const hdL = stepArm3(hdLSpring.current, tHdL, 132, 22.5);

    const uaR = stepArm3(uaRSpring.current, tUaR, 84, 18);
    const faR = stepArm3(faRSpring.current, tFaR, 108, 20.5);
    const hdR = stepArm3(hdRSpring.current, tHdR, 132, 22.5);

    applyParentSpaceDelta("UpperArm_L", uaL.x, uaL.y, uaL.z);
    applyCharSpaceChildDelta("Forearm_L", "UpperArm_L", faL.x, faL.y, faL.z);
    applyCharSpaceChildDelta("Hand_L", "Forearm_L", hdL.x, hdL.y, hdL.z);

    applyParentSpaceDelta("UpperArm_R", uaR.x, uaR.y, uaR.z);
    applyCharSpaceChildDelta("Forearm_R", "UpperArm_R", faR.x, faR.y, faR.z);
    applyCharSpaceChildDelta("Hand_R", "Forearm_R", hdR.x, hdR.y, hdR.z);

    // Sync 3D Tablet Stylus Pen directly into Pixy's right hand (`Hand_R`) aiming onto the Pixy-facing screen!
    const showPenNow =
      showNotesTablet && notesTabletMode === "note" && mood === "thinking";
    const penS = stepSpring1D(penScaleSpring.current, showPenNow ? 1.0 : 0.0, 130, 18, dt);
    if (penGroupRef.current && rootGroupRef.current && bones["Hand_R"]) {
      penGroupRef.current.visible = showPenNow || penS > 0.02;
      if (penGroupRef.current.visible) {
        bones["Hand_R"].updateWorldMatrix(true, false);
        bones["Hand_R"].getWorldPosition(penHandWorld);
        rootGroupRef.current.worldToLocal(penHandWorld);

        if (penTargetRef.current) {
          penTargetRef.current.updateWorldMatrix(true, false);
          penTargetRef.current.getWorldPosition(penTargetWorld);
          rootGroupRef.current.worldToLocal(penTargetWorld);
        } else {
          penTargetWorld.set(penHandWorld.x + 0.04, penHandWorld.y - 0.05, penHandWorld.z + 0.04);
        }

        penDir.copy(penTargetWorld).sub(penHandWorld);
        if (penDir.lengthSq() > 0.00001) {
          penDir.normalize();
          penQuat.setFromUnitVectors(penNegY, penDir);
          penGroupRef.current.quaternion.copy(penQuat);
          penGroupRef.current.position.copy(penHandWorld).addScaledVector(penDir, 0.026);
        } else {
          penGroupRef.current.position.copy(penHandWorld);
        }
        penGroupRef.current.scale.setScalar(Math.max(0.0001, penS));
      }
    }

    // -------------------------------------------------------
    // 4. EXPRESSIVE BOT BROW INDICATORS (`Pixy_Brows`)
    // -------------------------------------------------------
    const prosodyBrowBeat = audioEnergy * 0.14;
    const bsRef = browSprings.current;
    const wBrowWelcome = stepSpring1D(
      bsRef.welcome,
      (liveEmotion === "welcoming" ? 0.85 : liveEmotion === "neutral" ? 0.25 : 0) + prosodyBrowBeat,
      110,
      21,
      dt
    );
    const wBrowJoy = stepSpring1D(
      bsRef.joy,
      liveEmotion === "joy" || liveEmotion === "spin" ? 0.90 + prosodyBrowBeat * 0.4 : 0,
      110,
      21,
      dt
    );
    const wBrowHurray = stepSpring1D(
      bsRef.hurray,
      liveEmotion === "hurray" ? 1.0 : 0,
      125,
      22.4,
      dt
    );
    const wBrowFlirtR = stepSpring1D(
      bsRef.flirtyR,
      liveEmotion === "flirty" && browSideRef.current === "R" ? 0.88 : 0,
      115,
      21.4,
      dt
    );
    const wBrowFlirtL = stepSpring1D(
      bsRef.flirtyL,
      liveEmotion === "flirty" && browSideRef.current === "L" ? 0.88 : 0,
      115,
      21.4,
      dt
    );
    const wBrowCurious = stepSpring1D(
      bsRef.curious,
      liveEmotion === "curious" ? 0.95 : 0,
      110,
      21,
      dt
    );
    const wBrowSassy = stepSpring1D(
      bsRef.sassy,
      liveEmotion === "sassy" ? 0.88 : 0,
      110,
      21,
      dt
    );
    const wBrowWorried = stepSpring1D(
      bsRef.worried,
      liveEmotion === "oops" ? 1.0 : 0,
      135,
      23.2,
      dt
    );

    if (browsMesh?.morphTargetInfluences) {
      const bi = browsMesh.morphTargetInfluences;
      if (browsMorphs.brow_welcome !== undefined) bi[browsMorphs.brow_welcome] = clamp(wBrowWelcome, 0, 1);
      if (browsMorphs.brow_joy !== undefined) bi[browsMorphs.brow_joy] = clamp(wBrowJoy, 0, 1);
      if (browsMorphs.brow_hurray !== undefined) bi[browsMorphs.brow_hurray] = clamp(wBrowHurray, 0, 1);
      if (browsMorphs.brow_flirty_R !== undefined) bi[browsMorphs.brow_flirty_R] = clamp(wBrowFlirtR, 0, 1);
      if (browsMorphs.brow_flirty_L !== undefined) bi[browsMorphs.brow_flirty_L] = clamp(wBrowFlirtL, 0, 1);
      if (browsMorphs.brow_curious !== undefined) bi[browsMorphs.brow_curious] = clamp(wBrowCurious, 0, 1);
      if (browsMorphs.brow_sassy !== undefined) bi[browsMorphs.brow_sassy] = clamp(wBrowSassy, 0, 1);
      if (browsMorphs.brow_worried !== undefined) bi[browsMorphs.brow_worried] = clamp(wBrowWorried, 0, 1);
    }

    // -------------------------------------------------------
    // 5. VIDEO-MATCHED EXPRESSIVE BOT EYES (SDF + Crystal Gem Shader)
    // -------------------------------------------------------
    const bl = blinkState.current;
    const hbl = halfBlinkState.current;

    const wWinkL = isWinking && winkSideRef.current === "L" ? winkCurve : 0;
    const wWinkR = isWinking && winkSideRef.current === "R" ? winkCurve : 0;
    const activeWinkMax = Math.max(wWinkL, wWinkR);

    const ls = lidSprings.current;
    const isJoyBurst =
      isSensorPerked ||
      liveEmotion === "hurray" ||
      liveEmotion === "joy" ||
      liveEmotion === "spin" ||
      isAffirming ||
      (isWaving && Math.sin(t * 2.8) > 0.45);
    const wHappyCrescent = stepSpring1D(
      ls.happyCrescent,
      isJoyBurst ? (1 - activeWinkMax) : 0,
      165,
      14.5,
      dt
    );
    const openEyeMask = (1 - activeWinkMax) * (1 - wHappyCrescent);

    const isTabletObserving =
      mood === "thinking" &&
      (computingStyle === "tablet_note" || computingStyle === "tablet_check");
    const wantHalfLid =
      mood === "thinking" &&
      computingStyle !== "budget_abacus" &&
      !isTabletObserving
        ? 0.96
        : liveEmotion === "flirty"
          ? 0.56
          : 0;
    const wHalfLid = stepSpring1D(
      ls.opticFocus,
      wantHalfLid * openEyeMask,
      125,
      20.5,
      dt
    );

    const wSassy = stepSpring1D(
      ls.squint,
      (liveEmotion === "sassy" ? 0.96 : 0) * openEyeMask,
      170,
      18,
      dt
    );
    const wWelcomeWarm = stepSpring1D(
      ls.welcomeWarm,
      (liveEmotion === "welcoming" ? 0.72 : isTabletObserving ? 0.30 : 0) * openEyeMask * (1 - wHalfLid),
      110,
      20,
      dt
    );
    const wWorriedLid = stepSpring1D(
      ls.worriedLid,
      (liveEmotion === "oops" ? 0.98 : 0) * openEyeMask,
      145,
      21,
      dt
    );
    const wWide = stepSpring1D(
      ls.wide,
      (isShowingUp && showupPhase < 0.22
        ? 0.92
        : isCheckingIn
          ? 0.90
          : hoveredPillNDC
            ? 0.58
            : isTabletObserving
              ? computingStyle === "tablet_check"
                ? 0.48
                : 0.28
              : liveEmotion === "curious" && mood !== "thinking"
                ? 0.92
                : 0) *
      openEyeMask *
      (1 - wHalfLid * 0.65),
      175,
      16.5,
      dt
    );

    // Normal blink -> downward U-arc (⌣)
    if (
      bl.blinkProgress < 0 &&
      t >= bl.nextBlinkAt &&
      wHappyCrescent < 0.35 &&
      wHalfLid < 0.45 &&
      !isSensorPerked &&
      !isCheckingIn &&
      !isWinking &&
      !inErrorBurst
    ) {
      bl.blinkProgress = 0;
    }
    let blinkWeight = 0;
    if (bl.blinkProgress >= 0) {
      bl.blinkProgress += dt / 0.18;
      if (bl.blinkProgress >= 1) {
        bl.blinkProgress = -1;
        if (bl.doubleBlinkQueued) {
          bl.doubleBlinkQueued = false;
          bl.nextBlinkAt = t + 0.11;
        } else {
          bl.doubleBlinkQueued = Math.random() < 0.22;
          bl.nextBlinkAt = t + 3.0 + Math.random() * 3.0;
        }
      } else {
        blinkWeight = Math.pow(Math.sin(bl.blinkProgress * Math.PI), 0.72);
      }
    }

    // Half-lid periodic blink -> crisp horizontal slit (—) matching video!
    if (
      hbl.blinkProgress < 0 &&
      t >= hbl.nextBlinkAt &&
      wHalfLid >= 0.45 &&
      !isWinking &&
      !inErrorBurst
    ) {
      hbl.blinkProgress = 0;
    }
    let halfBlinkWeight = 0;
    if (hbl.blinkProgress >= 0) {
      hbl.blinkProgress += dt / 0.18;
      if (hbl.blinkProgress >= 1) {
        hbl.blinkProgress = -1;
        hbl.nextBlinkAt = t + 2.1 + Math.random() * 1.4;
      } else {
        halfBlinkWeight = Math.pow(Math.sin(hbl.blinkProgress * Math.PI), 0.72);
      }
    }

    const effBlink = clamp(
      blinkWeight * (1 - wHappyCrescent) * (1 - activeWinkMax) * (1 - wHalfLid),
      0,
      1
    );
    const effHalfBlink = clamp(
      halfBlinkWeight * wHalfLid * (1 - wHappyCrescent) * (1 - activeWinkMax),
      0,
      1
    );

    const gazeX = clamp(eyePos.x * 0.95, -0.85, 0.85);
    const gazeY = clamp(eyePos.y * 0.85, -0.75, 0.75);
    gemUniforms.uEyeGazeL.value.set(gazeX, gazeY);
    gemUniforms.uEyeGazeR.value.set(gazeX, gazeY);
    gemUniforms.uEyeWide.value = clamp(wWide, 0, 1.1);
    gemUniforms.uEyeBlink.value = effBlink;
    gemUniforms.uEyeHappy.value = clamp(wHappyCrescent, 0, 1);
    gemUniforms.uEyeWarm.value = clamp(wWelcomeWarm, 0, 1);
    gemUniforms.uEyeHalfLid.value = clamp(wHalfLid, 0, 1);
    gemUniforms.uEyeHalfBlink.value = effHalfBlink;
    gemUniforms.uEyeSassy.value = clamp(wSassy, 0, 1);
    gemUniforms.uEyeWorried.value = clamp(wWorriedLid, 0, 1);
    gemUniforms.uEyeWinkL.value = clamp(wWinkL, 0, 1);
    gemUniforms.uEyeWinkR.value = clamp(wWinkR, 0, 1);
    gemUniforms.uEyeQuiver.value = inErrorBurst && !reducedMotion ? Math.sin(t * 36) * errorEnvelope : 0;

    if (eyelidMesh?.morphTargetInfluences) {
      const inf = eyelidMesh.morphTargetInfluences;
      if (eyelidMorphs.blink !== undefined) inf[eyelidMorphs.blink] = effBlink;
      if (eyelidMorphs.wink_L !== undefined) inf[eyelidMorphs.wink_L] = clamp(wWinkL, 0, 1);
      if (eyelidMorphs.wink_R !== undefined) inf[eyelidMorphs.wink_R] = clamp(wWinkR, 0, 1);
      if (eyelidMorphs.squint_budget !== undefined) inf[eyelidMorphs.squint_budget] = clamp(wSassy, 0, 1);
      if (eyelidMorphs.happy_delight !== undefined) inf[eyelidMorphs.happy_delight] = clamp(wHappyCrescent, 0, 1);
      if (eyelidMorphs.wide_alert !== undefined) inf[eyelidMorphs.wide_alert] = clamp(wWide, 0, 1);
      if (eyelidMorphs.flirty_smize !== undefined) inf[eyelidMorphs.flirty_smize] = clamp(wHalfLid, 0, 1);
      if (eyelidMorphs.welcome_warm !== undefined) inf[eyelidMorphs.welcome_warm] = clamp(wWelcomeWarm, 0, 1);
      if (eyelidMorphs.joy_sparkle !== undefined) inf[eyelidMorphs.joy_sparkle] = clamp(wHappyCrescent, 0, 1);
      if (eyelidMorphs.hurray_star !== undefined) inf[eyelidMorphs.hurray_star] = clamp(wHappyCrescent, 0, 1);
      if (eyelidMorphs.worried_lid !== undefined) inf[eyelidMorphs.worried_lid] = clamp(wWorriedLid, 0, 1);
    }

    // -------------------------------------------------------
    // 6. FACS 6-VISEME SPEECH ARTICULATION + CLEAN BOT EXPRESSIONS
    // -------------------------------------------------------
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
    const wantHappyCorners =
      liveEmotion === "welcoming" ||
      liveEmotion === "joy" ||
      liveEmotion === "spin" ||
      liveEmotion === "hurray";
    const wantWittyCorners = liveEmotion === "flirty" || liveEmotion === "sassy";

    const wSmileCorners = stepSpring1D(
      ms.smileCorners,
      wantHappyCorners ? speakingMask * 0.82 * puckerRelax : 0,
      115,
      21.4,
      dt
    );
    const wSmirkCornerR = stepSpring1D(
      ms.smirkCornerR,
      wantWittyCorners && browSideRef.current === "R"
        ? speakingMask * 0.85 * puckerRelax
        : 0,
      115,
      21.4,
      dt
    );
    const wSmirkCornerL = stepSpring1D(
      ms.smirkCornerL,
      wantWittyCorners && browSideRef.current === "L"
        ? speakingMask * 0.85 * puckerRelax
        : 0,
      115,
      21.4,
      dt
    );

    const wMouthWelcome = stepSpring1D(
      ms.welcome,
      liveEmotion === "welcoming" ? 0.85 * nonSpeakingMask : 0,
      100,
      20,
      dt
    );
    const wMouthWittyR = stepSpring1D(
      ms.wittyR,
      wantWittyCorners && browSideRef.current === "R" ? 0.82 * nonSpeakingMask : 0,
      105,
      20.5,
      dt
    );
    const wMouthWittyL = stepSpring1D(
      ms.wittyL,
      wantWittyCorners && browSideRef.current === "L" ? 0.82 * nonSpeakingMask : 0,
      105,
      20.5,
      dt
    );
    const wMouthJoy = stepSpring1D(
      ms.joyGrin,
      liveEmotion === "joy" || liveEmotion === "spin" ? 0.80 * nonSpeakingMask : 0,
      105,
      20.5,
      dt
    );
    const wMouthHurray = stepSpring1D(
      ms.hurray,
      liveEmotion === "hurray" ? 0.92 * nonSpeakingMask : 0,
      115,
      21.4,
      dt
    );
    const wMouthCurious = stepSpring1D(
      ms.curiousOoh,
      liveEmotion === "curious"
        ? (isCheckingIn ? 0.92 : mood === "thinking" ? 0.65 : 0.84) * nonSpeakingMask
        : 0,
      125,
      18,
      dt
    );
    const wMouthWorried = stepSpring1D(
      ms.worriedOops,
      liveEmotion === "oops" ? 0.92 * nonSpeakingMask : 0,
      125,
      22.4,
      dt
    );
    const wBaseSmile = stepSpring1D(
      ms.smile,
      liveEmotion === "neutral"
        ? 0.32 * nonSpeakingMask
        : isSensorPerked
          ? 0.82 * nonSpeakingMask
          : 0,
      90,
      19,
      dt
    );

    const applyMouthMorphs = (
      mesh: THREE.Mesh | null,
      dict: Record<string, number>
    ) => {
      if (!mesh?.morphTargetInfluences) return;
      const inf = mesh.morphTargetInfluences;
      if (dict.mouth_smile !== undefined) inf[dict.mouth_smile] = clamp(wBaseSmile, 0, 1);
      if (dict.smile_corners !== undefined) inf[dict.smile_corners] = clamp(wSmileCorners, 0, 1);
      if (dict.smirk_corner_R !== undefined) inf[dict.smirk_corner_R] = clamp(wSmirkCornerR, 0, 1);
      if (dict.smirk_corner_L !== undefined) inf[dict.smirk_corner_L] = clamp(wSmirkCornerL, 0, 1);
      if (dict.mouth_welcome !== undefined) inf[dict.mouth_welcome] = clamp(wMouthWelcome, 0, 1);
      if (dict.mouth_flirty_R !== undefined) inf[dict.mouth_flirty_R] = clamp(wMouthWittyR, 0, 1);
      if (dict.mouth_flirty_L !== undefined) inf[dict.mouth_flirty_L] = clamp(wMouthWittyL, 0, 1);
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

    // -------------------------------------------------------
    // 7. FACETED AMETHYST-ORCHID GEMSTONE EYE & CHROME RIM AURA
    // -------------------------------------------------------
    currentGlowColor.current.lerp(
      BOT_OPTIC_COLORS[liveEmotion],
      inErrorBurst ? 0.35 : 0.12
    );

    const scanPulse = mood === "thinking" ? 0.14 + 0.10 * Math.sin(t * 5.2) : 0;
    const powerBoost =
      liveEmotion === "hurray"
        ? 0.24 + 0.10 * Math.sin(t * 7.8)
        : liveEmotion === "joy" || liveEmotion === "spin" || isSensorPerked
          ? 0.16 + 0.06 * Math.sin(t * 4.5)
          : 0;
    const errorBoost = inErrorBurst ? 0.45 * errorEnvelope : 0;

    gemUniforms.uGemTint.value.copy(currentGlowColor.current);
    // Keep gem boost controlled (0.95..1.35) so crystal eyes stay rich royal amethyst-orchid, NEVER bleached white!
    gemUniforms.uGemBoost.value =
      0.96 + audioEnergy * 0.34 + scanPulse + powerBoost + errorBoost;
    // Subtle audio & power-reactive chest emblem halo pulse!
    gemUniforms.uChestLogoBoost.value =
      1.0 + audioEnergy * 0.45 + scanPulse * 0.6 + powerBoost * 0.7;

    tongueMaterial.emissive.copy(currentGlowColor.current);
    tongueMaterial.emissiveIntensity = 0.85 + audioEnergy * 1.35;

    const mouthGlowBoost = clamp(
      wMouthWelcome * 0.42 +
      wMouthJoy * 0.50 +
      wMouthHurray * 0.55 +
      wMouthCurious * 0.52 +
      (wMouthWittyR + wMouthWittyL) * 0.35 +
      speakingMask * 0.45,
      0,
      0.85
    );
    lipMaterial.emissive.copy(currentGlowColor.current);
    lipMaterial.emissiveIntensity = 0.34 + audioEnergy * 0.68 + mouthGlowBoost * 0.45;

    if (rimLightRef.current) {
      rimLightRef.current.color.set(inErrorBurst ? "#ef4444" : "#c084fc");
      rimLightRef.current.intensity =
        3.2 + audioEnergy * 1.8 + powerBoost * 1.6 + errorBoost * 2.0;
      rimLightRef.current.position.set(stageX + 0.9, stageY + 1.25, -2.4);
    }
  });

  return (
    <>
      <pointLight ref={rimLightRef} distance={9.0} decay={1.75} />

      <group ref={rootGroupRef} position={[stageX, stageY, 0]} scale={actorScale}>
        <primitive object={clonedScene} />

        {/* Sleek Obsidian-Amethyst Glass Notes/Verify Tablet (faces Pixy; covers conversation gap) */}
        <PixyNotesTablet
          visible={showNotesTablet}
          mode={notesTabletMode}
          torsoYawRef={torsoYawRef}
          isMobile={isMobile}
          penTargetRef={penTargetRef}
        />

        {/* Sleek 3D Tablet Stylus Pen gripped in Pixy's right hand when noting */}
        <group ref={penGroupRef} visible={false}>
          {/* Glowing stylus nib extending along -Y toward the Pixy-facing screen */}
          <mesh position={[0, -0.068, 0]} rotation={[Math.PI, 0, 0]} material={penTipMat}>
            <coneGeometry args={[0.0055, 0.020, 16]} />
          </mesh>
          {/* Main brushed-obsidian stylus shaft passing through Pixy's hand */}
          <mesh position={[0, 0.008, 0]} material={penBodyMat} castShadow>
            <cylinderGeometry args={[0.0068, 0.0056, 0.136, 20]} />
          </mesh>
          {/* Glowing amethyst grip & tail bands visible out the top of Pixy's hand */}
          <mesh position={[0, 0.056, 0]} material={penAccentMat}>
            <cylinderGeometry args={[0.0074, 0.0074, 0.012, 20]} />
          </mesh>
          <mesh position={[0, -0.038, 0]} material={penAccentMat}>
            <cylinderGeometry args={[0.0066, 0.0066, 0.010, 20]} />
          </mesh>
          {/* Rounded stylus cap */}
          <mesh position={[0, 0.078, 0]} material={penBodyMat}>
            <sphereGeometry args={[0.0068, 16, 12]} />
          </mesh>
        </group>

        {/* Sleek Obsidian-Amethyst Glass Tablet for Services Selection */}
        <PixyServicesTablet
          visible={showServicesTablet}
          interactive={servicesInteractive}
          disabled={servicesDisabled}
          torsoYawRef={torsoYawRef}
          isMobile={isMobile}
          hoveredServiceId={hoveredServiceId}
          wildcardRejectCount={wildcardRejectCount}
          onSelectService={(serviceTitle) => onSelectService?.(serviceTitle)}
          onHoverService={(serviceId, ndc) => {
            setHoveredServiceId(serviceId);
            setHoveredServiceNDC(ndc);
          }}
          onHoverSfx={onServiceHoverSfx}
        />

        {/* Sleek Obsidian-Amethyst Glass Tablet for Name Input */}
        <PixyNameTablet
          visible={showNameTablet}
          interactive={nameTabletInteractive}
          torsoYawRef={torsoYawRef}
          isMobile={isMobile}
          initialValue={nameInitialValue}
          errorMessage={nameErrorMessage}
          validate={validateName ?? (() => null)}
          onFocusChange={onNameFocusChange}
          onTypingPulse={onNameTypingPulse}
          onValidationError={onNameValidationError}
          onClearError={onNameClearError}
          onHoverSfx={onNameHoverSfx}
          onSubmit={(val) => onNameSubmit?.(val)}
        />

        {/* Sleek Obsidian-Amethyst Glass Tablet for Company & Role */}
        <PixyDualFieldTablet
          visible={showCompanyTablet}
          interactive={companyTabletInteractive}
          torsoYawRef={torsoYawRef}
          isMobile={isMobile}
          badge="PIXY // VENTURE"
          firstId="pixy-tablet-company-input"
          secondId="pixy-tablet-role-input"
          firstLabel="Company :"
          secondLabel="Role :"
          firstPlaceholder="Company or venture…"
          secondPlaceholder="Your role…"
          firstAutoComplete="organization"
          secondAutoComplete="organization-title"
          submitLabel="Continue"
          initialFirst={companyInitialValue}
          initialSecond={roleInitialValue}
          errorMessage={companyErrorMessage}
          validate={validateCompany ?? (() => null)}
          onFocusChange={onCompanyFocusChange}
          onTypingPulse={onCompanyTypingPulse}
          onValidationError={onCompanyValidationError}
          onClearError={onCompanyClearError}
          onHoverSfx={onCompanyHoverSfx}
          onSubmit={(comp, role) => onCompanySubmit?.(comp, role)}
        />

        {/* Sleek Obsidian-Amethyst Glass Tablet for Email & Phone */}
        <PixyDualFieldTablet
          visible={showEmailTablet}
          interactive={emailTabletInteractive}
          torsoYawRef={torsoYawRef}
          isMobile={isMobile}
          badge="PIXY // UPLINK"
          firstId="pixy-tablet-email-input"
          secondId="pixy-tablet-phone-input"
          firstLabel="Email :"
          secondLabel="Phone No :"
          firstPlaceholder="you@company.com"
          secondPlaceholder="Phone (optional)"
          firstType="email"
          secondType="tel"
          firstAutoComplete="email"
          secondAutoComplete="tel"
          submitLabel="Send to Pixenox"
          initialFirst={emailInitialValue}
          initialSecond={phoneInitialValue}
          errorMessage={emailErrorMessage}
          validate={validateEmail ?? (() => null)}
          onFocusChange={onEmailFocusChange}
          onTypingPulse={onEmailTypingPulse}
          onValidationError={onEmailValidationError}
          onClearError={onEmailClearError}
          onHoverSfx={onEmailHoverSfx}
          onSubmit={(email, phone) => onEmailSubmit?.(email, phone)}
        />

        {/* Fast O(1) bounding-box hit proxy (`meshBounds`) so pointer events never CPU-skin 35k triangles! */}
        <mesh
          position={[0, 0.02, 0.04]}
          material={hitProxyMat}
          raycast={meshBounds}
          onPointerMove={handlePixyPointerMove}
          onClick={handlePixyClick}
          onPointerOver={() => {
            isHoveringPixyRef.current = true;
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            isHoveringPixyRef.current = false;
            document.body.style.cursor = "";
          }}
        >
          <boxGeometry args={[0.56, 0.92, 0.38]} />
        </mesh>
      </group>

      <ContactShadows
        position={[stageX, stageY - actorScale * 0.498, 0]}
        frames={1}
        resolution={256}
        opacity={0.78}
        scale={isMobile ? 4.4 : 5.8}
        blur={1.8}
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

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);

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
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.06, 5.35], fov: 36 }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
        }}
      >
        <PointerListener pointerRef={pointerRef} />

        {/* Silky Smoked-Amethyst & Pearl-Lavender Studio Rig (soft round domes = ZERO rectangular barcode stripes!) */}
        <ambientLight color="#211033" intensity={0.42} />
        <directionalLight position={[0.8, 5.8, -0.4]} intensity={1.85} color="#f5ecff" />
        <directionalLight position={[-4.6, 2.0, -1.5]} intensity={2.15} color="#e9d5ff" />
        <directionalLight position={[4.8, 2.0, -1.5]} intensity={2.35} color="#d8b4fe" />

        <Environment resolution={256} environmentIntensity={0.62}>
          {/* Overhead Soft Circular Dome — smooth velvety plum-silver crown & horn sheen */}
          <Lightformer
            form="circle"
            intensity={2.2}
            color="#e9d5ff"
            scale={[6.5, 6.5, 1]}
            position={[1.1, 6.0, -1.0]}
            target={[1.1, 0.1, 0]}
          />
          {/* Left Soft Circular Rim Diffuser — smooth organic contour along left cheek & arm */}
          <Lightformer
            form="circle"
            intensity={2.4}
            color="#f3e8ff"
            scale={[5.5, 7.5, 1]}
            position={[-5.2, 1.2, -0.6]}
            target={[1.1, 0.0, 0]}
          />
          {/* Right Soft Circular Rim Diffuser — smooth organic contour along right cheek & arm */}
          <Lightformer
            form="circle"
            intensity={2.5}
            color="#d8b4fe"
            scale={[5.5, 7.5, 1]}
            position={[6.6, 1.2, -0.6]}
            target={[1.2, 0.0, 0]}
          />
          {/* Warm Royal-Amethyst Under-Wrap Diffusers — rich velvet purple depth without hard stripes */}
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
