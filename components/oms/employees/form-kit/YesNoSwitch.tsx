"use client";

import * as React from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { cn } from "@/components/ui/utils";

interface YesNoSwitchProps {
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
  /** Current value: "yes" | "no" */
  value: "yes" | "no";
  /** On value change */
  onChange: (value: "yes" | "no") => void;
  /** Whether to show the required marker */
  showRequired?: boolean;
}

export function YesNoSwitch({
  label,
  required: req,
  helperText,
  errorText,
  disabled,
  readOnly,
  value,
  onChange,
  showRequired = true,
}: YesNoSwitchProps) {
  const isDisabled = disabled || readOnly;

  return (
    <div className="space-y-1.5">
      {/* Label with switch */}
      <label className="flex items-center text-sm font-medium text-[#1a1f3d]">
        {label}
        {showRequired && req ? (
          <span className="ml-1 text-xs font-semibold text-rose-600">*</span>
        ) : null}
        <SwitchPrimitive.Root
          disabled={isDisabled}
          checked={value === "yes"}
          className={cn(
            "w-9 h-5 peer rounded-full bg-slate-300 transition-colors duration-200 ease-out outline-none select-none",
            "data-[checked]:bg-primary",
            "focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2",
            disabled && "disabled:cursor-not-allowed disabled:opacity-40",
          )}
          onCheckedChange={(checked) => onChange(checked ? "yes" : "no")}
        >
          <SwitchPrimitive.Thumb
            className={cn(
              "pointer-events-none block size-3.5 rounded-full bg-white shadow-xs transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]",
              "data-[checked]:translate-x-[17px] data-[checked]:bg-primary",
              "data-[unchecked]:translate-x-[2px]",
            )}
          />
        </SwitchPrimitive.Root>
      </label>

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