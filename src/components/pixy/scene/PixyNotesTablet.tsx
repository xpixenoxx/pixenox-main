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
    sparkMat,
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
      opacity: 0.34,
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
      emissiveIntensity: 0.12,
      roughness: 0.08,
      metalness: 0.92,
      side: THREE.DoubleSide,
    });

    const spMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#a78bfa"),
      transparent: true,
      opacity: 0.42,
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
      sparkMat: spMat,
    };
  }, []);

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
      sparkMat.dispose();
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
    sparkMat,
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

    // Screen glow & trim subtle pulse
    const glowTint = mode === "check" ? "#34d399" : "#67e8f9";
    rimMat.opacity = clamp(0.54 + Math.sin(t * 3.2) * 0.15, 0, 1);
    rimMat.color.set(glowTint);
    backTrimMat.color.set(mode === "check" ? "#34d399" : "#a855f7");
    backTrimMat.opacity = clamp(0.32 + Math.sin(t * 2.8) * 0.08, 0, 1);
    screenMat.emissive.set(mode === "check" ? "#10b981" : "#38bdf8");
    screenMat.emissiveIntensity = 0.48 + Math.sin(t * 4.0) * 0.14;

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

        {/* Sleek Rear Shell Details (-Z in local space -> faces user cleanly!) */}
        <mesh position={[0, 0, -0.0076]} rotation={[0, Math.PI, 0]} geometry={backTrimGeo} material={backTrimMat} />
        <mesh position={[-0.084, 0.102, -0.0080]} rotation={[0, Math.PI, 0]} geometry={cameraIslandGeo} material={cameraIslandMat} />
        <mesh position={[-0.084, 0.116, -0.0086]} rotation={[0, Math.PI, 0]} material={lensMat}>
          <circleGeometry args={[0.009, 20]} />
        </mesh>
        <mesh position={[-0.084, 0.088, -0.0086]} rotation={[0, Math.PI, 0]} material={lensMat}>
          <circleGeometry args={[0.009, 20]} />
        </mesh>
        {/* Subtle minimal emblem accent bar on the back of the tablet */}
        <mesh position={[0, 0, -0.0082]} rotation={[0, Math.PI, 0]} material={sparkMat}>
          <planeGeometry args={[0.032, 0.004]} />
        </mesh>
      </group>
    </group>
  );
}
