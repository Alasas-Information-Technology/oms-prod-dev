"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Download, X } from "lucide-react";
import { DocumentPreview } from "./shared/DocumentPreview";
import { getDocumentDownloadUrl, getDocumentPreviewUrl } from "@/lib/employee-documents/api";
import type { EmployeeDocumentItem, DocumentVersionItem } from "@/lib/employee-documents/types";
import { formatDate } from "@/lib/datetime";

export interface ViewDocumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: EmployeeDocumentItem | null;
  version?: DocumentVersionItem | null;
  employeeId?: string;
}

/**
 * ViewDocumentModal
 * Sandboxed document viewer with direct download button and CSP isolation.
 * Conforming to Spec Sections 7.3 and 8.3.
 */
export const ViewDocumentModal: React.FC<ViewDocumentModalProps> = ({
  isOpen,
  onClose,
  document,
  version,
  employeeId,
}) => {
  if (!document) return null;

  const fileId = version?.fileId || document.fileId;
  const fileName = version?.fileName || document.fileName || "document.pdf";
  const versionNo = version?.versionNo || document.versionNo || 1;

  const previewUrl =
    employeeId && fileId
      ? getDocumentPreviewUrl(employeeId, fileId)
      : "";

  const downloadUrl =
    employeeId && fileId
      ? getDocumentDownloadUrl(employeeId, fileId)
      : "";

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl p-0 overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <DialogTitle className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>{document.displayName}</span>
              <span className="text-xs font-normal text-slate-500">
                (Version {versionNo})
              </span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 mt-0.5">
              {document.issueDate && document.expiryDate
                ? `Valid: ${formatDate(document.issueDate)} → ${formatDate(document.expiryDate)}`
                : fileName}
            </DialogDescription>
          </div>

          <div className="flex items-center gap-2">
            {downloadUrl && (
              <a
                href={downloadUrl}
                download={fileName}
                className="min-h-[44px] px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white rounded-lg shadow-sm transition-colors flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close viewer"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sandboxed Viewer Body */}
        <div className="flex-1 p-4 sm:p-6 overflow-y-auto">
          {previewUrl ? (
            <DocumentPreview
              url={previewUrl}
              downloadUrl={downloadUrl}
              fileName={fileName}
              className="min-h-[500px]"
            />
          ) : (
            <div className="p-12 text-center text-xs text-slate-500">
              No preview available for this document file.
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

