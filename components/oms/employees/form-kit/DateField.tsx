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

  // Calculate relative hint
  const relativeHint = showRelativeHint && referenceDate && computedValue
    ? computeRelativeDate(computedValue, referenceDate)
    : null;

  return (
    <div className="space-y-2">
      {/* Label */}
      <label className="block text-sm font-medium text-[#1a1f3d] mb-1">
        {label}
        {req ? (
          <span className="ml-1 text-xs font-semibold text-rose-600">*</span>
        ) : null}
      </label>

      {/* Date field wrapper */}
      <div
        role="textbox"
        aria-invalid={!!errorText}
        aria-disabled={!!isDisabled}
        aria-readonly={!!readOnly}
        className={cn(
          "relative w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-left disabled:opacity-50 disabled:pointer-events-none",
          "h-9",
        )}
      >
        <div
          className={cn(
            "flex items-center rounded-full bg-white px-2.5 py-0.5 text-slate-500 hover:text-slate-700 transition-colors focus:outline-none outline-none",
            isDisabled && "disabled:cursor-not-alloweddisabled:bg-slate-100",
          )}
        >
          <svg
            className="h-4 w-4 text-slate-400 shrink-0"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M9.707 9.707a1 1 0 011.414 0L15.414 14.414a1 1 0 01-1.414 1.414L10.5 11.828 5.828 7.156a1 1 0 01-1.414-1.414z"
              clipRule="evenodd"
            />
          </svg>
          <span
            className={cn(
              "select-none pl-2",
              "text-slate-500 hover:text-slate-700",
              isDisabled && "text-slate-500/50 cursor-not-allowed",
            )}
            onClick={() => setOpen(!open)}
          >
            {computedValue ? (
              <span
                title={computedValue}
                className="truncate max-w-40"
              >{new Date(computedValue).toLocaleDateString()}</span>
            ) : (
              placeholder
            )}
          </span>
          <ChevronDown
            className="h-3.5 w-3.5 text-slate-400 shrink-0 absolute right-2.5"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(!open);
            }}
          />
        </div>

        {/* Relative hint */}
        {showRelativeHint && computedValue && referenceDate && (
          <p
            className={cn(
              "text-xs text-slate-500 mt-0.5",
              "italic",
            )}
            title={relativeHint!}
          >
            {relativeHint}
          </p>
        )}

        {/* Calendar picker */}
        {open && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Date picker"
            className={cn(
              "absolute top-full w-full max-w-md rounded-md border border-slate-300 bg-white shadow-lg z-10 mt-1 max-h-64 overflow-y-auto",
              "focus:outline-none",
              disabled && "pointer-events-none opacity-50",
            )}
          >
            <Calendar
              showOutsideDays
              selected={computedValue ? new Date(computedValue) : undefined}
              onSelect={(date: Date) => {
                setComputedValue(date.toISOString());
                setOpen(false);
                onChange(date);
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