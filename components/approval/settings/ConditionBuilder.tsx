"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useConfirm } from "@/hooks/use-confirm";
import type { Catalog, CatalogField, Condition, ConditionRule } from "@/lib/approval-config/types";
import { Choice, Segments, controlSize } from "./RouteEditorControls";

type Node = Condition | ConditionRule;
const blankRule = (): ConditionRule => ({ field: "", op: "", value: null });
const emptyCondition = (): Condition => ({ all: [blankRule()] });
const isRule = (node: Node): node is ConditionRule => "field" in node;
const match = (group: Condition) => "all" in group ? "all" : "any";
const nodes = (group: Condition) => "all" in group ? group.all : group.any;

function defaultValue(field: CatalogField, op: string) {
  if (op === "exists") return true;
  if (op === "in" || op === "nin") return [];
  if (field.type === "BOOLEAN") return true;
  if (field.type === "MONEY" || field.type === "NUMBER") return null;
  return "";
}

function ListValue({ value, onChange }: { value: unknown; onChange: (value: string[]) => void }) {
  const [input, setInput] = useState("");
  const split = (text: string) => text.split(",").map((entry) => entry.trim()).filter(Boolean);
  const values = Array.isArray(value) ? value : [];
  const parsed = split(input);
  const matches = values.length === parsed.length && values.every((part, index) => part === parsed[index]);

  return <Input inputSize="md" aria-label="Values separated by commas"
    value={matches ? input : values.join(", ")}
    onChange={(event) => {
      const text = event.target.value;
      setInput(text);
      onChange(split(text));
    }}
    className={controlSize} />;
}

function RuleValue({ field, rule, onChange }: { field: CatalogField; rule: ConditionRule; onChange: (value: unknown) => void }) {
  if (rule.op === "exists") return null;
  if (field.type === "ENUM") {
    const options = field.options ?? [];
    if (rule.op === "in" || rule.op === "nin") {
      const selected: unknown[] = Array.isArray(rule.value) ? rule.value : [];
      return <div role="group" aria-label={field.label} className="max-h-40 min-w-0 overflow-auto rounded-md border border-border">
        {options.map(({ value, label }) => (
          <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2 px-2 text-sm">
            <Checkbox checked={selected.includes(value)} onCheckedChange={(checked) =>
              onChange(checked ? [...selected, value] : selected.filter((item) => item !== value))} />
            {label}
          </label>
        ))}
      </div>;
    }
    return <Choice label="Value" value={String(rule.value ?? "")} onChange={onChange} options={options} />;
  }
  if (field.type === "BOOLEAN") {
    return <Choice label="Value" value={String(rule.value ?? "")} onChange={(value) => onChange(value === "true")}
      options={[{ value: "true", label: "Yes" }, { value: "false", label: "No" }]} />;
  }

  const numeric = field.type === "NUMBER" || field.type === "MONEY";
  const money = field.type === "MONEY";
  const list = rule.op === "in" || rule.op === "nin";
  const value = money && typeof rule.value === "number" ? rule.value / 100 : rule.value;
  if (list) return <ListValue value={value} onChange={onChange} />;
  return (
    <div className="flex min-w-0 items-center gap-2">
      <Input type={numeric ? "number" : field.type === "DATE" ? "date" : "text"} inputSize="md"
        aria-label={money ? "Value in AED" : "Value"} value={typeof value === "number" || typeof value === "string" ? value : ""}
        step={money ? "0.01" : numeric ? "any" : undefined} className={controlSize}
        onChange={(event) => {
          const input = event.currentTarget;
          onChange(numeric ? Number.isFinite(input.valueAsNumber) ? (money ? Math.round(input.valueAsNumber * 100) : input.valueAsNumber) : null : input.value);
        }} />
      {money && <span className="text-xs text-muted-foreground">AED</span>}
    </div>
  );
}

