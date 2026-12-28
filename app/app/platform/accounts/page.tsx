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
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(() => {
    getPrivilegedAccounts()
      .then((res) => {
        setAccounts(res.accounts);
        const map: Record<string, string> = {};
        for (const a of res.accounts) map[a.userId] = a.email;
        setEmails(map);
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (userId: string, displayName: string) => {
    setError(null);
    setMessage(null);
    try {
      await changePrivilegedAccountEmail(
        userId,
        emails[userId] ?? "",
        reasons[userId] ?? "",
      );
      setMessage(`Updated email for ${displayName}.`);
      setReasons((p) => ({ ...p, [userId]: "" }));
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update email.");
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Privileged accounts</h1>
        <p className="text-sm text-muted-foreground">
          Platform owner and Super administrator accounts. Only the platform owner may change their email addresses.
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
        {accounts.map((acc) => (
          <div key={acc.userId} className="rounded-xl border bg-card p-5 shadow-sm">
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
                  className="min-h-11 w-60 rounded-md border bg-background px-3 text-sm"
                />
                <input
                  aria-label={`Reason for changing ${acc.displayName} email`}
                  placeholder="Reason (required)"
                  value={reasons[acc.userId] ?? ""}
                  onChange={(e) => setReasons((p) => ({ ...p, [acc.userId]: e.target.value }))}
                  className="min-h-11 w-52 rounded-md border bg-background px-3 text-sm"
                />
                <button
                  type="button"
                  onClick={() => handleSave(acc.userId, acc.displayName)}
                  className="min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
                >
                  Update email
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
