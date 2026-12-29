"use client";

import * as React from "react";
import {
  getPlatformSettings,
  updatePlatformSetting,
  type PlatformSettingItem,
} from "@/lib/api/platform";

export default function PlatformSettingsPage() {
  const [settings, setSettings] = React.useState<PlatformSettingItem[]>([]);
  const [history, setHistory] = React.useState<
    Array<{
      historyId: string;
      settingKey: string;
      oldValue: string | null;
      newValue: string | null;
      reason: string;
      changedAt: string;
      changedByName: string;
    }>
  >([]);
  const [drafts, setDrafts] = React.useState<Record<string, string>>({});
  const [reasons, setReasons] = React.useState<Record<string, string>>({});
  const [savingKey, setSavingKey] = React.useState<string | null>(null);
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
    getPlatformSettings()
      .then((res) => {
        if (!active) return;
        setSettings(res.settings);
        setHistory(res.history);
        const next: Record<string, string> = {};
        for (const s of res.settings) next[s.key] = s.storedValue;
        setDrafts(next);
      })
      .catch((err: Error) => {
        if (active) setError(err.message || "Could not load platform settings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const labelByKey = React.useMemo(
    () => new Map(settings.map((s) => [s.key, s.label])),
    [settings],
  );

  const handleSave = async (item: PlatformSettingItem) => {
    setError(null);
    setMessage(null);
    setSavingKey(item.key);
    try {
      await updatePlatformSetting({
        key: item.key,
        value: drafts[item.key],
        revision: item.revision,
        reason: reasons[item.key] ?? "",
      });
      setMessage(`Saved "${item.label}".`);
      setReasons((prev) => ({ ...prev, [item.key]: "" }));
      retry();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Platform settings</h1>
        <p className="text-sm text-muted-foreground">
          Environment variables can force a switch off, never on. Every change requires a reason.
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

      {loading && settings.length === 0 ? (
        <div className="min-h-[320px] animate-pulse rounded-2xl bg-muted/40" aria-busy="true" />
      ) : (
        <section className="divide-y divide-border rounded-2xl border border-border bg-card">
          {settings.map((item) => {
            const draft = drafts[item.key] ?? item.storedValue;
            const isDirty = draft !== item.storedValue;
            const reason = reasons[item.key] ?? "";
            const isSaving = savingKey === item.key;
            const canSave = isDirty && reason.trim().length >= 3 && !isSaving;

            return (
              <div key={item.key} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="max-w-xl">
                    <h2 className="text-sm font-semibold">{item.label}</h2>
                    <p className="mt-0.5 text-sm text-muted-foreground">{item.description}</p>
                    {item.forcedOffByEnv && (
                      <p className="mt-1 text-xs font-medium text-amber-700 dark:text-amber-300">
                        Forced off by environment configuration.
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {item.type === "BOOL" ? (
                      <select
                        aria-label={item.label}
                        value={draft}
                        onChange={(e) => setDrafts((p) => ({ ...p, [item.key]: e.target.value }))}
                        className="min-h-11 rounded-md border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <option value="true">On</option>
                        <option value="false">Off</option>
                      </select>
                    ) : (
                      <input
                        aria-label={item.label}
                        type={item.type === "INT" || item.type === "DECIMAL" ? "number" : "text"}
                        value={draft}
                        onChange={(e) => setDrafts((p) => ({ ...p, [item.key]: e.target.value }))}
                        className="min-h-11 w-48 rounded-md border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    )}
                    {isDirty && (
                      <>
                        <input
                          aria-label={`Reason for changing ${item.label}`}
                          placeholder="Reason (min 3 chars)"
                          value={reason}
                          onChange={(e) => setReasons((p) => ({ ...p, [item.key]: e.target.value }))}
                          className="min-h-11 w-56 rounded-md border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                        <button
                          type="button"
                          disabled={!canSave}
                          onClick={() => handleSave(item)}
                          className="min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {isSaving ? "Saving…" : "Save"}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}

      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="mb-3 text-sm font-semibold">Recent changes</h2>
        {history.length === 0 ? (
          <p className="text-sm text-muted-foreground">No setting changes recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">Setting</th>
                  <th className="py-2 pr-4 font-medium">Old</th>
                  <th className="py-2 pr-4 font-medium">New</th>
                  <th className="py-2 pr-4 font-medium">Reason</th>
                  <th className="py-2 font-medium">Changed by</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {history.map((row) => (
                  <tr key={row.historyId} className="h-11">
                    <td className="py-2 pr-4 font-medium">
                      {labelByKey.get(row.settingKey) ?? row.settingKey}
                    </td>
                    <td className="py-2 pr-4 text-muted-foreground">{row.oldValue ?? "—"}</td>
                    <td className="py-2 pr-4">{row.newValue ?? "—"}</td>
                    <td className="py-2 pr-4">{row.reason}</td>
                    <td className="py-2 text-muted-foreground">{row.changedByName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
