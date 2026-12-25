"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { safeStorageGet, safeStorageSet, type FestivalSlotProps, type FestivalThemeModule } from "@/lib/festival/types";
import { FestivalLights } from "./lights";

const bulbs = ["var(--fest-gold)", "var(--fest-hat-trim)"];
const dubai = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Dubai", year: "numeric", month: "2-digit", day: "2-digit",
});

function greetingTime() {
  const now = new Date();
  const day = dubai.format(now);
  const year = Number(day.slice(0, 4));
  if (!day.endsWith("12-31")) return { year, hours: 0 };
  const midnight = Date.parse(`${year + 1}-01-01T00:00:00+04:00`);
  return { year: year + 1, hours: Math.ceil((midnight - now.getTime()) / 3600000) };
}

function Starburst() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="pointer-events-none size-11 shrink-0" fill="var(--fest-gold)">
      {Array.from({ length: 12 }, (_, i) => (
        <g key={i} transform={`rotate(${i * 30} 24 24)`}>
          <path d={i % 2 ? "M24 18 22.6 9 25.4 9Z" : "M24 18 22.8 4 25.2 4Z"} />
          {i % 2 === 1 && <circle cx="24" cy="4" r="1.6" />}
        </g>
      ))}
      <path d="M24 18 25.6 22.4 30 24 25.6 25.6 24 30 22.4 25.6 18 24 22.4 22.4Z" />
    </svg>
  );
}

function Greeting({ firstName, cardDismissed, onDismissCard, festival }: FestivalSlotProps) {
  const [{ year, hours }, setTime] = useState(greetingTime);
  useEffect(() => {
    if (!hours || cardDismissed) return;
    const timer = window.setTimeout(() => setTime(greetingTime()), 3600000 - Date.now() % 3600000);
    return () => clearTimeout(timer);
  }, [hours, cardDismissed]);
  if (cardDismissed) return null;
  return (
    <div data-festival-decoration="new-year-card" className="relative z-10 mx-auto w-full px-4 sm:px-6 print:hidden">
      <div className="flex min-h-[76px] items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-xs">
        <Starburst />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-base font-semibold wrap-anywhere sm:text-lg">
            {festival.greeting}, <span>{firstName}</span>.
          </h2>
          <p className="text-sm text-muted-foreground">
            Welcome to {year}.{hours > 0 && <span className="ms-2 inline-block font-medium text-foreground">{hours} {hours === 1 ? "hour" : "hours"} to {year}</span>}
          </p>
        </div>
        <button type="button" aria-label="Dismiss seasonal greeting" onClick={onDismissCard}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

const visits = new Map<string, string>();

// Home fireworks and approval sparks share one short-lived canvas.
function Sparks({ userId, burstTick, burstOrigin }: FestivalSlotProps) {
  const home = usePathname() === "/app";
  const lastBurst = useRef(burstTick);
  useEffect(() => {
    if (!userId) return;
    const approval = burstTick !== lastBurst.current && burstOrigin;
    lastBurst.current = burstTick;
    if (!approval && !home) return;
    const key = "oms_festival_fireworks:" + userId;
    const day = dubai.format(new Date());
    if (!approval && (safeStorageGet(key) === day || visits.get(key) === day)) return;
    const node = document.createElement("canvas");
    node.setAttribute("aria-hidden", "true");
    node.dataset.festivalDecoration = "new-year-sparks";
    node.className = "pointer-events-none fixed inset-0 z-20 h-full w-full print:hidden";
    const ctx = node.getContext("2d");
    if (!ctx) return;
    const style = getComputedStyle(document.documentElement);
    const gold = style.getPropertyValue("--fest-gold").trim();
    const white = style.getPropertyValue("--fest-hat-trim").trim();
    const duration = approval ? 800 : 2500;
    const width = window.innerWidth, height = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio, 2);
    const radius = approval ? 64 : Math.min(145, width * 0.19, height * 0.2);
    const centers = approval ? [[approval.x, approval.y, 0]] : [
      [width * 0.36, height * 0.29, 0],
      [width * 0.82, height * 0.35, 440],
      [width * 0.59, height * 0.24, 1060],
    ];
    const count = approval ? 18 : 36;
    const rays = Array.from({ length: count }, (_, i) => {
      const angle = 2 * Math.PI * i / count;
      const speed = radius * (0.55 + Math.random() * 0.45);
      return { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed };
    });
    let start: number | undefined;
    let last = -Infinity;
    let frame = 0;
    const clear = () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", visibility);
      node.remove();
    };
    function drawFireworks(now: number) {
      if (!ctx || document.hidden) return;
      if (start === undefined) {
        if (!approval) {
          if (safeStorageGet(key) === day || visits.get(key) === day) return clear();
          visits.set(key, day);
          safeStorageSet(key, day);
        }
        start = now;
        node.width = width * ratio;
        node.height = height * ratio;
        ctx.scale(ratio, ratio);
        ctx.lineCap = "round";
        document.body.appendChild(node);
      }
      const elapsed = now - start;
      if (elapsed >= duration) return clear();
      frame = requestAnimationFrame(drawFireworks);
      if (now - last < 1000 / 30) return;
      last = now;
      ctx.clearRect(0, 0, width, height);
      for (const [cx, cy, delay] of centers) {
        const t = (elapsed - delay) / (approval ? duration : 1440);
        if (t < 0 || t >= 1) continue;
        const distance = 1 - (1 - t) ** 3;
        const fall = radius * t * t * 0.55;
        ctx.globalAlpha = (1 - t * t) * 0.9;
        rays.forEach(({ x, y }, i) => {
          ctx.strokeStyle = !approval && i % 4 === 0 ? white : gold;
          ctx.lineWidth = 2.6 - t * 1.6;
          const tail = Math.max(0, distance - 0.18 * (1 - t));
          ctx.beginPath();
          ctx.moveTo(cx + x * tail, cy + y * tail + fall);
          ctx.lineTo(cx + x * distance, cy + y * distance + fall);
          ctx.stroke();
        });
      }
    }
    const visibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(frame);
        node.hidden = true;
      } else {
        node.hidden = start === undefined;
        frame = requestAnimationFrame(drawFireworks);
      }
    };
    document.addEventListener("visibilitychange", visibility);
    frame = requestAnimationFrame(drawFireworks);
    return clear;
  }, [home, userId, burstTick, burstOrigin]);
  return null;
}

const theme: FestivalThemeModule = {
  Lights: ({ motion }) => <FestivalLights motion={motion} bulbs={bulbs} name="new-year-lights" />,
  HomeCard: Greeting,
  ApproveBurst: Sparks,
  HomeSnow: () => null,
  AvatarHat: () => null,
  LoginScene: ({ festival }) => (
    <div data-festival-decoration="new-year-login" className="pointer-events-none mt-3 flex items-center justify-center gap-2 text-internal-nav-foreground dark:text-foreground print:hidden">
      <Starburst /> {festival.greeting}
    </div>
  ),
  hasSnow: false,
};
export default theme;
