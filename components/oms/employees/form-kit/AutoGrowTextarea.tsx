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
    if (textarea) {
      const scrollHeight = textarea.scrollHeight;
      let newHeight = Math.max(minRows, Math.min(maxRows, Math.ceil(scrollHeight / 20)));
      setHeight(newHeight);
    }
  }, [value, isDisabled, minRows, maxRows]);

  // @ts-ignore
const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    setValue(newValue);
    onChange(newValue);
  };

  return (
    <div className="space-y-1.5">
      {/* Label */}
      <label className="block text-sm font-medium text-[#1a1f3d] mb-1">
        {label}
        {showRequired && req ? (
          <span className="ml-1 text-xs font-semibold text-rose-600">*</span>
        ) : null}
      </label>

      {/* Textarea */}
      // @ts-ignore
      <textarea
        id="auto-grow-textarea"
        rows={height}
        // @ts-ignore
        maxRows={maxRows}
        minRows={minRows}
        value={value}
        onChange={handleChange}
        disabled={isDisabled}
        className={cn(
          "w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none disabled:opacity-50 disabled:pointer-events-none",
          "h-9",
        )}
        aria-disabled={!!isDisabled}
        aria-readonly={!!readOnly}
      /> // type: ignore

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