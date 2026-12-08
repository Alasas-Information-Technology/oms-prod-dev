"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  CircleDashed,
  Lock,
  Pencil,
  RefreshCw,
  Save,
  Search,
  Loader2,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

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
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

import {
  getJobProfile,
  listJobFamilies,
  listJobProfiles,
  updateJobProfile,
  saveJobProfileFamilies,
} from "@/lib/kscr/api";

import type {
  KscrJobFamilyItem,
  KscrJobProfileItem,
  KscrJobProfileDetail,
} from "@/lib/kscr/types";

import { cn } from "@/lib/utils";

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function formatSalary(value: number | null) {
  return value == null
    ? "—"
    : new Intl.NumberFormat("en-AE").format(value);
}

function FamilyCodeBadge({
  code,
}: {
  code: string;
}) {
  return (
    <span className="inline-flex items-center whitespace-nowrap rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300">
      {code}
    </span>
  );
}

function ProfileEditor({
  profile,
  families,
  onClose,
  onSaved,
}: {
  profile: KscrJobProfileItem;
  families: KscrJobFamilyItem[];
  onClose: () => void;
  onSaved: (profile: KscrJobProfileDetail) => void;
}) {
  const [detail, setDetail] =
    useState<KscrJobProfileDetail | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [tab, setTab] = useState("profile");

  const [code, setCode] = useState("");
  const [name, setName] = useState("");

  const [familyIds, setFamilyIds] =
    useState<string[]>([]);

  const [familySearch, setFamilySearch] =
    useState("");

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError("");

    getJobProfile(profile.salaryGradeId)
      .then((result) => {
        if (cancelled) return;

        setDetail(result);
        setCode(result.profileCode ?? "");
        setName(result.profileName ?? "");

        setFamilyIds(
          result.families.map((f) => f.jobFamilyId),
        );
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [profile.salaryGradeId, version]);

  const activeIds = new Set(
    families
      .filter((f) => f.isActive)
      .map((f) => f.jobFamilyId),
  );

  const invalidIds = familyIds.filter(
    (id) => !activeIds.has(id),
  );

  const visibleFamilies = families.filter(
    (family) =>
      (family.isActive ||
        familyIds.includes(family.jobFamilyId)) &&
      [
        family.familyName,
        family.familyCode,
        family.ownerUnit?.orgName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(familySearch.trim().toLowerCase()),
  );

  const codeValid =
    !code.trim() ||
    /^[A-Z0-9_-]{2,30}$/.test(code.trim());

  const save = async () => {
    if (!detail || loading || saving) return;
    if (tab === "profile" && !codeValid) return;
    if (tab === "families" && invalidIds.length) return;

    setSaving(true);
    setError("");

    try {
      const updated =
        tab === "profile"
          ? await updateJobProfile(
              profile.salaryGradeId,
              {
                profileCode: code.trim() || null,
                profileName: name.trim() || null,
              },
            )
          : await saveJobProfileFamilies(
              profile.salaryGradeId,
              familyIds,
            );

      setDetail(updated);

      if (tab === "profile") {
        setCode(updated.profileCode ?? "");
        setName(updated.profileName ?? "");
      } else {
        setFamilyIds(
          updated.families.map((f) => f.jobFamilyId),
        );
      }

      onSaved(updated);
      toast.success("Job profile updated");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
    >
      <SheetContent
        className="flex h-full w-full max-w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-[700px]"
        onInteractOutside={(event) => {
          if (saving) event.preventDefault();
        }}
        onEscapeKeyDown={(event) => {
          if (saving) event.preventDefault();
        }}
      >
        <SheetHeader className="border-b p-6 pr-14">
          <div className="flex items-start gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <BriefcaseBusiness className="size-6" />
            </div>

            <div className="min-w-0">
              <SheetTitle>
                {detail?.profileName ||
                  profile.profileName ||
                  profile.designationName ||
                  profile.gradeCode}
              </SheetTitle>

              <SheetDescription>
                {detail?.profileCode ||
                  profile.profileCode ||
                  "Code not configured"}{" "}
                · Grade {profile.gradeCode}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {loading ? (
          <div className="space-y-4 p-6">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : !detail ? (
          <div className="space-y-4 p-6">
            <p className="text-sm text-destructive">
              {error || "Unable to load profile."}
            </p>

            <Button
              variant="outline"
              onClick={() => setVersion((v) => v + 1)}
            >
              Try again
            </Button>
          </div>
        ) : (
          <Tabs
            value={tab}
            onValueChange={(value) => {
              if (!saving) {
                setTab(value);
                setError("");
              }
            }}
            className="flex min-h-0 flex-1 flex-col gap-0"
          >
            <div className="border-b px-5 py-3">
              <TabsList
                variant="pill"
                className="grid w-full grid-cols-2"
              >
                <TabsTrigger value="profile" disabled={saving}>
                  Profile Information
                </TabsTrigger>

                <TabsTrigger value="families" disabled={saving}>
                  Linked Families
                </TabsTrigger>
              </TabsList>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              {error && (
                <div
                  role="alert"
                  data-testid="job-profile-detail-error"
                  className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300"
                >
                  {error}
                </div>
              )}

              <TabsContent value="profile" className="space-y-5">
                <div>
                  <h3 className="font-semibold">
                    Profile Information
                  </h3>

                  <p className="mt-1 text-xs text-muted-foreground">
                    Configure the identification of this job profile.
                  </p>
                </div>

                <Card surface="bordered" padding="sm">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="profile-code">
                        Profile code
                      </Label>

                      <Input
                        id="profile-code"
                        value={code}
                        disabled={saving}
                        maxLength={30}
                        onChange={(event) =>
                          setCode(event.target.value.toUpperCase())
                        }
                        placeholder="IT-L3"
                        aria-invalid={!codeValid}
                      />

                      {!codeValid && (
                        <p className="text-xs text-destructive">
                          Use 2–30 uppercase letters, numbers, underscores or hyphens.
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="profile-name">
                        Profile name
                      </Label>

                      <Input
                        id="profile-name"
                        value={name}
                        disabled={saving}
                        maxLength={150}
                        onChange={(event) =>
                          setName(event.target.value)
                        }
                        placeholder="Senior Software Engineer"
                      />
                    </div>
                  </div>
                </Card>

                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">
                    Grade Configuration
                  </h3>

                  <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    <Lock className="size-3" />
                    Read-only
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    ["Grade", detail.gradeCode],
                    ["Designation", detail.designationName],
                    ["Category", detail.categoryCode],
                    ["Deployment", detail.deploymentName],
                    ["Minimum Salary", formatSalary(detail.minSalary)],
                    ["Maximum Salary", formatSalary(detail.maxSalary)],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-xl border bg-muted/30 p-4"
                    >
                      <p className="text-xs text-muted-foreground">
                        {label}
                      </p>

                      <p className="mt-1.5 break-words text-sm font-semibold">
                        {value || "—"}
                      </p>
                    </div>
                  ))}
                </div>

                <p className="text-xs leading-5 text-muted-foreground">
                  Grade and salary information is inherited from
                  Salary & Grade configuration.
                </p>
              </TabsContent>

              <TabsContent value="families" className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">
                      Linked Job Families
                    </h3>

                    <p className="mt-1 text-xs text-muted-foreground">
                      Assign the families that this profile can serve.
                    </p>
                  </div>

                  <span className="inline-flex shrink-0 items-center rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300">
                    {familyIds.length} selected
                  </span>
                </div>

                <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3 text-xs leading-5 text-blue-800 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300">
                  Evaluation weights are configured in Job Families.
                  The family selected on the requisition determines
                  which weights are used.
                </div>

                <Input
                  value={familySearch}
                  onChange={(event) =>
                    setFamilySearch(event.target.value)
                  }
                  placeholder="Search job families..."
                />

                {invalidIds.length > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    Remove inactive or unavailable family assignments
                    before saving.

                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={saving}
                      onClick={() =>
                        setFamilyIds((ids) =>
                          ids.filter((id) => activeIds.has(id)),
                        )
                      }
                    >
                      Remove inactive assignments
                    </Button>
                  </div>
                )}

                {visibleFamilies.map((family) => {
                  const checked = familyIds.includes(
                    family.jobFamilyId,
                  );

                  return (
                    <label
                      key={family.jobFamilyId}
                      className={cn(
                        "flex cursor-pointer items-center gap-3 rounded-xl border p-3.5",
                        checked
                          ? "border-blue-300 bg-blue-50/40 dark:border-blue-800 dark:bg-blue-950/40"
                          : "hover:bg-muted/30",
                      )}
                    >
                      <Checkbox
                        checked={checked}
                        disabled={saving || (!family.isActive && !checked)}
                        onCheckedChange={(value) =>
                          setFamilyIds((ids) =>
                            value === true
                              ? [...new Set([...ids, family.jobFamilyId])]
                              : ids.filter((id) => id !== family.jobFamilyId),
                          )
                        }
                      />

                      <div className="flex size-10 items-center justify-center rounded-lg bg-muted">
                        <Building2 className="size-5 text-muted-foreground" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">
                          {family.familyName}
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">
                          {family.familyCode}
                          {family.ownerUnit
                            ? ` · ${family.ownerUnit.orgName}`
                            : ""}
                        </p>
                      </div>

                      {!family.isActive && (
                        <span className="inline-flex shrink-0 items-center rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
                          Inactive
                        </span>
                      )}
                    </label>
                  );
                })}

                {visibleFamilies.length === 0 && (
                  <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                    No matching job families.
                  </p>
                )}
              </TabsContent>
            </div>

            <div className="flex justify-end gap-2 border-t bg-card p-4">
              <Button
                variant="outline"
                disabled={saving}
                onClick={onClose}
              >
                Close
              </Button>

              <Button
                disabled={
                  saving ||
                  (tab === "profile" && !codeValid) ||
                  (tab === "families" && invalidIds.length > 0)
                }
                onClick={() => void save()}
                className="bg-[#282c52] !text-white hover:bg-[#363c68] hover:!text-white"
              >
                {saving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}

                {saving
                  ? "Saving..."
                  : tab === "profile"
                    ? "Save Profile"
                    : "Save Families"}
              </Button>
            </div>
          </Tabs>
        )}
      </SheetContent>
    </Sheet>
  );
}

export default function KscrJobProfilesPage() {
  const [profiles, setProfiles] =
    useState<KscrJobProfileItem[]>([]);

  const [families, setFamilies] =
    useState<KscrJobFamilyItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [familyFilter, setFamilyFilter] = useState("ALL");

  const [assignment, setAssignment] =
    useState<"ALL" | "ASSIGNED" | "UNASSIGNED">("ALL");

  const [selected, setSelected] =
    useState<KscrJobProfileItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [profileRows, familyRows] =
        await Promise.all([
          listJobProfiles(),
          listJobFamilies(),
        ]);

      setProfiles(profileRows);
      setFamilies(familyRows);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const assignedCount = profiles.filter(
    (profile) => profile.families.length > 0,
  ).length;

  const cards = [
    {
      label: "Total Profiles",
      value: profiles.length,
      icon: BriefcaseBusiness,
      color: "bg-blue-50 text-blue-600",
      filter: "ALL" as const,
    },
    {
      label: "Assigned Profiles",
      value: assignedCount,
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-600",
      filter: "ASSIGNED" as const,
    },
    {
      label: "Unassigned Profiles",
      value: profiles.length - assignedCount,
      icon: CircleDashed,
      color: "bg-amber-50 text-amber-600",
      filter: "UNASSIGNED" as const,
    },
  ];

  const rows = profiles.filter((profile) => {
    const text = [
      profile.profileCode,
      profile.profileName,
      profile.gradeCode,
      profile.designationName,
      profile.categoryCode,
      profile.deploymentName,
      ...profile.families.map((family) => family.familyCode),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return (
      text.includes(search.trim().toLowerCase()) &&
      (
        familyFilter === "ALL" ||
        profile.families.some(
          (family) => family.jobFamilyId === familyFilter,
        )
      ) &&
      (
        assignment === "ALL" ||
        (assignment === "ASSIGNED"
          ? profile.families.length > 0
          : profile.families.length === 0)
      )
    );
  });

  return (
    <main className="w-full min-w-0 space-y-5 px-4 py-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Job Profiles
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Manage profile information and job family assignments.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          disabled={loading}
          onClick={() => void load()}
        >
          <RefreshCw
            className={cn(
              "size-4",
              loading && "animate-spin",
            )}
          />
          Refresh
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <button
              type="button"
              key={card.label}
              aria-pressed={assignment === card.filter}
              disabled={loading || Boolean(error)}
              onClick={() => {
                setAssignment(card.filter);
                setFamilyFilter("ALL");
              }}
              className="rounded-2xl text-left"
            >
              <Card
                surface="bordered"
                padding="sm"
                className={cn(
                  "bg-card",
                  assignment === card.filter &&
                    "border-blue-500 ring-1 ring-blue-500/10",
                )}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      "flex size-11 items-center justify-center rounded-xl",
                      card.color,
                    )}
                  >
                    <Icon className="size-5" />
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">
                      {card.label}
                    </p>

                    <p className="text-2xl font-semibold">
                      {loading || error ? "—" : card.value}
                    </p>
                  </div>
                </div>
              </Card>
            </button>
          );
        })}
      </div>

      <Card surface="bordered" padding="none" className="gap-0 bg-card">
        <div className="flex flex-wrap items-center gap-3 border-b p-4">
          <div className="relative min-w-[180px] flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              aria-label="Search job profiles"
              className="pl-9"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search profile, grade or designation..."
            />
          </div>

          <Select value={familyFilter} onValueChange={setFamilyFilter}>
            <SelectTrigger
              className="w-full sm:w-60"
              aria-label="Filter by job family"
            >
              <SelectValue />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="ALL">
                All Job Families
              </SelectItem>

              {families.map((family) => (
                <SelectItem
                  key={family.jobFamilyId}
                  value={family.jobFamilyId}
                >
                  {family.familyName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant="ghost"
            onClick={() => {
              setSearch("");
              setFamilyFilter("ALL");
              setAssignment("ALL");
            }}
          >
            Clear Filters
          </Button>
        </div>

        {loading ? (
          <div className="space-y-3 p-4" data-testid="job-profiles-loading">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : error ? (
          <div className="space-y-3 p-8 text-center" data-testid="job-profiles-error">
            <p className="text-sm text-destructive">{error}</p>

            <Button variant="outline" onClick={() => void load()}>
              Try again
            </Button>
          </div>
        ) : rows.length === 0 ? (
          <p
            data-testid="job-profiles-empty"
            className="p-10 text-center text-sm text-muted-foreground"
          >
            No matching job profiles.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table className="min-w-[760px]">
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="pl-4">Job Profile</TableHead>
                  <TableHead>Grade / Category</TableHead>
                  <TableHead>Deployment</TableHead>
                  <TableHead>Job Families</TableHead>
                  <TableHead className="pr-4 text-right">
                    Action
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {rows.map((profile) => (
                  <TableRow
                    key={profile.salaryGradeId}
                    data-testid={`job-profile-row-${profile.salaryGradeId}`}
                  >
                    <TableCell className="py-3 pl-4">
                      <div className="flex items-center gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                          <BriefcaseBusiness className="size-5" />
                        </div>

                        <div>
                          <p className="font-semibold">
                            {profile.profileName ||
                              profile.designationName ||
                              "Unnamed Profile"}
                          </p>

                          <p className="text-xs text-muted-foreground">
                            {profile.profileCode || "Code not set"}
                          </p>

                          <p className="text-xs text-muted-foreground">
                            {profile.designationName}
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <p className="font-medium">
                        {profile.gradeCode}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        {profile.categoryCode || "—"}
                      </p>
                    </TableCell>

                    <TableCell>
                      {profile.deploymentName || "—"}
                    </TableCell>

                    <TableCell>
                      <div className="flex max-w-60 flex-wrap gap-1.5">
                        {profile.families.length ? (
                          profile.families.map((family) => (
                            <FamilyCodeBadge
                              key={family.jobFamilyId}
                              code={family.familyCode}
                            />
                          ))
                        ) : (
                          <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">
                            Unassigned
                          </span>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className="pr-4 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        aria-label={`Edit profile ${profile.gradeCode}`}
                        onClick={() => setSelected(profile)}
                      >
                        <Pencil className="size-3.5" />
                        Edit
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {!loading && !error && (
          <div className="border-t px-4 py-3 text-xs text-muted-foreground">
            Showing {rows.length} of {profiles.length} profiles
          </div>
        )}
      </Card>

      {selected && (
        <ProfileEditor
          key={selected.salaryGradeId}
          profile={selected}
          families={families}
          onClose={() => setSelected(null)}
          onSaved={(updated) =>
            setProfiles((previous) =>
              previous.map((profile) =>
                profile.salaryGradeId === updated.salaryGradeId
                  ? updated
                  : profile,
              ),
            )
          }
        />
      )}
    </main>
  );
}