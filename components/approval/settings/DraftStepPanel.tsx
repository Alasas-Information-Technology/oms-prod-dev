"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type { ApprovalStep, Catalog, Issue, Resolver, StepTexts } from "@/lib/approval-config/types";
import { ConditionBuilder } from "./ConditionBuilder";
import { Choice, Segments, UserLookup, codeOptions, controlSize } from "./RouteEditorControls";

function ResolverFields({ catalog, value, label, selectedText, onChange, errors }: {
  catalog: Catalog; value: Resolver | null; label: string; selectedText?: string;
  onChange: (resolver: Resolver) => void; errors: (path: string) => React.ReactNode;
}) {
  const resolver = catalog.resolverTypes.find((type) => type.type === value?.type);
  const levels = catalog.orgLevels.map(({ code, name }) => ({ value: code, label: name }));
  return (
    <div className="space-y-2">
      <Choice label={label} placeholder="Choose who approves" value={value?.type ?? ""}
        options={catalog.resolverTypes.map(({ type, label }) => ({ value: type, label }))}
        onChange={(type) => onChange({ type, params: {} })} />
      {errors("type")}
      {resolver && value && resolver.params.map((param) => {
        const path = `params.${param.name}`;
        const selection = value.params[param.name];
        const update = (next: string) => onChange({ ...value, params: { ...value.params, [param.name]: next } });
        const options = {
          ORG_LEVEL: levels,
          FUNCTION: catalog.functions.map(({ code, name }) => ({ value: code, label: name })),
          SCOPE: param.name === "within"
            ? [...codeOptions(catalog.scopes.filter(({ code }) => !["UNIT", "GLOBAL"].includes(code))), ...levels]
            : codeOptions(catalog.scopes),
          ROLE: catalog.roles.map(({ code, name }) => ({ value: code, label: name })),
          FIELD: catalog.fields.filter(({ userField }) => userField).map(({ path, label }) => ({ value: path, label })),
          USER: [],
        }[param.kind];
        return (
          <div key={path} className="space-y-1">
            <div className="grid min-w-0 items-center gap-2 sm:grid-cols-[minmax(5rem,auto)_minmax(0,1fr)]">
              <span className="text-sm text-muted-foreground">{param.label}</span>
              {param.kind === "USER"
                ? <UserLookup label={param.label} onChange={update} selectedText={selection ? selectedText : undefined} />
                : <Choice label={param.label} value={String(selection ?? "")} options={options} onChange={update} />}
            </div>
            {errors(path)}
          </div>
        );
      })}
    </div>
  );
}

function StepCode({ stepKey, usedKeys, onChange }: { stepKey: string; usedKeys: string[]; onChange: (value: string) => void }) {
  const [code, setCode] = useState(stepKey);
  const invalid = code !== stepKey && (!/^[A-Z][A-Z0-9_]{1,39}$/.test(code) || usedKeys.includes(code));
  return (
    <div>
      <Input inputSize="md" aria-label="Code" aria-invalid={invalid} value={code} maxLength={40}
        onChange={(event) => setCode(event.target.value)} onBlur={() => { if (!invalid && code !== stepKey) onChange(code); }}
        onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
        className={controlSize} />
      {invalid && <p role="alert" className="mt-1 text-sm text-destructive">Choose a unique code with 2 to 40 capital letters, numbers or underscores. Start with a letter.</p>}
    </div>
  );
}

