"use client";

import * as React from "react";
import { emailApi, type MailOverviewData } from "@/lib/api/email";

export default function PlatformEmailOverviewPage() {
  const [data, setData] = React.useState<MailOverviewData | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    emailApi
      .overview()
      .then(setData)
      .catch((e: Error) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
        {error}
      </div>
    );
  }

  if (!data) {
    return <p className="text-sm text-muted-foreground">Loading overview…</p>;
  }

  const cards = [
    { label: "Sent (24h)", value: data.last24h.sent },
    { label: "Failed (24h)", value: data.last24h.failed },
    { label: "Skipped (24h)", value: data.last24h.skipped },
    { label: "Queued", value: data.last24h.queued },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-lg border border-border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">{c.label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">{c.value}</p>
          </div>
        ))}
      </div>

      <section className="rounded-lg border border-border bg-card p-4">
        <h2 className="text-base font-semibold text-foreground">Senders</h2>
        {data.senders.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No senders configured yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Default</th>
                  <th className="py-2 pr-4">Last test</th>
                </tr>
              </thead>
              <tbody>
                {data.senders.map((s) => (
                  <tr key={s.senderId} className="border-b border-border last:border-0">
                    <td className="py-2 pr-4 font-medium text-foreground">{s.name}</td>
                    <td className="py-2 pr-4 text-muted-foreground">{s.kind}</td>
                    <td className="py-2 pr-4 text-muted-foreground">{s.isDefault ? "Yes" : "No"}</td>
                    <td className="py-2 pr-4 text-muted-foreground">
                      {s.lastTestResult ? `${s.lastTestResult}${s.lastTestMessage ? ` — ${s.lastTestMessage}` : ""}` : "Not tested"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-lg border border-border bg-card p-4">
        <h2 className="text-base font-semibold text-foreground">Latest failures and skips</h2>
        {data.recentFailures.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No recent failures or skipped messages.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Template</th>
                  <th className="py-2 pr-4">Recipient</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Reason</th>
                </tr>
              </thead>
              <tbody>
                {data.recentFailures.map((f) => (
                  <tr key={f.messageId} className="border-b border-border last:border-0">
                    <td className="py-2 pr-4 font-medium text-foreground">{f.templateCode}</td>
                    <td className="py-2 pr-4 text-muted-foreground">{f.recipientMasked}</td>
                    <td className="py-2 pr-4 text-muted-foreground">{f.status}</td>
                    <td className="py-2 pr-4 text-muted-foreground">{f.errorText || "—"}</td>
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
