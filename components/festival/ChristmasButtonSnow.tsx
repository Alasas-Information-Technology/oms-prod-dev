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

      {/* Classic 3-tier snowman settled into the top snowbank */}
      <svg
        viewBox="0 0 96 92"
        className="pointer-events-none absolute -top-[60px] right-24 hidden h-[74px] w-[78px] drop-shadow-[0_3px_6px_rgba(15,23,42,0.18)] sm:block"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="sm-ball-lg" cx="38%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="58%" stopColor="#F3F7FC" />
            <stop offset="86%" stopColor="#DCE6F3" />
            <stop offset="100%" stopColor="#C4D4E7" />
          </radialGradient>
          <radialGradient id="sm-ball-md" cx="37%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#F5F8FC" />
            <stop offset="84%" stopColor="#DCE6F2" />
            <stop offset="100%" stopColor="#C6D6E8" />
          </radialGradient>
          <radialGradient id="sm-ball-sm" cx="36%" cy="28%" r="66%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="60%" stopColor="#F7FAFE" />
            <stop offset="88%" stopColor="#DDE7F3" />
            <stop offset="100%" stopColor="#C8D7E9" />
          </radialGradient>
          <linearGradient id="sm-scarf" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#C8102E" />
            <stop offset="55%" stopColor="#A5001E" />
            <stop offset="100%" stopColor="#7C0017" />
          </linearGradient>
          <linearGradient id="sm-carrot" x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0%" stopColor="#FB923C" />
            <stop offset="60%" stopColor="#EA580C" />
            <stop offset="100%" stopColor="#C2410C" />
          </linearGradient>
          <linearGradient id="sm-hat" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="40%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
          <linearGradient id="sm-mound" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#EDF3FA" />
            <stop offset="100%" stopColor="#DCE7F3" />
          </linearGradient>
        </defs>

        {/* Ground contact shadow on the snowbank */}
        <ellipse cx="48" cy="83.5" rx="26" ry="4.5" fill="#94A3B8" opacity="0.28" />

        {/* Natural curved twig arms */}
        <g stroke="#5C3A21" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M31 53 C23 50 17 46 10 40" strokeWidth="2.3" />
          <path d="M18 46.5 L15 40.5" strokeWidth="1.4" />
          <path d="M14 43.5 L10 44" strokeWidth="1.2" />
          <path d="M65 53 C73 49 79 45 86 38" strokeWidth="2.3" />
          <path d="M77.5 45 L80 39" strokeWidth="1.4" />
          <path d="M81 42 L86 42" strokeWidth="1.2" />
        </g>

        {/* Bottom snowball */}
        <ellipse cx="48" cy="71" rx="20.5" ry="15.5" fill="url(#sm-ball-lg)" stroke="#94A3B8" strokeOpacity="0.45" strokeWidth="0.9" />
        {/* Soft shadow cast by middle ball */}
        <ellipse cx="48" cy="60.5" rx="12" ry="3.2" fill="#94A3B8" opacity="0.32" />

        {/* Middle snowball (torso) */}
        <ellipse cx="48" cy="51.5" rx="15" ry="12.5" fill="url(#sm-ball-md)" stroke="#94A3B8" strokeOpacity="0.45" strokeWidth="0.9" />
        {/* Soft shadow cast by head/scarf */}
        <ellipse cx="48" cy="42.5" rx="9.5" ry="2.6" fill="#94A3B8" opacity="0.3" />

        {/* Coal buttons */}
        <g fill="#1E293B">
          <circle cx="48.5" cy="48.5" r="1.55" />
          <circle cx="49" cy="54.2" r="1.65" />
          <circle cx="48.5" cy="60.2" r="1.6" />
          <circle cx="48.2" cy="68.5" r="1.65" />
        </g>
        <g fill="#475569" opacity="0.6">
          <circle cx="48" cy="48" r="0.45" />
          <circle cx="48.5" cy="53.7" r="0.45" />
          <circle cx="48" cy="59.7" r="0.45" />
        </g>

        {/* Knitted scarf wrapped around neck + tail */}
        <path d="M53.5 39.5 C57 44 59 50 58 58 L51.5 57.5 C52.5 50.5 51 44.5 48.5 40.5 Z" fill="url(#sm-scarf)" />
        {/* Scarf fringe */}
        <path d="M52 57.5 L51.5 60.5 M53.8 57.8 L53.5 60.8 M55.8 57.9 L55.8 60.9 M57.4 58 L57.7 60.8" stroke="#881337" strokeWidth="1.1" strokeLinecap="round" />
        <path d="M37 38.5 C42 42 54 42 59 38.5 C59.8 40.8 58.6 43 56.2 43.3 C50.5 44.1 45 44.1 39.8 43.3 C37.4 43 36.2 40.8 37 38.5 Z" fill="url(#sm-scarf)" />
        {/* Subtle knit stripe */}
        <path d="M39 41.2 C44 42.7 52 42.7 57 41.2" stroke="#FCA5A5" strokeOpacity="0.45" strokeWidth="0.9" fill="none" strokeDasharray="2 1.8" />

        {/* Head snowball */}
        <ellipse cx="48" cy="31.5" rx="10.8" ry="10.2" fill="url(#sm-ball-sm)" stroke="#94A3B8" strokeOpacity="0.45" strokeWidth="0.9" />

        {/* Subtle rosy cheeks */}
        <ellipse cx="42.2" cy="33.2" rx="2.1" ry="1.15" fill="#F43F5E" opacity="0.22" />
        <ellipse cx="53.8" cy="33.2" rx="2.1" ry="1.15" fill="#F43F5E" opacity="0.22" />

        {/* Coal eyes with subtle catchlight */}
        <circle cx="44.4" cy="29.3" r="1.45" fill="#0F172A" />
        <circle cx="51.6" cy="29.3" r="1.45" fill="#0F172A" />
        <circle cx="43.9" cy="28.8" r="0.45" fill="#FFFFFF" opacity="0.85" />
        <circle cx="51.1" cy="28.8" r="0.45" fill="#FFFFFF" opacity="0.85" />

        {/* Coal pebble smile */}
        <g fill="#1E293B">
          <circle cx="43.5" cy="34.8" r="0.85" />
          <circle cx="45.6" cy="36.2" r="0.9" />
          <circle cx="48" cy="36.8" r="0.95" />
          <circle cx="50.4" cy="36.2" r="0.9" />
          <circle cx="52.5" cy="34.8" r="0.85" />
        </g>

        {/* Tapered carrot nose */}
        <path d="M47.8 31.2 C47.3 32.1 47.4 33.4 48.2 33.9 L57.5 32.4 C58.1 32.3 58.1 31.6 57.5 31.5 Z" fill="url(#sm-carrot)" />
        <path d="M50.8 31.5 L50.6 33.2 M53.5 31.6 L53.4 32.8" stroke="#9A3412" strokeOpacity="0.4" strokeWidth="0.6" />

        {/* Slightly tilted classic felt top hat */}
        <g transform="rotate(-7 48 21)">
          <ellipse cx="48" cy="21.5" rx="13.5" ry="2.8" fill="url(#sm-hat)" />
          <path d="M39.5 21 L40.4 7.5 C40.5 6.4 41.4 5.7 42.5 5.7 L53.5 5.7 C54.6 5.7 55.5 6.4 55.6 7.5 L56.5 21 Z" fill="url(#sm-hat)" />
          <path d="M39.7 17.2 L56.3 17.2 L56.5 20.5 L39.5 20.5 Z" fill="#B10021" />
          <ellipse cx="48" cy="6.2" rx="7.6" ry="1.4" fill="#334155" opacity="0.65" />
        </g>

        {/* Snow mound tucking the base smoothly into the banner drift */}
        <path
          d="M16,86 C21,79 29,82 36,78.5 C42,75.5 52,75.5 59,79 C66,82.5 74,78.5 80,86 Z"
          fill="url(#sm-mound)"
        />
      </svg>
    </div>
  );
}
