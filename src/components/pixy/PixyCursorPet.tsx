"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Lightweight Global Pixy AI Bot Companion Launcher.
 * Sleeps at 0% CPU when pointer stops moving and uses GPU-composited transforms
 * instead of continuous multi-layer CSS drop-shadow filter repaints.
 */
export function PixyCursorPet() {
  const pathname = usePathname();
  const [isHovered, setIsHovered] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const rafId = useRef<number>(0);

  const targetRotateX = useRef(0);
  const targetRotateY = useRef(0);
  const currentRotateX = useRef(0);
  const currentRotateY = useRef(0);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const stepTilt = useCallback(function tick() {
    const dx = targetRotateX.current - currentRotateX.current;
    const dy = targetRotateY.current - currentRotateY.current;

    currentRotateX.current += dx * 0.12;
    currentRotateY.current += dy * 0.12;

    if (cardRef.current) {
      cardRef.current.style.transform = `perspective(600px) rotateX(${currentRotateX.current.toFixed(
        2
      )}deg) rotateY(${currentRotateY.current.toFixed(2)}deg)`;
    }

    if (Math.abs(dx) > 0.04 || Math.abs(dy) > 0.04) {
      rafId.current = requestAnimationFrame(tick);
    } else {
      // Settle cleanly & pause RAF loop at 0% idle CPU
      rafId.current = 0;
    }
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      const deltaX = (e.clientX - centerX) / (window.innerWidth || 1);
      const deltaY = (e.clientY - centerY) / (window.innerHeight || 1);

      targetRotateY.current = Math.max(-15, Math.min(15, deltaX * 34));
      targetRotateX.current = Math.max(-12, Math.min(12, -deltaY * 26));

      if (rafId.current === 0) {
        rafId.current = requestAnimationFrame(stepTilt);
      }
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      if (rafId.current !== 0) {
        cancelAnimationFrame(rafId.current);
        rafId.current = 0;
      }
    };
  }, [stepTilt]);

  if (!isMounted) return null;
  if (pathname === "/contact/pixy") return null;

  return (
    <aside
      ref={containerRef}
      aria-label="Pixy AI Studio Bot"
      className="fixed bottom-6 right-6 sm:bottom-8 sm:right-8 z-50 pointer-events-auto select-none"
      style={{
        position: "fixed",
        bottom: "24px",
        right: "24px",
        zIndex: 9999,
      }}
    >
      <Link
        href="/contact/pixy"
        className="group relative block focus:outline-none"
        aria-label="Launch Pixy AI Studio"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Telemetry Tooltip on Hover */}
        <AnimatePresence>
          {isHovered && (
            <motion.div
              initial={{ opacity: 0, x: 8, scale: 0.94 }}
              animate={{ opacity: 1, x: -12, scale: 1 }}
              exit={{ opacity: 0, x: 8, scale: 0.94 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              style={{
                position: "absolute",
                right: "100%",
                top: "50%",
                transform: "translateY(-50%)",
                whiteSpace: "nowrap",
                borderRadius: "9999px",
                border: "1px solid rgba(168, 85, 247, 0.45)",
                background: "rgba(12, 9, 22, 0.94)",
                padding: "7px 14px",
                fontSize: "11px",
                fontFamily: "monospace",
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                fontWeight: 600,
                color: "#f3e8ff",
                boxShadow: "0 8px 24px rgba(126, 34, 206, 0.32)",
                backdropFilter: "blur(10px)",
                pointerEvents: "none",
              }}
            >
              Pixy // System Online
            </motion.div>
          )}
        </AnimatePresence>

        {/* GPU-Composited Radial Telemetry Aura (static blur, opacity-only transition) */}
        <div
          style={{
            position: "absolute",
            inset: "-24px",
            borderRadius: "50%",
            background:
              "radial-gradient(circle at 50% 45%, rgba(168, 85, 247, 0.50) 0%, rgba(126, 34, 206, 0.28) 45%, transparent 74%)",
            filter: "blur(16px)",
            opacity: isHovered ? 1 : 0.72,
            transition: "opacity 0.25s ease",
            pointerEvents: "none",
          }}
        />

        {/* Stabilized Magnetic Hover Bot Icon (transform-only animation, zero per-frame filter repaint) */}
        <motion.div
          ref={cardRef}
          animate={{
            y: [0, -6, 0],
            scale: isHovered ? 1.06 : 1,
          }}
          transition={{
            y: { duration: 3.6, repeat: Infinity, ease: "easeInOut" },
            scale: { duration: 0.18, ease: "easeOut" },
          }}
          style={{
            position: "relative",
            width: "58px",
            cursor: "pointer",
            transformOrigin: "center center",
            willChange: "transform",
            filter: "drop-shadow(0 6px 14px rgba(139, 92, 246, 0.45))",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/pixy.png"
            alt="Pixy AI Studio Bot"
            style={{
              width: "100%",
              height: "auto",
              display: "block",
              userSelect: "none",
              pointerEvents: "none",
            }}
            draggable={false}
          />
        </motion.div>
      </Link>
    </aside>
  );
}
