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

  return (
    <div className="space-y-1.5">
      {/* Label */}
      <label className="block text-sm font-medium text-[#1a1f3d] mb-1">
        {label}
        {showRequired && req ? (
          <span className="ml-1 text-xs font-semibold text-rose-600">*</span>
        ) : null}
      </label>

      {/* Phone input wrapper */}
      <div
        role="textbox"
        aria-invalid={!!errorText}
        aria-disabled={!!isDisabled}
        aria-readonly={!!readOnly}
        className={cn(
          "relative w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-right disabled:opacity-50 disabled:pointer-events-none",
          "h-9",
        )}
      >
        <span
          className={cn(
            "absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none",
            disabled && "text-slate-500/50",
          )}
        >
          {defaultDialCode}
        </span>
        <input
          type="tel"
          value={value || ""}
          onChange={(e) =>
            onChange(e.target.value.replace(/[^0-9+]/g, "").slice(0, 20))
          }
          placeholder="Phone number"
          className={cn(
            "w-full pl-10 pr-2 bg-transparent outline-none",
            disabled && "disabled:cursor-not-allowed disabled:opacity-40",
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