"use client";

import * as React from "react";
import { FestivalLights } from "./lights";
import { X } from "lucide-react";
import type { FestivalSlotProps, FestivalThemeModule } from "@/lib/festival/types";

const BULB_VARS = [
  "var(--fest-red)",
  "var(--fest-green)",
  "var(--fest-gold)",
  "var(--fest-blue)",
] as const;

function ChristmasLights({ motion }: FestivalSlotProps) {
  return <FestivalLights motion={motion} bulbs={BULB_VARS} name="christmas-lights" />;
}

function ChristmasAvatarHat() {
  return (
    <svg
      data-festival-decoration="christmas-hat"
      aria-hidden="true"
      viewBox="0 0 28 22"
      className="pointer-events-none absolute -top-2 -left-1 z-20 h-5 w-6 -rotate-12 print:hidden"
      fill="none"
    >
      <path d="M3 16 L13 2 L24 14 Z" fill="var(--fest-red)" />
      <rect x="2" y="13.5" width="22" height="5" rx="2.5" fill="var(--fest-hat-trim)" />
      <circle cx="24" cy="14" r="3.2" fill="var(--fest-hat-trim)" />
    </svg>
  );
}

function ChristmasSnowCanvas({ motion, snowEnabled, flurryTick }: FestivalSlotProps) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const flurryUntilRef = React.useRef(0);

  React.useEffect(() => {
    if (flurryTick > 0) {
      flurryUntilRef.current = performance.now() + 6000;
    }
  }, [flurryTick]);

  const active = motion === "on" && (snowEnabled || flurryTick > 0);

  React.useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const SPRITE_SIZE = 48;
    const makeSprite = (src: string) => {
      const sprite = document.createElement("canvas");
      sprite.width = SPRITE_SIZE;
      sprite.height = SPRITE_SIZE;
      let ready = false;
      const img = new Image();
      img.onload = () => {
        const sctx = sprite.getContext("2d");
        if (!sctx) return;
        sctx.clearRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
        sctx.drawImage(img, 0, 0, SPRITE_SIZE, SPRITE_SIZE);
        ready = true;
      };
      img.src = src;
      return { sprite, isReady: () => ready };
    };

    const lightSprite = makeSprite("/images/illustrations/christmas/snowflake-light.png");
    const darkSprite = makeSprite("/images/illustrations/christmas/snowflake-dark.png");

    let isDark = document.documentElement.classList.contains("dark");
    const themeObserver = new MutationObserver(() => {
      isDark = document.documentElement.classList.contains("dark");
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const maxFlakes = () => (window.innerWidth < 600 ? 20 : 40);
    const makeFlake = (randomY: boolean) => ({
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -24,
      size: 10 + Math.random() * 12,
      vy: 16 + Math.random() * 22,
      vx: (Math.random() - 0.5) * 10,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.8,
      opacity: 0.55 + Math.random() * 0.4,
    });

    let flakes = Array.from({ length: maxFlakes() }, () => makeFlake(true));

    const handleResize = () => {
      resize();
      const cap = maxFlakes();
      if (flakes.length > cap) flakes = flakes.slice(0, cap);
      while (flakes.length < cap) flakes.push(makeFlake(true));
    };
    window.addEventListener("resize", handleResize, { passive: true });

    let rafId = 0;
    let lastDraw = 0;

    // Run at native display refresh rate (60/120/144+ Hz) with delta-time motion.
    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      if (document.hidden) {
        lastDraw = 0;
        return;
      }
      const dt = lastDraw ? Math.min((now - lastDraw) / 1000, 0.05) : 0;
      lastDraw = now;

      const isFlurry = now < flurryUntilRef.current;
      if (!snowEnabled && !isFlurry) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);
        return;
      }

      const activeSprite = isDark ? darkSprite : lightSprite;
      const speedMult = isFlurry ? 2.6 : 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (activeSprite.isReady()) {
        for (const f of flakes) {
          f.y += f.vy * speedMult * dt;
          f.x += f.vx * dt;
          f.angle += f.spin * dt;
          if (f.y > height + f.size) {
            f.y = -f.size;
            f.x = Math.random() * width;
          }
          if (f.x < -f.size) f.x = width + f.size;
          if (f.x > width + f.size) f.x = -f.size;

          ctx.save();
          ctx.globalAlpha = f.opacity;
          ctx.translate(f.x, f.y);
          ctx.rotate(f.angle);
          ctx.drawImage(activeSprite.sprite, -f.size / 2, -f.size / 2, f.size, f.size);
          ctx.restore();
        }
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      themeObserver.disconnect();
    };
  }, [active, snowEnabled]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      data-festival-decoration="christmas-snow"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 print:hidden"
    />
  );
}

