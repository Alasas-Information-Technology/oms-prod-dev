"use client";

import React, { useState } from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
} from "@/components/ui/alert-dialog";
import { Trash2, AlertCircle } from "lucide-react";
import type { EmployeeDocumentItem } from "@/lib/employee-documents/types";
import { endEmployeeDocument } from "@/lib/employee-documents/api";

export interface RemoveDocumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: EmployeeDocumentItem | null;
  employeeId?: string;
  onRemoved: (slotId: string) => void;
}

/**
 * RemoveDocumentModal
 * Large confirmation modal with mandatory document guard enforcement.
 * Conforming to Spec Sections 5, 7.3 and 8.3.
 */
export const RemoveDocumentModal: React.FC<RemoveDocumentModalProps> = ({
  isOpen,
  onClose,
  document,
  employeeId,
  onRemoved,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!document) return null;

  const handleConfirm = async () => {
    setErrorMessage(null);

    // If in create draft mode (no employeeId yet)
    if (!employeeId) {
      onRemoved(document.slotId);
      onClose();
      return;
    }

    setIsSubmitting(true);
    try {
      await endEmployeeDocument(employeeId, document.slotId);
      onRemoved(document.slotId);
      onClose();
    } catch (err: any) {
      const code =
        err.response?.data?.code ||
        err.response?.data?.error ||
        err.message ||
        "";

      if (code === "MANDATORY_DOCUMENT_REQUIRED") {
        setErrorMessage(
          "This mandatory document is required and cannot be removed without a replacement."
        );
      } else {
        setErrorMessage(
          err.response?.data?.message ||
            "Unable to remove document. Please verify permissions or try again."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="sm:w-[min(30rem,calc(100vw-1.5rem))] sm:max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <AlertDialogHeader className="space-y-2">
          <div className="w-12 h-12 rounded-full bg-rose-100 dark:bg-rose-950/60 flex items-center justify-center text-rose-600 dark:text-rose-400 mb-1">
            <Trash2 className="w-6 h-6" />
          </div>
          <AlertDialogTitle className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Remove {document.displayName}?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs text-slate-500 leading-relaxed">
            Are you sure you want to remove this document from the employee's active records?
            The file and version history remain preserved in archive storage for audit compliance.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {errorMessage && (
          <div
            role="alert"
            className="p-3.5 rounded-xl border border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200 text-xs flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
            <div className="space-y-0.5">
              <p className="font-semibold">Cannot remove document</p>
              <p>{errorMessage}</p>
            </div>
          </div>
        )}

        <AlertDialogFooter className="pt-4 flex items-center justify-end gap-2.5">
          <button data-confirm-cancel=""
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
          >
            Keep document
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleConfirm}
            className="min-h-[44px] px-5 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm transition-colors"
          >
            {isSubmitting ? "Removing..." : "Remove document"}
          </button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

