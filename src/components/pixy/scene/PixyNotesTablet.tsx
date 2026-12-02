"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { clamp, createSpring1D, stepSpring1D } from "./springMath";

export type PixyNotesTabletMode = "note" | "check";

interface PixyNotesTabletProps {
  visible: boolean;
  mode: PixyNotesTabletMode;
  torsoYawRef: React.MutableRefObject<number>;
  isMobile: boolean;
  penTargetRef?: React.RefObject<THREE.Group | null>;
}

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  s.moveTo(x + radius, y);
  s.lineTo(x + width - radius, y);
  s.quadraticCurveTo(x + width, y, x + width, y + radius);
  s.lineTo(x + width, y + height - radius);
  s.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  s.lineTo(x + radius, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - radius);
  s.lineTo(x, y + radius);
  s.quadraticCurveTo(x, y, x + radius, y);
  return s;
}

function createPixenoxLogoTextures(img: HTMLImageElement): {
  logoTex: THREE.CanvasTexture;
  haloTex: THREE.CanvasTexture;
} {
  const size = 512;

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.drawImage(img, 0, 0, size, size);
    const imageData = ctx.getImageData(0, 0, size, size);
    const data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      // Smoothly key out dark JPEG background while preserving crisp anti-aliased edges
      const t = clamp((lum - 36) / (150 - 36), 0, 1);
      const smooth = t * t * (3 - 2 * t);
      data[i] = 246;
      data[i + 1] = 242;
      data[i + 2] = 255;
      data[i + 3] = Math.round(smooth * 255);
    }
    ctx.putImageData(imageData, 0, 0);
  }

  const haloCanvas = document.createElement("canvas");
  haloCanvas.width = size;
  haloCanvas.height = size;
  const haloCtx = haloCanvas.getContext("2d");
  if (haloCtx) {
    haloCtx.filter = "blur(10px)";
    haloCtx.drawImage(canvas, 0, 0);
    haloCtx.filter = "none";
  }

  const logoTex = new THREE.CanvasTexture(canvas);
  logoTex.colorSpace = THREE.SRGBColorSpace;
  logoTex.generateMipmaps = true;
  logoTex.minFilter = THREE.LinearMipmapLinearFilter;
  logoTex.magFilter = THREE.LinearFilter;
  logoTex.needsUpdate = true;

  const haloTex = new THREE.CanvasTexture(haloCanvas);
  haloTex.colorSpace = THREE.SRGBColorSpace;
  haloTex.generateMipmaps = true;
  haloTex.minFilter = THREE.LinearMipmapLinearFilter;
  haloTex.magFilter = THREE.LinearFilter;
  haloTex.needsUpdate = true;

  return { logoTex, haloTex };
}

