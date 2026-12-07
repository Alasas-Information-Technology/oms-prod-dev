"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { applyLineWeights, readApiError, saveLineWeights } from "@/lib/request-flow/api";
import type { LineScoring, ValidationItem } from "@/lib/request-flow/types";

type ScoringActions = {
  requestId: string;
  lineId: string;
  issues: ValidationItem[];
  onBusy: (busy: boolean) => void;
  onSaved: (scoring: LineScoring) => void;
};

function WeightReason({ value, reason, label }: { value: number | null; reason: string | null; label: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  if (!reason) return <>{value ?? "—"}</>;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="ghost" aria-label={`FLEXIS reason for ${label}: ${value ?? "No weight"}`} aria-describedby={open ? id : undefined}
          onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) setOpen(true); }}
          onBlur={() => setOpen(false)} onClick={(event) => { event.preventDefault(); setOpen(true); }} className="min-h-11 px-2 underline decoration-dotted underline-offset-4">
          {value ?? "—"}
        </Button>
      </PopoverTrigger>
      <PopoverContent id={id} role="tooltip" className="max-w-[calc(100vw-2rem)] text-sm" onOpenAutoFocus={(event) => event.preventDefault()} onCloseAutoFocus={(event) => event.preventDefault()}>
        {reason}
      </PopoverContent>
    </Popover>
  );
}

