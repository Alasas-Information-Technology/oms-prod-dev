
"use client";

import {
  Award,
  BriefcaseBusiness,
  FileCheck2,
  FileText,
  FolderOpen,
  GraduationCap,
  HeartPulse,
  IdCard,
  Globe2,
  UploadCloud,
  Eye,
} from "lucide-react";

import type {
  MyDocument,
} from "@/lib/my-docs";

import {
  daysRemaining,
  formatDocDate,
  getDocumentStatus,
  hasDocumentFile,
} from "@/lib/my-docs";

import { DocumentStatusBadge } from "./DocumentStatusBadge";

// =====================================================
// TYPES
// =====================================================

type Props = {
  document: MyDocument;
  selected?: boolean;
  onView: (document: MyDocument) => void;
  onUpload: (id: string) => void;
};

// =====================================================
// DOCUMENT ICONS
// =====================================================

const icons: Record<string, typeof FileText> = {
  "Emirates ID": IdCard,
  "Visa / Residence Permit": Globe2,
  Passport: Globe2,
  "Employment Contract": BriefcaseBusiness,
  "Educational Certificate": GraduationCap,
  "Health Insurance": HeartPulse,
  "Professional Certificate": Award,
  "Background Check": FileCheck2,
  "Other Documents": FolderOpen,
};

// =====================================================
// REUSABLE DOCUMENT CARD
// =====================================================

export function DocumentCard({
  document,
  selected = false,
  onView,
  onUpload,
}: Props) {
  const status = getDocumentStatus(document);

  const remaining = daysRemaining(
    document.expiryDate
  );

  const Icon = icons[document.category] ?? FileText;

  // FIX: Both required and optional documents
  // can be uploaded when no file exists.
  const isNotUploaded = !hasDocumentFile(document);

  const needsUpload =
    isNotUploaded ||
    status === "expired" ||
    status === "rejected";

  return (
    <article
      className={[
        "flex min-w-0 flex-col justify-between gap-3",
        "rounded-xl border bg-white p-3.5 shadow-sm",
        "transition-all hover:-translate-y-0.5 hover:shadow-md",
        selected
          ? "border-blue-500 ring-1 ring-blue-200"
          : "border-slate-200",
      ].join(" ")}
    >
      {/* DOCUMENT HEADER */}
      <div className="flex items-start gap-3">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <Icon
            className="size-6"
            strokeWidth={1.8}
          />
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-start gap-1.5">
            <h3 className="min-w-0 flex-1 text-sm font-bold leading-5 text-[#252d55]">
              {document.title}
            </h3>

            {document.required && (
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                Mandatory
              </span>
            )}
          </div>

          <DocumentStatusBadge
            status={status}
            compact
          />
        </div>
      </div>

      {/* DATE AND EXPIRY INFORMATION */}
      <div className="flex min-h-12 items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] text-slate-500">
            {isNotUploaded
              ? "Document"
              : document.expiryDate
                ? "Expiry Date"
                : document.issueDate
                  ? "Issue Date"
                  : "Document"}
          </p>

          <p className="text-xs font-semibold text-slate-700">
            {isNotUploaded
              ? "Not uploaded"
              : document.expiryDate
                ? formatDocDate(document.expiryDate)
                : document.issueDate
                  ? formatDocDate(document.issueDate)
                  : "No expiry date"}
          </p>
        </div>

        {/* EXPIRY CIRCLE */}
        {remaining !== null && !isNotUploaded && (
          <div
            className={[
              "flex size-14 shrink-0 flex-col items-center",
              "justify-center rounded-full border-[3px]",
              remaining < 0
                ? "border-red-400 bg-red-50 text-red-700"
                : remaining <= 90
                  ? "border-orange-400 bg-orange-50 text-orange-700"
                  : "border-emerald-300 bg-emerald-50 text-emerald-700",
            ].join(" ")}
          >
            <span className="text-sm font-bold">
              {Math.abs(remaining).toLocaleString()}
            </span>

            <span className="text-[9px] font-medium">
              {remaining < 0
                ? "Days Overdue"
                : "Days Left"}
            </span>
          </div>
        )}
      </div>

      {/* DOCUMENT ACTIONS */}
      <div className="flex gap-2">
        {needsUpload ? (
          <button
            type="button"
            onClick={() => onUpload(document.id)}
            className="flex h-9 flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 px-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <UploadCloud className="size-4" />
            {isNotUploaded ? "Upload Now" : "Replace"}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onView(document)}
            className="flex h-9 flex-1 items-center justify-center gap-2 rounded-lg border border-blue-200 bg-white px-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
          >
            <Eye className="size-4" />
            View
          </button>
        )}

        <button
          type="button"
          title="Document details"
          aria-label={`Details for ${document.title}`}
          onClick={() => onView(document)}
          className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
        >
          <FileText className="size-4" />
        </button>
      </div>
    </article>
  );
}
