"use client";

import { AdaptiveDialog } from "@/components/ui/adaptive-dialog";
import * as React from "react";
import { cn } from "@/components/ui/utils";
import { ChevronDown } from "lucide-react";

interface MonthYearFieldProps {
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
  /** Current month-year value */
  value?: { month: number; year: number } | null;
  /** On value change */
  onChange: (value: { month: number; year: number } | null) => void;
  /** Placeholder text */
  placeholder?: string;
  /** Minimum year */
  minYear?: number;
  /** Maximum year */
  maxYear?: number;
  /** Whether to show the required marker */
  showRequired?: boolean;
}

export function MonthYearField({
  label,
  required: req,
  helperText,
  errorText,
  disabled,
  readOnly,
  value,
  onChange,
  placeholder = "Month/Year",
  minYear = 2000,
  maxYear = 2030,
  showRequired = true,
}: MonthYearFieldProps) {
  const isDisabled = disabled || readOnly;
  const [open, setOpen] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const [selectedMonth, setSelectedMonth] = React.useState<number | null>(
    value?.month ?? null
  );
  const [selectedYear, setSelectedYear] = React.useState<number | null>(
    value?.year ?? new Date().getFullYear()
  );

  const displayValue = selectedMonth !== null && selectedYear !== null
    ? `${new Date(selectedYear, selectedMonth - 1, 1).toLocaleString("en-US", { month: "long" })} ${selectedYear}`
    : placeholder;

  return (
    <div className="space-y-1.5 min-w-0 relative">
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

      {/* Month/Year wrapper */}
      <div
        role="button"
        aria-label={label}
        aria-disabled={isDisabled ? "true" : undefined}
        onClick={() => !isDisabled && setOpen(!open)}
        className={cn(
          "relative flex items-center justify-between w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#252d55]/30 focus:border-[#252d55] hover:border-slate-400 cursor-pointer min-h-11 h-11",
          isDisabled && "opacity-50 cursor-not-allowed pointer-events-none",
        )}
      >
        <span className={cn("truncate", !displayValue && "text-slate-400")}>
          {displayValue || placeholder}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "text-slate-400 shrink-0 size-4 transition-transform duration-200",
            open && "rotate-180",
          )}
        />
      </div>

      {/* Month/Year selector */}
      {open && (
        <AdaptiveDialog open={open} onClose={() => setOpen(false)} label="Month/Year selector"
          className={cn(
            "absolute top-full w-full max-w-sm rounded-md border border-slate-300 bg-white shadow-lg z-10 mt-1 max-h-80 overflow-y-auto",
            "focus:outline-none",
            disabled && "pointer-events-none opacity-50",
          )}
        >
          <div className="p-4 border-b border-slate-200">
            <h3 className="text-sm font-medium text-slate-600">Select Month/Year</h3>
          </div>
          <div className="p-4 space-y-3">
            {/* Month dropdown */}
            <div>
              <label className="block text-xs text-slate-500 mb-1">Month</label>
              <select
                value={selectedMonth ?? 1}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className={cn(
                  "rounded border border-slate-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 disabled:pointer-events-none w-full",
                  isDisabled && "disabled:cursor-not-allowed",
                )}
                disabled={isDisabled}
              >
                <option value="" disabled>
                  Select month
                </option>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => (
                  <option
                    key={month}
                    value={month}
                    selected={selectedMonth === month}
                  >
                    {new Date(0, month - 1).toLocaleString("en-US", {
                      month: "long",
                    })}
                  </option>
                ))}
              </select>
            </div>

            {/* Year dropdown */}
            <div>
              <label className="block text-xs text-slate-500 mb-1">Year</label>
              <select
                value={selectedYear ?? new Date().getFullYear()}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className={cn(
                  "rounded border border-slate-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 disabled:pointer-events-none w-full",
                  isDisabled && "disabled:cursor-not-allowed",
                )}
                disabled={isDisabled}
              >
                <option value="" disabled>
                  Select year
                </option>
                {Array.from(
                  { length: maxYear - minYear + 1 },
                  (_, i) => minYear + i
                ).map((year) => (
                  <option
                    key={year}
                    value={year}
                    selected={selectedYear === year}
                  >
                    {year}
                  </option>
                ))}
              </select>
            </div>

            {/* Apply button */}
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onChange({
                    month: selectedMonth ?? new Date().getMonth() + 1,
                    year: selectedYear ?? new Date().getFullYear(),
                  });
                  setOpen(false);
                }}
                className={cn(
                  "flex-1 rounded border border-blue-500 bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-700 hover:bg-blue-100 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400",
                  isDisabled && "opacity-50 pointer-events-none",
                )}
              >
                Apply
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className={cn(
                  "flex-1 rounded border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors focus:outline-none focus:ring-2 focus:ring-slate-300",
                  isDisabled && "opacity-50 pointer-events-none",
                )}
              >
                Cancel
              </button>
            </div>
          </div>
        </AdaptiveDialog>
      )}
    </div>
  );
}