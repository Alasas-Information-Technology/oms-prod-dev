"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ExternalLink } from "lucide-react";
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
    <main className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <div className="space-y-2">
        <Breadcrumb
          items={[
            { label: "Employee intake", href: "/app/workforce/intake?tab=imports" },
            { label: "Imports", href: "/app/workforce/intake?tab=imports" },
            { label: batch?.mode === "DRY_RUN" ? "Check report" : "Import batch" },
          ]}
        />
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {batch?.mode === "DRY_RUN" ? "Import check report" : "Import batch report"}
        </h1>
        {batch && (
          <p className="text-sm text-muted-foreground">
            Run on {formatIntakeDateDubai(batch.startedAt)} · {batch.rowsSelected} selected ·{" "}
            {batch.rowsCreated} created · {batch.rowsLinked} linked · {batch.rowsFailed} failed
          </p>
        )}
      </div>

      {error && (
        <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {loading ? (
        <Skeleton className="h-48 w-full rounded-lg" />
      ) : !batch || batch.rows.length === 0 ? (
        <div className="rounded-lg border border-border p-6 text-sm text-muted-foreground">
          No rows recorded for this batch.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full text-start text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="p-3 text-start font-medium">Result</th>
                <th className="p-3 text-start font-medium">Details</th>
                <th className="p-3 text-end font-medium">Links</th>
              </tr>
            </thead>
            <tbody>
              {batch.rows.map((r) => (
                <tr key={r.importRowId} className="border-t border-border">
                  <td className="p-3 align-top">
                    <Badge tone={rowTone(r.result)}>{rowWord(r.result)}</Badge>
                  </td>
                  <td className="p-3 align-top text-foreground">{r.message}</td>
                  <td className="p-3 text-end align-top">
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
