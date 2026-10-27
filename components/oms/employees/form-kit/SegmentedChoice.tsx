"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";

interface SegmentedChoiceProps {
  /** Label displayed next to the control */
  label: string;
  /** Whether the field is required */
  required?: boolean;
  /** Helper text displayed below */
  helperText?: string;
  /** Error text displayed below */
  errorText?: string;
  /** Whether the field is disabled */
  disabled?: boolean;
  /** Whether the field is read-only */
  readOnly?: boolean;
  /** Selected value */
  value: string;
  /** On value change */
  onChange: (value: string) => void;
  /** Available options */
  options: { value: string; label: string; description?: string }[];
  /** Whether to show the required marker */
  showRequired?: boolean;
}

export function SegmentedChoice({
  label,
  required: req,
  helperText,
  errorText,
  disabled,
  readOnly,
  value,
  onChange,
  options,
  showRequired = true,
}: SegmentedChoiceProps) {
  const isDisabled = disabled || readOnly;

  return (
    <div className="space-y-1.5">
      {/* Label */}
      <label className="block text-sm font-medium text-[#1a1f3d] mb-1">
        {label}
        {showRequired && req ? (
          <span className="ml-1 text-xs font-semibold text-rose-600">*</span>
        ) : null}
      </label>

      {/* Segmented control */}
      <div
        role="group"
        aria-disabled={!!isDisabled}
        aria-readonly={!!readOnly}
        className={cn(
          "relative w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 disabled:pointer-events-none",
          "h-9",
        )}
      >
        {options.map((opt, idx) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              "flex flex-1 items-center justify-center rounded-sm bg-white px-2 py-1 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500",
              isDisabled
                ? "disabled:cursor-not-allowed disabled:opacity-40"
                : "",
            )}
            disabled={isDisabled}
            aria-disabled={!!isDisabled}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Helper text */}
      {helperText && (
        <p className="text-xs text-slate-500">{helperText}</p>
      )}

      {/* Error text */}
      {errorText && (
        <p className="text-xs text-rose-600">{errorText}</p>
      )}
    </div>
  );
}