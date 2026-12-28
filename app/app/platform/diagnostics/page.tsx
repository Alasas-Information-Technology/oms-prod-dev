"use client";

import * as React from "react";
import {
  explainPlatformPermission,
  getPlatformDashboard,
  type PlatformDashboardData,
} from "@/lib/api/platform";

function healthPill(status: string) {
  if (status === "UP") {
    return (
      <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
        Healthy
      </span>
    );
  }
  if (status === "OFF" || status === "UNCONFIGURED") {
    return (
      <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
        {status === "OFF" ? "Off" : "Not set"}
      </span>
    );
  }
  return (
    <span className="rounded-full bg-destructive/15 px-2.5 py-0.5 text-xs font-medium text-destructive">
      Attention
    </span>
  );
}

export default function PlatformDiagnosticsPage() {
  const [data, setData] = React.useState<PlatformDashboardData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [reloadKey, setReloadKey] = React.useState(0);
  const [userId, setUserId] = React.useState("");
  const [permission, setPermission] = React.useState("");
  const [explaining, setExplaining] = React.useState(false);
  const [explain, setExplain] = React.useState<{
    displayName: string;
    permissionCode: string;
    allowed: boolean;
    steps: string[];
  } | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const retry = React.useCallback(() => {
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
        if (active) setError(err.message || "Could not load diagnostics.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const handleExplain = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setExplain(null);
    setExplaining(true);
    try {
      const res = await explainPlatformPermission(userId.trim(), permission.trim());
      setExplain(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not explain permission.");
    } finally {
      setExplaining(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Diagnostics</h1>
        <p className="text-sm text-muted-foreground">
          Service health, integrity signals, and step-by-step permission explanation.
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

      {loading && !data ? (
        <div className="min-h-[220px] animate-pulse rounded-2xl bg-muted/40" aria-busy="true" />
      ) : (
        data && (
          <section className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-5">
              <h2 className="mb-3 text-sm font-semibold">Health checks</h2>
              <ul className="divide-y divide-border/70 text-sm">
                {data.health.map((h) => (
                  <li key={h.name} className="flex min-h-11 items-center justify-between py-2">
                    <span>{h.name}</span>
                    <span className="flex items-center gap-2">
                      {h.durationMs !== null && (
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {h.durationMs} ms
                        </span>
                      )}
                      {healthPill(h.status)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-border bg-card p-5">
              <h2 className="mb-3 text-sm font-semibold">Permission spelling pairs to reconcile</h2>
              <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
                {data.integrity.permissionSpellingPairs.map((pair) => (
                  <li key={pair}>{pair}</li>
                ))}
              </ul>
            </div>
          </section>
        )
      )}

      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="mb-3 text-sm font-semibold">Explain a permission</h2>
        <form onSubmit={handleExplain} className="flex flex-wrap gap-3">
          <input
            aria-label="User ID"
            placeholder="User ID (UUID)"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            required
            className="min-h-11 min-w-[220px] flex-1 rounded-md border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <input
            aria-label="Permission code"
            placeholder="Permission code (e.g. EMPLOYEE_VIEW)"
            value={permission}
            onChange={(e) => setPermission(e.target.value)}
            required
            className="min-h-11 min-w-[220px] flex-1 rounded-md border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <button
            type="submit"
            disabled={explaining || !userId.trim() || !permission.trim()}
            className="min-h-11 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {explaining ? "Checking…" : "Explain"}
          </button>
        </form>

        {explain && (
          <div className="mt-4 rounded-xl border border-border bg-muted/30 p-4 text-sm">
            <p className="font-medium">
              {explain.displayName} —{" "}
              <span
                className={
                  explain.allowed
                    ? "text-emerald-700 dark:text-emerald-300"
                    : "text-destructive"
                }
              >
                {explain.allowed ? "Allowed" : "Denied"}
              </span>
            </p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted-foreground">
              {explain.steps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>
        )}
      </section>
    </div>
  );
}
