"use client";

import * as React from "react";
import Image from "next/image";
import { useFestival } from "./FestivalProvider";

interface SnowPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
  decay: number;
}

// Single shared lightweight canvas for all button snow puffs so pressing multiple
// buttons never allocates duplicate full-screen canvases.
let sharedCanvas: HTMLCanvasElement | null = null;
let sharedCtx: CanvasRenderingContext2D | null = null;
const puffs: SnowPuff[] = [];
let rafId = 0;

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

function tickSnowPuffs() {
  const ctx = ensureCanvas();
  if (!ctx || !sharedCanvas) {
    rafId = 0;
    return;
  }
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  for (let i = puffs.length - 1; i >= 0; i--) {
    const p = puffs[i];
    p.phase += 0.14;
    p.vx *= 0.96;
    p.vy = p.vy * 0.97 + 0.13; // soft powder gravity
    p.x += p.vx + Math.sin(p.phase) * 0.35; // gentle sideways flutter
    p.y += p.vy;
    p.alpha -= p.decay;

    if (p.alpha <= 0.02 || p.y > window.innerHeight + 12) {
      puffs.splice(i, 1);
      continue;
    }

    ctx.globalAlpha = p.alpha;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (puffs.length > 0) {
    rafId = requestAnimationFrame(tickSnowPuffs);
  } else {
    rafId = 0;
    sharedCanvas.remove();
    sharedCanvas = null;
    sharedCtx = null;
  }
}

function spawnSnowPuff(rect: DOMRect, clientX?: number) {
  if (
    typeof window === "undefined" ||
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  ) {
    return;
  }
  const impactX = clientX ?? rect.left + rect.width / 2;
  const count = Math.min(22, Math.max(12, Math.round(rect.width / 8)));

  for (let i = 0; i < count; i++) {
    // Cluster loosely along the top snow cap, biased slightly around where the user pressed
    const x =
      i % 3 === 0
        ? impactX + (Math.random() - 0.5) * 28
        : rect.left + Math.random() * rect.width;
    const distFromTap = (x - impactX) / Math.max(rect.width, 1);
    puffs.push({
      x,
      y: rect.top - 1 + (Math.random() - 0.5) * 4,
      vx: distFromTap * 2.4 + (Math.random() - 0.5) * 1.9,
      vy: -(0.8 + Math.random() * 2.4),
      radius: 1.2 + Math.random() * 2.4,
      alpha: 0.78 + Math.random() * 0.22,
      phase: Math.random() * Math.PI * 2,
      decay: 0.014 + Math.random() * 0.016,
    });
  }

  if (!rafId) {
    rafId = requestAnimationFrame(tickSnowPuffs);
  }
}

/**
 * Tactile snow caps for Christmas primary buttons:
 * pressing compresses the snow slightly and shakes loose a soft powder burst
 * with gravity, air drag, and sideways flutter.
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
      spawnSnowPuff(btn.getBoundingClientRect(), e.clientX);
    };

    btn.addEventListener("pointerdown", onDown, { passive: true });
    return () => btn.removeEventListener("pointerdown", onDown);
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
        className="pointer-events-none absolute -top-[5px] right-0 h-3! w-30! origin-bottom transition-transform duration-150 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-active:translate-y-[1.5px] group-active:scale-y-75 motion-reduce:transition-none"
      />
      <Image
        height={3}
        width={25}
        src="/images/illustrations/christmas/snow-1.png"
        alt=""
        className="pointer-events-none absolute -top-[7px] left-0 h-3! w-30! origin-bottom transition-transform duration-150 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-active:translate-y-[2px] group-active:scale-y-75 motion-reduce:transition-none"
      />
    </span>
  );
}
