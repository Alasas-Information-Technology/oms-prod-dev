"use client";

import * as React from "react";
import Link from "next/link";
import { Building2, CheckCircle2, ChevronDown, History, Plus, RefreshCw, Search, Users, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  createRequirement,
  getRequirementHistoryPage,
  getRequirementOptions,
  getRequirement,
  getRequirementPage,
  updateRequirement,
} from "@/lib/vendor-compliance/api";
import type {
  ExpiryRule,
  FileTypeOption,
  RequirementScope,
  VendorDocumentRequirement,
} from "@/lib/vendor-compliance/types";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SettingsHeading, SettingsSummary, settingsColumnsClass, settingsToolbarClass, settingsWorkspaceClass } from "@/components/oms/settings/SettingsWorkspace";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/useDebounce";
import { SettingsPagination } from "@/components/oms/settings/SettingsPagination";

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
  const client = useQueryClient();
  const [scope, setScope] = React.useState<RequirementScope>("COMPANY");
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const query = useDebounce(search.trim(), 250);
  const list = useQuery({
    queryKey: ["vendor-requirements", scope, page, query],
    queryFn: ({ signal }) => getRequirementPage(scope, page, query, signal),
  });
  const rows = list.data?.items ?? [];
  const counts = list.data?.counts;
  const loading = list.isFetching;
  const error = list.error ? extractError(list.error).message : null;

  React.useEffect(() => {
    if (list.data && page > list.data.pageInfo.totalPages) setPage(list.data.pageInfo.totalPages);
  }, [list.data, page]);

  // Add / Edit sheet
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [form, setForm] = React.useState<FormState>(() => emptyForm());
  const [remindInput, setRemindInput] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [saveErr, setSaveErr] = React.useState<{ code?: string; message: string } | null>(null);

  const [historyTarget, setHistoryTarget] = React.useState<VendorDocumentRequirement | null>(null);
  const [historyPage, setHistoryPage] = React.useState(1);
  const history = useQuery({
    queryKey: ["vendor-requirement-history", historyTarget?.requirementId, historyPage],
    queryFn: ({ signal }) => getRequirementHistoryPage(historyTarget!.requirementId, historyPage, signal),
    enabled: Boolean(historyTarget),
  });
  const historyItems = history.data?.items ?? [];

  // Deactivate confirm sheet
  const [deactivateTarget, setDeactivateTarget] = React.useState<VendorDocumentRequirement | null>(null);
  const [deactivateReason, setDeactivateReason] = React.useState("");
  const [deactivateErr, setDeactivateErr] = React.useState<string | null>(null);

  const optionQuery = useQuery({ queryKey: ["vendor-requirement-options"], queryFn: getRequirementOptions, enabled: sheetOpen });
  const options = optionQuery.data;
  const refreshRequirements = () => Promise.all([
    client.invalidateQueries({ queryKey: ["vendor-requirements"] }),
    client.invalidateQueries({ queryKey: ["vendor-requirement-history"] }),
  ]);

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

  const openHistory = (requirement: VendorDocumentRequirement) => {
    setHistoryPage(1);
    setHistoryTarget(requirement);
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
      if (!editingId) {
        setScope(form.scope);
        setPage(1);
        setSearch("");
      }
      setSheetOpen(false);
      toast.success("Requirement saved.");
      await refreshRequirements();
    } catch (err) {
      setSaveErr(extractError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleReloadStale = async () => {
    if (!editingId) return;
    try {
      setForm(fromRequirement(await getRequirement(editingId)));
      setSaveErr(null);
    } catch (err) {
      setSaveErr(extractError(err));
    }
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
      await refreshRequirements();
    } catch (err) {
      setDeactivateErr(extractError(err).message);
    } finally {
      setSaving(false);
    }
  };

  const groups = [
    { scope: "COMPANY", label: "Company documents", count: counts?.company, icon: <Building2 /> },
    { scope: "PERSON", label: "Person documents", count: counts?.person, icon: <Users /> },
  ] as const;

  return (
    <div className={settingsWorkspaceClass}>
      <SettingsHeading
        title="Vendor document requirements"
        description="Manage the company and person documents suppliers are asked to provide."
        action={<Button className="bg-foreground text-background hover:bg-foreground/90" type="button" onClick={() => openCreate(scope)}><Plus aria-hidden="true" />Add requirement</Button>}
      />

      <div className={settingsColumnsClass}>
        <Tabs value={scope} onValueChange={value => { setScope(value as RequirementScope); setPage(1); }} className="min-w-0 gap-4">
          <TabsList aria-label="Requirement groups" className="flex-wrap gap-x-4 gap-y-0 sm:gap-x-6">
            {groups.map(group => (
              <TabsTrigger key={group.scope} value={group.scope} className="min-h-10 gap-2 px-1">
                {group.label}
                {group.count !== undefined && <span className="rounded-full bg-muted px-2 py-0.5 text-xs tabular-nums">{group.count}</span>}
              </TabsTrigger>
            ))}
          </TabsList>
          <div role="group" aria-label="Requirement filters and refresh" className={settingsToolbarClass}>
            <div className="relative min-w-0 flex-1">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input aria-label="Search requirements" placeholder="Search by name or code" value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} className="h-8 min-h-0 bg-card pl-9 text-xs" />
            </div>
            <Button type="button" variant="ghost" size="sm" aria-label="Refresh requirements" title="Refresh requirements" disabled={loading} onClick={() => void list.refetch()}>
              <RefreshCw className={loading ? "motion-safe:animate-spin" : undefined} />
            </Button>
          </div>
          {loading && <p role="status" className="sr-only">{list.data ? "Updating requirements" : "Loading requirements"}</p>}
          {error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm">{error} Use Refresh to try again.</p>}
          {!list.data && loading && <Skeleton className="h-48 w-full rounded-xl" />}
          {list.data && (
              <TabsContent value={scope} className="min-w-0 space-y-4">
                {rows.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
                    {query ? "No requirements match your search." : "No requirements configured."}
                  </p>
                ) : (
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,32rem),1fr))] items-start gap-3">
                    {rows.map(r => (
                      <article key={r.requirementId} className="min-w-0 space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="break-all font-mono text-xs text-muted-foreground">{r.code}</span>
                          <Badge variant="outline" className={r.isActive ? "border-emerald-600/25 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300" : "bg-muted text-muted-foreground"}>{r.isActive ? "Active" : "Inactive"}</Badge>
                          <span className="text-xs text-muted-foreground">{r.mandatory ? "Required" : "Optional"}</span>
                        </div>
                        <div>
                          <h2 className="break-words text-lg font-semibold tracking-tight">{r.nameEn}</h2>
                          {r.nameAr && <p lang="ar" dir="rtl" className="w-fit break-words text-sm text-muted-foreground">{r.nameAr}</p>}
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
                          <span className="text-xs text-muted-foreground">{r.documentsHeld} {r.documentsHeld === 1 ? "document" : "documents"} held</span>
                          <div className="flex flex-wrap items-center gap-1">
                            <Button type="button" size="sm" variant="outline" onClick={() => openEdit(r)}>Edit</Button>
                            <Button type="button" size="sm" variant="ghost" onClick={() => void openHistory(r)}><History aria-hidden="true" />History</Button>
                            {r.isActive && <Button type="button" size="sm" variant="ghost" onClick={() => {
                              setDeactivateReason("");
                              setDeactivateErr(null);
                              setDeactivateTarget(r);
                            }}>Deactivate</Button>}
                          </div>
                        </div>
                        <details className="group">
                          <summary className="flex min-h-8 w-fit cursor-pointer list-none items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden">
                            Requirement details <ChevronDown aria-hidden="true" className="size-3.5 motion-safe:transition-transform group-open:rotate-180" />
                          </summary>
                          <dl className="mt-2 grid grid-cols-2 gap-3 rounded-lg bg-muted/40 p-3 text-sm">
                            <div><dt className="text-xs text-muted-foreground">Expiry date</dt><dd className="capitalize">{(r.expiryRule ?? r.inherited?.expiryRule ?? "NONE").toLowerCase()}</dd></div>
                            <div><dt className="text-xs text-muted-foreground">Reminders before expiry</dt><dd>{r.remindDays.length ? `${r.remindDays.join(", ")} days` : "None"}</dd></div>
                            <div><dt className="text-xs text-muted-foreground">HR check</dt><dd>{r.hrCheck ? "Required" : "Not required"}</dd></div>
                            {scope === "PERSON" && <div><dt className="text-xs text-muted-foreground">Location</dt><dd>{[r.appliesOnshore && "Onshore", r.appliesOffshore && "Offshore"].filter(Boolean).join(", ") || "—"}</dd></div>}
                          </dl>
                        </details>
                      </article>
                    ))}
                  </div>
                )}
                <SettingsPagination meta={list.data.pageInfo} count={rows.length} loading={loading || query !== search.trim()} onPageChange={setPage} />
              </TabsContent>
          )}
        </Tabs>
        <SettingsSummary title="Requirements overview" rows={[
          ...groups.map(group => ({ label: group.label, value: group.count ?? "—", icon: group.icon })),
          { label: "Active requirements", value: counts?.active ?? "—", icon: <CheckCircle2 /> },
        ]} />
      </div>

      {/* Add / Edit Sheet */}
      <Sheet open={sheetOpen} onOpenChange={open => { if (!saving) setSheetOpen(open); }}>
        <SheetContent className="w-full gap-0 sm:max-w-2xl">
          <SheetHeader className="shrink-0 border-b border-border pr-16 sm:pl-6">
            <SheetTitle>{editingId ? "Edit requirement" : "Add document requirement"}</SheetTitle>
            <SheetDescription>Set what suppliers upload, who it applies to, and how it is checked.</SheetDescription>
          </SheetHeader>

          <form onSubmit={(e) => void handleSave(e)} className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6">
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
              <fieldset className="grid gap-2 sm:grid-cols-2">
                <legend className="mb-2 text-sm font-semibold">Who provides this document?</legend>
                {groups.map(group => (
                  <label key={group.scope} className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 has-checked:border-foreground/35 has-checked:bg-muted/40">
                    <input type="radio" name="requirement-scope" value={group.scope} checked={form.scope === group.scope}
                      onChange={() => setForm(previous => ({ ...previous, scope: group.scope }))} className="mt-1 accent-foreground" />
                    <span className="text-sm"><span className="block font-medium">{group.label}</span>
                      <span className="text-xs text-muted-foreground">{group.scope === "COMPANY" ? "Uploaded for the supplier company" : "Uploaded for each applicable person"}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
            )}

            <h3 className="border-b border-border pb-2 text-sm font-semibold">Document details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="req-nameEn">Name in English</Label>
                <Input
                  id="req-nameEn" required minLength={2}
                  value={form.nameEn}
                  onChange={(e) => setForm((p) => ({ ...p, nameEn: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="req-nameAr">Name in Arabic</Label>
                <Input
                  id="req-nameAr" required={form.isActive} minLength={2}
                  dir="rtl"
                  value={form.nameAr}
                  onChange={(e) => setForm((p) => ({ ...p, nameAr: e.target.value }))}
                />
              </div>
            </div>

            {!editingId && <div className="space-y-1.5">
              <Label htmlFor="req-code">Requirement code</Label>
              <Input id="req-code" required pattern="[A-Z][A-Z0-9_]{1,39}" aria-describedby="req-code-hint"
                value={form.code} onChange={event => setForm(previous => ({ ...previous, code: event.target.value.toUpperCase() }))} placeholder="TRADE_LICENSE" />
              <p id="req-code-hint" className="text-xs text-muted-foreground">Use 2–40 characters. Start with a letter and use uppercase letters, numbers, or underscores.</p>
            </div>}
            <details className="group rounded-xl border border-border px-3 py-2">
              <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
                Optional descriptions <ChevronDown aria-hidden="true" className="size-4 motion-safe:transition-transform group-open:rotate-180" />
              </summary>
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
            </details>
            <h3 className="border-b border-border pb-2 text-sm font-semibold">Upload and review rules</h3>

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
                  id="req-empType" required
                  value={form.employeeDocumentTypeId}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, employeeDocumentTypeId: e.target.value }))
                  }
                  className="w-full h-9 rounded-md border bg-background px-3 text-sm"
                >
                  <option value="">{optionQuery.isPending ? "Loading document types…" : "Select employee document type"}</option>
                  {options?.employeeDocumentTypes.map((t) => (
                    <option key={t.typeId} value={t.typeId}>
                      {t.name} ({t.code})
                    </option>
                  ))}
                </select>
                {optionQuery.isError && <Button type="button" size="sm" variant="outline" onClick={() => void optionQuery.refetch()}>Retry loading document types</Button>}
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
                id="req-reason" required minLength={3}
                value={form.reason}
                onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
                placeholder="Explain why you are adding or updating this requirement"
              />
            </div>

            </div>
            <div className="flex shrink-0 items-center justify-end gap-2 border-t border-border bg-card px-4 py-3 sm:px-6">
              <Button type="button" variant="outline" disabled={saving} onClick={() => setSheetOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-foreground text-background hover:bg-foreground/90" disabled={saving}>
                {saving ? "Saving…" : editingId ? "Save changes" : "Add requirement"}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      {/* History Sheet */}
      <Sheet open={Boolean(historyTarget)} onOpenChange={open => { if (!open) setHistoryTarget(null); }}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle>History — {historyTarget?.nameEn}</SheetTitle>
          </SheetHeader>
          <div className="space-y-3 px-4 pb-6 sm:px-6">
            {history.isLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : history.isError ? (
              <div role="alert" className="space-y-2 text-sm">
                <p>Could not load requirement history.</p>
                <Button type="button" size="sm" variant="outline" onClick={() => void history.refetch()}>Retry</Button>
              </div>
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
            {history.data && <SettingsPagination meta={history.data.pageInfo} count={historyItems.length} loading={history.isFetching} onPageChange={setHistoryPage} />}
          </div>
        </SheetContent>
      </Sheet>

      {/* Deactivate Confirm Sheet */}
      <Sheet open={Boolean(deactivateTarget)} onOpenChange={(o) => !o && setDeactivateTarget(null)}>
        <SheetContent side="bottom" className="max-w-lg mx-auto rounded-t-xl">
          <SheetHeader>
            <SheetTitle>Deactivate {deactivateTarget?.nameEn}</SheetTitle>
          </SheetHeader>
          <div className="space-y-3 px-4 pb-6 sm:px-6">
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
