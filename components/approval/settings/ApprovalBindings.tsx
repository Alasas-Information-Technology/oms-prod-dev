"use client";

import { useConfirm } from "@/hooks/use-confirm";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { Catalog, Definition, Issue, Texts } from "@/lib/approval-config/types";
import { ConditionBuilder } from "./ConditionBuilder";
import { wideDialog } from "./ReviewApprovalDraft";
import { controlSize } from "./RouteEditorControls";

type Binding = Definition["bindings"][number];
const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });
const day = (value: string) => date.format(new Date(value));
const today = () => new Intl.DateTimeFormat("sv-SE", { dateStyle: "short" }).format(new Date());

export function ApprovalBindings({ bindings, texts, warnings, errors, catalog, update }: {
  bindings: Binding[]; texts: Texts; warnings: Issue[]; errors: Issue[]; catalog?: Catalog; update?: (bindings: Binding[]) => void;
}) {
  const confirm = useConfirm();
  const trigger = useRef<HTMLButtonElement>(null);
  const [index, setIndex] = useState<number>();
  const [form, setForm] = useState<Binding>();
  const [initial, setInitial] = useState<Binding>();
  function begin(at: number, binding: Binding, button: HTMLButtonElement) {
    trigger.current = button;
    setInitial(binding); setForm(binding); setIndex(at);
  }
  function close(anchor?: HTMLElement | null) {
    const discard = () => setForm(undefined);
    if (initial === form) discard();
    else confirm({ title: "Discard the binding changes?", description: "Your unsaved edits to this binding will be lost.", confirmLabel: "Discard", variant: "destructive" }, discard)(anchor);
  }
  return <section aria-label="Used for" className="rounded-xl border border-border bg-card p-4 sm:p-5">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-lg font-semibold">Used for</h2>
      {update && <Button variant="outline" className={controlSize} disabled={!catalog} onClick={(event) => begin(bindings.length, {
        bindingId: null, priority: Math.min(999, Math.max(0, ...bindings.map(({ priority }) => priority)) + 1),
        condition: null, effectiveFrom: today(), effectiveTo: null, isActive: true,
      }, event.currentTarget)}>Add binding</Button>}
    </header>
    {bindings.length === 0 && <p className="mt-3 text-sm text-muted-foreground">No bindings.</p>}
    <ul className="divide-y divide-border">
      {bindings.map((binding, at) => {
        const sentence = texts.bindings[binding.bindingId ?? at];
        return <li key={binding.bindingId ?? at} className="flex flex-wrap items-center justify-between gap-3 py-4">
          <div className="min-w-0 space-y-1 text-sm">
            {sentence && <p className="font-medium">{sentence}</p>}
            <p className="text-muted-foreground">Priority {binding.priority} · From {day(binding.effectiveFrom)}{binding.effectiveTo && ` until ${day(binding.effectiveTo)}`}</p>
            {errors.filter(({ bindingIndex }) => bindingIndex === at).map(({ message }, i) => <p key={i} className="text-destructive">{message}</p>)}
          </div>
          <div className="flex items-center gap-3">
            <label className="flex min-h-11 min-w-11 items-center gap-2 text-sm">
              {update && <Switch aria-label={`Binding ${at + 1} active`} checked={binding.isActive} onCheckedChange={(isActive) =>
                update(bindings.map((item, i) => i === at ? { ...item, isActive } : item))} />}
              {binding.isActive ? "On" : "Off"}
            </label>
            {update && <Button variant="outline" className={controlSize} disabled={!catalog} onClick={(event) => begin(at, binding, event.currentTarget)}>Edit binding</Button>}
          </div>
        </li>;
      })}
    </ul>
    {warnings.length > 0 && <ul className="space-y-1 border-t border-border pt-3 text-sm text-muted-foreground">
      {warnings.map(({ message }, i) => <li key={i}>{message}</li>)}
    </ul>}
    {form && index != null && catalog && update && <Dialog open onOpenChange={(open) => { if (!open) close(); }}>
      <DialogContent className={wideDialog} onCloseAutoFocus={(event) => {
        if (trigger.current?.isConnected) { event.preventDefault(); trigger.current.focus(); }
      }}>
        <DialogHeader><DialogTitle>{index === bindings.length ? "Add binding" : "Edit binding"}</DialogTitle>
          <DialogDescription className="sr-only">Set the priority, dates and condition.</DialogDescription></DialogHeader>
        <form className="space-y-4" onSubmit={(event) => {
          event.preventDefault();
          if (!form.effectiveFrom || !Number.isInteger(form.priority) || form.priority < 1 || form.priority > 999
            || (form.effectiveTo && form.effectiveTo <= form.effectiveFrom)) return;
          update(index === bindings.length ? [...bindings, form] : bindings.map((binding, i) => i === index ? form : binding));
          setForm(undefined);
        }}>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-sm">Priority<Input aria-label="Priority" type="number" min={1} max={999} required value={form.priority || ""}
              className={controlSize} onChange={(event) => setForm({ ...form, priority: Number(event.target.value) })} /></label>
            <label className="text-sm">From<Input aria-label="From" type="date" required value={form.effectiveFrom}
              className={controlSize} onChange={(event) => setForm({ ...form, effectiveFrom: event.target.value })} /></label>
            <label className="text-sm">Until<Input aria-label="Until" type="date" value={form.effectiveTo ?? ""}
              className={controlSize} onChange={(event) => setForm({ ...form, effectiveTo: event.target.value || null })} /></label>
          </div>
          {form.effectiveTo && form.effectiveTo <= form.effectiveFrom && <p role="alert" className="text-sm text-destructive">Until must be after From.</p>}
          <label className="flex min-h-11 items-center gap-2 text-sm"><Switch checked={form.isActive} onCheckedChange={(isActive) => setForm({ ...form, isActive })} />{form.isActive ? "On" : "Off"}</label>
          <ConditionBuilder value={form.condition} catalog={catalog} onChange={(condition) => setForm({ ...form, condition })} binding />
          <DialogFooter><Button type="button" variant="outline" className={controlSize} onClick={(event) => close(event.currentTarget)}>Cancel</Button>
            <Button type="submit" className={controlSize}>Save binding</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>}
  </section>;
}
