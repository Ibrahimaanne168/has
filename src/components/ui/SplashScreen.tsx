"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

const SPLASH_SEEN_KEY = "has_splash_seen";
const DUR = 6;

declare global {
  interface Window {
    __hasSplashActive?: boolean;
  }
}
const TAU = Math.PI * 2;
const BIN = "01001000 01000001 01010011"; // H A S en ASCII

// Palette harmonisée avec HAS (#0e2643, #16355c, #e0511b)
const ORANGE_RGB = "224,81,27";
const MARINE_BLUE_RGB = "43,92,165";
const ICE_RGB = "143,194,255";

interface FormulaItem {
  text: string;
  xRatio: number;
  yRatio: number;
  speed: number;
  phase: number;
}

const FORMULAS: FormulaItem[] = [
  { text: "E = mc²", xRatio: 0.1, yRatio: 0.12, speed: 0.022, phase: 0 },
  { text: "∇·E = ρ/ε₀", xRatio: 0.9, yRatio: 0.3, speed: 0.018, phase: 1.2 },
  { text: "a² + b² = c²", xRatio: 0.08, yRatio: 0.48, speed: 0.025, phase: 2.1 },
  { text: "e^(iπ) + 1 = 0", xRatio: 0.92, yRatio: 0.62, speed: 0.02, phase: 3.3 },
  { text: "F = m·a", xRatio: 0.1, yRatio: 0.78, speed: 0.028, phase: 4.0 },
  { text: "Σ 1/n² = π²/6", xRatio: 0.9, yRatio: 0.9, speed: 0.02, phase: 5.2 },
  { text: "sin²θ + cos²θ = 1", xRatio: 0.06, yRatio: 0.96, speed: 0.022, phase: 0.7 },
  { text: "v = λ·f", xRatio: 0.94, yRatio: 0.08, speed: 0.026, phase: 1.9 },
  { text: "U = R·I", xRatio: 0.1, yRatio: 0.62, speed: 0.02, phase: 2.8 },
  { text: "lim sin x / x = 1", xRatio: 0.92, yRatio: 0.46, speed: 0.024, phase: 3.9 },
  { text: "ΔxΔp ≥ ħ/2", xRatio: 0.08, yRatio: 0.26, speed: 0.02, phase: 4.6 },
  { text: "∫ e^(−x²) dx = √π/2", xRatio: 0.94, yRatio: 0.78, speed: 0.022, phase: 5.8 },
];

interface RainCol {
  x: number;
  sp: number;
  off: number;
  len: number;
  hot: boolean;
}

