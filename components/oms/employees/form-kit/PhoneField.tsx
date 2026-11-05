"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";

interface PhoneFieldProps {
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
  /** Current phone number value */
  value?: string;
  /** On value change */
  onChange: (value: string) => void;
  /** Default country dial code (e.g. "+971" for UAE) */
  defaultDialCode?: string;
  /** Whether to show the required marker */
  showRequired?: boolean;
}

export function PhoneField({
  label,
  required: req,
  helperText,
  errorText,
  disabled,
  readOnly,
  value,
  onChange,
  defaultDialCode = "+971",
  showRequired = true,
}: PhoneFieldProps) {
  const isDisabled = disabled || readOnly;
  const [innerValue, setInnerValue] = React.useState(
    value ? (value.startsWith("+") ? value : `${defaultDialCode}${value}`) : defaultDialCode
  );

  React.useEffect(() => {
    if (value !== undefined && value !== "") {
      setInnerValue(value.startsWith("+") ? value : `${defaultDialCode}${value}`);
    }
  }, [value, defaultDialCode]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let raw = e.target.value.replace(/[^0-9+]/g, "").slice(0, 20);
    if (!raw.startsWith("+") && defaultDialCode) {
      raw = `${defaultDialCode}${raw}`;
    }
    setInnerValue(raw);
    onChange(raw);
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

      {/* Phone input wrapper */}
      <div
        className={cn(
          "relative flex items-center w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus-within:ring-2 focus-within:ring-[#252d55] min-h-11 h-11",
          isDisabled && "opacity-50 cursor-not-allowed",
        )}
      >
        <input
          type="tel"
          value={innerValue}
          onChange={handleInputChange}
          disabled={isDisabled}
          aria-disabled={isDisabled ? "true" : undefined}
          aria-invalid={!!errorText}
          aria-readonly={!!readOnly}
          placeholder="Phone number"
          className={cn(
            "w-full bg-transparent outline-none text-sm font-medium text-slate-900",
            isDisabled && "opacity-50 disabled:opacity-50 cursor-not-allowed",
          )}
        />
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