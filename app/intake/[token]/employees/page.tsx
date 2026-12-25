"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileArchive,
  FileSpreadsheet,
  Plus,
  RotateCcw,
  Search,
  Send,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { VendorIntakeShell } from "@/components/intake/VendorIntakeShell";
import { IntakeStatusBadge } from "@/components/intake/IntakeStatusBadge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { displayOrNotGiven, formatPassportMask, getLocationTypeLabel } from "@/lib/intake/labels";

function ReadinessRing({ percent, size = 76, stroke = 7 }: { percent: number; size?: number; stroke?: number }) {
  const clamped = Math.min(100, Math.max(0, Math.round(percent)));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const strokeClass =
    clamped >= 100
      ? "text-emerald-500"
      : clamped >= 50
        ? "text-sky-500"
        : "text-amber-500";

  return (
    <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg className="-rotate-90" width={size} height={size} aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-muted"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={`${strokeClass} transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none`}
        />
      </svg>
      <span className="absolute text-sm font-bold font-display tabular-nums text-foreground">
        {clamped}%
      </span>
    </div>
  );
}

interface VendorSubmission {
  submission_id: string;
  full_name: string | null;
  passportMasked?: string | null;
  vendor_staff_no?: string | null;
  location_type?: string | null;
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
  const [search, setSearch] = useState("");
  const [filterKey, setFilterKey] = useState<"ALL" | "READY" | "MISSING" | "SENT_BACK" | "SUBMITTED">("ALL");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<VendorSubmission | null>(null);
  const [deleting, setDeleting] = useState(false);

