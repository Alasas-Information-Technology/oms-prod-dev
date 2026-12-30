"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { hrEmailApi, type HrLogRow } from "@/lib/api/email";

function HrEmailsLogInner() {
  const searchParams = useSearchParams();
  const [rows, setRows] = React.useState<HrLogRow[]>([]);
  const [status, setStatus] = React.useState(searchParams.get("status") ?? "");
  const [recipient, setRecipient] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRows(
        await hrEmailApi.listLog({
          status: status || undefined,
          recipient: recipient || undefined,
        }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load delivery log.");
    } finally {
      setLoading(false);
    }
  }, [status, recipient]);

  React.useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground"
        >
          <option value="">All statuses</option>
          <option value="SENT">Sent</option>
          <option value="QUEUED">Waiting to send</option>
          <option value="FAILED">Couldn&apos;t be delivered</option>
          <option value="SKIPPED_NOT_ALLOWED">Not sent: test system</option>
          <option value="SKIPPED_DISABLED">Not sent: switched off</option>
          <option value="CANCELLED">Stopped</option>
        </select>

        <input
          type="text"
          aria-label="Search by recipient email"
          placeholder="Search by exact email address"
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
          className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground sm:w-72"
        />

        <button
          type="button"
          onClick={() => void load()}
          className="min-h-11 rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground hover:bg-muted"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-8 text-sm text-muted-foreground" aria-busy="true">
          Loading delivery log…
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
          No emails found for this filter.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">To</th>
                <th className="px-4 py-3 font-medium">Language</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => (
                <tr key={r.messageId}>
                  <td className="px-4 py-3 font-medium text-foreground">
                    {r.templateName}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {r.recipientMasked}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {r.language === "ar" ? "Arabic" : "English"}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground">
                      {r.statusLabel}
                    </span>
                    {r.errorText && (
                      <div className="mt-1 text-xs text-muted-foreground">
                        {r.errorText}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {new Date(r.sentAt || r.queuedAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function HrEmailsLogPage() {
  return (
    <React.Suspense
      fallback={<div className="py-8 text-sm text-muted-foreground">Loading delivery log…</div>}
    >
      <HrEmailsLogInner />
    </React.Suspense>
  );
}
