"use client";

import * as React from "react";
import {
  Clock,
  Loader2,
  PlayCircle,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import {
  getPlatformDashboard,
  runPlatformJob,
  type PlatformJob,
} from "@/lib/api/platform";

type StatusFilter = "all" | "awaiting" | "running" | "completed" | "failed";
type FrequencyFilter = "all" | "daily" | "hourly" | "5-30min" | "6hours";
type MetricKey = "lastDuration" | "lastRun" | "nextRun" | "route";

interface RunSample {
  id: string;
  label: string;
  durationMs: number;
  result: string;
}

const METRIC_OPTIONS: Array<{ key: MetricKey; label: string }> = [
  { key: "lastDuration", label: "Last duration" },
  { key: "lastRun", label: "Last run" },
  { key: "nextRun", label: "Next run" },
  { key: "route", label: "Route" },
];

const STATUS_FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "awaiting", label: "Awaiting run" },
  { value: "running", label: "Running" },
  { value: "completed", label: "Completed" },
  { value: "failed", label: "Failed" },
];

function getJobStatusKey(
  job: PlatformJob,
  runningJobName: string | null,
): Exclude<StatusFilter, "all"> {
  if (runningJobName === job.name) return "running";
  if (job.result === "OK") return "completed";
  if (job.result === "NEVER") return "awaiting";
  return "failed";
}

function formatDuration(ms: number | null): string {
  if (ms === null || Number.isNaN(ms)) return "—";
  if (ms >= 1000) return `${(ms / 1000).toFixed(2)} s`;
  return `${Math.round(ms)} ms`;
}

function formatTimestamp(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function matchesFrequency(schedule: string, filter: FrequencyFilter): boolean {
  if (filter === "all") return true;
  const s = schedule.toLowerCase();
  if (filter === "daily") return s.startsWith("daily");
  if (filter === "hourly") return s === "hourly" || s.includes("every hour");
  if (filter === "5-30min") {
    return /every\s+(5|10|15|20|30)\s*min/.test(s);
  }
  if (filter === "6hours") return s.includes("6 hour");
  return true;
}

function statusBadge(status: Exclude<StatusFilter, "all">) {
  if (status === "running") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-warning/15 px-2.5 py-1 text-xs font-medium text-[#9A4300] dark:text-warning">
        <span className="size-1.5 rounded-full bg-warning motion-safe:animate-pulse" />
        Running
      </span>
    );
  }
  if (status === "completed") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-success/12 px-2.5 py-1 text-xs font-medium text-success">
        <span className="size-1.5 rounded-full bg-success" />
        Succeeded
      </span>
    );
  }
  if (status === "failed") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-danger/12 px-2.5 py-1 text-xs font-medium text-danger">
        <span className="size-1.5 rounded-full bg-danger" />
        Failed
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-secondary-tint px-2.5 py-1 text-xs font-medium text-text-secondary dark:text-secondary-light">
      <span className="size-1.5 rounded-full bg-secondary/50 dark:bg-secondary-light/70" />
      Awaiting run
    </span>
  );
}

