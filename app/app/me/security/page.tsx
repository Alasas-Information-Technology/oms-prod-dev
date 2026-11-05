
"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";

import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  KeyRound,
  Laptop,
  Loader2,
  LogOut,
  MonitorSmartphone,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from "lucide-react";

interface SecuritySession {
  sessionId: string;
  ipAddress: string | null;
  browserName: string | null;
  deviceType: string | null;
  loginAt: string;
  lastActivityAt: string | null;
  expiresAt: string;
  isCurrentSession: boolean;
}

interface RecentSignIn {
  loginAt: string;
  ipAddress: string | null;
  browserName: string | null;
  deviceType: string | null;
  result: string;
  isSsoLogin: boolean;
}

interface SecurityOverview {
  canChangePassword: boolean;
  sessions: SecuritySession[];
  signIns: RecentSignIn[];
}

type SecurityAction =
  | {
      action: "REVOKE_SESSION";
      sessionId: string;
    }
  | {
      action: "REVOKE_OTHERS";
    }
  | {
      action: "CHANGE_PASSWORD";
      currentPassword: string;
      newPassword: string;
      confirmPassword: string;
    };

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

function unwrap(value: unknown): unknown {
  if (
    isRecord(value) &&
    value.success === true &&
    isRecord(value.data)
  ) {
    return value.data;
  }

  return value;
}

function errorMessage(
  value: unknown,
  fallback: string,
): string {
  if (isRecord(value)) {
    if (typeof value.message === "string") {
      return value.message;
    }

    if (isRecord(value.error)) {
      return errorMessage(value.error, fallback);
    }
  }

  return fallback;
}

function validOverview(
  value: unknown,
): value is SecurityOverview {
  if (!isRecord(value)) return false;

  return (
    typeof value.canChangePassword === "boolean" &&
    Array.isArray(value.sessions) &&
    Array.isArray(value.signIns)
  );
}

