"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";
import { Calendar } from "@/components/ui/calendar";
import { ChevronLeft, ChevronRight, ChevronDown } from "lucide-react";

interface DateRangePreset {
  label: string;
  start: string; // ISO string
  end: string; // ISO string
}

interface DateRangeFieldProps {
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
  /** Current date range value */
  value?: { start: string | Date | null; end: string | Date | null };
  /** On value change */
  onChange: (value: { start: string | Date | null; end: string | Date | null }) => void;
  /** Available presets */
  presets?: DateRangePreset[];
  /** Whether to show applied preset label */
  showPresetLabel?: boolean;
}

export function DateRangeField({
  label,
  required: req,
  helperText,
  errorText,
  disabled,
  readOnly,
  value,
  onChange,
  presets: providedPresets,
  showPresetLabel = true,
}: DateRangeFieldProps) {
  const isDisabled = disabled || readOnly;
  const defaults = {
    start: value?.start ? new Date(value.start) : new Date(0),
    end: value?.end ? new Date(value.end) : new Date(new Date().setHours(23, 59, 59, 999)),
  };

  const presets = providedPresets || [
    { label: "Today", start: (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.toISOString(); })(), end: (() => { const d = new Date(); d.setHours(23, 59, 59, 999); return d.toISOString(); })(), },
    { label: "Yesterday", start: (() => { const d = new Date(); d.setDate(d.getDate() - 1); return d.toISOString(); })(), end: (() => { const d = new Date(); d.setDate(d.getDate() - 1); d.setHours(23, 59, 59, 999); return d.toISOString(); })(), },
    { label: "This Week", start: new Date(new Date().setDate(1)).toISOString(), end: new Date().toISOString() },
    { label: "Last Week", start: new Date(new Date().setDate(new Date().getDate() - 6)).toISOString(), end: new Date(new Date().setDate(new Date().getDate() - 1)).toISOString() },
    { label: "This Month", start: new Date(new Date().setDate(1)).toISOString(), end: new Date(new Date().setMonth(new Date().getMonth() + 1, 0)).toISOString() },
  ];

  const [open, setOpen] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const [selectedPreset, setSelectedPreset] = React.useState<string | null>(null);

  const formatDate = (d: Date | string | null) =>
    d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "Start date";

  const calculateDuration = (): string => {
    if (!value?.start || !value?.end) return "";
    const start = new Date(value.start);
    const end = new Date(value.end);
    const diffMs = end.getTime() - start.getTime();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    return diffDays <= 0 ? "0 days" : `${diffDays} day${diffDays !== 1 ? "s" : ""}`;
  };

  return (
    <div className="space-y-2">
      {/* Label */}
      <label className="block text-sm font-medium text-[#1a1f3d] mb-1">
        {label}
        {req ? (
          <span className="ml-1 text-xs font-semibold text-rose-600">*</span>
        ) : null}
      </label>

      {/* Date range wrapper */}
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
            isDisabled && "disabled:cursor-not-allowed disabled:bg-slate-100",
          )}
        >
          <svg
            className="h-4 w-4 text-slate-400 shrink-0 me-2"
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
            )}
            onClick={() => setOpen(!open)}
          >
            {value?.start
              ? `${value.start != null ? formatDate(new Date(value.start)) : "Start"} – ${value.end != null ? formatDate(new Date(value.end)) : "End"}`
              : "Start – End date"}
          </span>
          <ChevronDown
            className="h-3.5 w-3.5 text-slate-400 shrink-0"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(!open);
            }}
          />
        </div>

        {/* Preset pills under the input */}
        {showPresetLabel && (
          <div className="mt-1 flex gap-1.5">
            {presets.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  const start = new Date(preset.start);
                  const end = new Date(preset.end);
                  onChange({ start: start.toISOString(), end: end.toISOString() });
                  setOpen(false);
                }}
                className={cn(
                  "inline-flex items-center rounded-full border border-slate-300 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500",
                  selectedPreset === preset.label
                    ? "bg-blue-50 text-blue-700 border-blue-500"
                    : "",
                  disabled && "opacity-50 pointer-events-none",
                )}
              >
                {preset.label}
              </button>
            ))}
          </div>
        )}

        {/* Calendar start date picker */}
        {open && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Date range picker start"
            className={cn(
              "absolute top-full w-full max-w-md rounded-md border border-slate-300 bg-white shadow-lg z-10 mt-1 max-h-64 overflow-y-auto",
              "focus:outline-none",
              disabled && "pointer-events-none opacity-50",
            )}
          >
            <Calendar
              showOutsideDays
              selected={{ from: new Date(defaults.start), to: new Date(defaults.start) }}
              // @ts-ignore
onSelect={(date: { from: Date; to: Date }) => {
                // When start is selected, auto-select end as same day or 7 days later
                const fromDate = date.from;
                const endDate = new Date(fromDate);
                endDate.setDate(endDate.getDate() + 7);
                onChange({ start: fromDate.toISOString(), end: endDate.toISOString() });
                setOpen(false);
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

      {/* Duration display */}
      {showPresetLabel && value?.start && value?.end && (
        <p className="text-xs text-slate-500 mt-1">
          Duration: {calculateDuration()}
        </p>
      )}
    </div>
  );
}