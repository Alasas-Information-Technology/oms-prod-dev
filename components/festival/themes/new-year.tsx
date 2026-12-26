"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import {
  safeStorageGet,
  safeStorageSet,
  type FestivalSlotProps,
  type FestivalThemeModule,
} from "@/lib/festival/types";

const dubaiFmt = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Dubai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function getNewYearProgress(nowMs: number) {
  const day = dubaiFmt.format(new Date(nowMs));
  const year = Number(day.slice(0, 4));
  const isDec31 = day.endsWith("12-31");
  if (!isDec31) {
    return {
      isDec31: false,
      targetYear: year,
      percent: 100,
      countdown: "",
      minuteAnnouncement: "",
      day,
    };
  }
  const nextYear = year + 1;
  const startMs = Date.parse(`${year}-12-31T00:00:00+04:00`);
  const endMs = Date.parse(`${nextYear}-01-01T00:00:00+04:00`);
  const clamped = Math.max(0, Math.min(1, (nowMs - startMs) / (endMs - startMs)));
  const remainingSec = Math.max(0, Math.floor((endMs - nowMs) / 1000));
  const hh = String(Math.floor(remainingSec / 3600)).padStart(2, "0");
  const mm = String(Math.floor((remainingSec % 3600) / 60)).padStart(2, "0");
  const ss = String(remainingSec % 60).padStart(2, "0");
  return {
    isDec31: true,
    targetYear: nextYear,
    percent: clamped * 100,
    countdown: `${hh}:${mm}:${ss} to ${nextYear} in Dubai`,
    minuteAnnouncement: `${hh}:${mm} to ${nextYear} in Dubai`,
    day,
  };
}

/** The New Year Fuse (replaces the string of lights under the top bar). */
function NewYearFuse({ effectiveMotion }: FestivalSlotProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const prevIsDec31 = useRef<boolean | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const state = getNewYearProgress(nowMs);
  const isAnimated = effectiveMotion === "on";

  useEffect(() => {
    if (prevIsDec31.current === true && state.isDec31 === false) {
      window.dispatchEvent(new CustomEvent("oms:festival-midnight"));
    }
    prevIsDec31.current = state.isDec31;
  }, [state.isDec31]);

  return (
    <div
      aria-hidden="true"
      data-festival-decoration="new-year-fuse"
      data-fuse-phase={state.isDec31 ? "countdown" : "glint"}
      data-fuse-percent={state.percent.toFixed(2)}
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-visible bg-black/10 dark:bg-white/15 print:hidden"
    >
      <div
        className={`relative h-full transition-[width] duration-300 ease-linear ${
          !state.isDec31 && isAnimated ? "fest-fuse-glint" : ""
        }`}
        style={{
          width: `${state.percent}%`,
          backgroundColor: "var(--fest-fuse-line, #B8862B)",
        }}
      >
        {state.isDec31 && isAnimated && (
          <img
            src="/images/illustrations/new-year/fuse-spark.svg"
            alt=""
            aria-hidden="true"
            data-festival-decoration="new-year-fuse-spark"
            className="fest-spark-crackle pointer-events-none absolute top-1/2 left-full size-5 max-w-none print:hidden"
          />
        )}
      </div>
    </div>
  );
}

