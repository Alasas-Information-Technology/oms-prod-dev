"use client";

import * as React from "react";
import Link from "next/link";
import { History, Plus, RefreshCw, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  createRequirement,
  getRequirementHistory,
  getRequirementOptions,
  getRequirements,
  updateRequirement,
} from "@/lib/vendor-compliance/api";
import type {
  ExpiryRule,
  FileTypeOption,
  RequirementHistoryItem,
  RequirementOptionsResponse,
  RequirementScope,
  VendorDocumentRequirement,
} from "@/lib/vendor-compliance/types";

interface FormState {
  code: string;
  scope: RequirementScope;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  employeeDocumentTypeId: string;
  appliesOnshore: boolean;
  appliesOffshore: boolean;
  mandatory: boolean;
  expiryRule: ExpiryRule;
  remindDays: number[];
  fileTypes: FileTypeOption[];
  maxSizeMb: number;
  hrCheck: boolean;
  sortOrder: number;
  isActive: boolean;
  reason: string;
  rowVersion?: string;
}

function emptyForm(scope: RequirementScope = "COMPANY"): FormState {
  return {
    code: "",
    scope,
    nameEn: "",
    nameAr: "",
    descriptionEn: "",
    descriptionAr: "",
    employeeDocumentTypeId: "",
    appliesOnshore: true,
    appliesOffshore: true,
    mandatory: true,
    expiryRule: "REQUIRED",
    remindDays: [30, 7],
    fileTypes: ["PDF"],
    maxSizeMb: 10,
    hrCheck: true,
    sortOrder: 10,
    isActive: true,
    reason: "",
  };
}

function fromRequirement(req: VendorDocumentRequirement): FormState {
  return {
    code: req.code,
    scope: req.scope,
    nameEn: req.nameEn,
    nameAr: req.nameAr ?? "",
    descriptionEn: req.descriptionEn ?? "",
    descriptionAr: req.descriptionAr ?? "",
    employeeDocumentTypeId: req.employeeDocumentType?.typeId ?? "",
    appliesOnshore: req.appliesOnshore ?? true,
    appliesOffshore: req.appliesOffshore ?? true,
    mandatory: req.mandatory,
    expiryRule: req.expiryRule ?? req.inherited?.expiryRule ?? "NONE",
    remindDays: [...req.remindDays].sort((a, b) => b - a),
    fileTypes: req.fileTypes ?? req.inherited?.fileTypes ?? ["PDF"],
    maxSizeMb: req.maxSizeMb ?? req.inherited?.maxSizeMb ?? 10,
    hrCheck: req.hrCheck,
    sortOrder: req.sortOrder,
    isActive: req.isActive,
    reason: "",
    rowVersion: req.rowVersion,
  };
}

function extractError(err: unknown): { code?: string; message: string } {
  const e = err as {
    response?: {
      data?: {
        code?: string;
        message?: string;
        details?: { errors?: Array<{ message?: string }> };
        error?: {
          code?: string;
          message?: string;
          details?: { errors?: Array<{ message?: string }> };
        };
      };
    };
    message?: string;
  };
  const body = e?.response?.data?.error ?? e?.response?.data;
  const firstField = body?.details?.errors?.[0]?.message;
  return {
    code: body?.code,
    message: firstField ?? body?.message ?? e?.message ?? "Request failed.",
  };
}