export function ScoringWeights({ scoring, role, actions }: { scoring: LineScoring; role?: string | null; actions?: ScoringActions }) {
  const heading = useId();
  const [values, setValues] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<{ field?: unknown; message: string }>();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; if (timer.current) clearTimeout(timer.current); };
  }, []);

  async function persist(request: () => Promise<LineScoring>) {
    setPending(true);
    setError(undefined);
    actions?.onBusy(true);
    try {
      const saved = await request();
      actions?.onSaved(saved);
      if (mounted.current) setValues({});
      actions?.onBusy(false);
    } catch (error) {
      const details = readApiError(error);
      if (mounted.current) setError({ field: details.details?.pillarCode, message: details.message ?? "Could not save weights." });
    } finally {
      if (mounted.current) setPending(false);
    }
  }

  function change(pillarCode: string, value: string) {
    if (!actions) return;
    const next = { ...values, [pillarCode]: value };
    setValues(next);
    setError(undefined);
    if (timer.current) clearTimeout(timer.current);
    const weights = scoring.pillars.map((pillar) => ({
      pillarCode: pillar.pillarCode,
      value: next[pillar.pillarCode] ?? String(pillar.weightPct),
    }));
    actions.onBusy(true);
    if (weights.some((weight) => weight.value === "")) return;
    timer.current = setTimeout(() => {
      timer.current = null;
      void persist(() => saveLineWeights(actions.requestId, actions.lineId, weights.map((weight) => ({
        pillarCode: weight.pillarCode, weightPct: Number(weight.value),
      }))));
    }, 450);
  }

  function copy(from: "FAMILY" | "FLEXIS") {
    if (!actions) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    void persist(() => applyLineWeights(actions.requestId, actions.lineId, from));
  }

  const flexisEnabled = scoring.flexis.available && !scoring.flexis.stale;
  const issues = actions?.issues.filter(({ code }) => code.startsWith("WEIGHT") || code === "JOB_FAMILY_WEIGHTS_NOT_SET") ?? [];

  return (
    <section aria-labelledby={heading} className="min-w-0 space-y-3 rounded-xl border border-border bg-card p-3 sm:p-4" data-testid="scoring-weights">
      <div>
        <h3 id={heading} className="font-semibold">Scoring weights</h3>
        {role && <p className="text-sm text-muted-foreground">{role}</p>}
      </div>
      {scoring.state === "FAMILY_NOT_SET" && <p role="status" className="text-sm">Scoring weights aren’t set up for this job family yet. HR has been told.</p>}
      {scoring.state === "FAMILY_CHANGED" && <p role="status" className="text-sm">HR changed the job family’s weights. Check yours before continuing.</p>}
      {scoring.pillars.length > 0 && (
        <div className="overflow-x-auto" role="region" aria-label="Pillar weights" tabIndex={0}>
          <table className={`w-full text-left text-sm ${actions ? "min-w-[37rem]" : "min-w-[19rem]"}`}>
            <thead className="border-b text-muted-foreground">
              <tr>
                {["Pillar", "Job family", "FLEXIS", actions ? "Yours" : "Requested", "Pass mark"].map((label) => <th key={label} scope="col" className="p-2">{label}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {scoring.pillars.map((pillar) => {
                const value = values[pillar.pillarCode] ?? String(pillar.weightPct);
                const fieldError = error?.field === pillar.pillarCode ? error?.message : undefined;
                const fieldId = `${heading}-${pillar.pillarCode}`;
                const differs = pillar.weightPct !== pillar.familyWeight;
                return (
                  <tr key={pillar.pillarCode}>
                    <th scope="row" className="p-2 font-medium">{pillar.pillarName}</th>
                    <td className="p-2 tabular-nums">{pillar.familyWeight}</td>
                    <td className="p-2 tabular-nums"><WeightReason value={pillar.flexisWeight} reason={pillar.flexisReason} label={pillar.pillarName} /></td>
                    <td className={`p-2 tabular-nums ${differs ? "font-bold" : ""}`}>
                      {actions ? (
                        <>
                          <div className="grid grid-cols-[2.75rem_5rem_2.75rem] items-center gap-1">
                            <Button type="button" size="icon" variant="outline" className="size-11" aria-label={`Decrease ${pillar.pillarName} weight`} disabled={pending || Number(value) - pillar.step < pillar.min} onClick={() => change(pillar.pillarCode, (Number(value) - pillar.step).toFixed(1))}>−</Button>
                            <Input type="number" aria-label={`${pillar.pillarName} weight`} aria-describedby={fieldError ? `${fieldId} ${fieldId}-error` : fieldId} aria-invalid={Boolean(fieldError)} min={pillar.min} max={pillar.max} step={pillar.step} disabled={pending} value={value} onChange={(event) => change(pillar.pillarCode, event.target.value)} />
                            <Button type="button" size="icon" variant="outline" className="size-11" aria-label={`Increase ${pillar.pillarName} weight`} disabled={pending || Number(value) + pillar.step > pillar.max} onClick={() => change(pillar.pillarCode, (Number(value) + pillar.step).toFixed(1))}>+</Button>
                          </div>
                          <p id={fieldId} className="mt-1 text-xs text-muted-foreground">{pillar.min} to {pillar.max}</p>
                          {fieldError && <p id={`${fieldId}-error`} role="alert" className="text-xs text-destructive">{fieldError}</p>}
                        </>
                      ) : pillar.weightPct}
                    </td>
                    <td className="p-2 tabular-nums">{pillar.minPassingScore ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex flex-wrap justify-between gap-2 border-t pt-3 text-sm">
        <p role="status" className="font-medium tabular-nums">{pending ? "Saving weights…" : `Total ${scoring.totalPct}%`}</p>
        {scoring.overallPassMark != null && <p>Overall pass mark: {scoring.overallPassMark}</p>}
      </div>
      {issues.map((issue) => <p key={`${issue.code}-${issue.question}`} role="status" className="text-sm text-destructive">{issue.message}</p>)}
      {error && !scoring.pillars.some(({ pillarCode }) => pillarCode === error.field) && <p role="alert" className="text-sm text-destructive">{error.message}</p>}
      {actions && scoring.pillars.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" className="min-h-11" disabled={pending} onClick={() => copy("FAMILY")}>Use job family weights</Button>
          <Button type="button" variant="outline" className="min-h-11" disabled={pending || !flexisEnabled} onClick={() => copy("FLEXIS")}>Use FLEXIS weights</Button>
          {!flexisEnabled && <p className="w-full text-sm text-muted-foreground">{scoring.flexis.noAdviceText ?? "No FLEXIS advice yet"}</p>}
        </div>
      )}
    </section>
  );
}
