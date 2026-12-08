"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  FileText,
  History,
  Layers3,
  Loader2,
  Pencil,
  RefreshCw,
  Save,
  Search,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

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
  getJobFamily,
  getJobFamilyWeights,
  listJobFamilies,
  listJobFamilyWeightHistory,
  listOwnerUnits,
  saveJobFamilyOwnership,
  saveJobFamilyWeights,
  type KscrJobFamilyWithWeights,
} from "@/lib/kscr/api";

import type {
  KscrJobFamilyDetail,
  KscrOwnerUnit,
  KscrPillarWeight,
  KscrWeightHistoryBatch,
  KscrWeightsState,
} from "@/lib/kscr/types";

import { cn } from "@/lib/utils";

type WeightRow = Omit<
  KscrPillarWeight,
  "weightPct" | "minPassingScore"
> & {
  weightPct: string;
  minPassingScore: string;
};

const COLORS = [
  "#3b82f6",
  "#6366f1",
  "#8b5cf6",
  "#14b8a6",
  "#e7aa3d",
  "#64748b",
];

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function mapWeights(rows: KscrPillarWeight[]): WeightRow[] {
  return rows.map((row) => ({
    ...row,
    weightPct:
      row.weightPct == null ? "" : String(row.weightPct),
    minPassingScore:
      row.minPassingScore == null
        ? ""
        : String(row.minPassingScore),
  }));
}

function validWeight(value: string) {
  const n = Number(value);

  return (
    value.trim() !== "" &&
    Number.isFinite(n) &&
    n >= 0 &&
    n <= 100 &&
    Math.abs(n * 10 - Math.round(n * 10)) < 0.0001
  );
}

function validPassMark(value: string) {
  const n = Number(value);

  return (
    value.trim() === "" ||
    (Number.isInteger(n) && n >= 0 && n <= 100)
  );
}

function WeightStatus({
  state,
}: {
  state: KscrWeightsState;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-md border px-2.5 py-1 text-xs font-medium",
        state === "OK"
          ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
          : state === "INCOMPLETE"
            ? "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300"
            : "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200",
      )}
    >
      {state === "OK"
        ? "Complete"
        : state === "INCOMPLETE"
          ? "Incomplete"
          : "Not Set"}
    </span>
  );
}

function FamilyStatus({
  active,
}: {
  active: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-1 text-xs font-medium",
        active
          ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
          : "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300",
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          active ? "bg-emerald-500" : "bg-red-500",
        )}
      />

      {active ? "Active" : "Inactive"}
    </span>
  );
}

function ProfileCount({
  count,
}: {
  count: number;
}) {
  return (
    <span className="inline-flex min-w-8 items-center justify-center rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-semibold tabular-nums text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
      {count}
    </span>
  );
}

