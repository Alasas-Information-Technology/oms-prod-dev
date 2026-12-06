"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  getJobProfile,
  KscrApiError,
  listJobFamilies,
  listJobProfiles,
  listJobProfileWeightHistory,
  saveJobProfileFamilies,
  saveJobProfileWeights,
  updateJobProfile,
} from "@/lib/kscr/api";
import type {
  KscrJobFamilyItem,
  KscrJobProfileDetail,
  KscrJobProfileItem,
  KscrWeightChange,
  KscrWeightHistoryBatch,
  KscrWeightsState,
} from "@/lib/kscr/types";

interface EditablePillarWeight {
  pillarCode: string;
  pillarName: string;
  scoringMode: string;
  weightPct: string;
  minPassingScore: string;
}

function weightsBadgeProps(state: KscrWeightsState): {
  label: string;
  variant: "default" | "secondary" | "outline";
} {
  if (state === "OK") return { label: "Complete", variant: "default" };
  if (state === "INCOMPLETE") return { label: "Incomplete", variant: "secondary" };
  return { label: "Not set", variant: "outline" };
}

function formatScoringMode(mode: string): string {
  return mode.toUpperCase() === "RATED" ? "Rated" : "Rule-based";
}

function formatTotalNumber(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function formatHistoryValue(val: string | null): string {
  if (val == null || val === "") return "—";
  const num = Number(val);
  return Number.isFinite(num) ? formatTotalNumber(num) : val;
}

function formatHistoryChange(change: KscrWeightChange): string {
  const fieldLabel = change.field === "weight_pct" ? "weight" : "pass mark";
  return `${change.pillarCode} ${fieldLabel} ${formatHistoryValue(change.oldValue)} → ${formatHistoryValue(change.newValue)}`;
}

function formatHistoryDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString();
}

