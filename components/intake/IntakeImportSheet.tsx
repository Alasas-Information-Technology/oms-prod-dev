"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, AlertCircle, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api/axios";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Progress } from "@/components/ui/progress";

interface ImportRowResult {
  submissionId: string;
  result: string;
  employeeId?: string | null;
  message: string;
}

interface ImportBatchResponse {
  batchId: string;
  mode: string;
  created: number;
  linked: number;
  failed: number;
  rows: ImportRowResult[];
}

interface IntakeImportSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  submissionIds: string[];
  onDone: () => void;
}

function resultWord(result: string): { label: string; ok: boolean } {
  const r = result.toUpperCase();
  if (r === "WOULD_CREATE") return { label: "Will be created", ok: true };
  if (r === "WOULD_LINK") return { label: "Will be linked", ok: true };
  if (r === "IMPORTED" || r === "CREATED") return { label: "Created", ok: true };
  if (r === "LINKED") return { label: "Linked", ok: true };
  return { label: "Can't be imported", ok: false };
}

export function IntakeImportSheet({
  open,
  onOpenChange,
  submissionIds,
  onDone,
}: IntakeImportSheetProps) {
  const [stage, setStage] = useState<"checking" | "ready" | "importing" | "done">("checking");
  const [dryResult, setDryResult] = useState<ImportBatchResponse | null>(null);
  const [finalResult, setFinalResult] = useState<ImportBatchResponse | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || submissionIds.length === 0) return;
    let cancelled = false;
    const runDry = async () => {
      setStage("checking");
      setError("");
      setDryResult(null);
      setFinalResult(null);
      try {
        const res = await api.post<ImportBatchResponse>("/intake/import", {
          submissionIds,
          dryRun: true,
        });
        if (!cancelled) {
          setDryResult(res.data);
          setStage("ready");
        }
      } catch {
        if (!cancelled) {
          setError("Could not run the import check. Try again.");
          setStage("ready");
        }
      }
    };
    void runDry();
    return () => {
      cancelled = true;
    };
  }, [open, submissionIds]);

  const runnableIds = (dryResult?.rows ?? [])
    .filter((r) => ["WOULD_CREATE", "WOULD_LINK"].includes(r.result.toUpperCase()))
    .map((r) => r.submissionId);

  const confirmImport = async () => {
    if (runnableIds.length === 0) return;
    setStage("importing");
    setError("");
    try {
      const res = await api.post<ImportBatchResponse>("/intake/import", {
        submissionIds: runnableIds,
        dryRun: false,
      });
      setFinalResult(res.data);
      setStage("done");
      toast.success(`Import finished: ${res.data.created} created, ${res.data.linked} linked, ${res.data.failed} failed.`);
      onDone();
    } catch {
      setError("Import failed. Check the entries and try again.");
      setStage("ready");
    }
  };

  const rowsToDisplay = stage === "done" ? finalResult?.rows ?? [] : dryResult?.rows ?? [];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>Import approved employees</SheetTitle>
          <SheetDescription>
            {stage === "checking" && "Checking selected entries before creating employee records…"}
            {stage === "ready" && "Review the check results. Entries that can't be imported are left out automatically."}
            {stage === "importing" && "Creating outsourced employee records and copying documents…"}
            {stage === "done" && "Import finished."}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-5 space-y-5 px-4 pb-6">
          {(stage === "checking" || stage === "importing") && (
            <div className="space-y-2 py-6">
              <Progress value={stage === "checking" ? 45 : 80} aria-label="Import progress" />
              <p className="text-center text-sm text-muted-foreground">
                {stage === "checking" ? "Running dry run check…" : "Importing employees…"}
              </p>
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}

          {rowsToDisplay.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-start text-sm">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th scope="col" className="p-3 text-start font-medium">Result</th>
                    <th scope="col" className="p-3 text-start font-medium">Details</th>
                    <th scope="col" className="p-3 text-end font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {rowsToDisplay.map((r) => {
                    const meta = resultWord(r.result);
                    return (
                      <tr key={r.submissionId} className="border-t border-border">
                        <td className="p-3 align-top">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                              meta.ok ? "text-emerald-700 dark:text-emerald-300" : "text-destructive"
                            }`}
                          >
                            {meta.ok ? <CheckCircle2 className="size-4" /> : <AlertCircle className="size-4" />}
                            {meta.label}
                          </span>
                        </td>
                        <td className="p-3 align-top text-xs text-muted-foreground">{r.message}</td>
                        <td className="p-3 text-end align-top">
                          {stage === "done" && r.employeeId ? (
                            <Link
                              href={`/app/employees/${encodeURIComponent(r.employeeId)}`}
                              className="inline-flex items-center gap-1 text-xs font-medium text-secondary underline-offset-4 hover:underline dark:text-primary"
                            >
                              Open employee
                              <ExternalLink className="size-3" />
                            </Link>
                          ) : !meta.ok ? (
                            <Link
                              href={`/app/workforce/intake/submissions/${encodeURIComponent(r.submissionId)}`}
                              className="inline-flex items-center gap-1 text-xs font-medium text-secondary underline-offset-4 hover:underline dark:text-primary"
                            >
                              Open entry
                              <ExternalLink className="size-3" />
                            </Link>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {stage === "ready" && (
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                className="min-h-10 text-secondary"
                disabled={runnableIds.length === 0}
                onClick={() => void confirmImport()}
              >
                Import {runnableIds.length} {runnableIds.length === 1 ? "employee" : "employees"}
              </Button>
            </div>
          )}

          {stage === "done" && finalResult && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
              <Link
                href={`/app/workforce/intake/imports/${encodeURIComponent(finalResult.batchId)}`}
                className="text-sm font-medium text-secondary underline-offset-4 hover:underline dark:text-primary"
              >
                Open batch report
              </Link>
              <Button type="button" onClick={() => onOpenChange(false)}>
                Done
              </Button>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
