"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { ArrowUpRight, Compass, Cpu, Network, Sparkles } from "lucide-react";
import * as THREE from "three";
import { clamp, createSpring1D, stepSpring1D } from "./springMath";

export interface PixyServiceNodeItem {
  id: string;
  title: string;
  shortTitle: string;
  tag: string;
  href?: string;
  isWildcard?: boolean;
}

export const PIXY_SERVICE_ITEMS: PixyServiceNodeItem[] = [
  {
    id: "ai-systems",
    title: "AI Systems Engineering",
    shortTitle: "AI Systems",
    tag: "MULTI-AGENT AI",
    href: "/engineering/ai-systems",
  },
  {
    id: "ai-visibility",
    title: "AI Visibility (GEO/AEO) & Engenox",
    shortTitle: "GEO / AEO & Engenox",
    tag: "AI VISIBILITY",
    href: "/engineering/ai-visibility",
  },
  {
    id: "enterprise-intel",
    title: "Enterprise Intelligence Engineering",
    shortTitle: "Enterprise Intel",
    tag: "DATA PLATFORMS",
    href: "/engineering/enterprise-intelligence-engineering",
  },
  {
    id: "something-else",
    title: "Something Else",
    shortTitle: "Something Else",
    tag: "WILDCARD",
    isWildcard: true,
  },
];

export const CORE_PIXY_SERVICE_TITLES = new Set(
  PIXY_SERVICE_ITEMS.filter((item) => !item.isWildcard).map((item) => item.title)
);

interface PixyServicesTabletProps {
  visible: boolean;
  interactive: boolean;
  disabled?: boolean;
  torsoYawRef: React.MutableRefObject<number>;
  isMobile: boolean;
  hoveredServiceId: string | null;
  wildcardRejectCount: number;
  onSelectService: (serviceTitle: string) => void;
  onHoverService: (serviceId: string | null, ndc: { x: number; y: number } | null) => void;
  onHoverSfx?: () => void;
}

const NODE_ICONS: Record<string, React.ReactNode> = {
  "ai-systems": <Cpu size={13} strokeWidth={2.1} />,
  "ai-visibility": <Sparkles size={13} strokeWidth={2.1} />,
  "enterprise-intel": <Network size={13} strokeWidth={2.1} />,
  "something-else": <Compass size={13} strokeWidth={2.1} />,
};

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