export function PixyNotesTablet({
  visible,
  mode,
  torsoYawRef,
  isMobile,
  penTargetRef,
}: PixyNotesTabletProps) {
  const anchorRef = useRef<THREE.Group>(null);
  const scaleSpring = useRef(createSpring1D(0));

  const {
    chassisGeo,
    screenGeo,
    bezelRimGeo,
    cameraIslandGeo,
    backTrimGeo,
    chassisMat,
    screenMat,
    rimMat,
    backTrimMat,
    cameraIslandMat,
    lensMat,
    logoMat,
    logoHaloMat,
    placeholderTex,
  } = useMemo(() => {
    const w = 0.272;
    const h = 0.312;
    const r = 0.022;

    const cGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(w, h, r), {
      depth: 0.011,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 3,
    });
    cGeo.center();

    const sGeo = new THREE.ShapeGeometry(createRoundedRectShape(w - 0.022, h - 0.026, 0.014));

    const outer = createRoundedRectShape(w - 0.010, h - 0.012, 0.018);
    const inner = createRoundedRectShape(w - 0.017, h - 0.019, 0.014);
    outer.holes.push(inner);
    const bGeo = new THREE.ShapeGeometry(outer);

    const camGeo = new THREE.ShapeGeometry(createRoundedRectShape(0.044, 0.062, 0.011));

    const bOuter = createRoundedRectShape(w - 0.020, h - 0.024, 0.016);
    const bInner = createRoundedRectShape(w - 0.024, h - 0.028, 0.014);
    bOuter.holes.push(bInner);
    const btGeo = new THREE.ShapeGeometry(bOuter);

    const pTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
    pTex.needsUpdate = true;

    const cMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#140b24"),
      roughness: 0.22,
      metalness: 0.65,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
      sheen: 0.55,
      sheenColor: new THREE.Color("#7c3aed"),
    });

    const sMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#0b0818"),
      emissive: new THREE.Color("#3b82f6"),
      emissiveIntensity: 0.55,
      roughness: 0.14,
      metalness: 0.1,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
    });

    const rMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#a855f7"),
      transparent: true,
      opacity: 0.78,
    });

    const btMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#8b5cf6"),
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
    });

    const camMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#090512"),
      roughness: 0.16,
      metalness: 0.82,
      clearcoat: 0.92,
      side: THREE.DoubleSide,
    });

    const lMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#07040d"),
      emissive: new THREE.Color("#7c3aed"),
      emissiveIntensity: 0.14,
      roughness: 0.08,
      metalness: 0.92,
      side: THREE.DoubleSide,
    });

    const lgMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#f5f3ff"),
      map: pTex,
      emissive: new THREE.Color("#c4b5fd"),
      emissiveMap: pTex,
      emissiveIntensity: 0.52,
      roughness: 0.18,
      metalness: 0.75,
      transparent: true,
      alphaTest: 0.04,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const lgHaloMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#a855f7"),
      map: pTex,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    return {
      chassisGeo: cGeo,
      screenGeo: sGeo,
      bezelRimGeo: bGeo,
      cameraIslandGeo: camGeo,
      backTrimGeo: btGeo,
      chassisMat: cMat,
      screenMat: sMat,
      rimMat: rMat,
      backTrimMat: btMat,
      cameraIslandMat: camMat,
      lensMat: lMat,
      logoMat: lgMat,
      logoHaloMat: lgHaloMat,
      placeholderTex: pTex,
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;
    let createdLogoTex: THREE.CanvasTexture | null = null;
    let createdHaloTex: THREE.CanvasTexture | null = null;

    const img = new Image();
    img.src = "/logo.jpg";
    img.onload = () => {
      if (cancelled) return;
      const { logoTex, haloTex } = createPixenoxLogoTextures(img);
      createdLogoTex = logoTex;
      createdHaloTex = haloTex;
      logoMat.map = logoTex;
      logoMat.emissiveMap = logoTex;
      logoMat.needsUpdate = true;
      logoHaloMat.map = haloTex;
      logoHaloMat.needsUpdate = true;
    };

    return () => {
      cancelled = true;
      createdLogoTex?.dispose();
      createdHaloTex?.dispose();
    };
  }, [logoMat, logoHaloMat]);

  useEffect(() => {
    return () => {
      chassisGeo.dispose();
      screenGeo.dispose();
      bezelRimGeo.dispose();
      cameraIslandGeo.dispose();
      backTrimGeo.dispose();
      chassisMat.dispose();
      screenMat.dispose();
      rimMat.dispose();
      backTrimMat.dispose();
      cameraIslandMat.dispose();
      lensMat.dispose();
      logoMat.dispose();
      logoHaloMat.dispose();
      placeholderTex.dispose();
    };
  }, [
    chassisGeo,
    screenGeo,
    bezelRimGeo,
    cameraIslandGeo,
    backTrimGeo,
    chassisMat,
    screenMat,
    rimMat,
    backTrimMat,
    cameraIslandMat,
    lensMat,
    logoMat,
    logoHaloMat,
    placeholderTex,
  ]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    const s = stepSpring1D(scaleSpring.current, visible ? 1.0 : 0.0, 108, 16.5, dt);

    if (!anchorRef.current) return;
    anchorRef.current.visible = visible || s > 0.015;
    if (!anchorRef.current.visible) return;

    const safeS = Math.max(0.0001, s);
    const yaw = torsoYawRef.current;
    const localOffsetX = isMobile ? 0.068 : 0.108;
    const localOffsetZ = 0.242;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);

    const floatY = Math.sin(t * 2.1) * 0.004;
    anchorRef.current.position.set(
      localOffsetX * cosY + localOffsetZ * sinY,
      -0.226 + floatY,
      -localOffsetX * sinY + localOffsetZ * cosY
    );
    anchorRef.current.rotation.set(0, yaw, 0);
    anchorRef.current.scale.setScalar(safeS * (isMobile ? 1.1 : 1.0));

    // Screen glow, rear trim & Pixenox logo subtle pulse
    const glowTint = mode === "check" ? "#34d399" : "#67e8f9";
    rimMat.opacity = clamp(0.54 + Math.sin(t * 3.2) * 0.15, 0, 1);
    rimMat.color.set(glowTint);
    backTrimMat.color.set(mode === "check" ? "#34d399" : "#a855f7");
    backTrimMat.opacity = clamp(0.24 + Math.sin(t * 2.8) * 0.08, 0, 1);
    screenMat.emissive.set(mode === "check" ? "#10b981" : "#38bdf8");
    screenMat.emissiveIntensity = 0.48 + Math.sin(t * 4.0) * 0.14;
    logoMat.emissive.set(mode === "check" ? "#a7f3d0" : "#ddd6fe");
    logoMat.emissiveIntensity = 0.50 + Math.sin(t * 2.6) * 0.12;
    logoHaloMat.color.set(mode === "check" ? "#34d399" : "#a855f7");
    logoHaloMat.opacity = clamp(0.30 + Math.sin(t * 2.6) * 0.08, 0, 1);

    // Animated writing target on the Pixy-facing screen surface (+Z side)
    if (penTargetRef?.current) {
      const lineCycle = (t * 0.55) % 1;
      const lineRow = Math.floor((t * 0.55) % 3);
      const strokeX = -0.036 + lineCycle * 0.072 + Math.sin(t * 12.0) * 0.008;
      const strokeY = 0.044 - lineRow * 0.036 + Math.cos(t * 15.0) * 0.006;
      penTargetRef.current.position.set(strokeX, strokeY, 0.011);
    }
  });

  return (
    <group ref={anchorRef} visible={false}>
      {/* Inner group turned toward Pixy (YXZ: rotate Y ~180° + angle toward Pixy center, then pitch screen up toward Pixy's eyes!) */}
      <group rotation={[-0.46, Math.PI + 0.26, 0.04]} rotation-order="YXZ">
        {/* Brushed Smoked-Obsidian & Amethyst Tablet Chassis */}
        <mesh geometry={chassisGeo} material={chassisMat} castShadow receiveShadow />

        {/* Pixy-Facing Screen (+Z in local space, hidden from user!) */}
        <mesh position={[0, 0, 0.0072]} geometry={screenGeo} material={screenMat} />
        <mesh position={[0, 0, 0.0078]} geometry={bezelRimGeo} material={rimMat} />

        {/* Writing target anchor on the Pixy-facing screen surface */}
        <group ref={penTargetRef} position={[0, 0.03, 0.011]} />

        {/* Sleek Rear Shell Details (-Z in local space, proud of chassis back at -0.0085 -> faces user cleanly!) */}
        <mesh position={[0, 0, -0.0088]} rotation={[0, Math.PI, 0]} geometry={backTrimGeo} material={backTrimMat} />
        <mesh position={[-0.084, 0.102, -0.0090]} rotation={[0, Math.PI, 0]} geometry={cameraIslandGeo} material={cameraIslandMat} />
        <mesh position={[-0.084, 0.116, -0.0094]} rotation={[0, Math.PI, 0]} material={lensMat}>
          <circleGeometry args={[0.009, 20]} />
        </mesh>
        <mesh position={[-0.084, 0.088, -0.0094]} rotation={[0, Math.PI, 0]} material={lensMat}>
          <circleGeometry args={[0.009, 20]} />
        </mesh>
        {/* Backlit Metallic Pixenox Emblem & Soft Violet Halo on Rear Shell */}
        <mesh position={[0, -0.006, -0.0090]} rotation={[0, Math.PI, 0]} material={logoHaloMat} renderOrder={2}>
          <planeGeometry args={[0.126, 0.126]} />
        </mesh>
        <mesh position={[0, -0.006, -0.0093]} rotation={[0, Math.PI, 0]} material={logoMat} renderOrder={3}>
          <planeGeometry args={[0.118, 0.118]} />
        </mesh>
      </group>
    </group>
  );
}
