"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Lock, Minus, Plus, RotateCcw, Scale, Unlock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { applyLineWeights, readApiError, saveLineWeights } from "@/lib/request-flow/api";
import type { LineScoring, ValidationItem } from "@/lib/request-flow/types";
import { cn } from "@/lib/utils";
import styles from "./ScoringWeights.module.css";

type ScoringActions = {
  requestId: string;
  lineId: string;
  issues: ValidationItem[];
  onBusy: (busy: boolean) => void;
  onSaved: (scoring: LineScoring) => void;
  onDraftTotalChange?: (totalPct: number) => void;
};

const MAX_DEVIATION = 5;
const STEP_INCREMENT = 0.5;

const PILLAR_PALETTE = [
  { dot: "bg-[#4AB7B6]", stroke: "#4AB7B6" },
  { dot: "bg-[#262C50] dark:bg-[#9292D1]", stroke: "#262C50" },
  { dot: "bg-[#7474C1]", stroke: "#7474C1" },
  { dot: "bg-[#2E7D32] dark:bg-[#79d99d]", stroke: "#2E7D32" },
  { dot: "bg-[#ED6C02] dark:bg-[#ffbf69]", stroke: "#ED6C02" },
  { dot: "bg-[#2B7FFF] dark:bg-[#6bd4d3]", stroke: "#2B7FFF" },
];

export function WeightReason({ value, reason, label }: { value: number | null; reason: string | null; label: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  if (!reason) return <>{value ?? "—"}</>;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="ghost" aria-label={`FLEXIS reason for ${label}: ${value ?? "No weight"}`} aria-describedby={open ? id : undefined}
          onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) setOpen(true); }}
          onBlur={() => setOpen(false)} onClick={(event) => { event.preventDefault(); setOpen(true); }} className="min-h-11 min-w-11 px-2 underline decoration-dotted underline-offset-4">
          {value ?? "—"}
        </Button>
      </PopoverTrigger>
      <PopoverContent id={id} role="tooltip" className="max-w-[calc(100vw-2rem)] text-sm" onOpenAutoFocus={(event) => event.preventDefault()} onCloseAutoFocus={(event) => event.preventDefault()}>
        {reason}
      </PopoverContent>
    </Popover>
  );
}

const PILLAR_BAR_COLORS = [
  'bg-primary',
  'bg-secondary dark:bg-secondary-light',
  'bg-accent',
  'bg-emerald-600 dark:bg-emerald-400',
  'bg-amber-500 dark:bg-amber-400',
  'bg-sky-600 dark:bg-sky-400',
];

