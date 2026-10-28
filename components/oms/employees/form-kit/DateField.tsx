"use client";

import * as React from "react";
import * as DayPickerReact from "react-day-picker";
import { cn } from "@/components/ui/utils";
import { Calendar } from "@/components/ui/calendar";
import { ChevronLeft, ChevronRight, ChevronDown } from "lucide-react";

interface DateFieldProps {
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
  /** Current date value (ISO string or null) */
  value?: string | Date | null;
  /** On value change */
  onChange: (value: string | Date | null) => void;
  /** Placeholder text */
  placeholder?: string;
  /** Minimum selectable date */
  minDate?: Date | string;
  /** Maximum selectable date */
  maxDate?: Date | string;
  /** Whether to show relative hint (e.g. "3 days ago") */
  showRelativeHint?: boolean;
  /** Reference date for relative calculation */
  referenceDate?: Date;
}

export function DateField({
  label,
  required: req,
  helperText,
  errorText,
  disabled,
  readOnly,
  value,
  onChange,
  placeholder = "Select date",
  minDate,
  maxDate,
  showRelativeHint = true,
  referenceDate,
}: DateFieldProps) {
  const isDisabled = disabled || readOnly;
  const [open, setOpen] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const [computedValue, setComputedValue] = React.useState<string | null>(
    value ? new Date(value).toISOString() : null
  );

  const fieldId = React.useId();
  // Calculate relative hint
  const relativeHint = showRelativeHint && referenceDate && computedValue
    ? computeRelativeDate(computedValue, referenceDate)
    : null;

  return (
    <div className="space-y-1.5 min-w-0">
      {/* Label */}
      <label htmlFor={fieldId} className="block text-sm font-medium text-slate-800">
        {label}
        {req ? (
          <span className="ml-1 text-xs font-semibold text-rose-600">*</span>
        ) : null}
      </label>

      {/* Date field wrapper */}
      <div className="relative">
        <div className="relative flex items-center">
          <input
            id={fieldId}
            aria-label={label}
            type="text"
            placeholder={placeholder}
            disabled={isDisabled}
            aria-disabled={isDisabled ? "true" : undefined}
            aria-readonly={!!readOnly}
            value={computedValue ? computedValue.slice(0, 10) : ""}
            onChange={(e) => {
              const val = e.target.value;
              setComputedValue(val);
              onChange(val);
            }}
            onFocus={() => {
              if (!isDisabled) setOpen(true);
            }}
            className={cn(
              "w-full rounded-md border border-slate-300 bg-white px-3 py-2 pr-10 text-sm font-medium text-slate-900 outline-none transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#252d55]/30 focus:border-[#252d55] hover:border-slate-400 min-h-11 h-11",
              isDisabled && "opacity-50 disabled:opacity-50 cursor-not-allowed",
            )}
          />
          <button
            type="button"
            disabled={isDisabled}
            onClick={() => setOpen(!open)}
            aria-label="Toggle calendar"
            className="absolute right-2.5 p-1 text-slate-400 hover:text-slate-600 focus:outline-none"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>

        {/* Relative hint */}
        {showRelativeHint && computedValue && referenceDate && (
          <p
            className="text-xs text-slate-500 mt-1 italic"
            title={relativeHint || undefined}
          >
            {relativeHint}
          </p>
        )}

        {/* Calendar picker */}
        {open && !isDisabled && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Date picker"
            className="absolute top-full z-20 mt-1 rounded-md border border-slate-300 bg-white shadow-lg p-2 focus:outline-none"
          >
            <Calendar
              showOutsideDays
              selected={computedValue ? new Date(computedValue) : undefined}
              onSelect={(date: Date | undefined) => {
                if (date) {
                  const iso = date.toISOString().slice(0, 10);
                  setComputedValue(iso);
                  setOpen(false);
                  onChange(iso);
                }
              }}
              disabled={isDisabled}
            />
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

/**
 * Compute relative date string (e.g. "3 days ago", "in 2 weeks")
 */
function computeRelativeDate(
  date: string | Date,
  reference: Date
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const r = reference;
  const diffMs = Math.abs(d.getTime() - r.getTime());
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays === -1) return "Yesterday";
  if (diffDays > 0) return `in ${diffDays} days`;
  if (diffDays > -7) return `${Math.abs(diffDays)} days ago`;
  if (diffDays > -30) {
    const weeks = Math.floor(diffDays / 7);
    return `${weeks} ${weeks === 1 ? "week" : "weeks"} ago`;
  }
  const months = Math.floor(diffDays / 30);
  return `${months} ${months === 1 ? "month" : "months"} ago`;
}