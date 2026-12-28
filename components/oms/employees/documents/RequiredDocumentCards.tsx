"use client";

import React, { useState } from "react";
import { FileText, Eye, RefreshCw, History, MoreVertical, Edit2, Trash2, Shield, Upload } from "lucide-react";
import type {
  EmployeeDocumentItem,
  DocumentType,
  EvaluatedRequirement,
} from "@/lib/employee-documents/types";
import { ExpiryChip } from "./shared/ExpiryChip";
import { ReadingTag } from "./shared/ReadingTag";
import { formatDate } from "@/lib/datetime";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface RequiredDocumentCardsProps {
  documents: EmployeeDocumentItem[];
  requirements: EvaluatedRequirement[];
  registryTypes?: DocumentType[];
  canManage?: boolean;
  canViewSensitive?: boolean;
  onUpload: (typeCode: string) => void;
  onView: (document: EmployeeDocumentItem) => void;
  onReplace: (document: EmployeeDocumentItem) => void;
  onVersions: (document: EmployeeDocumentItem) => void;
  onCorrectDetails: (document: EmployeeDocumentItem) => void;
  onRemove: (document: EmployeeDocumentItem) => void;
  className?: string;
}

/**
 * Masks a document number for display to ensure sensitive numbers are never shown raw.
 */
export function maskDocumentNumber(rawNumber?: string | null): string {
  if (!rawNumber || !rawNumber.trim()) return "—";
  const str = rawNumber.trim();
  if (str.length <= 4) return "••••";

  // EID format: 784-1990-1234567-1
  if (str.startsWith("784-")) {
    const parts = str.split("-");
    if (parts.length === 4) {
      return `784-••••-•••••••-${parts[3]}`;
    }
  }

  // Generic passport or ID mask: first char, dots, last 2 chars
  const first = str.slice(0, 1);
  const last = str.slice(-2);
  const dots = "•".repeat(Math.min(6, Math.max(3, str.length - 3)));
  return `${first}${dots}${last}`;
}

/**
 * Required documents cards:
 * 1. Emirates ID or National ID (with segmented switcher)
 * 2. Passport
 * Side-by-side on desktop, stacked on mobile.
 * Conforming to Spec Section 8.1.
 */
