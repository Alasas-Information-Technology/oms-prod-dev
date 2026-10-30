
"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ClipboardCheck,
  RefreshCw,
  Clock3,
} from "lucide-react";

import { PageBarBreadcrumbs } from
  "@/components/ui/layouts/page-bar-context";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { DecisionPanel } from
  "@/components/approval/DecisionPanel";

import {
  getInbox,
  getInstance,
} from "@/lib/approval/api";

import type {
  InboxItem,
  InboxResponse,
  InstanceReadResponse,
} from "@/lib/approval/types";

type View = "pending" | "decided" | "requested";

const views: Array<{ key: View; label: string }> = [
  { key: "pending", label: "Needs My Action" },
  { key: "decided", label: "My Decisions" },
  { key: "requested", label: "Raised by Me" },
];

function displayDate(value?: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
}

function errorMessage(error: unknown) {
  if (
    error &&
    typeof error === "object" &&
    "response" in error
  ) {
    const response = (
      error as {
        response?: {
          data?: {
            message?: string;
            error?: { message?: string };
          };
        };
      }
    ).response;

    const message =
      response?.data?.error?.message ??
      response?.data?.message;

    if (message) return message;
  }

  return error instanceof Error
    ? error.message
    : "Unable to load Leave Approvals.";
}

