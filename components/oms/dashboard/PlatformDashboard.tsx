"use client";

import * as React from "react";
import Link from "next/link";
import { getPlatformDashboard, type PlatformDashboardData } from "@/lib/api/platform";

export function PlatformDashboard() {
  const [data, setData] = React.useState<PlatformDashboardData | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [reloadKey, setReloadKey] = React.useState(0);

  const load = React.useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  }, []);

  React.useEffect(() => {
    let active = true;
    getPlatformDashboard()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err: Error) => {
        if (active) setError(err.message || "Could not load platform dashboard.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  if (error) {
    return (
      <section aria-label="Platform overview" className="px-4 sm:px-6">
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <span>Could not load platform dashboard: {error}</span>
          <button
            type="button"
            onClick={load}
            className="min-h-11 rounded-md border border-destructive/40 bg-background px-4 text-sm font-medium text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Try again
          </button>
        </div>
      </section>
    );
  }

  if (loading || !data) {
    return (
      <section aria-label="Platform overview" className="px-4 sm:px-6">
        <div className="min-h-[320px] animate-pulse rounded-xl bg-muted/40 p-6" aria-busy="true" />
      </section>
    );
  }

  return (
    <section
      data-dashboard-section="platform"
      aria-label="Platform overview"
      className="space-y-6 px-4 sm:px-6"
    >
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Platform overview</h2>
          <p className="text-sm text-muted-foreground">
            Health, jobs, queues, integrity, and feature switches for the platform owner.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/app/platform/settings" className="inline-flex min-h-11 items-center rounded-md border bg-card px-4 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Settings
          </Link>
          <Link href="/app/platform/jobs" className="inline-flex min-h-11 items-center rounded-md border bg-card px-4 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Scheduled jobs
          </Link>
          <Link href="/app/platform/diagnostics" className="inline-flex min-h-11 items-center rounded-md border bg-card px-4 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Diagnostics
          </Link>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card title="Environment">
          <Metric label="Database" value={data.environment.database} />
          <Metric label="Mode" value={data.environment.nodeEnv} />
          <Metric label="Commit" value={data.environment.commit} />
          <Metric label="Storage" value={data.environment.storageProvider} />
          {data.environment.testRoutesEnabled && (
            <p className="mt-2 rounded bg-amber-500/15 px-2 py-1 text-xs font-medium text-amber-700 dark:text-amber-300">
              Test routes are enabled
            </p>
          )}
        </Card>
        <Card title="Queues">
          <Metric label="Overdue approvals" value={String(data.queues.approvalOverdue)} />
          <Metric label="Staging files waiting" value={String(data.queues.stagingWaiting)} />
          <Metric label="Notification failures" value={String(data.queues.notificationFailures)} />
          <Metric label="KSCR outbox pending" value={String(data.queues.kscrOutboxPending)} />
        </Card>
        <Card title="Security signals">
          <Metric label="Failed logins (24h)" value={String(data.securitySignals.failedLogins24h)} />
          <Metric label="Locked accounts" value={String(data.securitySignals.lockedAccounts)} />
          <Metric label="Active sessions" value={String(data.securitySignals.activeSessions)} />
          <Metric label="5xx errors (24h)" value={String(data.errors.last24h5xx)} />
        </Card>
        <Card title="Integrity">
          <Metric label="Identity drift" value={String(data.integrity.identityDrift)} />
          <Metric label="Users without scope" value={String(data.integrity.usersWithoutScope)} />
          <Metric label="Roles with no holders" value={String(data.integrity.rolesWithNoHolders)} />
          <Metric label="Units without manager" value={String(data.integrity.unitsWithoutManager)} />
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Service health">
          <ul className="divide-y">
            {data.health.map((item) => (
              <li key={item.name} className="flex min-h-11 items-center justify-between py-2 text-sm">
                <span>{item.name}</span>
                <span className="flex items-center gap-2">
                  {item.durationMs !== null && (
                    <span className="text-xs text-muted-foreground">{item.durationMs} ms</span>
                  )}
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      item.status === "UP"
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : item.status === "OFF" || item.status === "UNCONFIGURED"
                          ? "bg-muted text-muted-foreground"
                          : "bg-destructive/15 text-destructive"
                    }`}
                  >
                    {item.status === "UP" ? "Healthy" : item.status === "OFF" ? "Off" : item.status}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Feature switches">
          <ul className="divide-y">
            {data.switches.map((sw) => (
              <li key={sw.key} className="flex min-h-11 items-center justify-between gap-2 py-2 text-sm">
                <div>
                  <p className="font-medium">{sw.label}</p>
                  {sw.forcedOffByEnv && (
                    <p className="text-xs text-amber-700 dark:text-amber-300">Forced off by environment</p>
                  )}
                </div>
                <Link
                  href="/app/platform/settings"
                  className={`inline-flex min-h-9 items-center rounded-full px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    sw.effectiveValue === "true"
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {sw.effectiveValue === "true" ? "On" : "Off"}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title={`Scheduled jobs (${data.jobs.length})`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b text-xs text-muted-foreground">
                <th className="py-2 pr-4 font-medium">Job</th>
                <th className="py-2 pr-4 font-medium">Schedule</th>
                <th className="py-2 pr-4 font-medium">Last result</th>
                <th className="py-2 font-medium">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.jobs.map((job) => (
                <tr key={job.name} className="h-11">
                  <td className="py-2 pr-4 font-medium">{job.label}</td>
                  <td className="py-2 pr-4 text-muted-foreground">{job.schedule}</td>
                  <td className="py-2 pr-4">{job.result === "NEVER" ? "Not run yet" : job.result}</td>
                  <td className="py-2 text-muted-foreground">{job.durationMs !== null ? `${job.durationMs} ms` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </section>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border bg-card p-5 shadow-sm">
      <h3 className="mb-3 text-sm font-semibold">{title}</h3>
      {children}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-1 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium tabular-nums">{value}</span>
    </div>
  );
}
