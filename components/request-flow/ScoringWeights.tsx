"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { applyLineWeights, readApiError, saveLineWeights } from "@/lib/request-flow/api";
import type { LineScoring, ValidationItem } from "@/lib/request-flow/types";
import styles from "./ScoringWeights.module.css";

type ScoringActions = {
  requestId: string;
  lineId: string;
  issues: ValidationItem[];
  onBusy: (busy: boolean) => void;
  onSaved: (scoring: LineScoring) => void;
};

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
                {!review && <th role="columnheader" scope="col" className="p-2">Pass mark</th>}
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
                  {!review && <td role="cell" className="p-2 tabular-nums">{pillar.minPassingScore ?? "—"}</td>}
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

export function BrainScoringWeights({ scoring, role, actions }: { scoring: LineScoring; role?: string | null; actions: ScoringActions }) {
  const id = useId();
  const [values, setValues] = useState<Record<string, number>>({});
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
      actions.onSaved(result);
      actions.onBusy(false);
    } catch (error) {
      if (mounted.current) setError(readApiError(error).message ?? "Could not save weights.");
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
    const weights = scoring.pillars.map(({ pillarCode, weightPct }) => ({ pillarCode, weightPct: latest.current[pillarCode] ?? weightPct }));
    timer.current = setTimeout(() => void persist(() => saveLineWeights(actions.requestId, actions.lineId, weights)), 350);
  }

  function change(code: string, value: number) {
    const next = { ...latest.current, [code]: value };
    latest.current = next;
    setValues(next);
    actions.onBusy(true);
    if (!dragging.current) schedule();
  }

  const total = Object.keys(values).length
    ? Number(scoring.pillars.reduce((sum, pillar) => sum + (values[pillar.pillarCode] ?? pillar.weightPct), 0).toFixed(1))
    : scoring.totalPct;
  const delta = Number(Math.abs(total - 100).toFixed(1));
  const serverIssues = actions.issues.filter(({ question, code }) => question === "scoring" || code.startsWith("WEIGHT") || code === "JOB_FAMILY_WEIGHTS_NOT_SET");

  return (
    <section tabIndex={-1} aria-labelledby={id} className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5" data-testid="brain-scoring-weights">
      <div><h2 id={id} className="text-base font-semibold">Scoring weights (KSCR)</h2>{role && <p className="text-sm text-muted-foreground">{role}</p>}</div>
      {scoring.state === "FAMILY_NOT_SET" ? (
        <p role="status" className="text-sm">Scoring weights aren’t set up for this job family yet. HR has been told.</p>
      ) : (
        <>
          {scoring.state === "FAMILY_CHANGED" && <p role="status" className="text-sm">HR changed the job family’s weights. Check yours before continuing.</p>}
          <div className="space-y-1.5" aria-hidden="true">
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
              {scoring.pillars.map((pillar, index) => {
                const v = values[pillar.pillarCode] ?? pillar.weightPct;
                const scale = total > 100 ? total : 100;
                return (
                  <div
                    key={pillar.pillarCode}
                    className={`${PILLAR_BAR_COLORS[index % PILLAR_BAR_COLORS.length]} h-full transition-[width] duration-150`}
                    style={{ width: `${Math.max(0, (v / Math.max(1, scale)) * 100)}%` }}
                  />
                );
              })}
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
              {scoring.pillars.map((pillar, index) => {
                const v = values[pillar.pillarCode] ?? pillar.weightPct;
                return (
                  <span key={pillar.pillarCode} className="inline-flex items-center gap-1.5">
                    <span className={`size-2 rounded-xs ${PILLAR_BAR_COLORS[index % PILLAR_BAR_COLORS.length]}`} />
                    <span>{pillar.pillarName}</span>
                    <span className="font-semibold tabular-nums text-foreground">{v}%</span>
                  </span>
                );
              })}
            </div>
          </div>
          <div className="grid gap-x-6 gap-y-4 xl:grid-cols-2">
            {scoring.pillars.map((pillar) => {
              const field = `${id}-${pillar.pillarCode}`;
              const value = values[pillar.pillarCode] ?? pillar.weightPct;
              const nativeStep = Math.abs((pillar.familyWeight - pillar.min) / pillar.step - Math.round((pillar.familyWeight - pillar.min) / pillar.step)) < 0.00001;
              const snap = (next: number) => {
                const lower = Math.ceil((pillar.min - pillar.familyWeight) / pillar.step - 0.00001);
                const upper = Math.floor((pillar.max - pillar.familyWeight) / pillar.step + 0.00001);
                const offset = Math.min(upper, Math.max(lower, Math.round((next - pillar.familyWeight) / pillar.step)));
                return Number((pillar.familyWeight + offset * pillar.step).toFixed(1));
              };
              const position = (number: number) => `${(number - pillar.min) / (pillar.max - pillar.min || 1) * 100}%`;
              return (
                <div key={pillar.pillarCode} className="min-w-0 rounded-lg border border-border p-3">
                  <label htmlFor={field} className="block text-sm font-medium">{pillar.pillarName}</label>
                  <div className="relative mt-2 pt-6">
                    <output htmlFor={field} style={{ left: position(value) }} className="absolute top-0 -translate-x-1/2 rounded-md bg-muted px-1.5 text-sm font-semibold tabular-nums" aria-hidden="true">{value}</output>
                    <input id={field} className="h-11 w-full accent-primary" type="range" min={pillar.min} max={pillar.max} step={nativeStep ? pillar.step : "any"} value={value}
                      aria-valuetext={`${value}, job family ${pillar.familyWeight}`} aria-describedby={`${field}-limits`}
                      aria-disabled={pending || undefined}
                      onPointerDown={(event) => {
                        if (saving.current) { event.preventDefault(); return; }
                        dragging.current = true;
                        cancelTimer();
                      }}
                      onPointerUp={() => { dragging.current = false; schedule(); }}
                      onPointerCancel={() => { dragging.current = false; schedule(); }}
                      onBlur={() => { dragging.current = false; if (!saving.current) schedule(); }}
                      onChange={(event) => { if (!saving.current) change(pillar.pillarCode, snap(event.currentTarget.valueAsNumber)); }}
                      onKeyDown={(event) => {
                        if (saving.current) { event.preventDefault(); return; }
                        const targets: Partial<Record<string, number>> = {
                          PageUp: value + 5 * pillar.step,
                          PageDown: value - 5 * pillar.step,
                          Home: pillar.min,
                          End: pillar.max,
                          ArrowUp: value + pillar.step,
                          ArrowRight: value + pillar.step,
                          ArrowDown: value - pillar.step,
                          ArrowLeft: value - pillar.step,
                        };
                        const next = targets[event.key];
                        if (next === undefined) return;
                        event.preventDefault();
                        change(pillar.pillarCode, snap(next));
                      }} />
                    <span aria-hidden="true" style={{ left: position(pillar.familyWeight) }} className="pointer-events-none absolute bottom-2 h-2 w-px bg-foreground" />
                  </div>
                  <p id={`${field}-limits`} className="flex flex-wrap gap-x-2 text-xs text-muted-foreground">
                    <span>{pillar.min} to {pillar.max}</span><span>· Job family {pillar.familyWeight}</span>
                    <span>· Yours {value}</span>{value !== pillar.familyWeight && <strong className="text-foreground">Changed</strong>}
                  </p>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
            <p aria-live="polite" className="text-sm font-medium tabular-nums" data-testid="brain-scoring-total">
              Total {total}{delta ? `: ${total > 100 ? "lower" : "raise"} the others by ${delta}` : " · Complete"}
            </p>
            {scoring.overallPassMark != null && <p className="text-sm text-muted-foreground">Shortlist from {scoring.overallPassMark} overall</p>}
            <Button type="button" variant="outline" className="min-h-11" disabled={pending} onClick={() => {
              cancelTimer();
              void persist(() => applyLineWeights(actions.requestId, actions.lineId, "FAMILY"));
            }}>Reset to job family</Button>
          </div>
        </>
      )}
      {pending && <p role="status" className="text-sm text-muted-foreground">Saving weights…</p>}
      {serverIssues.map((issue, index) => <p key={`${issue.code}-${index}`} role="status" className="text-sm text-destructive">{issue.message}</p>)}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </section>
  );
}
