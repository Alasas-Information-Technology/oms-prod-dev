"use client";

import * as React from "react";
import { emailApi, type MailMessageRow } from "@/lib/api/email";

export default function PlatformEmailLogPage() {
  const [rows, setRows] = React.useState<MailMessageRow[]>([]);
  const [recipient, setRecipient] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [selected, setSelected] = React.useState<MailMessageRow | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(() => {
    emailApi
      .listMessages({ recipient: recipient || undefined, status: status || undefined })
      .then(setRows)
      .catch((e: Error) => setError(e.message));
  }, [recipient, status]);

  React.useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-4">
      {error && <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}
      <div className="flex flex-wrap gap-2 rounded-lg border border-border bg-card p-4">
        <input
          aria-label="Search recipient by exact email"
          placeholder="Full recipient email"
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
          className="min-h-11 flex-1 rounded-md border border-input bg-background px-3 text-sm text-foreground"
        />
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground"
        >
          <option value="">All statuses</option>
          <option value="SENT">Sent</option>
          <option value="QUEUED">Queued</option>
          <option value="FAILED">Failed</option>
          <option value="SKIPPED_DISABLED">Skipped (disabled)</option>
          <option value="SKIPPED_NOT_ALLOWED">Skipped (allowlist)</option>
          <option value="SKIPPED_NO_SENDER">Skipped (no sender)</option>
        </select>
        <button type="button" onClick={load} className="min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">Filter</button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border bg-card p-4">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs text-muted-foreground">
            <tr>
              <th className="py-2 pr-4">Template</th>
              <th className="py-2 pr-4">Recipient</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2 pr-4">Language</th>
              <th className="py-2 pr-4">Attempts</th>
              <th className="py-2 text-right">Details</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.messageId} className="border-b border-border last:border-0">
                <td className="py-2 pr-4 font-medium text-foreground">{r.templateCode}</td>
                <td className="py-2 pr-4 text-muted-foreground">{r.recipientMasked}</td>
                <td className="py-2 pr-4 text-muted-foreground">{r.status}</td>
                <td className="py-2 pr-4 text-muted-foreground">{r.language}</td>
                <td className="py-2 pr-4 text-muted-foreground">{r.attempts}</td>
                <td className="py-2 text-right">
                  <button type="button" onClick={() => setSelected(r)} className="min-h-11 rounded-md border border-border px-3 text-xs font-medium text-foreground">View</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="rounded-lg border border-border bg-card p-4 text-sm">
          <h3 className="font-semibold text-foreground">Message detail</h3>
          <dl className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div><dt className="text-xs text-muted-foreground">Template</dt><dd>{selected.templateCode}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Sender</dt><dd>{selected.senderName || "Interim default"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Variables used</dt><dd className="font-mono text-xs">{selected.variableNames || "none"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Error</dt><dd>{selected.errorText || "—"}</dd></div>
          </dl>
        </div>
      )}
    </div>
  );
}