export function PixyServicesTablet({
  visible,
  interactive,
  disabled = false,
  torsoYawRef,
  isMobile,
  hoveredServiceId,
  wildcardRejectCount,
  onSelectService,
  onHoverService,
  onHoverSfx,
}: PixyServicesTabletProps) {
  const anchorRef = useRef<THREE.Group>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const rejectFlashUntilRef = useRef<number>(0);

  const [screenMounted, setScreenMounted] = useState(false);
  const scaleSpring = useRef(createSpring1D(0));

  useEffect(() => {
    if (wildcardRejectCount > 0) {
      rejectFlashUntilRef.current = performance.now() + 1700;
    }
  }, [wildcardRejectCount]);

  useEffect(() => {
    if (!visible || !interactive) {
      setScreenMounted(false);
      return;
    }
    const t = setTimeout(() => {
      setScreenMounted(true);
    }, 120);
    return () => clearTimeout(t);
  }, [visible, interactive]);

  const {
    chassisGeo,
    screenGeo,
    bezelRimGeo,
    chassisMat,
    screenMat,
    rimMat,
    sparkMat,
  } = useMemo(() => {
    const w = 0.308;
    const h = 0.376;
    const r = 0.022;

    const cGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(w, h, r), {
      depth: 0.010,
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

    const cMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#140b24"),
      roughness: 0.24,
      metalness: 0.62,
      clearcoat: 0.8,
      clearcoatRoughness: 0.16,
      sheen: 0.5,
      sheenColor: new THREE.Color("#7c3aed"),
    });

    const sMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#090613"),
      emissive: new THREE.Color("#1a1033"),
      emissiveIntensity: 0.65,
      roughness: 0.12,
      metalness: 0.15,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
    });

    const rMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#a855f7"),
      transparent: true,
      opacity: 0.72,
    });

    const spMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#c084fc"),
      transparent: true,
      opacity: 0.88,
    });

    return {
      chassisGeo: cGeo,
      screenGeo: sGeo,
      bezelRimGeo: bGeo,
      chassisMat: cMat,
      screenMat: sMat,
      rimMat: rMat,
      sparkMat: spMat,
    };
  }, []);

  useEffect(() => {
    return () => {
      chassisGeo.dispose();
      screenGeo.dispose();
      bezelRimGeo.dispose();
      chassisMat.dispose();
      screenMat.dispose();
      rimMat.dispose();
      sparkMat.dispose();
    };
  }, [chassisGeo, screenGeo, bezelRimGeo, chassisMat, screenMat, rimMat, sparkMat]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    const s = stepSpring1D(scaleSpring.current, visible ? 1.0 : 0.0, 92, 15.5, dt);

    if (!anchorRef.current) return;
    anchorRef.current.visible = visible || s > 0.015;
    if (!anchorRef.current.visible) return;

    const safeS = Math.max(0.0001, s);
    const yaw = torsoYawRef.current;
    const localOffsetX = isMobile ? 0.098 : 0.172;
    const localOffsetZ = 0.222;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);

    const floatY = Math.sin(t * 2.1) * 0.004;
    anchorRef.current.position.set(
      localOffsetX * cosY + localOffsetZ * sinY,
      -0.205 + floatY,
      -localOffsetX * sinY + localOffsetZ * cosY
    );
    anchorRef.current.rotation.set(0.02, yaw - 0.08, -0.04);
    anchorRef.current.scale.setScalar(safeS * (isMobile ? 1.12 : 1.0));

    const inRejectFlash = performance.now() < rejectFlashUntilRef.current;
    rimMat.opacity = clamp(
      0.56 + Math.sin(t * 3.0) * 0.15 + (inRejectFlash ? 0.25 : 0),
      0,
      1
    );
    rimMat.color.set(inRejectFlash ? "#f43f5e" : screenMounted ? "#67e8f9" : "#a855f7");
  });

  const emitHoverNDC = (idx: number, serviceId: string) => {
    onHoverSfx?.();
    const el = itemRefs.current[idx];
    if (el && typeof window !== "undefined") {
      const r = el.getBoundingClientRect();
      onHoverService(serviceId, {
        x: ((r.left + r.width * 0.5) / (window.innerWidth || 1)) * 2 - 1,
        y: -(((r.top + r.height * 0.5) / (window.innerHeight || 1)) * 2 - 1),
      });
    } else {
      onHoverService(serviceId, null);
    }
  };

  return (
    <group ref={anchorRef} visible={false}>
      {/* Brushed Smoked-Obsidian & Amethyst Tablet Chassis */}
      <mesh geometry={chassisGeo} material={chassisMat} castShadow receiveShadow />

      {/* Dark Glass Screen */}
      <mesh position={[0, 0, 0.0072]} geometry={screenGeo} material={screenMat} />

      {/* Subtle Luminous Bezel Trim */}
      <mesh position={[0, 0, 0.0078]} geometry={bezelRimGeo} material={rimMat} />

      {/* Top Camera / Status LED */}
      <mesh position={[0, 0.181, 0.0085]}>
        <circleGeometry args={[0.0034, 16]} />
        <meshBasicMaterial color={wildcardRejectCount > 0 ? "#ef4444" : "#67e8f9"} />
      </mesh>

      {/* Two subtle playful holographic accent ticks above top-right corner */}
      <mesh position={[0.178, 0.210, 0.005]} rotation={[0, 0, -0.35]} material={sparkMat}>
        <planeGeometry args={[0.007, 0.032]} />
      </mesh>
      <mesh position={[0.204, 0.192, 0.005]} rotation={[0, 0, -0.78]} material={sparkMat}>
        <planeGeometry args={[0.007, 0.028]} />
      </mesh>

      {screenMounted && (
        <Html center position={[0, 0, 0.011]} zIndexRange={[35, 45]}>
          <div
            className={`pixy-tablet-screen pixy-services-tablet-screen ${isMobile ? "is-mobile" : ""}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pixy-tablet-screen__header">
              <span className="pixy-tablet-screen__dot" />
              <span className="pixy-tablet-screen__badge">PIXY // ARENAS</span>
            </div>

            <div className="pixy-services-tab__body">
              <div className="pixy-tablet-screen__label">Select an arena :</div>

              <div className="pixy-services-tab__list" role="group" aria-label="Pixenox engineering services">
                {PIXY_SERVICE_ITEMS.map((svc, idx) => {
                  const isHovered = hoveredServiceId === svc.id;
                  const isRejectedWildcard = Boolean(svc.isWildcard && wildcardRejectCount > 0);
                  return (
                    <div
                      key={svc.isWildcard ? `${svc.id}-${wildcardRejectCount}` : svc.id}
                      className={`pixy-services-tab__row ${svc.isWildcard ? "is-wildcard" : ""} ${
                        isRejectedWildcard ? "is-rejected" : ""
                      } ${isHovered ? "is-hovered" : ""}`}
                    >
                      <button
                        ref={(el) => {
                          itemRefs.current[idx] = el;
                        }}
                        type="button"
                        disabled={disabled}
                        onMouseEnter={() => emitHoverNDC(idx, svc.id)}
                        onMouseLeave={() => onHoverService(null, null)}
                        onFocus={() => emitHoverNDC(idx, svc.id)}
                        onBlur={() => onHoverService(null, null)}
                        onClick={(e) => {
                          e.stopPropagation();
                          onHoverService(null, null);
                          onSelectService(svc.title);
                        }}
                        className="pixy-services-tab__btn"
                      >
                        <span className="pixy-services-tab__icon">{NODE_ICONS[svc.id]}</span>
                        <span className="pixy-services-tab__text">
                          <span className="pixy-services-tab__title">{svc.shortTitle}</span>
                          <span className="pixy-services-tab__tag">
                            {isRejectedWildcard ? "NOT OUR VIBE" : svc.tag}
                          </span>
                        </span>
                      </button>

                      {svc.href && (
                        <a
                          href={svc.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Explore ${svc.shortTitle} page`}
                          aria-label={`Open ${svc.title} details in new tab`}
                          onClick={(e) => e.stopPropagation()}
                          className="pixy-services-tab__ext"
                        >
                          <ArrowUpRight size={11} strokeWidth={2.2} />
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}