function ChristmasGreetingCard({
  festival,
  firstName,
  cardDismissed,
  onDismissCard,
}: FestivalSlotProps) {
  if (cardDismissed) return null;

  const now = new Date();
  const nextYear = now.getFullYear() + 1;
  const endOfYear = new Date(nextYear, 0, 1);
  const daysLeft = Math.max(
    1,
    Math.ceil((endOfYear.getTime() - now.getTime()) / 86_400_000),
  );

  return (
    <div
      data-festival-decoration="christmas-card"
      className="relative z-10 mx-auto w-full px-4 sm:px-6 print:hidden"
    >
      <div className="flex min-h-[76px] items-center justify-between gap-4 rounded-xl border border-border bg-card px-4 py-3 shadow-xs">
        <div className="flex min-w-0 items-center gap-3.5">
          <svg
            aria-hidden="true"
            viewBox="0 0 40 44"
            className="size-10 shrink-0"
            fill="none"
          >
            <polygon points="20,4 32,20 8,20" fill="var(--fest-green)" />
            <polygon points="20,14 35,34 5,34" fill="var(--fest-green)" />
            <rect x="17" y="34" width="6" height="6" rx="1" fill="var(--muted-foreground)" />
            <circle cx="20" cy="4" r="3" fill="var(--fest-gold)" />
            <circle cx="16" cy="24" r="2" fill="var(--fest-red)" />
            <circle cx="25" cy="28" r="2" fill="var(--fest-gold)" />
            <circle cx="13" cy="30" r="1.8" fill="var(--fest-blue)" />
          </svg>
          <div className="min-w-0">
            <h2 className="truncate font-display text-base font-semibold text-foreground sm:text-lg">
              {festival.greeting?.trim() || "Season's greetings"}, {firstName}
            </h2>
            <p className="truncate text-sm text-muted-foreground">
              Thank you for a big year. {daysLeft} days to {nextYear}.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismissCard}
          aria-label="Dismiss seasonal greeting"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function ChristmasLoginScene({ festival }: FestivalSlotProps) {
  return (
    <>
      <p
        data-festival-decoration="christmas-login-greeting"
        className="pointer-events-none fixed top-5 left-6 z-30 text-sm font-semibold text-white sm:left-10 dark:text-foreground print:hidden"
      >
        {festival.greeting}
      </p>
      <svg
        data-festival-decoration="christmas-login-hills"
        aria-hidden="true"
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-0 h-20 w-full print:hidden sm:h-28"
        fill="none"
      >
        <path
          d="M0 78 Q 280 28 560 72 T 1120 62 T 1440 80 L1440 120 L0 120 Z"
          fill="var(--fest-snow)"
          opacity="0.45"
        />
        <path
          d="M0 96 Q 360 54 740 94 T 1440 84 L1440 120 L0 120 Z"
          fill="var(--fest-hat-trim)"
          opacity="0.7"
        />
      </svg>
    </>
  );
}

function ChristmasApproveBurst({ motion, burstTick, burstOrigin }: FestivalSlotProps) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  React.useEffect(() => {
    if (motion !== "on" || burstTick === 0 || !burstOrigin) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const color =
      getComputedStyle(document.documentElement)
        .getPropertyValue("--fest-snow")
        .trim() || "currentColor";

    const particles = Array.from({ length: 18 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 50 + Math.random() * 110;
      return {
        x: burstOrigin.x,
        y: burstOrigin.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        r: 2 + Math.random() * 2.5,
      };
    });

    const start = performance.now();
    const duration = 800;
    let rafId = 0;

    const draw = (now: number) => {
      const elapsed = now - start;
      const t = elapsed / duration;
      if (t >= 1) {
        ctx.clearRect(0, 0, width, height);
        return;
      }
      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = color;
      ctx.beginPath();
      for (const p of particles) {
        p.x += p.vx * 0.016;
        p.y += p.vy * 0.016;
        p.vy += 4;
        ctx.moveTo(p.x + p.r, p.y);
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      }
      ctx.fill();
      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [motion, burstTick, burstOrigin]);

  if (motion !== "on" || burstTick === 0) return null;

  return (
    <canvas
      ref={canvasRef}
      data-festival-decoration="christmas-burst"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 print:hidden"
    />
  );
}

const christmasTheme: FestivalThemeModule = {
  Lights: ChristmasLights,
  AvatarHat: ChristmasAvatarHat,
  HomeSnow: ChristmasSnowCanvas,
  HomeCard: ChristmasGreetingCard,
  LoginScene: ChristmasLoginScene,
  ApproveBurst: ChristmasApproveBurst,
  hasSnow: true,
};

export default christmasTheme;