export default function KscrJobProfilesPage() {
  const [profiles, setProfiles] = useState<KscrJobProfileItem[]>([]);
  const [families, setFamilies] = useState<KscrJobFamilyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [familyFilter, setFamilyFilter] = useState<string>("ALL");

  const [selectedProfile, setSelectedProfile] = useState<KscrJobProfileItem | null>(null);
  const [activeTab, setActiveTab] = useState("profile");
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  // Tab 1: Profile
  const [profileCode, setProfileCode] = useState("");
  const [profileName, setProfileName] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // Tab 2: Families
  const [selectedFamilyIds, setSelectedFamilyIds] = useState<string[]>([]);
  const [savingFamilies, setSavingFamilies] = useState(false);

  // Tab 3: Weights + History
  const [weightRows, setWeightRows] = useState<EditablePillarWeight[]>([]);
  const [weightReason, setWeightReason] = useState("");
  const [savingWeights, setSavingWeights] = useState(false);
  const [history, setHistory] = useState<KscrWeightHistoryBatch[]>([]);

  const loadFamilies = useCallback(async () => {
    try {
      const rows = await listJobFamilies();
      setFamilies(rows);
    } catch {
      // Family filter list is non-fatal if profiles load; profiles error handles main state.
    }
  }, []);

  const loadProfiles = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const jobFamilyId = familyFilter !== "ALL" ? familyFilter : null;
      const rows = await listJobProfiles({ q: searchQuery, jobFamilyId });
      setProfiles(rows);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Couldn't load job profiles. Try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [familyFilter, searchQuery]);

  useEffect(() => {
    void loadFamilies();
  }, [loadFamilies]);

  useEffect(() => {
    void loadProfiles();
  }, [loadProfiles]);

  const applyDetail = useCallback((detail: KscrJobProfileDetail) => {
    setProfileCode(detail.profileCode ?? "");
    setProfileName(detail.profileName ?? "");
    setSelectedFamilyIds(detail.families.map((f) => f.jobFamilyId));
    setWeightRows(
      detail.weights.map((w) => ({
        pillarCode: w.pillarCode,
        pillarName: w.pillarName,
        scoringMode: w.scoringMode,
        weightPct: w.weightPct == null ? "0" : String(w.weightPct),
        minPassingScore: w.minPassingScore == null ? "" : String(w.minPassingScore),
      })),
    );
    setWeightReason("");
  }, []);

  const openProfileSheet = useCallback(
    async (profile: KscrJobProfileItem) => {
      setSelectedProfile(profile);
      setActiveTab("profile");
      setDetailError(null);
      setDetailLoading(true);
      try {
        const [detail, weightHistory] = await Promise.all([
          getJobProfile(profile.salaryGradeId),
          listJobProfileWeightHistory(profile.salaryGradeId),
        ]);
        applyDetail(detail);
        setHistory(weightHistory);
      } catch (err) {
        setDetailError(
          err instanceof Error ? err.message : "Couldn't load job profile details.",
        );
      } finally {
        setDetailLoading(false);
      }
    },
    [applyDetail],
  );

  const activeFamilies = useMemo(
    () => families.filter((f) => f.isActive),
    [families],
  );

  const weightTotal = useMemo(() => {
    return weightRows.reduce((sum, row) => {
      const num = Number(row.weightPct);
      return sum + (Number.isFinite(num) ? num : 0);
    }, 0);
  }, [weightRows]);

  const canSaveWeights =
    Math.abs(weightTotal - 100) < 0.001 && weightReason.trim().length >= 3 && !savingWeights;

  const handleSaveProfile = async () => {
    if (!selectedProfile) return;
    setSavingProfile(true);
    setDetailError(null);
    try {
      const updated = await updateJobProfile(selectedProfile.salaryGradeId, {
        profileCode: profileCode.trim(),
        profileName: profileName.trim(),
      });
      applyDetail(updated);
      toast.success("Profile details saved");
      await loadProfiles();
    } catch (err) {
      setDetailError(
        err instanceof KscrApiError || err instanceof Error
          ? err.message
          : "Couldn't save profile details.",
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const toggleFamilyId = (jobFamilyId: string) => {
    setSelectedFamilyIds((prev) =>
      prev.includes(jobFamilyId)
        ? prev.filter((id) => id !== jobFamilyId)
        : [...prev, jobFamilyId],
    );
  };

  const handleSaveFamilies = async () => {
    if (!selectedProfile) return;
    setSavingFamilies(true);
    setDetailError(null);
    try {
      const updated = await saveJobProfileFamilies(
        selectedProfile.salaryGradeId,
        selectedFamilyIds,
      );
      applyDetail(updated);
      toast.success("Job families updated");
      await Promise.all([loadProfiles(), loadFamilies()]);
    } catch (err) {
      setDetailError(
        err instanceof KscrApiError || err instanceof Error
          ? err.message
          : "Couldn't save job families.",
      );
    } finally {
      setSavingFamilies(false);
    }
  };

  const handleWeightChange = (
    pillarCode: string,
    field: "weightPct" | "minPassingScore",
    value: string,
  ) => {
    setWeightRows((prev) =>
      prev.map((row) => (row.pillarCode === pillarCode ? { ...row, [field]: value } : row)),
    );
  };

  const handleSaveWeights = async () => {
    if (!selectedProfile || !canSaveWeights) return;
    setSavingWeights(true);
    setDetailError(null);
    try {
      const updated = await saveJobProfileWeights(selectedProfile.salaryGradeId, {
        weights: weightRows.map((r) => ({
          pillarCode: r.pillarCode,
          weightPct: Number(r.weightPct || 0),
          minPassingScore:
            r.minPassingScore.trim() === "" ? null : Number(r.minPassingScore),
        })),
        reason: weightReason.trim(),
      });
      applyDetail(updated);
      const latestHistory = await listJobProfileWeightHistory(selectedProfile.salaryGradeId);
      setHistory(latestHistory);
      toast.success("Pillar weights saved");
      await loadProfiles();
    } catch (err) {
      setDetailError(
        err instanceof KscrApiError || err instanceof Error
          ? err.message
          : "Couldn't save pillar weights.",
      );
    } finally {
      setSavingWeights(false);
    }
  };

  return (
    <div className="container mx-auto max-w-6xl space-y-6 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Job profiles</h1>
          <p className="text-sm text-muted-foreground">
            Manage profile codes, linked job families, and KSCR pillar weights.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void loadProfiles()} disabled={loading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <Card>
        <CardHeader className="space-y-4">
          <div>
            <CardTitle className="text-base">All job profiles</CardTitle>
            <CardDescription>
              Filter by job family or search by profile code, profile name, grade, or designation.
            </CardDescription>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                aria-label="Search job profiles"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search code, name, grade, designation..."
                className="pl-8"
              />
            </div>
            <Select value={familyFilter} onValueChange={setFamilyFilter}>
              <SelectTrigger className="w-full sm:w-64" aria-label="Filter by job family">
                <SelectValue placeholder="All job families" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All job families</SelectItem>
                {families.map((family) => (
                  <SelectItem key={family.jobFamilyId} value={String(family.jobFamilyId)}>
                    {family.familyName} ({family.familyCode})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent>
          {loading ? (
            <div className="space-y-3" data-testid="job-profiles-loading">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : loadError ? (
            <div
              className="flex flex-col items-start gap-3 rounded-md border border-destructive/40 bg-destructive/5 p-4"
              data-testid="job-profiles-error"
            >
              <p className="text-sm text-destructive">{loadError}</p>
              <Button variant="outline" size="sm" onClick={() => void loadProfiles()}>
                Try again
              </Button>
            </div>
          ) : profiles.length === 0 ? (
            <div
              className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground"
              data-testid="job-profiles-empty"
            >
              No job profiles match the current filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Profile code</TableHead>
                    <TableHead>Profile name</TableHead>
                    <TableHead>Grade</TableHead>
                    <TableHead>Designation</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Deployment</TableHead>
                    <TableHead>Families</TableHead>
                    <TableHead>Weights</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {profiles.map((profile) => {
                    const badge = weightsBadgeProps(profile.weightsState);
                    return (
                      <TableRow
                        key={profile.salaryGradeId}
                        data-testid={`job-profile-row-${profile.salaryGradeId}`}
                      >
                        <TableCell className="font-mono text-xs">
                          {profile.profileCode || "—"}
                        </TableCell>
                        <TableCell className="font-medium">
                          {profile.profileName || "—"}
                        </TableCell>
                        <TableCell>{profile.gradeCode}</TableCell>
                        <TableCell>{profile.designationName || "—"}</TableCell>
                        <TableCell>{profile.categoryCode || "—"}</TableCell>
                        <TableCell>{profile.deploymentName || "—"}</TableCell>
                        <TableCell>
                          {profile.families.length === 0 ? (
                            <span className="text-xs text-muted-foreground">None</span>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {profile.families.map((f) => (
                                <Badge key={f.jobFamilyId} variant="secondary">
                                  {f.familyCode}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant={badge.variant}>{badge.label}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void openProfileSheet(profile)}
                            aria-label={`Edit profile ${profile.gradeCode}`}
                          >
                            <Pencil className="mr-1.5 h-3.5 w-3.5" />
                            Edit
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Sheet open={selectedProfile !== null} onOpenChange={(open) => !open && setSelectedProfile(null)}>
        <SheetContent className="flex w-full flex-col overflow-y-auto sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>
              {selectedProfile
                ? `${selectedProfile.profileName || selectedProfile.designationName || selectedProfile.gradeCode}`
                : "Job profile"}
            </SheetTitle>
            <SheetDescription>
              {selectedProfile
                ? `Grade ${selectedProfile.gradeCode}${selectedProfile.designationName ? ` · ${selectedProfile.designationName}` : ""}`
                : ""}
            </SheetDescription>
          </SheetHeader>

          {detailLoading ? (
            <div className="space-y-4 py-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          ) : (
            <div className="flex-1 space-y-4 py-4">
              {detailError && (
                <div
                  role="alert"
                  data-testid="job-profile-detail-error"
                  className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                >
                  {detailError}
                </div>
              )}

              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="profile">Profile</TabsTrigger>
                  <TabsTrigger value="families">Families</TabsTrigger>
                  <TabsTrigger value="weights">Weights</TabsTrigger>
                </TabsList>

                <TabsContent value="profile" className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label htmlFor="profile-code-input">Profile code</Label>
                    <Input
                      id="profile-code-input"
                      value={profileCode}
                      onChange={(e) => setProfileCode(e.target.value.toUpperCase())}
                      placeholder="e.g. ENG-L3"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="profile-name-input">Profile name</Label>
                    <Input
                      id="profile-name-input"
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      placeholder="e.g. Senior Software Engineer"
                    />
                  </div>
                  <div className="flex justify-end pt-2">
                    <Button
                      type="button"
                      onClick={() => void handleSaveProfile()}
                      disabled={savingProfile}
                    >
                      {savingProfile ? "Saving..." : "Save"}
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="families" className="space-y-4 pt-4">
                  <p className="text-sm text-muted-foreground">
                    Select all active job families that apply to this job profile.
                  </p>
                  <div className="max-h-72 space-y-2 overflow-y-auto rounded-md border p-3">
                    {activeFamilies.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No active job families found.</p>
                    ) : (
                      activeFamilies.map((family) => {
                        const checked = selectedFamilyIds.includes(family.jobFamilyId);
                        return (
                          <label
                            key={family.jobFamilyId}
                            className="flex cursor-pointer items-center gap-3 rounded px-2 py-1.5 hover:bg-muted"
                          >
                            <Checkbox
                              checked={checked}
                              onCheckedChange={() => toggleFamilyId(family.jobFamilyId)}
                            />
                            <span className="text-sm font-medium">{family.familyName}</span>
                            <span className="font-mono text-xs text-muted-foreground">
                              {family.familyCode}
                            </span>
                          </label>
                        );
                      })
                    )}
                  </div>
                  <div className="flex justify-end pt-2">
                    <Button
                      type="button"
                      onClick={() => void handleSaveFamilies()}
                      disabled={savingFamilies}
                    >
                      {savingFamilies ? "Saving..." : "Save"}
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="weights" className="space-y-5 pt-4">
                  <div className="space-y-3">
                    {weightRows.map((row) => (
                      <div
                        key={row.pillarCode}
                        data-testid={`weight-row-${row.pillarCode}`}
                        className="grid grid-cols-1 gap-3 rounded-md border p-3 sm:grid-cols-12 sm:items-center"
                      >
                        <div className="sm:col-span-5">
                          <div className="font-medium text-sm">{row.pillarName}</div>
                          <div className="text-xs text-muted-foreground">
                            {formatScoringMode(row.scoringMode)}
                          </div>
                        </div>
                        <div className="space-y-1 sm:col-span-3">
                          <Label
                            htmlFor={`weight-${row.pillarCode}`}
                            className="text-xs text-muted-foreground"
                          >
                            Weight (%)
                          </Label>
                          <Input
                            id={`weight-${row.pillarCode}`}
                            type="number"
                            step="0.1"
                            min="0"
                            max="100"
                            value={row.weightPct}
                            onChange={(e) =>
                              handleWeightChange(row.pillarCode, "weightPct", e.target.value)
                            }
                          />
                        </div>
                        <div className="space-y-1 sm:col-span-4">
                          <Label
                            htmlFor={`pass-mark-${row.pillarCode}`}
                            className="text-xs text-muted-foreground"
                          >
                            Pass mark
                          </Label>
                          <Input
                            id={`pass-mark-${row.pillarCode}`}
                            type="number"
                            step="0.1"
                            min="0"
                            max="100"
                            value={row.minPassingScore}
                            onChange={(e) =>
                              handleWeightChange(row.pillarCode, "minPassingScore", e.target.value)
                            }
                            placeholder="Optional"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between rounded-md border bg-muted/30 px-3 py-2">
                    <span className="text-sm font-medium">Total weight</span>
                    <span
                      data-testid="weights-running-total"
                      className={`text-sm font-semibold tabular-nums ${
                        Math.abs(weightTotal - 100) < 0.001
                          ? "text-foreground"
                          : "text-destructive"
                      }`}
                    >
                      {formatTotalNumber(weightTotal)} of 100
                    </span>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="weights-reason-input">Reason for change</Label>
                    <Input
                      id="weights-reason-input"
                      value={weightReason}
                      onChange={(e) => setWeightReason(e.target.value)}
                      placeholder="At least 3 characters..."
                    />
                  </div>

                  <div className="flex justify-end">
                    <Button
                      type="button"
                      data-testid="weights-save-button"
                      onClick={() => void handleSaveWeights()}
                      disabled={!canSaveWeights}
                    >
                      {savingWeights ? "Saving..." : "Save"}
                    </Button>
                  </div>

                  <div className="space-y-3 border-t pt-4">
                    <h3 className="text-sm font-semibold">Weight history</h3>
                    {history.length === 0 ? (
                      <p className="text-xs text-muted-foreground">No weight changes recorded yet.</p>
                    ) : (
                      <div className="space-y-3" data-testid="weights-history-list">
                        {history.map((batch) => (
                          <div key={batch.batchId} className="rounded-md border p-3 text-sm space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                              <span className="font-medium text-foreground">{batch.changedBy}</span>
                              <span>{formatHistoryDate(batch.changedAt)}</span>
                            </div>
                            <p className="text-xs text-muted-foreground">{batch.reason}</p>
                            <ul className="space-y-0.5 pt-1 text-xs">
                              {batch.changes.map((change, idx) => (
                                <li key={`${batch.batchId}-${idx}`} className="font-mono">
                                  {formatHistoryChange(change)}
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
