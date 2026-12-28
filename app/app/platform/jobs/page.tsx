"use client";

import * as React from "react";
import { getPlatformDashboard, runPlatformJob, type PlatformJob } from "@/lib/api/platform";

function jobStatusBadge(result: string) {
  if (result === "OK") {
    return (
      <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
        Succeeded
      </span>
    );
  }
  if (result === "NEVER") {
    return (
      <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
        Awaiting run
      </span>
    );
  }
  return (
    <span className="rounded-full bg-destructive/15 px-2.5 py-0.5 text-xs font-medium text-destructive">
      Failed
    </span>
  );
}

export default function PlatformJobsPage() {
  const [jobs, setJobs] = React.useState<PlatformJob[]>([]);
  const [selected, setSelected] = React.useState<PlatformJob | null>(null);
  const [reason, setReason] = React.useState("");
  const [running, setRunning] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [reloadKey, setReloadKey] = React.useState(0);
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const retry = React.useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  }, []);

  React.useEffect(() => {
    let active = true;
    getPlatformDashboard()
      .then((d) => {
        if (active) setJobs(d.jobs);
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
    if (!selected) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !running) {
        setSelected(null);
        setReason("");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected, running]);

  const confirmRun = async () => {
    if (!selected || reason.trim().length < 3) return;
    setError(null);
    setMessage(null);
    setRunning(true);
    try {
      const res = await runPlatformJob(selected.name, reason.trim());
      setMessage(`Ran "${selected.label}" (${res.result === "OK" ? "Succeeded" : res.result}, ${res.durationMs} ms).`);
      setSelected(null);
      setReason("");
      retry();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run job.");
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Scheduled jobs</h1>
        <p className="text-sm text-muted-foreground">
          Review background jobs and trigger a run with an audited reason.
        </p>
      </header>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={retry}
            className="min-h-11 rounded-md border border-destructive/40 bg-background px-4 text-sm font-medium text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Try again
          </button>
        </div>
      )}
      {message && (
        <div
          role="status"
          className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-sm text-emerald-700 dark:text-emerald-300"
        >
          {message}
        </div>
      )}

      {loading && jobs.length === 0 ? (
        <div className="min-h-[320px] animate-pulse rounded-2xl bg-muted/40" aria-busy="true" />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground">
                <th className="p-4 font-medium">Job</th>
                <th className="p-4 font-medium">Schedule</th>
                <th className="p-4 font-medium">Last result</th>
                <th className="p-4 text-right font-medium">Duration</th>
                <th className="p-4 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {jobs.map((job) => (
                <tr key={job.name}>
                  <td className="p-4 font-medium">{job.label}</td>
                  <td className="p-4 text-muted-foreground">{job.schedule}</td>
                  <td className="p-4">{jobStatusBadge(job.result)}</td>
                  <td className="p-4 text-right text-muted-foreground tabular-nums">
                    {job.durationMs !== null ? `${job.durationMs} ms` : "—"}
                  </td>
                  <td className="p-4 text-right">
                    <button
                      type="button"
                      onClick={() => setSelected(job)}
                      className="min-h-11 rounded-md border border-border px-4 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      Run now
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => {
            if (!running) {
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
            <h2 id="run-job-title" className="text-base font-semibold">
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
                autoFocus
                className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={running}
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
                  disabled={running || reason.trim().length < 3}
                  onClick={confirmRun}
                  className="min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {running ? "Running…" : "Confirm run"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
