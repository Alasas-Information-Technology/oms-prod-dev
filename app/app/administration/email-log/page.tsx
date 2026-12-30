"use client";

import * as React from "react";
import { notFound } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { emailApi, type MailMessageRow } from "@/lib/api/email";

export default function AdminEmailLogPage() {
  const { user, isLoading } = useAuth();
  const canView = Boolean(user?.permissions?.includes("EMAIL_LOG_VIEW"));
  const [rows, setRows] = React.useState<MailMessageRow[]>([]);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!canView) return;
    emailApi
      .listMessages()
      .then(setRows)
      .catch((e: Error) => setError(e.message));
  }, [canView]);

  if (isLoading) {
    return <p className="p-6 text-sm text-muted-foreground">Loading email log…</p>;
  }
  if (!canView) {
    notFound();
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Email log</h1>
        <p className="text-sm text-muted-foreground">
          Read-only delivery log. Recipient addresses are masked.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-border bg-card p-4">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs text-muted-foreground">
            <tr>
              <th className="py-2 pr-4">Template</th>
              <th className="py-2 pr-4">Recipient</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2 pr-4">Language</th>
              <th className="py-2 pr-4">Reason</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-4 text-center text-muted-foreground">
                  No email activity recorded yet.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.messageId} className="border-b border-border last:border-0">
                  <td className="py-2 pr-4 font-medium text-foreground">{r.templateCode}</td>
                  <td className="py-2 pr-4 text-muted-foreground">{r.recipientMasked}</td>
                  <td className="py-2 pr-4 text-muted-foreground">{r.status}</td>
                  <td className="py-2 pr-4 text-muted-foreground">{r.language}</td>
                  <td className="py-2 pr-4 text-muted-foreground">{r.errorText || "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
