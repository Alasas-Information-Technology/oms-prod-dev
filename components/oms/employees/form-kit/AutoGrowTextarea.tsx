"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";

interface AutoGrowTextareaProps {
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
  /** Initial value */
  defaultValue?: string;
  /** On value change */
  onChange: (value: string) => void;
  /** Maximum height in rows */
  maxRows?: number;
  /** Minimum height in rows */
  minRows?: number;
  /** Whether to show the required marker */
  showRequired?: boolean;
}

export function AutoGrowTextarea({
  label,
  required: req,
  helperText,
  errorText,
  disabled,
  readOnly,
  defaultValue = "",
  onChange,
  maxRows = 10,
  minRows = 3,
  showRequired = true,
}: AutoGrowTextareaProps) {
  const isDisabled = disabled || readOnly;
  const [value, setValue] = React.useState<string>(defaultValue);
  const [height, setHeight] = React.useState<number>(minRows);

  // Update height based on content
  React.useEffect(() => {
    if (isDisabled) {
      setHeight(minRows);
      return;
    }
    const textarea = document.getElementById("auto-grow-textarea") as HTMLTextAreaElement;
    const lines = (value || "").split("\n").length;
    const scrollRows = textarea && textarea.scrollHeight > 0 ? Math.ceil(textarea.scrollHeight / 24) : 0;
    const calculatedRows = Math.max(lines, scrollRows);
    const newHeight = Math.max(minRows, Math.min(maxRows, calculatedRows));
    setHeight(newHeight);
  }, [value, isDisabled, minRows, maxRows]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    setValue(newValue);
    onChange(newValue);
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

      {/* Textarea */}
      <textarea
        id="auto-grow-textarea"
        rows={height}
        value={value}
        onChange={handleChange}
        disabled={isDisabled}
        className={cn(
          "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#252d55] resize-none min-h-11",
          isDisabled && "opacity-50 disabled:opacity-50 cursor-not-allowed",
        )}
        aria-disabled={isDisabled ? "true" : undefined}
        aria-readonly={!!readOnly}
      />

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