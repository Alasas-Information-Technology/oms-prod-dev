"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useOrgUnitTypes } from "@/hooks/useOrganization";
import type { OrgUnitTypeDto } from "@/lib/types/organization.types";
import { JobFamilyScoring, scoringStateLabels } from "@/components/oms/settings/job-families/JobFamilyScoring";
import { JobFamilyCriteria } from "@/components/oms/settings/job-families/JobFamilyCriteria";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Pencil, RefreshCw, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  getJobFamily,
  KscrApiError,
  listJobFamilies,
  listOwnerUnits,
  saveJobFamilyOwnership,
} from "@/lib/kscr/api";
import type { KscrJobFamilyItem, KscrOwnerUnit } from "@/lib/kscr/types";

function getUnitTypeLabel(unitType: string, typesByCode: Map<string, OrgUnitTypeDto>): string {
  const code = unitType.toUpperCase();
  const matched = typesByCode.get(code);
  if (matched) return matched.name;
  return unitType;
}

interface OwnerUnitGroup {
  key: string;
  department: KscrOwnerUnit | null;
  departmentName: string;
  sections: KscrOwnerUnit[];
}

function groupOwnerUnits(
  units: KscrOwnerUnit[],
  query: string,
  deptCode: string,
  sectionCode: string,
): OwnerUnitGroup[] {
  const q = query.trim().toLowerCase();
  const departments = units.filter((u) => u.unitType.toUpperCase() === deptCode);
  const sections = units.filter((u) => u.unitType.toUpperCase() === sectionCode);

  const deptByName = new Map<string, KscrOwnerUnit>();
  for (const d of departments) {
    deptByName.set(d.orgName.toLowerCase(), d);
  }

  const sectionsByParent = new Map<string, KscrOwnerUnit[]>();
  for (const s of sections) {
    const parentKey = (s.parentName ?? "Other").toLowerCase();
    const list = sectionsByParent.get(parentKey) ?? [];
    list.push(s);
    sectionsByParent.set(parentKey, list);
  }

  const groups: OwnerUnitGroup[] = [];
  const handledParents = new Set<string>();

  for (const dept of departments) {
    const key = dept.orgName.toLowerCase();
    handledParents.add(key);
    const childSections = (sectionsByParent.get(key) ?? []).filter(
      (s) =>
        !q ||
        s.orgName.toLowerCase().includes(q) ||
        dept.orgName.toLowerCase().includes(q),
    );
    const deptMatches = !q || dept.orgName.toLowerCase().includes(q);
    if (deptMatches || childSections.length > 0) {
      groups.push({
        key: `dept-${dept.orgUnitId}`,
        department: deptMatches ? dept : null,
        departmentName: dept.orgName,
        sections: childSections,
      });
    }
  }

  for (const [parentKey, orphanSections] of sectionsByParent.entries()) {
    if (handledParents.has(parentKey)) continue;
    const filtered = orphanSections.filter(
      (s) =>
        !q ||
        s.orgName.toLowerCase().includes(q) ||
        (s.parentName ?? "").toLowerCase().includes(q),
    );
    if (filtered.length > 0) {
      groups.push({
        key: `other-${parentKey}`,
        department: null,
        departmentName: orphanSections[0]?.parentName ?? "Other",
        sections: filtered,
      });
    }
  }

  return groups;
}

