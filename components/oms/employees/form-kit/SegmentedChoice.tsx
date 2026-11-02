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
  options: { value: string; label: string; description?: string; icon?: React.ReactNode }[];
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

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      nextIndex = (index + 1) % options.length;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      nextIndex = (index - 1 + options.length) % options.length;
    }
    if (nextIndex >= 0) {
      onChange(options[nextIndex].value);
      const parent = e.currentTarget.parentElement;
      const targetBtn = parent?.querySelectorAll<HTMLButtonElement>("button")[nextIndex];
      targetBtn?.focus();
    }
  };

  return (
    <div className="space-y-1.5 min-w-0">
      {/* Label */}
      <label className="block text-sm font-medium text-slate-800">
        {label}
        {showRequired && req ? (
          <>
            <span aria-hidden="true" className="ml-1 text-rose-700">*</span>
            <span className="sr-only"> required</span>
          </>
        ) : null}
      </label>

      {/* Uncontained toggle group */}
      <div
        role="radiogroup"
        aria-label={label}
        aria-disabled={!!isDisabled}
        aria-readonly={!!readOnly}
        className={cn(
          "flex flex-wrap items-center gap-2 min-h-11",
          isDisabled ? "opacity-50 pointer-events-none" : ""
        )}
      >
        {options.map((opt, idx) => {
          const isSelected = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={opt.label}
              onClick={() => onChange(opt.value)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={cn(
                "relative inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-medium transition-all duration-150 outline-none select-none min-h-11",
                "focus-visible:ring-2 focus-visible:ring-[#252d55] focus-visible:ring-offset-2 active:scale-[0.97]",
                isSelected
                  ? "border-[#252d55] bg-[#252d55] text-white shadow-xs shadow-[#252d55]/20 font-semibold hover:bg-[#344e96]"
                  : "border-slate-300 bg-white text-slate-700 shadow-2xs hover:bg-slate-50 hover:border-slate-400 hover:text-slate-900",
                isDisabled ? "opacity-50 cursor-not-allowed" : ""
              )}
              disabled={isDisabled}
              aria-disabled={!!isDisabled}
            >
              {opt.icon && <span className="shrink-0">{opt.icon}</span>}
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>

      {/* Helper text */}
      {helperText && <p className="text-xs text-slate-500">{helperText}</p>}

      {/* Error text */}
      {errorText && (
        <p role="alert" className="text-xs text-rose-600">
          {errorText}
        </p>
      )}
    </div>
  );
}