"use client";

import * as React from "react";
import Image from "next/image";
import { useFestival } from "./FestivalProvider";

type SnowTier = "mist" | "granule" | "chunk";

interface SnowParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  tier: SnowTier;
  alpha: number;
  life: number;
  maxLife: number;
  phase: number;
  freq: number;
  windBias: number;
  bounced: boolean;
  floorY: number;
}

// Single shared canvas for all button snow interactions so pressing multiple
// buttons never creates duplicate full-screen canvases.
let sharedCanvas: HTMLCanvasElement | null = null;
let sharedCtx: CanvasRenderingContext2D | null = null;
const particles: SnowParticle[] = [];
let rafId = 0;
let lastTime = 0;

function ensureCanvas(): CanvasRenderingContext2D | null {
  if (typeof document === "undefined") return null;
  if (!sharedCanvas || !sharedCanvas.isConnected) {
    sharedCanvas = document.createElement("canvas");
    sharedCanvas.setAttribute("aria-hidden", "true");
    sharedCanvas.dataset.festivalDecoration = "christmas-button-snow-puff";
    sharedCanvas.className = "pointer-events-none fixed inset-0 z-50 h-full w-full print:hidden";
    sharedCtx = sharedCanvas.getContext("2d");
    document.body.appendChild(sharedCanvas);
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (
    sharedCanvas.width !== Math.floor(w * dpr) ||
    sharedCanvas.height !== Math.floor(h * dpr)
  ) {
    sharedCanvas.width = Math.floor(w * dpr);
    sharedCanvas.height = Math.floor(h * dpr);
  }
  sharedCtx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  return sharedCtx;
}

function drawSoftSnowball(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  alpha: number,
  isDark: boolean,
) {
  if (r <= 1.6) {
    // Fast crisp dot for fine powder mist
    ctx.globalAlpha = alpha;
    ctx.fillStyle = isDark ? "#F1F5F9" : "#FFFFFF";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Soft 3D snow gradient (bright white center -> cool icy rim)
  const g = ctx.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.1, x, y, r);
  if (isDark) {
    g.addColorStop(0, `rgba(255,255,255,${alpha})`);
    g.addColorStop(0.65, `rgba(226,232,240,${alpha * 0.88})`);
    g.addColorStop(1, `rgba(203,213,225,0)`);
  } else {
    g.addColorStop(0, `rgba(255,255,255,${alpha})`);
    g.addColorStop(0.65, `rgba(241,245,249,${alpha * 0.88})`);
    g.addColorStop(1, `rgba(186,214,242,0)`);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function tick(now: number) {
  const ctx = ensureCanvas();
  if (!ctx || !sharedCanvas) {
    rafId = 0;
    return;
  }

  // Clamp dt so tab switches never teleport particles
  const dt = lastTime ? Math.min(2.2, (now - lastTime) / 16.67) : 1;
  lastTime = now;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isDark = document.documentElement.classList.contains("dark");
  const globalGust = Math.sin(now * 0.0018) * 0.045;

  ctx.clearRect(0, 0, vw, vh);

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life += dt;

    // Tier-specific mass, drag, and gravity
    const gravity = p.tier === "chunk" ? 0.28 : p.tier === "granule" ? 0.13 : 0.045;
    const drag = p.tier === "chunk" ? 0.985 : p.tier === "granule" ? 0.96 : 0.935;
    const sway = p.tier === "chunk" ? 0.08 : p.tier === "granule" ? 0.34 : 0.52;

    p.phase += p.freq * dt;
    p.vx = p.vx * Math.pow(drag, dt) + (globalGust + p.windBias) * dt;
    p.vy = p.vy * Math.pow(drag, dt) + gravity * dt;
    p.x += (p.vx + Math.sin(p.phase) * sway) * dt;
    p.y += p.vy * dt;

    // Heavier snow chunks bounce once off the button's bottom ledge and shatter into mist
    if (p.tier === "chunk" && !p.bounced && p.vy > 0 && p.y >= p.floorY) {
      p.bounced = true;
      p.y = p.floorY;
      p.vy = -p.vy * 0.3;
      p.vx *= 0.65;
      p.radius *= 0.78;
      // Shatter into 2–3 fine powder flecks
      const shards = 2 + Math.floor(Math.random() * 2);
      for (let s = 0; s < shards; s++) {
        particles.push({
          x: p.x + (Math.random() - 0.5) * 4,
          y: p.floorY - 1,
          vx: (Math.random() - 0.5) * 2.2,
          vy: -(0.6 + Math.random() * 1.4),
          radius: 0.9 + Math.random() * 0.9,
          tier: "mist",
          alpha: 0.72,
          life: 0,
          maxLife: 34 + Math.random() * 26,
          phase: Math.random() * Math.PI * 2,
          freq: 0.14 + Math.random() * 0.08,
          windBias: (Math.random() - 0.5) * 0.04,
          bounced: true,
          floorY: p.floorY,
        });
      }
    }

    const lifeRatio = p.life / p.maxLife;
    const fade =
      lifeRatio < 0.12
        ? lifeRatio / 0.12
        : Math.max(0, 1 - Math.pow((lifeRatio - 0.12) / 0.88, 1.5));
    const currentAlpha = p.alpha * fade;

    if (p.life >= p.maxLife || currentAlpha <= 0.015 || p.y > vh + 16) {
      particles.splice(i, 1);
      continue;
    }

    drawSoftSnowball(ctx, p.x, p.y, p.radius, currentAlpha, isDark);
  }
  ctx.globalAlpha = 1;

  if (particles.length > 0) {
    rafId = requestAnimationFrame(tick);
  } else {
    rafId = 0;
    lastTime = 0;
    sharedCanvas.remove();
    sharedCanvas = null;
    sharedCtx = null;
  }
}

function emitSnowBurst(rect: DOMRect, clientX: number | undefined, isRelease: boolean) {
  if (
    typeof window === "undefined" ||
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  ) {
    return;
  }

  const impactX = clientX ?? rect.left + rect.width / 2;
  const total = isRelease
    ? Math.min(8, Math.max(4, Math.round(rect.width / 26)))
    : Math.min(34, Math.max(18, Math.round(rect.width / 5.5)));

  for (let i = 0; i < total; i++) {
    const roll = Math.random();
    const tier: SnowTier = isRelease
      ? "mist"
      : roll < 0.55
        ? "mist"
        : roll < 0.87
          ? "granule"
          : "chunk";

    const radius =
      tier === "mist"
        ? 0.9 + Math.random() * 1.1
        : tier === "granule"
          ? 2.0 + Math.random() * 1.7
          : 3.8 + Math.random() * 2.2;

    // Bias spawn tightly along the top snow cap & around the exact press coordinate
    const x =
      i % 2 === 0
        ? impactX + (Math.random() - 0.5) * Math.min(rect.width * 0.65, 56)
        : rect.left + Math.random() * rect.width;
    const dist = (x - impactX) / Math.max(rect.width * 0.5, 24);
    const speedScale = isRelease ? 0.55 : 1;

    particles.push({
      x,
      y: rect.top - (isRelease ? 2 : 0) + (Math.random() - 0.5) * 4,
      vx: (dist * 2.8 + (Math.random() - 0.5) * 2.2) * speedScale,
      vy: -(
        tier === "chunk"
          ? 2.4 + Math.random() * 2.1
          : tier === "granule"
            ? 1.6 + Math.random() * 2.2
            : 0.7 + Math.random() * 1.8
      ) * speedScale,
      radius,
      tier,
      alpha: tier === "mist" ? 0.65 + Math.random() * 0.25 : 0.85 + Math.random() * 0.15,
      life: 0,
      maxLife:
        tier === "mist"
          ? 48 + Math.random() * 38
          : tier === "granule"
            ? 56 + Math.random() * 32
            : 64 + Math.random() * 28,
      phase: Math.random() * Math.PI * 2,
      freq: 0.08 + Math.random() * 0.1,
      windBias: (Math.random() - 0.5) * 0.03,
      bounced: false,
      floorY: rect.bottom - 1,
    });
  }

  if (!rafId) {
    lastTime = 0;
    rafId = requestAnimationFrame(tick);
  }
}

/**
 * Ultra-realistic snow physics for Christmas primary buttons:
 * - Pressing squishes the snow cap and kicks loose varying-size powder mist,
 *   soft snow granules, and heavier clumped chunks that bounce & shatter once.
 * - Releasing springs the cap back up and pops a light secondary mist puff.
 */
export function ChristmasButtonSnow() {
  const { effectiveMotion } = useFestival();
  const anchorRef = React.useRef<HTMLSpanElement | null>(null);

  React.useEffect(() => {
    const anchor = anchorRef.current;
    const btn = anchor?.parentElement;
    if (!btn || effectiveMotion !== "on") return;

    const onDown = (e: PointerEvent) => {
      if ((btn as HTMLButtonElement).disabled) return;
      emitSnowBurst(btn.getBoundingClientRect(), e.clientX, false);
    };
    const onUp = (e: PointerEvent) => {
      if ((btn as HTMLButtonElement).disabled) return;
      emitSnowBurst(btn.getBoundingClientRect(), e.clientX, true);
    };

    btn.addEventListener("pointerdown", onDown, { passive: true });
    btn.addEventListener("pointerup", onUp, { passive: true });
    return () => {
      btn.removeEventListener("pointerdown", onDown);
      btn.removeEventListener("pointerup", onUp);
    };
  }, [effectiveMotion]);

  return (
    <span
      ref={anchorRef}
      aria-hidden="true"
      data-festival-decoration="christmas-button-snow"
      className="pointer-events-none contents print:hidden"
    >
      <Image
        height={3}
        width={30}
        src="/images/illustrations/christmas/snow-4.png"
        alt=""
        className="pointer-events-none
         absolute -top-[7px] right-0 h-4! w-20! 
         object-cover
         origin-bottom transition-transform duration-150 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-active:translate-y-[1.5px] group-active:scale-y-75 motion-reduce:transition-none"
      />
      <Image
        height={3}
        width={25}
        src="/images/illustrations/christmas/snow-1.png"
        alt=""
        className="pointer-events-none absolute 
        -top-[7px] right-18 left-0 h-3! w-30! 
        origin-bottom transition-transform duration-150 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-active:translate-y-[2px] group-active:scale-y-75 motion-reduce:transition-none"
      />

      <Image
        height={3}
        width={25}
        src="/images/illustrations/christmas/snow-5.png"
        alt=""
        className="pointer-events-none absolute -top-[15px] right-0 h-5! w-5!
         origin-bottom transition-transform duration-150 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-active:translate-y-[2px] group-active:scale-y-75 motion-reduce:transition-none"
      />
    </span>
  );
}

/**
 * Interactive snow drift along the top edge of Christmas welcome banners:
 * brushing the top ledge or pressing the banner kicks loose the same
 * 3-tier soft snowball physics on the shared canvas.
 */
export function ChristmasBannerSnow() {
  const { effectiveMotion } = useFestival();
  const anchorRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const anchor = anchorRef.current;
    const banner = anchor?.parentElement;
    if (!banner || effectiveMotion !== "on") return;

    let lastBrush = 0;
    const onDown = (e: PointerEvent) => {
      emitSnowBurst(banner.getBoundingClientRect(), e.clientX, false);
    };
    const onMove = (e: PointerEvent) => {
      const rect = banner.getBoundingClientRect();
      if (e.clientY - rect.top > 36 || e.clientY < rect.top - 8) return;
      const now = performance.now();
      if (now - lastBrush < 55) return;
      lastBrush = now;
      emitSnowBurst(rect, e.clientX, true);
    };

    banner.addEventListener("pointerdown", onDown, { passive: true });
    banner.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      banner.removeEventListener("pointerdown", onDown);
      banner.removeEventListener("pointermove", onMove);
    };
  }, [effectiveMotion]);

  return (
    <div
      ref={anchorRef}
      aria-hidden="true"
      data-festival-decoration="christmas-banner-snow"
      className="pointer-events-none absolute inset-x-0 top-0 z-20 h-7 print:hidden"
    >
      {/* Continuous layered procedural snowbank — zero stretched images */}
      <svg
        viewBox="0 0 1200 36"
        preserveAspectRatio="none"
        className="block h-full w-full rounded-t-2xl drop-shadow-[0_2px_4px_rgba(0,0,0,0.22)]"
      >
        <defs>
          <linearGradient id="banner-snow-back" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
            <stop offset="70%" stopColor="#E6F0FA" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#CBDCEF" stopOpacity="0.55" />
          </linearGradient>
          <linearGradient id="banner-snow-front" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="62%" stopColor="#F5F9FF" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#DCE8F5" stopOpacity="0.8" />
          </linearGradient>
        </defs>
        {/* Soft background drift */}
        <path
          d="M0,0 L1200,0 L1200,14 C1150,24 1090,10 1030,19 C960,29 895,9 820,16 C750,23 685,7 610,17 C540,26 470,11 395,18 C325,25 250,8 175,18 C110,27 48,12 0,20 Z"
          fill="url(#banner-snow-back)"
        />
        {/* Crisp foreground sculpted snow lip */}
        <path
          d="M0,0 L1200,0 L1200,10 C1160,16 1115,6 1065,13 C1015,20 970,7 910,12 C845,18 790,6 725,13 C660,20 605,5 540,14 C475,22 420,7 355,12 C285,18 230,6 165,15 C105,22 50,8 0,13 Z"
          fill="url(#banner-snow-front)"
        />
        {/* Subtle melted edge droop beads */}
        <circle cx="170" cy="18" r="2.2" fill="#F1F5F9" opacity="0.85" />
        <circle cx="535" cy="18" r="1.9" fill="#FFFFFF" opacity="0.8" />
        <circle cx="828" cy="19" r="2.1" fill="#E6F0FA" opacity="0.8" />
        <circle cx="1062" cy="16" r="1.8" fill="#FFFFFF" opacity="0.85" />
      </svg>

      {/* Snowman perched on top of the banner snowbank */}
      <svg
        viewBox="0 0 64 72"
        className="pointer-events-none absolute -top-11 right-28 hidden h-14 w-12 drop-shadow-[0_3px_5px_rgba(0,0,0,0.22)] sm:block"
        aria-hidden="true"
      >
        {/* Stick arms */}
        <path d="M18 46 L5 36 M9 39 L6 33 M46 46 L59 36 M55 39 L58 33" stroke="#6B4423" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        {/* Body */}
        <circle cx="32" cy="54" r="15" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.2" />
        {/* Buttons */}
        <circle cx="32" cy="49" r="1.7" fill="#1E293B" />
        <circle cx="32" cy="55" r="1.7" fill="#1E293B" />
        <circle cx="32" cy="61" r="1.7" fill="#1E293B" />
        {/* Head */}
        <circle cx="32" cy="30" r="11" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
        {/* Scarf */}
        <rect x="20" y="38" width="24" height="5" rx="2.5" fill="#B10021" />
        <path d="M37 42 L41 53 L35 53 L33 42 Z" fill="#B10021" />
        {/* Eyes & smile */}
        <circle cx="28" cy="28" r="1.5" fill="#0F172A" />
        <circle cx="36" cy="28" r="1.5" fill="#0F172A" />
        <circle cx="27.5" cy="34" r="0.9" fill="#0F172A" />
        <circle cx="30" cy="35.3" r="0.9" fill="#0F172A" />
        <circle cx="33" cy="35.3" r="0.9" fill="#0F172A" />
        <circle cx="35.5" cy="34" r="0.9" fill="#0F172A" />
        {/* Carrot nose */}
        <path d="M32 30 L42 32 L32 33.5 Z" fill="#F97316" />
        {/* Top hat */}
        <rect x="19" y="18" width="26" height="3.6" rx="1.8" fill="#1E293B" />
        <rect x="23" y="4" width="18" height="15" rx="2" fill="#1E293B" />
        <rect x="23" y="14" width="18" height="3.2" fill="#B10021" />
      </svg>
    </div>
  );
}
