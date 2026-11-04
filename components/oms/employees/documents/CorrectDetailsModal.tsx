"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { AlertCircle, RefreshCw } from "lucide-react";
import type {
  EmployeeDocumentItem,
  CorrectDetailsPayload,
} from "@/lib/employee-documents/types";
import { correctDocumentDetails } from "@/lib/employee-documents/api";

export interface CorrectDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: EmployeeDocumentItem | null;
  employeeId?: string;
  onSaved: (updatedDoc: EmployeeDocumentItem) => void;
}

/**
 * CorrectDetailsModal
 * Correct document details (number, dates, place, reason) without requiring a new file.
 * Conforming to Spec Sections 7.3 and 8.3.
 */
export const CorrectDetailsModal: React.FC<CorrectDetailsModalProps> = ({
  isOpen,
  onClose,
  document,
  employeeId,
  onSaved,
}) => {
  const [documentNumber, setDocumentNumber] = useState("");
  const [issueDate, setIssueDate] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [placeIssued, setPlaceIssued] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("");
  const [reason, setReason] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (document) {
      setDocumentNumber(document.documentNumberMasked || "");
      setIssueDate(document.issueDate || "");
      setExpiryDate(document.expiryDate || "");
      setPlaceIssued(document.placeIssued || "");
      setEffectiveDate("");
      setReason("");
      setErrorMessage(null);
    }
  }, [document]);

  if (!document) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (issueDate && expiryDate && expiryDate < issueDate) {
      setErrorMessage("Expiry date cannot be earlier than valid from date.");
      return;
    }

    if (!employeeId) return;

    setIsSubmitting(true);
    try {
      const payload: CorrectDetailsPayload = {
        documentNumber: documentNumber.trim() || undefined,
        issueDate: issueDate || undefined,
        expiryDate: expiryDate || undefined,
        placeIssued: placeIssued.trim() || undefined,
        effectiveDate: effectiveDate || undefined,
        reason: reason.trim() || undefined,
      };

      const updated = await correctDocumentDetails(
        employeeId,
        document.slotId,
        payload
      );
      onSaved(updated);
      onClose();
    } catch (err: any) {
      setErrorMessage(
        err.response?.data?.message ||
          "Failed to correct document details. Please check the dates and try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
            Correct Details · {document.displayName}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Update metadata without uploading a new document file.
          </DialogDescription>
        </DialogHeader>

        {errorMessage && (
          <div
            role="alert"
            className="p-3 rounded-lg border border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300 text-xs flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Document Number */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 dark:text-slate-300">
              Document Number
            </label>
            <input
              type="text"
              value={documentNumber}
              onChange={(e) => setDocumentNumber(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono min-h-[44px]"
            />
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                Valid From
              </label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 min-h-[44px]"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                Expiry Date
              </label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 min-h-[44px]"
              />
            </div>
          </div>

          {/* Place of issue */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 dark:text-slate-300">
              Place of Issue
            </label>
            <input
              type="text"
              value={placeIssued}
              onChange={(e) => setPlaceIssued(e.target.value)}
              placeholder="e.g. Dubai, UAE"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 min-h-[44px]"
            />
          </div>

          {/* Reason for correction */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 dark:text-slate-300">
              Reason for Correction
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Typo in expiry date"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 min-h-[44px]"
            />
          </div>

          <DialogFooter className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-[44px] px-5 py-2 font-semibold text-white bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white rounded-lg shadow-sm"
            >
              {isSubmitting ? "Saving..." : "Save details"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

