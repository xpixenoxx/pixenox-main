"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { ArrowRight } from "lucide-react";
import * as THREE from "three";
import { clamp, createSpring1D, stepSpring1D } from "./springMath";

export type DualTabletValidationResult =
  | string
  | { message: string; field?: "first" | "second" }
  | null;

interface PixyDualFieldTabletProps {
  visible: boolean;
  interactive: boolean;
  torsoYawRef: React.MutableRefObject<number>;
  isMobile: boolean;
  badge: string;
  firstId: string;
  secondId: string;
  firstLabel: string;
  secondLabel: string;
  firstPlaceholder: string;
  secondPlaceholder: string;
  firstType?: "text" | "email";
  secondType?: "text" | "tel";
  firstAutoComplete?: string;
  secondAutoComplete?: string;
  submitLabel?: string;
  initialFirst?: string;
  initialSecond?: string;
  errorMessage?: string | null;
  validate: (first: string, second: string) => DualTabletValidationResult;
  onFocusChange?: (focused: boolean, ndc: { x: number; y: number } | null) => void;
  onTypingPulse?: () => void;
  onValidationError?: (msg: string) => void;
  onClearError?: () => void;
  onHoverSfx?: () => void;
  onSubmit: (first: string, second: string) => void;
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

export function PixyDualFieldTablet({
  visible,
  interactive,
  torsoYawRef,
  isMobile,
  badge,
  firstId,
  secondId,
  firstLabel,
  secondLabel,
  firstPlaceholder,
  secondPlaceholder,
  firstType = "text",
  secondType = "text",
  firstAutoComplete,
  secondAutoComplete,
  submitLabel = "Continue",
  initialFirst = "",
  initialSecond = "",
  errorMessage,
  validate,
  onFocusChange,
  onTypingPulse,
  onValidationError,
  onClearError,
  onHoverSfx,
  onSubmit,
}: PixyDualFieldTabletProps) {
  const anchorRef = useRef<THREE.Group>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);
  const secondInputRef = useRef<HTMLInputElement>(null);

  const [firstValue, setFirstValue] = useState(initialFirst);
  const [secondValue, setSecondValue] = useState(initialSecond);
  const [errorField, setErrorField] = useState<"first" | "second" | null>(null);
  const [screenMounted, setScreenMounted] = useState(false);

  const scaleSpring = useRef(createSpring1D(0));

  useEffect(() => {
    setFirstValue(initialFirst);
  }, [initialFirst]);

  useEffect(() => {
    setSecondValue(initialSecond);
  }, [initialSecond]);

  useEffect(() => {
    if (!errorMessage) {
      setErrorField(null);
    }
  }, [errorMessage]);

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

  useEffect(() => {
    if (screenMounted) {
      const focusTimer = setTimeout(() => {
        firstInputRef.current?.focus();
      }, 180);
      return () => clearTimeout(focusTimer);
    }
  }, [screenMounted]);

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

