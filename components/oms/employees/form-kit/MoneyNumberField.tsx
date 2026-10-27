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
    <div className="space-y-1.5">
      {/* Label */}
      <label className="block text-sm font-medium text-[#1a1f3d] mb-1">
        {label}
        {showRequired && req ? (
          <span className="ml-1 text-xs font-semibold text-rose-600">*</span>
        ) : null}
      </label>

      {/* Money number wrapper */}
      <div
        role="spinbutton"
        aria-valuemin={0}
        aria-valuenow={isDisabled ? 0 : (typeof value === "number" ? value : 0)}
        aria-disabled={!!isDisabled}
        aria-readonly={!!readOnly}
        className={cn(
          "relative w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-right disabled:opacity-50 disabled:pointer-events-none",
          "h-9",
        )}
      >
        <input
          type="number"
          min="0"
          step="0.01"
          value={formattedValue}
          onChange={handleChange}
          className={cn(
            "w-full pl-10 pr-2 bg-transparent outline-none text-slate-900",
            isDisabled && "disabled:cursor-not-allowed disabled:opacity-40",
          )}
        />
        <span
          className={cn(
            "absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none",
            disabled && "text-slate-500/50",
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