export function LeaveApprovalsWorkspace() {
  const [view, setView] =
    React.useState<View>("pending");

  const [inbox, setInbox] =
    React.useState<InboxResponse | null>(null);

  const [loading, setLoading] =
    React.useState(true);

  const [error, setError] =
    React.useState("");

  const [revision, setRevision] =
    React.useState(0);

  const [selected, setSelected] =
    React.useState<InboxItem | null>(null);

  const [details, setDetails] =
    React.useState<InstanceReadResponse | null>(null);

  const [detailsLoading, setDetailsLoading] =
    React.useState(false);

  const [detailsError, setDetailsError] =
    React.useState("");

  React.useEffect(() => {
    let alive = true;

    setLoading(true);
    setError("");

    getInbox({
      view,
      subjectType: "LEAVE_REQUEST",
      page: 1,
      pageSize: 20,
    })
      .then(result => {
        if (alive) setInbox(result);
      })
      .catch(cause => {
        if (alive) {
          setError(errorMessage(cause));
          setInbox(null);
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [view, revision]);

  async function openTask(item: InboxItem) {
    setSelected(item);
    setDetails(null);
    setDetailsError("");
    setDetailsLoading(true);

    try {
      const result = await getInstance(item.instanceId);
      setDetails(result);
    } catch (cause) {
      setDetailsError(errorMessage(cause));
    } finally {
      setDetailsLoading(false);
    }
  }

  function completed() {
    setSelected(null);
    setDetails(null);
    setRevision(n => n + 1);
  }

  const items = inbox?.items ?? [];

  return (
    <div className="min-h-full bg-[#fafafa] pb-12">
      <PageBarBreadcrumbs
        crumbs={[
          { label: "Leave", href: "/app/leave" },
          { label: "Leave Approval", isCurrent: true },
        ]}
      />

      <div className="mx-auto max-w-[1550px] space-y-6 px-5 py-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/app/leave"
              className="mb-2 inline-flex items-center gap-2 text-sm text-slate-500"
            >
              <ArrowLeft className="size-4" />
              Back to Leave
            </Link>

            <h1 className="flex items-center gap-3 text-2xl font-bold text-[#252d55]">
              <ClipboardCheck className="size-7" />
              Leave Approval
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Review approval tasks visible to your authenticated account.
            </p>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => setRevision(n => n + 1)}
            className="inline-flex items-center gap-2 rounded-lg border bg-white px-4 py-2 text-sm"
          >
            <RefreshCw className="size-4" />
            Refresh
          </button>
        </header>

        <div className="flex flex-wrap gap-2 border-b pb-4">
          {views.map(item => (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setView(item.key);
                setInbox(null);
              }}
              className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${
                view === item.key
                  ? "bg-[#252d55] text-white"
                  : "border bg-white text-slate-600"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <section className="rounded-xl border bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
            <div>
              <h2 className="font-semibold text-[#252d55]">
                {views.find(item => item.key === view)?.label}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Only Approval Engine tasks with subject type LEAVE_REQUEST.
              </p>
            </div>

            <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium">
              {inbox?.total ?? "—"} tasks
            </span>
          </div>

          {loading && (
            <p role="status" className="py-10 text-sm text-slate-500">
              Loading approval tasks...
            </p>
          )}

          {!loading && error && (
            <p role="alert" className="py-8 text-sm text-red-600">
              {error}
            </p>
          )}

          {!loading && !error && items.length === 0 && (
            <div className="py-14 text-center">
              <ClipboardCheck className="mx-auto size-10 text-slate-400" />
              <h3 className="mt-4 font-semibold">
                No Leave Approval tasks
              </h3>

              <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-500">
                No matching tasks are available in the Approval Engine.
                New Leave approvals will appear after employee requests
                are submitted through the real Leave Request workflow.
              </p>
            </div>
          )}

          {!loading && !error && items.length > 0 && (
            <div className="grid gap-4 pt-5 lg:grid-cols-2">
              {items.map(item => (
                <article
                  key={item.taskId}
                  className="rounded-xl border p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-[#252d55]">
                        {item.summary?.title || "Leave Request"}
                      </h3>
                      <p className="mt-1 text-sm text-slate-500">
                        {item.summary?.subtitle || item.stepName}
                      </p>
                    </div>

                    <span className="rounded-lg bg-amber-50 px-3 py-1 text-xs text-amber-700">
                      {item.stepName}
                    </span>
                  </div>

                  <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-slate-500">Requester</p>
                      <p className="mt-1 font-medium">
                        {item.requester?.name ?? "—"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Assigned</p>
                      <p className="mt-1 font-medium">
                        {displayDate(item.assignedAt)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Due Date</p>
                      <p className="mt-1 font-medium">
                        {displayDate(item.dueAt)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Allowed Actions</p>
                      <p className="mt-1 font-medium">
                        {item.allowedActions.join(", ") || "View"}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void openTask(item)}
                    className="mt-5 w-full rounded-lg bg-[#252d55] px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    Review Request
                  </button>
                </article>
              ))}
            </div>
          )}

          {!loading &&
            !error &&
            inbox &&
            inbox.total > items.length && (
              <div className="mt-5 border-t pt-4 text-sm text-slate-500">
                Showing {items.length} of {inbox.total} tasks.
                Additional tasks are available in the Approvals Hub.
              </div>
            )}
        </section>

        <p className="text-xs text-slate-500">
          Approval decisions must be linked to the Leave Request service
          before they can finalize leave balances or payroll outcomes.
        </p>
      </div>

      <Dialog
        open={selected !== null}
        onOpenChange={open => {
          if (!open) {
            setSelected(null);
            setDetails(null);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {selected?.summary?.title ?? "Leave Request"}
            </DialogTitle>

            <DialogDescription>
              Review the approval instance and its permitted actions.
            </DialogDescription>
          </DialogHeader>

          {detailsLoading && (
            <p role="status" className="py-8 text-sm text-slate-500">
              Loading approval details...
            </p>
          )}

          {detailsError && (
            <p role="alert" className="text-sm text-red-600">
              {detailsError}
            </p>
          )}

          {details && (
            <div className="space-y-5">
              <div className="grid gap-4 rounded-lg border p-4 text-sm sm:grid-cols-2">
                <div>
                  <span className="text-slate-500">Status: </span>
                  {details.status}
                </div>

                <div>
                  <span className="text-slate-500">Round: </span>
                  {details.round}
                </div>

                <div>
                  <span className="text-slate-500">Requester: </span>
                  {details.requester?.name ?? "—"}
                </div>

                <div>
                  <span className="text-slate-500">Submitted: </span>
                  {displayDate(details.submittedAt)}
                </div>
              </div>

              <section>
                <h3 className="mb-3 font-semibold">Approval Route</h3>

                {details.route.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No approval stages available.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {details.route.map((step, index) => (
                      <div
                        key={`${step.stepKey}-${index}`}
                        className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm"
                      >
                        <span>
                          {step.stage}. {step.name}
                        </span>

                        <span className="font-medium">
                          {step.state}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {details.myTask ? (
                <section>
                  <h3 className="mb-3 font-semibold">My Decision</h3>

                  <DecisionPanel
                    myTask={details.myTask}
                    onDecisionComplete={completed}
                    onConflictReload={() => {
                      if (selected) void openTask(selected);
                    }}
                  />
                </section>
              ) : (
                <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                  No pending decision is assigned to your account.
                </p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
