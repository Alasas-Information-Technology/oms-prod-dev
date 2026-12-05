"use client";

import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { History, Plus, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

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
  const [desigStatus, setDesigStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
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
  const [deactivateAnchor, setDeactivateAnchor] = useState<HTMLElement | null>(null);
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

  const designationQuery = desigSearch.trim();
  useEffect(() => {
    if (!sheetOpen || editing || formDesignationId || designationQuery.length < 2) {
      return;
    }
    let cancelled = false;
    const t = setTimeout(() => {
      void searchDesignations(designationQuery)
        .then((rows) => {
          if (cancelled) return;
          setDesigResults(rows);
          setDesigStatus("ready");
        })
        .catch(() => {
          if (!cancelled) setDesigStatus("error");
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [sheetOpen, editing, formDesignationId, designationQuery]);

  function updateDesignationSearch(value: string) {
    if (value.trim() !== desigSearch.trim()) {
      setDesigResults([]);
      setDesigStatus(value.trim().length >= 2 ? "loading" : "idle");
    }
    setDesigSearch(value);
  }

  function openCreate(prefill?: { jobFamilyId: string; designationId: string; designationName: string }) {
    setEditing(null);
    setFormFamilyId(prefill?.jobFamilyId ?? areas[0]?.id ?? "");
    setFormDesignationId(prefill?.designationId ?? "");
    setFormDesignationName(prefill?.designationName ?? "");
    setDesigSearch("");
    setDesigResults([]);
    setDesigStatus("idle");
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
                            <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={(event) => { setDeactivateAnchor(event.currentTarget); setDeactivateTarget(item); }}>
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

      <Sheet open={sheetOpen} onOpenChange={(open) => !saving && setSheetOpen(open)}>
        <SheetContent className="h-dvh w-full gap-0 sm:max-w-2xl motion-reduce:animate-none [&>button:focus-visible]:ring-2 [&>button:focus-visible]:ring-ring">
          <SheetHeader className="shrink-0 border-b border-border pr-16 sm:pl-6">
            <SheetTitle>
              {editing ? "Edit job description" : "Add job description"}
            </SheetTitle>
            <SheetDescription>
              {editing ? `Version ${editing.versionNo}. Saving creates a new version.` : "Create a standard description for a functional area and designation."}
            </SheetDescription>
          </SheetHeader>

          <form
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={(event) => {
              event.preventDefault();
              if (!saving) void handleSave();
            }}
          >
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6">
              <fieldset disabled={saving} className="min-w-0 space-y-5">
                {!editing && (
                  <section aria-labelledby="jd-role-heading" className="grid gap-3 sm:grid-cols-2">
                    <h3 id="jd-role-heading" className="border-b border-border pb-2 text-sm font-semibold sm:col-span-2">Role details</h3>
                    <div className="space-y-1.5">
                      <Label htmlFor="jd-area">Functional area</Label>
                      <Select value={formFamilyId} onValueChange={setFormFamilyId} disabled={saving}>
                        <SelectTrigger id="jd-area" className="min-h-11 w-full">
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
                      <Label htmlFor={formDesignationName ? undefined : "jd-designation"}>Designation</Label>
                      {formDesignationName ? (
                        <div className="flex min-h-11 items-center gap-3 rounded-md border border-border/80 bg-muted/30 px-3">
                          <span className="min-w-0 flex-1 break-words py-2 text-sm">{formDesignationName}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="min-h-11 shrink-0"
                            onClick={() => {
                              setFormDesignationId("");
                              setFormDesignationName("");
                              updateDesignationSearch("");
                            }}
                          >
                            Change
                          </Button>
                        </div>
                      ) : (
                        <>
                          <Input
                            id="jd-designation"
                            value={desigSearch}
                            onChange={(event) => updateDesignationSearch(event.target.value)}
                            onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }}
                            placeholder="Search by designation"
                            startIcon={<Search aria-hidden="true" />}
                            className="min-h-11 placeholder:text-muted-foreground"
                          />
                          <p role="status" className="text-xs text-muted-foreground empty:sr-only">
                            {desigStatus === "idle" && "Enter at least 2 characters."}
                            {desigStatus === "loading" && "Searching designations…"}
                            {desigStatus === "ready" && (desigResults.length
                              ? `${desigResults.length} ${desigResults.length === 1 ? "match" : "matches"} found.`
                              : "No matching designations. Try a different search.")}
                            {desigStatus === "error" && "Couldn’t search designations. Edit the search to try again."}
                          </p>
                          {desigResults.length > 0 && (
                            <div role="group" aria-label="Matching designations" className="max-h-40 divide-y divide-border/70 overflow-y-auto rounded-md border border-border/80">
                              {desigResults.map((d) => (
                                <Button
                                  key={d.id}
                                  type="button"
                                  variant="ghost"
                                  className="h-auto min-h-11 w-full justify-start whitespace-normal rounded-none px-3 py-2 text-left"
                                  onClick={() => {
                                    setFormDesignationId(d.id);
                                    setFormDesignationName(d.name);
                                    updateDesignationSearch("");
                                  }}
                                >
                                  {d.name}
                                </Button>
                              ))}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </section>
                )}
                <section aria-labelledby="jd-description-heading" className="space-y-4">
                  <h3 id="jd-description-heading" className="border-b border-border pb-2 text-sm font-semibold">Description</h3>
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
                </section>
                <div className="space-y-1.5">
                  <Label htmlFor="jd-reason">Reason for change</Label>
                  <Input id="jd-reason" value={formReason} onChange={(e) => setFormReason(e.target.value)} placeholder={editing ? "Why is this description changing?" : "Why is this description needed?"} className="min-h-11 placeholder:text-muted-foreground" />
                </div>
              </fieldset>
            </div>
            <SheetFooter className="shrink-0 border-t border-border bg-card px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
              {formError && (
                <p role="alert" className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
                  {formError}
                </p>
              )}
              <div className="flex items-center justify-end gap-2">
                <Button type="button" variant="outline" className="min-h-11" disabled={saving} onClick={() => setSheetOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="min-h-11 border-transparent bg-foreground text-background hover:bg-foreground/90" disabled={saving}>
                  {saving ? "Saving…" : editing ? "Save changes" : "Add description"}
                </Button>
              </div>
              <span className="sr-only" role="status">{saving ? "Saving job description…" : ""}</span>
            </SheetFooter>
          </form>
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

      <AlertDialog anchor={deactivateAnchor} open={Boolean(deactivateTarget)} onOpenChange={(o) => !o && setDeactivateTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate job description</AlertDialogTitle>
            <AlertDialogDescription>{deactivateTarget?.title}</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="deactivate-reason">Reason</Label>
            <Input id="deactivate-reason" value={deactivateReason} onChange={(e) => setDeactivateReason(e.target.value)} className="min-h-11" />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel asChild><Button type="button" variant="outline" className="min-h-11" onClick={() => setDeactivateTarget(null)}>Cancel</Button></AlertDialogCancel>
            <Button type="button" variant="destructive" className="min-h-11" onClick={() => void confirmDeactivate()}>Deactivate</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