function JobRunChart({ runs }: { runs: RunSample[] }) {
  if (runs.length === 0) {
    return (
      <div className="flex h-[76px] items-center justify-center rounded-lg border border-dashed border-primary/30 bg-primary-tint/35 px-3 text-center text-xs text-text-secondary dark:border-primary/25 dark:bg-primary-tint/20">
        No recorded runs yet
      </div>
    );
  }

  const avgMs =
    runs.reduce((sum, r) => sum + r.durationMs, 0) / Math.max(runs.length, 1);

  return (
    <div
      className="h-[76px] w-full"
      aria-label={`Duration chart for ${runs.length} recorded run${runs.length === 1 ? "" : "s"}`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={runs}
          margin={{ top: 8, right: 4, left: 4, bottom: 0 }}
        >
          <XAxis
            dataKey="label"
            axisLine={{ stroke: "var(--border)" }}
            tickLine={false}
            tick={{ fontSize: 10, fill: "var(--text-muted)" }}
            height={18}
          />
          {runs.length > 1 && (
            <ReferenceLine
              y={avgMs}
              stroke="var(--accent)"
              strokeDasharray="3 3"
              strokeOpacity={0.7}
            />
          )}
          <Tooltip
            cursor={{ fill: "var(--primary-tint)", opacity: 0.65 }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const sample = payload[0].payload as RunSample;
              return (
                <div className="rounded-lg border border-border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground">
                  <div className="font-medium text-text-primary">{sample.label}</div>
                  <div className="mt-0.5 tabular-nums text-text-secondary">
                    {formatDuration(sample.durationMs)} ·{" "}
                    {sample.result === "OK" ? "Succeeded" : sample.result}
                  </div>
                </div>
              );
            }}
          />
          <Bar dataKey="durationMs" radius={[4, 4, 0, 0]} maxBarSize={24}>
            {runs.map((entry) => {
              const fill =
                entry.result !== "OK"
                  ? "var(--danger)"
                  : runs.length > 1 && entry.durationMs > avgMs * 1.15
                    ? "var(--warning)"
                    : "var(--success)";
              return <Cell key={entry.id} fill={fill} />;
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function PlatformJobsPage() {
  const [jobs, setJobs] = React.useState<PlatformJob[]>([]);
  const [runHistory, setRunHistory] = React.useState<
    Record<string, RunSample[]>
  >({});
  const [selected, setSelected] = React.useState<PlatformJob | null>(null);
  const [reason, setReason] = React.useState("");
  const [runningJobName, setRunningJobName] = React.useState<string | null>(
    null,
  );
  const [elapsedMs, setElapsedMs] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [reloadKey, setReloadKey] = React.useState(0);
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all");
  const [frequencyFilter, setFrequencyFilter] =
    React.useState<FrequencyFilter>("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [metricsMenuOpen, setMetricsMenuOpen] = React.useState(false);
  const [visibleMetrics, setVisibleMetrics] = React.useState<
    Record<MetricKey, boolean>
  >({
    lastDuration: true,
    lastRun: true,
    nextRun: true,
    route: false,
  });

  const metricsMenuRef = React.useRef<HTMLDivElement | null>(null);

  const retry = React.useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  }, []);

  React.useEffect(() => {
    let active = true;
    getPlatformDashboard()
      .then((d) => {
        if (!active) return;
        setJobs(d.jobs);
        setRunHistory((prev) => {
          const next = { ...prev };
          for (const job of d.jobs) {
            if (
              job.durationMs !== null &&
              job.result !== "NEVER" &&
              (!next[job.name] || next[job.name].length === 0)
            ) {
              next[job.name] = [
                {
                  id: `${job.name}-latest`,
                  label: "Latest",
                  durationMs: job.durationMs,
                  result: job.result,
                },
              ];
            }
          }
          return next;
        });
      })
      .catch((err: Error) => {
        if (active) setError(err.message || "Could not load scheduled jobs.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  React.useEffect(() => {
    if (!runningJobName) return;
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setElapsedMs(Date.now() - startedAt);
    }, 100);
    return () => window.clearInterval(timer);
  }, [runningJobName]);

  React.useEffect(() => {
    if (!selected) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !runningJobName) {
        setSelected(null);
        setReason("");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected, runningJobName]);

  React.useEffect(() => {
    if (!metricsMenuOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (
        metricsMenuRef.current &&
        !metricsMenuRef.current.contains(e.target as Node)
      ) {
        setMetricsMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMetricsMenuOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [metricsMenuOpen]);

  const confirmRun = async () => {
    if (!selected || reason.trim().length < 3 || runningJobName) return;
    const targetJob = selected;
    const submittedReason = reason.trim();
    setError(null);
    setMessage(null);
    setElapsedMs(0);
    setRunningJobName(targetJob.name);
    setSelected(null);
    setReason("");

    try {
      const res = await runPlatformJob(targetJob.name, submittedReason);
      const outcomeLabel = res.result === "OK" ? "Succeeded" : res.result;
      setMessage(
        `Ran "${targetJob.label}" (${outcomeLabel}, ${formatDuration(res.durationMs)}).`,
      );
      setRunHistory((prev) => {
        const existing = prev[targetJob.name] ?? [];
        const timeLabel = new Date().toLocaleTimeString(undefined, {
          hour: "2-digit",
          minute: "2-digit",
        });
        const nextSample: RunSample = {
          id: `${targetJob.name}-${Date.now()}`,
          label: existing.length === 0 ? "Now" : timeLabel,
          durationMs: res.durationMs,
          result: res.result,
        };
        return {
          ...prev,
          [targetJob.name]: [...existing, nextSample].slice(-7),
        };
      });
      setJobs((prev) =>
        prev.map((j) =>
          j.name === targetJob.name
            ? {
                ...j,
                result: res.result,
                durationMs: res.durationMs,
                lastRunAt: new Date().toISOString(),
              }
            : j,
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run job.");
    } finally {
      setRunningJobName(null);
      setElapsedMs(0);
    }
  };

  const counts = React.useMemo(() => {
    let running = 0;
    let completed = 0;
    let failed = 0;
    for (const job of jobs) {
      const st = getJobStatusKey(job, runningJobName);
      if (st === "running") running += 1;
      else if (st === "completed") completed += 1;
      else if (st === "failed") failed += 1;
    }
    return { total: jobs.length, running, completed, failed };
  }, [jobs, runningJobName]);

  const filteredJobs = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jobs.filter((job) => {
      const st = getJobStatusKey(job, runningJobName);
      const matchesStatus = statusFilter === "all" || st === statusFilter;
      const matchesFreq = matchesFrequency(job.schedule, frequencyFilter);
      const matchesSearch =
        q.length === 0 ||
        job.label.toLowerCase().includes(q) ||
        job.schedule.toLowerCase().includes(q) ||
        job.name.toLowerCase().includes(q);
      return matchesStatus && matchesFreq && matchesSearch;
    });
  }, [jobs, runningJobName, statusFilter, frequencyFilter, searchQuery]);

  const hasActiveFilters =
    statusFilter !== "all" ||
    frequencyFilter !== "all" ||
    searchQuery.trim().length > 0;

  const clearFilters = () => {
    setStatusFilter("all");
    setFrequencyFilter("all");
    setSearchQuery("");
  };

  const enabledMetricCount = Object.values(visibleMetrics).filter(Boolean).length;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Scheduled jobs
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review background jobs, monitor recorded execution trends, and
            trigger a live run.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-secondary/15 bg-secondary-tint px-3 py-1.5 text-secondary dark:border-secondary-light/20 dark:text-secondary-light">
            <span className="size-2 rounded-full bg-secondary dark:bg-secondary-light" />
            <span>
              Total:{" "}
              <strong className="font-semibold tabular-nums">
                {counts.total}
              </strong>
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/25 bg-warning/10 px-3 py-1.5 text-[#9A4300] dark:text-warning">
            <span className="size-2 rounded-full bg-warning" />
            <span>
              Running:{" "}
              <strong className="font-semibold tabular-nums">
                {counts.running}
              </strong>
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-success/25 bg-success/10 px-3 py-1.5 text-success">
            <span className="size-2 rounded-full bg-success" />
            <span>
              Completed:{" "}
              <strong className="font-semibold tabular-nums">
                {counts.completed}
              </strong>
            </span>
          </span>
          {counts.failed > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-danger/30 bg-danger/10 px-3 py-1.5 text-danger">
              <span className="size-2 rounded-full bg-danger" />
              <span>
                Failed:{" "}
                <strong className="font-semibold tabular-nums">
                  {counts.failed}
                </strong>
              </span>
            </span>
          )}
        </div>
      </header>

      <section
        aria-label="Filter scheduled jobs"
        className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
      >
        <div
          role="group"
          aria-label="Filter by status"
          className="flex flex-wrap items-center gap-1.5"
        >
          {STATUS_FILTERS.filter(
            (f) => f.value !== "failed" || counts.failed > 0 || statusFilter === "failed",
          ).map((item) => {
            const active = statusFilter === item.value;
            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(item.value)}
                className={
                  active
                    ? "min-h-11 rounded-full bg-secondary px-4 text-xs font-medium text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-primary dark:text-primary-foreground"
                    : "min-h-11 rounded-full border border-border bg-card px-4 text-xs font-medium text-text-secondary transition-colors hover:border-primary/40 hover:bg-primary-tint/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                }
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[180px] flex-1 sm:flex-initial">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search scheduled jobs"
              placeholder="Search jobs"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-border bg-card pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-52"
            />
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="frequency-filter"
              className="hidden text-xs font-medium text-muted-foreground sm:inline"
            >
              Frequency
            </label>
            <select
              id="frequency-filter"
              value={frequencyFilter}
              onChange={(e) =>
                setFrequencyFilter(e.target.value as FrequencyFilter)
              }
              className="min-h-11 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="all">All frequencies</option>
              <option value="daily">Daily</option>
              <option value="hourly">Hourly</option>
              <option value="5-30min">Every 5–30 min</option>
              <option value="6hours">Every 6 hours</option>
            </select>
          </div>

          <div className="relative" ref={metricsMenuRef}>
            <button
              type="button"
              aria-expanded={metricsMenuOpen}
              aria-haspopup="menu"
              onClick={() => setMetricsMenuOpen((open) => !open)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary-tint/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <SlidersHorizontal
                className="size-3.5 text-primary-dark dark:text-primary"
                aria-hidden="true"
              />
              <span>Customize metrics</span>
            </button>

            {metricsMenuOpen && (
              <div
                role="menu"
                aria-label="Visible card metrics"
                className="absolute right-0 z-30 mt-1.5 w-52 rounded-xl border border-border bg-popover p-2 text-popover-foreground"
              >
                <div className="px-2 py-1.5 text-[11px] font-medium text-muted-foreground">
                  Visible card metrics
                </div>
                {METRIC_OPTIONS.map((option) => (
                  <label
                    key={option.key}
                    className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-xs text-foreground hover:bg-primary-tint/60"
                  >
                    <input
                      type="checkbox"
                      checked={visibleMetrics[option.key]}
                      onChange={(e) =>
                        setVisibleMetrics((prev) => ({
                          ...prev,
                          [option.key]: e.target.checked,
                        }))
                      }
                      className="size-4 rounded border-border accent-primary"
                    />
                    <span>{option.label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/35 bg-danger/10 p-3.5 text-sm text-danger"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={retry}
            className="min-h-11 rounded-md border border-danger/35 bg-background px-4 text-sm font-medium text-foreground hover:bg-danger/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Try again
          </button>
        </div>
      )}

      {message && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-success/35 bg-success/10 p-3.5 text-sm text-success"
        >
          <span>{message}</span>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setMessage(null)}
            className="inline-flex size-8 items-center justify-center rounded-md hover:bg-success/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {loading && jobs.length === 0 ? (
        <div
          aria-busy="true"
          className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
        >
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-[310px] animate-pulse rounded-2xl border border-border bg-muted/40"
            />
          ))}
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card px-6 py-12 text-center">
          <p className="text-sm font-medium text-foreground">
            {jobs.length === 0
              ? "No scheduled jobs returned by the server."
              : "No jobs match your current filters."}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="min-h-11 rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <section
          aria-label="Scheduled job cards"
          className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
        >
          {filteredJobs.map((job) => {
            const status = getJobStatusKey(job, runningJobName);
            const isRunning = status === "running";
            const runs = runHistory[job.name] ?? [];
            const avgMs =
              runs.length > 0
                ? runs.reduce((sum, r) => sum + r.durationMs, 0) / runs.length
                : null;

            return (
              <article
                key={job.name}
                className={`flex flex-col justify-between rounded-2xl border bg-card p-5 transition-colors ${
                  isRunning
                    ? "border-warning/60 ring-2 ring-warning/20"
                    : "border-border hover:border-primary/45"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2
                        className="text-[15px] font-semibold leading-snug text-foreground"
                        title={job.label}
                      >
                        {job.label}
                      </h2>
                      <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-md bg-accent-tint px-2 py-0.5 text-xs font-medium text-accent-dark dark:text-accent-light">
                        <Clock className="size-3.5" aria-hidden="true" />
                        <span>{job.schedule}</span>
                      </div>
                    </div>
                    {statusBadge(status)}
                  </div>

                  <div className="mt-4 border-t border-border/70 pt-3">
                    <div className="mb-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>
                        {runs.length > 1
                          ? `Recorded runs (${runs.length})`
                          : "Recorded runs"}
                      </span>
                      <span className="tabular-nums">
                        {avgMs !== null
                          ? `Avg ${formatDuration(avgMs)}`
                          : "Duration pending"}
                      </span>
                    </div>
                    <JobRunChart runs={runs} />
                  </div>

                  {isRunning && (
                    <div
                      role="status"
                      className="mt-3.5 rounded-lg border border-warning/30 bg-warning/10 p-3"
                    >
                      <div className="flex items-center justify-between text-xs text-[#9A4300] dark:text-warning">
                        <span className="font-medium">Executing job…</span>
                        <span className="tabular-nums font-semibold">
                          {(elapsedMs / 1000).toFixed(1)} s
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-warning/20">
                        <div className="h-full w-2/3 rounded-full bg-warning motion-safe:animate-pulse" />
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-4 border-t border-border/70 pt-3.5">
                  {enabledMetricCount > 0 && (
                    <div className="mb-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
                      {visibleMetrics.lastDuration && (
                        <div>
                          <span className="block text-muted-foreground">
                            Last duration
                          </span>
                          <span className="font-semibold text-foreground tabular-nums">
                            {formatDuration(job.durationMs)}
                          </span>
                        </div>
                      )}
                      {visibleMetrics.lastRun && (
                        <div>
                          <span className="block text-muted-foreground">
                            Last run
                          </span>
                          <span className="font-semibold text-foreground tabular-nums">
                            {formatTimestamp(job.lastRunAt)}
                          </span>
                        </div>
                      )}
                      {visibleMetrics.nextRun && (
                        <div>
                          <span className="block text-muted-foreground">
                            Next run
                          </span>
                          <span className="font-semibold text-foreground">
                            {job.nextRunHint || "—"}
                          </span>
                        </div>
                      )}
                      {visibleMetrics.route && (
                        <div className="col-span-2 min-w-0">
                          <span className="block text-muted-foreground">
                            Route
                          </span>
                          <span
                            className="block truncate font-mono text-[11px] text-foreground"
                            title={job.route}
                          >
                            {job.route}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={runningJobName !== null}
                    onClick={() => setSelected(job)}
                    className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border px-4 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      isRunning
                        ? "border-warning/40 bg-warning/10 text-[#9A4300] dark:text-warning"
                        : "border-primary/40 bg-primary-tint/55 text-secondary hover:border-primary hover:bg-primary-tint dark:border-primary/35 dark:bg-primary-tint dark:text-primary-light dark:hover:bg-primary/25"
                    }`}
                  >
                    {isRunning ? (
                      <>
                        <Loader2
                          className="size-4 text-warning motion-safe:animate-spin"
                          aria-hidden="true"
                        />
                        <span>Running…</span>
                      </>
                    ) : (
                      <>
                        <PlayCircle
                          className="size-4 text-primary-dark dark:text-primary"
                          aria-hidden="true"
                        />
                        <span>Run now</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => {
            if (!runningJobName) {
              setSelected(null);
              setReason("");
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="run-job-title"
            className="w-full max-w-md rounded-2xl border border-border bg-card p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="run-job-title"
              className="text-base font-semibold text-foreground"
            >
              Run “{selected.label}”?
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              This manual run is recorded in the security audit log.
            </p>
            <div className="mt-4 space-y-3">
              <input
                aria-label="Reason for running job"
                placeholder="Reason (at least 3 characters)"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && reason.trim().length >= 3) {
                    void confirmRun();
                  }
                }}
                autoFocus
                className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={runningJobName !== null}
                  onClick={() => {
                    setSelected(null);
                    setReason("");
                  }}
                  className="min-h-11 rounded-md border border-border px-4 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={runningJobName !== null || reason.trim().length < 3}
                  onClick={() => void confirmRun()}
                  className="min-h-11 rounded-md bg-secondary px-4 text-sm font-medium text-white hover:bg-secondary-dark disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-primary dark:text-primary-foreground"
                >
                  {runningJobName ? "Running…" : "Confirm run"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
