
"use client";

import {
  useEffect,
  useState,
  type FormEvent,
} from "react";

import Link from "next/link";

import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Inbox,
  RefreshCw,
  Search,
} from "lucide-react";

import type {
  InboxCounts,
  InboxItem,
  InboxQueryParams,
  InboxResponse,
} from "@/lib/approval/types";

import {
  getEmployeeInbox,
  getEmployeeInboxCounts,
} from "@/lib/self-service/approvals/api";

import {
  approvalDetailPath,
  formatApprovalDate,
  friendlyApprovalError,
} from "@/lib/self-service/approvals/display";

type InboxView = NonNullable<
  InboxQueryParams["view"]
>;

const VIEWS: Array<{
  value: InboxView;
  label: string;
}> = [
  { value: "pending", label: "Pending" },
  { value: "decided", label: "Decided" },
  { value: "delegated", label: "Delegated" },
  { value: "requested", label: "Requested" },
];

function ApprovalInboxCard({
  item,
}: {
  item: InboxItem;
}) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
            {item.subjectTypeName ||
              item.subjectType}
          </p>

          <h3 className="mt-2 text-base font-bold text-slate-900">
            {item.summary?.title ||
              "Approval Request"}
          </h3>

          {item.summary?.subtitle && (
            <p className="mt-1 text-sm text-slate-500">
              {item.summary.subtitle}
            </p>
          )}
        </div>

        {item.deadline === "RED" && (
          <span className="rounded-md bg-red-50 px-2 py-1 text-xs font-bold text-red-700">
            Overdue
          </span>
        )}
      </div>

      <div className="mt-4 grid gap-2 text-xs text-slate-600 sm:grid-cols-2">
        <p>
          <strong>Step:</strong>{" "}
          {item.stepName}
        </p>

        <p>
          <strong>Requester:</strong>{" "}
          {item.requester?.name ||
            "Unavailable"}
        </p>

        <p>
          <strong>Assigned:</strong>{" "}
          {formatApprovalDate(item.assignedAt)}
        </p>

        <p>
          <strong>Due:</strong>{" "}
          {formatApprovalDate(item.dueAt)}
        </p>
      </div>

      {item.actingFor && (
        <p className="mt-3 rounded-lg bg-blue-50 p-2 text-xs text-blue-800">
          Acting on behalf of{" "}
          <strong>
            {item.actingFor.name}
          </strong>
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <span className="text-xs text-slate-500">
          {item.allowedActions.length > 0
            ? `${item.allowedActions.length} available actions`
            : "View details"}
        </span>

        <Link
          href={approvalDetailPath(
            item.instanceId,
          )}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white"
        >
          Open Approval
          <ArrowRight className="size-4" />
        </Link>
      </div>
    </article>
  );
}

export function EmployeeApprovalInbox() {
  const [view, setView] =
    useState<InboxView>("pending");

  const [page, setPage] =
    useState(1);

  const [searchInput, setSearchInput] =
    useState("");

  const [query, setQuery] =
    useState("");

  const [revision, setRevision] =
    useState(0);

  const [data, setData] =
    useState<InboxResponse | null>(null);

  const [counts, setCounts] =
    useState<InboxCounts | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError(null);

    async function load() {
      try {
        const result =
          await getEmployeeInbox({
            view,
            page,
            pageSize: 10,
            q: query || undefined,
            sort: "due",
          });

        if (!active) return;

        setData(result);

        try {
          const nextCounts =
            await getEmployeeInboxCounts();

          if (active) {
            setCounts(nextCounts);
          }
        } catch {
          if (active) {
            setCounts(null);
          }
        }
      } catch (cause) {
        if (active) {
          setError(
            friendlyApprovalError(cause),
          );
          setData(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [view, page, query, revision]);

  function submitSearch(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setPage(1);
    setQuery(searchInput.trim());
  }

  function selectView(next: InboxView) {
    setView(next);
    setPage(1);
  }

  const pageSize = data?.pageSize || 10;
  const total = data?.total || 0;

  const pageCount = Math.max(
    1,
    Math.ceil(total / pageSize),
  );

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
            Employee Self-Service
          </p>

          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            My Approvals
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Review your assigned tasks using
            the existing OMS approval engine.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setRevision((value) => value + 1)
          }
          disabled={loading}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 disabled:opacity-50"
        >
          <RefreshCw className="size-4" />
          Refresh
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <Inbox className="size-5 text-blue-700" />
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {counts?.pending ?? "—"}
          </p>
          <p className="text-xs text-slate-500">
            Pending
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <Clock3 className="size-5 text-amber-600" />
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {counts?.overdue ?? "—"}
          </p>
          <p className="text-xs text-slate-500">
            Overdue
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <CheckCircle2 className="size-5 text-emerald-600" />
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {counts?.delegated ?? "—"}
          </p>
          <p className="text-xs text-slate-500">
            Delegated
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap gap-2">
          {VIEWS.map((entry) => (
            <button
              key={entry.value}
              type="button"
              aria-pressed={
                view === entry.value
              }
              onClick={() =>
                selectView(entry.value)
              }
              className={
                view === entry.value
                  ? "min-h-10 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white"
                  : "min-h-10 rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-600"
              }
            >
              {entry.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={submitSearch}
          className="mt-4 flex flex-wrap gap-2"
        >
          <input
            type="search"
            aria-label="Search my approvals"
            placeholder="Search approvals..."
            value={searchInput}
            onChange={(event) =>
              setSearchInput(event.target.value)
            }
            className="h-11 min-w-48 flex-1 rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500"
          />

          <button
            type="submit"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white"
          >
            <Search className="size-4" />
            Search
          </button>
        </form>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle className="size-5 shrink-0" />
          {error}
        </div>
      )}

      {loading ? (
        <div
          role="status"
          className="space-y-3"
        >
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-36 animate-pulse rounded-xl bg-slate-100"
            />
          ))}
        </div>
      ) : data?.items.length ? (
        <div className="space-y-3">
          {data.items.map((item) => (
            <ApprovalInboxCard
              key={item.taskId}
              item={item}
            />
          ))}
        </div>
      ) : !error ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white p-8 text-center">
          <Inbox className="mx-auto size-9 text-slate-400" />
          <h2 className="mt-3 text-base font-bold text-slate-900">
            No approvals found
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            There are no matching tasks in this view.
          </p>
        </div>
      ) : null}

      {data && pageCount > 1 && (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3">
          <button
            type="button"
            disabled={loading || page <= 1}
            onClick={() =>
              setPage((value) =>
                Math.max(1, value - 1),
              )
            }
            className="min-h-10 rounded-lg border border-slate-200 px-4 text-sm font-semibold disabled:opacity-40"
          >
            Previous
          </button>

          <span className="text-xs font-semibold text-slate-600">
            Page {page} of {pageCount}
          </span>

          <button
            type="button"
            disabled={
              loading || page >= pageCount
            }
            onClick={() =>
              setPage((value) =>
                value + 1,
              )
            }
            className="min-h-10 rounded-lg border border-slate-200 px-4 text-sm font-semibold disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