function ConditionGroup({ group, catalog, nested = false, count, binding, onChange }: {
  group: Condition; catalog: Catalog; nested?: boolean; count: number; binding?: boolean; onChange: (group: Condition) => void;
}) {
  const children = nodes(group);
  const update = (next: Node[], mode = match(group)) => onChange(mode === "all" ? { all: next } : { any: next });
  const changeAt = (index: number, next: Node) => update(children.map((child, at) => at === index ? next : child));
  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span>{binding ? "Apply this binding when" : "Run this step when"}</span>
        <div className="w-24"><Choice label={nested ? "Group match" : "Condition match"} value={match(group)}
          options={[{ value: "all", label: "all" }, { value: "any", label: "any" }]} onChange={(value) => update(children, value)} /></div>
        <span>of these are true:</span>
      </div>
      {children.map((node, index) => {
        if (!isRule(node)) return (
          <div key={index} className="space-y-2 rounded-lg border border-border bg-card p-3">
            <ConditionGroup group={node} nested count={count} catalog={catalog} binding={binding} onChange={(next) => changeAt(index, next)} />
            <Button type="button" variant="ghost" className={controlSize} aria-label={`Remove group ${index + 1}`} onClick={() => update(children.filter((_, at) => at !== index))}>Remove group</Button>
          </div>
        );
        const field = catalog.fields.find(({ path }) => path === node.field);
        const operators = field ? catalog.operators[field.type] ?? [] : [];
        return (
          <div key={index} className="grid min-w-0 gap-2 rounded-lg border border-border bg-card p-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] xl:items-start">
            <Choice label={`Fact for rule ${index + 1}`} placeholder="Fact" value={node.field}
              options={catalog.fields.filter((item) => catalog.operators[item.type]?.length).map(({ path, label }) => ({ value: path, label }))}
              onChange={(path) => {
                const nextField = catalog.fields.find((item) => item.path === path);
                if (!nextField) return;
                const op = catalog.operators[nextField.type]?.[0]?.op ?? "";
                changeAt(index, { field: path, op, value: defaultValue(nextField, op) });
              }} />
            {field && <>
              <Choice label={`Comparison for rule ${index + 1}`} placeholder="Comparison" value={node.op}
                options={operators.map(({ op, label }) => ({ value: op, label }))}
                onChange={(op) => changeAt(index, { ...node, op, value: defaultValue(field, op) })} />
              <RuleValue key={`${node.field}:${node.op}`} field={field} rule={node} onChange={(value) => changeAt(index, { ...node, value })} />
            </>}
            <Button type="button" variant="ghost" className={`${controlSize} justify-self-start xl:col-start-4`} aria-label={`Remove rule ${index + 1}`}
              onClick={() => update(children.filter((_, at) => at !== index))}>Remove</Button>
          </div>
        );
      })}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" className={controlSize} disabled={count >= 10} onClick={() => update([...children, blankRule()])}>+ Add a rule</Button>
        {!nested && <Button type="button" variant="outline" className={controlSize} disabled={count >= 10} onClick={() => update([...children, emptyCondition()])}>+ Add a group</Button>}
      </div>
    </div>
  );
}

function fitsBuilder(group: Condition, depth = 0): boolean {
  return ("all" in group || "any" in group) && depth <= 1 && nodes(group).every((node) => isRule(node) || fitsBuilder(node, depth + 1));
}
function ruleCount(node: Node): number {
  return isRule(node) ? 1 : nodes(node).reduce((total, child) => total + ruleCount(child), 0);
}

export function ConditionBuilder({ value, catalog, sentence, binding, onChange }: {
  value: Condition | null; catalog: Catalog; sentence?: string; binding?: boolean; onChange: (condition: Condition | null) => void;
}) {
  const confirm = useConfirm();
  const fits = !value || fitsBuilder(value);
  return (
    <div className="space-y-3">
      {fits ? <>
        <Segments label={binding ? "When this binding applies" : "When this step runs"} value={value ? "conditional" : "always"}
          options={[{ value: "always", label: "Always" }, { value: "conditional", label: "Only when…" }]}
          onChange={(mode) => onChange(mode === "always" ? null : value ?? emptyCondition())} />
        {value && <div className="rounded-lg border border-border bg-muted/40 p-3">
          <ConditionGroup group={value} catalog={catalog} binding={binding} count={ruleCount(value)} onChange={onChange} />
        </div>}
      </> : (
        <Button type="button" variant="outline" className={controlSize} onClick={confirm(
          { title: "Replace with a simpler rule?", confirmLabel: "Replace with a simpler rule", cancelLabel: "Keep editing", successMessage: "Rule reset in the draft." },
          () => onChange(null),
        )}>Replace with a simpler rule</Button>
      )}
      {sentence && <p className="text-sm text-muted-foreground">In words: {sentence}</p>}
    </div>
  );
}
