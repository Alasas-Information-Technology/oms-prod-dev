"use client";

import React, { useState, useEffect, useRef } from "react";
import { X, AlertTriangle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Line } from "@/lib/requisition/types";
import { cn } from "@/lib/utils";

export interface LineEditorModalShellProps {
  open: boolean;
  line: Line | null;
  onClose: () => void;
  onSave: (line: Line, addAnother: boolean) => void;
  hasUnsavedChanges?: boolean;
  triggerRef?: React.RefObject<HTMLElement | null>;
  children?: React.ReactNode;
}

export function LineEditorModalShell({
  open,
  line,
  onClose,
  onSave,
  hasUnsavedChanges = false,
  triggerRef,
  children,
}: LineEditorModalShellProps) {
  const [showDiscardBar, setShowDiscardBar] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Reset discard bar when modal opens
  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => {
        setShowDiscardBar(false);
        closeButtonRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [open]);

  // Focus Return on Close
  const handleDismiss = React.useCallback(() => {
    onClose();
    setTimeout(() => {
      triggerRef?.current?.focus();
    }, 50);
  }, [onClose, triggerRef]);

  // Attempt to close (guarded by unsaved changes)
  const attemptClose = React.useCallback(() => {
    if (hasUnsavedChanges) {
      setShowDiscardBar(true);
    } else {
      handleDismiss();
    }
  }, [hasUnsavedChanges, handleDismiss]);

  // Esc Key and Scrim Handling
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        attemptClose();
      }

      // Simple focus trap
      if (e.key === "Tab" && modalRef.current) {
        const focusableElements = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusableElements.length > 0) {
          const first = focusableElements[0];
          const last = focusableElements[focusableElements.length - 1];

          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, attemptClose]);

  if (!open) return null;

  const title = line ? `Line ${line.lineNo}` : "New line";

  const handleSaveLine = () => {
    if (line) {
      onSave(line, false);
    } else {
      // Mock new empty line if none provided
      const newLine: Line = {
        id: `line-${Date.now()}`,
        lineNo: 1,
        deploymentId: "",
        categoryId: "",
        designationId: "",
        gradeId: "",
        candidateRoute: "UNKNOWN",
        fundingRoute: "BUDGETED",
        allocations: [],
        status: "NEEDS_DETAILS",
      };
      onSave(newLine, false);
    }
    handleDismiss();
  };

  const handleSaveAndAddAnother = () => {
    if (line) {
      onSave(line, true);
    } else {
      const newLine: Line = {
        id: `line-${Date.now()}`,
        lineNo: 1,
        deploymentId: "",
        categoryId: "",
        designationId: "",
        gradeId: "",
        candidateRoute: "UNKNOWN",
        fundingRoute: "BUDGETED",
        allocations: [],
        status: "NEEDS_DETAILS",
      };
      onSave(newLine, true);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center p-0 lg:p-6"
    >
      {/* Scrim (Backdrop) */}
      <div
        data-testid="modal-scrim"
        onClick={attemptClose}
        className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity duration-200"
      />

      {/* Modal Container: min(1240px, 96vw) x 92vh, or full-screen sheet below 1024px */}
      <div
        ref={modalRef}
        className={cn(
          "relative z-10 flex flex-col bg-card border border-border text-foreground shadow-2xl transition-all duration-200 overflow-hidden",
          "w-full h-full lg:w-[min(1240px,96vw)] lg:h-[92vh] lg:rounded-lg"
        )}
      >
        {/* Inline Discard Bar (Esc / Scrim guard) */}
        {showDiscardBar && (
          <div
            data-testid="inline-discard-bar"
            className="bg-amber-500/10 border-b border-amber-500/30 px-6 py-2.5 flex items-center justify-between text-xs text-foreground shrink-0 animate-in fade-in-0 duration-150"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-4 text-amber-500 shrink-0" />
              <span className="font-medium">Discard unsaved changes?</span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="destructive"
                onClick={handleDismiss}
                className="h-7 px-3 text-xs"
              >
                Discard
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowDiscardBar(false)}
                className="h-7 px-3 text-xs"
              >
                Keep editing
              </Button>
            </div>
          </div>
        )}

        {/* Modal Header */}
        <header className="flex items-center justify-between px-6 py-4 border-b border-border/80 bg-background/80 shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="font-heading text-lg font-bold text-foreground">
              {title}
            </h2>
            {line?.status === "NEEDS_DETAILS" && (
              <span className="text-xs bg-amber-500/10 text-amber-600 dark:text-amber-400 font-medium px-2 py-0.5 rounded border border-amber-500/20">
                Needs details
              </span>
            )}
          </div>
          <Button
            ref={closeButtonRef}
            variant="ghost"
            size="icon"
            onClick={attemptClose}
            className="size-8 rounded-md text-muted-foreground hover:text-foreground"
            aria-label="Close line editor"
          >
            <X className="size-4" />
          </Button>
        </header>

        {/* Modal Body */}
        <main className="flex-1 overflow-y-auto p-6 bg-surface-2/20">
          {children || (
            <div className="flex flex-col items-center justify-center min-h-[300px] text-center p-8 border border-dashed border-border/70 rounded-lg bg-surface">
              <AlertCircle className="size-8 text-primary mb-3" />
              <h3 className="font-heading text-base font-semibold text-foreground">
                Line Editor Shell
              </h3>
              <p className="text-xs text-muted-foreground max-w-md mt-1">
                The 6 progressive sections (Working model, Category, Designation, Grade,
                Candidate route, Funding route) are implemented in prompt NR4.
              </p>
            </div>
          )}
        </main>

        {/* Modal Footer */}
        <footer className="flex items-center justify-between px-6 py-3.5 border-t border-border/80 bg-background/90 shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={attemptClose}
            className="min-h-[44px] px-4 text-xs font-medium"
          >
            Cancel
          </Button>

          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={handleSaveAndAddAnother}
              className="min-h-[44px] px-4 text-xs font-medium"
            >
              Save and add another
            </Button>
            <Button
              type="button"
              variant="default"
              onClick={handleSaveLine}
              className="min-h-[44px] px-6 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90"
            >
              Save line
            </Button>
          </div>
        </footer>
      </div>
    </div>
  );
}
