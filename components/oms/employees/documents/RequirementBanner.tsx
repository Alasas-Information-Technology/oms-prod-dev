"use client";

import React from "react";
import { AlertTriangle, AlertCircle, Clock, Plus, RefreshCw } from "lucide-react";
import type { EvaluatedRequirement } from "@/lib/employee-documents/types";

export interface RequirementBannerProps {
  requirements: EvaluatedRequirement[];
  onAddRequirement?: (typeCode: string) => void;
  className?: string;
}

/**
 * RequirementBanner displays a prominent notification when mandatory documents
 * are missing, expired, or approaching expiry.
 * Conforming to Spec Section 8.1.
 */
export const RequirementBanner: React.FC<RequirementBannerProps> = ({
  requirements,
  onAddRequirement,
  className = "",
}) => {
  if (!requirements || requirements.length === 0) return null;

  // Filter for mandatory requirements that need attention
  const missing = requirements.filter(
    (r) => r.requirementLevel === "MANDATORY" && r.state === "MISSING"
  );
  const expired = requirements.filter(
    (r) => r.requirementLevel === "MANDATORY" && r.state === "EXPIRED"
  );
  const incomplete = requirements.filter(
    (r) => r.requirementLevel === "MANDATORY" && r.state === "INCOMPLETE_DATES"
  );
  const expiring = requirements.filter(
    (r) => r.requirementLevel === "MANDATORY" && r.state === "EXPIRING"
  );

  // If all mandatory requirements are valid, hide banner
  if (
    missing.length === 0 &&
    expired.length === 0 &&
    incomplete.length === 0 &&
    expiring.length === 0
  ) {
    return null;
  }

  // 1. Expired has highest urgency (Red/Rose)
  if (expired.length > 0) {
    const doc = expired[0];
    const defaultTypeCode =
      doc.requirementCode === "PASSPORT" ? "PASSPORT" : "EMIRATES_ID";

    return (
      <div
        role="alert"
        aria-live="polite"
        className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl border border-rose-200 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/30 text-rose-950 dark:text-rose-200 ${className}`}
      >
        <div className="flex items-start gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-rose-200/80 bg-white/80 text-rose-600 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-400">
            <AlertCircle className="w-4 h-4" />
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">
              {doc.displayName} has expired
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              A valid document is required for official compliance and records.
            </p>
          </div>
        </div>
        {onAddRequirement && (
          <button
            type="button"
            onClick={() => onAddRequirement(doc.satisfiedByTypeCode || defaultTypeCode)}
            className="h-9 px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 dark:bg-rose-700 dark:hover:bg-rose-600 rounded-xl shadow-xs transition-colors flex items-center gap-1.5 shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Replace {doc.displayName}</span>
          </button>
        )}
      </div>
    );
  }

  // 2. Missing mandatory documents (Amber/Orange)
  if (missing.length > 0) {
    const count = missing.length;
    const names = missing.map((m) => m.displayName).join(" and ");
    const firstMissing = missing[0];
    const defaultTypeCode =
      firstMissing.requirementCode === "PASSPORT" ? "PASSPORT" : "EMIRATES_ID";

    return (
      <div
        role="alert"
        aria-live="polite"
        className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl border border-amber-200/80 bg-amber-50/60 dark:border-amber-900/50 dark:bg-amber-950/25 text-foreground ${className}`}
      >
        <div className="flex items-start gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-amber-200/80 bg-white/80 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-400">
            <AlertTriangle className="w-4 h-4" />
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">
              {count === 1
                ? `1 required document is missing. Add ${names}.`
                : `${count} required documents are missing: ${names}.`}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Both an identity card and a passport are required to create or complete the profile.
            </p>
          </div>
        </div>
        {onAddRequirement && (
          <button
            type="button"
            onClick={() => onAddRequirement(defaultTypeCode)}
            className="h-9 px-4 py-2 text-xs font-semibold text-white bg-secondary hover:bg-secondary-dark rounded-xl shadow-xs transition-colors flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add {firstMissing.displayName}</span>
          </button>
        )}
      </div>
    );
  }

  // 3. Incomplete dates
  if (incomplete.length > 0) {
    const doc = incomplete[0];
    const defaultTypeCode =
      doc.requirementCode === "PASSPORT" ? "PASSPORT" : "EMIRATES_ID";

    return (
      <div
        role="alert"
        aria-live="polite"
        className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-xl border border-orange-300 bg-orange-50/90 dark:border-orange-900/60 dark:bg-orange-950/30 text-orange-950 dark:text-orange-200 ${className}`}
      >
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold">
              {doc.displayName} has incomplete dates or number
            </p>
            <p className="text-xs text-orange-800 dark:text-orange-300 mt-0.5">
              Document number, valid from date, and expiry date must be entered.
            </p>
          </div>
        </div>
        {onAddRequirement && (
          <button
            type="button"
            onClick={() => onAddRequirement(doc.satisfiedByTypeCode || defaultTypeCode)}
            className="min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg shadow-sm transition-colors shrink-0"
          >
            Complete details
          </button>
        )}
      </div>
    );
  }

  // 4. Expiring soon (Amber warning)
  if (expiring.length > 0) {
    const doc = expiring[0];
    const defaultTypeCode =
      doc.requirementCode === "PASSPORT" ? "PASSPORT" : "EMIRATES_ID";

    return (
      <div
        role="alert"
        aria-live="polite"
        className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-xl border border-amber-200 bg-amber-50/70 dark:border-amber-900/40 dark:bg-amber-950/20 text-amber-900 dark:text-amber-200 ${className}`}
      >
        <div className="flex items-start gap-3">
          <Clock className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold">
              {doc.displayName} is expiring in {doc.daysRemaining} days
            </p>
            <p className="text-xs text-amber-700 dark:text-amber-300 mt-0.5">
              Make sure to obtain and upload a renewal document before it lapses.
            </p>
          </div>
        </div>
        {onAddRequirement && (
          <button
            type="button"
            onClick={() => onAddRequirement(doc.satisfiedByTypeCode || defaultTypeCode)}
            className="min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-amber-300 hover:bg-amber-50 dark:bg-slate-800 dark:text-slate-100 rounded-lg shadow-xs transition-colors shrink-0"
          >
            Replace {doc.displayName}
          </button>
        )}
      </div>
    );
  }

  return null;
};