export function DraftStepPanel({ step, catalog, texts, sampleCount, errors, warnings, lastApproval, published, usedKeys, update, onMove, onRemove }: {
  step: ApprovalStep; catalog: Catalog; texts?: StepTexts; sampleCount?: number; errors: Issue[]; warnings: Issue[];
  lastApproval: boolean; published: boolean; usedKeys: string[];
  update: (patch: Partial<ApprovalStep>) => void;
  onMove: (trigger: HTMLButtonElement) => void;
  onRemove: (trigger: HTMLButtonElement) => void;
}) {
  const approving = step.kind === "APPROVAL";
  const errorList = (paths: string[]) => {
    const issues = errors.filter(({ path }) => paths.includes(path));
    return issues.map((issue, index) => <p key={`${issue.code}-${index}`} className="text-sm text-destructive">{issue.message}</p>);
  };
  const field = (name: string, content: React.ReactNode, paths: string[] = []) => (
    <fieldset className="min-w-0 space-y-2">
      <legend className="mb-2 text-sm font-semibold text-heading">{name}</legend>
      {content}
      {errorList(paths)}
    </fieldset>
  );
  const handled = (path: string) => [
    "name", "stepKey", "kind", "mode", "quorumCount", "condition", "allowedActions", "slaHours",
    "onTimeout", "onUnresolved", "resolver", "fallback",
  ].some((prefix) => path === prefix || path.startsWith(`${prefix}.`));
  const requiredActions = catalog.actions.filter(({ requiredForApproval }) => requiredForApproval).map(({ code }) => code);

  return (
    <div className="min-w-0 space-y-5">
      {warnings.length > 0 && <ul className="space-y-1 rounded-lg border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
        {warnings.map((issue, index) => <li key={`${issue.code}-${index}`}>{issue.message}</li>)}
      </ul>}
      {errorList(errors.filter((issue) => !handled(issue.path)).map((issue) => issue.path))}
      <div className="flex flex-wrap items-start gap-2">
        <div className="min-w-48 flex-1">{field("Step name", <Input inputSize="md" aria-label="Step name" value={step.name} maxLength={80}
          className={controlSize} onChange={(event) => update({ name: event.target.value })} />, ["name"])}</div>
        <div className="flex flex-wrap gap-2 sm:pt-7">
          <Button variant="outline" className={controlSize} onClick={(event) => onMove(event.currentTarget)}>Move</Button>
          <Button variant="outline" className={`${controlSize} text-destructive`} aria-describedby={lastApproval ? "last-approval-reason" : undefined}
            disabled={lastApproval} onClick={(event) => onRemove(event.currentTarget)}>Remove step</Button>
        </div>
      </div>
      {lastApproval && <p id="last-approval-reason" className="text-sm text-muted-foreground">The last approval step cannot be removed.</p>}
      {published
        ? <div><p className="break-all text-xs text-muted-foreground">Code {step.stepKey}</p>{errorList(["stepKey"])}</div>
        : field("Code", <StepCode key={step.stepKey} stepKey={step.stepKey} usedKeys={usedKeys} onChange={(stepKey) => update({ stepKey })} />, ["stepKey"])}
      {field("Step kind", <Segments label="Step kind" value={step.kind}
        options={[{ value: "APPROVAL", label: "Decides" }, { value: "INFORM", label: "Only told" }]}
        onChange={(kind) => {
          update(kind === "INFORM"
            ? { kind, mode: "SINGLE", quorumCount: null, allowedActions: [], slaHours: null, onTimeout: "NONE" }
            : { kind, allowedActions: requiredActions });
        }} />, ["kind"])}
      {field("Who approves", <>
        <ResolverFields catalog={catalog} value={step.resolver} label="Kind of approver"
          selectedText={texts?.who} onChange={(resolver) => update({ resolver })} errors={(path) => errorList([`resolver.${path}`])} />
        {sampleCount !== undefined && <p className="text-sm text-muted-foreground">For the sample on the right this finds {sampleCount} {sampleCount === 1 ? "person" : "people"}.</p>}
      </>, ["resolver"])}
      {approving && field("How many must agree", <>
        <Segments label="How many must agree" value={step.mode}
          options={catalog.modes.map(({ code, label }) => ({ value: code, label }))}
          onChange={(mode) => update({ mode, quorumCount: mode === "QUORUM" ? step.quorumCount ?? 2 : null })} />
        {step.mode === "QUORUM" && <Input type="number" min={2} max={20} inputSize="md" aria-label="Number who must agree"
          value={step.quorumCount ?? ""} onChange={(event) => update({ quorumCount: event.target.value === "" ? null : Number(event.target.value) })}
          className={`${controlSize} max-w-32`} />}
      </>, ["mode", "quorumCount"])}
      {field("When this step runs", <ConditionBuilder value={step.condition} catalog={catalog} sentence={texts?.condition}
        onChange={(condition) => update({ condition })} />, ["condition", ...errors.filter(({ path }) => path.startsWith("condition.")).map(({ path }) => path)])}
      {approving && field("What the approver can do", <div className="flex flex-wrap gap-x-4">
        {catalog.actions.map(({ code, label, requiredForApproval }) => (
          <label key={code} className="flex min-h-11 items-center gap-2 text-sm">
            <Checkbox checked={requiredForApproval || step.allowedActions.includes(code)} disabled={requiredForApproval}
              onCheckedChange={(checked) => update({ allowedActions: checked ? [...step.allowedActions, code] : step.allowedActions.filter((action) => action !== code) })} />
            {label}
          </label>
        ))}
      </div>, ["allowedActions"])}
      {approving && field("Time limit", <div className="flex flex-wrap items-center gap-2 text-sm">
        <span>Decide within</span>
        <div className="w-24">
          <Input type="number" min={1} max={720} inputSize="md" aria-label="Time limit hours" value={step.slaHours ?? ""} className={controlSize}
            onChange={(event) => update(event.target.value === ""
              ? { slaHours: null, onTimeout: "NONE" }
              : { slaHours: Number(event.target.value) })} />
        </div>
        <span>hours{step.slaHours != null ? ", then" : ""}</span>
        {step.slaHours != null && <div className="w-full min-w-0 sm:w-64"><Choice label="When time runs out" value={step.onTimeout}
          options={catalog.onTimeout.map(({ code, label }) => ({ value: code, label }))}
          onChange={(onTimeout) => update({ onTimeout })} /></div>}
      </div>, ["slaHours", "onTimeout"])}
      {field("If nobody can be found", <>
        <Choice label="If nobody can be found" value={step.onUnresolved}
          options={catalog.onUnresolved.map(({ code, label }) => ({ value: code, label }))}
          onChange={(onUnresolved) => update({ onUnresolved, fallback: onUnresolved === "FALLBACK" ? step.fallback : null })} />
        {step.onUnresolved === "FALLBACK" && <ResolverFields catalog={catalog} value={step.fallback} label="Fallback approver"
          onChange={(fallback) => update({ fallback })} errors={(path) => errorList([`fallback.${path}`])} />}
      </>, ["onUnresolved", "fallback"])}
    </div>
  );
}
