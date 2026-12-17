"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { useConfirm } from "@/hooks/use-confirm";
import { draftFamilyCriteria, getFamilyCriteria, getFamilyCriteriaHistory, KscrApiError, saveFamilyCriteria } from "@/lib/kscr/api";
import { criteriaPillarNames, type CriteriaHistoryRow, type CriteriaPillar, type CriteriaProblem, type FamilyCriteria, type FamilyCriteriaRead, type ScoringCriterion } from "@/lib/kscr/types";

const pillars = Object.keys(criteriaPillarNames) as CriteriaPillar[];
const blank: FamilyCriteria = { KNOW: [], SKIL: [], COMP: [], RESP: [], CERT: [] };
const newCriterion: ScoringCriterion = { name: "", description: "", importance: "medium", keywords: [], synonyms: [], mustHave: false };
const control = "min-h-11 w-full rounded-md border border-[var(--field-border)] bg-card px-3 text-sm text-foreground";
const primary = "min-h-12 text-secondary-foreground dark:text-primary-foreground";
const importance = ["low", "medium", "high", "critical"] as const;

function Tokens({ label, values, onChange, error, id }: {
  label: string; values: string[]; onChange: (values: string[]) => void; error?: string; id: string;
}) {
  const [entry, setEntry] = useState("");
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      <Input id={id} value={entry} className="min-h-11" aria-invalid={Boolean(error)} aria-describedby={error ? id + "-error" : undefined} onChange={event => setEntry(event.target.value)}
        onKeyDown={event => {
          if (event.key === "Backspace" && !entry && values.length) onChange(values.slice(0, -1));
          if (event.key !== "," && event.key !== "Enter") return;
          event.preventDefault();
          const word = entry.trim();
          if (!word || values.length >= 30) return;
          onChange([...new Set([...values, word])]);
          setEntry("");
        }} />
      {error && <p id={id + "-error"} className="text-sm text-destructive">{error}</p>}
      {values.length > 0 && <ul className="flex flex-wrap gap-2">{values.map((value, index) => <li key={index}>
        <Button type="button" variant="outline" className="min-h-11 max-w-56 whitespace-normal break-all" aria-label={`Remove ${label.toLowerCase()} ${value}`} onClick={() => onChange(values.filter((_, item) => item !== index))}>{value} ×</Button>
      </li>)}</ul>}
    </div>
  );
}

