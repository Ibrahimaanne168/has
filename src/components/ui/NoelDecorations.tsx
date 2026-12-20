"use client";

import React, { useEffect, useRef, useState } from "react";
import "@/styles/noel.css";

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  alpha: number;
}

interface BulbSpec {
  cx: number;
  cy: number;
  colorClass: string;
  delayClass: string;
  desktopOnly?: boolean;
}

const GARLAND_BULBS: BulbSpec[] = [
  { cx: 50, cy: 10, colorClass: "noel-bulb-orange", delayClass: "" },
  { cx: 110, cy: 12, colorClass: "noel-bulb-ice", delayClass: "noel-bulb-delay-1", desktopOnly: true },
  { cx: 170, cy: 10, colorClass: "noel-bulb-white", delayClass: "noel-bulb-delay-2" },
  { cx: 230, cy: 12, colorClass: "noel-bulb-red", delayClass: "noel-bulb-delay-3", desktopOnly: true },
  { cx: 290, cy: 10, colorClass: "noel-bulb-gold", delayClass: "noel-bulb-delay-4" },
  { cx: 350, cy: 12, colorClass: "noel-bulb-ice", delayClass: "noel-bulb-delay-1", desktopOnly: true },
  { cx: 410, cy: 10, colorClass: "noel-bulb-orange", delayClass: "noel-bulb-delay-2" },
  { cx: 470, cy: 12, colorClass: "noel-bulb-white", delayClass: "noel-bulb-delay-3", desktopOnly: true },
  { cx: 530, cy: 10, colorClass: "noel-bulb-red", delayClass: "noel-bulb-delay-4" },
  { cx: 590, cy: 12, colorClass: "noel-bulb-ice", delayClass: "noel-bulb-delay-1", desktopOnly: true },
  { cx: 650, cy: 10, colorClass: "noel-bulb-orange", delayClass: "noel-bulb-delay-2" },
  { cx: 710, cy: 12, colorClass: "noel-bulb-gold", delayClass: "noel-bulb-delay-3", desktopOnly: true },
  { cx: 770, cy: 10, colorClass: "noel-bulb-white", delayClass: "noel-bulb-delay-4" },
  { cx: 830, cy: 12, colorClass: "noel-bulb-red", delayClass: "noel-bulb-delay-1", desktopOnly: true },
  { cx: 890, cy: 10, colorClass: "noel-bulb-ice", delayClass: "noel-bulb-delay-2" },
  { cx: 950, cy: 12, colorClass: "noel-bulb-orange", delayClass: "noel-bulb-delay-3", desktopOnly: true },
  { cx: 1010, cy: 10, colorClass: "noel-bulb-white", delayClass: "noel-bulb-delay-4" },
  { cx: 1070, cy: 12, colorClass: "noel-bulb-gold", delayClass: "noel-bulb-delay-1", desktopOnly: true },
  { cx: 1130, cy: 10, colorClass: "noel-bulb-ice", delayClass: "noel-bulb-delay-2" },
];

/**
 * Active automatiquement les décorations du 1er décembre au 5 janvier.
 */
export function isNoelSeason(date: Date = new Date()): boolean {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  return month === 12 || (month === 1 && day <= 5);
}

/**
 * Hook client sans écart d'hydratation SSR pour la période 1er déc. – 5 janv.
 */
export function useNoelSeason(): boolean {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const val = isNoelSeason();
    if (!val) return;
    queueMicrotask(() => setActive(true));
  }, []);

  return active;
}

/**
 * Petit bonnet de Noël SVG avec contour gris clair pour rester lisible sur fond blanc.
 */
