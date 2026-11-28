"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { lookupApprovalSubjects, previewApprovalRoute } from "@/lib/approval-config/api";
import { previewDefinitionKey, type StoredRoutePreview } from "@/lib/approval-config/preview-session";
import type { Catalog, CatalogField, Condition, ConditionRule, Definition, LookupSubject, Preview, PreviewSample } from "@/lib/approval-config/types";
import { Choice, Segments, UserLookup, controlSize } from "./RouteEditorControls";

const timeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const modes = [{ value: "SUBJECT", label: "A real request" }, { value: "CONTEXT", label: "Describe one" }] as const;
type Mode = (typeof modes)[number]["value"];

function usedFacts(definition: Definition) {
  const facts = new Set<string>();
  function conditionFields(node: Condition | ConditionRule | null) {
    if (!node) return;
    if ("field" in node) facts.add(node.field);
    else if ("all" in node) node.all.forEach(conditionFields);
    else if ("any" in node) node.any.forEach(conditionFields);
  }
  for (const step of definition.steps) {
    conditionFields(step.condition);
    for (const resolver of [step.resolver, step.fallback]) {
      const path = resolver?.params.field;
      if (typeof path === "string") facts.add(path);
    }
  }
  return facts;
}

function SubjectSearch({ subjectType, selected, onSelect }: {
  subjectType: string; selected?: LookupSubject; onSelect: (subject: LookupSubject) => void;
}) {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const q = search.trim();
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(q), 300);
    return () => clearTimeout(timer);
  }, [q]);
  const ready = q.length >= 3 && debounced === q;
  const subjects = useQuery({
    queryKey: ["approval-config", "subjects", subjectType, debounced],
    queryFn: () => lookupApprovalSubjects(subjectType, debounced),
    enabled: ready,
    retry: false,
  });
  return (
    <div className="space-y-2">
      <Input type="search" inputSize="md" aria-label="Search by request number or title" placeholder="Request number or title"
        value={search} onChange={(event) => setSearch(event.target.value)} className={controlSize} />
      {selected && <p className="break-words text-sm font-medium">{selected.number} · {selected.title}</p>}
      {ready && <div aria-live="polite" className="space-y-1 text-sm">
        {subjects.isPending && <p>Searching…</p>}
        {subjects.isError && <Button variant="outline" className={controlSize} onClick={() => void subjects.refetch()}>Retry search</Button>}
        {subjects.data?.length === 0 && <p>No matching requests.</p>}
        {!!subjects.data?.length && <ul className="max-h-56 divide-y divide-border overflow-auto rounded-md border border-border">
          {subjects.data.map((subject) => <li key={subject.subjectId}>
            <Button variant="ghost" className={`${controlSize} h-auto w-full justify-start whitespace-normal text-left`} onClick={() => {
              onSelect(subject);
              setSearch("");
            }}>{subject.number} · {subject.title}</Button>
          </li>)}
        </ul>}
      </div>}
    </div>
  );
}

function FactInput({ field, value, onChange }: { field: CatalogField; value: unknown; onChange: (value: unknown) => void }) {
  const label = field.label;
  if (field.type === "ENUM") return <Choice label={label} value={typeof value === "string" ? value : ""} options={field.options ?? []} onChange={onChange} />;
  if (field.type === "BOOLEAN") return <Choice label={label} value={typeof value === "boolean" ? String(value) : ""}
    options={[{ value: "true", label: "Yes" }, { value: "false", label: "No" }]} onChange={(choice) => onChange(choice === "true")} />;
  if (field.type === "USER" || field.type === "USER_LIST") {
    const ids = Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string")
      : typeof value === "string" && value ? [value] : [];
    return <FactPeople label={label} ids={ids} multiple={field.type === "USER_LIST"}
      onChange={(next) => onChange(field.type === "USER_LIST" ? next : next[0] ?? null)} />;
  }

  const money = field.type === "MONEY";
  const numeric = money || field.type === "NUMBER";
  const displayed = typeof value === "number" && money ? value / 100 : value;
  return (
    <div className="flex min-w-0 items-center gap-2">
      <Input aria-label={label} inputSize="md" type={numeric ? "number" : field.type === "DATE" ? "date" : "text"}
        value={typeof displayed === "string" || typeof displayed === "number" ? displayed : ""}
        step={money ? "0.01" : numeric ? "any" : undefined} className={controlSize}
        onChange={(event) => {
          const input = event.currentTarget;
          const number = input.valueAsNumber;
          onChange(numeric ? Number.isFinite(number) ? money ? Math.round(number * 100) : number : null : input.value);
        }} />
      {money && <span className="text-xs text-muted-foreground">AED</span>}
    </div>
  );
}

