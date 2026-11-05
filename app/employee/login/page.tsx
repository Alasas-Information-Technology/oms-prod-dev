
"use client";

import {
  useState,
  type FormEvent,
} from "react";

import Link from "next/link";
import Image from "next/image";

import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  UserRound,
} from "lucide-react";

import {
  useAuth,
} from "@/context/AuthContext";

import {
  isEmployeeOnly,
} from "@/lib/self-service/login-landing";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface EmployeeLoginContext {
  roles: string[];
  employee: {
    employeeId: string;
  };
}

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Unable to sign in.";
}

function sessionLimitReached(error: unknown): boolean {
  if (
    !error ||
    typeof error !== "object"
  ) {
    return false;
  }

  const detail = error as {
    code?: unknown;
    message?: unknown;
  };

  return (
    detail.code === "CONFIRM_REVOKE_OLDEST" ||
    detail.message === "CONFIRM_REVOKE_OLDEST"
  );
}

async function verifyEmployeeAccess():
  Promise<EmployeeLoginContext> {
  const response = await fetch(
    "/api/auth/me/context",
    {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error(
      "Your employee portal access could not be verified. Please contact HR or your system administrator.",
    );
  }

  const raw: unknown = await response.json();

  if (!isRecord(raw)) {
    throw new Error(
      "Invalid employee session.",
    );
  }

  const data =
    raw.success === true &&
    isRecord(raw.data)
      ? raw.data
      : raw;

  if (
    !Array.isArray(data.roles) ||
    data.roles.some(
      (role) => typeof role !== "string",
    )
  ) {
    throw new Error(
      "Employee role information is unavailable.",
    );
  }

  const roles = data.roles as string[];

  // Employee credentials must be separate
  // from Administrator, HR and Manager accounts.
  if (!isEmployeeOnly(roles)) {
    throw new Error(
      "This is not an Employee-only account. Use your separate Employee login ID.",
    );
  }

  if (
    !isRecord(data.employee) ||
    typeof data.employee.employeeId !== "string" ||
    !data.employee.employeeId
  ) {
    throw new Error(
      "This account is not linked to an employee record. Please contact HR.",
    );
  }

  return {
    roles,
    employee: {
      employeeId: data.employee.employeeId,
    },
  };
}

export default function EmployeeLoginPage() {
  const {
    user,
    isLoading,
    login,
    logout,
  } = useAuth();

  const [username, setUsername] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [
    confirmOldestSession,
    setConfirmOldestSession,
  ] = useState(false);

  async function signIn(
    revokeOldest = false,
  ) {
    setSubmitting(true);
    setError(null);

    let authenticated = false;

    try {
      const session = await login(
        username.trim(),
        password,
        revokeOldest,
      );

      if (!session) {
        throw new Error(
          "Unable to start an authenticated session.",
        );
      }

      authenticated = true;

      if (
        session.userType?.toUpperCase() === "VENDOR"
      ) {
        throw new Error(
          "Vendor accounts cannot use Employee Self-Service.",
        );
      }

      // Only the employee portal checks ESS
      // access during sign-in.
      // The original Admin login never does.
      await verifyEmployeeAccess();

      window.location.replace("/app/me");
    } catch (cause) {
      // If login succeeded but the account is
      // not an Employee, close that new session.
      if (authenticated) {
        try {
          await logout();
        } catch {
          // The error is shown below.
        }
      }

      if (
        !authenticated &&
        sessionLimitReached(cause)
      ) {
        setConfirmOldestSession(true);
      } else {
        setError(errorMessage(cause));
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (submitting) return;

    void signIn();
  }

  const isSuperAdmin =
    user?.isSuperAdmin === true ||
    user?.username?.toLowerCase() === "admin" ||
    (user?.roles ?? []).some(
      (role) =>
        ["SUPER_ADMIN", "SUPERADMIN", "SYSTEM_ADMIN"]
          .includes(role.toUpperCase()),
    );

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4 sm:p-8">
      <div className="w-full max-w-md">
        <div className="mb-7 flex flex-col items-center text-center">
          <Image
            src="/logos/logo.png"
            width={76}
            height={76}
            alt="DIEZ Logo"
            priority
            className="object-contain"
          />

          <p className="mt-3 text-sm font-bold tracking-wider text-blue-700">
            RASIKH
          </p>

          <h1 className="mt-3 text-2xl font-extrabold text-slate-900">
            Employee Login
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Employee Self-Service Portal
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          {isLoading ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Checking current session...
            </p>
          ) : user ? (
            <div className="space-y-4 text-center">
              <LockKeyhole className="mx-auto size-9 text-blue-700" />

              <h2 className="text-base font-bold text-slate-900">
                You're already signed in
              </h2>

              <p className="text-sm leading-6 text-slate-500">
                {isSuperAdmin
                  ? "Your Administrator session is active. Keep using the Admin portal, or sign out before signing in with a separate Employee account."
                  : "A session is already active. You can continue to your portal or sign out to switch accounts."}
              </p>

              <Link
                href={
                  isSuperAdmin
                    ? "/app"
                    : "/app/me"
                }
                className="flex min-h-11 items-center justify-center rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white"
              >
                {isSuperAdmin
                  ? "Continue to Admin"
                  : "Continue to Portal"}
              </Link>

              <button
                type="button"
                onClick={() => {
                  void logout();
                }}
                className="min-h-10 text-sm font-semibold text-slate-600 hover:text-blue-700"
              >
                Sign out to switch account
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="space-y-5"
            >
              <div className="space-y-2">
                <label
                  htmlFor="employee-username"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Employee Login ID
                </label>

                <div className="relative">
                  <UserRound className="absolute left-3 top-3.5 size-4 text-slate-400" />

                  <input
                    id="employee-username"
                    type="text"
                    autoComplete="username"
                    required
                    minLength={3}
                    value={username}
                    onChange={(event) =>
                      setUsername(event.target.value)
                    }
                    placeholder="Enter your Employee Login ID"
                    className="h-11 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="employee-password"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Password
                </label>

                <div className="relative">
                  <LockKeyhole className="absolute left-3 top-3.5 size-4 text-slate-400" />

                  <input
                    id="employee-password"
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) =>
                      setPassword(event.target.value)
                    }
                    placeholder="Enter your password"
                    className="h-11 w-full rounded-lg border border-slate-200 pl-10 pr-11 text-sm outline-none focus:border-blue-600"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword(
                        (value) => !value,
                      )
                    }
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                    className="absolute right-2 top-1.5 flex size-8 items-center justify-center text-slate-500"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={
                  submitting ||
                  !username.trim() ||
                  !password
                }
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-bold text-white transition hover:bg-blue-700 disabled:opacity-50"
              >
                {submitting
                  ? "Signing in..."
                  : "Sign In to My Space"}

                {!submitting && (
                  <ArrowRight className="size-4" />
                )}
              </button>

              <p className="text-center text-xs leading-5 text-slate-500">
                Use your Employee portal credentials.
                If you haven't received an account,
                contact HR.
              </p>
            </form>
          )}
        </div>

        <p className="mt-5 text-center text-xs text-slate-500">
          OMS Administrator?{" "}
          <Link
            href="/login"
            className="font-bold text-blue-700 hover:underline"
          >
            Go to Admin Login
          </Link>
        </p>
      </div>

      <AlertDialog
        open={confirmOldestSession}
        onOpenChange={setConfirmOldestSession}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Maximum Sessions Reached
            </AlertDialogTitle>

            <AlertDialogDescription>
              You have reached your active session
              limit. Sign out of your oldest session
              to continue?
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={submitting}>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              disabled={submitting}
              onClick={() => {
                setConfirmOldestSession(false);
                void signIn(true);
              }}
            >
              Continue
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
