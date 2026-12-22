"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { MoreHorizontal, Plus, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api/axios";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { IntakeStatusBadge } from "@/components/intake/IntakeStatusBadge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  displayOrNotGiven,
  formatEmiratesIdMask,
  formatIntakeDateDubai,
  formatRelativeDaysDubai,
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

interface IntakeSubmission {
  submission_id: string;
  full_name: string | null;
  vendor_name: string;
  vendor_staff_no: string | null;
  status: string;
  match_result: string | null;
  eidMasked: string | null;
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
        {imported > 0 && <div className="bg-emerald-700 dark:bg-emerald-500" style={{ width: seg(imported) }} />}
        {counts.approved > 0 && <div className="bg-emerald-400 dark:bg-emerald-400/80" style={{ width: seg(counts.approved) }} />}
        {counts.toReview > 0 && <div className="bg-sky-600 dark:bg-sky-400" style={{ width: seg(counts.toReview) }} />}
        {counts.sentBack > 0 && <div className="bg-amber-500 dark:bg-amber-400" style={{ width: seg(counts.sentBack) }} />}
        {counts.draft > 0 && <div className="bg-slate-400/70 dark:bg-slate-500" style={{ width: seg(counts.draft) }} />}
      </div>
      <p className="text-xs text-muted-foreground">
        <span className="font-medium text-foreground">Entries {total}</span>
        {parts.length > 0 ? ` · ${parts.join(" · ")}` : ""}
      </p>
    </div>
  );
}