function formatDate(
  date: string | null,
): string {
  if (!date) return "Not recorded";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "Not recorded";
  }

  return new Intl.DateTimeFormat("en-AE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

function DeviceIcon({
  type,
}: {
  type: string | null;
}) {
  if (
    /mobile|phone|android|iphone/i.test(
      type ?? "",
    )
  ) {
    return <Smartphone className="size-5" />;
  }

  return <Laptop className="size-5" />;
}

function Panel({
  title,
  description,
  children,
  action,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            {title}
          </h2>

          {description && (
            <p className="mt-1 text-xs text-slate-500">
              {description}
            </p>
          )}
        </div>

        {action}
      </div>

      <div className="p-5">{children}</div>
    </section>
  );
}

export default function MySecurityPage() {
  const [overview, setOverview] =
    useState<SecurityOverview | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [busy, setBusy] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [success, setSuccess] =
    useState<string | null>(null);

  const [
    currentPassword,
    setCurrentPassword,
  ] = useState("");

  const [
    newPassword,
    setNewPassword,
  ] = useState("");

  const [
    confirmPassword,
    setConfirmPassword,
  ] = useState("");

  const load = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(
          "/api/workforce/me/security",
          {
            method: "GET",
            credentials: "same-origin",
            cache: "no-store",
            signal,
          },
        );

        const raw: unknown =
          await response.json().catch(
            () => null,
          );

        if (signal?.aborted) return;

        if (!response.ok) {
          throw new Error(
            errorMessage(
              raw,
              response.status === 403
                ? "You do not have permission to view My Security."
                : "Unable to load your security information.",
            ),
          );
        }

        const result = unwrap(raw);

        if (!validOverview(result)) {
          throw new Error(
            "The security response is incomplete.",
          );
        }

        setOverview(result);
      } catch (cause) {
        if (signal?.aborted) return;

        setOverview(null);

        setError(
          cause instanceof Error
            ? cause.message
            : "Unable to load security information.",
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    const controller =
      new AbortController();

    void load(controller.signal);

    return () => controller.abort();
  }, [load]);

  async function perform(
    action: SecurityAction,
  ): Promise<boolean> {
    if (busy) return false;

    setBusy(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch(
        "/api/workforce/me/security/actions",
        {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify(action),
        },
      );

      const raw: unknown =
        await response.json().catch(
          () => null,
        );

      if (!response.ok) {
        throw new Error(
          errorMessage(
            raw,
            "Unable to complete the security action.",
          ),
        );
      }

      const result = unwrap(raw);

      const message =
        isRecord(result) &&
        typeof result.message === "string"
          ? result.message
          : "Action completed successfully.";

      setSuccess(message);

      await load();

      return true;
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to complete the action.",
      );

      return false;
    } finally {
      setBusy(false);
    }
  }

  async function changePassword(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (
      !currentPassword ||
      !newPassword ||
      !confirmPassword
    ) {
      setError(
        "Please complete all password fields.",
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setError(
        "The new passwords do not match.",
      );
      return;
    }

    const saved = await perform({
      action: "CHANGE_PASSWORD",
      currentPassword,
      newPassword,
      confirmPassword,
    });

    if (saved) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
  }

  async function revokeSession(
    sessionId: string,
  ) {
    if (
      !window.confirm(
        "Sign out this device? It will need to sign in again.",
      )
    ) {
      return;
    }

    await perform({
      action: "REVOKE_SESSION",
      sessionId,
    });
  }

  async function revokeOthers() {
    if (
      !window.confirm(
        "Sign out all other devices? Your current session will remain active.",
      )
    ) {
      return;
    }

    await perform({
      action: "REVOKE_OTHERS",
    });
  }

  if (loading && !overview) {
    return (
      <div
        role="status"
        className="space-y-4"
      >
        <div className="h-20 animate-pulse rounded-xl bg-slate-100" />
        <div className="h-52 animate-pulse rounded-xl bg-slate-100" />
        <div className="h-52 animate-pulse rounded-xl bg-slate-100" />
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
        <AlertCircle className="mx-auto size-8 text-red-500" />

        <h2 className="mt-4 font-bold text-slate-900">
          My Security is unavailable
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          {error ?? "Unable to load."}
        </p>

        <button
          type="button"
          onClick={() => void load()}
          className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white"
        >
          <RefreshCw className="size-4" />
          Retry
        </button>
      </div>
    );
  }

  const otherSessions =
    overview.sessions.filter(
      (session) =>
        !session.isCurrentSession,
    );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-5 text-blue-600" />

            <h1 className="text-xl font-bold text-slate-900">
              My Security
            </h1>
          </div>

          <p className="mt-1 text-sm text-slate-500">
            Manage your account security,
            passwords and signed-in devices.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          disabled={busy || loading}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 disabled:opacity-50"
        >
          <RefreshCw className="size-4" />
          Refresh
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700"
        >
          <CheckCircle2 className="size-4 shrink-0" />
          {success}
        </div>
      )}

      <Panel
        title="Active Sessions"
        description="Devices currently signed in to your OMS account."
        action={
          otherSessions.length > 0 ? (
            <button
              type="button"
              onClick={() => void revokeOthers()}
              disabled={busy}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-red-200 px-3 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              <LogOut className="size-4" />
              Sign Out Other Devices
            </button>
          ) : undefined
        }
      >
        {overview.sessions.length === 0 ? (
          <p className="text-sm text-slate-500">
            No active sessions were returned.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {overview.sessions.map(
              (session) => (
                <div
                  key={session.sessionId}
                  className="flex flex-wrap items-center gap-3 py-4 first:pt-0 last:pb-0"
                >
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <DeviceIcon
                      type={session.deviceType}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-slate-900">
                        {session.browserName ||
                          "Unknown Browser"}
                        {" · "}
                        {session.deviceType ||
                          "Device"}
                      </p>

                      {session.isCurrentSession && (
                        <span className="rounded-full bg-green-50 px-2 py-1 text-[10px] font-bold text-green-700">
                          This Device
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-xs text-slate-500">
                      IP:{" "}
                      {session.ipAddress ||
                        "Not recorded"}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Last active:{" "}
                      {formatDate(
                        session.lastActivityAt ??
                          session.loginAt,
                      )}
                    </p>
                  </div>

                  {!session.isCurrentSession && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void revokeSession(
                          session.sessionId,
                        )
                      }
                      className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      <LogOut className="size-4" />
                      Sign Out
                    </button>
                  )}
                </div>
              ),
            )}
          </div>
        )}
      </Panel>

      <Panel
        title="Recent Sign-ins"
        description="The latest login attempts associated with your account."
      >
        {overview.signIns.length === 0 ? (
          <p className="text-sm text-slate-500">
            No recent sign-in records are available.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {overview.signIns.map(
              (entry, index) => (
                <div
                  key={`${entry.loginAt}-${index}`}
                  className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                    <MonitorSmartphone className="size-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900">
                      {entry.browserName ||
                        "Unknown Browser"}
                      {" · "}
                      {entry.deviceType ||
                        "Device"}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {formatDate(entry.loginAt)}
                      {" · "}
                      {entry.ipAddress ||
                        "IP not recorded"}
                    </p>
                  </div>

                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-700">
                    {entry.result}
                  </span>
                </div>
              ),
            )}
          </div>
        )}
      </Panel>

      <Panel
        title="Change Password"
        description="Update your password to protect your account."
      >
        {!overview.canChangePassword ? (
          <div className="flex gap-3 rounded-lg bg-slate-50 p-4">
            <KeyRound className="size-5 shrink-0 text-slate-500" />

            <p className="text-sm text-slate-600">
              Password changes are not
              available for this account's
              current sign-in method.
              Please contact your IT administrator.
            </p>
          </div>
        ) : (
          <form
            onSubmit={changePassword}
            className="max-w-lg space-y-4"
          >
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Current Password
              </span>

              <input
                type="password"
                autoComplete="current-password"
                required
                maxLength={128}
                value={currentPassword}
                onChange={(event) =>
                  setCurrentPassword(
                    event.target.value,
                  )
                }
                className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">
                New Password
              </span>

              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
                value={newPassword}
                onChange={(event) =>
                  setNewPassword(
                    event.target.value,
                  )
                }
                className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Confirm New Password
              </span>

              <input
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(event) =>
                  setConfirmPassword(
                    event.target.value,
                  )
                }
                className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </label>

            <div className="flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-500">
              <Clock3 className="mt-0.5 size-4 shrink-0" />

              <p>
                Use at least 8 characters with
                uppercase and lowercase letters,
                a number, and a special character.
                Recently used passwords cannot
                be reused. Changing your password
                will sign out your other devices.
              </p>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <KeyRound className="size-4" />
              )}

              {busy
                ? "Updating..."
                : "Update Password"}
            </button>
          </form>
        )}
      </Panel>
    </div>
  );
}
