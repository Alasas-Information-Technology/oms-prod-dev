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
    <div className={`grid grid-cols-1 lg:grid-cols-2 gap-4 ${className}`}>
      {/* ========================================================================= */}
      {/* CARD 1: Emirates ID or National ID */}
      {/* ========================================================================= */}
      <div
        className="flex flex-col rounded-2xl border border-border bg-card p-5 transition-all"
        data-testid="required-card-identity"
      >
        {/* Card Header with Segmented Choice */}
        <div className="flex flex-col  justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Required Document 1
              </span>
              <span className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                Mandatory
              </span>
            </div>
            <h3 className="text-base font-bold text-foreground mt-1.5">
              {activeIdentityType === "EMIRATES_ID"
                ? "Emirates ID"
                : "National ID"}
            </h3>
          </div>

          {/* Segmented Control (only selectable if empty or user wants to switch) */}
          <div
            role="tablist"
            aria-label="Identity document type"
            className="inline-flex p-0.5 bg-muted/60 border border-border/60 rounded-lg shrink-0"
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
              className={`flex-1 h-7 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-all ${
                activeIdentityType === "EMIRATES_ID"
                  ? "bg-card text-foreground shadow-2xs dark:text-white"
                  : "text-muted-foreground hover:text-foreground dark:hover:text-white"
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
              className={`flex-1 h-7 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-all ${
                activeIdentityType === "NATIONAL_ID"
                  ? "bg-card text-foreground shadow-2xs dark:text-white"
                  : "text-muted-foreground hover:text-foreground dark:hover:text-white"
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
                  <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
                    Document Number
                  </span>
                  <span className="text-base font-mono font-bold text-foreground tracking-wide">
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
              <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-muted border border-border text-xs">
                <div>
                  <span className="text-[11px] text-muted-foreground block">
                    Valid from
                  </span>
                  <span className="font-semibold text-foreground">
                    {identityDoc.issueDate
                      ? formatDate(identityDoc.issueDate)
                      : "—"}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-muted-foreground block">
                    Expiry date
                  </span>
                  <span className="font-semibold text-foreground">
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
                <span className="text-muted-foreground font-medium">
                  Version {identityDoc.versionNo || 1}
                </span>
              </div>
            </div>

            {/* Actions Bar */}
            <div className="flex items-center justify-between pt-3 border-t border-border">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => onView(identityDoc)}
                  className="min-h-[44px] px-3 py-1.5 text-xs font-semibold text-foreground hover:text-foreground dark:hover:text-white bg-muted hover:bg-muted rounded-lg transition-colors flex items-center gap-1.5"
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
                    className="min-h-[44px] px-3 py-1.5 text-xs font-semibold text-foreground hover:text-foreground dark:hover:text-white bg-muted hover:bg-muted rounded-lg transition-colors flex items-center gap-1.5"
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
                  className="min-h-[44px] px-3 py-1.5 text-xs font-semibold text-foreground hover:text-foreground dark:hover:text-white bg-muted hover:bg-muted rounded-lg transition-colors flex items-center gap-1.5"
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
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground dark:hover:text-white rounded-lg hover:bg-muted dark:hover:bg-slate-800 transition-colors"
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
          <div className="flex-1 max-h-[230px]  flex flex-col items-center justify-center px-5 py-8 border border-dashed border-border rounded-xl text-center bg-muted/25">
            <div className="mb-3 size-10 rounded-full border border-border bg-card flex items-center justify-center text-foreground/70">
              <Shield className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                No {activeIdentityType === "EMIRATES_ID" ? "Emirates ID" : "National ID"} uploaded
              </p>
              <p className="text-xs text-muted-foreground max-w-[260px] leading-relaxed">
                We read the dates from the document for you. Front and Back (optional) supported.
              </p>
            </div>
            {canManage && (
              <Button
                type="button"
                variant="default"
                onClick={() => onUpload(activeIdentityType)}
                className="h-9 px-4 py-2 text-xs font-semibold text-white bg-secondary hover:bg-secondary-dark rounded-xl shadow-xs transition-all flex items-center gap-2 mt-4"
              >
                <Upload className="w-3.5 h-3.5" />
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
        className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 transition-all"
        data-testid="required-card-passport"
      >
        {/* Card Header */}
        <div className="mb-4">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Required Document 2
            </span>
            <span className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
              Mandatory
            </span>
          </div>
          <div className="flex flex-wrap items-baseline gap-2 mt-1.5">
            <h3 className="text-base font-bold text-foreground">
              Passport
            </h3>
            <span className="text-xs text-muted-foreground font-normal">
              Single side (MRZ data page)
            </span>
          </div>
        </div>

        {/* Card Body */}
        {passportDoc ? (
          /* FILLED STATE */
          <div className="flex-1 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              {/* Document Number and Expiry Status */}
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
                    Passport Number
                  </span>
                  <span className="text-base font-mono font-bold text-foreground tracking-wide">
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
              <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-muted border border-border text-xs">
                <div>
                  <span className="text-[11px] text-muted-foreground block">
                    Valid from
                  </span>
                  <span className="font-semibold text-foreground">
                    {passportDoc.issueDate
                      ? formatDate(passportDoc.issueDate)
                      : "—"}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-muted-foreground block">
                    Expiry date
                  </span>
                  <span className="font-semibold text-foreground">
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
                <span className="text-muted-foreground font-medium">
                  Version {passportDoc.versionNo || 1}
                </span>
              </div>
            </div>

            {/* Actions Bar */}
            <div className="flex items-center justify-between pt-3 border-t border-border">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => onView(passportDoc)}
                  className="min-h-[44px] px-3 py-1.5 text-xs font-semibold text-foreground hover:text-foreground dark:hover:text-white bg-muted hover:bg-muted rounded-lg transition-colors flex items-center gap-1.5"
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
                    className="min-h-[44px] px-3 py-1.5 text-xs font-semibold text-foreground hover:text-foreground dark:hover:text-white bg-muted hover:bg-muted rounded-lg transition-colors flex items-center gap-1.5"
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
                  className="min-h-[44px] px-3 py-1.5 text-xs font-semibold text-foreground hover:text-foreground dark:hover:text-white bg-muted hover:bg-muted rounded-lg transition-colors flex items-center gap-1.5"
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
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground dark:hover:text-white rounded-lg hover:bg-muted dark:hover:bg-slate-800 transition-colors"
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
          <div className="flex-1 max-h-[230px]  flex flex-col items-center justify-center px-5 py-8 border border-dashed border-border rounded-xl text-center bg-muted/25">
            <div className="mb-3 size-10 rounded-full border border-border bg-card flex items-center justify-center text-foreground/70">
              <FileText className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                No Passport uploaded
              </p>
              <p className="text-xs text-muted-foreground max-w-[260px] leading-relaxed">
                We read the dates from the document for you. Check digits verify accuracy.
              </p>
            </div>
            {canManage && (
              <Button
                type="button"
                variant="default"
                onClick={() => onUpload("PASSPORT")}
                className="h-9 px-4 py-2 text-xs font-semibold text-white bg-secondary hover:bg-secondary-dark rounded-xl shadow-xs transition-all flex items-center gap-2 mt-4"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Choose file</span>
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

