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
  const switchId = React.useId();

  return (
    <div className="space-y-1.5">
      {/* Label with switch */}
      <div className="flex flex-col gap-1">
        <label htmlFor={switchId} className="text-sm font-medium text-[#1a1f3d]">
          {label}
          {showRequired && req ? (
            <span className="ml-1 text-xs font-semibold text-rose-600">*</span>
          ) : null}
        </label>
        <div className="flex items-center gap-3 min-h-11">
          <SwitchPrimitive.Root
            id={switchId}
            aria-label={label}
            disabled={isDisabled}
            aria-disabled={isDisabled ? "true" : undefined}
            checked={value === "yes"}
            className={cn(
              "w-11 h-6 peer rounded-full bg-slate-300 transition-colors duration-200 ease-out outline-none select-none relative",
              "data-[state=checked]:bg-[#252d55]",
              "focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#252d55] focus-visible:ring-offset-2",
              isDisabled && "opacity-50 cursor-not-allowed",
            )}
            onCheckedChange={(checked) => onChange(checked ? "yes" : "no")}
          >
            <SwitchPrimitive.Thumb
              className={cn(
                "pointer-events-none block size-5 rounded-full bg-white shadow transition-transform duration-200",
                "data-[state=checked]:translate-x-5.5 translate-x-0.5",
              )}
            />
          </SwitchPrimitive.Root>
          <span className="text-sm font-medium text-slate-700">
            {value === "yes" ? "Yes" : "No"}
          </span>
        </div>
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