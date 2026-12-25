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
import api from "@/lib/api/axios";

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

export function IdentityHealthPanel({ embedded = false }: { embedded?: boolean }) {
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
      const { data } = await api.get<IntegrityReport>("/administration/identity-integrity");
      setReport(data);
    } catch (err: unknown) {
      const status =
        typeof err === "object" && err !== null && "response" in err
          ? (err as { response?: { status?: number } }).response?.status
          : undefined;
      if (status === 403) {
        setError("Only a system administrator can view identity integrity.");
      } else {
        setError(err instanceof Error ? err.message : "Failed to load identity health data.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => void fetchReport(), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const handleRepairCopyDrift = async () => {
    setRepairing(true);
    try {
      const { data: result } = await api.post<{ repairedCount?: number; summary?: IntegrityReport }>(
        "/administration/identity-integrity/repair-copy-drift"
      );
      toast.success(
        `Copy drift repaired successfully. ${result.repairedCount || 0} copy fields updated.`
      );
      setConfirmRepairOpen(false);
      if (result.summary) {
        setReport(result.summary);
      } else {
        await fetchReport();
      }
    } catch (err: unknown) {
      const message =
        typeof err === "object" &&
        err !== null &&
        "response" in err &&
        typeof (err as { response?: { data?: { message?: string } } }).response?.data?.message === "string"
          ? (err as { response: { data: { message: string } } }).response.data.message
          : err instanceof Error
            ? err.message
            : "Failed to execute copy drift repair.";
      toast.error(message);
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

  const HeadingTag = embedded ? "h2" : "h1";

  return (
    <div className="space-y-6" data-testid="identity-health-panel">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <HeadingTag className={embedded
            ? "font-display text-lg font-semibold tracking-tight text-foreground flex items-center gap-2"
            : "font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl flex items-center gap-2.5"
          }>
            <ShieldCheck className={embedded ? "size-5 text-primary" : "size-6 text-primary"} aria-hidden="true" />
            Identity health
          </HeadingTag>
          <p className="text-sm text-muted-foreground mt-1 max-w-[70ch]">
            Audits consistency between Employee Master records and Identity copies. No credentials or secrets are exposed.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchReport}
            disabled={loading || repairing}
            className="text-xs gap-1.5"
            data-testid="refresh-health-btn"
          >
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            Refresh
          </Button>

          {hasCopyDrift && (
            <Button
              size="sm"
              onClick={(event) => { setRepairAnchor(event.currentTarget); setConfirmRepairOpen(true); }}
              disabled={loading || repairing}
              className="text-xs gap-1.5 font-semibold"
              data-testid="repair-copy-drift-btn"
            >
              <Wrench className="size-3.5" aria-hidden="true" />
              Repair copy drift
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-destructive/30 bg-destructive/10 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-destructive">
              High severity issues
            </span>
            <div className="text-2xl font-bold text-foreground tabular-nums mt-1" data-testid="high-severity-count">
              {highSeverityCount}
            </div>
          </div>
          <ShieldAlert className="size-7 text-destructive/80" aria-hidden="true" />
        </div>

        <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
              Medium (copy drift)
            </span>
            <div className="text-2xl font-bold text-foreground tabular-nums mt-1" data-testid="medium-severity-count">
              {mediumSeverityCount}
            </div>
          </div>
          <AlertTriangle className="size-7 text-amber-600/80 dark:text-amber-400/80" aria-hidden="true" />
        </div>

        <div className="p-4 rounded-xl border border-border bg-muted/40 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-muted-foreground">
              Low severity / notes
            </span>
            <div className="text-2xl font-bold text-foreground tabular-nums mt-1" data-testid="low-severity-count">
              {lowSeverityCount}
            </div>
          </div>
          <Info className="size-7 text-muted-foreground/70" aria-hidden="true" />
        </div>
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-xl border border-destructive/30 bg-destructive/10 text-sm text-destructive font-medium">
          {error}
        </div>
      )}

      <div className="border border-border rounded-xl bg-card overflow-hidden">
        <div className="px-4 py-3 bg-muted/40 border-b border-border flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-foreground">
            Integrity checks &amp; affected accounts
          </h3>
          <span className="text-xs text-muted-foreground">
            Max {report?.subjectLimit || 25} accounts shown per check
          </span>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-muted-foreground flex items-center justify-center gap-2" role="status">
            <RefreshCw className="size-4 animate-spin" aria-hidden="true" />
            <span>Scanning identity integrity…</span>
          </div>
        ) : report?.checks && report.checks.length > 0 ? (
          <div className="divide-y divide-border">
            {report.checks.map((item) => {
              const severityMeta = {
                HIGH: { badge: "bg-destructive/10 text-destructive border-destructive/30", label: "High" },
                MEDIUM: { badge: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30", label: "Medium" },
                LOW: { badge: "bg-muted text-muted-foreground border-border", label: "Low" },
              }[item.severity] || { badge: "bg-muted text-muted-foreground border-border", label: item.severity };

              return (
                <div key={item.check} className="p-4 space-y-3" data-testid={`integrity-check-${item.check}`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-foreground">
                          {formatCheckCode(item.check)}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full border text-xs font-medium ${severityMeta.badge}`}
                        >
                          {severityMeta.label}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-muted text-foreground text-xs font-mono font-medium tabular-nums">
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
                        <Wrench className="size-3.5 mr-1" aria-hidden="true" /> Repair drift
                      </Button>
                    )}
                  </div>

                  {item.subjects && item.subjects.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-xs font-medium text-muted-foreground block">
                        Affected account IDs:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {item.subjects.map((subId, idx) => (
                          <Link
                            key={idx}
                            href={`/app/administration/users/${encodeURIComponent(subId)}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-muted/60 hover:bg-muted text-xs font-mono text-primary border border-border hover:underline transition"
                            data-testid="integrity-subject-link"
                          >
                            <span>{subId}</span>
                            <ExternalLink className="size-3 opacity-70" aria-hidden="true" />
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
            <CheckCircle2 className="size-8 text-emerald-600 dark:text-emerald-400 mx-auto" aria-hidden="true" />
            <p className="font-semibold text-foreground text-sm">
              All identity integrity checks passing
            </p>
            <p>No copy drift or role anomalies were detected across the system.</p>
          </div>
        )}
      </div>

      <AlertDialog anchor={repairAnchor} open={confirmRepairOpen} onOpenChange={setConfirmRepairOpen}>
        <AlertDialogContent data-testid="repair-copy-drift-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm copy drift repair</AlertDialogTitle>
            <AlertDialogDescription>
              Safe repair will synchronize stale name, job title, and contact copy values in the identity table with the authoritative Employee Master records. No credentials, tokens, or HR data will be altered.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="p-3 rounded-lg bg-primary/10 border border-primary/25 text-xs text-foreground space-y-1">
            <span className="font-semibold block">Audited action</span>
            <p className="text-muted-foreground">This repair is executed idempotently and recorded in the security audit log.</p>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel asChild>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmRepairOpen(false)}
                disabled={repairing}
              >
                Cancel
              </Button>
            </AlertDialogCancel>
            <Button
              size="sm"
              disabled={repairing}
              onClick={handleRepairCopyDrift}
              data-testid="confirm-repair-drift-btn"
              className="font-semibold"
            >
              {repairing ? "Repairing…" : "Confirm & repair"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
