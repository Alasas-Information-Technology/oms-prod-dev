"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AlertTriangle, CheckCircle2, ExternalLink, Link2, Users } from "lucide-react";
import api from "@/lib/api/axios";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatIntakeDateDubai } from "@/lib/intake/labels";

interface BatchRow {
  importRowId: string;
  submissionId: string;
  result: string;
  employeeId: string | null;
  message: string;
  createdAt: string;
}

interface BatchDetail {
  batchId: string;
  mode: string;
  rowsSelected: number;
  rowsCreated: number;
  rowsLinked: number;
  rowsFailed: number;
  startedAt: string;
  finishedAt: string | null;
  rows: BatchRow[];
}

function rowTone(r: string): "success" | "info" | "danger" | "neutral" {
  const u = r.toUpperCase();
  if (u === "CREATED" || u === "IMPORTED") return "success";
  if (u === "LINKED" || u === "WOULD_LINK" || u === "WOULD_CREATE") return "info";
  if (u === "FAILED") return "danger";
  return "neutral";
}

function rowWord(r: string): string {
  const u = r.toUpperCase();
  if (u === "CREATED" || u === "IMPORTED") return "Created";
  if (u === "LINKED") return "Linked";
  if (u === "WOULD_CREATE") return "Would create";
  if (u === "WOULD_LINK") return "Would link";
  if (u === "SKIPPED") return "Skipped";
  if (u === "FAILED") return "Failed";
  return u;
}

export default function IntakeImportBatchPage() {
  const { batchId } = useParams<{ batchId: string }>();
  const [batch, setBatch] = useState<BatchDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const res = await api.get<BatchDetail>(`/intake/imports/${encodeURIComponent(batchId)}`);
        if (!cancelled) {
          setBatch(res.data);
          setError("");
        }
      } catch {
        if (!cancelled) setError("Could not load this import batch.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [batchId]);

  return (
    <main className="w-full space-y-6 p-4 sm:p-6 lg:px-8">
      <div className="space-y-2">
        <Breadcrumb
          items={[
            { label: "Employee data collection", href: "/app/workforce/intake?tab=imports" },
            { label: "Imports", href: "/app/workforce/intake?tab=imports" },
            { label: batch?.mode === "DRY_RUN" ? "Check report" : "Import batch" },
          ]}
        />
        <h1 className="text-2xl font-semibold tracking-tight font-display text-foreground">
          {batch?.mode === "DRY_RUN" ? "Import check report" : "Import batch report"}
        </h1>
        {batch && (
          <p className="text-sm text-muted-foreground">
            Run on {formatIntakeDateDubai(batch.startedAt)}
          </p>
        )}
      </div>

      {batch && (
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <div className="rounded-xl border border-border/70 bg-card p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">Selected</span>
              <span className="flex size-8 items-center justify-center rounded-lg bg-secondary/10 text-secondary dark:text-primary">
                <Users className="size-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl font-bold font-display tabular-nums text-foreground">{batch.rowsSelected}</p>
          </div>
          <div className="rounded-xl border border-border/70 bg-card p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">Created</span>
              <span className="flex size-8 items-center justify-center rounded-lg bg-success/10 text-success">
                <CheckCircle2 className="size-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl font-bold font-display tabular-nums text-success">{batch.rowsCreated}</p>
          </div>
          <div className="rounded-xl border border-border/70 bg-card p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">Linked</span>
              <span className="flex size-8 items-center justify-center rounded-lg bg-info/10 text-info">
                <Link2 className="size-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl font-bold font-display tabular-nums text-info">{batch.rowsLinked}</p>
          </div>
          <div className="rounded-xl border border-border/70 bg-card p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">Failed</span>
              <span className={`flex size-8 items-center justify-center rounded-lg ${batch.rowsFailed > 0 ? "bg-danger/10 text-danger" : "bg-muted text-muted-foreground"}`}>
                <AlertTriangle className="size-4" aria-hidden="true" />
              </span>
            </div>
            <p className={`mt-2.5 text-2xl font-bold font-display tabular-nums ${batch.rowsFailed > 0 ? "text-danger" : "text-foreground"}`}>{batch.rowsFailed}</p>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <span>{error}</span>
          <Link
            href="/app/workforce/intake?tab=imports"
            className="text-xs font-medium underline underline-offset-4 hover:text-foreground"
          >
            Back to imports
          </Link>
        </div>
      )}

      {loading ? (
        <Skeleton className="h-48 w-full rounded-lg" />
      ) : !batch || batch.rows.length === 0 ? (
        <div className="rounded-lg border border-border p-6 text-sm text-muted-foreground">
          No rows recorded for this batch.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border/70 bg-card shadow-xs">
          <table className="w-full text-start text-sm">
            <thead className="border-b border-border/60 bg-muted/30 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 text-start font-semibold">Result</th>
                <th scope="col" className="px-4 py-3 text-start font-semibold">Details</th>
                <th scope="col" className="px-4 py-3 text-end font-semibold">Links</th>
              </tr>
            </thead>
            <tbody>
              {batch.rows.map((r) => (
                <tr key={r.importRowId} className="border-t border-border/50 transition-colors hover:bg-muted/20">
                  <td className="px-4 py-3 align-top">
                    <Badge tone={rowTone(r.result)}>{rowWord(r.result)}</Badge>
                  </td>
                  <td className="px-4 py-3 align-top break-words text-foreground">{r.message}</td>
                  <td className="px-4 py-3 text-end align-top">
                    <div className="inline-flex flex-wrap items-center justify-end gap-3 text-xs">
                      <Link
                        href={`/app/workforce/intake/submissions/${encodeURIComponent(r.submissionId)}`}
                        className="inline-flex items-center gap-1 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                      >
                        Entry
                      </Link>
                      {r.employeeId && (
                        <Link
                          href={`/app/employees/${encodeURIComponent(r.employeeId)}`}
                          className="inline-flex items-center gap-1 font-medium text-secondary underline-offset-4 hover:underline dark:text-primary"
                        >
                          Open employee
                          <ExternalLink className="size-3" />
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
