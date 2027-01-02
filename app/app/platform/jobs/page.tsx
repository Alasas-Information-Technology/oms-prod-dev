"use client";

import * as React from "react";
import { getPlatformDashboard, runPlatformJob, type PlatformJob } from "@/lib/api/platform";

export default function PlatformJobsPage() {
  const [jobs, setJobs] = React.useState<PlatformJob[]>([]);
  const [selected, setSelected] = React.useState<PlatformJob | null>(null);
  const [reason, setReason] = React.useState("");
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(() => {
    getPlatformDashboard()
      .then((d) => setJobs(d.jobs))
      .catch((err: Error) => setError(err.message));
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const confirmRun = async () => {
    if (!selected) return;
    setError(null);
    setMessage(null);
    try {
      const res = await runPlatformJob(selected.name, reason);
      setMessage(`Ran "${selected.label}" (${res.result}, ${res.durationMs} ms).`);
      setSelected(null);
      setReason("");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run job.");
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Scheduled jobs</h1>
        <p className="text-sm text-muted-foreground">
          Review the 11 background jobs and trigger a run with an audited reason.
        </p>
      </header>

      {error && (
        <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">
          {message}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b text-xs text-muted-foreground">
              <th className="p-4 font-medium">Job</th>
              <th className="p-4 font-medium">Schedule</th>
              <th className="p-4 font-medium">Last result</th>
              <th className="p-4 font-medium">Duration</th>
              <th className="p-4 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {jobs.map((job) => (
              <tr key={job.name}>
                <td className="p-4 font-medium">{job.label}</td>
                <td className="p-4 text-muted-foreground">{job.schedule}</td>
                <td className="p-4">{job.result === "NEVER" ? "Not run yet" : job.result}</td>
                <td className="p-4 text-muted-foreground">{job.durationMs !== null ? `${job.durationMs} ms` : "—"}</td>
                <td className="p-4 text-right">
                  <button
                    type="button"
                    onClick={() => setSelected(job)}
                    className="min-h-11 rounded-md border px-4 text-sm font-medium hover:bg-accent"
                  >
                    Run now
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <div role="dialog" aria-modal="true" className="rounded-xl border bg-card p-5 shadow-md">
          <h2 className="text-base font-semibold">Run “{selected.label}”?</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            This action is recorded in the security audit log.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <input
              aria-label="Reason for running job"
              placeholder="Reason (at least 3 characters)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="min-h-11 flex-1 rounded-md border bg-background px-3 text-sm"
            />
            <button
              type="button"
              onClick={confirmRun}
              className="min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
            >
              Confirm run
            </button>
            <button
              type="button"
              onClick={() => {
                setSelected(null);
                setReason("");
              }}
              className="min-h-11 rounded-md border px-4 text-sm font-medium"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
