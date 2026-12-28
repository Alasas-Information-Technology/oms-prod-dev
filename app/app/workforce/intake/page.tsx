"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FolderOpen,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Upload,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api/axios";
import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";
import { IntakeStatusBadge } from "@/components/intake/IntakeStatusBadge";
import { IntakeReviewQueue } from "@/components/intake/IntakeReviewQueue";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatIntakeDateDubai,
  formatRelativeDaysDubai,
  INTAKE_TERMS,
} from "@/lib/intake/labels";

interface StatusCounts {
  draft: number;
  submitted: number;
  inReview: number;
  approved: number;
  sentBack: number;
  rejected: number;
  imported: number;
  linked: number;
  toReview: number;
  total: number;
}

interface IntakeRound {
  roundId: string;
  name: string;
  status: string;
  closesAt: string;
  vendorCount: number;
  vendorsOpened?: number;
  submissionCount: number;
  statusCounts?: StatusCounts;
}

interface ImportBatch {
  batchId: string;
  mode: string;
  rowsSelected: number;
  rowsCreated: number;
  rowsLinked: number;
  rowsFailed: number;
  startedAt: string;
}

interface QueueCounts {
  needsReview: number;
  all: number;
}

const ROUND_FILTERS = [
  { key: "ALL", label: "All" },
  { key: "DRAFT", label: "Draft" },
  { key: "OPEN", label: "Open" },
  { key: "CLOSED", label: "Closed" },
] as const;

function RoundProgressBar({ counts }: { counts: StatusCounts }) {
  const total = counts.total;
  const imported = counts.imported + counts.linked;
  if (total === 0) {
    return (
      <div className="space-y-1.5">
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true" />
        <p className="text-xs text-muted-foreground">No entries yet</p>
      </div>
    );
  }
  const seg = (n: number) => `${Math.max(0, (n / total) * 100)}%`;
  const parts = [
    imported > 0 ? `${imported} imported` : null,
    counts.approved > 0 ? `${counts.approved} approved` : null,
    counts.toReview > 0 ? `${counts.toReview} to review` : null,
    counts.sentBack > 0 ? `${counts.sentBack} sent back` : null,
    counts.draft > 0 ? `${counts.draft} drafts` : null,
  ].filter(Boolean);

  return (
    <div className="space-y-1.5">
      <div
        className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted"
        role="img"
        aria-label={`Entries progress: ${parts.join(", ")}`}
      >
        {imported > 0 && <div className="bg-success" style={{ width: seg(imported) }} />}
        {counts.approved > 0 && <div className="bg-success/65" style={{ width: seg(counts.approved) }} />}
        {counts.toReview > 0 && <div className="bg-info" style={{ width: seg(counts.toReview) }} />}
        {counts.sentBack > 0 && <div className="bg-warning" style={{ width: seg(counts.sentBack) }} />}
        {counts.draft > 0 && <div className="bg-muted-foreground/45" style={{ width: seg(counts.draft) }} />}
      </div>
      <p className="text-xs text-muted-foreground">
        <span className="font-medium text-foreground">Entries {total}</span>
        {parts.length > 0 ? ` · ${parts.join(" · ")}` : ""}
      </p>
    </div>
  );
}

const INTAKE_BREADCRUMBS = [
  { label: "Workforce", href: "/app/employees" },
  { label: "Employee data collection", isCurrent: true },
];