export default function KscrJobFamiliesPage() {
  const [families, setFamilies] = useState<KscrJobFamilyItem[]>([]);
  const [ownerUnits, setOwnerUnits] = useState<KscrOwnerUnit[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [editingFamily, setEditingFamily] = useState<KscrJobFamilyItem | null>(null);
  const [activeTab, setActiveTab] = useState("details");
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedOrgUnitId, setSelectedOrgUnitId] = useState<string | null>(null);
  const [jobDescription, setJobDescription] = useState("");
  const [unitSearch, setUnitSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [familyRows, unitRows] = await Promise.all([
        listJobFamilies(),
        listOwnerUnits(),
      ]);
      setFamilies(familyRows);
      setOwnerUnits(unitRows);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Couldn't load job families. Try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(loadData, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const openEditSheet = useCallback(async (family: KscrJobFamilyItem, tab = "details") => {
    setActiveTab(tab);
    setEditingFamily(family);
    setSelectedOrgUnitId(family.ownerUnit?.orgUnitId ?? null);
    setJobDescription("");
    setUnitSearch("");
    setFormError(null);
    setDetailLoading(true);
    try {
      const detail = await getJobFamily(family.jobFamilyId);
      setSelectedOrgUnitId(detail.ownerUnit?.orgUnitId ?? null);
      setJobDescription(detail.jobDescription ?? "");
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Couldn't load job family details.",
      );
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("family");
    const family = families.find((entry) => entry.jobFamilyId === id);
    if (!family) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("family");
    window.history.replaceState(null, "", url);
    const timer = window.setTimeout(() => void openEditSheet(family, "scoring"), 0);
    return () => window.clearTimeout(timer);
  }, [families, openEditSheet]);

  const { data: orgUnitTypes } = useOrgUnitTypes();
  const typesByCode = useMemo(
    () => new Map((orgUnitTypes ?? []).map((t) => [t.code.toUpperCase(), t])),
    [orgUnitTypes],
  );
  const deptTypeCode =
    orgUnitTypes?.find((t) => t.code.toUpperCase() === "DEPARTMENT")?.code.toUpperCase() ?? "DEPARTMENT";
  const sectionTypeCode =
    orgUnitTypes?.find((t) => t.code.toUpperCase() === "SECTION")?.code.toUpperCase() ?? "SECTION";

  const selectedUnit = useMemo(
    () => ownerUnits.find((u) => u.orgUnitId === selectedOrgUnitId) ?? null,
    [ownerUnits, selectedOrgUnitId],
  );

  const groupedUnits = useMemo(
    () => groupOwnerUnits(ownerUnits, unitSearch, deptTypeCode, sectionTypeCode),
    [ownerUnits, unitSearch, deptTypeCode, sectionTypeCode],
  );

  const handleSave = async () => {
    if (!editingFamily) return;
    setSaving(true);
    setFormError(null);
    try {
      const trimmedDesc = jobDescription.trim();
      await saveJobFamilyOwnership(editingFamily.jobFamilyId, {
        ownerUnitId: selectedOrgUnitId,
        jobDescription: trimmedDesc ? jobDescription : null,
      });
      toast.success(`Updated ${editingFamily.familyName}`);
      setEditingFamily(null);
      await loadData();
    } catch (err) {
      const message =
        err instanceof KscrApiError || err instanceof Error
          ? err.message
          : "Couldn't save job family.";
      setFormError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container mx-auto max-w-6xl space-y-6 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Job families</h1>
          <p className="text-sm text-muted-foreground">
            Assign each job family to its owning department or section and maintain its job description.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void loadData()} disabled={loading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">All job families</CardTitle>
          <CardDescription>
            Each active job family maps to one owning unit and links to job profiles.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3" data-testid="job-families-loading">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : loadError ? (
            <div
              className="flex flex-col items-start gap-3 rounded-md border border-destructive/40 bg-destructive/5 p-4"
              data-testid="job-families-error"
            >
              <p className="text-sm text-destructive">{loadError}</p>
              <Button variant="outline" size="sm" onClick={() => void loadData()}>
                Try again
              </Button>
            </div>
          ) : families.length === 0 ? (
            <div
              className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground"
              data-testid="job-families-empty"
            >
              No job families are configured yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Owning unit</TableHead>
                    <TableHead>Job description</TableHead>
                    <TableHead>Scoring</TableHead>
                    <TableHead className="text-right">Profiles</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {families.map((family) => (
                    <TableRow key={family.jobFamilyId} data-testid={`job-family-row-${family.familyCode}`}>
                      <TableCell className="font-mono text-xs">{family.familyCode}</TableCell>
                      <TableCell className="font-medium">{family.familyName}</TableCell>
                      <TableCell>
                        {family.ownerUnit ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <span>{family.ownerUnit.orgName}</span>
                            <Badge variant="secondary">
                              {getUnitTypeLabel(family.ownerUnit.unitType, typesByCode)}
                            </Badge>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">Unassigned</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={family.hasJobDescription ? "default" : "outline"}>
                          {family.hasJobDescription ? "Yes" : "No"}
                        </Badge>
                      </TableCell>
                      <TableCell>{scoringStateLabels[family.scoringState] ?? "Not set"}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {family.profileCount}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="min-h-11"
                          onClick={() => void openEditSheet(family)}
                          aria-label={`Edit ${family.familyName}`}
                        >
                          <Pencil className="mr-1.5 h-3.5 w-3.5" />
                          Edit
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Sheet open={editingFamily !== null} onOpenChange={(open) => !open && setEditingFamily(null)}>
        <SheetContent className="flex w-full flex-col overflow-y-auto sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>
              {editingFamily ? `${editingFamily.familyName} (${editingFamily.familyCode})` : "Edit job family"}
            </SheetTitle>
            <SheetDescription>
              Manage family details and scoring weights.
            </SheetDescription>
          </SheetHeader>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="px-4">
            <TabsList aria-label="Job family settings" className="h-auto flex-wrap">
              <TabsTrigger value="details" className="min-h-11">Details</TabsTrigger>
              <TabsTrigger value="scoring" className="min-h-11">Weights</TabsTrigger>
              <TabsTrigger value="criteria" className="min-h-11">Scoring criteria</TabsTrigger>
            </TabsList>
            <TabsContent value="details">
          {detailLoading ? (
            <div className="space-y-4 py-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-44 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          ) : (
            <div className="flex-1 space-y-5 py-4">
              {formError && (
                <div
                  role="alert"
                  data-testid="job-family-form-error"
                  className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                >
                  {formError}
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="owner-unit-search">Owning unit</Label>
                  {selectedUnit && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      onClick={() => setSelectedOrgUnitId(null)}
                    >
                      <X className="mr-1 h-3 w-3" />
                      Clear selection
                    </Button>
                  )}
                </div>

                <div className="rounded-md border bg-muted/30 px-3 py-2 text-sm">
                  {selectedUnit ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{selectedUnit.orgName}</span>
                      <Badge variant="secondary">
                        {getUnitTypeLabel(selectedUnit.unitType, typesByCode)}
                      </Badge>
                    </div>
                  ) : (
                    <span className="text-muted-foreground">No owning unit selected</span>
                  )}
                </div>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="owner-unit-search"
                    value={unitSearch}
                    onChange={(e) => setUnitSearch(e.target.value)}
                    placeholder="Search departments or sections..."
                    className="pl-8"
                  />
                </div>

                <div
                  className="max-h-56 space-y-3 overflow-y-auto rounded-md border p-2"
                  role="listbox"
                  aria-label="Owning units"
                >
                  {groupedUnits.length === 0 ? (
                    <p className="py-4 text-center text-xs text-muted-foreground">
                      No matching departments or sections.
                    </p>
                  ) : (
                    groupedUnits.map((group) => (
                      <div key={group.key} className="space-y-1">
                        {group.department ? (
                          <button
                            type="button"
                            onClick={() => setSelectedOrgUnitId(group.department!.orgUnitId)}
                            className={`flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-sm transition-colors ${
                              selectedOrgUnitId === group.department.orgUnitId
                                ? "bg-primary text-primary-foreground"
                                : "font-medium hover:bg-muted"
                            }`}
                          >
                            <span>{group.department.orgName}</span>
                            <span className="text-xs opacity-80">
                              {getUnitTypeLabel(group.department.unitType, typesByCode)}
                            </span>
                          </button>
                        ) : (
                          <div className="px-2 py-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            {group.departmentName}
                          </div>
                        )}

                        {group.sections.map((section) => (
                          <button
                            key={section.orgUnitId}
                            type="button"
                            onClick={() => setSelectedOrgUnitId(section.orgUnitId)}
                            className={`flex w-full items-center justify-between rounded py-1.5 pl-5 pr-2 text-left text-sm transition-colors ${
                              selectedOrgUnitId === section.orgUnitId
                                ? "bg-primary text-primary-foreground"
                                : "hover:bg-muted"
                            }`}
                          >
                            <span>{section.orgName}</span>
                            <span className="text-xs opacity-80">
                              {getUnitTypeLabel(section.unitType, typesByCode)}
                            </span>
                          </button>
                        ))}
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="job-description-input">Job description</Label>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {jobDescription.length} characters
                  </span>
                </div>
                <Textarea
                  id="job-description-input"
                  rows={6}
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Enter the job description for this family..."
                />
              </div>
            </div>
          )}

          <SheetFooter className="gap-2 border-t pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditingFamily(null)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void handleSave()}
              disabled={detailLoading || saving}
            >
              {saving ? "Saving..." : "Save"}
            </Button>
          </SheetFooter>
            </TabsContent>
            <TabsContent value="scoring">
              {editingFamily && (
                <JobFamilyScoring
                  key={editingFamily.jobFamilyId}
                  familyId={editingFamily.jobFamilyId}
                  onSaved={(scoringState) => setFamilies((rows) => rows.map((row) =>
                    row.jobFamilyId === editingFamily.jobFamilyId ? { ...row, scoringState } : row
                  ))}
                />
              )}
            </TabsContent>
            <TabsContent value="criteria">
              {editingFamily && <JobFamilyCriteria key={editingFamily.jobFamilyId} familyId={editingFamily.jobFamilyId} />}
            </TabsContent>
          </Tabs>
        </SheetContent>
      </Sheet>
    </div>
  );
}