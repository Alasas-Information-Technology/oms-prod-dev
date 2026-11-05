
"use client";

import type {
  ReactNode,
} from "react";

import Link from "next/link";

import {
  AlertCircle,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";

import {
  useAppContext,
} from "../AppContextProvider";

import {
  isEmployeeOnly,
} from "@/lib/self-service/login-landing";

export function EmployeeApprovalsGuard({
  children,
}: {
  children: ReactNode;
}) {
  const app = useAppContext();

  if (app.status === "loading") {
    return (
      <div
        role="status"
        className="mx-auto max-w-4xl space-y-4 p-6"
      >
        <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
        <div className="h-40 animate-pulse rounded-xl bg-slate-100" />
      </div>
    );
  }

  if (app.status !== "ready") {
    return (
      <div className="mx-auto max-w-xl p-6">
        <div
          role="alert"
          className="rounded-xl border border-slate-200 bg-white p-6 text-center"
        >
          <AlertCircle className="mx-auto size-8 text-amber-600" />

          <h2 className="mt-3 text-lg font-bold">
            Unable to verify Employee access
          </h2>

          <p className="mt-2 text-sm text-slate-600">
            {app.error ||
              "Sign in using your Employee account."}
          </p>

          <button
            type="button"
            onClick={app.reload}
            className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white"
          >
            <RefreshCw className="size-4" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  const permitted =
    isEmployeeOnly(app.roles) &&
    app.can("APPROVAL_VIEW_OWN") &&
    Boolean(app.employee?.employeeId);

  if (!permitted) {
    return (
      <div
        role="alert"
        className="mx-auto max-w-xl p-6"
      >
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center">
          <ShieldAlert className="mx-auto size-8 text-amber-600" />

          <h2 className="mt-3 text-lg font-bold">
            Approval access unavailable
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            This Employee account needs an
            active employee link and the
            APPROVAL_VIEW_OWN permission.
          </p>

          <Link
            href="/app/me"
            className="mt-4 inline-flex min-h-10 items-center rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white"
          >
            Return to My Space
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
