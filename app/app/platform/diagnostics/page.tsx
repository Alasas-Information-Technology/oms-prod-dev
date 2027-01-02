"use client";

import * as React from "react";
import {
  explainPlatformPermission,
  getPlatformDashboard,
  type PlatformDashboardData,
} from "@/lib/api/platform";

export default function PlatformDiagnosticsPage() {
  const [data, setData] = React.useState<PlatformDashboardData | null>(null);
  const [userId, setUserId] = React.useState("");
  const [permission, setPermission] = React.useState("");
  const [explain, setExplain] = React.useState<{
    displayName: string;
    permissionCode: string;
    allowed: boolean;
    steps: string[];
  } | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    getPlatformDashboard()
      .then(setData)
      .catch((err: Error) => setError(err.message));
  }, []);

  const handleExplain = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setExplain(null);
    try {
      const res = await explainPlatformPermission(userId.trim(), permission.trim());
      setExplain(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not explain permission.");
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
        <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {data && (
        <section className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border bg-card p-5 shadow-sm">
            <h2 className="mb-3 text-sm font-semibold">Health checks</h2>
            <ul className="divide-y text-sm">
              {data.health.map((h) => (
                <li key={h.name} className="flex min-h-11 items-center justify-between py-2">
                  <span>{h.name}</span>
                  <span className="font-medium">{h.status}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border bg-card p-5 shadow-sm">
            <h2 className="mb-3 text-sm font-semibold">Permission spelling pairs to reconcile</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              {data.integrity.permissionSpellingPairs.map((pair) => (
                <li key={pair}>{pair}</li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="rounded-xl border bg-card p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold">Explain a permission</h2>
        <form onSubmit={handleExplain} className="flex flex-wrap gap-3">
          <input
            aria-label="User ID"
            placeholder="User ID (UUID)"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            required
            className="min-h-11 flex-1 min-w-[220px] rounded-md border bg-background px-3 text-sm"
          />
          <input
            aria-label="Permission code"
            placeholder="Permission code (e.g. EMPLOYEE_VIEW)"
            value={permission}
            onChange={(e) => setPermission(e.target.value)}
            required
            className="min-h-11 flex-1 min-w-[220px] rounded-md border bg-background px-3 text-sm"
          />
          <button
            type="submit"
            className="min-h-11 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground"
          >
            Explain
          </button>
        </form>

        {explain && (
          <div className="mt-4 rounded-lg border bg-muted/30 p-4 text-sm">
            <p className="font-medium">
              {explain.displayName} — {explain.allowed ? "Allowed" : "Denied"}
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
