"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";

interface MoneyNumberFieldProps {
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
  /** Current money value */
  value?: number | string | null;
  /** On value change */
  onChange: (value: number | string | null) => void;
  /** Currency code (e.g. "AED", "USD") */
  currency?: string;
  /** Whether to show the required marker */
  showRequired?: boolean;
}

export function MoneyNumberField({
  label,
  required: req,
  helperText,
  errorText,
  disabled,
  readOnly,
  value,
  onChange,
  currency = "AED",
  showRequired = true,
}: MoneyNumberFieldProps) {
  const isDisabled = disabled || readOnly;
  const [formattedValue, setFormattedValue] = React.useState<string>("");

  // Initialize formatted value
  React.useEffect(() => {
    if (value !== undefined && value !== null) {
      const num = typeof value === "number" ? value : Number(value);
      if (!isNaN(num)) {
        setFormattedValue(num.toLocaleString(undefined, {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }));
      }
    }
  }, [value, currency]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9.-]/g, "");
    const num = parseFloat(raw);
    if (!isNaN(num)) {
      onChange(num);
      setFormattedValue(num.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }));
    }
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

      {/* Money number wrapper */}
      <div
        className={cn(
          "relative flex items-center w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus-within:ring-2 focus-within:ring-[#252d55] text-right min-h-11 h-11",
          isDisabled && "opacity-50 cursor-not-allowed",
        )}
      >
        <input
          type="number"
          min="0"
          step="0.01"
          value={value ?? ""}
          onChange={handleChange}
          disabled={isDisabled}
          aria-valuemin={0}
          aria-valuenow={isDisabled ? 0 : (typeof value === "number" ? value : Number(value) || 0)}
          aria-disabled={isDisabled ? "true" : undefined}
          aria-readonly={!!readOnly}
          className={cn(
            "w-full pr-12 bg-transparent outline-none text-right font-medium text-slate-900 tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
            isDisabled && "opacity-50 disabled:opacity-50 cursor-not-allowed",
          )}
        />
        <span
          className={cn(
            "absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500 pointer-events-none",
            isDisabled && "text-slate-400",
          )}
        >
          {currency}
        </span>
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