interface SnowFlake {
  x: number;
  y0: number;
  r: number;
  sp: number;
  sw: number;
  ph: number;
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sm = (a: number, b: number, t: number) => clamp((t - a) / (b - a));
const eo = (u: number) => 1 - Math.pow(1 - u, 3);
const eio = (u: number) =>
  u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
const eob = (u: number) => {
  const c1 = 1.4;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
};

export function SplashScreen() {
  const [phase, setPhase] = useState<"pending" | "active" | "fading" | "hidden">("pending");
  const [pctText, setPctText] = useState("Chargement… 0 %");
  const [fillPct, setFillPct] = useState(0);
  const [typedCount, setTypedCount] = useState(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const logoWrapRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);

  const rafRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const t0Ref = useRef<number>(0);
  const doneRef = useRef<boolean>(false);
  const lastPctRef = useRef<number>(-1);
  const lastTypedRef = useRef<number>(-1);
  const reduceMotionRef = useRef<boolean>(false);
  const debugTRef = useRef<number>(NaN);

  const clearSplashRootClass = useCallback(() => {
    if (typeof document !== "undefined") {
      document.documentElement.classList.remove("has-splash-pending");
    }
  }, []);

  const beginFadeOut = useCallback(() => {
    if (fadeTimerRef.current) {
      window.clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    if (typeof window !== "undefined") {
      window.__hasSplashActive = false;
    }
    setPhase("fading");
    fadeTimerRef.current = window.setTimeout(() => {
      clearSplashRootClass();
      setPhase("hidden");
    }, 420);
  }, [clearSplashRootClass]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const forceSplash = params.get("splash") === "1";
    const tParam = parseFloat(params.get("t") || "");
    debugTRef.current = tParam;

    let alreadySeen = false;
    try {
      alreadySeen = sessionStorage.getItem(SPLASH_SEEN_KEY) === "1";
    } catch {
      alreadySeen = false;
    }

    if (!forceSplash && Number.isNaN(tParam) && alreadySeen && !window.__hasSplashActive) {
      clearSplashRootClass();
      queueMicrotask(() => setPhase("hidden"));
      return;
    }

    window.__hasSplashActive = true;
    try {
      sessionStorage.setItem(SPLASH_SEEN_KEY, "1");
    } catch {
      // Stockage de session indisponible (navigation privée stricte)
    }

    reduceMotionRef.current =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    document.documentElement.classList.add("has-splash-pending");
    t0Ref.current = performance.now();
    queueMicrotask(() => setPhase("active"));
  }, [clearSplashRootClass]);

  // Boucle d'animation canvas + synchronisation DOM
  useEffect(() => {
    if (phase !== "active") return;

    const stage = stageRef.current;
    const cvs = canvasRef.current;
    const fxc = fxCanvasRef.current;
    const wrap = logoWrapRef.current;
    const glow = glowRef.current;
    if (!stage || !cvs || !fxc || !wrap || !glow) return;

    const ctx = cvs.getContext("2d");
    const fx = fxc.getContext("2d");
    if (!ctx || !fx) return;

    let W = 0;
    let H = 0;
    let cx = 0;
    let cy = 0;
    let R = 0;
    let isLandscape = false;
    let isDesktop = false;
    let cols: RainCol[] = [];
    let flakes: SnowFlake[] = [];
    let cancelled = false;

    const computedStyle = getComputedStyle(document.documentElement);
    const serifFont =
      computedStyle.getPropertyValue("--font-fraunces").trim() ||
      'Fraunces, Georgia, "Times New Roman", serif';
    const monoFont =
      'ui-monospace, "SF Mono", Menlo, Consolas, "Courier New", monospace';

    const resize = () => {
      const r = stage.getBoundingClientRect();
      if (r.width === W && r.height === H && cvs.width > 0) return;
      W = r.width;
      H = r.height;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cvs.width = Math.round(W * dpr);
      cvs.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fxc.width = cvs.width;
      fxc.height = cvs.height;
      fx.setTransform(dpr, 0, 0, dpr, 0, 0);

      isLandscape = W >= 768 && W > H;
      isDesktop = W >= 1024 && W > H;
      cx = W / 2;
      cy = isDesktop ? H * 0.445 : isLandscape ? H * 0.45 : H * 0.425;
      R = isDesktop
        ? clamp(Math.min(W * 0.108, H * 0.162), 94, 144)
        : isLandscape
          ? clamp(Math.min(W * 0.135, H * 0.195), 68, 130)
          : clamp(Math.min(0.72 * W, 0.34 * H) / 2, 62, 128);

      wrap.style.width = `${2 * R}px`;
      wrap.style.height = `${2 * R}px`;
      wrap.style.left = `${cx}px`;
      wrap.style.top = `${cy}px`;

      const flakeCount = Math.min(180, Math.max(40, Math.round(W / 6)));
      flakes = [];
      for (let q = 0; q < flakeCount; q++) {
        let h1 = Math.sin(q * 91.7) * 43758.5453;
        h1 -= Math.floor(h1);
        let h2 = Math.sin(q * 37.3 + 5) * 12345.6789;
        h2 -= Math.floor(h2);
        let h3 = Math.sin(q * 53.1 + 9) * 9876.5432;
        h3 -= Math.floor(h3);
        flakes.push({
          x: h1 * W,
          y0: h2 * H,
          r: 0.8 + h3 * 2.2,
          sp: 22 + h3 * 45,
          sw: 6 + h2 * 14,
          ph: h1 * TAU,
        });
      }

      const colStep = isLandscape ? 28 : 22;
      const n = Math.max(8, Math.floor(W / colStep));
      cols = [];
      for (let i = 0; i < n; i++) {
        let s = Math.sin(i * 12.9898) * 43758.5453;
        s = s - Math.floor(s);
        let s2 = Math.sin(i * 78.233) * 12345.6789;
        s2 = s2 - Math.floor(s2);
        cols.push({
          x: (i + 0.5) * (W / n),
          sp: 40 + s * 90,
          off: s2 * H * 2,
          len: 6 + Math.floor(s * 6),
          hot: i % 5 === 0,
        });
      }
    };

    const drawBg = () => {
      const g = ctx.createRadialGradient(cx, cy, R * 0.25, cx, cy, Math.max(W, H) * 0.85);
      if (isDesktop) {
        g.addColorStop(0, "#153b76");
        g.addColorStop(0.45, "#0e2643");
        g.addColorStop(1, "#050d1f");
      } else {
        g.addColorStop(0, "#16355c");
        g.addColorStop(0.42, "#0e2643");
        g.addColorStop(1, "#07162a");
      }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    };

    const drawRain = (t: number, a: number) => {
      if (a <= 0 || reduceMotionRef.current) return;
      ctx.font = `13px ${monoFont}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i];
        const span = H + c.len * 18;
        const head = (c.off + t * c.sp) % span;
        for (let k = 0; k < c.len; k++) {
          const y = head - k * 18;
          if (y < -10 || y > H + 10) continue;
          const row = Math.floor(y / 18);
          const bit = ((i * 73856093) ^ (row * 19349663) ^ Math.floor(t * 2.5 + i)) & 1;
          const al = (1 - k / c.len) * (k === 0 ? 0.5 : 0.26) * a;
          ctx.fillStyle = `rgba(${k === 0 ? "245,247,250" : c.hot ? ORANGE_RGB : ICE_RGB},${al})`;
          ctx.fillText(bit ? "1" : "0", c.x, y);
        }
      }
    };

    const drawFormulas = (t: number, a: number) => {
      if (a <= 0) return;
      ctx.textBaseline = "middle";
      const fSize = isLandscape
        ? Math.round(clamp(W * 0.015, 14, 20))
        : Math.round(clamp(W * 0.036, 13, 18));
      for (let i = 0; i < FORMULAS.length; i++) {
        const f = FORMULAS[i];
        const yRaw = reduceMotionRef.current
          ? f.yRatio
          : (((f.yRatio - f.speed * t) % 1.08) + 1.08) % 1.08 - 0.04;
        const edge = clamp(Math.min(yRaw, 1 - yRaw) / 0.08);
        const pulse = reduceMotionRef.current ? 0.65 : 0.5 + 0.5 * Math.sin(t * 0.9 + f.phase);
        const al = (0.1 + 0.12 * pulse) * edge * a;
        ctx.font = `italic ${fSize}px ${serifFont}`;
        const isLeft = f.xRatio < 0.5;
        ctx.textAlign = isLeft ? "left" : "right";
        const xPos = isLandscape
          ? isLeft
            ? Math.max(isDesktop ? 48 : 24, W * 0.034)
            : Math.min(W - (isDesktop ? 48 : 24), W * 0.966)
          : (isLeft ? 0.04 : 0.96) * W;
        const yPos = isDesktop && !isLeft ? Math.max(yRaw * H, 92) : yRaw * H;
        ctx.fillStyle = `rgba(${i % 3 === 0 ? ORANGE_RGB : ICE_RGB},${al})`;
        ctx.fillText(f.text, xPos, yPos);
      }
    };

    const drawRays = (t: number) => {
      const base = sm(0.5, 1.1, t) * (0.16 + 0.84 * Math.exp(-Math.pow((t - 1.2) / 0.55, 2)));
      if (base <= 0) return;
      const N = 28;
      const hw = (TAU / N) * 0.26;
      for (let pass = 0; pass < 2; pass++) {
        const col = pass ? MARINE_BLUE_RGB : ORANGE_RGB;
        const g = ctx.createRadialGradient(cx, cy, R * 0.8, cx, cy, R * 3.4);
        g.addColorStop(0, `rgba(${col},${0.38 * base})`);
        g.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = g;
        ctx.globalCompositeOperation = "lighter";
        ctx.beginPath();
        for (let i = pass; i < N; i += 2) {
          const ang = (i / N) * TAU + t * 0.12;
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(ang - hw) * R * 3.6, cy + Math.sin(ang - hw) * R * 3.6);
          ctx.lineTo(cx + Math.cos(ang + hw) * R * 3.6, cy + Math.sin(ang + hw) * R * 3.6);
          ctx.closePath();
        }
        ctx.fill();
        ctx.globalCompositeOperation = "source-over";
      }
    };

    const drawHalo = (t: number) => {
      const a = sm(0.4, 1.2, t);
      const g = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.75);
      g.addColorStop(0, `rgba(${MARINE_BLUE_RGB},${0.42 * a})`);
      g.addColorStop(1, `rgba(${MARINE_BLUE_RGB},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      if (!reduceMotionRef.current) {
        const fl = Math.exp(-Math.pow((t - 1.1) / 0.35, 2));
        if (fl > 0.01) {
          const g2 = ctx.createRadialGradient(cx, cy, R * 0.4, cx, cy, R * 2.4);
          g2.addColorStop(0, `rgba(255,255,255,${0.48 * fl})`);
          g2.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = g2;
          ctx.fillRect(0, 0, W, H);
        }
      }
    };

    const drawRings = (t: number) => {
      const reveal = sm(0.35, 1.2, t);
      if (reveal > 0) {
        // Cercles concentriques signature HAS autour du logo (blanc 8-10% + orange 38-40%)
        const staticRings: Array<{ mult: number; stroke: string; width: number }> = isDesktop
          ? [
              { mult: 1.26, stroke: `rgba(255,255,255,${0.12 * reveal})`, width: 1.25 },
              { mult: 1.7, stroke: `rgba(255,255,255,${0.1 * reveal})`, width: 1.25 },
              { mult: 2.28, stroke: `rgba(${ORANGE_RGB},${0.38 * reveal})`, width: 1.5 },
              { mult: 2.92, stroke: `rgba(255,255,255,${0.085 * reveal})`, width: 1.1 },
              { mult: 3.62, stroke: `rgba(255,255,255,${0.065 * reveal})`, width: 1 },
            ]
          : [
              { mult: 1.28, stroke: `rgba(255,255,255,${0.1 * reveal})`, width: 1.25 },
              { mult: 1.62, stroke: `rgba(${ORANGE_RGB},${0.4 * reveal})`, width: 1.5 },
              { mult: 1.98, stroke: `rgba(255,255,255,${0.1 * reveal})`, width: 1.25 },
              ...(isLandscape
                ? [{ mult: 2.38, stroke: `rgba(255,255,255,${0.08 * reveal})`, width: 1 }]
                : []),
            ];
        for (const ring of staticRings) {
          ctx.strokeStyle = ring.stroke;
          ctx.lineWidth = ring.width;
          ctx.beginPath();
          ctx.arc(cx, cy, R * ring.mult, 0, TAU);
          ctx.stroke();
        }
      }

      if (reduceMotionRef.current) return;

      for (let k = 0; k < 5; k++) {
        const s = t - 1.0 - k * 0.55;
        if (s < 0) continue;
        const u = (s % 2.75) / 2.75;
        const r = R * (1.02 + u * 1.25);
        ctx.strokeStyle = `rgba(${ICE_RGB},${(1 - u) * 0.42})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, TAU);
        ctx.stroke();
      }
    };

    const drawIntegral = (t: number, a: number) => {
      if (a <= 0) return;

      const bx = isLandscape
        ? clamp(W * 0.055, isDesktop ? 48 : 28, 84)
        : cx - clamp(0.72 * W, 240, 440) / 2;
      const bw = isLandscape
        ? clamp(W * (isDesktop ? 0.21 : 0.24), 210, 310)
        : clamp(0.72 * W, 240, 440);
      const by = isLandscape ? H * 0.175 : H * 0.12;
      const bh = isLandscape ? clamp(H * 0.21, 105, 165) : H * 0.12;

      const f = (x: number) => x * x;
      const X = (x: number) => bx + x * bw;
      const Y = (v: number) => by + bh - v * bh;

      ctx.save();
      ctx.globalAlpha = a;
      const ti0 = 0.8;
      const dt = 0.5;
      const tEnd = ti0 + 5 * dt;
      const areaA = sm(tEnd, tEnd + 0.6, t);
      const s = Math.min(4, Math.floor((t - ti0) / dt));
      const n = 4 << Math.max(s, 0);

      if (t >= ti0 && areaA < 1) {
        const prevn = s > 0 ? n / 2 : 0;
        const u = eo(clamp((t - ti0 - s * dt) / 0.4));
        for (let i = 0; i < n; i++) {
          const x = i / n;
          const fi = f(x);
          const fp = prevn ? f(Math.floor(x * prevn) / prevn) : 0;
          const h = fp + (fi - fp) * u;
          ctx.fillStyle = `rgba(${i % 2 ? MARINE_BLUE_RGB : ORANGE_RGB},${0.65 * (1 - areaA)})`;
          ctx.fillRect(X(x), Y(h), Math.max(1, bw / n - (n <= 16 ? 1.5 : 0.5)), h * bh);
        }
      }

      const p = eo(sm(0.3, 1.1, t));
      if (areaA > 0) {
        const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
        g.addColorStop(0, `rgba(${ORANGE_RGB},${0.58 * areaA})`);
        g.addColorStop(1, `rgba(${MARINE_BLUE_RGB},${0.78 * areaA})`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(X(0), Y(0));
        for (let j = 0; j <= 60; j++) {
          ctx.lineTo(X(j / 60), Y(f(j / 60)));
        }
        ctx.lineTo(X(1), Y(0));
        ctx.closePath();
        ctx.fill();
      }

      ctx.strokeStyle = `rgba(${ICE_RGB},0.55)`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(bx, by - 6);
      ctx.lineTo(bx, by + bh);
      ctx.lineTo(bx + bw + 6, by + bh);
      ctx.stroke();

      ctx.strokeStyle = "#f5f7fa";
      ctx.lineWidth = 2;
      ctx.shadowColor = `rgba(${ICE_RGB},0.85)`;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      for (let m = 0; m <= 60 * p; m++) {
        const xx = m / 60;
        if (m === 0) ctx.moveTo(X(xx), Y(f(xx)));
        else ctx.lineTo(X(xx), Y(f(xx)));
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.fillStyle = `rgba(${ICE_RGB},0.85)`;
      ctx.font = `11px ${monoFont}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText("0", bx, by + bh + 4);
      ctx.fillText("1", bx + bw, by + bh + 4);

      const fxSize = isLandscape
        ? Math.round(clamp(W * 0.013, 13, 17))
        : Math.round(clamp(W * 0.036, 13, 17));
      ctx.font = `italic ${fxSize}px ${serifFont}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("f(x) = x²", bx + 8, by + 10);

      const eqSize = isLandscape
        ? Math.round(clamp(W * 0.016, 15, 20))
        : Math.round(clamp(W * 0.044, 15, 21));
      ctx.font = `italic ${eqSize}px ${serifFont}`;
      ctx.textAlign = "center";
      const eqCenterX = bx + bw / 2;

      if (t >= ti0 && areaA < 1) {
        ctx.fillStyle = `rgba(245,247,250,${0.95 * (1 - areaA)})`;
        ctx.fillText(`Σ f(xᵢ)·Δx     n = ${n}`, eqCenterX, by - 18);
      }
      if (areaA > 0) {
        ctx.fillStyle = `rgba(245,247,250,${0.98 * areaA})`;
        ctx.fillText("∫₀¹ x² dx = 1/3", eqCenterX, by - 18);
      }
      ctx.restore();
    };

    const drawPhysics = (t: number, a: number) => {
      if (a <= 0) return;

      ctx.save();
      ctx.globalAlpha = a;
      const labelSize = isLandscape
        ? Math.round(clamp(W * 0.013, 13, 17))
        : Math.round(clamp(W * 0.034, 12, 16));
      ctx.font = `italic ${labelSize}px ${serifFont}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      // 1. Pendule simple
      let px: number;
      let py: number;
      let L: number;
      if (isLandscape) {
        const leftMargin = clamp(W * 0.055, isDesktop ? 48 : 28, 84);
        const wingW = clamp(W * (isDesktop ? 0.21 : 0.24), 210, 310);
        px = leftMargin + wingW * 0.5;
        py = H * 0.55;
        L = clamp(H * 0.17, 78, 125);
      } else {
        const spanW = Math.min(W * 0.88, 460);
        px = cx - spanW * 0.24;
        py = H * 0.668;
        L = clamp(0.09 * H, 48, 84);
      }

      const th = reduceMotionRef.current ? 0.38 : 0.62 * Math.cos(2.6 * t);
      const bx = px + Math.sin(th) * L;
      const by = py + Math.cos(th) * L;

      ctx.setLineDash([2, 5]);
      ctx.strokeStyle = `rgba(${ICE_RGB},0.4)`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(px, py, L, Math.PI / 2 - 0.62, Math.PI / 2 + 0.62);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = `rgba(${ICE_RGB},0.9)`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px - 15, py);
      ctx.lineTo(px + 15, py);
      ctx.stroke();

      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(bx, by);
      ctx.stroke();

      ctx.shadowColor = `rgba(${ORANGE_RGB},1)`;
      ctx.shadowBlur = 14;
      ctx.fillStyle = `rgb(${ORANGE_RGB})`;
      ctx.beginPath();
      ctx.arc(bx, by, 7, 0, TAU);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.fillStyle = `rgba(${ICE_RGB},0.82)`;
      ctx.fillText("T = 2π√(L/g)", px, py + L + 24);

      // 2. Trajectoire parabolique
      let ox: number;
      let gy: number;
      let rg: number;
      let ap: number;
      if (isLandscape) {
        const rightMargin = clamp(W * 0.055, isDesktop ? 48 : 28, 84);
        rg = clamp(W * (isDesktop ? 0.21 : 0.24), 210, 310);
        ox = W - rightMargin - rg;
        gy = H * 0.72;
        ap = clamp(H * 0.19, 90, 145);
      } else {
        const spanW = Math.min(W * 0.88, 460);
        rg = spanW * 0.43;
        ox = cx + spanW * 0.02;
        gy = H * 0.79;
        ap = clamp(0.1 * H, 52, 92);
      }

      ctx.strokeStyle = `rgba(${ICE_RGB},0.45)`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(ox - 4, gy);
      ctx.lineTo(ox + rg + 6, gy);
      ctx.stroke();

      ctx.setLineDash([2, 5]);
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const u = i / 40;
        const x = ox + u * rg;
        const y = gy - 4 * ap * u * (1 - u);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      const up = reduceMotionRef.current ? 0.65 : (t * 0.4) % 1;
      for (let k = 7; k >= 0; k--) {
        const uu = up - k * 0.028;
        if (uu < 0) continue;
        const xx = ox + uu * rg;
        const yy = gy - 4 * ap * uu * (1 - uu);
        ctx.fillStyle = `rgba(${ORANGE_RGB},${k === 0 ? 1 : 0.5 * (1 - k / 8)})`;
        if (k === 0) {
          ctx.shadowColor = `rgba(${ORANGE_RGB},1)`;
          ctx.shadowBlur = 12;
        }
        ctx.beginPath();
        ctx.arc(xx, yy, k === 0 ? 6 : 4 * (1 - k / 9), 0, TAU);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      ctx.fillStyle = `rgba(${ICE_RGB},0.82)`;
      ctx.fillText("y = v₀t − ½gt²", ox + rg / 2, gy + 20);
      ctx.restore();
    };

    const drawGarland = (t: number, a: number) => {
      if (a <= 0) return;
      const pal = ["242,106,27", "143,194,255", "255,255,255", "229,56,59"];
      const arches = isDesktop ? 4 : isLandscape ? 3 : 2;
      const k = isLandscape ? clamp(W / 960, 0.85, 1.3) : W / 390;
      const sag = isLandscape ? clamp(H * 0.032, 16, 30) : 0.028 * H;
      const y0 = 4;
      const archW = W / arches;

      for (let s = 0; s < arches; s++) {
        const xa = s * archW;
        fx.strokeStyle = `rgba(31,122,77,${0.8 * a})`;
        fx.lineWidth = 2;
        fx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const u = i / 40;
          const x = xa + u * archW;
          const y = y0 + sag * Math.sin(u * Math.PI);
          if (i === 0) fx.moveTo(x, y);
          else fx.lineTo(x, y);
        }
        fx.stroke();

        const bulbs = isLandscape ? 7 : 6;
        for (let b = 0; b < bulbs; b++) {
          const uu = (b + 1) / (bulbs + 1);
          const bx = xa + uu * archW;
          const by = y0 + sag * Math.sin(uu * Math.PI);
          const col = pal[(b + s * 2) % 4];
          const tw = reduceMotionRef.current
            ? 0.85
            : 0.55 + 0.45 * Math.sin(t * 3 + b * 1.7 + s);
          fx.strokeStyle = `rgba(31,122,77,${0.8 * a})`;
          fx.lineWidth = 1.5;
          fx.beginPath();
          fx.moveTo(bx, by);
          fx.lineTo(bx, by + 6 * k);
          fx.stroke();

          fx.fillStyle = `rgba(${col},${tw * a})`;
          fx.shadowColor = `rgba(${col},1)`;
          fx.shadowBlur = 10 * tw * a;
          fx.beginPath();
          fx.arc(bx, by + 10 * k, 4.5 * k, 0, TAU);
          fx.fill();
          fx.shadowBlur = 0;
        }
      }
    };

    const drawSnow = (t: number, a: number) => {
      if (a <= 0) return;
      const motionT = reduceMotionRef.current ? 1.5 : t;
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        const y = ((f.y0 + motionT * f.sp) % (H + 10)) - 5;
        const x = f.x + Math.sin(motionT * 0.8 + f.ph) * f.sw;
        fx.fillStyle = `rgba(255,255,255,${(0.35 + 0.5 * (f.r / 3)) * a})`;
        fx.beginPath();
        fx.arc(x, y, f.r, 0, TAU);
        fx.fill();
      }
    };

    const drawOrnaments = (t: number, a: number) => {
      if (a <= 0) return;
      const arches = isDesktop ? 4 : isLandscape ? 3 : 2;
      const k = isLandscape ? clamp(W / 960, 0.85, 1.3) : W / 390;
      const sag = isLandscape ? clamp(H * 0.032, 16, 30) : 0.028 * H;
      const y0 = 4;
      const archW = W / arches;
      const items: Array<[number, number, string]> = isDesktop
        ? [
            [0.125, 14, "229,56,59"],
            [0.375, 12, "242,106,27"],
            [0.625, 12, "143,194,255"],
            [0.875, 14, "229,56,59"],
          ]
        : isLandscape
          ? [
              [1 / 6, 14, "229,56,59"],
              [0.5, 12, "242,106,27"],
              [5 / 6, 14, "143,194,255"],
            ]
          : [
              [0.25, 14, "229,56,59"],
              [0.5, 12, "242,106,27"],
              [0.75, 14, "143,194,255"],
            ];

      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const x = it[0] * W;
        const u = (x % archW) / archW;
        const y = y0 + sag * Math.sin(Math.PI * u);
        const r = 7.5 * k;
        const sway = reduceMotionRef.current ? 0 : Math.sin(t * 1.5 + i * 2) * 2 * k;
        const bx = x + sway;
        const by = y + it[1] * k + r;
        fx.save();
        fx.globalAlpha = a;
        fx.strokeStyle = "rgba(255,230,170,0.8)";
        fx.lineWidth = 1;
        fx.beginPath();
        fx.moveTo(x, y);
        fx.lineTo(bx, by - r);
        fx.stroke();

        fx.fillStyle = "#e8c15a";
        fx.fillRect(bx - 2 * k, by - r - 2 * k, 4 * k, 3 * k);

        fx.fillStyle = `rgb(${it[2]})`;
        fx.shadowColor = `rgba(${it[2]},0.8)`;
        fx.shadowBlur = 8;
        fx.beginPath();
        fx.arc(bx, by, r, 0, TAU);
        fx.fill();
        fx.shadowBlur = 0;

        fx.fillStyle = "rgba(255,255,255,0.55)";
        fx.beginPath();
        fx.arc(bx - r * 0.35, by - r * 0.35, r * 0.25, 0, TAU);
        fx.fill();
        fx.restore();
      }
    };

    const drawSparkles = (t: number, a: number) => {
      if (a <= 0) return;
      const P: Array<[number, number, number]> = [
        [190, 1.2, 0],
        [150, 1.34, 1.3],
        [20, 1.22, 2.1],
        [60, 1.16, 3.2],
        [110, 1.32, 4.4],
        [235, 1.28, 5.1],
      ];
      const k = clamp(R / 115, 0.78, 1.22);
      for (let i = 0; i < P.length; i++) {
        const ang = (P[i][0] * Math.PI) / 180;
        const x = cx + Math.cos(ang) * R * P[i][1];
        const y = cy + Math.sin(ang) * R * P[i][1];
        const tw = reduceMotionRef.current
          ? 0.75
          : 0.5 + 0.5 * Math.sin(t * 2.4 + P[i][2]);
        const s = (4 + 6 * tw) * k;
        fx.fillStyle = `rgba(255,236,170,${(0.35 + 0.6 * tw) * a})`;
        fx.shadowColor = "rgba(255,220,130,0.9)";
        fx.shadowBlur = 8;
        fx.beginPath();
        fx.moveTo(x, y - s);
        fx.quadraticCurveTo(x, y, x + s, y);
        fx.quadraticCurveTo(x, y, x, y + s);
        fx.quadraticCurveTo(x, y, x - s, y);
        fx.quadraticCurveTo(x, y, x, y - s);
        fx.fill();
        fx.shadowBlur = 0;
      }
    };

    const frame = (now: number) => {
      if (cancelled) return;

      const qT = debugTRef.current;
      const t = !Number.isNaN(qT)
        ? qT
        : reduceMotionRef.current
          ? DUR + 0.2
          : ((now - t0Ref.current) / 1000) * 1.75;

      ctx.clearRect(0, 0, W, H);
      drawBg();
      drawRain(t, sm(0, 0.8, t) * 0.7);
      drawFormulas(t, sm(0.2, 1, t));
      drawRays(t);
      drawHalo(t);
      drawRings(t);
      drawIntegral(t, sm(0.5, 1.0, t));
      drawPhysics(t, sm(1.2, 1.8, t));

      fx.clearRect(0, 0, W, H);
      drawGarland(t, sm(0.3, 1, t));
      drawOrnaments(t, sm(0.6, 1.3, t));
      drawSparkles(t, sm(1.2, 2, t));
      drawSnow(t, sm(0, 1, t));

      const k = sm(0.35, 1.3, t);
      const breathe = reduceMotionRef.current
        ? 1
        : 1 + 0.008 * Math.sin(t * 2.2) * sm(1.4, 2, t);
      const s = (0.55 + 0.45 * eob(k)) * breathe;
      wrap.style.opacity = `${sm(0.35, 0.85, t)}`;
      wrap.style.transform = `translate(-50%,-50%) scale(${s})`;
      wrap.style.filter = k < 1 ? `blur(${(1 - k) * 10}px)` : "none";

      const gl = reduceMotionRef.current
        ? 0.45
        : sm(3, 3.4, t) * (0.45 + 0.55 * (0.5 + 0.5 * Math.sin((t - 3) * 5)));
      glow.style.opacity = `${gl}`;

      const pct = Math.round(eio(sm(0.3, 5.4, t)) * 100);
      if (pct !== lastPctRef.current) {
        lastPctRef.current = pct;
        setFillPct(pct);
        setPctText(pct >= 100 ? "Prêt" : `Chargement… ${pct} %`);
      }

      const typed = Math.floor(sm(2.2, 4.4, t) * BIN.length);
      if (typed !== lastTypedRef.current) {
        lastTypedRef.current = typed;
        setTypedCount(typed);
      }

      if (!doneRef.current && t >= DUR) {
        doneRef.current = true;
        window.dispatchEvent(new CustomEvent("splash:done"));

        // Mode interactif normal : fondu doux vers la landing après affichage de « Prêt »
        if (Number.isNaN(qT)) {
          const waitMs = reduceMotionRef.current ? 650 : 300;
          fadeTimerRef.current = window.setTimeout(() => {
            beginFadeOut();
          }, waitMs);
        }
      }

      if (Number.isNaN(qT) && !reduceMotionRef.current) {
        rafRef.current = requestAnimationFrame(frame);
      }
    };

    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    if (observer) {
      observer.observe(stage);
    } else {
      window.addEventListener("resize", resize);
    }

    resize();
    rafRef.current = requestAnimationFrame(frame);

    return () => {
      cancelled = true;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (observer) observer.disconnect();
      else window.removeEventListener("resize", resize);
    };
  }, [phase, beginFadeOut]);