export const RequiredDocumentCards: React.FC<RequiredDocumentCardsProps> = ({
  documents,
  requirements,
  registryTypes,
  canManage = true,
  canViewSensitive = true,
  onUpload,
  onView,
  onReplace,
  onVersions,
  onCorrectDetails,
  onRemove,
  className = "",
}) => {
  // Segmented control state for identity card: EMIRATES_ID vs NATIONAL_ID
  const [identityCardType, setIdentityCardType] = useState<
    "EMIRATES_ID" | "NATIONAL_ID"
  >("EMIRATES_ID");

  // Find identity card document (either EMIRATES_ID or NATIONAL_ID)
  const identityDoc = documents.find(
    (d) =>
      d.typeCode.toUpperCase() === "EMIRATES_ID" ||
      d.typeCode.toUpperCase() === "NATIONAL_ID"
  );

  // If a document already exists, sync segmented control to its type
  const activeIdentityType = identityDoc
    ? (identityDoc.typeCode.toUpperCase() as "EMIRATES_ID" | "NATIONAL_ID")
    : identityCardType;

  // Find passport document
  const passportDoc = documents.find(
    (d) => d.typeCode.toUpperCase() === "PASSPORT"
  );

  // Requirement evaluations
  const identityReq = requirements.find(
    (r) => r.requirementCode === "IDENTITY_CARD"
  );
  const passportReq = requirements.find(
    (r) => r.requirementCode === "PASSPORT"
  );

  return (
    <div className={`grid grid-cols-1 lg:grid-cols-2 gap-5 ${className}`}>
      {/* ========================================================================= */}
      {/* CARD 1: Emirates ID or National ID */}
      {/* ========================================================================= */}
      <div
        className="flex flex-col rounded-2xl border border-border dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs p-5 transition-all"
        data-testid="required-card-identity"
      >
        {/* Card Header with Segmented Choice */}
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4 mb-4">
          <div>
            <div className="w-full flex items-start gap-2">
              <div className="flex flex-col">
                <span className="text-xs font-normal uppercase tracking-wider text-accent">
                  Required Document 1
                </span>
                <h3 className="text-base font-semibold lg:text-lg text-slate-900 dark:text-slate-100 mt-1">
                  {activeIdentityType === "EMIRATES_ID"
                    ? "Emirates ID"
                    : "National ID"}
                </h3>
              </div>
              <span className="text-[10px] text-accent font-normal px-1.5 py-0.5 rounded-full bg-accent/10">
                Mandatory
              </span>
            </div>

          </div>

          {/* Segmented Control (only selectable if empty or user wants to switch) */}
          <div
            role="tablist"
            aria-label="Identity document type"
            className="flex gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg shrink-0"
          >
            <Button
              type="button"
              role="tab"
              variant={activeIdentityType === "EMIRATES_ID" ? "secondary" : "ghost"}
              size="sm"
              aria-selected={activeIdentityType === "EMIRATES_ID"}
              onClick={() => {
                setIdentityCardType("EMIRATES_ID");
                if (!identityDoc && canManage) {
                  onUpload("EMIRATES_ID");
                }
              }}
              className={`min-h-[30px] flex-1 px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${activeIdentityType === "EMIRATES_ID"
                ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
            >
              Emirates ID
            </Button>
            <Button
              type="button"
              role="tab"
              variant={activeIdentityType === "NATIONAL_ID" ? "secondary" : "ghost"}
              size="sm"
              aria-selected={activeIdentityType === "NATIONAL_ID"}
              onClick={() => {
                setIdentityCardType("NATIONAL_ID");
                if (!identityDoc && canManage) {
                  onUpload("NATIONAL_ID");
                }
              }}
              className={`min-h-[30px] flex-1 px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${activeIdentityType === "NATIONAL_ID"
                ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white hover:bg-accent/20 hover:border-accent/20"
                : "text-slate-600  hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
            >
              National ID
            </Button>
          </div>
        </div>

        {/* Card Body */}
        {identityDoc ? (
          /* FILLED STATE */
          <div className="flex-1 flex flex-col justify-between space-y-4 items-stretch">
            <div className="space-y-3">
              {/* Document Number and Expiry Status */}
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider block">
                    Document Number
                  </span>
                  <span className="text-base font-mono font-bold text-slate-900 dark:text-slate-100 tracking-wide">
                    {canViewSensitive
                      ? maskDocumentNumber(identityDoc.documentNumberMasked)
                      : "••••••••••••"}
                  </span>
                </div>
                <ExpiryChip
                  state={identityDoc.expiryState}
                  expiryDate={identityDoc.expiryDate}
                  daysRemaining={identityDoc.daysRemaining}
                />
              </div>

              {/* Validity Dates */}
              <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-[11px] text-slate-500 block">
                    Valid from
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {identityDoc.issueDate
                      ? formatDate(identityDoc.issueDate)
                      : "—"}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">
                    Expiry date
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {identityDoc.expiryDate
                      ? formatDate(identityDoc.expiryDate)
                      : "—"}
                  </span>
                </div>
              </div>

              {/* Reading Tag & Version Indicator */}
              <div className="flex items-center justify-between text-xs pt-1">
                <ReadingTag
                  state={
                    identityDoc.dateSource === "EXTRACTED"
                      ? "verified"
                      : identityDoc.dateSource === "EXTRACTED_EDITED"
                        ? "changed"
                        : "none"
                  }
                />
                <span className="text-slate-500 font-medium">
                  Version {identityDoc.versionNo || 1}
                </span>
              </div>
            </div>

            {/* Actions Bar */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => onView(identityDoc)}
                  className="min-h-[44px] px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>View</span>
                </Button>
                {canManage && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => onReplace(identityDoc)}
                    className="min-h-[44px] px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Replace</span>
                  </Button>
                )}
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => onVersions(identityDoc)}
                  className="min-h-[44px] px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Versions</span>
                </Button>
              </div>

              {canManage && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="More options"
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() => onCorrectDetails(identityDoc)}
                      className="gap-2 text-xs"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Correct details</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => onRemove(identityDoc)}
                      className="gap-2 text-xs text-rose-600 dark:text-rose-400 focus:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove document</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </div>
        ) : (
          /* EMPTY STATE */
          <div className="flex-1 flex flex-col items-center justify-center p-6 border border-dashed border-border dark:border-slate-800 rounded-xl text-center space-y-3 bg-slate-50/50 dark:bg-slate-950/20">
            <div className="w-12 h-12 rounded-full bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-accent dark:text-indigo-400">
              <Shield className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                No {activeIdentityType === "EMIRATES_ID" ? "Emirates ID" : "National ID"} uploaded
              </p>
              <p className="text-xs text-slate-500 max-w-xs">
                We read the dates from the document for you. Front and Back (optional) supported.
              </p>
            </div>
            {canManage && (
              <Button
                type="button"
                variant="default"
                onClick={() => onUpload(activeIdentityType)}
                className="min-h-10 px-5 py-2.5 text-xs font-semibold text-white bg-secondary hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white rounded-lg shadow-sm transition-all flex items-center gap-2 mt-2"
              >
                <Upload className="w-4 h-4" />
                <span>Choose file</span>
              </Button>
            )}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* CARD 2: Passport */}
      {/* ========================================================================= */}
      <div
        className="flex flex-col justify-between rounded-2xl border border-border dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs p-5 transition-all"
        data-testid="required-card-passport"
      >
        {/* Card Header */}
        <div className="flex flex-col justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-4">
          <div className="flex items-start gap-2">
            <div className="flex flex-col">
              <span className="text-xs font-normal uppercase tracking-wider text-accent">
                Required Document 2
              </span>
              <h3 className="text-base font-medium lg:text-lg text-slate-900 dark:text-slate-100 mt-1">
                Passport
              </h3>
            </div>
            <span className="text-[10px] text-accent font-normal px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/40 dark:text-indigo-300">
              Mandatory
            </span>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            Single side (MRZ data page)
          </span>
        </div>

        {/* Card Body */}
        {passportDoc ? (
          /* FILLED STATE */
          <div className="flex-1 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              {/* Document Number and Expiry Status */}
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider block">
                    Passport Number
                  </span>
                  <span className="text-base font-mono font-bold text-slate-900 dark:text-slate-100 tracking-wide">
                    {canViewSensitive
                      ? maskDocumentNumber(passportDoc.documentNumberMasked)
                      : "••••••••••••"}
                  </span>
                </div>
                <ExpiryChip
                  state={passportDoc.expiryState}
                  expiryDate={passportDoc.expiryDate}
                  daysRemaining={passportDoc.daysRemaining}
                />
              </div>

              {/* Validity Dates */}
              <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-[11px] text-slate-500 block">
                    Valid from
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {passportDoc.issueDate
                      ? formatDate(passportDoc.issueDate)
                      : "—"}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">
                    Expiry date
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {passportDoc.expiryDate
                      ? formatDate(passportDoc.expiryDate)
                      : "—"}
                  </span>
                </div>
              </div>

              {/* Reading Tag & Version Indicator */}
              <div className="flex items-center justify-between text-xs pt-1">
                <ReadingTag
                  state={
                    passportDoc.dateSource === "EXTRACTED"
                      ? "verified"
                      : passportDoc.dateSource === "EXTRACTED_EDITED"
                        ? "changed"
                        : "none"
                  }
                />
                <span className="text-slate-500 font-medium">
                  Version {passportDoc.versionNo || 1}
                </span>
              </div>
            </div>

            {/* Actions Bar */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => onView(passportDoc)}
                  className="min-h-[44px] px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>View</span>
                </Button>
                {canManage && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => onReplace(passportDoc)}
                    className="min-h-[44px] px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Replace</span>
                  </Button>
                )}
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => onVersions(passportDoc)}
                  className="min-h-[44px] px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Versions</span>
                </Button>
              </div>

              {canManage && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="More options"
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() => onCorrectDetails(passportDoc)}
                      className="gap-2 text-xs"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Correct details</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => onRemove(passportDoc)}
                      className="gap-2 text-xs text-rose-600 dark:text-rose-400 focus:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove document</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </div>
        ) : (
          /* EMPTY STATE */
          <div className="flex-1 max-h-56.5 flex flex-col items-center justify-center p-6 border border-dashed border-border dark:border-slate-800 rounded-xl text-center space-y-3 bg-slate-50/50 dark:bg-slate-950/20">
            <div className="w-12 h-12 rounded-full bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-accent dark:text-indigo-400">
              <FileText className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                No Passport uploaded
              </p>
              <p className="text-xs text-slate-500 max-w-xs">
                We read the dates from the document for you. Check digits verify accuracy.
              </p>
            </div>
            {canManage && (
              <Button
                type="button"
                variant="default"
                onClick={() => onUpload("PASSPORT")}
                className="min-h-10 px-5 py-2.5 text-xs font-semibold text-white bg-secondary hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white rounded-lg shadow-sm transition-all flex items-center gap-2 mt-2"
              >
                <Upload className="w-4 h-4" />
                <span>Choose file</span>
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

