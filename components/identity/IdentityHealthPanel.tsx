"use client";

import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Wrench,
  ExternalLink,
  ShieldCheck,
  Info,
} from "lucide-react";
import { toast } from "sonner";

export interface IntegrityCheck {
  check: string;
  severity: "HIGH" | "MEDIUM" | "LOW" | string;
  count: number;
  subjects: string[];
}

export interface IntegrityReport {
  checks: IntegrityCheck[];
  subjectLimit: number;
}

const checkDescriptions: Record<string, string> = {
  COPY_DRIFT_FIRST_NAME: "First name copy in identity table differs from employee core master record.",
  COPY_DRIFT_LAST_NAME: "Last name copy in identity table differs from employee core master record.",
  COPY_DRIFT_WORK_EMAIL: "Email copy in identity table differs from active employee contact email.",
  COPY_DRIFT_JOB_TITLE: "Job title copy in identity table differs from employee assignment record.",
  COPY_DRIFT_MOBILE_NO: "Mobile number copy in identity table differs from employee contact record.",
  NO_ACTIVE_ADMINISTRATOR: "Critical security risk: Zero active system administrators exist in the database.",
  ACTIVE_EMPLOYEE_ACCOUNT_WITHOUT_EMPLOYEE_ROLE: "Active internal employee account is missing the required EMPLOYEE role.",
  EMPLOYEE_ROLE_WITHOUT_EMPLOYEE: "User has the EMPLOYEE role but is not linked to any employee master record.",
  IDENTITY_INTEGRITY_DRIFT: "Discrepancy detected between employee records and corresponding user identity copies.",
};

