"use client";

import { cn } from "./utils";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type ComponentProps, type RefObject, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { type OrbState, ThinkingOrb } from "thinking-orbs";


export const AI_ORB_STATES = ["idle", "listening", "thinking", "reasoning", "tool-call", "tool-result", "streaming", "waiting-approval", "error", "done"] as const;
export type AiOrbState = (typeof AI_ORB_STATES)[number];
export type AiOrbTone = "muted" | "primary" | "attention" | "critical";

type OrbVisual = { orb: OrbState; tone: AiOrbTone; speed: number; paused: boolean; settles: boolean };
const CALM = 0.6;
const VISUALS: Record<AiOrbState, OrbVisual> = {
  done: { orb: "breathing", paused: false, settles: true, speed: CALM, tone: "primary" },
  error: { orb: "breathing", paused: true, settles: false, speed: 1, tone: "critical" },
  idle: { orb: "breathing", paused: false, settles: true, speed: CALM, tone: "muted" },
  listening: { orb: "listening", paused: false, settles: true, speed: 1, tone: "primary" },
  reasoning: { orb: "solving", paused: false, settles: false, speed: 1, tone: "primary" },
  streaming: { orb: "composing", paused: false, settles: false, speed: 1, tone: "primary" },
  thinking: { orb: "working", paused: false, settles: false, speed: 1, tone: "primary" },
  "tool-call": { orb: "searching", paused: false, settles: false, speed: 1, tone: "primary" },
  "tool-result": { orb: "connecting", paused: false, settles: false, speed: 1, tone: "primary" },
  "waiting-approval": { orb: "shaping", paused: false, settles: true, speed: 0.8, tone: "attention" },
};
const TONE_TOKENS: Record<AiOrbTone, readonly string[]> = {
  attention: ["--color-warning", "--color-chart-5", "--chart-5"],
  critical: ["--color-destructive", "--destructive"],
  muted: ["--color-muted-foreground", "--muted-foreground"],
  primary: ["--color-primary", "--primary"],
};
export const AI_ORB_LABELS: Record<AiOrbState, string> = {
  done: "Assistant has finished",
  error: "Assistant ran into an error",
  idle: "Assistant is ready",
  listening: "Assistant is listening",
  reasoning: "Assistant is reasoning",
  streaming: "Assistant is writing the answer",
  thinking: "Assistant is thinking",
  "tool-call": "Assistant is using a tool",
  "tool-result": "Assistant is reading tool results",
  "waiting-approval": "Assistant is waiting for your answer",
};
export type AgentActivity = "reasoning" | "tool-call" | "tool-result" | "text" | "question";
const LIVE_STATE: Record<AgentActivity, AiOrbState> = {
  question: "waiting-approval", reasoning: "reasoning", text: "streaming",
  "tool-call": "tool-call", "tool-result": "tool-result",
};
export function orbStateFor({ status, activity, hasDraft = false, hasAnswered = false }: {
  status: "ready" | "submitted" | "streaming" | "error";
  activity?: AgentActivity;
  hasDraft?: boolean;
  hasAnswered?: boolean;
}): AiOrbState {
  if (status === "error") return "error";
  if (status === "submitted") return "thinking";
  if (status === "streaming") return activity ? LIVE_STATE[activity] : "thinking";
  if (activity === "question") return "waiting-approval";
  if (hasDraft) return "listening";
  return hasAnswered ? "done" : "idle";
}

function subscribeTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["class", "style", "data-theme"], attributes: true });
  const scheme = window.matchMedia("(prefers-color-scheme: dark)");
  scheme.addEventListener("change", onChange);
  return () => {
    observer.disconnect();
    scheme.removeEventListener("change", onChange);
  };
}
let painter: CanvasRenderingContext2D | null | undefined;
function resolveTokens(tokens: readonly string[], host: HTMLElement): string | undefined {
  const probe = document.createElement("span");
  probe.style.display = "none";
  probe.style.color = tokens.reduceRight((fallback, token) => `var(${token}, ${fallback})`, "transparent");
  host.append(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  if (painter === undefined) {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    painter = canvas.getContext("2d", { willReadFrequently: true });
  }
  if (!(painter && computed)) return;
  painter.clearRect(0, 0, 1, 1);
  painter.fillStyle = "transparent";
  painter.fillStyle = computed;
  painter.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = painter.getImageData(0, 0, 1, 1).data;
  if (!a) return;
  return `#${[r, g, b].map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}
function useOrbColor(host: RefObject<HTMLElement | null>, tone: AiOrbTone, override?: string) {
  const [color, setColor] = useState<string>();
  const read = useCallback(() => {
    if (host.current) setColor(resolveTokens(override ? [override] : TONE_TOKENS[tone], host.current));
  }, [host, override, tone]);
  useEffect(() => {
    read();
    return subscribeTheme(read);
  }, [read]);
  return color;
}
const noop = () => () => undefined;
const SIZE = {
  lg: { box: "size-16", dot: 1, px: 64 },
  md: { box: "size-8", dot: 1.15, px: 32 },
  sm: { box: "size-5", dot: 1.3, px: 20 },
} as const;
export type AiOrbProps = Omit<ComponentProps<"span">, "aria-hidden" | "aria-label" | "children" | "role"> & {
  state: AiOrbState;
  size?: keyof typeof SIZE;
  label?: string;
  decorative?: boolean;
  colorToken?: string;
  settleMs?: number;
  paused?: boolean;
};
function useSettled(state: AiOrbState, settles: boolean, settleMs: number) {
  const [settledState, setSettledState] = useState<AiOrbState | null>(null);
  useEffect(() => {
    setSettledState(null);
    if (!settles) return;
    const timer = setTimeout(() => setSettledState(state), settleMs);
    return () => clearTimeout(timer);
  }, [settleMs, settles, state]);
  return settles && settledState === state;
}
export function AiOrb({ state, size = "lg", label, decorative = false, colorToken, settleMs = 5000, paused = false, className, ...rest }: AiOrbProps) {
  const visual = VISUALS[state];
  const reduced = useReducedMotion() ?? false;
  const settled = useSettled(state, visual.settles, settleMs);
  const host = useRef<HTMLSpanElement>(null);
  const color = useOrbColor(host, visual.tone, colorToken);
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const preset = SIZE[size];
  const a11y = decorative ? { "aria-hidden": true as const } : { "aria-label": label ?? AI_ORB_LABELS[state], role: "img" };

  return (
    <span {...rest} {...a11y} className={cn("relative inline-block shrink-0", preset.box, className)} data-orb={visual.orb} data-slot="ai-orb" data-state={state} ref={host}>
      {mounted ? (
        <AnimatePresence initial={false}>
          {!reduced && (
            <motion.span
              key={`pulse-${state}`}
              initial={{ opacity: 0.45, scale: 0.85 }}
              animate={{ opacity: 0, scale: 1.35 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="pointer-events-none absolute inset-0 rounded-full border"
              style={{ borderColor: color ?? "currentColor" }}
              aria-hidden="true"
            />
          )}
          <motion.span
            key={state}
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.88, filter: "blur(2px)" }}
            animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 1.08, filter: "blur(2px)" }}
            transition={reduced ? { duration: 0 } : { duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 flex items-center justify-center"
          >
            <ThinkingOrb aria-hidden color={color} dotSize={preset.dot} paused={paused || visual.paused || reduced || settled} size={preset.px} speed={visual.speed} state={visual.orb} />
          </motion.span>
        </AnimatePresence>
      ) : null}
    </span>
  );
}
export default AiOrb;