function FactPeople({ label, ids, multiple, onChange }: {
  label: string; ids: string[]; multiple: boolean; onChange: (value: string[]) => void;
}) {
  const [names, setNames] = useState<Record<string, string>>({});
  return <div className="space-y-2">
    <UserLookup label={label} showSelection={false} onChange={(id, name) => {
      setNames((current) => ({ ...current, [id]: name }));
      onChange(multiple ? [...new Set([...ids, id])] : [id]);
    }} />
    {ids.map((id, index) => <div key={id} className="flex flex-wrap items-center justify-between gap-1 text-sm">
      <span>{names[id] ?? `Selected person ${index + 1}`}</span>
      <Button variant="ghost" className={controlSize} aria-label={`Remove person ${index + 1} from ${label}`}
        onClick={() => onChange(ids.filter((item) => item !== id))}>Remove</Button>
    </div>)}
  </div>;
}

function StepResult({ step }: { step: Preview["steps"][number] }) {
  const chip = step.status === "WILL_ASK" ? `Asks ${step.approverCount}` : step.status === "INFORM" ? "Only told"
    : step.status === "NOBODY_FOUND" ? "Nobody found" : "Skipped";
  const people = step.approvers.slice(0, 5);
  const remaining = step.approverCount - people.length;
  return (
    <li className="space-y-1 py-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="min-w-0 break-words text-sm font-semibold"><span className="mr-2 text-muted-foreground tabular-nums">{step.stageNo}</span>{step.name}</p>
        <Badge variant="outline" className={step.status === "NOBODY_FOUND" ? "border-destructive text-destructive" : step.status === "WILL_ASK" ? "border-primary/40 bg-primary/10" : undefined}>{chip}</Badge>
      </div>
      {people.length > 0 && <p className="break-words text-sm">{people.map(({ displayName }) => displayName).join(", ")}{remaining > 0 && ` and ${remaining} more`}</p>}
      {step.reason && <p className="break-words text-sm text-muted-foreground">{step.reason}</p>}
      {step.consequence && <p className="break-words text-sm font-medium">{step.consequence}</p>}
    </li>
  );
}

