"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";

interface ChipGroupOption {
  value: string;
  label: string;
  description?: string;
}

interface ChipGroupProps {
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
  /** Selected values (single) or array of selected values (multi) */
  value: string | string[];
  /** On value change */
  onChange: (value: string | string[]) => void;
  /** Available options */
  options: ChipGroupOption[];
  /** Whether single or multi mode */
  mode?: "single" | "multi";
  /** Whether to show the required marker */
  showRequired?: boolean;
}

export function ChipGroup({
  label,
  required: req,
  helperText,
  errorText,
  disabled,
  readOnly,
  value,
  onChange,
  options,
  mode = "single",
  showRequired = true,
}: ChipGroupProps) {
  const isDisabled = disabled || readOnly;
  const selectedValues = Array.isArray(value) ? value : [value];
  const isMulti = mode === "multi";

  return (
    <div className="space-y-1.5">
      {/* Label */}
      <label className="block text-sm font-medium text-[#1a1f3d] mb-1">
        {label}
        {showRequired && req ? (
          <span className="ml-1 text-xs font-semibold text-rose-600">*</span>
        ) : null}
      </label>

      {/* Chip group */}
      <div
        role="group"
        aria-multiselectable={isMulti}
        aria-disabled={!!isDisabled}
        aria-readonly={!!readOnly}
        className={cn(
          "relative w-full rounded-md border border-slate-300 bg-white",
          isDisabled ? "opacity-50 pointer-events-none" : "",
          "h-9",
        )}
      >
        {options.map((opt, idx) => {
          const isSelected = selectedValues.includes(opt.value);
          const selected = isSelected ? true : undefined;

          return (
            <div
              key={opt.value}
              className={cn(
                "flex items-center rounded-full border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500",
                isSelected
                  ? "bg-blue-50 text-blue-700 border-blue-500"
                  : "",
              )}
            >
              <span className={cn("flex items-center gap-1.5", isSelected && "text-blue-700")}>
                {opt.label}
              </span>
            </div>
          );
        })}

        {/* Add new chip button for multi mode */}
        {isMulti && (
          <div
            onClick={() => onChange([...selectedValues, `new-${Date.now()}`])}
            className="flex items-center justify-center rounded-full border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-400 hover:bg-slate-50 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <span>+ Add</span>
          </div>
        )}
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