  // Nettoyage des timers au démontage
  useEffect(() => {
    return () => {
      if (fadeTimerRef.current) window.clearTimeout(fadeTimerRef.current);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  if (phase === "hidden") return null;

  return (
    <div
      ref={stageRef}
      role="region"
      aria-label="Écran de démarrage de Halil Académie Scientifique"
      className={`has-splash-root fixed inset-0 z-[9999] w-full h-[100dvh] overflow-hidden bg-[#0e2643] select-none transition-opacity duration-[420ms] ease-out ${
        phase === "fading" ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
      style={{
        paddingTop: "env(safe-area-inset-top, 0px)",
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
      }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />
      <canvas
        ref={fxCanvasRef}
        className="absolute inset-0 w-full h-full z-[2] pointer-events-none block"
      />

      {/* Logo central dans son disque */}
      <div
        ref={logoWrapRef}
        className="has-splash-logo absolute z-[1] will-change-transform"
      >
        <div
          className="relative w-full h-full rounded-full overflow-hidden bg-white border border-[#e6ebf2]/40"
          style={{
            boxShadow:
              "0 0 0 1px rgba(255,255,255,0.14), 0 0 42px rgba(43, 92, 165, 0.45)",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo-has-disc.jpg"
            alt="Halil Académie Scientifique"
            className="absolute inset-0 w-full h-full max-w-none scale-[1.05] block object-cover"
          />
          <div
            ref={glowRef}
            className="has-splash-glow pointer-events-none absolute left-1/2 top-[82.5%] w-[40%] h-[13%] -translate-x-1/2 -translate-y-1/2"
            style={{
              background:
                "radial-gradient(closest-side, rgba(143, 194, 255, 0.95), rgba(143, 194, 255, 0))",
              mixBlendMode: "screen",
            }}
          />
        </div>

        <svg
          className="has-splash-hat pointer-events-none absolute left-[65.4%] -top-[12.1%] w-[40%] h-[33%] origin-[50%_81%]"
          viewBox="0 0 120 100"
          aria-hidden="true"
        >
          <path
            d="M16 74 C 20 36, 52 12, 88 24 C 98 28, 104 36, 106 46 C 110 56, 112 66, 108 74 Z"
            fill="#d7263d"
          />
          <path
            d="M16 74 C 20 46, 40 26, 62 20 C 46 34, 38 52, 38 74 Z"
            fill="#a81a2d"
            opacity="0.55"
          />
          <rect x="6" y="68" width="108" height="22" rx="11" fill="#ffffff" />
          <circle cx="104" cy="40" r="11" fill="#ffffff" />
        </svg>
      </div>

      {/* HUD inférieur : binaire HAS, barre de progression et état « Prêt » */}
      <div
        className="absolute z-[3] left-1/2 -translate-x-1/2 w-[min(380px,calc(100%-3rem))] md:w-[min(420px,calc(100%-4rem))] flex flex-col items-center gap-2.5"
        style={{
          bottom: "max(1.5rem, calc(env(safe-area-inset-bottom, 0px) + 1.5rem))",
        }}
      >
        <div
          aria-hidden="true"
          className="font-mono text-[12px] sm:text-[13px] tracking-[0.08em] text-[#8fc2ff] whitespace-pre min-h-[1.3em]"
        >
          <span>{BIN.slice(0, typedCount)}</span>
          <span className="invisible">{BIN.slice(typedCount)}</span>
        </div>

        <div
          role="progressbar"
          aria-label="Progression du chargement"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={fillPct}
          className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden"
        >
          <span
            className="block h-full rounded-full transition-[width] duration-75 ease-linear"
            style={{
              width: `${fillPct}%`,
              background: "linear-gradient(90deg, #d84a14 0%, #e0511b 50%, #3d75bb 100%)",
              boxShadow: "0 0 10px rgba(224, 81, 27, 0.55)",
            }}
          />
        </div>

        <p
          aria-live="polite"
          className="font-sans text-[12px] sm:text-[13px] font-medium tracking-[0.06em] text-[#e6ebf2]/90 tabular-nums"
        >
          {pctText}
        </p>
      </div>
    </div>
  );
}
