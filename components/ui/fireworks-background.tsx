"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

type Range = number | { min: number; max: number };

export interface FireworksBackgroundProps {
  className?: string;
  color?: string | string[];
  population?: number;
  fireworkSpeed?: Range;
  fireworkSize?: Range;
  particleSpeed?: Range;
  particleSize?: Range;
  /** Runs the fireworks canvas while mounted. */
  active?: boolean;
}

function rand(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function resolveRange(value: Range): number {
  return typeof value === "number" ? value : rand(value.min, value.max);
}

function pickColor(color?: string | string[]): string {
  if (typeof color === "string") return color;
  if (Array.isArray(color) && color.length > 0) {
    return color[Math.floor(Math.random() * color.length)];
  }
  const hue = Math.floor(rand(32, 58));
  return `hsl(${hue}, 88%, 62%)`;
}

interface TrailPoint {
  x: number;
  y: number;
}

interface Firework {
  x: number;
  y: number;
  targetY: number;
  vy: number;
  vx: number;
  size: number;
  color: string;
  trail: TrailPoint[];
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  gravity: number;
  drag: number;
  trail: TrailPoint[];
}

/**
 * Interactive-free decorative FireworksBackground (shadcn.io / Animate UI style):
 * ascending rockets with glowing trails bursting into gravity-drooping sparks.
 */
export function FireworksBackground({
  className,
  color = ["#B8862B", "#E0B040", "#FFF8DC", "#F59E0B", "#FFFFFF"],
  population = 1.4,
  fireworkSpeed = { min: 6, max: 10 },
  fireworkSize = { min: 2, max: 3.5 },
  particleSpeed = { min: 1.5, max: 6 },
  particleSize = { min: 1.5, max: 3 },
  active = true,
}: FireworksBackgroundProps) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  React.useEffect(() => {
    if (!active) return;
    if (
      typeof window === "undefined" ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const fireworks: Firework[] = [];
    const particles: Particle[] = [];

    const spawnFirework = () => {
      const x = rand(width * 0.12, width * 0.88);
      const targetY = rand(height * 0.12, height * 0.44);
      fireworks.push({
        x,
        y: height + 8,
        targetY,
        vx: rand(-1.2, 1.2),
        vy: -resolveRange(fireworkSpeed),
        size: resolveRange(fireworkSize),
        color: pickColor(color),
        trail: [],
      });
    };

    const explode = (fw: Firework) => {
      const count = Math.floor(rand(36, 58));
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + rand(-0.12, 0.12);
        const speed = resolveRange(particleSpeed);
        particles.push({
          x: fw.x,
          y: fw.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: resolveRange(particleSize),
          color: i % 5 === 0 ? "#FFF8DC" : fw.color,
          alpha: 1,
          decay: rand(0.014, 0.028),
          gravity: rand(0.045, 0.085),
          drag: 0.965,
          trail: [],
        });
      }
    };

    // Launch an initial salvo right away
    spawnFirework();
    spawnFirework();

    let rafId = 0;
    let lastSpawn = performance.now();
    const spawnInterval = Math.max(220, 620 / Math.max(0.4, population));

    const frame = (now: number) => {
      if (document.hidden) return;
      rafId = requestAnimationFrame(frame);

      ctx.clearRect(0, 0, width, height);

      if (now - lastSpawn >= spawnInterval) {
        lastSpawn = now;
        spawnFirework();
      }

      // Rockets
      for (let i = fireworks.length - 1; i >= 0; i--) {
        const fw = fireworks[i];
        fw.trail.push({ x: fw.x, y: fw.y });
        if (fw.trail.length > 8) fw.trail.shift();

        fw.x += fw.vx;
        fw.y += fw.vy;
        fw.vy *= 0.992;

        if (fw.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(fw.trail[0].x, fw.trail[0].y);
          for (let t = 1; t < fw.trail.length; t++) {
            ctx.lineTo(fw.trail[t].x, fw.trail[t].y);
          }
          ctx.strokeStyle = fw.color;
          ctx.lineWidth = fw.size;
          ctx.lineCap = "round";
          ctx.globalAlpha = 0.7;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(fw.x, fw.y, fw.size, 0, Math.PI * 2);
        ctx.fillStyle = "#FFF8DC";
        ctx.globalAlpha = 1;
        ctx.fill();

        if (fw.y <= fw.targetY || fw.vy >= -0.8) {
          explode(fw);
          fireworks.splice(i, 1);
        }
      }

      // Sparks
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.trail.push({ x: pt.x, y: pt.y });
        if (pt.trail.length > 5) pt.trail.shift();

        pt.vx *= pt.drag;
        pt.vy = pt.vy * pt.drag + pt.gravity;
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.alpha -= pt.decay;

        if (pt.alpha <= 0.02) {
          particles.splice(i, 1);
          continue;
        }

        if (pt.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(pt.trail[0].x, pt.trail[0].y);
          for (let t = 1; t < pt.trail.length; t++) {
            ctx.lineTo(pt.trail[t].x, pt.trail[t].y);
          }
          ctx.strokeStyle = pt.color;
          ctx.lineWidth = pt.size * 0.85;
          ctx.lineCap = "round";
          ctx.globalAlpha = pt.alpha * 0.55;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = pt.alpha;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const onVisibility = () => {
      if (document.hidden) cancelAnimationFrame(rafId);
      else rafId = requestAnimationFrame(frame);
    };

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [active, color, population, fireworkSpeed, fireworkSize, particleSpeed, particleSize]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-festival-decoration="new-year-fireworks"
      className={cn(
        "pointer-events-none fixed inset-0 z-20 h-full w-full print:hidden",
        className,
      )}
    />
  );
}

export default FireworksBackground;
