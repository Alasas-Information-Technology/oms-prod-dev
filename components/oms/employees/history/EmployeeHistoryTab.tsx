"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableHeader, TableBody, TableRow, TableCell, TableHead } from "@/components/ui/table";
import * as React from "react";
import { AlertTriangle, Archive, CheckCircle2, Clock, GitCompare, History, RotateCcw, ShieldAlert, ShieldCheck, Undo2, X } from "lucide-react";

import { usePermission } from "@/hooks/usePermission";
import {
  getEmployeeVersions,
  getEmployeeVersionDiff,
  verifyEmployeeVersion,
  getEmployeeSectionHistory,
  previewEmployeeRollback,
  rollbackEmployee,
  reinstateEmployee,
  archiveEmployee,
  type EmployeeVersionItem,
  type EmployeeVersionDiffItem,
  type EmployeeSectionTimelineEntry,
  type EmployeeRollbackPreviewResponse,
  type EmployeeVerifyResponse,
} from "@/lib/api/employees";

const SECTIONS = [
  { id: "personal", label: "Personal Info" },
  { id: "assignment", label: "Assignment" },
  { id: "contact", label: "Contact Details" },
  { id: "addresses", label: "Addresses" },
  { id: "family", label: "Family Members" },
  { id: "qualification", label: "Qualifications" },
  { id: "experience", label: "Experience" },
  { id: "skills", label: "Skills" },
  { id: "documents", label: "Documents" },
  { id: "benefits", label: "Benefits" },
  { id: "languages", label: "Languages" },
];

function formatSectionName(name: string): string {
  const clean = name.replace(/^tbl_Employee_?/, "").toLowerCase();
  const match = SECTIONS.find((s) => s.id.toLowerCase() === clean);
  if (match) return match.label;
  if (clean === "core" || clean === "") return "Core Details";
  return name.replace(/^tbl_Employee_?/, "").replace(/_/g, " ");
}

function formatFieldName(name: string): string {
  if (!name || name === "—") return "—";
  return name
    .replace(/_/g, " ")
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (str) => str.toUpperCase())
    .trim();
}

function formatDiffValue(val: unknown): string {
  if (val === undefined || val === null || val === "") return "—";
  if (typeof val === "string") return val;
  if (typeof val === "object") return JSON.stringify(val);
  return String(val);
}

interface EmployeeHistoryTabProps {
  employeeId: string;
  currentVersion: number;
  archivedOn?: string | null;
  onReload: () => void;
}

