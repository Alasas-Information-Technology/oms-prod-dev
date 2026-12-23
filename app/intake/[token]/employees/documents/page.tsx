"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams } from "next/navigation";
import { AlertTriangle, ArrowLeft, FileArchive, UploadCloud, X } from "lucide-react";
import { VendorIntakeShell } from "@/components/intake/VendorIntakeShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface ZipResult {
  storedCount: number;
  rejectedCount: number;
  stored: Array<{ filename: string; submissionId: string; docTypeCode: string; warning?: string | null }>;
  rejected: Array<{ filename: string; reason: string }>;
  mismatches: Array<{ submissionId: string; warnings: Array<{ label: string; document: string }> }>;
}

export default function VendorZipUploadPage() {
  const { token } = useParams<{ token: string }>();
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [filterKey, setFilterKey] = useState<"ALL" | "SAVED" | "REJECTED">("ALL");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ZipResult | null>(null);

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
      const res = await fetch("/api/intake/vendor/documents-zip", { method: "POST", body: fd });
      if (!res.ok) {
        const j = await res.json().catch(() => null);
        setError(j?.error?.message || j?.message || "Could not process this zip file.");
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
        <h1 className="text-2xl font-semibold tracking-tight font-display text-foreground">Upload documents (zip)</h1>
        <p className="text-sm text-muted-foreground">
          Name each file <code className="rounded bg-muted px-1.5 py-0.5 text-xs">PASSPORTNO_TYPE.pdf</code> (or <code>.jpg</code> / <code>.png</code>), for example <strong>P1234567_PASSPORT.pdf</strong>.
        </p>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {["PASSPORT", "EID", "NID", "VISA", "CONTRACT", "EDU", "MARRIAGE", "POLICE", "PIF", "PHOTO"].map((code) => (
            <span key={code} className="rounded-md border border-border/70 bg-card px-2 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
              {code}
            </span>
          ))}
        </div>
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
            ? "scale-[1.01] border-sky-500 bg-sky-500/5"
            : "border-sky-500/35 hover:border-sky-500/60"
        }`}
      >
        <div className="flex flex-col items-center gap-3 text-center">
          <span
            className={`flex size-14 items-center justify-center rounded-2xl transition-transform duration-200 ${
              dragging
                ? "scale-110 bg-sky-500 text-white"
                : "bg-sky-500/12 text-sky-700 dark:text-sky-400"
            }`}
          >
            {dragging ? (
              <UploadCloud className="size-7" aria-hidden="true" />
            ) : (
              <FileArchive className="size-7" aria-hidden="true" />
            )}
          </span>
          <label htmlFor="zip-file" className="cursor-pointer text-sm font-semibold text-foreground underline-offset-4 hover:underline">
            {dragging ? "Drop zip file here" : "Drag & drop or choose zip file (.zip)"}
          </label>
          <input
            id="zip-file"
            type="file"
            accept=".zip,application/zip"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="text-sm"
          />
          {file && (
            <div className="inline-flex items-center gap-2 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-900 dark:text-sky-200">
              <FileArchive className="size-3.5" aria-hidden="true" />
              <span className="max-w-[240px] truncate">{file.name}</span>
              <span className="tabular-nums opacity-75">
                ({file.size >= 1024 * 1024 ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`})
              </span>
              <button
                type="button"
                onClick={() => setFile(null)}
                aria-label="Remove selected zip"
                className="rounded p-0.5 hover:bg-sky-500/20 cursor-pointer"
              >
                <X className="size-3.5" />
              </button>
            </div>
          )}
        </div>
        <div className="flex justify-center">
          <Button type="submit" className="h-10 rounded-lg bg-sky-600 font-semibold text-white hover:bg-sky-700" disabled={!file || busy}>
            {busy ? "Uploading…" : "Upload zip"}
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
          <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
            <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-3">
              <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300">Saved</p>
              <p className="mt-1 text-2xl font-bold font-display tabular-nums text-emerald-700 dark:text-emerald-200">{result.storedCount}</p>
            </div>
            <div className={`rounded-lg border p-3 ${result.rejectedCount > 0 ? "border-rose-500/25 bg-rose-500/10" : "border-border/70 bg-muted/30"}`}>
              <p className={`text-xs font-medium ${result.rejectedCount > 0 ? "text-rose-800 dark:text-rose-300" : "text-muted-foreground"}`}>Not saved</p>
              <p className={`mt-1 text-2xl font-bold font-display tabular-nums ${result.rejectedCount > 0 ? "text-rose-700 dark:text-rose-200" : "text-foreground"}`}>{result.rejectedCount}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter zip results">
            {(
              [
                ["ALL", `All (${result.storedCount + result.rejectedCount})`],
                ["SAVED", `Saved (${result.storedCount})`],
                ["REJECTED", `Not saved (${result.rejectedCount})`],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilterKey(k)}
                className={`h-8 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer ${
                  filterKey === k
                    ? "border-secondary bg-secondary text-white dark:border-primary dark:bg-primary dark:text-secondary"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filterKey !== "REJECTED" && result.stored.length > 0 && (
            <ul className="space-y-2 text-sm">
              {result.stored.map((s, i) => (
                <li key={`${s.filename}-${i}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 p-3">
                  <span>
                    <Badge tone="success" className="me-2">Saved</Badge>
                    <bdi>{s.filename}</bdi> ({s.docTypeCode.replace(/_/g, " ").toLowerCase()})
                  </span>
                  {s.warning && (
                    <span className="text-xs text-amber-800 dark:text-amber-300">{s.warning}</span>
                  )}
                </li>
              ))}
            </ul>
          )}

          {filterKey !== "SAVED" && result.rejected.length > 0 && (
            <ul className="space-y-2 text-sm">
              {result.rejected.map((r, i) => (
                <li key={`${r.filename}-${i}`} className="rounded-md border border-red-300 bg-red-50 p-3 text-red-950 dark:border-red-900 dark:bg-red-950/30 dark:text-red-100">
                  <Badge className="me-2 border-red-700 bg-red-700 text-white">Not saved</Badge>
                  <bdi className="font-medium">{r.filename}</bdi>: {r.reason}
                </li>
              ))}
            </ul>
          )}

          {result.mismatches.length > 0 && (
            <div className="space-y-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-900 dark:text-amber-200">
              <p className="inline-flex items-center gap-1.5 font-medium">
                <AlertTriangle className="size-4" />
                Check these differences
              </p>
              <ul className="list-inside list-disc text-xs">
                {result.mismatches.flatMap((m) =>
                  m.warnings.map((w, i) => (
                    <li key={`${m.submissionId}-${i}`}>
                      Different {w.label} on {w.document}
                    </li>
                  )),
                )}
              </ul>
            </div>
          )}
        </section>
      )}
    </VendorIntakeShell>
  );
}
