"use client";

import React from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import {
  History,
  Eye,
  Download,
  FileText,
  X,
  CheckCircle2,
  RefreshCw,
  Info,
} from "lucide-react";
import { useVersions } from "@/lib/employee-documents/hooks";
import { formatDateTime, formatDate } from "@/lib/datetime";
import { getDocumentDownloadUrl } from "@/lib/employee-documents/api";
import type {
  EmployeeDocumentItem,
  DocumentVersionItem,
} from "@/lib/employee-documents/types";
import { ReadingTag } from "./shared/ReadingTag";

export interface VersionsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  document: EmployeeDocumentItem | null;
  employeeId?: string;
  onViewVersion: (version: DocumentVersionItem) => void;
}

/**
 * VersionsDrawer
 * Displays the complete version audit history for a document slot.
 * Conforming to Spec Section 8.3.
 */
export const VersionsDrawer: React.FC<VersionsDrawerProps> = ({
  isOpen,
  onClose,
  document,
  employeeId,
  onViewVersion,
}) => {
  const { data: versions = [], isLoading, isError, refetch } = useVersions(
    isOpen ? employeeId : undefined,
    isOpen ? document?.slotId : undefined
  );

  if (!document) return null;

  const formatSize = (bytes: number) => {
    if (!bytes) return "0 B";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-md md:max-w-lg p-0 flex flex-col h-full bg-white dark:bg-slate-900 border-s border-slate-200 dark:border-slate-800"
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <SheetTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
                Version History
              </SheetTitle>
            </div>
            <SheetDescription className="text-xs text-slate-500 mt-1">
              {document.displayName} · {document.documentNumberMasked || "No number"}
            </SheetDescription>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close drawer"
            className="min-h-[44px] min-w-[44px] text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Content list */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 space-y-3">
              <RefreshCw className="w-6 h-6 text-slate-400 animate-spin" />
              <span className="text-xs text-slate-500">Loading version history...</span>
            </div>
          ) : isError ? (
            <div className="text-center py-12 space-y-3">
              <p className="text-xs text-slate-500">Failed to load versions.</p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => refetch()}
                className="min-h-[44px] px-3 py-1.5 text-xs font-semibold"
              >
                Try again
              </Button>
            </div>
          ) : versions.length === 0 ? (
            /* Fallback single version from document item if offline/draft */
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-slate-900 dark:text-slate-100">
                  Version {document.versionNo || 1}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Current Version
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Uploaded {document.updatedAt ? formatDateTime(document.updatedAt) : "Recently"}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {versions.map((ver) => {
                const downloadUrl =
                  employeeId && ver.fileId
                    ? getDocumentDownloadUrl(employeeId, ver.fileId)
                    : "#";

                return (
                  <div
                    key={ver.versionNo}
                    className={`p-4 rounded-xl border transition-all space-y-3 ${
                      ver.isCurrent
                        ? "border-indigo-300 dark:border-indigo-700 bg-indigo-50/30 dark:bg-indigo-950/20"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300"
                    }`}
                  >
                    {/* Version header */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
                          Version {ver.versionNo}
                        </span>
                        {ver.isCurrent && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>Current</span>
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-mono text-slate-500">
                        {formatSize(ver.fileSize)}
                      </span>
                    </div>

                    {/* Metadata */}
                    <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
                      <p>
                        Uploaded on{" "}
                        <span className="font-medium text-slate-900 dark:text-slate-200 tabular-nums">
                          {formatDateTime(ver.uploadedAt)}
                        </span>{" "}
                        by <span className="font-medium text-slate-900 dark:text-slate-200">{ver.uploadedBy || "System"}</span>
                      </p>
                      {(ver.issueDate || ver.expiryDate) && (
                        <p className="text-[11px] text-slate-500">
                          Valid: {ver.issueDate ? formatDate(ver.issueDate) : "—"} →{" "}
                          {ver.expiryDate ? formatDate(ver.expiryDate) : "—"}
                        </p>
                      )}
                    </div>

                    {/* Reading source tag */}
                    <div className="flex items-center justify-between pt-1 text-xs">
                      <ReadingTag
                        state={
                          ver.dateSource === "EXTRACTED"
                            ? "verified"
                            : ver.dateSource === "EXTRACTED_EDITED"
                            ? "changed"
                            : "none"
                        }
                      />

                      {/* Action buttons */}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onViewVersion(ver)}
                          className="min-h-[36px] px-2.5 py-1 text-xs font-semibold text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white bg-slate-100 dark:bg-slate-800 rounded-md transition-colors flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View</span>
                        </button>
                        {ver.fileId && (
                          <a
                            href={downloadUrl}
                            download={ver.fileName || "document.pdf"}
                            className="min-h-[36px] px-2.5 py-1 text-xs font-semibold text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white bg-slate-100 dark:bg-slate-800 rounded-md transition-colors flex items-center gap-1"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer explanation per Spec 8.3 */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 text-xs text-slate-500 flex items-start gap-2">
          <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <span>
            Versions are immutable audit records. Restoring an older document is a history rollback, not a direct overwrite.
          </span>
        </div>
      </SheetContent>
    </Sheet>
  );
};

