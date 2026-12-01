"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { History, Plus, Search, X } from "lucide-react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { SettingsHeading, settingsWorkspaceClass } from "@/components/oms/settings/SettingsWorkspace";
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
  const searchInputRef = useRef<HTMLInputElement>(null);
  const hasFilters = searchQuery !== "" || filterFamily !== "ALL";
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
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
  const areasLoadedRef = useRef(false);
  const requestVersion = useRef(0);
  const criteria = useRef({ filterFamily, searchQuery, tab });

  const loadData = useCallback(async () => {
    const { filterFamily, searchQuery, tab } = criteria.current;
    const version = ++requestVersion.current;
    setLoading(true);
    setLoadError(null);
    try {
      const [cat, res] = await Promise.all([
        !areasLoadedRef.current ? getCatalog() : Promise.resolve(null),
        listJobDescriptions({
          jobFamilyId: filterFamily === "ALL" ? undefined : filterFamily,
          q: searchQuery.trim() || undefined,
          missing: tab === "missing",
        }),
      ]);
      if (version !== requestVersion.current) return;
      if (cat) {
        areasLoadedRef.current = true;
        setAreas(cat.functionalAreas ?? cat.areas ?? []);
      }
      if (tab === "missing") {
        setMissingItems(res.items as MissingJobDescriptionItem[]);
      } else {
        setActiveItems(res.items as HrJobDescriptionItem[]);
      }
    } catch (err) {
      if (version !== requestVersion.current) return;
      setLoadError("Couldn't load the job descriptions. Try again.");
      toast.error(readApiError(err).message ?? "Couldn't load the job descriptions. Try again.");
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    criteria.current = { filterFamily, searchQuery, tab };
    void loadData();
    return () => { requestVersion.current++; };
  }, [filterFamily, loadData, searchQuery, tab]);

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
        .catch(() => { });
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
    <div className={settingsWorkspaceClass}>
      <SettingsHeading
        title="Job descriptions"
        description="Manage standard role descriptions by functional area and designation."
        action={
          <Button type="button" size="sm" className="min-h-10 bg-foreground px-3.5 text-background hover:bg-foreground/90"
            data-testid="jd-add-button" onClick={() => openCreate()}>
            <Plus aria-hidden="true" />
            Add job description
          </Button>
        }
      />

      <Tabs value={tab} onValueChange={(value) => setTab(value as "active" | "missing")} className="min-w-0 gap-3">
        <TabsList aria-label="Job description views" className="gap-4 sm:gap-6">
          <TabsTrigger value="active" className="min-h-10 px-2" data-testid="jd-tab-active">
            Standard descriptions
          </TabsTrigger>
          <TabsTrigger value="missing" className="min-h-10 px-2" data-testid="jd-tab-missing">
            Missing
          </TabsTrigger>
        </TabsList>
        <Card surface="bordered" padding="none" className="min-w-0 gap-0 overflow-hidden rounded-xl bg-card">
          <div role="group" aria-label="Job description filters" className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2.5 sm:px-4">
            <div className="min-w-0 basis-full sm:basis-64">
              <Input
                ref={searchInputRef}
                type="search"
                inputSize="md"
                aria-label="Search job descriptions"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search title or role"
                startIcon={<Search aria-hidden="true" />}
                className="bg-background shadow-none"
              />
            </div>
            <Select value={filterFamily} onValueChange={setFilterFamily}>
              <SelectTrigger size="md" className="w-52 max-w-full min-w-0 bg-background shadow-none" aria-label="Filter by functional area">
                <SelectValue placeholder="All functional areas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All functional areas</SelectItem>
                {areas.map((area) => (
                  <SelectItem key={area.id} value={area.id}>{area.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {hasFilters && (
              <Button type="button" variant="ghost" size="sm" className="min-h-9" onClick={() => {
                setFilterFamily("ALL");
                setSearchQuery("");
                searchInputRef.current?.focus();
              }}>
                <X aria-hidden="true" />
                Clear filters
              </Button>
            )}
            {!loading && !loadError && (
              <span role="status" className="ml-auto px-1 text-xs tabular-nums text-muted-foreground">
                {tab === "missing" ? `${missingItems.length} missing shown` : `${activeItems.length} ${activeItems.length === 1 ? "description" : "descriptions"} shown`}
              </span>
            )}
          </div>

          <TabsContent value={tab} aria-busy={loading} className="focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
            {loading ? (
              <div role="status" className="space-y-2 p-4" data-testid="jd-loading">
                <span className="sr-only">Loading job descriptions</span>
                <Skeleton className="h-11 w-full" />
                <Skeleton className="h-11 w-full" />
              </div>
            ) : loadError ? (
              <div role="alert" className="flex flex-col items-center gap-3 py-8 text-center" data-testid="jd-error">
                <p className="text-sm text-destructive">{loadError}</p>
                <Button type="button" variant="outline" className="min-h-11" onClick={() => void loadData()}>
                  Try again
                </Button>
              </div>
            ) : tab === "missing" ? (
              <Table className="min-w-[30rem]">
                <TableHeader className="bg-muted/30">
                  <TableRow>
                    <TableHead className="pl-4">Designation</TableHead>
                    <TableHead>Functional area</TableHead>
                    <TableHead className="pr-4 text-right">Action</TableHead>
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
                        <TableCell className="max-w-72 whitespace-normal break-words py-3 pl-4 font-medium">{m.designationName}</TableCell>
                        <TableCell className="max-w-56 whitespace-normal break-words text-muted-foreground">{m.familyName}</TableCell>
                        <TableCell className="pr-4 text-right">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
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
              <Table data-testid="jd-table" className="min-w-[45rem]">
                <TableHeader className="bg-muted/30">
                  <TableRow>
                    <TableHead className="pl-4">Title</TableHead>
                    <TableHead>Designation</TableHead>
                    <TableHead>Functional area</TableHead>
                    <TableHead>Version</TableHead>
                    <TableHead className="pr-4 text-right">Actions</TableHead>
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
                        <TableCell className="max-w-80 whitespace-normal break-words py-3 pl-4 font-semibold">
                          {item.title}
                          {!item.isActive && <Badge variant="outline" className="ml-2">Inactive</Badge>}
                        </TableCell>
                        <TableCell className="max-w-56 whitespace-normal break-words text-muted-foreground">{item.designationName}</TableCell>
                        <TableCell className="max-w-56 whitespace-normal break-words text-muted-foreground">{item.familyName}</TableCell>
                        <TableCell className="tabular-nums text-muted-foreground">v{item.versionNo}</TableCell>
                        <TableCell className="space-x-1 pr-4 text-right">
                          <Button type="button" variant="outline" size="sm" onClick={() => openEdit(item)}>
                            Edit
                          </Button>
                          <Button type="button" variant="ghost" size="sm" onClick={() => void openHistory(item)}>
                            <History className="size-3.5" aria-hidden="true" />
                            History
                          </Button>
                          {item.isActive && (
                            <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={() => setDeactivateTarget(item)}>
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
          </TabsContent>
        </Card>
      </Tabs>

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
