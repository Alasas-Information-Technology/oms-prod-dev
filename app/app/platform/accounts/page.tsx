"use client";

import * as React from "react";
import {
  changePrivilegedAccountEmail,
  getPrivilegedAccounts,
} from "@/lib/api/platform";

export default function PlatformAccountsPage() {
  const [accounts, setAccounts] = React.useState<
    Array<{
      userId: string;
      displayName: string;
      email: string;
      username: string;
      isActive: boolean;
      isPlatformAccount: boolean;
      roleRank: number;
      roles: string;
    }>
  >([]);
  const [emails, setEmails] = React.useState<Record<string, string>>({});
  const [reasons, setReasons] = React.useState<Record<string, string>>({});
  const [savingId, setSavingId] = React.useState<string | null>(null);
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
    getPrivilegedAccounts()
      .then((res) => {
        if (!active) return;
        setAccounts(res.accounts);
        const map: Record<string, string> = {};
        for (const a of res.accounts) map[a.userId] = a.email;
        setEmails(map);
      })
      .catch((err: Error) => {
        if (active) setError(err.message || "Could not load privileged accounts.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const handleSave = async (userId: string, displayName: string) => {
    setError(null);
    setMessage(null);
    setSavingId(userId);
    try {
      await changePrivilegedAccountEmail(
        userId,
        emails[userId] ?? "",
        reasons[userId] ?? "",
      );
      setMessage(`Updated email and sign-in username for ${displayName}.`);
      setReasons((p) => ({ ...p, [userId]: "" }));
      retry();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update email.");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Privileged accounts</h1>
        <p className="text-sm text-muted-foreground">
          Updating an email address also updates the sign-in username for that account.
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

      {loading && accounts.length === 0 ? (
        <div className="min-h-[220px] animate-pulse rounded-2xl bg-muted/40" aria-busy="true" />
      ) : (
        <div className="divide-y divide-border rounded-2xl border border-border bg-card">
          {accounts.map((acc) => {
            const draftEmail = (emails[acc.userId] ?? acc.email).trim();
            const reason = reasons[acc.userId] ?? "";
            const isDirty = draftEmail.toLowerCase() !== acc.email.toLowerCase();
            const isSaving = savingId === acc.userId;
            const canSave = isDirty && reason.trim().length >= 3 && !isSaving;

            return (
              <div key={acc.userId} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-base font-medium">{acc.displayName}</h2>
                    <p className="text-sm text-muted-foreground">
                      {acc.roles} · Rank {acc.roleRank} · {acc.isActive ? "Active" : "Inactive"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      aria-label={`Email for ${acc.displayName}`}
                      type="email"
                      value={emails[acc.userId] ?? acc.email}
                      onChange={(e) => setEmails((p) => ({ ...p, [acc.userId]: e.target.value }))}
                      className="min-h-11 w-60 rounded-md border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                    {isDirty && (
                      <>
                        <input
                          aria-label={`Reason for changing ${acc.displayName} email`}
                          placeholder="Reason (min 3 chars)"
                          value={reason}
                          onChange={(e) => setReasons((p) => ({ ...p, [acc.userId]: e.target.value }))}
                          className="min-h-11 w-52 rounded-md border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                        <button
                          type="button"
                          disabled={!canSave}
                          onClick={() => handleSave(acc.userId, acc.displayName)}
                          className="min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {isSaving ? "Updating…" : "Update email"}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