export default function EmployeeIntakePage() {
  const router = useRouter();
  const params = useSearchParams();
  const tab = params.get("tab") || "rounds";

  const [rounds, setRounds] = useState<IntakeRound[]>([]);
  const [imports, setImports] = useState<ImportBatch[]>([]);
  const [importEnabled, setImportEnabled] = useState(false);
  const [showChecks, setShowChecks] = useState(false);
  const [queueCounts, setQueueCounts] = useState<QueueCounts>({ needsReview: 0, all: 0 });
  const [roundFilter, setRoundFilter] = useState<string>("ALL");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadCounts = useCallback(async () => {
    try {
      const res = await api.get<QueueCounts>("/intake/submissions/counts");
      setQueueCounts({
        needsReview: res.data?.needsReview ?? 0,
        all: res.data?.all ?? 0,
      });
    } catch {
      // non-blocking badge count
    }
  }, []);

  const handleQueueCountsChange = useCallback(
    (next?: { needsReview: number; all: number }) => {
      if (next) setQueueCounts(next);
      else void loadCounts();
    },
    [loadCounts],
  );

  const load = useCallback(async (activeTab: string) => {
    setLoading(true);
    setError("");
    try {
      if (activeTab === "imports") {
        const res = await api.get<{ importEnabled?: boolean; items: ImportBatch[] }>("/intake/imports");
        setImports(res.data?.items ?? []);
        setImportEnabled(Boolean(res.data?.importEnabled));
      } else if (activeTab !== "review") {
        const res = await api.get<{ importEnabled?: boolean; items: IntakeRound[] }>("/intake/rounds");
        setRounds(res.data?.items ?? []);
        setImportEnabled(Boolean(res.data?.importEnabled));
      }
      void loadCounts();
    } catch {
      setError("Could not load employee data collection. Check your permissions or try again.");
    } finally {
      setLoading(false);
    }
  }, [loadCounts]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        if (tab === "imports") {
          const res = await api.get<{ importEnabled?: boolean; items: ImportBatch[] }>("/intake/imports");
          if (!cancelled) {
            setImports(res.data?.items ?? []);
            setImportEnabled(Boolean(res.data?.importEnabled));
          }
        } else if (tab !== "review") {
          const res = await api.get<{ importEnabled?: boolean; items: IntakeRound[] }>("/intake/rounds");
          if (!cancelled) {
            setRounds(res.data?.items ?? []);
            setImportEnabled(Boolean(res.data?.importEnabled));
          }
        }
        if (!cancelled) {
          setError("");
          if (tab !== "review") void loadCounts();
        }
      } catch {
        if (!cancelled) {
          setError("Could not load employee data collection. Check your permissions or try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [tab, loadCounts]);

  const setTab = (next: string) => router.replace(`/app/workforce/intake?tab=${next}`);

  const tabKeys = ["rounds", "review", "imports"] as const;
  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = tabKeys.indexOf((tabKeys.includes(tab as (typeof tabKeys)[number]) ? tab : "rounds") as (typeof tabKeys)[number]);
    const isRtl = typeof document !== "undefined" && document.documentElement.dir === "rtl";
    let nextIdx = -1;
    if (e.key === "ArrowRight") nextIdx = (idx + (isRtl ? -1 : 1) + tabKeys.length) % tabKeys.length;
    else if (e.key === "ArrowLeft") nextIdx = (idx + (isRtl ? 1 : -1) + tabKeys.length) % tabKeys.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = tabKeys.length - 1;
    if (nextIdx >= 0) {
      e.preventDefault();
      const nextKey = tabKeys[nextIdx];
      setTab(nextKey);
      document.getElementById(`intake-tab-${nextKey}`)?.focus();
    }
  };

  const visibleRounds = useMemo(() => {
    if (roundFilter === "ALL") return rounds;
    return rounds.filter((r) => String(r.status).toUpperCase() === roundFilter);
  }, [rounds, roundFilter]);

  const filterCounts = useMemo(() => {
    return {
      ALL: rounds.length,
      DRAFT: rounds.filter((r) => r.status === "DRAFT").length,
      OPEN: rounds.filter((r) => r.status === "OPEN").length,
      CLOSED: rounds.filter((r) => r.status === "CLOSED").length,
    } as Record<string, number>;
  }, [rounds]);

  const closeRound = async (round: IntakeRound) => {
    setBusyId(round.roundId);
    try {
      await api.post(`/intake/rounds/${encodeURIComponent(round.roundId)}/close`);
      toast.success(`Closed "${round.name}".`);
      await load("rounds");
    } catch {
      toast.error("Could not close this batch.");
    } finally {
      setBusyId(null);
    }
  };

  const deleteRound = async (round: IntakeRound) => {
    setBusyId(round.roundId);
    try {
      const res = await api.delete<{ deleted?: boolean; closed?: boolean; message?: string }>(
        `/intake/rounds/${encodeURIComponent(round.roundId)}`,
      );
      toast.success(res.data?.message || `Removed "${round.name}".`);
      setConfirmDeleteId(null);
      await load("rounds");
    } catch {
      toast.error(`Only ${INTAKE_TERMS.batches} with no entries can be deleted.`);
    } finally {
      setBusyId(null);
    }
  };

  const dashboardStats = useMemo(() => {
    const openRounds = rounds.filter((r) => String(r.status).toUpperCase() === "OPEN").length;
    const totalEntries = rounds.reduce(
      (sum, r) => sum + (r.statusCounts?.total ?? r.submissionCount ?? 0),
      0,
    );
    const totalImported = rounds.reduce(
      (sum, r) => sum + (r.statusCounts?.imported ?? 0) + (r.statusCounts?.linked ?? 0),
      0,
    );
    const totalApproved = rounds.reduce(
      (sum, r) => sum + (r.statusCounts?.approved ?? 0),
      0,
    );
    const totalVendors = rounds.reduce((sum, r) => sum + (r.vendorCount ?? 0), 0);
    return { openRounds, totalEntries, totalImported, totalApproved, totalVendors };
  }, [rounds]);

  return (
    <main className="w-full space-y-6 p-4 sm:p-6 lg:px-8">
      <PageBarBreadcrumbs crumbs={INTAKE_BREADCRUMBS} />
      <div className="space-y-2">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight font-display text-foreground">
              Employee data collection
            </h1>
            <p className="text-sm text-muted-foreground">
              Collect outsourced staff from vendors, review documents, and prepare employee records.
            </p>
          </div>
          <Button asChild className="h-10 shrink-0 rounded-lg font-medium">
            <Link href="/app/workforce/intake/rounds/new">
              <Plus className="size-4" aria-hidden="true" />
              New batch
            </Link>
          </Button>
        </div>
      </div>

      {/* Dashboard KPI strip */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => {
            setTab("rounds");
            setRoundFilter("OPEN");
          }}
          className="group min-w-0 rounded-xl border border-border/70 bg-card p-4 text-start shadow-xs transition-all hover:border-success/40 hover:shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground truncate">Open batches</span>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-success/10 text-success">
              <FolderOpen className="size-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-display tabular-nums text-foreground">
              {loading && rounds.length === 0 ? "—" : dashboardStats.openRounds}
            </span>
            <span className="text-xs text-muted-foreground truncate">
              of {rounds.length} total
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setTab("review")}
          className="group min-w-0 rounded-xl border border-border/70 bg-card p-4 text-start shadow-xs transition-all hover:border-info/40 hover:shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground truncate">Needs review</span>
            <span
              className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${queueCounts.needsReview > 0
                ? "bg-warning/15 text-warning"
                : "bg-info/10 text-info"
                }`}
            >
              <ClipboardCheck className="size-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-display tabular-nums text-foreground">
              {queueCounts.needsReview}
            </span>
            <span className="text-xs text-muted-foreground truncate">
              {queueCounts.all} in queue
            </span>
          </div>
        </button>

        <div className="min-w-0 rounded-xl border border-border/70 bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground truncate">Total entries</span>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary/10 text-secondary dark:text-primary">
              <Users className="size-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-display tabular-nums text-foreground">
              {loading && rounds.length === 0 ? "—" : dashboardStats.totalEntries}
            </span>
            <span className="text-xs text-muted-foreground truncate">
              {dashboardStats.totalVendors} vendors
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setTab("imports")}
          className="group min-w-0 rounded-xl border border-border/70 bg-card p-4 text-start shadow-xs transition-all hover:border-success/40 hover:shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground truncate">Imported staff</span>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-success/10 text-success">
              <CheckCircle2 className="size-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-display tabular-nums text-foreground">
              {loading && rounds.length === 0 ? "—" : dashboardStats.totalImported}
            </span>
            <span className="text-xs text-muted-foreground truncate">
              {dashboardStats.totalApproved} approved
            </span>
          </div>
        </button>
      </div>

      {/* Segmented Dashboard Tab Bar */}
      <div
        role="tablist"
        aria-label="Employee data collection sections"
        onKeyDown={handleTabKeyDown}
        className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-border/70 bg-muted/40 p-1"
      >
        <button
          id="intake-tab-rounds"
          role="tab"
          type="button"
          aria-selected={tab === "rounds"}
          aria-controls="intake-panel-rounds"
          tabIndex={tab === "rounds" ? 0 : -1}
          onClick={() => setTab("rounds")}
          className={`inline-flex h-9 items-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${tab === "rounds"
            ? "bg-card text-foreground shadow-xs border border-border/60"
            : "text-muted-foreground hover:text-foreground border border-transparent"
            }`}
        >
          <FolderOpen className="size-4" aria-hidden="true" />
          Batches
        </button>
        <button
          id="intake-tab-review"
          role="tab"
          type="button"
          aria-selected={tab === "review"}
          aria-controls="intake-panel-review"
          tabIndex={tab === "review" ? 0 : -1}
          onClick={() => setTab("review")}
          className={`inline-flex h-9 items-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${tab === "review"
            ? "bg-card text-foreground shadow-xs border border-border/60"
            : "text-muted-foreground hover:text-foreground border border-transparent"
            }`}
        >
          <ClipboardCheck className="size-4" aria-hidden="true" />
          Review queue
          {queueCounts.needsReview > 0 && (
            <span className="rounded-full bg-warning/15 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-warning">
              {queueCounts.needsReview}
            </span>
          )}
        </button>
        <button
          id="intake-tab-imports"
          role="tab"
          type="button"
          aria-selected={tab === "imports"}
          aria-controls="intake-panel-imports"
          tabIndex={tab === "imports" ? 0 : -1}
          onClick={() => setTab("imports")}
          className={`inline-flex h-9 items-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${tab === "imports"
            ? "bg-card text-foreground shadow-xs border border-border/60"
            : "text-muted-foreground hover:text-foreground border border-transparent"
            }`}
        >
          <Upload className="size-4" aria-hidden="true" />
          Imports
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <span>{error}</span>
          <Button type="button" variant="outline" size="sm" onClick={() => void load(tab)}>
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Retry
          </Button>
        </div>
      )}

      {tab === "rounds" && (
        <section id="intake-panel-rounds" role="tabpanel" aria-labelledby="intake-tab-rounds" className="space-y-4">
          {!loading && rounds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2" role="group" aria-label={`Filter ${INTAKE_TERMS.batches} by status`}>
                {ROUND_FILTERS.map((f) => {
                  const active = roundFilter === f.key;
                  return (
                    <button
                      key={f.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setRoundFilter(f.key)}
                      className={`h-8.5 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer ${active
                        ? "border-secondary bg-secondary text-white dark:border-primary dark:bg-primary dark:text-secondary"
                        : "border-border bg-card text-foreground hover:bg-muted/60"
                        }`}
                    >
                      {f.label}{" "}
                      <span className="tabular-nums opacity-75">{filterCounts[f.key] ?? 0}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-success" />
                  Imported
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-success/65" />
                  Approved
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-info" />
                  To review
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-warning" />
                  Sent back
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-muted-foreground/45" />
                  Drafts
                </span>
              </div>
            </div>
          )}

          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-32 w-full rounded-lg" />
              <Skeleton className="h-32 w-full rounded-lg" />
            </div>
          ) : rounds.length === 0 ? (
            <div className="space-y-5 rounded-lg border border-border bg-card p-6">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-foreground">How intake works</h2>
                <p className="text-sm text-muted-foreground">
                  Start your first {INTAKE_TERMS.batch} to collect employee records and documents directly from your vendors.
                </p>
              </div>
              <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ["1", `Create a ${INTAKE_TERMS.batch}`, "Set a closing date, write instructions, and invite vendors."],
                  ["2", "Vendors send staff", "Each vendor signs in by email code and adds people and files."],
                  ["3", "Review and approve", "Check documents, fill DIEZ details, and approve ready entries."],
                  ["4", "Import as employees", "Create outsourced employee records with documents in one batch."],
                ].map(([num, title, desc]) => (
                  <li key={num} className="rounded-md border border-border bg-muted/20 p-4">
                    <span className="inline-flex size-6 items-center justify-center rounded-full bg-primary/20 text-xs font-bold text-secondary dark:text-primary">
                      {num}
                    </span>
                    <p className="mt-2 font-medium text-foreground">{title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{desc}</p>
                  </li>
                ))}
              </ol>
              <Button asChild className="min-h-11">
                <Link href="/app/workforce/intake/rounds/new">
                  <Plus className="size-4" aria-hidden="true" />
                  New batch
                </Link>
              </Button>
            </div>
          ) : visibleRounds.length === 0 ? (
            <div className="rounded-md border border-border p-6 text-sm text-muted-foreground">
              No batches match this filter.
            </div>
          ) : (
            <div className="space-y-3">
              {visibleRounds.map((r) => {
                const rel = formatRelativeDaysDubai(r.closesAt);
                const dateWord = formatIntakeDateDubai(r.closesAt);
                const counts: StatusCounts = r.statusCounts ?? {
                  draft: 0,
                  submitted: 0,
                  inReview: 0,
                  approved: 0,
                  sentBack: 0,
                  rejected: 0,
                  imported: 0,
                  linked: 0,
                  toReview: 0,
                  total: r.submissionCount || 0,
                };
                const canDelete = r.submissionCount === 0;
                const isConfirming = confirmDeleteId === r.roundId;

                const statusTone =
                  r.status === "OPEN"
                    ? "bg-success/10 text-success"
                    : r.status === "DRAFT"
                      ? "bg-muted text-muted-foreground"
                      : "bg-muted text-muted-foreground";

                return (
                  <article
                    key={r.roundId}
                    className="space-y-4 rounded-xl border border-border/70 bg-card p-5 shadow-xs transition-all hover:border-secondary/40 hover:shadow-sm"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex items-start gap-3 min-w-0">
                        <span className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${statusTone}`}>
                          <FolderOpen className="size-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/app/workforce/intake/rounds/${encodeURIComponent(r.roundId)}`}
                              className="text-base font-semibold font-display break-words text-foreground underline-offset-4 hover:text-secondary hover:underline dark:hover:text-primary"
                            >
                              <bdi>{r.name}</bdi>
                            </Link>
                            <IntakeStatusBadge kind="round" code={r.status} />
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1.5">
                              <Users className="size-3.5" aria-hidden="true" />
                              {r.vendorCount} {r.vendorCount === 1 ? "vendor" : "vendors"} invited
                              <span className="opacity-60">·</span>
                              <span className="font-medium text-foreground tabular-nums">
                                {r.vendorsOpened ?? 0} opened
                              </span>
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <Clock className="size-3.5" aria-hidden="true" />
                              {r.status === "CLOSED" ? "Closed" : "Closes"} {dateWord}
                              {rel ? ` · ${rel}` : ""}
                            </span>
                          </div>
                        </div>
                      </div>

                      {!isConfirming && (
                        <div className="flex shrink-0 items-center gap-2">
                          <Button asChild variant="outline" size="sm" className="h-9 rounded-lg font-medium">
                            <Link href={`/app/workforce/intake/rounds/${encodeURIComponent(r.roundId)}`}>
                              Open batch
                            </Link>
                          </Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-9 w-9 rounded-lg p-0"
                                aria-label={`More actions for ${r.name}`}
                              >
                                <MoreHorizontal className="size-4" aria-hidden="true" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem asChild>
                                <Link href={`/app/workforce/intake/rounds/${encodeURIComponent(r.roundId)}`}>
                                  Edit batch
                                </Link>
                              </DropdownMenuItem>
                              {r.status !== "CLOSED" && (
                                <DropdownMenuItem onClick={() => void closeRound(r)}>
                                  Close batch
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem asChild>
                                <a href={`/api/intake/rounds/${encodeURIComponent(r.roundId)}/export.xlsx`}>
                                  Export Excel
                                </a>
                              </DropdownMenuItem>
                              {canDelete && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    className="text-destructive focus:text-destructive"
                                    onClick={() => setConfirmDeleteId(r.roundId)}
                                  >
                                    Delete empty batch
                                  </DropdownMenuItem>
                                </>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      )}
                    </div>

                    <div className="rounded-lg border border-border/50 bg-muted/20 p-3">
                      <RoundProgressBar counts={counts} />
                    </div>

                    {isConfirming && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
                        <span className="text-foreground">Remove empty batch &ldquo;{r.name}&rdquo;?</span>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </Button>
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            disabled={busyId === r.roundId}
                            onClick={() => void deleteRound(r)}
                          >
                            Confirm delete
                          </Button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {tab === "review" && (
        <IntakeReviewQueue
          initialRounds={rounds.length > 0 ? rounds : undefined}
          onCountsChange={handleQueueCountsChange}
        />
      )}

      {tab === "imports" && (
        <section id="intake-panel-imports" role="tabpanel" aria-labelledby="intake-tab-imports" className="space-y-4">
          <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 text-sm text-foreground">
            <Checkbox checked={showChecks} onCheckedChange={(v) => setShowChecks(Boolean(v))} />
            Show checks too
          </label>
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : !importEnabled ? (
            <div className="rounded-md border border-border p-6 text-sm text-muted-foreground">
              {INTAKE_TERMS.importDisabledMessage}
            </div>
          ) : imports.filter((b) => showChecks || b.mode !== "DRY_RUN").length === 0 ? (
            <div className="rounded-md border border-border p-6 text-sm text-muted-foreground">
              No import batches yet.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border/70 bg-card shadow-xs">
              <table className="w-full text-start text-sm">
                <thead className="border-b border-border/60 bg-muted/30 text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3 text-start font-semibold">Type</th>
                    <th scope="col" className="px-4 py-3 text-start font-semibold">Selected</th>
                    <th scope="col" className="px-4 py-3 text-start font-semibold">Created</th>
                    <th scope="col" className="px-4 py-3 text-start font-semibold">Linked</th>
                    <th scope="col" className="px-4 py-3 text-start font-semibold">Failed</th>
                    <th scope="col" className="px-4 py-3 text-start font-semibold">Started</th>
                  </tr>
                </thead>
                <tbody>
                  {imports
                    .filter((b) => showChecks || b.mode !== "DRY_RUN")
                    .map((b) => (
                      <tr key={b.batchId} className="border-t border-border/50 transition-colors hover:bg-muted/25">
                        <td className="px-4 py-3 font-medium">
                          <Link
                            href={`/app/workforce/intake/imports/${encodeURIComponent(b.batchId)}`}
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${b.mode === "DRY_RUN"
                              ? "bg-muted text-muted-foreground hover:text-foreground"
                              : "bg-secondary/10 text-secondary hover:bg-secondary/15 dark:text-primary"
                              }`}
                          >
                            {b.mode === "DRY_RUN" ? "Check only" : "Import"}
                          </Link>
                        </td>
                        <td className="px-4 py-3 font-medium tabular-nums">{b.rowsSelected}</td>
                        <td className="px-4 py-3 tabular-nums">
                          <span className="rounded-md bg-success/10 px-2 py-0.5 text-xs font-semibold text-success">
                            {b.rowsCreated}
                          </span>
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          <span className="rounded-md bg-info/10 px-2 py-0.5 text-xs font-semibold text-info">
                            {b.rowsLinked}
                          </span>
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          <span
                            className={`rounded-md px-2 py-0.5 text-xs font-semibold ${b.rowsFailed > 0
                              ? "bg-danger/10 text-danger"
                              : "text-muted-foreground"
                              }`}
                          >
                            {b.rowsFailed}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground tabular-nums">
                          {formatIntakeDateDubai(b.startedAt)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
