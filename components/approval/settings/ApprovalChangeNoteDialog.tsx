"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle, CheckCircle2, RefreshCw } from "lucide-react";

interface ApprovalChangeNoteDialogProps {
  isOpen: boolean;
  onClose: () => void;
  targetVersionNo: number;
  isPublishing?: boolean;
  conflictError?: string | null;
  onReloadLatest?: () => void;
  onConfirmPublish: (changeNote: string) => Promise<void>;
}

export function ApprovalChangeNoteDialog({
  isOpen,
  onClose,
  targetVersionNo,
  isPublishing = false,
  conflictError = null,
  onReloadLatest,
  onConfirmPublish,
}: ApprovalChangeNoteDialogProps) {
  const [changeNote, setChangeNote] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const charCount = changeNote.trim().length;
  const isValidLength = charCount >= 3 && charCount <= 300;

  const handlePublish = async () => {
    if (charCount < 3) {
      setValidationError("Change note must be at least 3 characters describing this revision.");
      return;
    }
    if (charCount > 300) {
      setValidationError("Change note cannot exceed 300 characters.");
      return;
    }
    setValidationError(null);
    await onConfirmPublish(changeNote.trim());
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isPublishing && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold flex items-center gap-2 text-foreground">
            <CheckCircle2 className="size-5 text-primary" />
            Publish Version {targetVersionNo}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            A new version will be published and immediately activated for new requisition line submissions.
            Active workflows in progress remain strictly pinned to their original version.
          </DialogDescription>
        </DialogHeader>

        {conflictError ? (
          <div className="py-2 space-y-4">
            <Alert variant="destructive" className="border-danger/30 bg-danger/10">
              <AlertTriangle className="size-4 text-danger" />
              <AlertTitle className="font-semibold text-danger">Concurrency Conflict (409 VERSION_CHANGED)</AlertTitle>
              <AlertDescription className="text-sm text-foreground/90 mt-1">
                {conflictError}
              </AlertDescription>
            </Alert>
            <p className="text-xs text-muted-foreground">
              Another administrator published an update while you were editing. Reloading will refresh the form to the latest active version.
            </p>
          </div>
        ) : (
          <div className="py-2 space-y-3">
            <div>
              <label htmlFor="change-note-input" className="block text-sm font-semibold text-foreground mb-1">
                Audit Change Note <span className="text-danger">*</span>
              </label>
              <p className="text-xs text-muted-foreground mb-2">
                Explain the rationale behind this workflow configuration update for the audit log (3–300 characters).
              </p>
              <Textarea
                id="change-note-input"
                placeholder="e.g., Increased Section Head SLA to 48h and enabled reminder alerts for overdue tasks."
                value={changeNote}
                onChange={(e) => {
                  setChangeNote(e.target.value);
                  if (validationError && e.target.value.trim().length >= 3) {
                    setValidationError(null);
                  }
                }}
                disabled={isPublishing}
                rows={4}
                className="resize-none min-h-[100px] border-border text-sm focus-visible:ring-primary"
              />
              <div className="flex items-center justify-between mt-1 text-xs text-muted-foreground">
                <span className={validationError ? "text-danger font-medium" : ""}>
                  {validationError || "Min 3 characters required"}
                </span>
                <span className={charCount > 300 ? "text-danger font-bold" : ""}>
                  {charCount}/300
                </span>
              </div>
            </div>
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          {conflictError ? (
            <Button
              type="button"
              variant="default"
              onClick={onReloadLatest}
              className="min-h-[44px] cursor-pointer"
            >
              <RefreshCw className="size-4 mr-1.5" />
              Reload Latest Version
            </Button>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={isPublishing}
                className="min-h-[44px] cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="default"
                onClick={handlePublish}
                disabled={!isValidLength || isPublishing}
                className="min-h-[44px] px-5 font-semibold cursor-pointer bg-primary text-primary-foreground hover:bg-primary-dark"
              >
                {isPublishing ? (
                  <>
                    <RefreshCw className="size-4 mr-2 animate-spin" />
                    Publishing...
                  </>
                ) : (
                  <>Publish Version {targetVersionNo}</>
                )}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