/** Fallback Greeting Card with party hat and live Dubai countdown. */
function NewYearCard({ firstName, cardDismissed, onDismissCard }: FestivalSlotProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    if (cardDismissed) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [cardDismissed]);

  if (cardDismissed) return null;
  const ny = getNewYearProgress(nowMs);

  return (
    <div
      data-festival-decoration="new-year-card"
      className="relative z-10 mx-auto w-full px-4 sm:px-6 print:hidden"
    >
      <div className="flex min-h-[76px] items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-xs">
        <img
          src="/images/illustrations/new-year/party-hat.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none size-11 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-base font-semibold wrap-anywhere sm:text-lg">
            {ny.isDec31
              ? `Happy New Year, ${firstName}`
              : `Happy New Year, ${firstName}. Welcome to ${ny.targetYear}.`}
          </h2>
          <p className="text-sm tabular-nums text-muted-foreground">
            {ny.isDec31 ? ny.countdown : `Welcome to ${ny.targetYear}.`}
          </p>
          <span className="sr-only" aria-live="polite">
            {ny.isDec31 ? ny.minuteAnnouncement : `Happy New Year. Welcome to ${ny.targetYear}.`}
          </span>
        </div>
        <button
          type="button"
          aria-label="Dismiss seasonal greeting"
          onClick={onDismissCard}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

const visits = new Map<string, string>();

/** Fireworks (first home visit, midnight, or year easter egg), drifting sparkles, and approval gold confetti. */
function NewYearCanvas({
  userId,
  burstTick,
  burstOrigin,
  effectiveMotion,
  snowEnabled,
}: FestivalSlotProps) {
  const home = usePathname() === "/app";
  const lastBurst = useRef(burstTick);
  const [showTrigger, setShowTrigger] = useState(0);
  const isLongShowRef = useRef(false);

  // Midnight hand-off triggers fireworks show
  useEffect(() => {
    if (effectiveMotion !== "on" || !snowEnabled) return;
    const onMidnight = () => {
      isLongShowRef.current = false;
      setShowTrigger((t) => t + 1);
    };
    window.addEventListener("oms:festival-midnight", onMidnight);
    return () => window.removeEventListener("oms:festival-midnight", onMidnight);
  }, [effectiveMotion, snowEnabled]);

  // Easter egg: typing the target year (e.g. "2027") outside an input plays a 6s fireworks show
  useEffect(() => {
    if (effectiveMotion !== "on") return;
    const ny = getNewYearProgress(Date.now());
    const targetWord = String(ny.targetYear);
    let buffer = "";
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) {
        return;
      }
      if (!/^\d$/.test(e.key)) {
        buffer = "";
        return;
      }
      buffer = (buffer + e.key).slice(-4);
      if (buffer === targetWord) {
        buffer = "";
        isLongShowRef.current = true;
        setShowTrigger((t) => t + 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [effectiveMotion]);

  // Fireworks burst + approval gold confetti
  useEffect(() => {
    if (effectiveMotion !== "on") return;
    const approval = burstTick !== lastBurst.current && burstOrigin;
    lastBurst.current = burstTick;
    const triggered = showTrigger > 0;
    if (!approval && !home && !triggered) return;

    const key = "oms_festival_fireworks:" + (userId || "anon");
    const day = dubaiFmt.format(new Date());
    if (!approval && !triggered && (safeStorageGet(key) === day || visits.get(key) === day)) {
      return;
    }

    const node = document.createElement("canvas");
    node.setAttribute("aria-hidden", "true");
    node.dataset.festivalDecoration = approval ? "new-year-confetti" : "new-year-fireworks";
    node.className = "pointer-events-none fixed inset-0 z-20 h-full w-full print:hidden";
    const ctx = node.getContext("2d");
    if (!ctx) return;

    const isLong = isLongShowRef.current && triggered && !approval;
    const duration = approval ? 800 : isLong ? 6000 : 2500;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    const gold = "#B8862B";
    const brightGold = "#E0B040";
    const cream = "#FFF8DC";
    const navy = "#282C52";

    const confetti = approval
      ? Array.from({ length: 24 }, (_, i) => {
          const angle = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.25;
          const speed = 70 + Math.random() * 110;
          return {
            x: approval.x,
            y: approval.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 60,
            rot: Math.random() * Math.PI,
            color: [gold, brightGold, cream, navy][i % 4],
          };
        })
      : [];

    const radius = Math.min(145, width * 0.19, height * 0.2);
    const centers = isLong
      ? [
          [width * 0.28, height * 0.3, 0],
          [width * 0.72, height * 0.28, 700],
          [width * 0.5, height * 0.22, 1600],
          [width * 0.35, height * 0.34, 2800],
          [width * 0.68, height * 0.26, 3900],
        ]
      : [
          [width * 0.36, height * 0.29, 0],
          [width * 0.82, height * 0.35, 440],
          [width * 0.59, height * 0.24, 1060],
        ];
    const rays = Array.from({ length: 32 }, (_, i) => {
      const angle = (2 * Math.PI * i) / 32;
      const speed = radius * (0.55 + Math.random() * 0.45);
      return { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed };
    });

    let start: number | undefined;
    let last = -Infinity;
    let frame = 0;
    const clear = () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVis);
      node.remove();
    };

    const draw = (now: number) => {
      if (document.hidden) return;
      if (start === undefined) {
        if (!approval && !triggered) {
          visits.set(key, day);
          safeStorageSet(key, day);
        }
        start = now;
        node.width = Math.floor(width * ratio);
        node.height = Math.floor(height * ratio);
        ctx.scale(ratio, ratio);
        ctx.lineCap = "round";
        document.body.appendChild(node);
      }
      const elapsed = now - start;
      if (elapsed >= duration) return clear();
      frame = requestAnimationFrame(draw);
      if (now - last < 1000 / 30) return;
      last = now;
      ctx.clearRect(0, 0, width, height);

      if (approval) {
        const t = elapsed / duration;
        ctx.globalAlpha = Math.max(0, 1 - t);
        for (const p of confetti) {
          const px = p.x + p.vx * t;
          const py = p.y + p.vy * t + 160 * t * t;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(p.rot + t * 5);
          ctx.fillStyle = p.color;
          ctx.fillRect(-3.5, -2, 7, 4);
          ctx.restore();
        }
        return;
      }

      for (const [cx, cy, delay] of centers) {
        const t = (elapsed - delay) / 1440;
        if (t < 0 || t >= 1) continue;
        const dist = 1 - (1 - t) ** 3;
        const fall = radius * t * t * 0.55;
        ctx.globalAlpha = (1 - t * t) * 0.9;
        rays.forEach(({ x, y }, i) => {
          ctx.strokeStyle = i % 4 === 0 ? cream : brightGold;
          ctx.lineWidth = 2.5 - t * 1.5;
          const tail = Math.max(0, dist - 0.18 * (1 - t));
          ctx.beginPath();
          ctx.moveTo(cx + x * tail, cy + y * tail + fall);
          ctx.lineTo(cx + x * dist, cy + y * dist + fall);
          ctx.stroke();
        });
      }
    };

    const onVis = () => {
      if (document.hidden) cancelAnimationFrame(frame);
      else frame = requestAnimationFrame(draw);
    };
    document.addEventListener("visibilitychange", onVis);
    frame = requestAnimationFrame(draw);
    return clear;
  }, [home, userId, burstTick, burstOrigin, effectiveMotion, showTrigger]);

  // Persistent drifting gold sparkles on home (12 desktop, 6 mobile, paused when hidden)
  useEffect(() => {
    if (!home || effectiveMotion !== "on" || !snowEnabled) return;
    const node = document.createElement("canvas");
    node.setAttribute("aria-hidden", "true");
    node.dataset.festivalDecoration = "new-year-sparkles";
    node.className = "pointer-events-none fixed inset-0 z-10 h-full w-full print:hidden";
    const ctx = node.getContext("2d");
    if (!ctx) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    node.width = Math.floor(width * ratio);
    node.height = Math.floor(height * ratio);
    ctx.scale(ratio, ratio);
    document.body.appendChild(node);

    const sprite = document.createElement("canvas");
    sprite.width = 48;
    sprite.height = 48;
    const sCtx = sprite.getContext("2d");
    const img = new Image();
    img.src = document.documentElement.classList.contains("dark")
      ? "/images/illustrations/new-year/sparkle-dark.svg"
      : "/images/illustrations/new-year/sparkle-light.svg";
    let spriteReady = false;
    img.onload = () => {
      if (sCtx) {
        sCtx.drawImage(img, 0, 0, 48, 48);
        spriteReady = true;
      }
    };

    const maxCount = width < 600 ? 6 : 12;
    const flakes = Array.from({ length: maxCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: 10 + Math.random() * 10,
      vy: 0.18 + Math.random() * 0.25,
      vx: (Math.random() - 0.5) * 0.2,
      alpha: 0.35 + Math.random() * 0.45,
    }));

    let frame = 0;
    let last = -Infinity;
    const tick = (now: number) => {
      if (document.hidden) return;
      frame = requestAnimationFrame(tick);
      if (now - last < 1000 / 30) return;
      last = now;
      ctx.clearRect(0, 0, width, height);
      if (!spriteReady) return;
      for (const f of flakes) {
        f.y += f.vy;
        f.x += f.vx;
        if (f.y > height + 24) f.y = -24;
        if (f.x > width + 24) f.x = -24;
        if (f.x < -24) f.x = width + 24;
        ctx.globalAlpha = f.alpha;
        ctx.drawImage(sprite, f.x, f.y, f.size, f.size);
      }
    };
    const onVis = () => {
      if (document.hidden) cancelAnimationFrame(frame);
      else frame = requestAnimationFrame(tick);
    };
    document.addEventListener("visibilitychange", onVis);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVis);
      node.remove();
    };
  }, [home, effectiveMotion, snowEnabled]);

  return null;
}

