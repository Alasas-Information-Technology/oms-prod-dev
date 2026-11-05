
"use client";

import {
  useEffect,
  useState,
} from "react";

import Link from "next/link";

import {
  useParams,
} from "next/navigation";

import {
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Clock3,
  Mail,
  RefreshCw,
  ShieldOff,
  UserRound,
  UserX,
} from "lucide-react";

type PortalStatus =
  | "NOT_ELIGIBLE"
  | "NO_ACCESS"
  | "INVITED"
  | "ACTIVE"
  | "DISABLED";

interface PortalAccessData {
  employee: {
    employeeId: string;
    employeeCode: string;
    fullName: string;
    workEmail: string | null;
  };

  status: PortalStatus;

  reason: string | null;

  account: {
    username: string;
    email: string;
    lastSignIn: string | null;
  } | null;

  invitation: {
    expiresAt: string;
  } | null;
}

const STATUS: Record<
  PortalStatus,
  {
    label: string;
    color: string;
    icon: typeof CheckCircle2;
  }
> = {
  ACTIVE: {
    label: "Active",
    color:
      "bg-emerald-50 text-emerald-700",
    icon: CheckCircle2,
  },
  INVITED: {
    label: "Invited",
    color:
      "bg-blue-50 text-blue-700",
    icon: Mail,
  },
  NO_ACCESS: {
    label: "No Access",
    color:
      "bg-slate-100 text-slate-700",
    icon: UserRound,
  },
  DISABLED: {
    label: "Disabled",
    color:
      "bg-amber-50 text-amber-800",
    icon: ShieldOff,
  },
  NOT_ELIGIBLE: {
    label: "Not Eligible",
    color:
      "bg-red-50 text-red-700",
    icon: UserX,
  },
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

function unwrap(
  value: unknown,
): unknown {
  if (
    isRecord(value) &&
    value.success === true &&
    "data" in value
  ) {
    return value.data;
  }

  return value;
}

function dateLabel(
  value: string | null,
): string {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat(
    "en-AE",
    {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Dubai",
    },
  ).format(date);
}

function Field({
  label,
  value,
}: {
  label: string;
  value: string | null;
}) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-500">
        {label}
      </dt>

      <dd className="mt-1 break-words text-sm font-semibold text-slate-900">
        {value || "—"}
      </dd>
    </div>
  );
}

export default function PortalAccessPage() {
  const params = useParams();

  const employeeId =
    typeof params.employeeId === "string"
      ? params.employeeId
      : "";

  const [data, setData] =
    useState<PortalAccessData | null>(
      null,
    );

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [revision, setRevision] =
    useState(0);

  useEffect(() => {
    if (!employeeId) {
      setLoading(false);
      setError(
        "Invalid employee reference.",
      );
      return;
    }

    const controller =
      new AbortController();

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(
          `/api/workforce/employees/${encodeURIComponent(
            employeeId,
          )}/portal-access`,
          {
            method: "GET",
            credentials: "same-origin",
            cache: "no-store",
            signal: controller.signal,
          },
        );

        const raw: unknown =
          await response.json().catch(
            () => null,
          );

        if (controller.signal.aborted) {
          return;
        }

        if (!response.ok) {
          if (response.status === 403) {
            throw new Error(
              "You do not have permission to manage employee portal access.",
            );
          }

          if (response.status === 404) {
            throw new Error(
              "Employee not found or outside your permitted organization.",
            );
          }

          throw new Error(
            isRecord(raw) &&
            typeof raw.message === "string"
              ? raw.message
              : "Unable to load portal access.",
          );
        }

        const result = unwrap(raw);

        if (
          !isRecord(result) ||
          !isRecord(result.employee) ||
          typeof result.status !==
            "string" ||
          !Object.prototype.hasOwnProperty.call(
            STATUS,
            result.status,
          )
        ) {
          throw new Error(
            "Portal access returned an incomplete response.",
          );
        }

        setData(
          result as unknown as PortalAccessData,
        );
      } catch (cause) {
        if (controller.signal.aborted) {
          return;
        }

        setData(null);
        setError(
          cause instanceof Error
            ? cause.message
            : "Unable to load portal access.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => controller.abort();
  }, [employeeId, revision]);

  const detailUrl =
    `/app/employees/${encodeURIComponent(
      employeeId,
    )}`;

  const config = data
    ? STATUS[data.status]
    : null;

  const StatusIcon =
    config?.icon ?? UserRound;

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href={detailUrl}
            className="inline-flex min-h-10 items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft className="size-4" />
            Back to Employee
          </Link>

          <h1 className="mt-2 text-xl font-bold text-slate-900">
            Portal Access
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Employee Self-Service account
            and invitation status.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setRevision(
              (current) => current + 1,
            )
          }
          disabled={loading}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 disabled:opacity-50"
        >
          <RefreshCw className="size-4" />
          Refresh
        </button>
      </div>

      {loading ? (
        <div
          role="status"
          className="space-y-4"
        >
          <div className="h-44 animate-pulse rounded-xl bg-slate-100" />
          <div className="h-52 animate-pulse rounded-xl bg-slate-100" />
        </div>
      ) : error || !data ? (
        <div
          role="alert"
          className="rounded-xl border border-red-100 bg-white p-8 text-center"
        >
          <AlertCircle className="mx-auto size-8 text-red-500" />

          <h2 className="mt-3 font-bold text-slate-900">
            Portal Access Unavailable
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            {error ||
              "Unable to load the employee."}
          </p>
        </div>
      ) : (
        <>
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                  <UserRound className="size-7" />
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {data.employee.fullName}
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    {data.employee.employeeCode}
                  </p>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${config!.color}`}
              >
                <StatusIcon className="size-4" />
                {config!.label}
              </span>
            </div>

            {data.reason && (
              <p className="mt-5 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                {data.reason}
              </p>
            )}

            <dl className="mt-5 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
              <Field
                label="Work Email"
                value={
                  data.employee.workEmail
                }
              />

              <Field
                label="Portal Username"
                value={
                  data.account?.username ??
                  null
                }
              />

              <Field
                label="Portal Account Email"
                value={
                  data.account?.email ??
                  null
                }
              />

              <Field
                label="Last Sign-in"
                value={dateLabel(
                  data.account?.lastSignIn ??
                    null,
                )}
              />
            </dl>
          </section>

          {data.status === "INVITED" &&
            data.invitation && (
              <section className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/50 p-5">
                <Clock3 className="mt-0.5 size-5 shrink-0 text-blue-600" />

                <div>
                  <h3 className="text-sm font-bold text-blue-900">
                    Invitation Pending
                  </h3>

                  <p className="mt-2 text-sm text-blue-800">
                    Invitation expires on{" "}
                    {dateLabel(
                      data.invitation.expiresAt,
                    )}.
                  </p>
                </div>
              </section>
            )}
        </>
      )}
    </div>
  );
}
