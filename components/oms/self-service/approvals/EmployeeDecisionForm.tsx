
"use client";

import {
  useState,
  type FormEvent,
} from "react";

import {
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";

import type {
  DecisionAction,
  InstanceReadResponse,
} from "@/lib/approval/types";

import {
  EmployeeApprovalApiError,
  newDecisionKey,
  submitEmployeeApprovalDecision,
} from "@/lib/self-service/approvals/api";

import {
  approvalActionLabel,
  friendlyApprovalError,
} from "@/lib/self-service/approvals/display";

const SUPPORTED_ACTIONS:
  DecisionAction[] = [
    "APPROVE",
    "REJECT",
    "SEND_BACK",
    "COMMENT",
  ];

export function EmployeeDecisionForm({
  instance,
  onSubmitted,
  onConflict,
}: {
  instance: InstanceReadResponse;
  onSubmitted: (
    updated: InstanceReadResponse,
  ) => void;
  onConflict: () => void;
}) {
  const [action, setAction] =
    useState<DecisionAction | "">("");

  const [comment, setComment] =
    useState("");

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const task = instance.myTask;

  if (!task) {
    return (
      <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
        No pending task is assigned to you
        for this approval.
      </p>
    );
  }

  const actions = SUPPORTED_ACTIONS.filter(
    (candidate) =>
      task.allowedActions.includes(
        candidate,
      ),
  );

  const chosen =
    actions.includes(
      action as DecisionAction,
    )
      ? action
      : "";

  const commentRequired =
    chosen !== "" &&
    (task.commentRequired ?? []).includes(
      chosen,
    );

  async function submit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (
      submitting ||
      !chosen
    ) {
      return;
    }

    if (
      commentRequired &&
      !comment.trim()
    ) {
      setError(
        "A comment is required for this action.",
      );
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const result =
        await submitEmployeeApprovalDecision(
          task!.taskId,
          {
            action:
              chosen as DecisionAction,
            comment:
              comment.trim() || null,
            expectedVersion:
              task!.version,
          },
          newDecisionKey(),
        );

      setComment("");
      setAction("");
      onSubmitted(result);
    } catch (cause) {
      if (
        cause instanceof EmployeeApprovalApiError &&
        cause.status === 409
      ) {
        setError(
          "This task has changed. Reload the latest approval before acting again.",
        );
        onConflict();
      } else {
        setError(
          friendlyApprovalError(cause),
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (!actions.length) {
    return (
      <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
        There are no available decision actions
        on your current task.
      </p>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        void submit(event);
      }}
      className="space-y-4"
    >
      <h3 className="text-sm font-bold text-slate-900">
        Your Decision
      </h3>

      <div className="flex flex-wrap gap-2">
        {actions.map((candidate) => (
          <button
            key={candidate}
            type="button"
            disabled={submitting}
            aria-pressed={
              chosen === candidate
            }
            onClick={() => {
              setAction(candidate);
              setError(null);
            }}
            className={
              chosen === candidate
                ? "min-h-10 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white"
                : "min-h-10 rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-700"
            }
          >
            {approvalActionLabel(candidate)}
          </button>
        ))}
      </div>

      <label className="block space-y-2">
        <span className="text-sm font-semibold text-slate-700">
          Comment{" "}
          {commentRequired
            ? "(required)"
            : "(optional)"}
        </span>

        <textarea
          rows={3}
          maxLength={2000}
          value={comment}
          disabled={submitting}
          onChange={(event) =>
            setComment(
              event.target.value,
            )
          }
          placeholder="Add a comment about your decision..."
          className="w-full resize-y rounded-lg border border-slate-200 p-3 text-sm outline-none focus:border-blue-500"
        />
      </label>

      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      )}

      {chosen && (
        <p className="rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">
          You are about to{" "}
          <strong>
            {approvalActionLabel(
              chosen,
            ).toLowerCase()}
          </strong>{" "}
          this approval task.
          The decision will be recorded by OMS.
        </p>
      )}

      <button
        type="submit"
        disabled={
          submitting ||
          !chosen ||
          (commentRequired && !comment.trim())
        }
        className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-bold text-white disabled:opacity-40"
      >
        {submitting ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <CheckCircle2 className="size-4" />
        )}

        {submitting
          ? "Submitting..."
          : chosen
            ? `Confirm ${approvalActionLabel(chosen)}`
            : "Select a Decision"}
      </button>
    </form>
  );
}