export default function EmployeeIntakePage() {
  const router = useRouter();
  const params = useSearchParams();
  const tab = params.get("tab") || "rounds";

  const [rounds, setRounds] = useState<IntakeRound[]>([]);
  const [submissions, setSubmissions] = useState<IntakeSubmission[]>([]);
  const [imports, setImports] = useState<ImportBatch[]>([]);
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

  const load = useCallback(async (activeTab: string) => {
    setLoading(true);
    setError("");
    try {
      if (activeTab === "review") {
        const res = await api.get<{ items: IntakeSubmission[] }>("/intake/submissions");
        setSubmissions(res.data?.items ?? []);
      } else if (activeTab === "imports") {
        const res = await api.get<{ items: ImportBatch[] }>("/intake/imports");
        setImports(res.data?.items ?? []);
      } else {
        const res = await api.get<{ items: IntakeRound[] }>("/intake/rounds");
        setRounds(res.data?.items ?? []);
      }
      void loadCounts();
    } catch {
      setError("Could not load employee intake data. Check your permissions or try again.");
    } finally {
      setLoading(false);
    }
  }, [loadCounts]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        if (tab === "review") {
          const res = await api.get<{ items: IntakeSubmission[] }>("/intake/submissions");
          if (!cancelled) setSubmissions(res.data?.items ?? []);
        } else if (tab === "imports") {
          const res = await api.get<{ items: ImportBatch[] }>("/intake/imports");
          if (!cancelled) setImports(res.data?.items ?? []);
        } else {
          const res = await api.get<{ items: IntakeRound[] }>("/intake/rounds");
          if (!cancelled) setRounds(res.data?.items ?? []);
        }
        if (!cancelled) {
          setError("");
          void loadCounts();
        }
      } catch {
        if (!cancelled) {
          setError("Could not load employee intake data. Check your permissions or try again.");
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
      toast.error("Could not close this round.");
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
      toast.error("Only rounds with no entries can be deleted.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <div className="space-y-2">
        <Breadcrumb
          items={[
            { label: "Workforce", href: "/app/employees" },
            { label: "Employee intake" },
          ]}
        />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Employee intake</h1>
            <p className="text-sm text-muted-foreground">
              Collect current outsourced staff from vendors, review them, and import them as employees.
            </p>
          </div>
          <Button asChild className="min-h-11 shrink-0 text-secondary">
            <Link href="/app/workforce/intake/rounds/new">
              <Plus className="size-4" aria-hidden="true" />
              New round
            </Link>
          </Button>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Employee intake sections"
        className="flex flex-wrap gap-2 border-b border-border pb-3"
      >
        <Button
          role="tab"
          type="button"
          aria-selected={tab === "rounds"}
          variant={tab === "rounds" ? "default" : "outline"}
          className={`min-h-11 ${tab === "rounds" ? "text-secondary" : ""}`}
          onClick={() => setTab("rounds")}
        >
          Rounds
        </Button>
        <Button
          role="tab"
          type="button"
          aria-selected={tab === "review"}
          variant={tab === "review" ? "default" : "outline"}
          className={`min-h-11 ${tab === "review" ? "text-secondary" : ""}`}
          onClick={() => setTab("review")}
        >
          Review queue
          {queueCounts.needsReview > 0 && (
            <span className="ms-1.5 rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold text-white">
              {queueCounts.needsReview}
            </span>
          )}
        </Button>
        <Button
          role="tab"
          type="button"
          aria-selected={tab === "imports"}
          variant={tab === "imports" ? "default" : "outline"}
          className={`min-h-11 ${tab === "imports" ? "text-secondary" : ""}`}
          onClick={() => setTab("imports")}
        >
          Imports
        </Button>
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
        <section role="tabpanel" aria-label="Rounds" className="space-y-4">
          {!loading && rounds.length > 0 && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter rounds by status">
              {ROUND_FILTERS.map((f) => {
                const active = roundFilter === f.key;
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setRoundFilter(f.key)}
                    className={`min-h-9 rounded-full border px-3 text-xs font-medium transition-colors ${
                      active
                        ? "border-secondary bg-secondary text-white dark:border-primary dark:bg-primary dark:text-secondary"
                        : "border-border bg-background text-foreground hover:bg-muted/60"
                    }`}
                  >
                    {f.label} <span className="opacity-75">{filterCounts[f.key] ?? 0}</span>
                  </button>
                );
              })}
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
                  Start your first round to collect employee records and documents directly from your vendors.
                </p>
              </div>
              <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ["1", "Create a round", "Set a closing date, write instructions, and invite vendors."],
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
              <Button asChild className="min-h-11 text-secondary">
                <Link href="/app/workforce/intake/rounds/new">
                  <Plus className="size-4" aria-hidden="true" />
                  New round
                </Link>
              </Button>
            </div>
          ) : visibleRounds.length === 0 ? (
            <div className="rounded-md border border-border p-6 text-sm text-muted-foreground">
              No rounds match this filter.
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

                return (
                  <article
                    key={r.roundId}
                    className="space-y-3 rounded-lg border border-border bg-card p-4 shadow-2xs transition-colors hover:border-secondary/30 sm:p-5"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <Link
                          href={`/app/workforce/intake/rounds/${encodeURIComponent(r.roundId)}`}
                          className="text-base font-semibold text-foreground underline-offset-4 hover:text-secondary hover:underline dark:hover:text-primary"
                        >
                          <bdi>{r.name}</bdi>
                        </Link>
                        <IntakeStatusBadge kind="round" code={r.status} />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {r.status === "CLOSED" ? "Closed" : "Closes"} {dateWord}
                        {rel ? ` · ${rel}` : ""}
                      </p>
                    </div>

                    <p className="text-sm text-muted-foreground">
                      {r.vendorCount} {r.vendorCount === 1 ? "vendor" : "vendors"} invited ·{" "}
                      {r.vendorsOpened ?? 0} opened the link
                    </p>

                    <RoundProgressBar counts={counts} />

                    {isConfirming ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm">
                        <span className="text-foreground">Remove empty round &ldquo;{r.name}&rdquo;?</span>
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
                    ) : (
                      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                        <Button asChild variant="outline" className="min-h-10">
                          <Link href={`/app/workforce/intake/rounds/${encodeURIComponent(r.roundId)}`}>
                            Open round
                          </Link>
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              variant="outline"
                              className="min-h-10"
                              aria-label={`More actions for ${r.name}`}
                            >
                              More
                              <MoreHorizontal className="size-4" aria-hidden="true" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                              <Link href={`/app/workforce/intake/rounds/${encodeURIComponent(r.roundId)}`}>
                                Edit round
                              </Link>
                            </DropdownMenuItem>
                            {r.status !== "CLOSED" && (
                              <DropdownMenuItem onClick={() => void closeRound(r)}>
                                Close round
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
                                  Delete empty round
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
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
        <section role="tabpanel" aria-label="Review queue" className="space-y-4">
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : submissions.length === 0 ? (
            <div className="rounded-md border border-border p-6 text-sm text-muted-foreground">
              No employee submissions yet.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-md border border-border">
              <table className="w-full text-start text-sm">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th className="p-3 text-start font-medium">Name</th>
                    <th className="p-3 text-start font-medium">Vendor</th>
                    <th className="p-3 text-start font-medium">Staff no.</th>
                    <th className="p-3 text-start font-medium">Status</th>
                    <th className="p-3 text-start font-medium">Emirates ID</th>
                    <th className="p-3 text-start font-medium">Match</th>
                  </tr>
                </thead>
                <tbody>
                  {submissions.map((s) => (
                    <tr key={s.submission_id} className="border-t border-border hover:bg-muted/30">
                      <td className="p-3 font-medium">
                        <Link
                          href={`/app/workforce/intake/submissions/${encodeURIComponent(s.submission_id)}`}
                          className="text-foreground underline-offset-4 hover:text-secondary hover:underline dark:hover:text-primary"
                        >
                          <bdi>{s.full_name || "Draft"}</bdi>
                        </Link>
                      </td>
                      <td className="p-3"><bdi>{s.vendor_name}</bdi></td>
                      <td className="p-3"><bdi>{displayOrNotGiven(s.vendor_staff_no)}</bdi></td>
                      <td className="p-3">
                        <IntakeStatusBadge kind="entry" code={s.status} />
                      </td>
                      <td className="p-3 font-mono text-xs">{formatEmiratesIdMask(s.eidMasked)}</td>
                      <td className="p-3">
                        {s.match_result && s.match_result !== "NONE" ? (
                          <IntakeStatusBadge kind="match" code={s.match_result} />
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === "imports" && (
        <section role="tabpanel" aria-label="Imports" className="space-y-4">
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : imports.length === 0 ? (
            <div className="rounded-md border border-border p-6 text-sm text-muted-foreground">
              No import batches yet.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-md border border-border">
              <table className="w-full text-start text-sm">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th className="p-3 text-start font-medium">Type</th>
                    <th className="p-3 text-start font-medium">Selected</th>
                    <th className="p-3 text-start font-medium">Created</th>
                    <th className="p-3 text-start font-medium">Linked</th>
                    <th className="p-3 text-start font-medium">Failed</th>
                    <th className="p-3 text-start font-medium">Started</th>
                  </tr>
                </thead>
                <tbody>
                  {imports.map((b) => (
                    <tr key={b.batchId} className="border-t border-border hover:bg-muted/30">
                      <td className="p-3 font-medium">
                        {b.mode === "DRY_RUN" ? "Check only" : "Import"}
                      </td>
                      <td className="p-3">{b.rowsSelected}</td>
                      <td className="p-3 text-emerald-700 dark:text-emerald-300">{b.rowsCreated}</td>
                      <td className="p-3 text-sky-700 dark:text-sky-300">{b.rowsLinked}</td>
                      <td className="p-3 text-destructive">{b.rowsFailed}</td>
                      <td className="p-3">{formatIntakeDateDubai(b.startedAt)}</td>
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
