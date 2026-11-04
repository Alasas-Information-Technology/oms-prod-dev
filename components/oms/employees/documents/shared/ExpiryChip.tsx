"use client";

import React from "react";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  MinusCircle,
  HelpCircle,
} from "lucide-react";
import type { ExpiryState } from "@/lib/employee-documents/types";
import { formatDate } from "@/lib/datetime";

export interface ExpiryChipProps {
  state: ExpiryState;
  expiryDate?: string | null;
  daysRemaining?: number | null;
  className?: string;
  showDate?: boolean;
}

/**
 * ExpiryChip displays document validity using BOTH an icon and plain-English text
 * (NEVER color alone, per Spec 8.1 and accessibility rules).
 *
 * All dates formatted as '4 Aug 2026' in Asia/Dubai.
 */
export const ExpiryChip: React.FC<ExpiryChipProps> = ({
  state,
  expiryDate,
  daysRemaining,
  className = "",
  showDate = false,
}) => {
  const formattedDate = expiryDate ? formatDate(expiryDate) : null;

  switch (state) {
    case "VALID": {
      const label =
        showDate && formattedDate
          ? `Valid until ${formattedDate}`
          : daysRemaining !== undefined && daysRemaining !== null && daysRemaining > 0
          ? `Valid (${daysRemaining} days left)`
          : "Valid";

      return (
        <span
          role="status"
          aria-label={`Status: ${label}`}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 ${className}`}
        >
          <CheckCircle2
            className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
            aria-hidden="true"
          />
          <span>{label}</span>
        </span>
      );
    }

    case "EXPIRING": {
      let label = "Expiring soon";
      if (daysRemaining !== undefined && daysRemaining !== null) {
        if (daysRemaining === 0) {
          label = "Expires today";
        } else if (daysRemaining === 1) {
          label = "Expires tomorrow";
        } else if (daysRemaining > 0) {
          label = `Expiring in ${daysRemaining} days`;
        }
      } else if (showDate && formattedDate) {
        label = `Expiring on ${formattedDate}`;
      }

      return (
        <span
          role="status"
          aria-label={`Status: ${label}`}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800 ${className}`}
        >
          <AlertTriangle
            className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0"
            aria-hidden="true"
          />
          <span>{label}</span>
        </span>
      );
    }

    case "EXPIRED": {
      const label =
        showDate && formattedDate
          ? `Expired on ${formattedDate}`
          : daysRemaining !== undefined && daysRemaining !== null && daysRemaining < 0
          ? `Expired (${Math.abs(daysRemaining)} days ago)`
          : "Expired";

      return (
        <span
          role="status"
          aria-label={`Status: ${label}`}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800 ${className}`}
        >
          <XCircle
            className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0"
            aria-hidden="true"
          />
          <span>{label}</span>
        </span>
      );
    }

    case "INCOMPLETE_DATES": {
      return (
        <span
          role="status"
          aria-label="Status: Dates incomplete"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-orange-50 text-orange-800 border border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800 ${className}`}
        >
          <HelpCircle
            className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400 shrink-0"
            aria-hidden="true"
          />
          <span>Dates incomplete</span>
        </span>
      );
    }

    case "NO_EXPIRY":
    default: {
      return (
        <span
          role="status"
          aria-label="Status: No expiry date"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 ${className}`}
        >
          <MinusCircle
            className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0"
            aria-hidden="true"
          />
          <span>No expiry</span>
        </span>
      );
    }
  }
};

