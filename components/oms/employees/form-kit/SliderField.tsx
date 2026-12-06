"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";

interface SliderFieldProps {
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
  /** Current value */
  value?: number | string;
  /** On value change */
  onChange: (value: number) => void;
  /** Minimum slider value */
  min?: number;
  /** Maximum slider value */
  max?: number;
  /** Step increment */
  step?: number;
  /** Unit of measurement (e.g. "cm", "kg") */
  unit?: string;
  /** Whether to show the required marker */
  showRequired?: boolean;
  /** Data testid or fieldKey */
  fieldKey?: string;
}

export function SliderField({
  label,
  required: req,
  helperText,
  errorText,
  disabled,
  readOnly,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  unit = "",
  showRequired = true,
  fieldKey,
}: SliderFieldProps) {
  const isDisabled = disabled || readOnly;
  const numValue = value === "" || value == null || isNaN(Number(value)) ? min : Number(value);
  const clampedValue = Math.min(Math.max(numValue, min), max);

  // Percentage for background gradient fill
  const percentage = max > min ? Math.max(0, Math.min(100, ((clampedValue - min) / (max - min)) * 100)) : 0;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (isDisabled) return;
    let nextValue = clampedValue;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      nextValue = Math.min(max, clampedValue + step);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      nextValue = Math.max(min, clampedValue - step);
    } else if (e.key === "PageUp") {
      e.preventDefault();
      nextValue = Math.min(max, clampedValue + step * 10);
    } else if (e.key === "PageDown") {
      e.preventDefault();
      nextValue = Math.max(min, clampedValue - step * 10);
    } else if (e.key === "Home") {
      e.preventDefault();
      nextValue = min;
    } else if (e.key === "End") {
      e.preventDefault();
      nextValue = max;
    }
    if (nextValue !== clampedValue) {
      onChange(nextValue);
    }
  };

  const id = fieldKey ? `field-${fieldKey}` : React.useId();
  const errorId = `${id}-error`;

  return (
    <div className="space-y-2 min-w-0">
      {/* Header with Label and Value Badge */}
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="block text-sm font-medium text-[#1a1f3d]">
          {label}
          {showRequired && req ? (
            <>
              <span aria-hidden="true" className="ml-1 text-xs font-semibold text-rose-600">*</span>
              <span className="sr-only"> required</span>
            </>
          ) : null}
        </label>
        <span
          data-testid={fieldKey ? `${fieldKey}-value` : undefined}
          className={cn(
            "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold transition-all duration-200",
            clampedValue > min
              ? "bg-[#252d55] text-white shadow-xs"
              : "bg-slate-100 text-slate-600 border border-slate-200"
          )}
        >
          {clampedValue} {unit}
        </span>
      </div>

      {/* Slider Control Container */}
      <div className="relative flex items-center min-h-11">
        <input
          id={id}
          type="range"
          role="slider"
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={clampedValue}
          aria-valuetext={`${clampedValue} ${unit}`}
          aria-invalid={!!errorText}
          aria-describedby={errorText ? errorId : undefined}
          aria-disabled={isDisabled ? "true" : undefined}
          min={min}
          max={max}
          step={step}
          value={clampedValue}
          disabled={isDisabled}
          onChange={(e) => onChange(Number(e.target.value))}
          onKeyDown={handleKeyDown}
          style={{
            background: `linear-gradient(to right, #252d55 0%, #344e96 ${percentage}%, #e2e8f0 ${percentage}%, #e2e8f0 100%)`,
          }}
          className={cn(
            "h-2.5 w-full cursor-pointer appearance-none rounded-lg outline-none transition-all duration-150",
            "focus-visible:ring-2 focus-visible:ring-[#252d55] focus-visible:ring-offset-2",
            "[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#252d55] [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:duration-150 hover:[&::-webkit-slider-thumb]:scale-115 active:[&::-webkit-slider-thumb]:scale-95",
            "[&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-[#252d55] [&::-moz-range-thumb]:shadow-md [&::-moz-range-thumb]:transition-transform [&::-moz-range-thumb]:duration-150 hover:[&::-moz-range-thumb]:scale-115 active:[&::-moz-range-thumb]:scale-95",
            isDisabled && "opacity-50 cursor-not-allowed pointer-events-none"
          )}
        />
      </div>

      {/* Range Min/Max Footers */}
      <div className="flex items-center justify-between text-[11px] font-medium text-slate-400 px-0.5">
        <span>{min} {unit}</span>
        <span>{max} {unit}</span>
      </div>

      {/* Helper text */}
      {helperText && <p className="text-xs text-slate-500">{helperText}</p>}

      {/* Error text */}
      {errorText && (
        <p id={errorId} role="alert" className="text-xs text-rose-600">
          {errorText}
        </p>
      )}
    </div>
  );
}
