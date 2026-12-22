"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, FileSpreadsheet } from "lucide-react";
import { VendorIntakeShell } from "@/components/intake/VendorIntakeShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface ExcelResult {
  totalRows: number;
  created: number;
  skipped: number;
  failed: number;
  results: Array<{ rowNumber: number; status: string; message: string }>;
}

export default function VendorExcelUploadPage() {
  const { token } = useParams<{ token: string }>();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ExcelResult | null>(null);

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
        <h1 className="text-xl font-semibold text-foreground">Upload Excel</h1>
        <p className="text-sm text-muted-foreground">
          Upload an <strong>.xls</strong> or <strong>.xlsx</strong> file. Both the client&rsquo;s sheet and the downloaded template work.
        </p>
      </div>

      <form onSubmit={upload} className="space-y-4 rounded-xl border border-dashed border-border bg-card p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <FileSpreadsheet className="size-10 text-secondary dark:text-primary" aria-hidden="true" />
          <label htmlFor="excel-file" className="cursor-pointer text-sm font-medium text-foreground underline-offset-4 hover:underline">
            Choose Excel file (.xls or .xlsx)
          </label>
          <input
            id="excel-file"
            type="file"
            accept=".xls,.xlsx,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="text-sm"
          />
        </div>
        <div className="flex justify-center">
          <Button type="submit" className="min-h-11 text-secondary" disabled={!file || busy}>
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
        <section className="space-y-4 rounded-xl border border-border bg-card p-5">
          <p className="text-sm font-medium text-foreground">
            {result.created} added, {result.skipped} skipped{result.failed > 0 ? `, ${result.failed} failed` : ""}
          </p>
          <div className="overflow-x-auto rounded-md border border-border">
            <table className="w-full text-start text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="p-3 text-start font-medium">Row</th>
                  <th className="p-3 text-start font-medium">Status</th>
                  <th className="p-3 text-start font-medium">Details</th>
                </tr>
              </thead>
              <tbody>
                {result.results.map((r) => (
                  <tr key={r.rowNumber} className="border-t border-border">
                    <td className="p-3">Row {r.rowNumber}</td>
                    <td className="p-3">
                      <Badge tone={r.status === "CREATED" ? "success" : r.status === "SKIPPED" ? "neutral" : "danger"}>
                        {r.status === "CREATED" ? "Added" : r.status === "SKIPPED" ? "Skipped" : "Not added"}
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
