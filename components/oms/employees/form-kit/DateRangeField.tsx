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
    <div className="space-y-1.5 min-w-0">
      {/* Label */}
      <label className="block text-sm font-medium text-slate-800">
        {label}
        {req ? (
          <>
            <span aria-hidden="true" className="ml-1 text-rose-700">*</span>
            <span className="sr-only"> required</span>
          </>
        ) : null}
      </label>

      {/* Date range inputs */}
      <div className="space-y-2">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input
            type="text"
            placeholder="Start date"
            disabled={isDisabled}
            aria-disabled={isDisabled ? "true" : undefined}
            aria-readonly={!!readOnly}
            value={value?.start ? String(value.start).slice(0, 10) : ""}
            onChange={(e) => onChange({ ...value, start: e.target.value, end: value?.end || "" })}
            className={cn(
              "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#252d55] min-h-11",
              isDisabled && "opacity-50 disabled:opacity-50 cursor-not-allowed",
            )}
          />
          <input
            type="text"
            placeholder="End date"
            disabled={isDisabled}
            aria-disabled={isDisabled ? "true" : undefined}
            aria-readonly={!!readOnly}
            value={value?.end ? String(value.end).slice(0, 10) : ""}
            onChange={(e) => onChange({ start: value?.start || "", end: e.target.value })}
            className={cn(
              "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#252d55] min-h-11",
              isDisabled && "opacity-50 disabled:opacity-50 cursor-not-allowed",
            )}
          />
        </div>

        {/* Preset pills */}
        {presets && presets.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {presets.map((preset) => (
              <button
                key={preset.label}
                type="button"
                disabled={isDisabled}
                onClick={() => {
                  onChange({ start: preset.start, end: preset.end });
                }}
                className={cn(
                  "inline-flex items-center rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors focus:outline-none focus:ring-2 focus:ring-[#252d55]",
                  isDisabled && "opacity-50 cursor-not-allowed pointer-events-none",
                )}
              >
                {preset.label}
              </button>
            ))}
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