export function NoelLogoHat() {
  const active = useNoelSeason();
  if (!active) return null;

  return (
    <svg
      className="noel-logo-hat"
      viewBox="0 0 64 54"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M10 40 C13 18 31 7 49 14 C54 17 57 22 57 29 C58 34 57 38 54 41 Z"
        fill="#d7263d"
        stroke="#cbd5e1"
        strokeWidth="2"
      />
      <rect
        x="5"
        y="37"
        width="50"
        height="11"
        rx="5.5"
        fill="#ffffff"
        stroke="#cbd5e1"
        strokeWidth="2"
      />
      <circle
        cx="56"
        cy="26"
        r="6"
        fill="#ffffff"
        stroke="#cbd5e1"
        strokeWidth="2"
      />
    </svg>
  );
}

/**
 * Couche décorative de Noël : guirlande en haut, neige légère sur canvas et étoiles discrètes.
 */
export function NoelDecorations() {
  const active = useNoelSeason();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!active || typeof window === "undefined") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    let rafId: number | null = null;
    let running = true;

    const initFlakes = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = width >= 768 ? 25 : 11;
      flakes = Array.from({ length: count }, (_, i) => {
        const seed = Math.sin((i + 1) * 97.13) * 43758.5453;
        const frac = seed - Math.floor(seed);
        return {
          x: ((i + 0.5) / count) * width + (frac - 0.5) * 40,
          y: frac * height,
          r: 1.4 + (i % 4) * 0.55,
          vy: 0.28 + frac * 0.35,
          vx: (frac - 0.5) * 0.25,
          alpha: 0.35 + (i % 3) * 0.12,
        };
      });
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);
      const isDark = document.documentElement.classList.contains("dark");
      const rgb = isDark ? "226, 241, 255" : "148, 163, 184";

      for (const f of flakes) {
        if (!reduceMotion) {
          f.y += f.vy;
          f.x += f.vx;
          if (f.y > height + 6) {
            f.y = -6;
            f.x = ((f.x % width) + width) % width;
          }
          if (f.x < -6) f.x = width + 4;
          if (f.x > width + 6) f.x = -4;
        }
        ctx.fillStyle = `rgba(${rgb}, ${f.alpha})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = () => {
      if (!running || document.hidden) return;
      drawFrame();
      if (!reduceMotion) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const handleVisibility = () => {
      const hidden = document.hidden;
      setPaused(hidden);
      if (hidden) {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else if (!reduceMotion && running && rafId === null) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const handleResize = () => {
      initFlakes();
      if (reduceMotion) drawFrame();
    };

    initFlakes();
    drawFrame();
    if (!reduceMotion && !document.hidden) {
      rafId = window.requestAnimationFrame(loop);
    }

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("resize", handleResize);

    return () => {
      running = false;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("resize", handleResize);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div className={paused ? "noel-paused" : undefined} aria-hidden="true">
      {/* 1. Guirlande lumineuse fine en haut */}
      <div className="noel-garland">
        <svg
          className="noel-garland-svg"
          viewBox="0 0 1200 20"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <path
            className="noel-garland-wire"
            d="M0 3 Q150 14 300 3 T600 3 T900 3 T1200 3"
          />
          {GARLAND_BULBS.map((b) => (
            <circle
              key={b.cx}
              cx={b.cx}
              cy={b.cy}
              r="3.2"
              className={`noel-bulb ${b.colorClass} ${b.delayClass} ${
                b.desktopOnly ? "noel-bulb-desktop" : ""
              }`}
            />
          ))}
        </svg>
      </div>

      {/* 2. Neige légère en arrière-plan */}
      <div className="noel-stage">
        <canvas ref={canvasRef} className="noel-snow-canvas" />
      </div>

      {/* 3. Petites étoiles dorées dans les coins vides */}
      {[
        "noel-star noel-star-tr",
        "noel-star noel-star-br",
        "noel-star noel-star-bl",
      ].map((cls) => (
        <svg
          key={cls}
          className={cls}
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          <path
            fill="currentColor"
            d="M12 2 L14.4 9.6 L22 12 L14.4 14.4 L12 22 L9.6 14.4 L2 12 L9.6 9.6 Z"
          />
        </svg>
      ))}
    </div>
  );
}
