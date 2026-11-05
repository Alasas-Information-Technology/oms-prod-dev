
"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import Link from "next/link";

import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";

import type {
  InstanceReadResponse,
} from "@/lib/approval/types";

import {
  getEmployeeApprovalInstance,
} from "@/lib/self-service/approvals/api";

import {
  formatApprovalDate,
  friendlyApprovalError,
  readableApprovalStatus,
} from "@/lib/self-service/approvals/display";

import {
  EmployeeDecisionForm,
} from "./EmployeeDecisionForm";

export function EmployeeApprovalDetail({
  instanceId,
}: {
  instanceId: string;
}) {
  const [data, setData] =
    useState<InstanceReadResponse | null>(
      null,
    );

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [success, setSuccess] =
    useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result =
        await getEmployeeApprovalInstance(
          instanceId,
        );

      setData(result);
    } catch (cause) {
      setData(null);
      setError(
        friendlyApprovalError(cause),
      );
    } finally {
      setLoading(false);
    }
  }, [instanceId]);

  useEffect(() => {
    void load();
  }, [load]);

  function handleDecision(
    updated: InstanceReadResponse,
  ) {
    setData(updated);
    setError(null);
    setSuccess(
      "Your decision has been recorded successfully.",
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/app/approvals"
          className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-blue-700"
        >
          <ArrowLeft className="size-4" />
          My Approvals
        </Link>

        <button
          type="button"
          onClick={() => {
            setSuccess(null);
            void load();
          }}
          disabled={loading}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold disabled:opacity-50"
        >
          <RefreshCw className="size-4" />
          Refresh
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 size-5 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700"
        >
          <CheckCircle2 className="size-5" />
          {success}
        </p>
      )}

      {loading ? (
        <div
          role="status"
          className="space-y-3"
        >
          <div className="h-32 animate-pulse rounded-xl bg-slate-100" />
          <div className="h-48 animate-pulse rounded-xl bg-slate-100" />
        </div>
      ) : data ? (
        <>
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
              Employee Approval
            </p>

            <h1 className="mt-2 text-xl font-bold text-slate-900">
              {data.summary?.title ||
                "Approval Details"}
            </h1>

            {data.summary?.subtitle && (
              <p className="mt-2 text-sm text-slate-500">
                {data.summary.subtitle}
              </p>
            )}

            <div className="mt-4 grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
              <p>
                <strong>Status:</strong>{" "}
                {readableApprovalStatus(
                  data.status,
                )}
              </p>

              <p>
                <strong>Round:</strong>{" "}
                {data.round}
              </p>

              <p>
                <strong>Requester:</strong>{" "}
                {data.requester?.name ||
                  "Unavailable"}
              </p>

              <p>
                <strong>Submitted:</strong>{" "}
                {formatApprovalDate(
                  data.submittedAt,
                )}
              </p>
            </div>
          </section>

          {data.myTask && (
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <EmployeeDecisionForm
                key={`${data.myTask.taskId}-${data.myTask.version}`}
                instance={data}
                onSubmitted={handleDecision}
                onConflict={() => {
                  void load();
                }}
              />
            </section>
          )}

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">
              Approval Route
            </h2>

            <div className="mt-4 space-y-3">
              {data.route.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No route information is available.
                </p>
              ) : (
                data.route.map((step, index) => (
                  <div
                    key={`${step.stepKey}-${index}`}
                    className="rounded-lg border border-slate-100 bg-slate-50 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-slate-900">
                        {step.stage}. {step.name}
                      </p>

                      <span className="text-xs font-bold text-blue-700">
                        {readableApprovalStatus(
                          step.state,
                        )}
                      </span>
                    </div>

                    {step.tasks.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {step.tasks.map(
                          (task, taskIndex) => (
                            <p
                              key={taskIndex}
                              className="text-xs text-slate-600"
                            >
                              {task.assignee?.name ||
                                "Assignee"}{" "}
                              —{" "}
                              {readableApprovalStatus(
                                task.status,
                              )}
                            </p>
                          ),
                        )}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">
              Activity Timeline
            </h2>

            <div className="mt-4 space-y-3">
              {data.timeline.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No approval activity recorded.
                </p>
              ) : (
                data.timeline.map(
                  (event, index) => (
                    <div
                      key={`${event.at}-${index}`}
                      className="border-s-2 border-blue-200 ps-4"
                    >
                      <p className="text-sm font-semibold text-slate-800">
                        {event.text ||
                          readableApprovalStatus(
                            event.type,
                          )}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {formatApprovalDate(
                          event.at,
                        )}
                        {event.actor?.name
                          ? ` · ${event.actor.name}`
                          : ""}
                      </p>

                      {event.comment && (
                        <p className="mt-2 text-xs leading-5 text-slate-600">
                          {event.comment}
                        </p>
                      )}
                    </div>
                  ),
                )
              )}
            </div>
          </section>
        </>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          This approval is unavailable to your account.
        </div>
      )}
    </div>
  );
}
