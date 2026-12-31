"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { hrEmailApi, type HrLogRow } from "@/lib/api/email";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1";

function statusPillClass(status: string): string {
  if (status === "SENT") {
    return "bg-emerald-500/15 text-emerald-800 dark:text-emerald-200";
  }
  if (status === "FAILED") {
    return "bg-destructive/15 text-destructive";
  }
  if (status === "QUEUED") {
    return "bg-amber-500/15 text-amber-800 dark:text-amber-200";
  }
  return "bg-muted text-muted-foreground";
}

function formatDubaiTime(iso: string): string {
  try {
    return `${new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dubai",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date(iso))} (Dubai)`;
  } catch {
    return iso;
  }
}

function HrEmailsLogInner() {
  const searchParams = useSearchParams();
  const [rows, setRows] = React.useState<HrLogRow[]>([]);
  const [status, setStatus] = React.useState(searchParams.get("status") ?? "");
  const [recipientInput, setRecipientInput] = React.useState("");
  const [recipientQuery, setRecipientQuery] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Debounce exact-email search so we don't fire a request per keystroke.
  React.useEffect(() => {
    const t = setTimeout(() => setRecipientQuery(recipientInput.trim()), 300);
    return () => clearTimeout(t);
  }, [recipientInput]);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRows(
        await hrEmailApi.listLog({
          status: status || undefined,
          recipient: recipientQuery || undefined,
        }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load sent log.");
    } finally {
      setLoading(false);
    }
  }, [status, recipientQuery]);

  React.useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const hasFilters = Boolean(status || recipientInput.trim());

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className={`min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground ${FOCUS}`}
        >
          <option value="">All statuses</option>
          <option value="SENT">Sent</option>
          <option value="QUEUED">Waiting to send</option>
          <option value="FAILED">Couldn&apos;t be delivered</option>
          <option value="SKIPPED_DISABLED">Not sent: switched off</option>
          <option value="CANCELLED">Stopped</option>
        </select>

        <input
          type="text"
          aria-label="Search by exact email address"
          placeholder="Exact email address"
          value={recipientInput}
          onChange={(e) => setRecipientInput(e.target.value)}
          className={`min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground sm:w-72 ${FOCUS}`}
        />

        <button
          type="button"
          onClick={() => void load()}
          className={`min-h-11 rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground hover:bg-muted ${FOCUS}`}
        >
          Refresh
        </button>

        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setStatus("");
              setRecipientInput("");
              setRecipientQuery("");
            }}
            className={`min-h-11 rounded-md px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground ${FOCUS}`}
          >
            Clear filters
          </button>
        )}
      </div>

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void load()}
            className={`min-h-10 rounded-md border border-destructive/40 bg-background px-3 text-xs font-medium text-foreground hover:bg-muted ${FOCUS}`}
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="py-8 text-sm text-muted-foreground" aria-busy="true">
          Loading sent log…
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
          {hasFilters ? "No emails match these filters." : "No emails have been sent yet."}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-start text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Email</th>
                <th scope="col" className="px-4 py-3 font-medium">To</th>
                <th scope="col" className="px-4 py-3 font-medium">Language</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
                <th scope="col" className="px-4 py-3 font-medium">When (Dubai)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => (
                <tr key={r.messageId}>
                  <td className="break-words px-4 py-3 font-medium text-foreground">
                    {r.templateName}
                  </td>
                  <td className="break-all px-4 py-3 text-muted-foreground">
                    {r.recipientMasked}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {r.language === "ar" ? "Arabic" : "English"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusPillClass(
                        r.status,
                      )}`}
                    >
                      {r.statusLabel}
                    </span>
                    {r.errorText && (
                      <div className="mt-1 break-words text-xs text-muted-foreground">
                        {r.errorText}
                      </div>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground tabular-nums">
                    {formatDubaiTime(r.sentAt || r.queuedAt)}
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
      fallback={<div className="py-8 text-sm text-muted-foreground">Loading sent log…</div>}
    >
      <HrEmailsLogInner />
    </React.Suspense>
  );
}
