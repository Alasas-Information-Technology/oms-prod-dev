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
      <section aria-label="Platform operations" className="px-4 sm:px-6">
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <span>Could not load platform operations: {error}</span>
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
      <section aria-label="Platform operations" className="px-4 sm:px-6">
        <div className="min-h-[260px] animate-pulse rounded-2xl bg-muted/40" aria-busy="true" />
      </section>
    );
  }

  const healthyCount = data.health.filter((h) => h.status === "UP").length;
  const issueCount =
    data.queues.approvalOverdue +
    data.queues.stagingWaiting +
    data.queues.notificationFailures +
    data.queues.kscrOutboxPending +
    data.securitySignals.lockedAccounts +
    data.errors.last24h5xx;

  return (
    <section
      data-dashboard-section="platform"
      aria-label="Platform operations"
      className="space-y-6 px-4 sm:px-6"
    >
      {/* Section header with concise operational summary */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Platform operations
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {healthyCount} of {data.health.length} services healthy
            {issueCount > 0
              ? ` · ${issueCount} operational items waiting`
              : " · No active operational alerts"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/app/platform/settings"
            className="inline-flex min-h-10 items-center rounded-lg border border-border bg-card px-3.5 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Settings
          </Link>
          <Link
            href="/app/platform/jobs"
            className="inline-flex min-h-10 items-center rounded-lg border border-border bg-card px-3.5 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Scheduled jobs
          </Link>
          <Link
            href="/app/platform/diagnostics"
            className="inline-flex min-h-10 items-center rounded-lg border border-border bg-card px-3.5 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Diagnostics
          </Link>
        </div>
      </header>

      {/* Live service health strip */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold">Live service health</h3>
          <span className="text-xs text-muted-foreground tabular-nums">
            {data.environment.database} · {data.environment.commit}
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.health.map((item) => {
            const isUp = item.status === "UP";
            const isOff = item.status === "OFF" || item.status === "UNCONFIGURED";
            return (
              <div
                key={item.name}
                className="flex min-h-12 items-center justify-between rounded-xl border border-border/70 bg-muted/20 px-3.5 py-2.5 text-sm"
              >
                <span className="font-medium">{item.name}</span>
                <span className="flex items-center gap-2">
                  {item.durationMs !== null && (
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {item.durationMs} ms
                    </span>
                  )}
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      isUp
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : isOff
                          ? "bg-muted text-muted-foreground"
                          : "bg-destructive/15 text-destructive"
                    }`}
                  >
                    {isUp ? "Healthy" : item.status === "OFF" ? "Off" : item.status === "UNCONFIGURED" ? "Not set" : "Attention"}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Feature switches + Scheduled jobs side by side */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5 lg:col-span-1">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold">Feature switches</h3>
            <Link
              href="/app/platform/settings"
              className="text-xs font-medium text-primary underline-offset-4 hover:underline"
            >
              Manage
            </Link>
          </div>
          <ul className="divide-y divide-border/70">
            {data.switches.map((sw) => (
              <li key={sw.key} className="flex min-h-12 items-center justify-between gap-2 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{sw.label}</p>
                  {sw.forcedOffByEnv && (
                    <p className="text-xs text-amber-700 dark:text-amber-300">
                      Forced off by environment
                    </p>
                  )}
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    sw.effectiveValue === "true"
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {sw.effectiveValue === "true" ? "On" : "Off"}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold">Scheduled jobs ({data.jobs.length})</h3>
            <Link
              href="/app/platform/jobs"
              className="text-xs font-medium text-primary underline-offset-4 hover:underline"
            >
              Run or review
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">Job</th>
                  <th className="py-2 pr-4 font-medium">Schedule</th>
                  <th className="py-2 pr-4 font-medium">Last result</th>
                  <th className="py-2 text-right font-medium">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {data.jobs.map((job) => (
                  <tr key={job.name} className="h-10">
                    <td className="py-2 pr-4 font-medium">{job.label}</td>
                    <td className="py-2 pr-4 text-muted-foreground">{job.schedule}</td>
                    <td className="py-2 pr-4">
                      {job.result === "NEVER" ? (
                        <span className="text-muted-foreground">Awaiting run</span>
                      ) : (
                        <span
                          className={
                            job.result === "OK"
                              ? "font-medium text-emerald-700 dark:text-emerald-300"
                              : "font-medium text-destructive"
                          }
                        >
                          {job.result}
                        </span>
                      )}
                    </td>
                    <td className="py-2 text-right text-muted-foreground tabular-nums">
                      {job.durationMs !== null ? `${job.durationMs} ms` : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Compact environment & integrity footnote strip */}
      <dl className="flex flex-wrap gap-x-8 gap-y-2 rounded-xl border border-border/70 bg-muted/20 px-4 py-3 text-xs text-muted-foreground">
        <div>
          <dt className="inline font-medium text-foreground">Mode: </dt>
          <dd className="inline">{data.environment.nodeEnv}</dd>
        </div>
        <div>
          <dt className="inline font-medium text-foreground">Storage: </dt>
          <dd className="inline">{data.environment.storageProvider}</dd>
        </div>
        <div>
          <dt className="inline font-medium text-foreground">Identity drift: </dt>
          <dd className="inline tabular-nums">{data.integrity.identityDrift}</dd>
        </div>
        <div>
          <dt className="inline font-medium text-foreground">Roles without holders: </dt>
          <dd className="inline tabular-nums">{data.integrity.rolesWithNoHolders}</dd>
        </div>
        <div>
          <dt className="inline font-medium text-foreground">5xx (24h): </dt>
          <dd className="inline tabular-nums">{data.errors.last24h5xx}</dd>
        </div>
        {data.environment.testRoutesEnabled && (
          <div className="font-medium text-amber-700 dark:text-amber-300">
            Test routes enabled (dev only)
          </div>
        )}
      </dl>
    </section>
  );
}