export default function VendorDocumentSettingsPage() {
  const [companyItems, setCompanyItems] = React.useState<VendorDocumentRequirement[]>([]);
  const [personItems, setPersonItems] = React.useState<VendorDocumentRequirement[]>([]);
  const [options, setOptions] = React.useState<RequirementOptionsResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Add / Edit sheet
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [form, setForm] = React.useState<FormState>(() => emptyForm());
  const [remindInput, setRemindInput] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [saveErr, setSaveErr] = React.useState<{ code?: string; message: string } | null>(null);

  // History drawer
  const [historyOpen, setHistoryOpen] = React.useState(false);
  const [historyTitle, setHistoryTitle] = React.useState("");
  const [historyItems, setHistoryItems] = React.useState<RequirementHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = React.useState(false);

  // Deactivate confirm sheet
  const [deactivateTarget, setDeactivateTarget] = React.useState<VendorDocumentRequirement | null>(null);
  const [deactivateReason, setDeactivateReason] = React.useState("");
  const [deactivateErr, setDeactivateErr] = React.useState<string | null>(null);

  const loadAll = React.useCallback(async (fromEffect = false) => {
    if (!fromEffect) {
      setLoading(true);
      setError(null);
    }
    try {
      const [comp, pers, opts] = await Promise.all([
        getRequirements("COMPANY"),
        getRequirements("PERSON"),
        getRequirementOptions(),
      ]);
      setCompanyItems(comp.items);
      setPersonItems(pers.items);
      setOptions(opts);
      setError(null);
    } catch (err) {
      setError(extractError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void Promise.resolve().then(() => loadAll(true));
  }, [loadAll]);

  const openCreate = (scope: RequirementScope = "COMPANY") => {
    setEditingId(null);
    setForm(emptyForm(scope));
    setRemindInput("");
    setSaveErr(null);
    setSheetOpen(true);
  };

  const openEdit = (req: VendorDocumentRequirement) => {
    setEditingId(req.requirementId);
    setForm(fromRequirement(req));
    setRemindInput("");
    setSaveErr(null);
    setSheetOpen(true);
  };

  const openHistory = async (req: VendorDocumentRequirement) => {
    setHistoryTitle(req.nameEn);
    setHistoryItems([]);
    setHistoryLoading(true);
    setHistoryOpen(true);
    try {
      const res = await getRequirementHistory(req.requirementId);
      setHistoryItems(res.items);
    } catch {
      toast.error("Could not load requirement history.");
    } finally {
      setHistoryLoading(false);
    }
  };

  const selectedPersonType =
    form.scope === "PERSON" && options
      ? options.employeeDocumentTypes.find((t) => t.typeId === form.employeeDocumentTypeId) ?? null
      : null;

  const handleAddRemindDay = () => {
    const n = Number(remindInput);
    const min = options?.limits.remindDayMin ?? 1;
    const max = options?.limits.remindDayMax ?? 365;
    const maxCount = options?.limits.remindDaysMax ?? 5;
    if (!Number.isInteger(n) || n < min || n > max) {
      setSaveErr({ message: `Reminder days must be between ${min} and ${max}.` });
      return;
    }
    if (form.remindDays.includes(n)) return;
    if (form.remindDays.length >= maxCount) {
      setSaveErr({ message: `At most ${maxCount} reminder days allowed.` });
      return;
    }
    setSaveErr(null);
    setForm((prev) => ({
      ...prev,
      remindDays: [...prev.remindDays, n].sort((a, b) => b - a),
    }));
    setRemindInput("");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.reason.trim()) {
      setSaveErr({ code: "REASON_REQUIRED", message: "Reason is required." });
      return;
    }
    setSaving(true);
    setSaveErr(null);
    try {
      const isPerson = form.scope === "PERSON";
      const payload = {
        ...(editingId ? { rowVersion: form.rowVersion } : { code: form.code.trim(), scope: form.scope }),
        nameEn: form.nameEn.trim(),
        nameAr: form.nameAr.trim(),
        descriptionEn: form.descriptionEn.trim() || null,
        descriptionAr: form.descriptionAr.trim() || null,
        employeeDocumentTypeId: isPerson ? form.employeeDocumentTypeId || null : null,
        appliesOnshore: isPerson ? form.appliesOnshore : null,
        appliesOffshore: isPerson ? form.appliesOffshore : null,
        mandatory: form.mandatory,
        expiryRule: isPerson ? null : form.expiryRule,
        remindDays: form.remindDays,
        fileTypes: isPerson ? null : form.fileTypes,
        maxSizeMb: isPerson ? null : Number(form.maxSizeMb),
        hrCheck: form.hrCheck,
        sortOrder: Number(form.sortOrder),
        isActive: form.isActive,
        reason: form.reason.trim(),
      };

      if (editingId) {
        await updateRequirement(editingId, payload);
      } else {
        await createRequirement(payload);
      }
      setSheetOpen(false);
      toast.success("Requirement saved.");
      await loadAll();
    } catch (err) {
      setSaveErr(extractError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleReloadStale = async () => {
    await loadAll();
    if (editingId) {
      const latest = [...companyItems, ...personItems].find(
        (r) => r.requirementId === editingId,
      );
      if (latest) setForm(fromRequirement(latest));
    }
    setSaveErr(null);
  };

  const handleConfirmDeactivate = async () => {
    if (!deactivateTarget) return;
    if (!deactivateReason.trim()) {
      setDeactivateErr("Please provide a reason.");
      return;
    }
    setSaving(true);
    setDeactivateErr(null);
    try {
      const f = fromRequirement(deactivateTarget);
      const isPerson = f.scope === "PERSON";
      await updateRequirement(deactivateTarget.requirementId, {
        rowVersion: f.rowVersion,
        nameEn: f.nameEn,
        nameAr: f.nameAr,
        descriptionEn: f.descriptionEn || null,
        descriptionAr: f.descriptionAr || null,
        employeeDocumentTypeId: isPerson ? f.employeeDocumentTypeId || null : null,
        appliesOnshore: isPerson ? f.appliesOnshore : null,
        appliesOffshore: isPerson ? f.appliesOffshore : null,
        mandatory: f.mandatory,
        expiryRule: isPerson ? null : f.expiryRule,
        remindDays: f.remindDays,
        fileTypes: isPerson ? null : f.fileTypes,
        maxSizeMb: isPerson ? null : f.maxSizeMb,
        hrCheck: f.hrCheck,
        sortOrder: f.sortOrder,
        isActive: false,
        reason: deactivateReason.trim(),
      });
      setDeactivateTarget(null);
      setDeactivateReason("");
      toast.success("Requirement deactivated.");
      await loadAll();
    } catch (err) {
      setDeactivateErr(extractError(err).message);
    } finally {
      setSaving(false);
    }
  };

  const renderGroup = (title: string, scope: RequirementScope, rows: VendorDocumentRequirement[]) => (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => openCreate(scope)}
        >
          <Plus className="size-4 mr-1" />
          Add requirement
        </Button>
      </div>

      <div className="rounded-lg border bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-muted-foreground text-xs">
            <tr>
              <th className="text-left p-3 font-medium">Name (EN / AR)</th>
              <th className="text-left p-3 font-medium">Required</th>
              {scope === "PERSON" && <th className="text-left p-3 font-medium">Location</th>}
              <th className="text-left p-3 font-medium">Expiry</th>
              <th className="text-left p-3 font-medium">Reminders</th>
              <th className="text-left p-3 font-medium">HR check</th>
              <th className="text-left p-3 font-medium">Active</th>
              <th className="text-right p-3 font-medium">Held</th>
              <th className="text-right p-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={scope === "PERSON" ? 9 : 8} className="p-4 text-center text-muted-foreground">
                  No requirements configured.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.requirementId} className="hover:bg-muted/20">
                  <td className="p-3">
                    <div className="font-medium text-foreground">{r.nameEn}</div>
                    {r.nameAr && (
                      <div dir="rtl" className="text-xs text-muted-foreground">
                        {r.nameAr}
                      </div>
                    )}
                    <div className="text-[11px] font-mono text-muted-foreground">{r.code}</div>
                  </td>
                  <td className="p-3">{r.mandatory ? "Yes" : "No"}</td>
                  {scope === "PERSON" && (
                    <td className="p-3 text-xs">
                      {[r.appliesOnshore && "Onshore", r.appliesOffshore && "Offshore"]
                        .filter(Boolean)
                        .join(", ") || "—"}
                    </td>
                  )}
                  <td className="p-3">{r.expiryRule ?? r.inherited?.expiryRule ?? "NONE"}</td>
                  <td className="p-3 text-xs">{r.remindDays.join(", ") || "—"}</td>
                  <td className="p-3">{r.hrCheck ? "Yes" : "No"}</td>
                  <td className="p-3">
                    <Badge variant={r.isActive ? "default" : "secondary"}>
                      {r.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="p-3 text-right tabular-nums">{r.documentsHeld}</td>
                  <td className="p-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button type="button" size="sm" variant="ghost" onClick={() => openEdit(r)}>
                        Edit
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        aria-label={`History for ${r.nameEn}`}
                        onClick={() => void openHistory(r)}
                      >
                        <History className="size-4" />
                      </Button>
                      {r.isActive && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setDeactivateReason("");
                            setDeactivateErr(null);
                            setDeactivateTarget(r);
                          }}
                        >
                          Deactivate
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Vendor document requirements</h1>
          <p className="text-sm text-muted-foreground">
            Manage company and person document requirements shown to suppliers.
          </p>
        </div>
        <Button type="button" onClick={() => openCreate("COMPANY")}>
          <Plus className="size-4 mr-1.5" />
          Add requirement
        </Button>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
      ) : error ? (
        <div className="rounded-lg border p-5 space-y-3">
          <p className="text-sm text-destructive">{error}</p>
          <Button type="button" onClick={() => void loadAll()}>
            Retry
          </Button>
        </div>
      ) : (
        <div className="space-y-8">
          {renderGroup("Company documents", "COMPANY", companyItems)}
          {renderGroup("Person documents", "PERSON", personItems)}
        </div>
      )}

      {/* Add / Edit Sheet */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{editingId ? "Edit requirement" : "Add requirement"}</SheetTitle>
          </SheetHeader>

          <form onSubmit={(e) => void handleSave(e)} className="space-y-4 py-4">
            {saveErr && (
              <div
                role="alert"
                className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive flex items-center justify-between gap-2"
              >
                <span>{saveErr.message}</span>
                {saveErr.code === "REQUIREMENT_CHANGED" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void handleReloadStale()}
                  >
                    <RefreshCw className="size-3.5 mr-1" />
                    Reload
                  </Button>
                )}
              </div>
            )}

            {!editingId && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="req-code">Code</Label>
                  <Input
                    id="req-code"
                    value={form.code}
                    onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                    placeholder="e.g. TAX_CLEARANCE"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="req-scope">Group</Label>
                  <select
                    id="req-scope"
                    value={form.scope}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, scope: e.target.value as RequirementScope }))
                    }
                    className="w-full h-9 rounded-md border bg-background px-3 text-sm"
                  >
                    <option value="COMPANY">Company document</option>
                    <option value="PERSON">Person document</option>
                  </select>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="req-nameEn">Name (English)</Label>
                <Input
                  id="req-nameEn"
                  value={form.nameEn}
                  onChange={(e) => setForm((p) => ({ ...p, nameEn: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="req-nameAr">Name (Arabic)</Label>
                <Input
                  id="req-nameAr"
                  dir="rtl"
                  value={form.nameAr}
                  onChange={(e) => setForm((p) => ({ ...p, nameAr: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="req-descEn">Description (English)</Label>
                <Textarea
                  id="req-descEn"
                  rows={2}
                  value={form.descriptionEn}
                  onChange={(e) => setForm((p) => ({ ...p, descriptionEn: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="req-descAr">Description (Arabic)</Label>
                <Textarea
                  id="req-descAr"
                  dir="rtl"
                  rows={2}
                  value={form.descriptionAr}
                  onChange={(e) => setForm((p) => ({ ...p, descriptionAr: e.target.value }))}
                />
              </div>
            </div>

            {/* Person type picker + inherited read-only rules */}
            {form.scope === "PERSON" ? (
              <div className="rounded-md border p-3 space-y-3 bg-muted/20">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="req-empType">Employee document type</Label>
                  <Link
                    href="/app/settings/document-types"
                    className="text-xs underline text-primary"
                  >
                    Document types
                  </Link>
                </div>
                <select
                  id="req-empType"
                  value={form.employeeDocumentTypeId}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, employeeDocumentTypeId: e.target.value }))
                  }
                  className="w-full h-9 rounded-md border bg-background px-3 text-sm"
                >
                  <option value="">Select employee document type</option>
                  {options?.employeeDocumentTypes.map((t) => (
                    <option key={t.typeId} value={t.typeId}>
                      {t.name} ({t.code})
                    </option>
                  ))}
                </select>
                {selectedPersonType && (
                  <p className="text-xs text-muted-foreground">
                    Inherited rules: Expiry {selectedPersonType.expiryRule} · Files{" "}
                    {selectedPersonType.fileTypes.join(", ")} · Max {selectedPersonType.maxSizeMb} MB
                  </p>
                )}
                <div className="flex items-center gap-6">
                  <label className="flex items-center gap-2 text-sm">
                    <Switch
                      checked={form.appliesOnshore}
                      onCheckedChange={(v) => setForm((p) => ({ ...p, appliesOnshore: v }))}
                    />
                    Onshore
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <Switch
                      checked={form.appliesOffshore}
                      onCheckedChange={(v) => setForm((p) => ({ ...p, appliesOffshore: v }))}
                    />
                    Offshore
                  </label>
                </div>
              </div>
            ) : (
              <div className="rounded-md border p-3 space-y-3 bg-muted/20">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="req-expiryRule">Expiry date rule</Label>
                    <select
                      id="req-expiryRule"
                      value={form.expiryRule}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, expiryRule: e.target.value as ExpiryRule }))
                      }
                      className="w-full h-9 rounded-md border bg-background px-3 text-sm"
                    >
                      <option value="REQUIRED">Required</option>
                      <option value="OPTIONAL">Optional</option>
                      <option value="NONE">None</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="req-maxSize">Max size (MB)</Label>
                    <Input
                      id="req-maxSize"
                      type="number"
                      min={1}
                      max={options?.limits.maxSizeMb ?? 20}
                      value={form.maxSizeMb}
                      onChange={(e) => setForm((p) => ({ ...p, maxSizeMb: Number(e.target.value) }))}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Allowed file types</Label>
                  <div className="flex items-center gap-3">
                    {(options?.fileTypes ?? ["PDF", "JPEG", "PNG"]).map((ft) => {
                      const checked = form.fileTypes.includes(ft);
                      return (
                        <label key={ft} className="flex items-center gap-1.5 text-sm">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setForm((p) => ({
                                ...p,
                                fileTypes: e.target.checked
                                  ? [...p.fileTypes, ft]
                                  : p.fileTypes.filter((x) => x !== ft),
                              }));
                            }}
                          />
                          {ft}
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Remind days chips */}
            <div className="space-y-2">
              <Label htmlFor="req-remind-input">Reminder days before expiry</Label>
              <div className="flex items-center gap-2 flex-wrap">
                {form.remindDays.map((day) => (
                  <Badge key={day} variant="secondary" className="gap-1">
                    <span>{day}d</span>
                    <button
                      type="button"
                      aria-label={`Remove ${day} days`}
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          remindDays: p.remindDays.filter((d) => d !== day),
                        }))
                      }
                    >
                      <X className="size-3" />
                    </button>
                  </Badge>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <Input
                  id="req-remind-input"
                  type="number"
                  min={1}
                  max={365}
                  value={remindInput}
                  onChange={(e) => setRemindInput(e.target.value)}
                  placeholder="Days (1–365)"
                  className="w-36"
                />
                <Button type="button" variant="outline" size="sm" onClick={handleAddRemindDay}>
                  Add
                </Button>
              </div>
            </div>

            <div className="flex items-center gap-6 flex-wrap">
              <label className="flex items-center gap-2 text-sm">
                <Switch
                  checked={form.mandatory}
                  onCheckedChange={(v) => setForm((p) => ({ ...p, mandatory: v }))}
                />
                Required
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Switch
                  checked={form.hrCheck}
                  onCheckedChange={(v) => setForm((p) => ({ ...p, hrCheck: v }))}
                />
                HR check
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Switch
                  checked={form.isActive}
                  onCheckedChange={(v) => setForm((p) => ({ ...p, isActive: v }))}
                />
                Active
              </label>
            </div>

            {/* Live "What vendors will see" preview in EN & AR side by side */}
            <div className="space-y-2">
              <Label>What vendors will see</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div dir="ltr" className="rounded-lg border p-3 bg-card space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm">
                      {form.nameEn || "Document name"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {form.mandatory ? "Required" : "Optional"}
                    </span>
                  </div>
                  {form.descriptionEn && (
                    <p className="text-xs text-muted-foreground">{form.descriptionEn}</p>
                  )}
                </div>
                <div dir="rtl" className="rounded-lg border p-3 bg-card space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm">
                      {form.nameAr || "اسم المستند"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {form.mandatory ? "مطلوب" : "اختياري"}
                    </span>
                  </div>
                  {form.descriptionAr && (
                    <p className="text-xs text-muted-foreground">{form.descriptionAr}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="req-reason">Reason for change</Label>
              <Input
                id="req-reason"
                value={form.reason}
                onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
                placeholder="Explain why you are adding or updating this requirement"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setSheetOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                Save
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      {/* History Sheet */}
      <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle>History — {historyTitle}</SheetTitle>
          </SheetHeader>
          <div className="py-4 space-y-3">
            {historyLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : historyItems.length === 0 ? (
              <p className="text-sm text-muted-foreground">No changes recorded yet.</p>
            ) : (
              historyItems.map((h, idx) => (
                <div key={`${h.changedAt}-${idx}`} className="rounded-md border p-3 space-y-1.5 text-sm">
                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>{h.changedByName}</span>
                    <span>{h.changedText}</span>
                  </div>
                  <p className="font-medium">{h.reason}</p>
                  <ul className="text-xs text-muted-foreground space-y-0.5">
                    {h.changes.map((c, cIdx) => (
                      <li key={cIdx}>
                        {c.field}: {c.from ?? "—"} → {c.to ?? "—"}
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Deactivate Confirm Sheet */}
      <Sheet open={Boolean(deactivateTarget)} onOpenChange={(o) => !o && setDeactivateTarget(null)}>
        <SheetContent side="bottom" className="max-w-lg mx-auto rounded-t-xl">
          <SheetHeader>
            <SheetTitle>Deactivate {deactivateTarget?.nameEn}</SheetTitle>
          </SheetHeader>
          <div className="py-4 space-y-3">
            <p className="text-sm text-muted-foreground">
              Documents already held by vendors are kept. New uploads will no longer be required.
            </p>
            {deactivateErr && <p className="text-sm text-destructive">{deactivateErr}</p>}
            <div className="space-y-1.5">
              <Label htmlFor="deact-reason">Reason</Label>
              <Input
                id="deact-reason"
                value={deactivateReason}
                onChange={(e) => setDeactivateReason(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDeactivateTarget(null)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={saving}
                onClick={() => void handleConfirmDeactivate()}
              >
                Deactivate
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