const theme: FestivalThemeModule = {
  Lights: NewYearFuse,
  HomeCard: NewYearCard,
  ApproveBurst: NewYearCanvas,
  HomeSnow: () => null,
  AvatarHat: () => (
    <img
      src="/images/illustrations/new-year/party-hat.svg"
      alt=""
      aria-hidden="true"
      data-festival-decoration="new-year-party-hat"
      className="pointer-events-none absolute -top-3.5 -right-1.5 size-6 rotate-12 print:hidden"
    />
  ),
  LoginScene: ({ festival }) => (
    <>
      <div
        data-festival-decoration="new-year-login"
        className="pointer-events-none fixed top-5 left-6 z-30 flex items-center gap-2 text-sm font-semibold text-white sm:left-10 dark:text-foreground print:hidden"
      >
        <img
          src="/images/illustrations/new-year/party-hat.svg"
          alt=""
          aria-hidden="true"
          className="size-6 shrink-0"
        />
        <span>{festival.greeting}</span>
      </div>
      <img
        src="/images/illustrations/new-year/login-skyline.svg"
        alt=""
        aria-hidden="true"
        data-festival-decoration="new-year-login-skyline"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-0 h-28 w-full object-cover object-bottom text-foreground/20 print:hidden"
      />
    </>
  ),
  hasSnow: true,
};

export default theme;
