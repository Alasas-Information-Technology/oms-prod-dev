"use client";
// TEST WHY FOR DIEZ
import Link from "next/link";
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
  saveJobProfileFamilies,
  updateJobProfile,
} from "@/lib/kscr/api";
import type {
  KscrJobFamilyItem,
  KscrJobProfileDetail,
  KscrJobProfileItem,
} from "@/lib/kscr/types";
import { Pencil, RefreshCw, Search } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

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
    const timer = window.setTimeout(loadFamilies, 0);
    return () => window.clearTimeout(timer);
  }, [loadFamilies]);

  useEffect(() => {
    const timer = window.setTimeout(loadProfiles, 0);
    return () => window.clearTimeout(timer);
  }, [loadProfiles]);

  const applyDetail = useCallback((detail: KscrJobProfileDetail) => {
    setProfileCode(detail.profileCode ?? "");
    setProfileName(detail.profileName ?? "");
    setSelectedFamilyIds(detail.families.map((f) => f.jobFamilyId));
  }, []);

  const openProfileSheet = useCallback(
    async (profile: KscrJobProfileItem) => {
      setSelectedProfile(profile);
      setActiveTab("profile");
      setDetailError(null);
      setDetailLoading(true);
      try {
        applyDetail(await getJobProfile(profile.salaryGradeId));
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

  return (
    <div className="container mx-auto max-w-6xl space-y-6 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Job profiles</h1>
          <p className="text-sm text-muted-foreground">
            Manage profile codes and linked job families.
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
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {profiles.map((profile) => {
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
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="profile">Profile</TabsTrigger>
                  <TabsTrigger value="families">Families</TabsTrigger>
                </TabsList>

                <TabsContent value="profile" className="space-y-4 pt-4">
                  <p className="text-sm text-muted-foreground">
                    Scoring weights are set on the job family.
                    {(selectedProfile?.families.length ?? 0) > 0 && (
                      <span className="flex flex-wrap gap-x-3">
                        {selectedProfile?.families.map((family) => (
                          <Link key={family.jobFamilyId} href={`/app/settings/job-families?family=${encodeURIComponent(family.jobFamilyId)}`} className="inline-flex min-h-11 items-center font-medium text-foreground underline underline-offset-4">
                            {family.familyCode}
                          </Link>
                        ))}
                      </span>
                    )}
                  </p>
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

              </Tabs>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}