export function EmployeeHistoryTab({
  employeeId,
  currentVersion,
  archivedOn,
  onReload,
}: EmployeeHistoryTabProps) {
  const { can } = usePermission();

  const canViewHistory = can("EMPLOYEE_HISTORY_VIEW");
  const canRollback = can("EMPLOYEE_ROLLBACK");
  const canArchiveOrReinstate =
    can("EMPLOYEE_ARCHIVE") ||
    can("EMPLOYEE_DELETE") ||
    can("EMPLOYEE_ROLLBACK");

  // Subtabs: versions | timeline | compare
  const [subTab, setSubTab] = React.useState<
    "versions" | "timeline" | "compare"
  >("versions");

  // Active / Current version tracking
  const [activeVersion, setActiveVersion] = React.useState<number>(
    currentVersion || 1
  );

  React.useEffect(() => {
    if (currentVersion) {
      setActiveVersion(currentVersion);
    }
  }, [currentVersion]);

  // Versions list state
  const [versions, setVersions] = React.useState<EmployeeVersionItem[]>([]);
  const [loadingVersions, setLoadingVersions] = React.useState(false);
  const [versionError, setVersionError] = React.useState("");

  // Verification state (by version)
  const [verifications, setVerifications] = React.useState<
    Record<number, EmployeeVerifyResponse>
  >({});
  const [verifyingVersion, setVerifyingVersion] = React.useState<number | null>(
    null
  );

  // Section timeline state
  const [selectedSection, setSelectedSection] =
    React.useState<string>("personal");
  const [timeline, setTimeline] = React.useState<
    EmployeeSectionTimelineEntry[]
  >([]);
  const [loadingTimeline, setLoadingTimeline] = React.useState(false);

  // Compare state
  const [compareVersionA, setCompareVersionA] = React.useState<number>(
    currentVersion || 1
  );
  const [compareVersionB, setCompareVersionB] = React.useState<number>(
    Math.max(0, (currentVersion || 1) - 1)
  );
  const [diffChanges, setDiffChanges] = React.useState<
    EmployeeVersionDiffItem[]
  >([]);
  const [loadingDiff, setLoadingDiff] = React.useState(false);

  // Rollback preview modal state
  const [rollbackTarget, setRollbackTarget] = React.useState<number | null>(
    null
  );
  const [rollbackPreview, setRollbackPreview] =
    React.useState<EmployeeRollbackPreviewResponse | null>(null);
  const [loadingRollbackPreview, setLoadingRollbackPreview] =
    React.useState(false);
  const [rollbackReason, setRollbackReason] = React.useState("");
  const [submittingRollback, setSubmittingRollback] = React.useState(false);
  const [rollbackError, setRollbackError] = React.useState("");

  // Reinstate & Archive state
  const [reinstateReason, setReinstateReason] = React.useState("");
  const [submittingReinstate, setSubmittingReinstate] = React.useState(false);
  const [archiveReason, setArchiveReason] = React.useState("");
  const [showArchiveConfirm, setShowArchiveConfirm] = React.useState(false);
  const [submittingArchive, setSubmittingArchive] = React.useState(false);

  const [actionSuccess, setActionSuccess] = React.useState("");

  // 1. Load Versions
  const fetchVersions = React.useCallback(async () => {
    if (!employeeId || !canViewHistory) return;
    setLoadingVersions(true);
    setVersionError("");
    try {
      const data = await getEmployeeVersions(employeeId, 1, 50);
      const items = data.items || [];
      setVersions(items);

      const resolvedActive =
        data.version !== undefined && data.version > 0
          ? data.version
          : currentVersion && currentVersion > 0
            ? currentVersion
            : items.length > 0
              ? Math.max(...items.map((i) => i.version))
              : 1;

      setActiveVersion(resolvedActive);
      setCompareVersionA(resolvedActive);
      setCompareVersionB(Math.max(0, resolvedActive - 1));
    } catch (err: unknown) {
      setVersionError(
        err instanceof Error ? err.message : "Failed to load versions."
      );
    } finally {
      setLoadingVersions(false);
    }
  }, [employeeId, canViewHistory, currentVersion]);

  React.useEffect(() => {
    fetchVersions();
  }, [fetchVersions]);

  // 2. Load Timeline when section changes
  React.useEffect(() => {
    if (subTab !== "timeline" || !employeeId || !canViewHistory) return;
    let active = true;
    setLoadingTimeline(true);
    getEmployeeSectionHistory(employeeId, selectedSection)
      .then((res) => {
        if (!active) return;
        setTimeline(res.timeline || []);
      })
      .catch(() => {
        if (!active) return;
        setTimeline([]);
      })
      .finally(() => {
        if (active) setLoadingTimeline(false);
      });
    return () => {
      active = false;
    };
  }, [employeeId, selectedSection, subTab, canViewHistory]);

  // 3. Load Diff when compare versions change
  React.useEffect(() => {
    if (subTab !== "compare" || !employeeId || !canViewHistory) return;
    let active = true;
    setLoadingDiff(true);
    getEmployeeVersionDiff(employeeId, compareVersionA, compareVersionB)
      .then((res) => {
        if (!active) return;
        setDiffChanges(res.changes || []);
      })
      .catch(() => {
        if (!active) return;
        setDiffChanges([]);
      })
      .finally(() => {
        if (active) setLoadingDiff(false);
      });
    return () => {
      active = false;
    };
  }, [employeeId, compareVersionA, compareVersionB, subTab, canViewHistory]);

  // Handle Verify
  const handleVerify = async (vNum: number) => {
    setVerifyingVersion(vNum);
    try {
      const res = await verifyEmployeeVersion(employeeId, vNum);
      setVerifications((prev) => ({ ...prev, [vNum]: res }));
    } catch (err: unknown) {
      setVerifications((prev) => ({
        ...prev,
        [vNum]: {
          version: vNum,
          valid: false,
          stateHash: "",
          calculatedHash: "",
          error: err instanceof Error ? err.message : "Verification failed",
        },
      }));
    } finally {
      setVerifyingVersion(null);
    }
  };

  // Open Rollback preview
  const handleOpenRollback = async (vNum: number) => {
    setRollbackTarget(vNum);
    setRollbackReason("");
    setRollbackError("");
    setLoadingRollbackPreview(true);
    try {
      const preview = await previewEmployeeRollback(employeeId, {
        targetVersion: vNum,
      });
      setRollbackPreview(preview);
    } catch (err: unknown) {
      setRollbackError(
        err instanceof Error
          ? err.message
          : "Cannot preview rollback for this version."
      );
    } finally {
      setLoadingRollbackPreview(false);
    }
  };

  // Execute Rollback
  const handleExecuteRollback = async () => {
    if (!rollbackTarget) return;
    if (!rollbackReason.trim()) {
      setRollbackError("Please provide a reason for the rollback.");
      return;
    }
    setSubmittingRollback(true);
    setRollbackError("");
    try {
      await rollbackEmployee(employeeId, {
        targetVersion: rollbackTarget,
        reason: rollbackReason.trim(),
        expectedVersion: currentVersion,
      });
      setActionSuccess(`Successfully rolled back to version ${rollbackTarget}.`);
      setRollbackTarget(null);
      setRollbackPreview(null);
      onReload();
      fetchVersions();
    } catch (err: unknown) {
      setRollbackError(
        err instanceof Error ? err.message : "Failed to execute rollback."
      );
    } finally {
      setSubmittingRollback(false);
    }
  };

  // Execute Reinstate
  const handleReinstate = async () => {
    setSubmittingReinstate(true);
    setActionSuccess("");
    try {
      await reinstateEmployee(employeeId, {
        reason: reinstateReason || "Reinstated by administrator",
        expectedVersion: currentVersion,
      });
      setActionSuccess("Employee successfully reinstated.");
      onReload();
      fetchVersions();
    } catch (err: unknown) {
      setVersionError(
        err instanceof Error ? err.message : "Failed to reinstate employee."
      );
    } finally {
      setSubmittingReinstate(false);
    }
  };

  // Execute Archive
  const handleArchive = async () => {
    setSubmittingArchive(true);
    setActionSuccess("");
    try {
      await archiveEmployee(
        employeeId,
        currentVersion,
        archiveReason || "Archived by administrator"
      );
      setShowArchiveConfirm(false);
      setActionSuccess("Employee successfully archived.");
      onReload();
      fetchVersions();
    } catch (err: unknown) {
      setVersionError(
        err instanceof Error ? err.message : "Failed to archive employee."
      );
    } finally {
      setSubmittingArchive(false);
    }
  };

  if (!canViewHistory) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-center text-sm text-amber-800">
        You do not have permission to view employee history (EMPLOYEE_HISTORY_VIEW required).
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* ARCHIVED BANNER WITH REINSTATE */}
      {archivedOn && (
        <div
          data-testid="archived-banner"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose-300 bg-rose-50 p-4 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <Archive className="size-6 text-rose-600" />
            <div>
              <h3 className="text-sm font-bold text-rose-900">
                Archived Employee Record
              </h3>
              <p className="text-xs text-rose-700">
                This employee was archived on {archivedOn}. Access is currently restricted.
              </p>
            </div>
          </div>

          {canArchiveOrReinstate && (
            <div className="flex items-center gap-2">
              <Input
                type="text"
                placeholder="Reinstate reason..."
                value={reinstateReason}
                onChange={(e) => setReinstateReason(e.target.value)}
                className="h-9 rounded-xl border border-rose-200 bg-card px-3 text-xs text-foreground outline-none"
              />
              <Button variant="ghost" size="sm"
                type="button"
                data-testid="reinstate-button"
                onClick={handleReinstate}
                disabled={submittingReinstate}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-60"
              >
                <RotateCcw className="size-3.5" />
                {submittingReinstate ? "Reinstating..." : "Reinstate"}
              </Button>
            </div>
          )}
        </div>
      )}

      {/* SUCCESS BANNER */}
      {actionSuccess && (
        <div
          role="status"
          className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-medium text-emerald-800"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-600" />
            <span>{actionSuccess}</span>
          </div>
          <Button variant="ghost" size="sm"
            type="button"
            aria-label="Dismiss confirmation"
            onClick={() => setActionSuccess("")}
            className="text-emerald-700 hover:text-emerald-900"
          >
            <X className="size-4" />
          </Button>
        </div>
      )}

      {/* HEADER & CONTROLS */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-2">
        <div>
          <h2 className="text-lg font-bold text-foreground">
            Audit History & Version Control
          </h2>
          <p className="text-xs text-muted-foreground">
            Review changes, compare versions or browse by section.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* ARCHIVE TRIGGER (if not archived) */}
          {!archivedOn && canArchiveOrReinstate && (
            <Button variant="ghost" size="sm"
              type="button"
              data-testid="archive-employee-btn"
              onClick={() => setShowArchiveConfirm(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-card px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
            >
              <Archive className="size-3.5" />
              Archive Record
            </Button>
          )}

          {/* SUBTABS */}
          <div className="inline-flex flex-wrap rounded-xl bg-muted p-1">
            <Button variant="ghost" size="sm"
              type="button"
              aria-pressed={subTab === "versions"}
              data-testid="tab-versions"
              onClick={() => setSubTab("versions")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                subTab === "versions"
                  ? "bg-card text-primary shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <History className="size-3.5" />
              Versions
            </Button>
            <Button variant="ghost" size="sm"
              type="button"
              aria-pressed={subTab === "timeline"}
              data-testid="tab-timeline"
              onClick={() => setSubTab("timeline")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                subTab === "timeline"
                  ? "bg-card text-primary shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Clock className="size-3.5" />
              Section Timeline
            </Button>
            <Button variant="ghost" size="sm"
              type="button"
              aria-pressed={subTab === "compare"}
              data-testid="tab-compare"
              onClick={() => setSubTab("compare")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                subTab === "compare"
                  ? "bg-card text-primary shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <GitCompare className="size-3.5" />
              Compare Versions
            </Button>
          </div>
        </div>
      </div>

      {/* 1. VERSIONS LIST */}
      {subTab === "versions" && (
        <div className="space-y-4">
          {versionError && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              {versionError}
            </p>
          )}

          {loadingVersions ? (
            <p className="p-8 text-center text-xs text-muted-foreground">
              Loading version history...
            </p>
          ) : versions.length === 0 ? (
            <p className="p-8 text-center text-xs text-muted-foreground">
              No version history records found.
            </p>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-border bg-card">
              <Table scrollLabel="Employee versions"
                data-testid="versions-table"
                className="w-full text-left text-xs text-foreground"
              >
                <TableHeader className="border-b border-border bg-muted text-[11px] font-bold text-muted-foreground">
                  <TableRow>
                    <TableHead className="normal-case tracking-normal whitespace-normal px-4 py-3">Version</TableHead>
                    <TableHead className="normal-case tracking-normal whitespace-normal px-4 py-3">Change Type</TableHead>
                    <TableHead className="normal-case tracking-normal whitespace-normal px-4 py-3">Effective Date</TableHead>
                    <TableHead className="normal-case tracking-normal whitespace-normal px-4 py-3">Recorded At</TableHead>
                    <TableHead className="normal-case tracking-normal whitespace-normal px-4 py-3">Actor / Reason</TableHead>
                    <TableHead className="normal-case tracking-normal whitespace-normal px-4 py-3">Integrity Badge</TableHead>
                    <TableHead className="normal-case tracking-normal whitespace-normal px-4 py-3 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-slate-100">
                  {versions.map((ver) => {
                    const isCurrent = ver.version === activeVersion;
                    const vCheck = verifications[ver.version];
                    const isVerifying = verifyingVersion === ver.version;

                    return (
                      <TableRow
                        key={ver.version}
                        data-testid={`version-row-${ver.version}`}
                        className={`hover:bg-muted/70 transition-colors ${
                          isCurrent ? "bg-blue-50/40" : ""
                        }`}
                      >
                        <TableCell className="whitespace-normal px-4 py-3 font-bold">
                          <span className="inline-flex items-center gap-2">
                            <span className="font-mono text-xs text-foreground">
                              v{ver.version}
                            </span>
                            {isCurrent && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                                <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                Current
                              </span>
                            )}
                          </span>
                        </TableCell>

                        <TableCell className="whitespace-normal px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                              ver.changeType === "ROLLBACK"
                                ? "bg-amber-100 text-amber-800"
                                : ver.changeType === "ARCHIVE"
                                  ? "bg-rose-100 text-rose-800"
                                  : ver.changeType === "REINSTATE"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-muted text-foreground"
                            }`}
                          >
                            {ver.changeType}
                          </span>
                        </TableCell>

                        <TableCell className="whitespace-normal px-4 py-3 text-muted-foreground">
                          {ver.effectiveFrom || "—"}
                        </TableCell>

                        <TableCell className="whitespace-normal px-4 py-3 text-muted-foreground">
                          {ver.recordedAt
                            ? new Date(ver.recordedAt).toLocaleString("en-GB")
                            : "—"}
                        </TableCell>

                        <TableCell className="whitespace-normal px-4 py-3">
                          <div className="font-medium text-foreground">
                            {ver.actor?.fullName || ver.actor?.userId || "System"}
                          </div>
                          {ver.reason && (
                            <div className="text-[11px] text-muted-foreground italic">
                              "{ver.reason}"
                            </div>
                          )}
                        </TableCell>

                        {/* VERIFICATION BADGE */}
                        <TableCell className="whitespace-normal px-4 py-3">
                          {vCheck ? (
                            vCheck.valid ? (
                              <span
                                data-testid={`verify-badge-${ver.version}`}
                                className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200"
                              >
                                <ShieldCheck className="size-3" />
                                Valid Hash
                              </span>
                            ) : (
                              <span
                                data-testid={`verify-badge-${ver.version}`}
                                className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700 border border-rose-200"
                              >
                                <ShieldAlert className="size-3" />
                                Corrupt Hash
                              </span>
                            )
                          ) : (
                            <Button variant="ghost" size="sm"
                              type="button"
                              data-testid={`verify-btn-${ver.version}`}
                              onClick={() => handleVerify(ver.version)}
                              disabled={isVerifying}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-blue-600"
                            >
                              <ShieldCheck className="size-3.5" />
                              {isVerifying ? "Verifying..." : "Verify Hash"}
                            </Button>
                          )}
                        </TableCell>

                        {/* ACTIONS */}
                        <TableCell className="whitespace-normal px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            {ver.version < activeVersion && canRollback && (
                              <Button variant="ghost" size="sm"
                                type="button"
                                data-testid={`rollback-btn-${ver.version}`}
                                onClick={() => handleOpenRollback(ver.version)}
                                className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
                              >
                                <Undo2 className="size-3" />
                                Roll Back
                              </Button>
                            )}

                            <Button variant="ghost" size="sm"
                              type="button"
                              onClick={() => {
                                const targetVer = ver.version;
                                const baseVer = targetVer > 1 ? targetVer - 1 : 0;
                                setCompareVersionA(targetVer);
                                setCompareVersionB(baseVer);
                                setSubTab("compare");
                              }}
                              className="text-[11px] font-medium text-blue-600 hover:underline"
                            >
                              Diff
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      )}

      {/* 2. SECTION TIMELINE */}
      {subTab === "timeline" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="employee-history-section" className="text-xs font-semibold text-muted-foreground">
              Section
            </label>
            <Select value={selectedSection} onValueChange={setSelectedSection}>
              <SelectTrigger id="employee-history-section" className="h-9 min-w-0 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SECTIONS.map((sec) => (
                  <SelectItem key={sec.id} value={sec.id}>
                    {sec.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {loadingTimeline ? (
            <p className="p-8 text-center text-xs text-muted-foreground">
              Loading timeline for {selectedSection}...
            </p>
          ) : timeline.length === 0 ? (
            <p className="p-8 text-center text-xs text-muted-foreground">
              No historical changes recorded for this section.
            </p>
          ) : (
            <div
              data-testid="section-timeline"
              className="relative space-y-4 border-l-2 border-border pl-6 ml-4"
            >
              {timeline.map((item, idx) => (
                <div
                  key={`${item.version}-${idx}`}
                  data-testid="timeline-entry"
                  className="relative space-y-1 rounded-2xl border border-border bg-card p-4 shadow-sm"
                >
                  <div className="absolute -left-[31px] top-4 size-3 rounded-full border-2 border-white bg-blue-600 shadow" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-foreground">
                      Version {item.version} • {item.changeType}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Effective: {item.effectiveFrom}
                    </span>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    By {item.actor?.fullName || item.actor?.userId || "System"} on{" "}
                    {new Date(item.recordedAt).toLocaleString("en-GB")}
                  </p>

                  {item.reason && (
                    <p className="text-xs italic text-muted-foreground">
                      Reason: "{item.reason}"
                    </p>
                  )}

                  <details className="mt-2 text-xs">
                    <summary className="cursor-pointer font-medium text-blue-600 hover:underline">
                      View Section Snapshot
                    </summary>
                    <pre className="mt-2 max-h-48 overflow-auto rounded-xl bg-muted p-3 text-[11px] text-foreground">
                      {JSON.stringify(item.snapshot, null, 2)}
                    </pre>
                  </details>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. COMPARE TWO VERSIONS */}
      {subTab === "compare" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-muted p-4">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <label htmlFor="employee-history-version-a" className="shrink-0 text-xs font-semibold text-muted-foreground">
                Version A
              </label>
              <Select value={String(compareVersionA)} onValueChange={value => setCompareVersionA(Number(value))}>
                <SelectTrigger id="employee-history-version-a" className="h-9 min-w-0 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {versions.map((v) => (
                    <SelectItem key={v.version} value={String(v.version)}>
                      v{v.version} ({v.changeType})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <span className="text-xs font-bold text-muted-foreground">vs</span>

            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <label htmlFor="employee-history-version-b" className="shrink-0 text-xs font-semibold text-muted-foreground">
                Version B
              </label>
              <Select value={String(compareVersionB)} onValueChange={value => setCompareVersionB(Number(value))}>
                <SelectTrigger id="employee-history-version-b" className="h-9 min-w-0 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">v0 (Initial / Empty)</SelectItem>
                  {versions.map((v) => (
                    <SelectItem key={v.version} value={String(v.version)}>
                      v{v.version} ({v.changeType})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {loadingDiff ? (
            <p className="p-8 text-center text-xs text-muted-foreground">
              Computing diff between v{compareVersionA} and v{compareVersionB}...
            </p>
          ) : diffChanges.length === 0 ? (
            <p className="p-8 text-center text-xs text-muted-foreground">
              No differences detected between v{compareVersionA} and v{compareVersionB}.
            </p>
          ) : (
            <div
              data-testid="version-diff-table"
              className="overflow-hidden rounded-2xl border border-border bg-card"
            >
              <Table scrollLabel="Version differences" className="w-full text-left text-xs text-foreground">
                <TableHeader className="border-b border-border bg-muted text-[11px] font-bold text-muted-foreground">
                  <TableRow>
                    <TableHead className="normal-case tracking-normal whitespace-normal px-4 py-3">Section</TableHead>
                    <TableHead className="normal-case tracking-normal whitespace-normal px-4 py-3">Field / Item</TableHead>
                    <TableHead className="normal-case tracking-normal whitespace-normal px-4 py-3">Change Type</TableHead>
                    <TableHead className="normal-case tracking-normal whitespace-normal px-4 py-3">Previous (v{compareVersionB})</TableHead>
                    <TableHead className="normal-case tracking-normal whitespace-normal px-4 py-3">Selected (v{compareVersionA})</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-slate-100">
                  {diffChanges.map((change, idx) => (
                    <TableRow
                      key={idx}
                      data-testid="diff-row"
                      className="hover:bg-muted transition-colors"
                    >
                      <TableCell className="whitespace-normal px-4 py-3 font-semibold">
                        {change.section}
                      </TableCell>
                      <TableCell className="whitespace-normal px-4 py-3 text-foreground">
                        {change.field || change.itemKey || "—"}
                      </TableCell>
                      <TableCell className="whitespace-normal px-4 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            change.type === "added"
                              ? "bg-emerald-100 text-emerald-800"
                              : change.type === "removed"
                                ? "bg-rose-100 text-rose-800"
                                : "bg-blue-100 text-blue-800"
                          }`}
                        >
                          {change.type}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-normal px-4 py-3 font-mono text-[11px] text-muted-foreground">
                        {formatDiffValue(change.old)}
                      </TableCell>
                      <TableCell className="whitespace-normal px-4 py-3 font-mono text-[11px] text-foreground">
                        {formatDiffValue(change.new)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      )}

      {/* ROLLBACK PREVIEW & CONFIRMATION MODAL */}
      {rollbackTarget !== null && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="touch-sheet overflow-y-auto w-full max-w-xl rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Undo2 className="size-5 text-amber-600" />
                <h3 className="text-base font-bold text-foreground">
                  Roll Back to Version {rollbackTarget}
                </h3>
              </div>
              <Button variant="ghost" size="sm"
                type="button"
                onClick={() => {
                  setRollbackTarget(null);
                  setRollbackPreview(null);
                }}
                className="text-muted-foreground hover:text-muted-foreground"
              >
                <X className="size-5" />
              </Button>
            </div>

            {rollbackError && (
              <p
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
              >
                {rollbackError}
              </p>
            )}

            {loadingRollbackPreview ? (
              <p className="p-6 text-center text-xs text-muted-foreground">
                Loading rollback preview...
              </p>
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-muted-foreground">
                  Rolling back to <strong>v{rollbackTarget}</strong> will restore the employee's state to match that version. A new version record of type <code>ROLLBACK</code> will be created.
                </p>

                {/* EFFECTS IN OTHER MODULES THAT ARE NOT UNDONE */}
                {rollbackPreview?.nonUndoneEffects &&
                  rollbackPreview.nonUndoneEffects.length > 0 && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                        <AlertTriangle className="size-4 text-amber-600 shrink-0" />
                        <span>Effects in other modules that are NOT undone:</span>
                      </div>
                      <ul className="list-disc pl-5 text-[11px] text-amber-800 space-y-1">
                        {rollbackPreview.nonUndoneEffects.map((eff, i) => (
                          <li key={i}>{eff}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                {/* DIFF SUMMARY */}
                {rollbackPreview?.diff && rollbackPreview.diff.length > 0 && (
                  <div className="rounded-xl border border-border bg-muted p-3 max-h-40 overflow-auto">
                    <p className="text-xs font-bold text-foreground mb-2">
                      {rollbackPreview.diff.length} changes will be reverted:
                    </p>
                    <div className="space-y-1 text-[11px]">
                      {rollbackPreview.diff.map((d, i) => (
                        <div key={i} className="text-muted-foreground">
                          • {d.section}.{d.field || d.itemKey}: {d.type}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* REASON INPUT */}
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Rollback Reason (Required) <span className="text-rose-500">*</span>
                  </label>
                  <Textarea
                    data-testid="rollback-reason-input"
                    value={rollbackReason}
                    onChange={(e) => setRollbackReason(e.target.value)}
                    placeholder="Describe why this rollback is necessary..."
                    rows={3}
                    className="w-full rounded-xl border border-border bg-card p-3 text-xs text-foreground outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
                  />
                </div>

                {/* MODAL ACTIONS */}
                <div className="flex justify-end gap-2 pt-2 border-t border-border">
                  <Button variant="ghost" size="sm"
                    type="button"
                    onClick={() => {
                      setRollbackTarget(null);
                      setRollbackPreview(null);
                    }}
                    className="rounded-xl border border-border px-4 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted"
                  >
                    Cancel
                  </Button>
                  <Button variant="ghost" size="sm"
                    type="button"
                    data-testid="confirm-rollback-btn"
                    onClick={handleExecuteRollback}
                    disabled={submittingRollback || !rollbackReason.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                  >
                    <Undo2 className="size-3.5" />
                    {submittingRollback ? "Rolling back..." : "Confirm Rollback"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ARCHIVE CONFIRMATION MODAL */}
      {showArchiveConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="touch-sheet overflow-y-auto w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Archive className="size-5 text-rose-600" />
                <h3 className="text-base font-bold text-rose-900">
                  Archive Employee
                </h3>
              </div>
              <Button variant="ghost" size="sm"
                type="button"
                onClick={() => setShowArchiveConfirm(false)}
                className="text-muted-foreground hover:text-muted-foreground"
              >
                <X className="size-5" />
              </Button>
            </div>

            <p className="text-xs text-muted-foreground">
              Archiving hides the employee from active directories and ends all open temporal records. The record is preserved in history and can be reinstated later.
            </p>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Archive Reason
              </label>
              <Textarea
                value={archiveReason}
                onChange={(e) => setArchiveReason(e.target.value)}
                placeholder="Reason for archiving (e.g. employee left company)..."
                rows={2}
                className="w-full rounded-xl border border-border bg-card p-2.5 text-xs text-foreground outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button variant="ghost" size="sm"
                type="button"
                onClick={() => setShowArchiveConfirm(false)}
                className="rounded-xl border border-border px-4 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted"
              >
                Cancel
              </Button>
              <Button variant="ghost" size="sm"
                type="button"
                data-testid="confirm-archive-btn"
                onClick={handleArchive}
                disabled={submittingArchive}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                <Archive className="size-3.5" />
                {submittingArchive ? "Archiving..." : "Archive Record"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
