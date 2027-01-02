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
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(() => {
    getPlatformSettings()
      .then((res) => {
        setSettings(res.settings);
        setHistory(res.history);
        const next: Record<string, string> = {};
        for (const s of res.settings) next[s.key] = s.storedValue;
        setDrafts(next);
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (item: PlatformSettingItem) => {
    setError(null);
    setMessage(null);
    try {
      await updatePlatformSetting({
        key: item.key,
        value: drafts[item.key],
        revision: item.revision,
        reason: reasons[item.key] ?? "",
      });
      setMessage(`Saved "${item.label}".`);
      setReasons((prev) => ({ ...prev, [item.key]: "" }));
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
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
        <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">
          {message}
        </div>
      )}

      <div className="space-y-4">
        {settings.map((item) => (
          <div key={item.key} className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-xl">
                <h2 className="text-base font-medium">{item.label}</h2>
                <p className="text-sm text-muted-foreground">{item.description}</p>
                {item.forcedOffByEnv && (
                  <p className="mt-1 text-xs font-medium text-amber-700 dark:text-amber-300">
                    Currently forced off by environment configuration.
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {item.type === "BOOL" ? (
                  <select
                    aria-label={item.label}
                    value={drafts[item.key] ?? item.storedValue}
                    onChange={(e) => setDrafts((p) => ({ ...p, [item.key]: e.target.value }))}
                    className="min-h-11 rounded-md border bg-background px-3 text-sm"
                  >
                    <option value="true">On</option>
                    <option value="false">Off</option>
                  </select>
                ) : (
                  <input
                    aria-label={item.label}
                    type={item.type === "INT" || item.type === "DECIMAL" ? "number" : "text"}
                    value={drafts[item.key] ?? item.storedValue}
                    onChange={(e) => setDrafts((p) => ({ ...p, [item.key]: e.target.value }))}
                    className="min-h-11 w-48 rounded-md border bg-background px-3 text-sm"
                  />
                )}
                <input
                  aria-label={`Reason for changing ${item.label}`}
                  placeholder="Reason (required)"
                  value={reasons[item.key] ?? ""}
                  onChange={(e) => setReasons((p) => ({ ...p, [item.key]: e.target.value }))}
                  className="min-h-11 w-56 rounded-md border bg-background px-3 text-sm"
                />
                <button
                  type="button"
                  onClick={() => handleSave(item)}
                  className="min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <section className="rounded-xl border bg-card p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold">Recent changes</h2>
        {history.length === 0 ? (
          <p className="text-sm text-muted-foreground">No setting changes recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th className="py-2 pr-4">Setting</th>
                  <th className="py-2 pr-4">Old</th>
                  <th className="py-2 pr-4">New</th>
                  <th className="py-2 pr-4">Reason</th>
                  <th className="py-2">Changed by</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {history.map((row) => (
                  <tr key={row.historyId} className="h-11">
                    <td className="py-2 pr-4 font-medium">{row.settingKey}</td>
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
