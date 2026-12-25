"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { v4 as uuid } from "uuid";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import type { BulkDecisionTaskResult, HubInstanceRow } from "@/lib/approval/types";
import { submitBulkDecision } from "@/lib/approval/api";
import { emitFestivalApproveBurst } from "@/lib/festival/types";
import { approvalRowHref, canBulkApprove } from "./approval-row";

interface HubBulkApproveModalProps {
  anchor: HTMLElement;
  onClose: () => void;
  selectedItems: HubInstanceRow[];
  onResults: () => void;
  onRestoreFocus: () => void;
}

const outcomes = {
  OK: "Approved",
  TASK_CHANGED: "Changed since selection",
  NOT_ALLOWED: "Could not approve",
} satisfies Record<BulkDecisionTaskResult["status"], string>;

function formatMinorUnits(amountMinor: number, currency: string) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amountMinor / 100);
}

export function HubBulkApproveModal({ anchor, onClose, selectedItems, onResults, onRestoreFocus }: HubBulkApproveModalProps) {
  const [comment, setComment] = useState("");
  const [results, setResults] = useState<BulkDecisionTaskResult[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(false);
  const [attemptKey, setAttemptKey] = useState<string | null>(null);
  const submitting = useRef(false);

  const items = selectedItems.filter(canBulkApprove);
  const resultsByTask = new Map(results.map(result => [result.taskId, result.status]));
  const pendingIds = items.flatMap(({ myTask }) => myTask && !resultsByTask.has(myTask.taskId) ? [myTask.taskId] : []);
  const confirmed = items.length - pendingIds.length;
  const approved = results.filter(result => result.status === "OK").length;
  const attempted = attemptKey !== null;
  const canSubmit = pendingIds.length > 0 && pendingIds.length <= 25;
  const totals = new Map<string, number>();
  for (const item of items) {
    if (item.amountMinor == null) continue;
    const currency = item.currency || "AED";
    totals.set(currency, (totals.get(currency) ?? 0) + item.amountMinor);
  }

  async function handleSubmit() {
    if (submitting.current || !canSubmit) return;
    submitting.current = true;
    const key = attemptKey ?? uuid();
    setAttemptKey(key);
    setIsSubmitting(true);
    setError(false);
    try {
      const response = await submitBulkDecision(
        { taskIds: pendingIds, action: "APPROVE", comment: comment.trim() || undefined },
        key,
      );
      const submitted = new Set(pendingIds);
      const received = response.results.filter(result => submitted.delete(result.taskId));
      setResults(previous => [...previous, ...received]);
      setError(submitted.size > 0);
      if (received.some(result => result.status === "OK")) emitFestivalApproveBurst();
      onResults();
    } catch {
      setError(true);
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <AlertDialog anchor={anchor} open onOpenChange={(open) => !open && !isSubmitting && onClose()}>
      <AlertDialogContent
        className="max-h-[min(90dvh,48rem)] overflow-y-auto sm:w-[min(32rem,calc(100vw-2rem))]"
        onCloseAutoFocus={(event) => {
          if (anchor.isConnected) return;
          event.preventDefault();
          onRestoreFocus();
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{attempted ? "Batch approval results" : `Approve ${items.length} selected tasks`}</AlertDialogTitle>
          <AlertDialogDescription>
            {attempted
              ? "Review the outcome for each task below."
              : "Each task is decided separately. You’ll see which approvals succeeded and which need another look."}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {attempted && (
          <p role="status" className="text-sm font-medium">
            {isSubmitting ? "Submitting approvals…" : `${approved} approved · ${confirmed - approved} need review · ${pendingIds.length} unconfirmed`}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-foreground">
            Some outcomes couldn’t be confirmed. Retry unconfirmed tasks to recover their results.
          </p>
        )}

        <ul className="divide-y divide-border rounded-lg border border-border">
          {items.map(item => {
            const status = resultsByTask.get(item.myTask!.taskId);
            const reviewLabel = item.subjectType === "REQUISITION_LINE" ? "Review line" : "Review request";
            return (
              <li key={item.instanceId} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-3 py-2.5 text-sm">
                <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  <p className="font-semibold">{item.title}</p>
                  <p className="text-xs text-muted-foreground">{item.requester.name}{item.subtitle && ` · ${item.subtitle}`}</p>
                  {status && status !== "OK" && (
                    <Link href={approvalRowHref(item)} aria-label={`${reviewLabel} · ${item.title}`} className="mt-1 inline-flex min-h-8 items-center font-medium underline underline-offset-4">
                      {reviewLabel}
                    </Link>
                  )}
                </div>
                <div className="text-right text-xs">
                  {item.amountMinor != null && <p className="font-medium tabular-nums">{formatMinorUnits(item.amountMinor, item.currency || "AED")}</p>}
                  {attempted && <p className="mt-1 font-semibold">{status ? outcomes[status] : isSubmitting ? "Submitting" : "Unconfirmed"}</p>}
                </div>
              </li>
            );
          })}
        </ul>

        {!attempted && totals.size > 0 && (
          <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm">
            <span className="text-muted-foreground">Total commitment</span>
            <strong className="tabular-nums">{[...totals].map(([currency, amount]) => formatMinorUnits(amount, currency)).join(" · ")}</strong>
          </div>
        )}

        {!attempted && (
          <div className="space-y-2">
            <Label htmlFor="bulk-comment">Approval comment <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <Textarea id="bulk-comment" value={comment} onChange={(event) => setComment(event.target.value)} maxLength={1000} rows={3} />
            <p className="text-xs text-muted-foreground">Applies to each task in this batch.</p>
          </div>
        )}

        <AlertDialogFooter>
          <Button data-confirm-cancel="" type="button" size="lg" variant="outline" onClick={onClose} disabled={isSubmitting}>
            {attempted ? "Close" : "Cancel"}
          </Button>
          {canSubmit && (
            <Button
              type="button"
              size="lg"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="text-secondary-foreground dark:text-primary-foreground"
            >
              {isSubmitting ? "Approving…" : attempted ? `Retry unconfirmed (${pendingIds.length})` : `Approve ${items.length} tasks`}
            </Button>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
