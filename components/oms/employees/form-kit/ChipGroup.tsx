"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";
import { Plus, Check } from "lucide-react";

interface ChipGroupOption {
  value: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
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
  const selectedValues = Array.isArray(value) ? value : value ? [value] : [];
  const isMulti = mode === "multi";

  const toggleOption = (optValue: string) => {
    if (isDisabled) return;
    if (isMulti) {
      if (selectedValues.includes(optValue)) {
        onChange(selectedValues.filter((v) => v !== optValue));
      } else {
        onChange([...selectedValues, optValue]);
      }
    } else {
      onChange(optValue);
    }
  };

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
      const parent = e.currentTarget.parentElement;
      const targetBtn = parent?.querySelectorAll<HTMLButtonElement>("button")[nextIndex];
      targetBtn?.focus();
    }
  };

  return (
    <div className="space-y-1.5 min-w-0">
      {/* Label */}
      <label className="block text-xs lg:text-[13px] font-medium text-slate-800">
        {label}
        {showRequired && req ? (
          <>
            <span aria-hidden="true" className="ml-1 text-rose-700">*</span>
            <span className="sr-only"> required</span>
          </>
        ) : null}
      </label>

      {/* Uncontained toggle group - identical to SegmentedChoice */}
      <div
        role="group"
        aria-label={label}
        aria-multiselectable={isMulti ? "true" : undefined}
        aria-disabled={isDisabled ? "true" : undefined}
        className={cn(
          "flex flex-wrap items-center gap-2 min-h-11",
          isDisabled ? "opacity-50 pointer-events-none" : ""
        )}
      >
        {options.map((opt, idx) => {
          const isSelected = selectedValues.includes(opt.value);

          return (
            <button
              key={opt.value}
              type="button"
              role="button"
              aria-pressed={isMulti ? isSelected : undefined}
              aria-checked={!isMulti ? isSelected : undefined}
              aria-disabled={isDisabled ? "true" : undefined}
              disabled={isDisabled}
              onClick={() => toggleOption(opt.value)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={cn(
                "relative max-h-10 min-h-8 inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-medium transition-all duration-150 outline-none select-none",
                "focus-visible:ring-2 focus-visible:ring-[#252d55] focus-visible:ring-offset-2 active:scale-[0.97]",
                isSelected
                  ? "border-[#252d55] bg-[#252d55] text-white shadow-xs shadow-[#252d55]/20 font-semibold hover:bg-[#344e96]"
                  : "border-slate-300 bg-white text-slate-700 shadow-2xs hover:bg-slate-50 hover:border-slate-400 hover:text-slate-900",
                isDisabled ? "opacity-50 cursor-not-allowed" : ""
              )}
            >
              {opt.icon && <span className="shrink-0">{opt.icon}</span>}
              {isMulti && isSelected && <Check className="size-3.5 shrink-0" />}
              <span className="text-xs">{opt.label}</span>
            </button>
          );
        })}

        {/* Add new chip button for multi mode */}
        {isMulti && !isDisabled && (
          <button
            type="button"
            onClick={() => onChange([...selectedValues, `new-${Date.now()}`])}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-500 hover:text-slate-800 hover:border-slate-400 hover:bg-slate-50 transition-all cursor-pointer min-h-8 focus-visible:ring-2 focus-visible:ring-[#252d55]"
          >
            <Plus className="size-3.5" />
            <span>Add</span>
          </button>
        )}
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