const formatCheckCode = (code: string) => {
  return code
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

export function IdentityHealthPanel() {
  const [report, setReport] = useState<IntegrityReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [repairing, setRepairing] = useState(false);
  const [repairAnchor, setRepairAnchor] = useState<HTMLElement | null>(null);
  const [confirmRepairOpen, setConfirmRepairOpen] = useState(false);

  const fetchReport = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/administration/identity-integrity");
      if (!res.ok) {
        if (res.status === 403) {
          throw new Error("Only a system administrator can view identity integrity.");
        }
        throw new Error(`Failed to load identity health report (${res.status})`);
      }
      const data = await res.json();
      setReport(data);
    } catch (err: any) {
      setError(err?.message || "Failed to load identity health data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, []);

  const handleRepairCopyDrift = async () => {
    setRepairing(true);
    try {
      const res = await fetch("/api/administration/identity-integrity/repair-copy-drift", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.message || `Repair failed with status ${res.status}`);
      }
      const result = await res.json();
      toast.success(
        `Copy drift repaired successfully. ${result.repairedCount || 0} copy fields updated.`
      );
      setConfirmRepairOpen(false);
      if (result.summary) {
        setReport(result.summary);
      } else {
        await fetchReport();
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to execute copy drift repair.");
    } finally {
      setRepairing(false);
    }
  };

  const hasCopyDrift = report?.checks?.some((c) =>
    c.check.toUpperCase().includes("DRIFT")
  );

  const highSeverityCount =
    report?.checks
      ?.filter((c) => c.severity === "HIGH")
      .reduce((sum, c) => sum + c.count, 0) || 0;

  const mediumSeverityCount =
    report?.checks
      ?.filter((c) => c.severity === "MEDIUM")
      .reduce((sum, c) => sum + c.count, 0) || 0;

  const lowSeverityCount =
    report?.checks
      ?.filter((c) => c.severity === "LOW")
      .reduce((sum, c) => sum + c.count, 0) || 0;

  return (
    <div className="space-y-6" data-testid="identity-health-panel">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/70 pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <ShieldCheck className="size-6 text-primary" />
            Identity Health & Integrity
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Audits consistency between Employee Master records and Identity copies. No credentials or secrets are exposed.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchReport}
            disabled={loading || repairing}
            className="text-xs gap-1.5"
            data-testid="refresh-health-btn"
          >
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>

          {hasCopyDrift && (
            <Button
              size="sm"
              onClick={(event) => { setRepairAnchor(event.currentTarget); setConfirmRepairOpen(true); }}
              disabled={loading || repairing}
              className="text-xs gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold"
              data-testid="repair-copy-drift-btn"
            >
              <Wrench className="size-3.5" />
              Repair copy drift
            </Button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/50 flex items-center justify-between">
          <div>
            <span className="text-2xs uppercase tracking-wider font-bold text-rose-700">
              High Severity Issues
            </span>
            <div className="text-2xl font-bold text-rose-900 mt-1" data-testid="high-severity-count">
              {highSeverityCount}
            </div>
          </div>
          <ShieldAlert className="size-8 text-rose-500/70" />
        </div>

        <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/50 flex items-center justify-between">
          <div>
            <span className="text-2xs uppercase tracking-wider font-bold text-amber-700">
              Medium (Copy Drift)
            </span>
            <div className="text-2xl font-bold text-amber-900 mt-1" data-testid="medium-severity-count">
              {mediumSeverityCount}
            </div>
          </div>
          <AlertTriangle className="size-8 text-amber-500/70" />
        </div>

        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <span className="text-2xs uppercase tracking-wider font-bold text-slate-600">
              Low Severity / Notes
            </span>
            <div className="text-2xl font-bold text-slate-900 mt-1" data-testid="low-severity-count">
              {lowSeverityCount}
            </div>
          </div>
          <Info className="size-8 text-slate-400" />
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div role="alert" className="p-4 rounded-xl border border-rose-300 bg-rose-50 text-xs text-rose-900 font-medium">
          {error}
        </div>
      )}

      {/* Checks Table */}
      <div className="border border-border rounded-xl bg-card overflow-hidden shadow-xs">
        <div className="px-4 py-3 bg-muted/40 border-b border-border flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Integrity Checks & Affected Subjects
          </h2>
          <span className="text-2xs text-muted-foreground">
            Max {report?.subjectLimit || 25} subjects shown per check
          </span>
        </div>

        {loading ? (
          <div className="p-10 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
            <RefreshCw className="size-4 animate-spin" />
            <span>Scanning identity integrity…</span>
          </div>
        ) : report?.checks && report.checks.length > 0 ? (
          <div className="divide-y divide-border">
            {report.checks.map((item) => {
              const severityMeta = {
                HIGH: { badge: "bg-rose-100 text-rose-800 border-rose-300", label: "High" },
                MEDIUM: { badge: "bg-amber-100 text-amber-800 border-amber-300", label: "Medium" },
                LOW: { badge: "bg-slate-100 text-slate-800 border-slate-300", label: "Low" },
              }[item.severity] || { badge: "bg-slate-100 text-slate-800 border-slate-300", label: item.severity };

              return (
                <div key={item.check} className="p-4 space-y-3" data-testid={`integrity-check-${item.check}`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-foreground">
                          {formatCheckCode(item.check)}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wider ${severityMeta.badge}`}
                        >
                          {severityMeta.label}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-muted text-foreground text-xs font-mono font-semibold">
                          {item.count} affected
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {checkDescriptions[item.check] || `Integrity check code: ${item.check}`}
                      </p>
                    </div>

                    {item.check.toUpperCase().includes("DRIFT") && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(event) => { setRepairAnchor(event.currentTarget); setConfirmRepairOpen(true); }}
                        className="text-xs shrink-0 self-start sm:self-center"
                      >
                        <Wrench className="size-3 mr-1" /> Repair drift
                      </Button>
                    )}
                  </div>

                  {/* Subjects list */}
                  {item.subjects && item.subjects.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-2xs font-semibold text-muted-foreground uppercase tracking-wider block">
                        Affected Subject Accounts:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {item.subjects.map((subId, idx) => (
                          <Link
                            key={idx}
                            href={`/app/administration/users/${encodeURIComponent(subId)}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-muted/60 hover:bg-muted text-xs font-mono text-primary border border-border/60 hover:underline transition"
                            data-testid="integrity-subject-link"
                          >
                            <span>{subId}</span>
                            <ExternalLink className="size-2.5 opacity-60" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-10 text-center space-y-2 text-xs text-muted-foreground">
            <CheckCircle2 className="size-8 text-emerald-600 mx-auto" />
            <p className="font-semibold text-foreground text-sm">
              All identity integrity checks passing
            </p>
            <p>No copy drift or role anomalies were detected across the system.</p>
          </div>
        )}
      </div>

      {/* Confirmation Modal for Safe Repair (Copy Drift) */}
      <AlertDialog anchor={repairAnchor} open={confirmRepairOpen} onOpenChange={setConfirmRepairOpen}>
        <AlertDialogContent data-testid="repair-copy-drift-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Copy Drift Repair</AlertDialogTitle>
            <AlertDialogDescription>
              Safe repair will synchronize stale name, job title, and contact copy values in the identity table with the authoritative Employee Master records. No credentials, tokens, or HR data will be altered.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900 space-y-1">
            <span className="font-semibold block">Audited Action</span>
            <p>This repair is executed idempotently and recorded in the security audit log.</p>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel asChild><Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmRepairOpen(false)}
              disabled={repairing}
            >
              Cancel
            </Button></AlertDialogCancel>
            <Button
              size="sm"
              disabled={repairing}
              onClick={handleRepairCopyDrift}
              data-testid="confirm-repair-drift-btn"
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
            >
              {repairing ? "Repairing…" : "Confirm & Repair"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