    rimMat.opacity = clamp(0.56 + Math.sin(t * 3.0) * 0.15 + (errorMessage ? 0.25 : 0), 0, 1);
    rimMat.color.set(errorMessage ? "#ef4444" : screenMounted ? "#67e8f9" : "#a855f7");
  });

  const emitFocusNDC = (focused: boolean) => {
    if (!onFocusChange) return;
    if (!focused || !screenRef.current || typeof window === "undefined") {
      onFocusChange(false, null);
      return;
    }
    const r = screenRef.current.getBoundingClientRect();
    onFocusChange(true, {
      x: ((r.left + r.width * 0.5) / (window.innerWidth || 1)) * 2 - 1,
      y: -(((r.top + r.height * 0.5) / (window.innerHeight || 1)) * 2 - 1),
    });
  };

  const handleFieldBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const nextTarget = e.relatedTarget as Node | null;
    if (nextTarget && screenRef.current?.contains(nextTarget)) {
      return;
    }
    emitFocusNDC(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedFirst = firstValue.trim();
    const trimmedSecond = secondValue.trim();
    const res = validate(trimmedFirst, trimmedSecond);
    if (res) {
      const msg = typeof res === "string" ? res : res.message;
      const targetField = typeof res === "string" ? "first" : (res.field ?? "first");
      setErrorField(targetField);
      onValidationError?.(msg);
      if (targetField === "second") {
        secondInputRef.current?.focus();
      } else {
        firstInputRef.current?.focus();
      }
      return;
    }
    setErrorField(null);
    onClearError?.();
    onFocusChange?.(false, null);
    onSubmit(trimmedFirst, trimmedSecond);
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
        <meshBasicMaterial color={errorMessage ? "#ef4444" : "#67e8f9"} />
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
            ref={screenRef}
            className={`pixy-tablet-screen pixy-dual-tablet-screen ${errorMessage ? "has-error" : ""} ${isMobile ? "is-mobile" : ""}`}
            onClick={(e) => {
              e.stopPropagation();
              const targetTag = (e.target as HTMLElement)?.tagName;
              if (targetTag !== "INPUT" && targetTag !== "BUTTON" && targetTag !== "LABEL") {
                firstInputRef.current?.focus();
              }
            }}
          >
            <div className="pixy-tablet-screen__header">
              <span className="pixy-tablet-screen__dot" />
              <span className="pixy-tablet-screen__badge">{badge}</span>
            </div>

            <form noValidate onSubmit={handleSubmit} className="pixy-tablet-screen__form pixy-dual-tablet-screen__form">
              <div className="pixy-dual-tablet-screen__field">
                <label htmlFor={firstId} className="pixy-tablet-screen__label">
                  {firstLabel}
                </label>
                <input
                  ref={firstInputRef}
                  id={firstId}
                  type={firstType}
                  value={firstValue}
                  onChange={(e) => {
                    setFirstValue(e.target.value);
                    if (errorMessage) onClearError?.();
                    if (errorField) setErrorField(null);
                    onTypingPulse?.();
                  }}
                  onFocus={() => emitFocusNDC(true)}
                  onBlur={handleFieldBlur}
                  onClick={(e) => e.stopPropagation()}
                  placeholder={firstPlaceholder}
                  autoComplete={firstAutoComplete}
                  maxLength={120}
                  aria-invalid={Boolean(errorMessage && errorField === "first")}
                  className={`pixy-tablet-screen__input ${errorMessage && errorField === "first" ? "has-field-error" : ""}`}
                />
              </div>

              <div className="pixy-dual-tablet-screen__field">
                <label htmlFor={secondId} className="pixy-tablet-screen__label">
                  {secondLabel}
                </label>
                <input
                  ref={secondInputRef}
                  id={secondId}
                  type={secondType}
                  value={secondValue}
                  onChange={(e) => {
                    setSecondValue(e.target.value);
                    if (errorMessage) onClearError?.();
                    if (errorField) setErrorField(null);
                    onTypingPulse?.();
                  }}
                  onFocus={() => emitFocusNDC(true)}
                  onBlur={handleFieldBlur}
                  onClick={(e) => e.stopPropagation()}
                  placeholder={secondPlaceholder}
                  autoComplete={secondAutoComplete}
                  maxLength={120}
                  aria-invalid={Boolean(errorMessage && errorField === "second")}
                  className={`pixy-tablet-screen__input ${errorMessage && errorField === "second" ? "has-field-error" : ""}`}
                />
              </div>

              {errorMessage && (
                <p className="pixy-tablet-screen__error" role="alert">
                  {errorMessage}
                </p>
              )}

              <button
                type="submit"
                onMouseEnter={() => onHoverSfx?.()}
                className="pixy-tablet-screen__submit"
              >
                <span>{submitLabel}</span>
                <ArrowRight size={13} strokeWidth={2.3} />
              </button>
            </form>
          </div>
        </Html>
      )}
    </group>
  );
}
