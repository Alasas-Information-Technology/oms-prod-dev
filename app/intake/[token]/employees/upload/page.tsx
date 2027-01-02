"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, FileSpreadsheet, UploadCloud, X } from "lucide-react";
import { VendorIntakeShell } from "@/components/intake/VendorIntakeShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface ExcelResult {
  totalRows: number;
  created: number;
  updated?: number;
  skipped: number;
  failed: number;
  notes?: string[];
  results: Array<{ rowNumber: number; status: string; message: string }>;
}

export default function VendorExcelUploadPage() {
  const { token } = useParams<{ token: string }>();
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [resultFilter, setResultFilter] = useState<"ALL" | "CREATED" | "SKIPPED" | "FAILED">("ALL");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ExcelResult | null>(null);

  const visibleRows = useMemo(() => {
    const rows = result?.results ?? [];
    if (resultFilter === "ALL") return rows;
    if (resultFilter === "FAILED") return rows.filter((r) => r.status !== "CREATED" && r.status !== "SKIPPED");
    return rows.filter((r) => r.status === resultFilter);
  }, [result, resultFilter]);

  const handleDrop = (e: React.DragEvent<HTMLFormElement>) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) setFile(dropped);
  };

  const upload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/intake/vendor/upload", { method: "POST", body: fd });
      if (!res.ok) {
        const j = await res.json().catch(() => null);
        setError(j?.error?.message || j?.message || "Could not read this Excel file.");
        return;
      }
      setResult(await res.json());
    } catch {
      setError("Upload failed. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <VendorIntakeShell token={token}>
      <div className="space-y-1">
        <Link
          href={`/intake/${encodeURIComponent(token)}/employees`}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to staff list
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight font-display text-foreground">Upload Excel</h1>
        <p className="text-sm text-muted-foreground">
          Upload an <strong>.xls</strong> or <strong>.xlsx</strong> file. Both the client&rsquo;s sheet and the downloaded template work.
        </p>
      </div>

      <form
        onSubmit={upload}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`space-y-4 rounded-xl border-2 border-dashed bg-card p-8 shadow-xs transition-all duration-200 ${
          dragging
            ? "scale-[1.01] border-emerald-500 bg-emerald-500/5"
            : "border-emerald-500/35 hover:border-emerald-500/60"
        }`}
      >
        <div className="flex flex-col items-center gap-3 text-center">
          <span
            className={`flex size-14 items-center justify-center rounded-2xl transition-transform duration-200 ${
              dragging
                ? "scale-110 bg-emerald-500 text-white"
                : "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400"
            }`}
          >
            {dragging ? (
              <UploadCloud className="size-7" aria-hidden="true" />
            ) : (
              <FileSpreadsheet className="size-7" aria-hidden="true" />
            )}
          </span>
          <label htmlFor="excel-file" className="cursor-pointer text-sm font-semibold text-foreground underline-offset-4 hover:underline">
            {dragging ? "Drop Excel file here" : "Drag & drop or choose Excel file (.xls / .xlsx)"}
          </label>
          <input
            id="excel-file"
            type="file"
            accept=".xls,.xlsx,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="text-sm"
          />
          {file && (
            <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-900 dark:text-emerald-200">
              <FileSpreadsheet className="size-3.5" aria-hidden="true" />
              <span className="max-w-[240px] truncate">{file.name}</span>
              <span className="tabular-nums opacity-75">({Math.max(1, Math.round(file.size / 1024))} KB)</span>
              <button
                type="button"
                onClick={() => setFile(null)}
                aria-label="Remove selected file"
                className="rounded p-0.5 hover:bg-emerald-500/20 cursor-pointer"
              >
                <X className="size-3.5" />
              </button>
            </div>
          )}
        </div>
        <div className="flex justify-center">
          <Button type="submit" className="h-10 rounded-lg bg-emerald-600 font-semibold text-white hover:bg-emerald-700" disabled={!file || busy}>
            {busy ? "Uploading…" : "Upload Excel"}
          </Button>
        </div>
      </form>

      {error && (
        <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {result && (
        <section className="space-y-4 rounded-xl border border-border/70 bg-card p-5 shadow-xs">
          {(result.notes ?? []).length > 0 && (
            <div role="status" className="rounded-lg border border-sky-500/30 bg-sky-500/10 p-3 text-xs text-sky-900 dark:text-sky-200">
              {(result.notes ?? []).join(" ")}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-3">
              <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300">Added</p>
              <p className="mt-1 text-2xl font-bold font-display tabular-nums text-emerald-700 dark:text-emerald-200">{result.created}</p>
            </div>
            <div className="rounded-lg border border-sky-500/25 bg-sky-500/10 p-3">
              <p className="text-xs font-medium text-sky-800 dark:text-sky-300">Updated</p>
              <p className="mt-1 text-2xl font-bold font-display tabular-nums text-sky-700 dark:text-sky-200">{result.updated ?? 0}</p>
            </div>
            <div className="rounded-lg border border-border/70 bg-muted/30 p-3">
              <p className="text-xs font-medium text-muted-foreground">Skipped</p>
              <p className="mt-1 text-2xl font-bold font-display tabular-nums text-foreground">{result.skipped}</p>
            </div>
            <div className={`rounded-lg border p-3 ${result.failed > 0 ? "border-rose-500/25 bg-rose-500/10" : "border-border/70 bg-muted/30"}`}>
              <p className={`text-xs font-medium ${result.failed > 0 ? "text-rose-800 dark:text-rose-300" : "text-muted-foreground"}`}>Failed</p>
              <p className={`mt-1 text-2xl font-bold font-display tabular-nums ${result.failed > 0 ? "text-rose-700 dark:text-rose-200" : "text-foreground"}`}>{result.failed}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter upload results">
            {(
              [
                ["ALL", `All (${result.results.length})`],
                ["CREATED", `Added (${result.created})`],
                ["SKIPPED", `Skipped (${result.skipped})`],
                ["FAILED", `Failed (${result.failed})`],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setResultFilter(k)}
                className={`h-8 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer ${
                  resultFilter === k
                    ? "border-secondary bg-secondary text-white dark:border-primary dark:bg-primary dark:text-secondary"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="overflow-x-auto rounded-xl border border-border/70">
            <table className="w-full text-start text-sm">
              <thead className="border-b border-border/60 bg-muted/30 text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-start font-semibold">Row</th>
                  <th className="px-4 py-3 text-start font-semibold">Status</th>
                  <th className="px-4 py-3 text-start font-semibold">Details</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((r) => (
                  <tr key={r.rowNumber} className="border-t border-border">
                    <td className="p-3">Row {r.rowNumber}</td>
                    <td className="p-3">
                      <Badge tone={r.status === "CREATED" ? "success" : r.status === "UPDATED" ? "info" : r.status === "SKIPPED" ? "neutral" : "danger"}>
                        {r.status === "CREATED" ? "Added" : r.status === "UPDATED" ? "Updated" : r.status === "SKIPPED" ? "Skipped" : "Not added"}
                      </Badge>
                    </td>
                    <td className="p-3 text-muted-foreground">{r.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button asChild className="min-h-11 text-secondary">
            <Link href={`/intake/${encodeURIComponent(token)}/employees`}>Finish details</Link>
          </Button>
        </section>
      )}
    </VendorIntakeShell>
  );
}
