"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams } from "next/navigation";
import { AlertTriangle, ArrowLeft, FileArchive } from "lucide-react";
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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ZipResult | null>(null);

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
        <h1 className="text-xl font-semibold text-foreground">Upload documents (zip)</h1>
        <p className="text-sm text-muted-foreground">
          Name each file <code className="rounded bg-muted px-1.5 py-0.5 text-xs">STAFFNO_TYPE.pdf</code> (or <code>.jpg</code> / <code>.png</code>), for example <strong>A1023_PASSPORT.pdf</strong>.
        </p>
        <p className="text-xs text-muted-foreground">
          Type codes: PASSPORT, EID, VISA, CONTRACT, EDU, MARRIAGE, POLICE, PIF, PHOTO.
        </p>
      </div>

      <form onSubmit={upload} className="space-y-4 rounded-xl border border-dashed border-border bg-card p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <FileArchive className="size-10 text-secondary dark:text-primary" aria-hidden="true" />
          <label htmlFor="zip-file" className="cursor-pointer text-sm font-medium text-foreground underline-offset-4 hover:underline">
            Choose zip file (.zip)
          </label>
          <input
            id="zip-file"
            type="file"
            accept=".zip,application/zip"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="text-sm"
          />
        </div>
        <div className="flex justify-center">
          <Button type="submit" className="min-h-11 text-secondary" disabled={!file || busy}>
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
        <section className="space-y-4 rounded-xl border border-border bg-card p-5">
          <p className="text-sm font-medium text-foreground">
            {result.storedCount} saved, {result.rejectedCount} not saved
          </p>

          {result.stored.length > 0 && (
            <ul className="space-y-2 text-sm">
              {result.stored.map((s, i) => (
                <li key={`${s.filename}-${i}`} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3">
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

          {result.rejected.length > 0 && (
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
