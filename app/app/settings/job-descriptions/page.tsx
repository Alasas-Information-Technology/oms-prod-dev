"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { History, Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  createJobDescription,
  deactivateJobDescription,
  getCatalog,
  getJobDescriptionHistory,
  listJobDescriptions,
  readApiError,
  searchDesignations,
  updateJobDescription,
} from "@/lib/request-flow/api";
import type {
  AreaOption,
  DesignationSummary,
  HrJobDescriptionItem,
  JobDescriptionHistoryItem,
  MissingJobDescriptionItem,
} from "@/lib/request-flow/types";

export default function JobDescriptionsSettingsPage() {
  const [tab, setTab] = useState<"active" | "missing">("active");
  const [areas, setAreas] = useState<AreaOption[]>([]);
  const [filterFamily, setFilterFamily] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [activeItems, setActiveItems] = useState<HrJobDescriptionItem[]>([]);
  const [missingItems, setMissingItems] = useState<MissingJobDescriptionItem[]>([]);

  // Add/Edit sheet
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<HrJobDescriptionItem | null>(null);
  const [formFamilyId, setFormFamilyId] = useState("");
  const [formDesignationId, setFormDesignationId] = useState("");
  const [formDesignationName, setFormDesignationName] = useState("");
  const [desigSearch, setDesigSearch] = useState("");
  const [desigResults, setDesigResults] = useState<DesignationSummary[]>([]);
  const [formTitle, setFormTitle] = useState("");
  const [formSummary, setFormSummary] = useState("");
  const [formResponsibilities, setFormResponsibilities] = useState("");
  const [formRequirements, setFormRequirements] = useState("");
  const [formReason, setFormReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // History sheet
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyTitle, setHistoryTitle] = useState("");
  const [historyItems, setHistoryItems] = useState<JobDescriptionHistoryItem[]>([]);

  // Deactivate dialog
  const [deactivateTarget, setDeactivateTarget] = useState<HrJobDescriptionItem | null>(null);
  const [deactivateReason, setDeactivateReason] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cat, res] = await Promise.all([
        areas.length === 0 ? getCatalog() : Promise.resolve(null),
        listJobDescriptions({
          jobFamilyId: filterFamily === "ALL" ? undefined : filterFamily,
          q: searchQuery.trim() || undefined,
          missing: tab === "missing",
        }),
      ]);
      if (cat) {
        setAreas(cat.functionalAreas ?? cat.areas ?? []);
      }
      if (tab === "missing") {
        setMissingItems(res.items as MissingJobDescriptionItem[]);
      } else {
        setActiveItems(res.items as HrJobDescriptionItem[]);
      }
    } catch (err) {
      toast.error(readApiError(err).message ?? "Could not load job descriptions.");
    } finally {
      setLoading(false);
    }
  }, [areas.length, filterFamily, searchQuery, tab]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!sheetOpen || editing || desigSearch.trim().length < 2) {
      return;
    }
    let cancelled = false;
    const t = setTimeout(() => {
      void searchDesignations(desigSearch.trim())
        .then((rows) => {
          if (!cancelled) setDesigResults(rows);
        })
        .catch(() => {});
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [sheetOpen, editing, desigSearch]);

  function openCreate(prefill?: { jobFamilyId: string; designationId: string; designationName: string }) {
    setEditing(null);
    setFormFamilyId(prefill?.jobFamilyId ?? areas[0]?.id ?? "");
    setFormDesignationId(prefill?.designationId ?? "");
    setFormDesignationName(prefill?.designationName ?? "");
    setDesigSearch("");
    setFormTitle("");
    setFormSummary("");
    setFormResponsibilities("");
    setFormRequirements("");
    setFormReason("");
    setFormError(null);
    setSheetOpen(true);
  }

  function openEdit(item: HrJobDescriptionItem) {
    setEditing(item);
    setFormFamilyId(item.jobFamilyId);
    setFormDesignationId(item.designationId);
    setFormDesignationName(item.designationName);
    setFormTitle(item.title);
    setFormSummary(item.summary);
    setFormResponsibilities(item.responsibilities);
    setFormRequirements(item.requirements);
    setFormReason("");
    setFormError(null);
    setSheetOpen(true);
  }

  async function handleSave() {
    setFormError(null);
    setSaving(true);
    try {
      if (editing) {
        await updateJobDescription(editing.jdId, {
          title: formTitle,
          summary: formSummary,
          responsibilities: formResponsibilities,
          requirements: formRequirements,
          reason: formReason,
          rowVersion: editing.rowVersion,
        });
        toast.success("Job description updated.");
      } else {
        await createJobDescription({
          jobFamilyId: formFamilyId,
          designationId: formDesignationId,
          title: formTitle,
          summary: formSummary,
          responsibilities: formResponsibilities,
          requirements: formRequirements,
          reason: formReason,
        });
        toast.success("Job description created.");
      }
      setSheetOpen(false);
      await loadData();
    } catch (err) {
      setFormError(readApiError(err).message ?? "Could not save job description.");
    } finally {
      setSaving(false);
    }
  }

  async function openHistory(item: HrJobDescriptionItem) {
    setHistoryTitle(item.title);
    setHistoryItems([]);
    setHistoryOpen(true);
    try {
      const res = await getJobDescriptionHistory(item.jdId);
      setHistoryItems(res.items);
    } catch (err) {
      toast.error(readApiError(err).message ?? "Could not load history.");
    }
  }

  async function confirmDeactivate() {
    if (!deactivateTarget) return;
    try {
      await deactivateJobDescription(deactivateTarget.jdId, deactivateReason);
      toast.success("Job description deactivated.");
      setDeactivateTarget(null);
      setDeactivateReason("");
      await loadData();
    } catch (err) {
      toast.error(readApiError(err).message ?? "Could not deactivate job description.");
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Job descriptions</h1>
          <p className="text-sm text-muted-foreground">
            Manage standard role descriptions by functional area and designation.
          </p>
        </div>
        <Button type="button" className="min-h-11 gap-2" data-testid="jd-add-button" onClick={() => openCreate()}>
          <Plus className="size-4" aria-hidden="true" />
          Add job description
        </Button>
      </div>

      <Card className="p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs value={tab} onValueChange={(v) => setTab(v as "active" | "missing")}>
            <TabsList>
              <TabsTrigger value="active" className="min-h-11" data-testid="jd-tab-active">
                Standard descriptions
              </TabsTrigger>
              <TabsTrigger value="missing" className="min-h-11" data-testid="jd-tab-missing">
                Missing
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex flex-wrap items-center gap-2">
            <Select value={filterFamily} onValueChange={setFilterFamily}>
              <SelectTrigger className="min-h-11 w-56" aria-label="Filter by functional area">
                <SelectValue placeholder="All functional areas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL" className="min-h-11">All functional areas</SelectItem>
                {areas.map((a) => (
                  <SelectItem key={a.id} value={a.id} className="min-h-11">{a.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title or role"
                className="min-h-11 w-56 pl-9"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        ) : tab === "missing" ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Functional area</TableHead>
                <TableHead>Designation</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {missingItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-sm text-muted-foreground py-8">
                    No missing combinations in use.
                  </TableCell>
                </TableRow>
              ) : (
                missingItems.map((m) => (
                  <TableRow key={`${m.jobFamilyId}-${m.designationId}`}>
                    <TableCell>{m.familyName}</TableCell>
                    <TableCell>{m.designationName}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        size="sm"
                        className="min-h-11"
                        onClick={() => openCreate({
                          jobFamilyId: m.jobFamilyId,
                          designationId: m.designationId,
                          designationName: m.designationName,
                        })}
                      >
                        Add description
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        ) : (
          <Table data-testid="jd-table">
            <TableHeader>
              <TableRow>
                <TableHead>Functional area</TableHead>
                <TableHead>Designation</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Version</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activeItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">
                    No job descriptions found.
                  </TableCell>
                </TableRow>
              ) : (
                activeItems.map((item) => (
                  <TableRow key={item.jdId}>
                    <TableCell>{item.familyName}</TableCell>
                    <TableCell>{item.designationName}</TableCell>
                    <TableCell className="font-medium">
                      {item.title}
                      {!item.isActive && <Badge variant="outline" className="ml-2">Inactive</Badge>}
                    </TableCell>
                    <TableCell className="tabular-nums">v{item.versionNo}</TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button type="button" variant="outline" size="sm" className="min-h-11" onClick={() => openEdit(item)}>
                        Edit
                      </Button>
                      <Button type="button" variant="ghost" size="sm" className="min-h-11 gap-1" onClick={() => void openHistory(item)}>
                        <History className="size-3.5" aria-hidden="true" />
                        History
                      </Button>
                      {item.isActive && (
                        <Button type="button" variant="ghost" size="sm" className="min-h-11 text-destructive" onClick={() => setDeactivateTarget(item)}>
                          Deactivate
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </Card>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{editing ? "Edit job description" : "Add job description"}</SheetTitle>
            <SheetDescription>
              {editing ? `Version ${editing.versionNo} · Saving bumps the version.` : "Create a standard description for a functional area and designation."}
            </SheetDescription>
          </SheetHeader>
          <div className="space-y-4 py-4">
            {formError && (
              <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive">
                {formError}
              </p>
            )}
            {!editing && (
              <>
                <div className="space-y-1.5">
                  <Label>Functional area</Label>
                  <Select value={formFamilyId} onValueChange={setFormFamilyId}>
                    <SelectTrigger className="min-h-11 w-full">
                      <SelectValue placeholder="Choose functional area" />
                    </SelectTrigger>
                    <SelectContent>
                      {areas.map((a) => (
                        <SelectItem key={a.id} value={a.id} className="min-h-11">{a.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Designation</Label>
                  {formDesignationName ? (
                    <div className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm">
                      <span>{formDesignationName}</span>
                      <Button type="button" variant="link" size="sm" className="min-h-11" onClick={() => { setFormDesignationId(""); setFormDesignationName(""); }}>
                        Change
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <Input
                        value={desigSearch}
                        onChange={(e) => {
                          const v = e.target.value;
                          setDesigSearch(v);
                          if (v.trim().length < 2) setDesigResults([]);
                        }}
                        placeholder="Search designation..."
                        className="min-h-11"
                      />
                      {desigResults.length > 0 && (
                        <div className="max-h-40 overflow-y-auto rounded-md border border-border divide-y divide-border">
                          {desigResults.map((d) => (
                            <button
                              key={d.id}
                              type="button"
                              className="w-full px-3 py-2 text-left text-sm hover:bg-muted min-h-11"
                              onClick={() => {
                                setFormDesignationId(d.id);
                                setFormDesignationName(d.name);
                                setDesigResults([]);
                              }}
                            >
                              {d.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="jd-title">Title</Label>
              <Input id="jd-title" value={formTitle} onChange={(e) => setFormTitle(e.target.value)} className="min-h-11" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="jd-summary">Summary</Label>
              <Textarea id="jd-summary" rows={3} value={formSummary} onChange={(e) => setFormSummary(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="jd-resp">Main responsibilities</Label>
              <Textarea id="jd-resp" rows={4} value={formResponsibilities} onChange={(e) => setFormResponsibilities(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="jd-req">Requirements</Label>
              <Textarea id="jd-req" rows={4} value={formRequirements} onChange={(e) => setFormRequirements(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="jd-reason">Reason for change</Label>
              <Input id="jd-reason" value={formReason} onChange={(e) => setFormReason(e.target.value)} placeholder="Why is this being created or updated?" className="min-h-11" />
            </div>
          </div>
          <SheetFooter>
            <Button type="button" variant="outline" className="min-h-11" onClick={() => setSheetOpen(false)}>Cancel</Button>
            <Button type="button" className="min-h-11" disabled={saving} onClick={() => void handleSave()}>
              {saving ? "Saving…" : "Save"}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
        <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Version history</SheetTitle>
            <SheetDescription>{historyTitle}</SheetDescription>
          </SheetHeader>
          <div className="space-y-4 py-4">
            {historyItems.map((h) => (
              <div key={h.historyId} className="rounded-lg border border-border p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between font-semibold">
                  <span>v{h.versionNo} · {h.action}</span>
                  <span className="text-muted-foreground">{h.changedByDisplayName ?? "System"}</span>
                </div>
                <p className="text-muted-foreground">Reason: {h.reason}</p>
                <p className="font-medium text-foreground">{h.title}</p>
                <p>{h.summary}</p>
                <p className="whitespace-pre-line">{h.responsibilities}</p>
                <p className="whitespace-pre-line">{h.requirements}</p>
              </div>
            ))}
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={Boolean(deactivateTarget)} onOpenChange={(o) => !o && setDeactivateTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deactivate job description</DialogTitle>
            <DialogDescription>{deactivateTarget?.title}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="deactivate-reason">Reason</Label>
            <Input id="deactivate-reason" value={deactivateReason} onChange={(e) => setDeactivateReason(e.target.value)} className="min-h-11" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" className="min-h-11" onClick={() => setDeactivateTarget(null)}>Cancel</Button>
            <Button type="button" variant="destructive" className="min-h-11" onClick={() => void confirmDeactivate()}>Deactivate</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
