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
  /** Controlled value */
  value?: string;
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
  value: controlledValue,
  defaultValue = "",
  onChange,
  maxRows = 10,
  minRows = 3,
  showRequired = true,
}: AutoGrowTextareaProps) {
  const isDisabled = disabled || readOnly;
  const isControlled = controlledValue !== undefined;
  const [internalValue, setInternalValue] = React.useState<string>(defaultValue);
  const currentValue = isControlled ? controlledValue : internalValue;
  const [height, setHeight] = React.useState<number>(minRows);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  // Update height based on content
  React.useEffect(() => {
    if (isDisabled) {
      setHeight(minRows);
      return;
    }
    const lines = (currentValue || "").split("\n").length;
    const textarea = textareaRef.current;
    const scrollRows = textarea && textarea.scrollHeight > 0 ? Math.ceil(textarea.scrollHeight / 24) : 0;
    const calculatedRows = Math.max(lines, scrollRows);
    const newHeight = Math.max(minRows, Math.min(maxRows, calculatedRows));
    setHeight(newHeight);
  }, [currentValue, isDisabled, minRows, maxRows]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    if (!isControlled) {
      setInternalValue(newValue);
    }
    onChange(newValue);
  };

  const textareaId = React.useId();

  return (
    <div className="space-y-1.5 min-w-0">
      {/* Label */}
      <label htmlFor={textareaId} className="block text-sm font-medium text-slate-800">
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
        id={textareaId}
        ref={textareaRef}
        rows={height}
        value={currentValue}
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