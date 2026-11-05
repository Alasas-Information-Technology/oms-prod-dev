
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  AlertCircle,
  ArrowLeft,
  LockKeyhole,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";

import {
  useAppContext,
} from "./AppContextProvider";

interface RequirePermissionProps {
  permission: string;
  children: React.ReactNode;
  backHref?: string;
}

export function RequirePermission({
  permission,
  children,
  backHref = "/app",
}: RequirePermissionProps) {
  const pathname = usePathname();

  const {
    status,
    error,
    can,
    reload,
  } = useAppContext();

  if (status === "loading") {
    return (
      <div
        role="status"
        aria-label="Checking page access"
        className="mx-auto max-w-5xl space-y-4 p-5"
      >
        <div className="h-16 animate-pulse rounded-xl bg-muted" />
        <div className="h-72 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (status === "unauthenticated") {
    const next = encodeURIComponent(
      pathname || "/app",
    );

    return (
      <div className="mx-auto max-w-xl p-6">
        <div className="rounded-xl border border-border bg-card p-8 text-center">
          <LockKeyhole className="mx-auto size-9 text-muted-foreground" />

          <h1 className="mt-4 text-lg font-bold">
            Sign in required
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Please sign in to access this page.
          </p>

          <Link
            href={`/login?next=${next}`}
            className="mt-5 inline-flex min-h-10 items-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="mx-auto max-w-xl p-6">
        <div
          role="alert"
          className="rounded-xl border border-border bg-card p-8 text-center"
        >
          <AlertCircle className="mx-auto size-9 text-amber-600" />

          <h1 className="mt-4 text-lg font-bold">
            Unable to verify access
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            {error ??
              "Your permissions are currently unavailable."}
          </p>

          <button
            type="button"
            onClick={reload}
            className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground"
          >
            <RefreshCw className="size-4" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!can(permission)) {
    return (
      <div className="mx-auto max-w-xl p-6">
        <div className="rounded-xl border border-border bg-card p-8 text-center">
          <ShieldAlert className="mx-auto size-9 text-amber-600" />

          <h1 className="mt-4 text-lg font-bold">
            You don't have access to this page
          </h1>

          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Your account does not have the
            permission required to open this page.
            Contact your administrator if you
            believe you need access.
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              href={backHref}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-4 text-sm font-semibold"
            >
              <ArrowLeft className="size-4" />
              Go Back
            </Link>

            <button
              type="button"
              onClick={reload}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground"
            >
              <RefreshCw className="size-4" />
              Check Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