export function JobFamilyCriteria({ familyId, certificationsOnly = false }: { familyId: string; certificationsOnly?: boolean }) {
  const { user } = useAuth();
  const canEdit = user?.isSuperAdmin || user?.permissions?.some(p => p === "*" || p === "SELECTION_DESIGN_MANAGE");
  const confirm = useConfirm();
  const formId = useId();
  const summaryRef = useRef<HTMLDivElement>(null);
  const [family, setFamily] = useState<FamilyCriteriaRead | null>(null);
  const [criteria, setCriteria] = useState<FamilyCriteria>(blank);
  const [years, setYears] = useState("");
  const [reason, setReason] = useState("");
  const [history, setHistory] = useState<CriteriaHistoryRow[]>([]);
  const [historyError, setHistoryError] = useState(false);
  const [notes, setNotes] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<CriteriaProblem[]>([]);
  const [retry, setRetry] = useState(0);

  function apply(data: FamilyCriteriaRead) {
    setFamily(data);
    setCriteria(data.criteria ?? blank);
    setYears(data.targetYears == null ? "" : String(data.targetYears));
  }

  useEffect(() => {
    const controller = new AbortController();
    void getFamilyCriteria(familyId, controller.signal).then(apply).catch(() => {
      if (!controller.signal.aborted) setError("Couldn’t load scoring criteria. Try again.");
    });
    void getFamilyCriteriaHistory(familyId, controller.signal).then(setHistory).catch(() => {
      if (!controller.signal.aborted) setHistoryError(true);
    });
    return () => controller.abort();
  }, [familyId, retry]);

  useEffect(() => {
    if (error || errors.length) summaryRef.current?.focus();
  }, [error, errors]);

  function reportFailure(failure: unknown) {
    if (failure instanceof KscrApiError && failure.status === 503) setError("The CV scorer is not available. Try again later.");
    else if (failure instanceof KscrApiError && failure.fieldErrors.length) setErrors(failure.fieldErrors);
    else setError(failure instanceof KscrApiError ? failure.message : "Couldn’t complete the request. Try again.");
  }

  async function run(action: () => Promise<void>) {
    setPending(true);
    setError("");
    setErrors([]);
    try { await action(); } catch (failure) { reportFailure(failure); } finally { setPending(false); }
  }

  function draft() {
    return run(async () => {
      const result = await draftFamilyCriteria(familyId);
      setCriteria(result.role.criteria);
      setYears(String(result.role.targetYears));
      setNotes([result.drafterText, ...result.notes].filter(Boolean));
    });
  }

  function save() {
    return run(async () => {
      apply(await saveFamilyCriteria(familyId, { criteria, targetYears: Number(years), reason: reason.trim() }));
      setReason("");
      setNotes([]);
      try { setHistory(await getFamilyCriteriaHistory(familyId)); setHistoryError(false); }
      catch { setHistoryError(true); }
    });
  }

  function fieldId(field: string, pillar?: CriteriaPillar, index?: number) {
    return [formId, pillar, index, field].filter(value => value !== undefined).join("-");
  }
  function update(pillar: CriteriaPillar, index: number, patch: Partial<ScoringCriterion>) {
    setCriteria(current => ({ ...current, [pillar]: current[pillar].map((row, i) => i === index ? { ...row, ...patch } : row) }));
  }

  const stateText = family?.state === "OK" ? "Ready"
    : family?.state === "NONE" ? "No scoring criteria yet. CVs for this family can't be scored."
    : family?.problems?.map(problem => problem.pillarCode ? `Missing criteria for ${criteriaPillarNames[problem.pillarCode]}` : problem.message).join(". ");

  return (
    <form className="min-w-0 space-y-5 pb-5" onSubmit={event => { event.preventDefault(); if (canEdit && !pending) void save(); }}>
      {(error || errors.length > 0) &&
        <div role="alert" tabIndex={-1} ref={summaryRef} className="space-y-2 rounded-lg border border-destructive p-3 text-sm">
          <p>{error || "Check the highlighted fields."}</p>
          {errors.map((problem, index) => <a key={index} className="block underline" href={`#${fieldId(problem.field, problem.pillarCode, problem.index)}`}>{problem.message}</a>)}
        </div>}
      {!family ? error ? <Button type="button" variant="outline" className="min-h-11" onClick={() => { setError(""); setHistoryError(false); setRetry(retry + 1); }}>Try again</Button> : <p role="status">Loading scoring criteria…</p> : <>
        <p role="status" className="font-medium">{stateText}</p>
        {!certificationsOnly && <p className="text-sm text-muted-foreground">Change weights on the Weights tab</p>}
        <fieldset disabled={!canEdit || pending} className="min-w-0 space-y-5">
          {!certificationsOnly && <>
          <div className="space-y-2">
            <label htmlFor={fieldId("targetYears")}>Target years</label>
            <Input id={fieldId("targetYears")} required type="number" min={0} max={40} step={1} value={years} onChange={event => setYears(event.target.value)} className="min-h-11" aria-invalid={errors.some(error => error.field === "targetYears")} />
            {errors.filter(problem => problem.field === "targetYears").map((problem, index) => <p key={index} className="text-sm text-destructive">{problem.message}</p>)}
          </div>
          {canEdit && <Button type="button" variant="outline" className="min-h-11 whitespace-normal"
            onClick={event => {
              if (!pillars.some(pillar => criteria[pillar].length)) { void draft(); return; }
              confirm({ title: "Replace the criteria on screen with a draft?", description: "Nothing is saved until you press Save.", confirmLabel: "Replace criteria" }, draft)(event.currentTarget);
            }}>Draft from the job description</Button>}
          {notes.length > 0 && <aside aria-label="Draft notes" className="space-y-2 rounded-lg border border-border bg-muted/40 p-3 text-sm">{notes.map((note, index) => <p key={index}>{note}</p>)}</aside>}
          </>}
          {pillars.filter(pillar => !certificationsOnly || pillar === "CERT").map(pillar => {
            const weight = family.weights?.[pillar];
            return <section key={pillar} className="min-w-0 space-y-3 border-t border-border pt-4">
              <h3 className="flex flex-wrap items-center gap-2 font-semibold">{criteriaPillarNames[pillar]} {weight != null && <Badge variant="outline">{weight}%</Badge>}</h3>
              {!weight ? <p className="text-sm text-muted-foreground">Doesn’t count for this family</p> : <>
                {criteria[pillar].map((row, index) => {
                  const id = (field: string) => fieldId(field, pillar, index);
                  const fieldError = (field: string) => errors.find(problem => problem.pillarCode === pillar && problem.index === index && problem.field === field)?.message;
                  return <fieldset key={index} className="min-w-0 space-y-3 rounded-lg border border-border p-3">
                    <legend className="px-1 text-sm font-medium">{pillar === "CERT" ? "Certification" : "Criterion"} {index + 1}</legend>
                    {(["name", "description"] as const).map(field => <div key={field} className="space-y-1.5">
                      <label htmlFor={id(field)} className="text-sm font-medium">{field === "name" ? "Name" : "Description"}</label>
                      <Input id={id(field)} required={field === "name"} value={row[field]} maxLength={field === "name" ? 200 : 1000} className="min-h-11" aria-invalid={Boolean(fieldError(field))} aria-describedby={id(field) + "-help"} onChange={event => update(pillar, index, { [field]: event.target.value })} />
                      <p id={id(field) + "-help"} className={fieldError(field) ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>{fieldError(field) ?? (field === "description" ? "What a good CV shows, in one sentence" : "")}</p>
                    </div>)}
                    <label className="block text-sm">Importance<select id={id("importance")} className={control} value={row.importance} aria-invalid={Boolean(fieldError("importance"))} onChange={event => update(pillar, index, { importance: importance.find(value => value === event.target.value) ?? "medium" })}>{importance.map(value => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}</select></label>
                    {fieldError("importance") && <p className="text-sm text-destructive">{fieldError("importance")}</p>}
                    <Tokens id={id("keywords")} label="Keywords" values={row.keywords} error={fieldError("keywords")} onChange={keywords => update(pillar, index, { keywords })} />
                    <Tokens id={id("synonyms")} label="Synonyms" values={row.synonyms} error={fieldError("synonyms")} onChange={synonyms => update(pillar, index, { synonyms })} />
                    <label className="flex min-h-11 items-center gap-2 text-sm"><Switch id={id("mustHave")} aria-invalid={Boolean(fieldError("mustHave"))} checked={row.mustHave} onCheckedChange={mustHave => update(pillar, index, { mustHave })} />Must-have</label>
                    {fieldError("mustHave") && <p className="text-sm text-destructive">{fieldError("mustHave")}</p>}
                    {canEdit && <Button type="button" variant="ghost" className="min-h-11" onClick={() => setCriteria(current => ({ ...current, [pillar]: current[pillar].filter((_, rowIndex) => index !== rowIndex) }))}>Remove</Button>}
                  </fieldset>;
                })}
                {canEdit && <Button type="button" variant="outline" className="min-h-11" onClick={() => setCriteria(current => ({ ...current, [pillar]: [...current[pillar], newCriterion] }))}>{pillar === "CERT" ? "Add certification" : "Add criterion"}</Button>}
              </>}
            </section>;
          })}
          {canEdit && <div className="space-y-2">
            <label htmlFor={fieldId("reason")}>Reason</label>
            <Textarea id={fieldId("reason")} required minLength={3} maxLength={300} value={reason} aria-invalid={errors.some(error => error.field === "reason")} onChange={event => setReason(event.target.value)} />
            {errors.filter(problem => problem.field === "reason").map((problem, index) => <p key={index} className="text-sm text-destructive">{problem.message}</p>)}
            <Button type="submit" disabled={reason.trim().length < 3} className={primary}>Save</Button>
          </div>}
        </fieldset>
        <section className="space-y-2 border-t border-border pt-4">
          <h3 className="font-semibold">History</h3>
          {historyError ? <p role="status">Couldn’t load history. Reopen the tab to retry.</p> : history.length ? <ol className="space-y-2">{history.map(row => <li key={row.version} className="break-words text-sm">
            Version {row.version} · <bdi>{row.changedBy}</bdi> · <time>{row.changedAt}</time><p>{row.reason}</p>
          </li>)}</ol> : <p className="text-sm text-muted-foreground">No saved changes.</p>}
        </section>
      </>}
    </form>
  );
}
