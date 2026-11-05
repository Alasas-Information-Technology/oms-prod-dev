"use client";

import React, { useState, useEffect } from "react";
import {
  CheckCircle2,
  XCircle,
  Undo2,
  UserCheck,
  MessageSquare,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MyTaskInfo, DecisionAction } from "@/lib/approval/types";
import { submitDecision, submitBulkDecision, TaskConflictError } from "@/lib/approval/api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export interface MultiLineApprovalItem {
  taskId: string;
  lineId?: string;
  title: string;
  subtitle?: string;
  amountMinor?: number;
}

interface DecisionPanelProps {
  myTask: MyTaskInfo;
  multiLines?: MultiLineApprovalItem[];
  autoFocusComment?: boolean;
  onDecisionComplete?: () => void;
  onConflictReload?: () => void;
  className?: string;
  variant?: "inline" | "sticky" | "card";
}

export function DecisionPanel({
  myTask,
  multiLines,
  autoFocusComment = false,
  onDecisionComplete,
  onConflictReload,
  className,
  variant = "inline",
}: DecisionPanelProps) {
  const [comment, setComment] = useState("");
  const [selectedAction, setSelectedAction] = useState<DecisionAction | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rejectConfirmOpen, setRejectConfirmOpen] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);

  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>(() => {
    if (multiLines && multiLines.length > 0) {
      return multiLines.map((m) => m.taskId);
    }
    return [myTask.taskId];
  });

  useEffect(() => {
    if (multiLines && multiLines.length > 0) {
      setSelectedTaskIds(multiLines.map((m) => m.taskId));
    } else {
      setSelectedTaskIds([myTask.taskId]);
    }
  }, [multiLines, myTask.taskId]);

  useEffect(() => {
    if (autoFocusComment) {
      const el = document.getElementById("approval-comment-textarea");
      if (el) {
        (el as HTMLElement).focus();
      }
    }
  }, [autoFocusComment]);

  const allowedActions = myTask.allowedActions || ["APPROVE", "REJECT", "SEND_BACK"];
  const commentRequiredActions = myTask.commentRequired || ["REJECT", "SEND_BACK"];

  const handleActionClick = (action: DecisionAction) => {
    setCommentError(null);
    setSelectedAction(action);

    if (action === "REJECT") {
      setRejectConfirmOpen(true);
      return;
    }

    // If comment is required and empty, highlight comment box
    if (commentRequiredActions.includes(action) && !comment.trim()) {
      setCommentError(`A comment is required when choosing "${action}".`);
      return;
    }

    executeDecision(action);
  };

  const executeDecision = async (action: DecisionAction) => {
    if (commentRequiredActions.includes(action) && !comment.trim()) {
      setCommentError(`A justification comment is required for this action.`);
      return;
    }

    setIsSubmitting(true);
    setCommentError(null);

    try {
      if (action === "APPROVE" && selectedTaskIds.length > 1) {
        const res = await submitBulkDecision({
          taskIds: selectedTaskIds,
          action: "APPROVE",
          comment: comment.trim() || undefined,
        });

        const results = Array.isArray(res) ? res : (res as any)?.results || [];
        const okCount = results.filter((r: any) => r.status === "OK" || r.result === "OK").length;
        toast.success(`Approved ${okCount || selectedTaskIds.length} line(s) successfully.`);
      } else {
        await submitDecision(myTask.taskId, {
          action,
          comment: comment.trim() || null,
          expectedVersion: myTask.version,
        });

        toast.success(
          action === "APPROVE"
            ? "Successfully approved!"
            : action === "REJECT"
              ? "Request declined."
              : action === "SEND_BACK"
                ? "Sent back for revision."
                : `Action "${action}" recorded.`,
        );
      }

      setComment("");
      setSelectedAction(null);
      setRejectConfirmOpen(false);
      onDecisionComplete?.();
    } catch (err: any) {
      if (err instanceof TaskConflictError || err?.response?.status === 409) {
        toast.error("Task changed: another approver or event updated this task. Reloading fresh state...");
        onConflictReload?.();
      } else {
        const errorMsg =
          err?.response?.data?.message || err?.message || "Failed to submit decision.";
        toast.error(errorMsg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const isMultiLine = multiLines && multiLines.length > 1;

  return (
    <>
      <div
        className={cn(
          "bg-card text-card-foreground border border-border rounded-lg p-4 sm:p-5 shadow-sm space-y-4",
          variant === "sticky" &&
          "sticky bottom-4 z-20 shadow-xl border-primary/20 bg-background/95 backdrop-blur-md",
          className,
        )}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
          <div>
            <h3 className="text-sm font-bold text-foreground tracking-tight">
              Reviewer Decision Panel
            </h3>
            <p className="text-xs text-muted-foreground">
              Please review the requisition details and submit your formal mandate decision.
            </p>
          </div>

          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-muted text-muted-foreground w-fit">
            Task Version {myTask.version}
          </span>
        </div>

        {/* Multi-line selection when multiple lines require decision */}
        {isMultiLine && (
          <div className="rounded-lg border border-border/80 bg-muted/20 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground">
                Multiple lines require your decision ({multiLines.length} lines)
              </span>
              <button
                type="button"
                onClick={() => {
                  if (selectedTaskIds.length === multiLines.length) {
                    setSelectedTaskIds([myTask.taskId]);
                  } else {
                    setSelectedTaskIds(multiLines.map((m) => m.taskId));
                  }
                }}
                className="text-[11px] text-primary hover:underline font-semibold cursor-pointer"
              >
                {selectedTaskIds.length === multiLines.length ? "Deselect other lines" : "Select all lines"}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
              {multiLines.map((l) => {
                const isChecked = selectedTaskIds.includes(l.taskId);
                return (
                  <label
                    key={l.taskId}
                    className={cn(
                      "flex items-center gap-2.5 p-2 rounded-md border text-xs cursor-pointer transition-all",
                      isChecked
                        ? "bg-primary/5 border-primary/40 text-foreground font-medium"
                        : "bg-card dark:bg-background border-border/60 text-muted-foreground hover:border-border",
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {
                        if (isChecked) {
                          if (selectedTaskIds.length > 1) {
                            setSelectedTaskIds(selectedTaskIds.filter((id) => id !== l.taskId));
                          }
                        } else {
                          setSelectedTaskIds([...selectedTaskIds, l.taskId]);
                        }
                      }}
                      className="rounded border-border text-primary focus:ring-primary h-4 w-4"
                    />
                    <span className="truncate flex-1 font-medium">{l.title}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* Comment Input */}
        <div className="space-y-1.5">
          <label
            htmlFor="approval-comment-textarea"
            className="text-xs font-semibold text-foreground flex items-center justify-between"
          >
            <span>Decision Comments / Notes</span>
            <span className="text-[11px] font-normal text-muted-foreground">
              {commentRequiredActions.some((a) => allowedActions.includes(a))
                ? "(Required for Send Back or Decline)"
                : "(Optional)"}
            </span>
          </label>
          <Textarea
            id="approval-comment-textarea"
            data-testid="approval-comment-textarea"
            placeholder="Provide context, justification, or directives for this approval decision..."
            value={comment}
            onChange={(e) => {
              setComment(e.target.value);
              if (commentError) setCommentError(null);
            }}
            className={cn(
              "text-xs min-h-[80px] resize-y rounded-md focus-visible:ring-2 focus-visible:ring-primary",
              commentError && "border-destructive ring-1 ring-destructive",
            )}
            disabled={isSubmitting}
          />
          {commentError && (
            <p className="text-xs text-destructive font-medium flex items-center gap-1 mt-1">
              <AlertTriangle className="h-3.5 w-3.5" />
              {commentError}
            </p>
          )}
        </div>

        {/* Action Buttons (at least 44px for accessibility / touch targets) */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          {allowedActions.includes("APPROVE") && (
            <Button
              type="button"
              variant="default"
              onClick={() => handleActionClick("APPROVE")}
              disabled={isSubmitting || selectedTaskIds.length === 0}
              className="min-h-[44px] min-w-[120px] px-5 py-2.5 font-semibold text-xs rounded-md bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              {isSubmitting && selectedAction === "APPROVE" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              <span>
                {selectedTaskIds.length > 1
                  ? `Approve selected (${selectedTaskIds.length})`
                  : "Approve"}
              </span>
            </Button>
          )}

          {allowedActions.includes("SEND_BACK") && (
            <Button
              type="button"
              variant="outline"
              onClick={() => handleActionClick("SEND_BACK")}
              disabled={isSubmitting}
              className="min-h-[44px] min-w-[120px] px-4 py-2.5 font-semibold text-xs rounded-md border-amber-500/40 hover:bg-amber-500/10 text-amber-700 dark:text-amber-300 flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              {isSubmitting && selectedAction === "SEND_BACK" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Undo2 className="h-4 w-4" />
              )}
              <span>Send Back</span>
            </Button>
          )}

          {allowedActions.includes("REJECT") && (
            <Button
              type="button"
              variant="destructive"
              onClick={() => handleActionClick("REJECT")}
              disabled={isSubmitting}
              className="min-h-[44px] min-w-[110px] px-4 py-2.5 font-semibold text-xs rounded-md flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              <XCircle className="h-4 w-4" />
              <span>Decline</span>
            </Button>
          )}

          {allowedActions.includes("COMMENT") && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => handleActionClick("COMMENT")}
              disabled={isSubmitting || !comment.trim()}
              className="min-h-[44px] px-4 py-2.5 font-semibold text-xs rounded-md flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              <MessageSquare className="h-4 w-4" />
              <span>Post Comment</span>
            </Button>
          )}
        </div>
      </div>

      {/* Confirmation Dialog for Reject / Decline */}
      <Dialog open={rejectConfirmOpen} onOpenChange={setRejectConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Confirm Requisition Decline
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground pt-1.5">
              Declining this requisition will immediately terminate the approval process, mark the requisition line as <strong>DECLINED</strong>, and unallocate any provisionally reserved budget. This action cannot be reversed.
            </DialogDescription>
          </DialogHeader>

          <div className="py-2">
            <label className="text-xs font-semibold text-foreground block mb-1.5">
              Decline Reason / Justification <span className="text-destructive">*</span>
            </label>
            <Textarea
              placeholder="State the formal rationale for declining this request..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="text-xs min-h-[90px]"
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRejectConfirmOpen(false)}
              disabled={isSubmitting}
              className="min-h-[44px] px-4 text-xs font-medium cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => executeDecision("REJECT")}
              disabled={isSubmitting || !comment.trim()}
              className="min-h-[44px] px-4 text-xs font-semibold cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
              ) : null}
              Confirm Decline
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