function FamilyEditor({
  family,
  ownerUnits,
  onClose,
  onSaved,
}: {
  family: KscrJobFamilyWithWeights;
  ownerUnits: KscrOwnerUnit[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const id = family.jobFamilyId;

  const [tab, setTab] = useState("ownership");

  const [detail, setDetail] =
    useState<KscrJobFamilyDetail | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  const [owner, setOwner] = useState("NONE");
  const [ownerSearch, setOwnerSearch] = useState("");
  const [description, setDescription] = useState("");

  const [weights, setWeights] = useState<WeightRow[]>([]);

  const [originalWeights, setOriginalWeights] =
    useState<WeightRow[]>([]);

  const [reason, setReason] = useState("");

  const [history, setHistory] =
    useState<KscrWeightHistoryBatch[]>([]);

  const [historyLoading, setHistoryLoading] =
    useState(true);

  const [historyError, setHistoryError] =
    useState("");

  const [historyVersion, setHistoryVersion] =
    useState(0);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError("");

    Promise.all([
      getJobFamily(id),
      getJobFamilyWeights(id),
    ])
      .then(([familyDetail, weightRows]) => {
        if (cancelled) return;

        setDetail(familyDetail);

        setOwner(
          familyDetail.ownerUnit?.orgUnitId ?? "NONE",
        );

        setDescription(
          familyDetail.jobDescription ?? "",
        );

        const mapped = mapWeights(weightRows);

        setWeights(mapped);
        setOriginalWeights(mapped);
        setReason("");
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
  }, [id, version]);

  useEffect(() => {
    let cancelled = false;

    setHistoryLoading(true);
    setHistoryError("");

    listJobFamilyWeightHistory(id)
      .then((rows) => {
        if (!cancelled) setHistory(rows);
      })
      .catch((err) => {
        if (!cancelled) setHistoryError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setHistoryLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, historyVersion]);

  const total = weights.reduce(
    (sum, row) => {
      const n = Number(row.weightPct);

      return sum + (Number.isFinite(n) ? n : 0);
    },
    0,
  );

  const totalLabel = Math.round(total * 10) / 10;

  const distributionValid =
    weights.length > 0 &&
    weights.every((row) => validWeight(row.weightPct)) &&
    weights.every((row) => validPassMark(row.minPassingScore)) &&
    Math.abs(total - 100) < 0.001;

  const reasonValid =
    reason.trim().length >= 3 &&
    reason.trim().length <= 300;

  const weightChanged = weights.some((row, index) => {
    const old = originalWeights[index];

    if (!old) return true;

    return (
      row.weightPct !== old.weightPct ||
      row.minPassingScore !== old.minPassingScore
    );
  });

  const canSaveWeights =
    distributionValid &&
    reasonValid &&
    weightChanged &&
    family.isActive &&
    !saving;

  const positiveTotal = weights.reduce(
    (sum, row) =>
      sum + Math.min(100, Math.max(0, Number(row.weightPct) || 0)),
    0,
  );

  const visibleUnits = ownerUnits.filter((unit) =>
    unit.orgUnitId === owner ||
    `${unit.orgName} ${unit.parentName ?? ""}`
      .toLowerCase()
      .includes(ownerSearch.trim().toLowerCase()),
  );

  const ownerValid =
    owner === "NONE" ||
    ownerUnits.some((unit) => unit.orgUnitId === owner);

  const updateWeight = (
    pillarCode: string,
    field: "weightPct" | "minPassingScore",
    value: string,
  ) => {
    setWeights((previous) =>
      previous.map((row) =>
        row.pillarCode === pillarCode
          ? { ...row, [field]: value }
          : row,
      ),
    );
  };

  const saveOwnership = async () => {
    if (saving || !detail || !ownerValid) return;

    setSaving(true);
    setError("");

    try {
      const updated = await saveJobFamilyOwnership(id, {
        ownerUnitId: owner === "NONE" ? null : owner,
        jobDescription: description.trim() || null,
      });

      setDetail(updated);
      setDescription(updated.jobDescription ?? "");

      setOwner(
        updated.ownerUnit?.orgUnitId ?? "NONE",
      );

      toast.success("Job family updated");
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const saveWeights = async () => {
    if (!canSaveWeights) return;

    setSaving(true);
    setError("");

    try {
      const updated = await saveJobFamilyWeights(id, {
        weights: weights.map((row) => ({
          pillarCode: row.pillarCode,
          weightPct: Number(row.weightPct),
          minPassingScore:
            row.minPassingScore.trim() === ""
              ? null
              : Number(row.minPassingScore),
        })),
        reason: reason.trim(),
      });

      const mapped = mapWeights(updated);

      setWeights(mapped);
      setOriginalWeights(mapped);
      setReason("");

      setHistoryVersion((v) => v + 1);

      toast.success("Family evaluation weights saved");
      onSaved();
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
        className="flex h-full w-full max-w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-[780px]"
        onEscapeKeyDown={(event) => {
          if (saving) event.preventDefault();
        }}
        onInteractOutside={(event) => {
          if (saving) event.preventDefault();
        }}
      >
        <SheetHeader className="border-b p-6 pr-14">
          <div className="flex items-start gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Building2 className="size-6" />
            </div>

            <div className="min-w-0">
              <SheetTitle>
                {family.familyName}
              </SheetTitle>

              <SheetDescription>
                {family.familyCode} · {family.profileCount} linked profiles
              </SheetDescription>

              <div className="mt-2">
                <FamilyStatus active={family.isActive} />
              </div>
            </div>
          </div>
        </SheetHeader>

        {loading ? (
          <div className="space-y-4 p-6">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : !detail ? (
          <div className="space-y-4 p-6">
            <p className="text-sm text-destructive">
              {error || "Unable to load job family."}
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
            <div className="border-b p-4">
              <TabsList variant="pill" className="grid w-full grid-cols-3">
                <TabsTrigger value="ownership" disabled={saving}>
                  Ownership & JD
                </TabsTrigger>

                <TabsTrigger value="weights" disabled={saving}>
                  Pillar Weights
                </TabsTrigger>

                <TabsTrigger value="history" disabled={saving}>
                  History
                </TabsTrigger>
              </TabsList>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              {error && (
                <div
                  role="alert"
                  data-testid="job-family-form-error"
                  className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300"
                >
                  {error}
                </div>
              )}

              <TabsContent value="ownership" className="space-y-5">
                <div className="grid grid-cols-2 gap-3">
                  {[
                    ["Family Code", family.familyCode],
                    ["Family Name", family.familyName],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-xl border bg-muted/30 p-4"
                    >
                      <p className="text-xs text-muted-foreground">
                        {label}
                      </p>

                      <p className="mt-1 font-semibold">
                        {value}
                      </p>
                    </div>
                  ))}
                </div>

                <Card surface="bordered" padding="sm">
                  <div>
                    <h3 className="font-semibold">
                      Owning Department / Section
                    </h3>

                    <p className="mt-1 text-xs text-muted-foreground">
                      Select the organizational unit responsible for this family.
                    </p>
                  </div>

                  <Input
                    placeholder="Search departments and sections..."
                    value={ownerSearch}
                    onChange={(event) =>
                      setOwnerSearch(event.target.value)
                    }
                  />

                  <Select
                    value={owner}
                    onValueChange={setOwner}
                    disabled={saving}
                  >
                    <SelectTrigger
                      className="w-full"
                      aria-label="Owning units"
                    >
                      <SelectValue placeholder="Select owning unit" />
                    </SelectTrigger>

                    <SelectContent>
                      <SelectItem value="NONE">
                        Unassigned
                      </SelectItem>

                      {!ownerValid && (
                        <SelectItem value={owner} disabled>
                          Current owner unavailable
                        </SelectItem>
                      )}

                      {visibleUnits.map((unit) => (
                        <SelectItem
                          key={unit.orgUnitId}
                          value={unit.orgUnitId}
                        >
                          {unit.unitType.toUpperCase() === "SECTION" &&
                          unit.parentName
                            ? `${unit.parentName} / ${unit.orgName}`
                            : unit.orgName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {!ownerValid && (
                    <p className="text-xs text-destructive">
                      Select an active owner or clear the assignment.
                    </p>
                  )}
                </Card>

                <Card surface="bordered" padding="sm">
                  <div className="flex items-center gap-2">
                    <FileText className="size-5 text-blue-600" />

                    <h3 className="font-semibold">
                      Standard Job Description
                    </h3>
                  </div>

                  <Textarea
                    value={description}
                    onChange={(event) =>
                      setDescription(event.target.value)
                    }
                    disabled={saving}
                    rows={10}
                    placeholder="Enter the standard responsibilities and job description for this family..."
                  />
                </Card>
              </TabsContent>

              <TabsContent value="weights" className="space-y-5">
                <div>
                  <h3 className="font-semibold">
                    Evaluation Pillar Weights
                  </h3>

                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    These weights apply whenever this job family is
                    selected for a requisition.
                  </p>
                </div>

                {!family.isActive && (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    This family is inactive. Existing weights can be
                    reviewed but cannot be edited.
                  </p>
                )}

                <Card surface="bordered" padding="sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold">
                        Weight Distribution
                      </p>

                      <p className="mt-1 text-xs text-muted-foreground">
                        Required total: 100%
                      </p>
                    </div>

                    <p
                      data-testid="weights-running-total"
                      className={cn(
                        "text-3xl font-semibold tabular-nums",
                        distributionValid
                          ? "text-emerald-600"
                          : "text-rose-600",
                      )}
                    >
                      {totalLabel}%
                    </p>
                  </div>

                  <div className="flex h-4 overflow-hidden rounded-full bg-muted">
                    {weights.map((row, index) => (
                      <div
                        key={row.pillarCode}
                        title={`${row.pillarName}: ${row.weightPct || 0}%`}
                        className="h-full shrink-0 transition-all"
                        style={{
                          backgroundColor:
                            COLORS[index % COLORS.length],
                          width: `${
                            (
                              Math.min(
                                100,
                                Math.max(0, Number(row.weightPct) || 0),
                              ) /
                              Math.max(100, positiveTotal)
                            ) * 100
                          }%`,
                        }}
                      />
                    ))}
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    {weights.map((row, index) => (
                      <div
                        key={row.pillarCode}
                        className="flex items-center gap-2 text-xs"
                      >
                        <span
                          className="size-2.5 rounded-sm"
                          style={{
                            backgroundColor:
                              COLORS[index % COLORS.length],
                          }}
                        />

                        <span className="flex-1 text-muted-foreground">
                          {row.pillarName}
                        </span>

                        <span className="font-medium">
                          {row.weightPct || 0}%
                        </span>
                      </div>
                    ))}
                  </div>
                </Card>

                <div className="space-y-2">
                  <div className="hidden grid-cols-12 gap-3 px-3 text-xs font-medium text-muted-foreground sm:grid">
                    <span className="col-span-6">
                      Evaluation Pillar
                    </span>

                    <span className="col-span-3">
                      Weight (%)
                    </span>

                    <span className="col-span-3">
                      Pass Mark
                    </span>
                  </div>

                  {weights.map((row, index) => (
                    <div
                      key={row.pillarCode}
                      data-testid={`weight-row-${row.pillarCode}`}
                      className="grid grid-cols-2 items-center gap-3 rounded-xl border p-3 sm:grid-cols-12"
                    >
                      <div className="col-span-2 flex items-center gap-3 sm:col-span-6">
                        <span
                          className="h-10 w-1 shrink-0 rounded-full"
                          style={{
                            backgroundColor:
                              COLORS[index % COLORS.length],
                          }}
                        />

                        <div>
                          <p className="text-sm font-semibold">
                            {row.pillarName}
                          </p>

                          <p className="mt-1 text-xs text-muted-foreground">
                            {row.pillarCode} ·{" "}
                            {row.scoringMode.toUpperCase() === "RATED"
                              ? "Rated"
                              : "Rule-based"}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-1 sm:col-span-3">
                        <Label
                          htmlFor={`weight-${row.pillarCode}`}
                          className="text-xs sm:sr-only"
                        >
                          Weight (%)
                        </Label>

                        <Input
                          id={`weight-${row.pillarCode}`}
                          type="number"
                          min="0"
                          max="100"
                          step="0.1"
                          placeholder="0"
                          value={row.weightPct}
                          disabled={saving || !family.isActive}
                          aria-invalid={!validWeight(row.weightPct)}
                          onChange={(event) =>
                            updateWeight(
                              row.pillarCode,
                              "weightPct",
                              event.target.value,
                            )
                          }
                        />
                      </div>

                      <div className="space-y-1 sm:col-span-3">
                        <Label
                          htmlFor={`pass-${row.pillarCode}`}
                          className="text-xs sm:sr-only"
                        >
                          Pass Mark
                        </Label>

                        <Input
                          id={`pass-${row.pillarCode}`}
                          type="number"
                          min="0"
                          max="100"
                          step="1"
                          placeholder="Optional"
                          value={row.minPassingScore}
                          disabled={saving || !family.isActive}
                          aria-invalid={!validPassMark(row.minPassingScore)}
                          onChange={(event) =>
                            updateWeight(
                              row.pillarCode,
                              "minPassingScore",
                              event.target.value,
                            )
                          }
                        />
                      </div>
                    </div>
                  ))}

                  {weights.length === 0 && (
                    <p className="p-5 text-sm text-muted-foreground">
                      No evaluation pillars configured.
                    </p>
                  )}
                </div>

                <div
                  aria-live="polite"
                  className={cn(
                    "flex items-start gap-3 rounded-xl border p-3",
                    distributionValid
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                      : "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300",
                  )}
                >
                  {distributionValid ? (
                    <CheckCircle2 className="size-5 shrink-0" />
                  ) : (
                    <AlertCircle className="size-5 shrink-0" />
                  )}

                  <div>
                    <p className="text-sm font-semibold">
                      {distributionValid
                        ? "Valid weight configuration"
                        : "Complete the weight configuration"}
                    </p>

                    <p className="mt-1 text-xs leading-5">
                      Every pillar needs a weight. Use zero for pillars
                      that do not contribute. The total must equal 100%.
                      Pass marks are optional whole numbers from 0–100.
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="weight-reason">
                    Reason for Change *
                  </Label>

                  <Textarea
                    id="weight-reason"
                    value={reason}
                    onChange={(event) =>
                      setReason(event.target.value)
                    }
                    disabled={saving || !family.isActive}
                    maxLength={300}
                    rows={3}
                    placeholder="Explain the reason for changing this family's weights..."
                  />

                  <p className="text-xs text-muted-foreground">
                    Minimum 3 characters. {reason.length}/300
                  </p>
                </div>
              </TabsContent>

              <TabsContent value="history" className="space-y-4">
                <div>
                  <h3 className="font-semibold">
                    Weight Change History
                  </h3>

                  <p className="mt-1 text-xs text-muted-foreground">
                    Changes to this family's evaluation configuration.
                  </p>
                </div>

                {historyLoading ? (
                  <div className="space-y-3">
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-24 w-full" />
                  </div>
                ) : historyError ? (
                  <div className="space-y-3 rounded-xl border p-4">
                    <p className="text-sm text-destructive">
                      {historyError}
                    </p>

                    <Button
                      variant="outline"
                      onClick={() =>
                        setHistoryVersion((v) => v + 1)
                      }
                    >
                      Try again
                    </Button>
                  </div>
                ) : history.length === 0 ? (
                  <div className="rounded-xl border border-dashed p-10 text-center">
                    <History className="mx-auto size-8 text-muted-foreground" />

                    <p className="mt-3 text-sm font-semibold">
                      No changes recorded
                    </p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      Saved family weights will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3" data-testid="weights-history-list">
                    {history.map((batch) => (
                      <Card
                        key={batch.batchId}
                        surface="bordered"
                        padding="sm"
                      >
                        <div className="flex flex-wrap justify-between gap-2">
                          <p className="text-sm font-semibold">
                            {batch.changedBy}
                          </p>

                          <p className="text-xs text-muted-foreground">
                            {new Date(batch.changedAt).toLocaleString(
                              "en-GB",
                              { timeZone: "Asia/Dubai" },
                            )}
                          </p>
                        </div>

                        <p className="whitespace-pre-wrap text-sm">
                          {batch.reason}
                        </p>

                        <div className="divide-y rounded-lg border">
                          {batch.changes.map((change, index) => (
                            <div
                              key={`${batch.batchId}-${index}`}
                              className="flex items-center justify-between gap-3 p-3 text-xs"
                            >
                              <div>
                                <p className="font-medium">
                                  {change.pillarCode}
                                </p>

                                <p className="text-muted-foreground">
                                  {change.field === "weight_pct"
                                    ? "Weight"
                                    : "Pass mark"}
                                </p>
                              </div>

                              <div className="flex items-center gap-2">
                                <span className="text-rose-600 line-through">
                                  {change.oldValue ?? "—"}
                                </span>

                                <span>→</span>

                                <span className="font-medium text-emerald-600">
                                  {change.newValue ?? "—"}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>
            </div>

            <div className="flex items-center justify-between gap-3 border-t bg-card p-4">
              <div>
                {tab === "weights" && (
                  <Button
                    variant="outline"
                    disabled={saving}
                    onClick={() => {
                      setWeights(originalWeights.map((row) => ({ ...row })));
                      setReason("");
                      setError("");
                    }}
                  >
                    Reset
                  </Button>
                )}
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  disabled={saving}
                  onClick={onClose}
                >
                  Close
                </Button>

                {tab !== "history" && (
                  <Button
                    data-testid={
                      tab === "weights"
                        ? "weights-save-button"
                        : undefined
                    }
                    disabled={
                      saving ||
                      (tab === "weights"
                        ? !canSaveWeights
                        : !ownerValid)
                    }
                    onClick={() =>
                      tab === "weights"
                        ? void saveWeights()
                        : void saveOwnership()
                    }
                    className="bg-[#282c52] !text-white hover:bg-[#363c68] hover:!text-white"
                  >
                    {saving ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Save className="size-4" />
                    )}

                    {saving
                      ? "Saving..."
                      : tab === "weights"
                        ? "Save Weights"
                        : "Save Ownership"}
                  </Button>
                )}
              </div>
            </div>
          </Tabs>
        )}
      </SheetContent>
    </Sheet>
  );
}

type FamilyFilter =
  | "ALL"
  | "ACTIVE"
  | "COMPLETE"
  | "NEEDS_SETUP";

export default function KscrJobFamiliesPage() {
  const [families, setFamilies] =
    useState<KscrJobFamilyWithWeights[]>([]);

  const [ownerUnits, setOwnerUnits] =
    useState<KscrOwnerUnit[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [filter, setFilter] =
    useState<FamilyFilter>("ALL");

  const [selected, setSelected] =
    useState<KscrJobFamilyWithWeights | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [familyRows, unitRows] = await Promise.all([
        listJobFamilies(),
        listOwnerUnits(),
      ]);

      setFamilies(familyRows);
      setOwnerUnits(unitRows);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const active = families.filter((f) => f.isActive);

  const complete = active.filter(
    (f) => f.weightsState === "OK",
  );

  const needsSetup = active.filter(
    (f) => f.weightsState !== "OK",
  );

  const cards = [
    {
      label: "Total Families",
      value: families.length,
      icon: Layers3,
      color: "bg-blue-50 text-blue-600",
      filter: "ALL" as const,
    },
    {
      label: "Active Families",
      value: active.length,
      icon: Building2,
      color: "bg-indigo-50 text-indigo-600",
      filter: "ACTIVE" as const,
    },
    {
      label: "Weights Complete",
      value: complete.length,
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-600",
      filter: "COMPLETE" as const,
    },
    {
      label: "Needs Weight Setup",
      value: needsSetup.length,
      icon: AlertCircle,
      color: "bg-amber-50 text-amber-600",
      filter: "NEEDS_SETUP" as const,
    },
  ];

  const rows = families.filter((family) => {
    const text = [
      family.familyCode,
      family.familyName,
      family.ownerUnit?.orgName,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return (
      text.includes(search.trim().toLowerCase()) &&
      (
        filter === "ALL" ||
        (filter === "ACTIVE" && family.isActive) ||
        (
          filter === "COMPLETE" &&
          family.isActive &&
          family.weightsState === "OK"
        ) ||
        (
          filter === "NEEDS_SETUP" &&
          family.isActive &&
          family.weightsState !== "OK"
        )
      )
    );
  });

  const currentSelected = selected
    ? families.find(
        (f) => f.jobFamilyId === selected.jobFamilyId,
      ) ?? selected
    : null;

  return (
    <main className="w-full min-w-0 space-y-5 px-4 py-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Job Families
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Manage organizational ownership, job descriptions and KSCR evaluation weights.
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

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <button
              type="button"
              key={card.label}
              aria-pressed={filter === card.filter}
              disabled={loading || Boolean(error)}
              onClick={() => setFilter(card.filter)}
              className="rounded-2xl text-left"
            >
              <Card
                surface="bordered"
                padding="sm"
                className={cn(
                  "h-full bg-card",
                  filter === card.filter &&
                    "border-blue-500 ring-1 ring-blue-500/10",
                )}
              >
                <div className="flex flex-wrap items-center gap-3">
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
              className="pl-9"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search family, code or owning unit..."
            />
          </div>

          <Select
            value={filter}
            onValueChange={(value) =>
              setFilter(value as FamilyFilter)
            }
          >
            <SelectTrigger className="w-full sm:w-56">
              <SelectValue />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="ALL">All Families</SelectItem>
              <SelectItem value="ACTIVE">Active Families</SelectItem>
              <SelectItem value="COMPLETE">Weights Complete</SelectItem>
              <SelectItem value="NEEDS_SETUP">Needs Weight Setup</SelectItem>
            </SelectContent>
          </Select>

          <Button
            variant="ghost"
            onClick={() => {
              setSearch("");
              setFilter("ALL");
            }}
          >
            Clear Filters
          </Button>
        </div>

        {loading ? (
          <div className="space-y-3 p-4" data-testid="job-families-loading">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : error ? (
          <div className="space-y-3 p-8 text-center" data-testid="job-families-error">
            <p className="text-sm text-destructive">{error}</p>

            <Button variant="outline" onClick={() => void load()}>
              Try again
            </Button>
          </div>
        ) : rows.length === 0 ? (
          <p
            data-testid="job-families-empty"
            className="p-10 text-center text-sm text-muted-foreground"
          >
            No matching job families.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table className="min-w-[900px]">
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="pl-4">Job Family</TableHead>
                  <TableHead>Owning Unit</TableHead>
                  <TableHead>Job Description</TableHead>
                  <TableHead>Profiles</TableHead>
                  <TableHead>Weights</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="pr-4 text-right">
                    Action
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {rows.map((family) => (
                  <TableRow
                    key={family.jobFamilyId}
                    data-testid={`job-family-row-${family.familyCode}`}
                  >
                    <TableCell className="py-3 pl-4">
                      <div className="flex items-center gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                          <Building2 className="size-5" />
                        </div>

                        <div>
                          <p className="font-semibold">
                            {family.familyName}
                          </p>

                          <p className="text-xs text-muted-foreground">
                            {family.familyCode}
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <p className="text-sm">
                        {family.ownerUnit?.orgName || "Unassigned"}
                      </p>

                      {family.ownerUnit && (
                        <p className="text-xs text-muted-foreground">
                          {family.ownerUnit.unitType.toUpperCase() === "DEPARTMENT"
                            ? "Department"
                            : "Section"}
                        </p>
                      )}
                    </TableCell>

                    <TableCell>
                      {family.hasJobDescription ? (
                        <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                          Configured
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          Not set
                        </span>
                      )}
                    </TableCell>

                    <TableCell>
                      <ProfileCount count={family.profileCount} />
                    </TableCell>

                    <TableCell>
                      <WeightStatus state={family.weightsState} />
                    </TableCell>

                    <TableCell>
                      <FamilyStatus active={family.isActive} />
                    </TableCell>

                    <TableCell className="pr-4 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        aria-label={`Edit ${family.familyName}`}
                        onClick={() => setSelected(family)}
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
            Showing {rows.length} of {families.length} families
          </div>
        )}
      </Card>

      {currentSelected && (
        <FamilyEditor
          key={currentSelected.jobFamilyId}
          family={currentSelected}
          ownerUnits={ownerUnits}
          onClose={() => setSelected(null)}
          onSaved={() => void load()}
        />
      )}
    </main>
  );
}