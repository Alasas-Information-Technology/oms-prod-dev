"use client";

import { useConfirm } from "@/hooks/use-confirm";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import type { Catalog, Definition, Issue } from "@/lib/approval-config/types";
import { Choice, Segments, codeOptions, controlSize } from "./RouteEditorControls";

type Settings = Definition["settings"];

export function ApprovalRules({ settings, catalog, update, issues }: {
  settings: Settings; catalog: Catalog; update?: (patch: Partial<Settings>) => void; issues: Issue[];
}) {
  const confirm = useConfirm();
  const [material, setMaterial] = useState<string[]>();
  const [open, setOpen] = useState(false);
  const fields = catalog.fields.filter(({ material }) => material);
  const options = catalog.settingsOptions;
  const choice = (items: { code: string; label: string }[], value: string) => items.find(({ code }) => code === value)?.label;
  function row(label: string, body: React.ReactNode, key: keyof Settings) {
    return <div className="grid min-w-0 gap-3 py-4 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
      <p className="text-sm font-semibold">{label}</p>
      <div className="min-w-0 space-y-2 text-sm">{body}
        {issues.filter(({ path }) => path === `settings.${key}`).map(({ message }, i) =>
          <p key={i} className="text-destructive">{message}</p>)}
      </div>
    </div>;
  }
  const switches = [
    { key: "skipSelf", label: "Skip the requester" },
    { key: "skipDuplicates", label: "Skip people already asked" },
  ] as const;
  const close = (anchor?: HTMLElement | null) => {
    const discard = () => setOpen(false);
    if (material && JSON.stringify(material) !== JSON.stringify(settings.materialFields)) {
      confirm({ title: "Discard changes to important fields?", description: "Your unsaved selections will be lost.", confirmLabel: "Discard", variant: "destructive" }, discard)(anchor);
    } else discard();
  };
  return <section aria-label="Rules" className="rounded-xl border border-border bg-card p-4 sm:p-5">
    <h2 className="text-lg font-semibold">Rules</h2>
    <div className="divide-y divide-border">
      {row("When a request is resubmitted", update ? <RadioGroup value={settings.resubmitMode} aria-label="When a request is resubmitted"
        onValueChange={(resubmitMode) => update({ resubmitMode })} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {options.resubmitMode.map(({ code, label }) => <label key={code} className={`flex min-h-11 items-center gap-2 rounded-lg border p-3 ${settings.resubmitMode === code ? "border-primary bg-primary/10" : "border-border"}`}>
          <RadioGroupItem value={code} />{label}
        </label>)}
      </RadioGroup> : choice(options.resubmitMode, settings.resubmitMode), "resubmitMode")}
      {row("Important changes", <div className="flex flex-wrap items-center gap-2">
        {catalog.fields.filter(({ path }) => settings.materialFields.includes(path)).map(({ path, label }) => <Badge key={path} variant="outline">{label}</Badge>)}
        {update && <Dialog open={open} onOpenChange={(next) => {
          if (next) { setMaterial(settings.materialFields); setOpen(true); } else close();
        }}>
          <DialogTrigger asChild><Button variant="outline" className={controlSize}>Edit important changes</Button></DialogTrigger>
          <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-auto [&>button:last-child]:size-11">
            <DialogHeader><DialogTitle>Important changes</DialogTitle><DialogDescription className="sr-only">Choose which fields are important.</DialogDescription></DialogHeader>
            <div className="divide-y divide-border">{fields.map(({ path, label }) => <label key={path} className="flex min-h-11 items-center gap-2 text-sm">
              <Checkbox checked={material?.includes(path) ?? false} onCheckedChange={(checked) =>
                setMaterial((current) => checked ? [...(current ?? []), path] : current?.filter((item) => item !== path))} />{label}
            </label>)}</div>
            <DialogFooter><Button variant="outline" className={controlSize} onClick={(event) => close(event.currentTarget)}>Cancel</Button>
              <Button className={controlSize} onClick={() => { if (material) update({ materialFields: material }); setOpen(false); }}>Save</Button></DialogFooter>
          </DialogContent>
        </Dialog>}
      </div>, "materialFields")}
      {switches.map(({ key, label }) => <div key={key}>
        {row(label, <label className="flex min-h-11 items-center gap-2">
          {update && <Switch aria-label={label} checked={settings[key]} onCheckedChange={(checked) => update({ [key]: checked })} />}
          {settings[key] ? "On" : "Off"}
        </label>, key)}
      </div>)}
      {row("Find approvers", update ? <Segments label="Find approvers" value={settings.resolveAt}
        options={codeOptions(options.resolveAt)} onChange={(resolveAt) => update({ resolveAt })} />
        : choice(options.resolveAt, settings.resolveAt), "resolveAt")}
      {row("Close requests nobody decides after", update ? <div className="flex max-w-44 items-center gap-2">
        <Input inputSize="md" aria-label="Auto-close days" type="number" min={1} max={365} value={settings.autoCloseDays ?? ""} className={controlSize}
          onChange={(event) => update({ autoCloseDays: event.target.value === "" ? null : Number(event.target.value) })} /> days
      </div> : settings.autoCloseDays == null ? "Off" : `${settings.autoCloseDays} days`, "autoCloseDays")}
      {row("Allow withdrawal", update ? <div className="max-w-sm"><Choice label="Allow withdrawal" value={settings.allowWithdraw}
        options={codeOptions(options.allowWithdraw)} onChange={(allowWithdraw) => update({ allowWithdraw })} /></div>
        : choice(options.allowWithdraw, settings.allowWithdraw), "allowWithdraw")}
      {row("Comment required", update ? <div className="flex flex-wrap gap-x-4">
        {catalog.actions.map(({ code, label }) => <label className="flex min-h-11 items-center gap-2" key={code}>
          <Checkbox checked={settings.commentRequiredOn.includes(code)} onCheckedChange={(checked) =>
            update({ commentRequiredOn: checked ? [...settings.commentRequiredOn, code] : settings.commentRequiredOn.filter((item) => item !== code) })} />{label}
        </label>)}
      </div> : catalog.actions.filter(({ code }) => settings.commentRequiredOn.includes(code)).map(({ label }) => label).join(", "), "commentRequiredOn")}
    </div>
  </section>;
}