export function RouteTestPanel({ mobile, compact = false, processId, subjectType, target, definition, editVersion, catalog, requestCatalog, retryCatalog, userId,
  result, stale, onResult }: {
  mobile: boolean; compact?: boolean; processId: string; subjectType: string; target: "draft" | number; definition: Definition; editVersion: number;
  catalog?: Catalog; requestCatalog: () => void; retryCatalog?: () => void; userId: string;
  result?: Preview; stale: boolean; onResult: (preview: StoredRoutePreview, editVersion: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("SUBJECT");
  const [subject, setSubject] = useState<LookupSubject>();
  const [requester, setRequester] = useState<{ id: string; name: string }>();
  const [factValues, setFactValues] = useState<Record<string, unknown>>({});
  const [showAll, setShowAll] = useState(false);
  const relevant = usedFacts(definition);
  const fields = catalog?.fields.filter((field) => showAll || relevant.has(field.path)) ?? [];
  const preview = useMutation({
    mutationFn: (variables: { sample: PreviewSample; definition: Definition; target: "draft" | number; editVersion: number }) =>
      previewApprovalRoute(processId, variables.target, { definition: variables.target === "draft" ? variables.definition : null, sample: variables.sample }),
    onSuccess: (response, variables) => onResult({
      target: variables.target,
      definitionKey: previewDefinitionKey(variables.definition),
      result: response,
    }, variables.editVersion),
  });
  const error = isAxiosError<{ message?: string; details?: { errors?: { field: string; message: string }[] } }>(preview.error)
    ? preview.error.response?.data : undefined;
  const fieldErrors = error?.details?.errors ?? [];
  const run = () => {
    if (preview.isPending) return;
    const requesterUserId = requester?.id || userId;
    const sample: PreviewSample | undefined = mode === "SUBJECT"
      ? subject && { kind: "SUBJECT", subjectId: subject.subjectId }
      : requesterUserId && catalog ? {
          kind: "CONTEXT",
          requesterUserId,
          context: Object.fromEntries(catalog.fields.filter(({ path }) => relevant.has(path) || showAll || path in factValues)
            .map(({ path, example }) => [path, path in factValues ? factValues[path] : example])),
        } : undefined;
    if (sample) preview.mutate({ sample, definition, target, editVersion });
  };
  const body = (
    <div className="min-w-0 space-y-4">
      <fieldset disabled={preview.isPending} className="min-w-0 space-y-4">
        <Segments label="Test sample" value={mode}
          options={[...modes]} onChange={(value) => { setMode(value); if (value === "CONTEXT") requestCatalog(); preview.reset(); }} />
        {mode === "SUBJECT" ? <SubjectSearch subjectType={subjectType} selected={subject} onSelect={(value) => {
          setSubject(value);
          preview.reset();
        }} /> : <>
          <div className="space-y-2">
            <p className="text-sm font-semibold">Requester</p>
            <UserLookup label="Find requester" showSelection={false}
              onChange={(id, name) => { setRequester({ id, name }); preview.reset(); }} />
            <p className="text-sm text-muted-foreground">{requester?.name ?? "Me"}</p>
            {requester && <Button variant="link" className={`${controlSize} px-0`} onClick={() => setRequester(undefined)}>Use me</Button>}
          </div>
          {!catalog && (retryCatalog
            ? <Button variant="outline" className={controlSize} onClick={retryCatalog}>Retry catalog</Button>
            : <p role="status" className="text-sm text-muted-foreground">Loading facts…</p>)}
          {fields.map((field) => (
            <div key={field.path} className="min-w-0 space-y-1">
              <p className="text-sm font-semibold">{field.label}</p>
              <FactInput field={field} value={field.path in factValues ? factValues[field.path] : field.example}
                onChange={(value) => { setFactValues((current) => ({ ...current, [field.path]: value })); preview.reset(); }} />
              {fieldErrors.filter(({ field: path }) => path === field.path).map(({ message }, index) =>
                <p key={index} className="text-sm text-destructive">{message}</p>)}
            </div>
          ))}
          {catalog && catalog.fields.some(({ path }) => !relevant.has(path)) && <Button variant="link" className={`${controlSize} px-0`}
            onClick={() => setShowAll((value) => !value)}>{showAll ? "Show used facts" : "Show all facts"}</Button>}
        </>}
        <Button className={`${controlSize} w-full`} disabled={preview.isPending || (mode === "SUBJECT" ? !subject : !catalog || !(requester?.id || userId))}
          onClick={run}>Run test</Button>
      </fieldset>
      <div aria-live="polite">
        {preview.isPending && <p className="text-sm text-muted-foreground">Running test…</p>}
        {preview.isError && <div role="alert" className="space-y-1 text-sm text-destructive">
          <p>{error?.message || "Could not run the test."}</p>
          {fieldErrors.filter(({ field }) => !fields.some(({ path }) => path === field)).map(({ message }, index) => <p key={index}>{message}</p>)}
        </div>}
        {result && <section aria-label="Test result" className="space-y-2 border-t border-border pt-4">
          {stale && <p className="text-sm font-semibold">The draft changed since this test. Run again.</p>}
          <div className={stale ? "text-muted-foreground grayscale" : ""}>
            <h3 className="text-sm font-semibold">Result</h3>
            <p className="mt-1 break-words text-sm">{result.summary}</p>
            <time dateTime={result.ranAt} className="text-xs text-muted-foreground">{timeFormat.format(new Date(result.ranAt))}</time>
            <ol className="mt-2 divide-y divide-border">{result.steps.map((step) => <StepResult key={step.stepKey} step={step} />)}</ol>
          </div>
        </section>}
      </div>
    </div>
  );

  if (mobile || compact) return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild><Button variant="outline" className={`${controlSize} w-full`}>Test this route</Button></DialogTrigger>
    <DialogContent aria-describedby={undefined} className={compact
      ? "max-h-[85dvh] content-start overflow-y-auto overscroll-contain [&>button:last-child]:size-11"
      : "!inset-0 !h-dvh !w-full !max-w-none !translate-x-0 !translate-y-0 content-start overflow-y-auto rounded-none [&>button:last-child]:size-11 [&>button:last-child]:motion-reduce:transition-none"}>
      <DialogHeader className="pr-12 text-left"><DialogTitle>Test this route</DialogTitle></DialogHeader>
      {body}
    </DialogContent>
  </Dialog>;

  return <aside aria-label="Test this route" className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-4">
    <h2 className="text-lg font-semibold text-heading">Test this route</h2>
    {body}
  </aside>;
}