  const deleteDraft = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/intake/vendor/submissions/${encodeURIComponent(deleteTarget.submission_id)}`,
        { method: "DELETE" },
      );
      if (!res.ok) {
        const j = await res.json().catch(() => null);
        toast.error(j?.error?.message || j?.message || "Could not delete this draft.");
        return;
      }
      setSelectedIds((prev) => prev.filter((x) => x !== deleteTarget.submission_id));
      toast.success(`Deleted draft "${deleteTarget.full_name || "Draft employee"}".`);
      setDeleteTarget(null);
      await load();
    } catch {
      toast.error("Could not delete this draft. Try again.");
    } finally {
      setDeleting(false);
    }
  };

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

  const allItems = useMemo(() => data?.items ?? [], [data]);
  const readyIdsAll = useMemo(
    () => allItems.filter((i) => i.isReady).map((i) => i.submission_id),
    [allItems],
  );
  const targetSubmitIds = selectedIds.length > 0 ? selectedIds : readyIdsAll;

  const submitReady = async () => {
    if (targetSubmitIds.length === 0) return;
    setBusy(true);
    try {
      const res = await fetch("/api/intake/vendor/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: targetSubmitIds }),
      });
      if (!res.ok) {
        toast.error("Could not submit selected entries.");
        return;
      }
      const j = await res.json();
      const count = (j?.submitted ?? []).length;
      setSelectedIds([]);
      setSubmittedMsg(
        `Submitted ${count} ${count === 1 ? "entry" : "entries"}. DIEZ will review them. You'll see any questions here.`,
      );
      toast.success(`Submitted ${count} ${count === 1 ? "entry" : "entries"}.`);
      await load();
    } catch {
      toast.error("Could not submit selected entries.");
    } finally {
      setBusy(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allItems.filter((item) => {
      if (filterKey === "READY" && !item.isReady) return false;
      if (filterKey === "MISSING" && (item.status !== "DRAFT" || item.isReady)) return false;
      if (filterKey === "SENT_BACK" && item.status !== "SENT_BACK") return false;
      if (filterKey === "SUBMITTED" && !["SUBMITTED", "IN_REVIEW", "APPROVED", "IMPORTED", "LINKED"].includes(item.status)) {
        return false;
      }
      if (!q) return true;
      return (
        (item.full_name || "").toLowerCase().includes(q) ||
        (item.vendor_staff_no || "").toLowerCase().includes(q)
      );
    });
  }, [allItems, filterKey, search]);

  const counts = data?.counts ?? { total: 0, readyToSubmit: 0, missingSomething: 0, sentBack: 0, submitted: 0 };
  const overallPercent = useMemo(() => {
    if (allItems.length === 0) return 0;
    const sum = allItems.reduce((acc, i) => acc + Math.min(100, Math.max(0, i.detailsPercent ?? 0)), 0);
    return Math.round(sum / allItems.length);
  }, [allItems]);

  return (
    <VendorIntakeShell
      token={token}
      roundName={info.roundName}
      vendorName={info.vendorName}
      closesAt={info.closesAt}
    >
      {/* Dashboard Readiness Ring + KPI Strip */}
      <section className="grid gap-3.5 lg:grid-cols-[260px_1fr]" aria-label="Staff readiness overview">
        <div className="flex items-center gap-4 rounded-xl border border-border/70 bg-card p-4 shadow-xs">
          <ReadinessRing percent={loading ? 0 : overallPercent} />
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-medium text-muted-foreground">Overall completion</p>
            <p className="text-base font-semibold font-display text-foreground">
              {loading ? "Loading…" : counts.total === 0 ? "No staff yet" : `${counts.readyToSubmit + counts.submitted} of ${counts.total} ready`}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Average details filled
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          <button
            type="button"
            onClick={() => setFilterKey("ALL")}
            className={`min-w-0 rounded-xl border bg-card p-4 text-start shadow-xs transition-all hover:shadow-sm cursor-pointer ${
              filterKey === "ALL" ? "border-secondary/50 ring-1 ring-secondary/20" : "border-border/70"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground truncate">Total staff</span>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary/10 text-secondary dark:text-primary">
                <Users className="size-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold font-display tabular-nums text-foreground">
              {loading ? "—" : counts.total}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setFilterKey("READY")}
            className={`min-w-0 rounded-xl border bg-card p-4 text-start shadow-xs transition-all hover:shadow-sm cursor-pointer ${
              filterKey === "READY" ? "border-emerald-500/60 ring-1 ring-emerald-500/20" : "border-border/70"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground truncate">Ready</span>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="size-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold font-display tabular-nums text-emerald-700 dark:text-emerald-300">
              {loading ? "—" : counts.readyToSubmit}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setFilterKey("MISSING")}
            className={`min-w-0 rounded-xl border bg-card p-4 text-start shadow-xs transition-all hover:shadow-sm cursor-pointer ${
              filterKey === "MISSING" ? "border-amber-500/60 ring-1 ring-amber-500/20" : "border-border/70"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground truncate">Missing</span>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/12 text-amber-700 dark:text-amber-400">
                <AlertCircle className="size-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold font-display tabular-nums text-amber-700 dark:text-amber-300">
              {loading ? "—" : counts.missingSomething}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setFilterKey("SENT_BACK")}
            className={`min-w-0 rounded-xl border bg-card p-4 text-start shadow-xs transition-all hover:shadow-sm cursor-pointer ${
              filterKey === "SENT_BACK" ? "border-rose-500/60 ring-1 ring-rose-500/20" : "border-border/70"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground truncate">Sent back</span>
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${
                  counts.sentBack > 0
                    ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                <RotateCcw className="size-4" aria-hidden="true" />
              </span>
            </div>
            <p
              className={`mt-2 text-2xl font-bold font-display tabular-nums ${
                counts.sentBack > 0 ? "text-rose-700 dark:text-rose-300" : "text-foreground"
              }`}
            >
              {loading ? "—" : counts.sentBack}
            </p>
          </button>
        </div>
      </section>

      {/* Quick actions dashboard panel */}
      <section className="space-y-4 rounded-xl border border-border/70 bg-card p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold font-display text-foreground">Your staff list</h1>
            <p className="text-xs text-muted-foreground">
              Add employees individually, import a spreadsheet, or bulk upload a documents zip.
            </p>
          </div>
          <a
            href="/api/intake/vendor/template.xlsx"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-muted/30 px-3 text-xs font-medium text-secondary transition-colors hover:bg-muted dark:text-primary"
          >
            <Download className="size-3.5" aria-hidden="true" />
            Download Excel template
          </a>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Link
            href={`/intake/${encodeURIComponent(token)}/employees/new`}
            className="group flex items-center gap-3 rounded-xl border border-secondary/25 bg-secondary/5 p-3.5 transition-all hover:border-secondary/50 hover:bg-secondary/10"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-white">
              <Plus className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">Add one employee</p>
              <p className="text-xs text-muted-foreground truncate">Guided 8-step form</p>
            </div>
          </Link>

          <Link
            href={`/intake/${encodeURIComponent(token)}/employees/upload`}
            className="group flex items-center gap-3 rounded-xl border border-border/70 bg-card p-3.5 transition-all hover:border-emerald-500/40 hover:bg-emerald-500/5"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-emerald-400">
              <FileSpreadsheet className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">Upload Excel</p>
              <p className="text-xs text-muted-foreground truncate">Add many staff at once</p>
            </div>
          </Link>

          <Link
            href={`/intake/${encodeURIComponent(token)}/employees/documents`}
            className="group flex items-center gap-3 rounded-xl border border-border/70 bg-card p-3.5 transition-all hover:border-sky-500/40 hover:bg-sky-500/5"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-sky-500/12 text-sky-700 dark:text-sky-400">
              <FileArchive className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">Upload documents</p>
              <p className="text-xs text-muted-foreground truncate">Bulk .zip archive</p>
            </div>
          </Link>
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
          {/* Live Search & Filter Toolbar */}
          <div className="flex flex-col gap-2.5 rounded-xl border border-border/70 bg-card p-3 shadow-xs sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or passport…"
                aria-label="Search staff entries"
                className="h-9 rounded-lg ps-9 pe-8 text-sm"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute end-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["ALL", "All"],
                  ["READY", "Ready"],
                  ["MISSING", "Missing"],
                  ["SENT_BACK", "Sent back"],
                  ["SUBMITTED", "Submitted"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilterKey(key)}
                  className={`h-8 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer ${
                    filterKey === key
                      ? "border-secondary bg-secondary text-white dark:border-primary dark:bg-primary dark:text-secondary"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {label}
                </button>
              ))}
              {readyIdsAll.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setSelectedIds((prev) =>
                      prev.length === readyIdsAll.length ? [] : readyIdsAll,
                    )
                  }
                  className="ms-1 h-8 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300 cursor-pointer"
                >
                  {selectedIds.length === readyIdsAll.length ? "Clear selection" : "Select all ready"}
                </button>
              )}
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="rounded-xl border border-border/70 bg-card p-8 text-center text-sm text-muted-foreground">
              No employees match your current filter.
            </div>
          ) : (
            filteredItems.map((s) => {
              const name = s.full_name || "Draft employee";
              const initials =
                name
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((p) => p[0]?.toUpperCase() || "")
                  .join("") || "DE";
              const detailsPct = Math.min(100, Math.max(0, s.detailsPercent ?? 0));
              const docsUp = s.docsUploaded ?? 0;
              const docsReq = s.docsRequired ?? 7;
              const docsPct = docsReq > 0 ? Math.min(100, Math.round((docsUp / docsReq) * 100)) : 0;
              const isSelected = selectedIds.includes(s.submission_id);
              const avatarTone =
                s.status === "SENT_BACK"
                  ? "bg-rose-500/12 text-rose-700 dark:text-rose-300"
                  : s.isReady || s.status === "APPROVED" || s.status === "IMPORTED"
                    ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                    : "bg-secondary/10 text-secondary dark:text-primary";

              return (
                <article
                  key={s.submission_id}
                  className={`flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-xs transition-all duration-200 hover:shadow-sm sm:flex-row sm:items-center sm:justify-between ${
                    isSelected
                      ? "border-emerald-500/60 bg-emerald-500/[0.03]"
                      : "border-border/70 hover:border-secondary/35"
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    {s.isReady && (
                      <div className="pt-2.5">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleSelect(s.submission_id)}
                          aria-label={`Select ${name} for submission`}
                        />
                      </div>
                    )}
                    <span
                      className={`flex size-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${avatarTone}`}
                      aria-hidden="true"
                    >
                      {initials}
                    </span>
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/intake/${encodeURIComponent(token)}/employees/${encodeURIComponent(s.submission_id)}`}
                          className="font-semibold text-foreground underline-offset-4 hover:text-secondary hover:underline dark:hover:text-primary"
                        >
                          <bdi>{name}</bdi>
                        </Link>
                        <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                          <bdi>{s.passportMasked ? formatPassportMask(s.passportMasked) : displayOrNotGiven(null)}</bdi>
                        </span>
                        {s.location_type && (
                          <span className="rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-foreground">
                            {getLocationTypeLabel(s.location_type).vendorLabel}
                          </span>
                        )}
                        <IntakeStatusBadge kind="entry" code={s.status} audience="vendor" isReady={s.isReady} />
                      </div>

                      {/* Dual animated progress meters */}
                      <div className="grid max-w-md grid-cols-2 gap-3 text-[11px]">
                        <div className="space-y-1">
                          <div className="flex justify-between text-muted-foreground">
                            <span>Details</span>
                            <span className="font-semibold tabular-nums text-foreground">{detailsPct}%</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-sky-500 transition-[width] duration-500 ease-out motion-reduce:transition-none"
                              style={{ width: `${detailsPct}%` }}
                            />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-muted-foreground">
                            <span>Documents</span>
                            <span className="font-semibold tabular-nums text-foreground">
                              {docsUp}/{docsReq}
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className={`h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none ${
                                docsPct >= 100 ? "bg-emerald-500" : "bg-secondary dark:bg-primary"
                              }`}
                              style={{ width: `${docsPct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {s.status === "SENT_BACK" && s.decision_note && (
                        <p className="rounded-lg border border-amber-200/80 bg-amber-50/70 px-3 py-1.5 text-xs font-medium text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-300">
                          Sent back: &ldquo;{s.decision_note}&rdquo;
                        </p>
                      )}
                      {s.status === "DRAFT" && !s.isReady && (s.missing ?? []).length > 0 && (
                        <p className="text-xs text-muted-foreground">
                          Missing: {(s.missing ?? []).slice(0, 3).join(", ")}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Button asChild variant="outline" className="h-9 rounded-lg font-medium">
                      <Link href={`/intake/${encodeURIComponent(token)}/employees/${encodeURIComponent(s.submission_id)}`}>
                        {s.status === "SENT_BACK" ? "Fix" : s.status === "DRAFT" && !s.isReady ? "Finish" : "Open"}
                      </Link>
                    </Button>
                    {s.status === "DRAFT" && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 rounded-lg text-muted-foreground hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                        aria-label={`Delete draft ${name}`}
                        onClick={() => setDeleteTarget(s)}
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </section>
      )}

      {readyIdsAll.length > 0 && (
        <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-card/95 p-4 shadow-md backdrop-blur-sm">
          <div className="text-sm">
            <p className="font-semibold text-emerald-800 dark:text-emerald-200">
              {selectedIds.length > 0
                ? `${selectedIds.length} selected ${selectedIds.length === 1 ? "entry" : "entries"} ready to submit`
                : `${readyIdsAll.length} ready ${readyIdsAll.length === 1 ? "entry" : "entries"} to send`}
            </p>
            <p className="text-xs text-muted-foreground">
              {selectedIds.length > 0 ? "Only checked entries will be sent." : "Submit all ready entries or check specific ones above."}
            </p>
          </div>
          <Button
            type="button"
            className="h-10 rounded-lg bg-emerald-600 font-semibold text-white hover:bg-emerald-700"
            disabled={busy}
            onClick={() => void submitReady()}
          >
            <Send className="size-4" aria-hidden="true" />
            Submit {targetSubmitIds.length} {targetSubmitIds.length === 1 ? "entry" : "entries"}
          </Button>
        </div>
      )}

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent className="rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete draft employee?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove{" "}
              <strong className="text-foreground">
                {deleteTarget?.full_name || "Draft employee"}
              </strong>{" "}
              and any uploaded files attached to it. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting} className="rounded-lg">Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={() => void deleteDraft()}
              className="rounded-lg bg-rose-600 text-white hover:bg-rose-700"
            >
              {deleting ? "Deleting…" : "Delete draft"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </VendorIntakeShell>
  );
}
