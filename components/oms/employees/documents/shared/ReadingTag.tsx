"use client";

import React from "react";
import { ShieldCheck, Sparkles, UserCheck } from "lucide-react";
import type { ReadingTagState } from "@/lib/employee-documents/types";

export interface ReadingTagProps {
  state?: ReadingTagState | null;
  className?: string;
  fieldLabel?: string;
}

/**
 * ReadingTag displays the source / verification status of a pre-filled field.
 *
 * States (Spec 6.3):
 * - verified: "Read from the machine-readable zone ✓"
 * - read: "Read from the document. Please check"
 * - changed: "Changed by you"
 * - none: absent (typed manually or no reading)
 */
export const ReadingTag: React.FC<ReadingTagProps> = ({
  state = "none",
  className = "",
  fieldLabel,
}) => {
  if (!state || state === "none") {
    return null;
  }

  switch (state) {
    case "verified":
      return (
        <span
          role="note"
          aria-label={
            fieldLabel
              ? `${fieldLabel}: Read from the machine-readable zone, check digit verified`
              : "Read from the machine-readable zone, check digit verified"
          }
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-800 ${className}`}
        >
          <ShieldCheck
            className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
            aria-hidden="true"
          />
          <span>Read from the machine-readable zone ✓</span>
        </span>
      );

    case "read":
      return (
        <span
          role="note"
          aria-label={
            fieldLabel
              ? `${fieldLabel}: Read from the document, please check`
              : "Read from the document, please check"
          }
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/30 dark:text-indigo-300 dark:border-indigo-800 ${className}`}
        >
          <Sparkles
            className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400 shrink-0"
            aria-hidden="true"
          />
          <span>Read from the document. Please check</span>
        </span>
      );

    case "changed":
      return (
        <span
          role="note"
          aria-label={
            fieldLabel
              ? `${fieldLabel}: Changed by you`
              : "Changed by you"
          }
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-800 ${className}`}
        >
          <UserCheck
            className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0"
            aria-hidden="true"
          />
          <span>Changed by you</span>
        </span>
      );

    default:
      return null;
  }
};

