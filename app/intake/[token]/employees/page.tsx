"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  Download,
  FileArchive,
  FileSpreadsheet,
  Plus,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { VendorIntakeShell } from "@/components/intake/VendorIntakeShell";
import { IntakeStatusBadge } from "@/components/intake/IntakeStatusBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { displayOrNotGiven } from "@/lib/intake/labels";

interface VendorSubmission {
  submission_id: string;
  full_name: string | null;
  vendor_staff_no: string | null;
  status: string;
  decision_note?: string | null;
  detailsPercent?: number;
  docsPercent?: number;
  docsUploaded?: number;
  docsRequired?: number;
  missing?: string[];
  isReady?: boolean;
}

interface VendorHomeResponse {
  counts: {
    total: number;
    readyToSubmit: number;
    missingSomething: number;
    sentBack: number;
    submitted: number;
  };
  items: VendorSubmission[];
}

export default function VendorIntakeHomePage() {
  const { token } = useParams<{ token: string }>();
  const [info, setInfo] = useState<{ roundName?: string; vendorName?: string; closesAt?: string }>({});
  const [data, setData] = useState<VendorHomeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submittedMsg, setSubmittedMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [iRes, lRes] = await Promise.all([
        fetch(`/api/intake/link/${encodeURIComponent(token)}`),
        fetch("/api/intake/vendor/submissions"),
      ]);
      if (iRes.ok) setInfo(await iRes.json());
      if (lRes.status === 401) {
        setError("Your session expired. Sign in again using your link.");
        return;
      }
      if (!lRes.ok) {
        setError("Could not load your staff entries. Try again.");
        return;
      }
      setData(await lRes.json());
      setError("");
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const [iRes, lRes] = await Promise.all([
          fetch(`/api/intake/link/${encodeURIComponent(token)}`),
          fetch("/api/intake/vendor/submissions"),
        ]);
        if (iRes.ok && !cancelled) setInfo(await iRes.json());
        if (lRes.status === 401) {
          if (!cancelled) setError("Your session expired. Sign in again using your link.");
          return;
        }
        if (!lRes.ok) {
          if (!cancelled) setError("Could not load your staff entries. Try again.");
          return;
        }
        if (!cancelled) {
          setData(await lRes.json());
          setError("");
        }
      } catch {
        if (!cancelled) setError("Could not reach the server. Try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const submitReady = async () => {
    const readyIds = (data?.items ?? []).filter((i) => i.isReady).map((i) => i.submission_id);
    if (readyIds.length === 0) return;
    setBusy(true);
    try {
      const res = await fetch("/api/intake/vendor/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: readyIds }),
      });
      if (!res.ok) {
        toast.error("Could not submit ready entries.");
        return;
      }
      const j = await res.json();
      const count = (j?.submitted ?? []).length;
      setSubmittedMsg(
        `Submitted ${count} ${count === 1 ? "entry" : "entries"}. DIEZ will review them. You'll see any questions here.`,
      );
      toast.success(`Submitted ${count} ${count === 1 ? "entry" : "entries"}.`);
      await load();
    } catch {
      toast.error("Could not submit ready entries.");
    } finally {
      setBusy(false);
    }
  };

  const counts = data?.counts ?? { total: 0, readyToSubmit: 0, missingSomething: 0, sentBack: 0, submitted: 0 };

  return (
    <VendorIntakeShell
      token={token}
      roundName={info.roundName}
      vendorName={info.vendorName}
      closesAt={info.closesAt}
    >
      {/* Counts line */}
      <section className="space-y-4 rounded-xl border border-border bg-card p-5">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-foreground">Your staff list</h1>
          <p className="text-sm text-muted-foreground">
            Your staff: <strong className="text-foreground">{counts.total}</strong>
            {" · "}
            <span className="text-emerald-700 dark:text-emerald-300">{counts.readyToSubmit} ready to submit</span>
            {" · "}
            <span className="text-amber-800 dark:text-amber-300">{counts.missingSomething} missing something</span>
            {counts.sentBack > 0 && (
              <>
                {" · "}
                <span className="font-medium text-amber-800 dark:text-amber-300">{counts.sentBack} sent back by DIEZ</span>
              </>
            )}
          </p>
        </div>

        {/* Three big touch-friendly actions */}
        <div className="grid gap-3 sm:grid-cols-3">
          <Button asChild className="min-h-12 text-secondary">
            <Link href={`/intake/${encodeURIComponent(token)}/employees/new`}>
              <Plus className="size-4" aria-hidden="true" />
              Add one employee
            </Link>
          </Button>
          <Button asChild variant="outline" className="min-h-12">
            <Link href={`/intake/${encodeURIComponent(token)}/employees/upload`}>
              <FileSpreadsheet className="size-4" aria-hidden="true" />
              Upload Excel
            </Link>
          </Button>
          <Button asChild variant="outline" className="min-h-12">
            <Link href={`/intake/${encodeURIComponent(token)}/employees/documents`}>
              <FileArchive className="size-4" aria-hidden="true" />
              Upload documents (zip)
            </Link>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <a
            href="/api/intake/vendor/template.xlsx"
            className="inline-flex items-center gap-1 font-medium text-secondary underline-offset-4 hover:underline dark:text-primary"
          >
            <Download className="size-3.5" aria-hidden="true" />
            Download Excel template
          </a>
        </div>
      </section>

      {submittedMsg && (
        <div role="status" className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-900 dark:text-emerald-200">
          <CheckCircle2 className="size-5 shrink-0" />
          <span>{submittedMsg}</span>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full rounded-lg" />
          <Skeleton className="h-20 w-full rounded-lg" />
        </div>
      ) : (data?.items ?? []).length === 0 ? (
        <section className="rounded-xl border border-border bg-muted/20 p-8 text-center">
          <p className="font-medium text-foreground">No employees added yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Add one employee manually, or upload an Excel file to add many at once.
          </p>
        </section>
      ) : (
        <section className="space-y-3" aria-label="Employee entries">
          {(data?.items ?? []).map((s) => (
            <article
              key={s.submission_id}
              className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/intake/${encodeURIComponent(token)}/employees/${encodeURIComponent(s.submission_id)}`}
                    className="font-semibold text-foreground underline-offset-4 hover:underline"
                  >
                    <bdi>{s.full_name || "Draft employee"}</bdi>
                  </Link>
                  <span className="text-xs text-muted-foreground">
                    · <bdi>{displayOrNotGiven(s.vendor_staff_no)}</bdi>
                  </span>
                  <IntakeStatusBadge kind="entry" code={s.status} audience="vendor" isReady={s.isReady} />
                </div>
                <p className="text-xs text-muted-foreground">
                  Details {s.detailsPercent ?? 0}% · Documents {s.docsUploaded ?? 0}/{s.docsRequired ?? 7}
                </p>
                {s.status === "SENT_BACK" && s.decision_note && (
                  <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
                    Sent back: &ldquo;{s.decision_note}&rdquo;
                  </p>
                )}
                {s.status === "DRAFT" && !s.isReady && (s.missing ?? []).length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    Missing: {(s.missing ?? []).slice(0, 3).join(", ")}
                  </p>
                )}
              </div>
              <Button asChild variant="outline" className="min-h-10 shrink-0">
                <Link href={`/intake/${encodeURIComponent(token)}/employees/${encodeURIComponent(s.submission_id)}`}>
                  {s.status === "SENT_BACK" ? "Fix" : s.status === "DRAFT" && !s.isReady ? "Finish" : "Open"}
                </Link>
              </Button>
            </article>
          ))}
        </section>
      )}

      {counts.readyToSubmit > 0 && (
        <div className="flex justify-end">
          <Button type="button" className="min-h-12 text-secondary" disabled={busy} onClick={() => void submitReady()}>
            <Send className="size-4" aria-hidden="true" />
            Submit {counts.readyToSubmit} ready {counts.readyToSubmit === 1 ? "entry" : "entries"}
          </Button>
        </div>
      )}
    </VendorIntakeShell>
  );
}
