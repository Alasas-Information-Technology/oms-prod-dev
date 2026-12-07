"use client";

import React, { useEffect, useRef } from "react";
import { X, AlertCircle, Layers, Check, Plus } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useConfirm } from "@/hooks/use-confirm";
import { Button } from "@/components/ui/button";
import type { Line } from "@/lib/requisition/types";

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
  const confirm = useConfirm();
  const modalRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Focus the close control when the editor opens
  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => {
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

  const attemptClose = React.useCallback((anchor: HTMLElement | null) => {
    if (!hasUnsavedChanges) {
      handleDismiss();
      return;
    }

    confirm({
      title: "Discard unsaved changes?",
      description: "Your unsaved changes to this line will be lost.",
      confirmLabel: "Discard",
      cancelLabel: "Keep editing",
      variant: "destructive",
    }, handleDismiss)(anchor);
  }, [confirm, handleDismiss, hasUnsavedChanges]);

  // Esc Key and Scrim Handling
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || (e.target instanceof Element && e.target.closest('[role="alertdialog"]'))) return;
      if (e.key === "Escape") {
        e.preventDefault();
        attemptClose(null);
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

  const title = line ? `Line ${line.lineNo}` : "New line";

  const handleSaveLine = () => {
    if (line) {
      onSave(line, false);
    } else {
      // Mock new empty line if none provided
      const newLine: Line = {
        id: typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `line-${Date.now()}`,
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
        id: typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `line-${Date.now()}`,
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
    <AnimatePresence>
      {open && <div key="line-editor-scrim" className="touch-sheet-scrim fixed inset-0 z-50 bg-black/40" aria-hidden="true" onClick={() => attemptClose(null)} />}
      {open && (
        <motion.div
          key="line-editor-modal"
          role="dialog"
          aria-modal="true"
          aria-label={title}
          initial={{ opacity: 0, scale: 0.985, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.985, y: 16 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="touch-sheet touch-sheet-tall fixed inset-0 z-50 flex flex-col bg-card dark:bg-background text-foreground"
        >
          {/* Subtle Top Multi-Color Brand Trim */}
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-secondary via-accent to-primary z-20 pointer-events-none" />

          {/* Scrim (kept for test compatibility) */}
          <div
            data-testid="modal-scrim"
            onClick={() => attemptClose(null)}
            className="sr-only"
            aria-hidden="true"
          />

          {/* Fullscreen Modal Container */}
          <div
            ref={modalRef}
            className="relative z-10 flex flex-col w-full h-full bg-card dark:bg-background text-foreground overflow-hidden"
          >
            {/* Modal Header */}
            <motion.header
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: 0.04, ease: "easeOut" }}
              className="px-6 sm:px-10 py-4 border-b border-border/70 bg-card/95 backdrop-blur shrink-0 shadow-2xs"
            >
              <div className="max-w-7xl mx-auto w-full flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="size-10 rounded-xl bg-secondary/15 border border-secondary/25 text-secondary flex items-center justify-center shrink-0 shadow-xs transition-transform hover:scale-105 duration-200">
                    <Layers className="size-5 text-secondary" />
                  </div>
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2.5">
                      <h2 className="font-heading text-lg sm:text-xl font-bold text-foreground tracking-tight">
                        {title}
                      </h2>
                      {line?.status === "NEEDS_DETAILS" ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                          <span className="size-1.5 rounded-full bg-amber-500 animate-pulse" />
                          Needs details
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                          <span className="size-1.5 rounded-full bg-emerald-500" />
                          Complete
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground hidden sm:inline">
                      Configure deployment model, role classification, compensation band, and headcount
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    ref={closeButtonRef}
                    variant="ghost"
                    size="icon"
                    onClick={(event) => attemptClose(event.currentTarget)}
                    className="size-9 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer transition-all duration-200 hover:rotate-90 hover:scale-110 active:scale-90"
                    aria-label="Close line editor"
                  >
                    <X className="size-5" />
                  </Button>
                </div>
              </div>
            </motion.header>

            {/* Modal Body */}
            <main className="flex-1 overflow-y-auto p-6 sm:p-8 lg:p-10 bg-surface-2/20">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: 0.06, ease: "easeOut" }}
                className="max-w-7xl mx-auto w-full"
              >
                {children || (
                  <div className="flex flex-col items-center justify-center min-h-[300px] text-center p-8 border border-dashed border-border/70 rounded-2xl bg-surface">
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
              </motion.div>
            </main>

            {/* Modal Footer */}
            <motion.footer
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: 0.04, ease: "easeOut" }}
              className="px-6 sm:px-10 py-4.5 border-t border-border/70 bg-card/95 backdrop-blur shrink-0 shadow-2xs"
            >
              <div className="max-w-7xl mx-auto w-full flex flex-wrap items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={(event) => attemptClose(event.currentTarget)}
                  className="min-h-[46px] px-5 text-sm font-semibold rounded-xl cursor-pointer transition-all active:scale-95 hover:bg-muted"
                >
                  Cancel
                </Button>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleSaveAndAddAnother}
                    icon={Plus}
                    iconPlacement="left"
                    effect="expandIcon"
                    className="min-h-[46px] px-5 text-sm font-semibold rounded-xl cursor-pointer transition-all active:scale-95 border-border/80 hover:border-secondary/40 hover:text-secondary hover:bg-secondary/10"
                  >
                    <span>Save and add another</span>
                  </Button>
                  <Button
                    type="button"
                    variant="default"
                    onClick={handleSaveLine}
                    icon={Check}
                    iconPlacement="left"
                    effect="expandIcon"
                    className="min-h-[46px] px-7 text-sm font-bold bg-primary text-primary-foreground hover:bg-primary-light rounded-xl cursor-pointer shadow-xs transition-all active:scale-95"
                  >
                    <span>Save line</span>
                  </Button>
                </div>
              </div>
            </motion.footer>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