export function ScoringWeights({ scoring, role, onEdit, review = false }: {
  scoring: LineScoring;
  role?: string | null;
  onEdit?: () => void;
  review?: boolean;
}) {
  const heading = useId();
  return (
    <section aria-labelledby={heading} className="min-w-0 space-y-3 rounded-xl border border-border bg-card p-3 sm:p-4" data-testid="scoring-weights">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h3 id={heading} className="font-semibold">Scoring weights</h3>{role && <p className="text-sm text-muted-foreground">{role}</p>}</div>
        {onEdit && <Button variant="link" className="min-h-11" onClick={onEdit}>Edit in Brain</Button>}
      </div>
      {scoring.pillars.length > 0 && (
        <div className="space-y-1.5" aria-hidden="true">
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
            {scoring.pillars.map((pillar, index) => (
              <div
                key={pillar.pillarCode}
                className={`${PILLAR_BAR_COLORS[index % PILLAR_BAR_COLORS.length]} h-full transition-[width] duration-200`}
                style={{ width: `${Math.max(0, pillar.weightPct)}%` }}
                title={`${pillar.pillarName}: ${pillar.weightPct}%`}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
            {scoring.pillars.map((pillar, index) => (
              <span key={pillar.pillarCode} className="inline-flex items-center gap-1.5">
                <span className={`size-2 rounded-xs ${PILLAR_BAR_COLORS[index % PILLAR_BAR_COLORS.length]}`} />
                <span className="truncate max-w-28">{pillar.pillarName}</span>
                <span className="font-semibold tabular-nums text-foreground">{pillar.weightPct}%</span>
              </span>
            ))}
          </div>
        </div>
      )}
      {scoring.pillars.length ? (
        <div className={review ? styles.comparison : "overflow-x-auto"} role="region" aria-label="Pillar weights" tabIndex={review ? undefined : 0}>
          <table role="table" className={`w-full text-left text-sm ${review ? "" : "min-w-72"}`}>
            <thead role="rowgroup" className="border-b text-muted-foreground">
              <tr role="row">
                <th role="columnheader" scope="col" className="p-2">Pillar</th>
                <th role="columnheader" scope="col" className="p-2">Job family</th>
                <th role="columnheader" scope="col" className={review ? "bg-primary-tint p-2 text-foreground" : "p-2"}>FLEXIS</th>
                <th role="columnheader" scope="col" className="p-2">Requested</th>
              </tr>
            </thead>
            <tbody role="rowgroup" className="divide-y divide-border">
              {scoring.pillars.map((pillar) => (
                <tr role="row" key={pillar.pillarCode}>
                  <th role="rowheader" scope="row" className="p-2 font-medium [overflow-wrap:anywhere]">{pillar.pillarName}</th>
                  <td role="cell" className="p-2 tabular-nums">
                    {review && <span aria-hidden="true" className={styles.mobileLabel}>Job family</span>}
                    <span className={styles.value}>{pillar.familyWeight}</span>
                  </td>
                  <td role="cell" className={review && pillar.flexisWeight != null ? "bg-primary-tint p-2 font-semibold tabular-nums [&_button]:font-semibold" : "p-2"}>
                    {review && <span aria-hidden="true" className={styles.mobileLabel}>FLEXIS</span>}
                    <span className={styles.value}><WeightReason label={pillar.pillarName} reason={pillar.flexisReason} value={pillar.flexisWeight} /></span>
                  </td>
                  <td role="cell" className={`p-2 tabular-nums ${pillar.weightPct !== pillar.familyWeight ? "font-bold" : ""}`}>
                    {review && <span aria-hidden="true" className={styles.mobileLabel}>Requested</span>}
                    <span className={styles.value}>{pillar.weightPct}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="text-sm text-muted-foreground">Scoring weights aren’t set up for this job family yet.</p>}
      <p className="text-sm tabular-nums">Total {scoring.totalPct}%{!review && scoring.overallPassMark != null && ` · Overall pass mark: ${scoring.overallPassMark}`}</p>
    </section>
  );
}

/** SVG donut chart showing live pillar weight distribution and any excess/shortfall vs 100%. */
function ScoringDonutChart({
  pillars,
  values,
  total,
  delta,
}: {
  pillars: LineScoring["pillars"];
  values: Record<string, number>;
  total: number;
  delta: number;
}) {
  const radius = 64;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * radius;
  const isBalanced = Math.abs(total - 100) < 0.01;
  const isOver = total > 100;
  const scaleDenominator = isOver ? total : 100;

  const segments = pillars.reduce<
    Array<{
      code: string;
      name: string;
      value: number;
      segmentLength: number;
      offset: number;
      palette: (typeof PILLAR_PALETTE)[number];
    }>
  >((acc, pillar, index) => {
    const value = Math.max(0, values[pillar.pillarCode] ?? pillar.weightPct);
    const segmentLength = (value / Math.max(1, scaleDenominator)) * circumference;
    const prevEnd = acc.length > 0 ? acc[acc.length - 1].segmentLength - acc[acc.length - 1].offset : 0;
    acc.push({
      code: pillar.pillarCode,
      name: pillar.pillarName,
      value,
      segmentLength,
      offset: -prevEnd,
      palette: PILLAR_PALETTE[index % PILLAR_PALETTE.length],
    });
    return acc;
  }, []);

  const excessLength = isOver ? ((total - 100) / total) * circumference : 0;

  return (
    <div className="flex flex-col justify-between gap-4 rounded-xl border border-border/80 bg-muted/20 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-foreground">Weight distribution</span>
        <span
          className={cn(
            "text-xs font-medium",
            isBalanced
              ? "text-muted-foreground"
              : isOver
                ? "text-destructive"
                : "text-amber-600 dark:text-amber-400",
          )}
        >
          {isBalanced
            ? "100% balanced"
            : isOver
              ? `+${delta}% over 100%`
              : `-${delta}% below 100%`}
        </span>
      </div>

      <div className="relative mx-auto flex size-44 items-center justify-center">
        <svg
          viewBox="0 0 180 180"
          className="size-full -rotate-90"
          role="img"
          aria-label={`Scoring weight distribution donut chart totaling ${total}%`}
        >
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-muted/70"
          />
          {segments.map((segment) => (
            <circle
              key={segment.code}
              cx="90"
              cy="90"
              r={radius}
              fill="none"
              stroke={segment.palette.stroke}
              strokeWidth={strokeWidth}
              strokeDasharray={`${segment.segmentLength} ${circumference}`}
              strokeDashoffset={segment.offset}
              className="transition-[stroke-dasharray,stroke-dashoffset] duration-200"
            />
          ))}
          {isOver && (
            <circle
              cx="90"
              cy="90"
              r={radius + strokeWidth / 2 + 4}
              fill="none"
              stroke="currentColor"
              strokeWidth={3}
              strokeDasharray={`${excessLength} ${2 * Math.PI * (radius + strokeWidth / 2 + 4)}`}
              className="text-destructive"
            />
          )}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span
            className={cn(
              "text-2xl font-bold tabular-nums leading-none",
              isBalanced ? "text-foreground" : "text-destructive",
            )}
          >
            {total}%
          </span>
          <span className="mt-1 text-[11px] font-medium text-muted-foreground">
            {isBalanced ? "Total weight" : isOver ? `Over by ${delta}%` : `Need +${delta}%`}
          </span>
        </div>
      </div>

      <ul className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-x-4 gap-y-2 text-xs">
        {segments.map((segment) => (
          <li key={segment.code} className="flex min-w-0 items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-1.5">
              <span className={cn("size-2.5 shrink-0 rounded-xs", segment.palette.dot)} aria-hidden="true" />
              <span className="truncate text-muted-foreground">{segment.name}</span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums text-foreground">{segment.value}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BrainScoringWeights({ scoring, role, actions }: { scoring: LineScoring; role?: string | null; actions: ScoringActions }) {
  const id = useId();
  const [values, setValues] = useState<Record<string, number>>({});
  const [lockedCodes, setLockedCodes] = useState<Record<string, boolean>>({});
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const latest = useRef<Record<string, number>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragging = useRef(false);
  const mounted = useRef(false);
  const saving = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; if (timer.current) clearTimeout(timer.current); };
  }, []);

  async function persist(request: () => Promise<LineScoring>) {
    if (saving.current) return;
    saving.current = true;
    setPending(true);
    setError("");
    actions.onBusy(true);
    try {
      const result = await request();
      if (!mounted.current) return;
      latest.current = {};
      setValues({});
      actions.onDraftTotalChange?.(result.totalPct);
      actions.onSaved(result);
      actions.onBusy(false);
    } catch (error) {
      if (mounted.current) {
        setError(readApiError(error).message ?? "Could not save weights.");
        actions.onBusy(false);
      }
    } finally {
      saving.current = false;
      if (mounted.current) setPending(false);
    }
  }

  function cancelTimer() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }

  function schedule() {
    cancelTimer();
    if (!Object.keys(latest.current).length) return;
    const weights = scoring.pillars.map(({ pillarCode, weightPct }) => ({
      pillarCode,
      weightPct: latest.current[pillarCode] ?? weightPct,
    }));
    timer.current = setTimeout(() => void persist(() => saveLineWeights(actions.requestId, actions.lineId, weights)), 350);
  }

  function change(code: string, value: number) {
    const next = { ...latest.current, [code]: value };
    latest.current = next;
    setValues(next);
    const nextTotal = Number(
      scoring.pillars.reduce((sum, pillar) => sum + (next[pillar.pillarCode] ?? pillar.weightPct), 0).toFixed(1),
    );
    actions.onDraftTotalChange?.(nextTotal);
    actions.onBusy(true);
    if (!dragging.current) schedule();
  }

  const total = Object.keys(values).length
    ? Number(scoring.pillars.reduce((sum, pillar) => sum + (values[pillar.pillarCode] ?? pillar.weightPct), 0).toFixed(1))
    : scoring.totalPct;
  const delta = Number(Math.abs(total - 100).toFixed(1));
  const isBalanced = Math.abs(total - 100) < 0.01;
  const serverIssues = actions.issues.filter(
    ({ question, code }) => question === "scoring" || code.startsWith("WEIGHT") || code === "JOB_FAMILY_WEIGHTS_NOT_SET",
  );

  return (
    <section tabIndex={-1} aria-labelledby={id} className="min-w-0 space-y-4" data-testid="brain-scoring-weights">
      <div className="sr-only">
        <h2 id={id}>Scoring weights (KSCR)</h2>
      </div>
      {role && <p className="text-sm font-medium text-muted-foreground">{role}</p>}

      {scoring.state === "FAMILY_NOT_SET" ? (
        <p role="status" className="text-sm">Scoring weights aren’t set up for this job family yet. HR has been told.</p>
      ) : (
        <>
          {scoring.state === "FAMILY_CHANGED" && (
            <p role="status" className="text-sm">HR changed the job family’s weights. Check yours before continuing.</p>
          )}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(17rem,0.95fr)] lg:items-stretch">
            {/* Left: 2-column pillar cards with -0.5/+0.5 steppers and range sliders (±5 max from default) */}
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-border/80 bg-muted/20 p-3 sm:grid-cols-2">
              {scoring.pillars.map((pillar, index) => {
                const field = `${id}-${pillar.pillarCode}`;
                const value = values[pillar.pillarCode] ?? pillar.weightPct;
                const isLocked = Boolean(lockedCodes[pillar.pillarCode]);
                const palette = PILLAR_PALETTE[index % PILLAR_PALETTE.length];

                const minAllowed = Number(Math.max(0, pillar.min, pillar.familyWeight - MAX_DEVIATION).toFixed(1));
                const maxAllowed = Number(Math.min(100, pillar.max, pillar.familyWeight + MAX_DEVIATION).toFixed(1));
                const stepSize = pillar.step > 0 ? pillar.step : STEP_INCREMENT;
                const clickStep = STEP_INCREMENT;
                const nativeStep =
                  Math.abs((pillar.familyWeight - minAllowed) / clickStep - Math.round((pillar.familyWeight - minAllowed) / clickStep)) < 0.00001;

                const snap = (next: number) => {
                  const lower = Math.ceil((minAllowed - pillar.familyWeight) / clickStep - 0.00001);
                  const upper = Math.floor((maxAllowed - pillar.familyWeight) / clickStep + 0.00001);
                  const offset = Math.min(upper, Math.max(lower, Math.round((next - pillar.familyWeight) / clickStep)));
                  return Number((pillar.familyWeight + offset * clickStep).toFixed(1));
                };

                const position = (number: number) =>
                  `${((number - minAllowed) / (maxAllowed - minAllowed || 1)) * 100}%`;

                const diffFromDefault = Number((value - pillar.familyWeight).toFixed(1));

                return (
                  <div
                    key={pillar.pillarCode}
                    className={cn(
                      "flex min-w-0 flex-col justify-between gap-2.5 rounded-xl border bg-card p-3.5 transition-colors",
                      isLocked ? "border-border/70 bg-muted/30" : "border-border",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor={field} className="flex min-w-0 items-center gap-2 text-xs font-semibold text-foreground">
                        <span className={cn("size-2.5 shrink-0 rounded-full", palette.dot)} aria-hidden="true" />
                        <span className="truncate">{pillar.pillarName}</span>
                      </label>
                      <button
                        type="button"
                        aria-pressed={isLocked}
                        aria-label={isLocked ? `Unlock ${pillar.pillarName}` : `Lock ${pillar.pillarName}`}
                        onClick={() => setLockedCodes((prev) => ({ ...prev, [pillar.pillarCode]: !prev[pillar.pillarCode] }))}
                        className="inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-border/80 bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                      >
                        {isLocked ? <Lock className="size-3.5" aria-hidden="true" /> : <Unlock className="size-3.5" aria-hidden="true" />}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 rounded-lg border border-border/80 bg-muted/40 px-2 py-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label={`Decrease ${pillar.pillarName} by 0.5`}
                        disabled={pending || isLocked || value <= minAllowed}
                        onClick={() => change(pillar.pillarCode, snap(value - clickStep))}
                        className="size-8 rounded-md bg-card"
                      >
                        <Minus className="size-3.5" aria-hidden="true" />
                      </Button>
                      <output
                        htmlFor={field}
                        className="text-base font-bold tabular-nums text-foreground"
                      >
                        {value}
                        <span className="text-xs font-medium text-muted-foreground">%</span>
                      </output>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label={`Increase ${pillar.pillarName} by 0.5`}
                        disabled={pending || isLocked || value >= maxAllowed}
                        onClick={() => change(pillar.pillarCode, snap(value + clickStep))}
                        className="size-8 rounded-md bg-card"
                      >
                        <Plus className="size-3.5" aria-hidden="true" />
                      </Button>
                    </div>

                    <div className="relative flex items-center">
                      <input
                        id={field}
                        className="h-7 w-full accent-accent-dark cursor-pointer disabled:cursor-not-allowed"
                        type="range"
                        min={minAllowed}
                        max={maxAllowed}
                        step={nativeStep ? clickStep : "any"}
                        value={value}
                        disabled={isLocked}
                        aria-valuetext={`${value}, job family ${pillar.familyWeight}`}
                        aria-describedby={`${field}-limits`}
                        aria-disabled={pending || isLocked || undefined}
                        onPointerDown={(event) => {
                          if (saving.current || isLocked) { event.preventDefault(); return; }
                          dragging.current = true;
                          cancelTimer();
                        }}
                        onPointerUp={() => { dragging.current = false; schedule(); }}
                        onPointerCancel={() => { dragging.current = false; schedule(); }}
                        onBlur={() => { dragging.current = false; if (!saving.current) schedule(); }}
                        onChange={(event) => { if (!saving.current && !isLocked) change(pillar.pillarCode, snap(event.currentTarget.valueAsNumber)); }}
                        onKeyDown={(event) => {
                          if (saving.current || isLocked) { event.preventDefault(); return; }
                          const targets: Partial<Record<string, number>> = {
                            PageUp: value + 5 * stepSize,
                            PageDown: value - 5 * stepSize,
                            Home: minAllowed,
                            End: maxAllowed,
                            ArrowUp: value + clickStep,
                            ArrowRight: value + clickStep,
                            ArrowDown: value - clickStep,
                            ArrowLeft: value - clickStep,
                          };
                          const next = targets[event.key];
                          if (next === undefined) return;
                          event.preventDefault();
                          change(pillar.pillarCode, snap(next));
                        }}
                      />
                      <span
                        aria-hidden="true"
                        style={{ left: position(pillar.familyWeight) }}
                        className="pointer-events-none absolute bottom-0.5 h-2 w-px bg-foreground/60"
                      />
                    </div>

                    <div id={`${field}-limits`} className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground tabular-nums">
                      <span>
                        {minAllowed}–{maxAllowed}% range
                        <span className="sr-only"> · Job family {pillar.familyWeight}</span>
                      </span>
                      <span
                        className={cn(
                          "font-semibold",
                          diffFromDefault > 0
                            ? "text-primary"
                            : diffFromDefault < 0
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-muted-foreground font-normal",
                        )}
                      >
                        {diffFromDefault > 0
                          ? `+${diffFromDefault}%`
                          : diffFromDefault < 0
                            ? `${diffFromDefault}%`
                            : `Base ${pillar.familyWeight}%`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right: Weight distribution donut chart */}
            <ScoringDonutChart
              pillars={scoring.pillars}
              values={values}
              total={total}
              delta={delta}
            />
          </div>

          <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-3 border-t border-border pt-3">
            <div className="flex min-w-0 lg:min-w-max flex-col items-start gap-2 text-xs sm:text-sm">
              <div className="flex gap-1 items-center">
                <Scale className="size-4 shrink-0 text-primary" aria-hidden="true" />
              <p
                aria-live="polite"
                className={cn(
                  "font-semibold tabular-nums",
                  isBalanced ? "text-foreground" : "text-destructive",
                )}
                data-testid="brain-scoring-total"
              >
                Total {total}
                {delta ? `: ${total > 100 ? "lower" : "raise"} by ${delta}%` : " · Balanced"}
              </p>
              </div>
              <span className="text-xs text-muted-foreground">
                Adjust up to ±5% per pillar in 0.5% steps — total must equal 100% to continue.
              </span>
            </div>

            <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 lg:gap-4">
              {scoring.overallPassMark != null && (
                <span className="text-xs text-muted-foreground">
                  Shortlist from {scoring.overallPassMark} overall
                </span>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-10 gap-1.5"
                disabled={pending}
                onClick={() => {
                  cancelTimer();
                  setLockedCodes({});
                  void persist(() => applyLineWeights(actions.requestId, actions.lineId, "FAMILY"));
                }}
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Reset to job family
              </Button>
            </div>
          </div>
        </>
      )}

      {pending && <p role="status" className="text-sm text-muted-foreground">Saving weights…</p>}
      {!isBalanced && serverIssues.length === 0 && (
        <p role="status" className="text-sm font-medium text-destructive">
          Weights must total 100% ({total > 100 ? `over by ${delta}%` : `short by ${delta}%`}).
        </p>
      )}
      {serverIssues.map((issue, index) => (
        <p key={`${issue.code}-${index}`} role="status" className="text-sm text-destructive">{issue.message}</p>
      ))}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </section>
  );
}
