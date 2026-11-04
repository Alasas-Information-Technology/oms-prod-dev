"use client";

import React from "react";
import type { ExtractedRegion } from "@/lib/employee-documents/types";

export interface RegionOverlayProps {
  regions: ExtractedRegion[];
  activeField?: string | null;
  currentPage?: number;
  onSelectRegion?: (field: string) => void;
  className?: string;
}

const FIELD_LABELS: Record<string, string> = {
  documentNumber: "Document number",
  issueDate: "Valid from",
  expiryDate: "Expiry date",
  holderName: "Holder name",
  dateOfBirth: "Date of birth",
};

/**
 * RegionOverlay renders fractional bounding boxes (0..1) over an image preview.
 * Conforming to Spec 6.3 and Prompt DF8 TASK 4.
 */
export const RegionOverlay: React.FC<RegionOverlayProps> = ({
  regions,
  activeField,
  currentPage = 1,
  onSelectRegion,
  className = "",
}) => {
  if (!regions || regions.length === 0) return null;

  // Filter regions for the current page
  const pageRegions = regions.filter((r) => !r.page || r.page === currentPage);

  return (
    <div
      className={`absolute inset-0 pointer-events-none overflow-hidden ${className}`}
      aria-hidden="true"
    >
      {pageRegions.map((region, idx) => {
        const isActive = activeField && region.field === activeField;
        const label = FIELD_LABELS[region.field] || region.field;

        // Convert 0..1 fractions to percentage strings
        const left = `${Math.max(0, Math.min(100, region.x * 100))}%`;
        const top = `${Math.max(0, Math.min(100, region.y * 100))}%`;
        const width = `${Math.max(0, Math.min(100, region.w * 100))}%`;
        const height = `${Math.max(0, Math.min(100, region.h * 100))}%`;

        return (
          <div
            key={`${region.field}-${idx}`}
            onClick={() => onSelectRegion?.(region.field)}
            style={{
              position: "absolute",
              left,
              top,
              width,
              height,
            }}
            className={`pointer-events-auto cursor-pointer transition-all duration-150 rounded border-2 ${
              isActive
                ? "border-emerald-500 bg-emerald-500/20 shadow-md ring-2 ring-emerald-300"
                : "border-indigo-400 bg-indigo-500/10 hover:border-indigo-600 hover:bg-indigo-500/25"
            }`}
            title={`Read: ${label}`}
          >
            <span
              className={`absolute -top-5 start-0 text-[10px] font-semibold px-1.5 py-0.5 rounded shadow-sm whitespace-nowrap ${
                isActive
                  ? "bg-emerald-600 text-white"
                  : "bg-indigo-600 text-white opacity-80 hover:opacity-100"
              }`}
            >
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
};

