"use client";

import React, { useState, useEffect } from "react";
import { formatAmount } from "@/lib/money";
import { parseFilsFromMoneyString } from "@/lib/requisition/services";
import { cn } from "@/lib/utils";

export interface MaskedMoneyInputProps {
  id?: string;
  name?: string;
  value: number; // in minor units (fils: 1 AED = 100 fils)
  onChange: (fils: number) => void;
  max?: number; // max available in fils
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  ariaLabel?: string;
}

/**
 * Masked Money Input per docs/NEW-REQUISITION-UI.md section 6 & TASK 5:
 *  - Digits only, thousands separators, two decimals, AED prefix
 *  - Native spinner arrows suppressed completely
 *  - Zero arithmetic in component: delegates to parseFilsFromMoneyString & formatAmount
 *  - Operates strictly on integer minor units (fils)
 */
export function MaskedMoneyInput({
  id,
  name,
  value,
  onChange,
  max,
  disabled = false,
  placeholder = "0.00",
  className,
  inputClassName,
  ariaLabel,
}: MaskedMoneyInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [displayValue, setDisplayValue] = useState<string>(() => {
    return value > 0 ? formatAmount(value) : "0.00";
  });

  // Synchronize internal display when value changes externally while not focused
  useEffect(() => {
    if (!isFocused) {
      setDisplayValue(value > 0 ? formatAmount(value) : "0.00");
    }
  }, [value, isFocused]);

  const exceedsMax = max !== undefined && value > max;

  const handleFocus = () => {
    setIsFocused(true);
    if (value === 0) {
      setDisplayValue("");
    } else {
      const formatted = formatAmount(value);
      setDisplayValue(formatted.endsWith(".00") ? formatted.slice(0, -3) : formatted);
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    setDisplayValue(value > 0 ? formatAmount(value) : "0.00");
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawInput = e.target.value;

    // Filter to only digits and decimal point
    const cleaned = rawInput.replace(/[^0-9.]/g, "");
    if (!cleaned) {
      setDisplayValue("");
      onChange(0);
      return;
    }

    // Split on first decimal point
    const parts = cleaned.split(".");
    let wholeDigits = parts[0] || "0";
    if (wholeDigits.length > 1 && wholeDigits.startsWith("0")) {
      wholeDigits = wholeDigits.replace(/^0+/, "") || "0";
    }

    // Add thousands commas
    const wholeFormatted = wholeDigits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    let newDisplay = wholeFormatted;
    let decimalPart = "";

    if (parts.length > 1) {
      decimalPart = parts[1].slice(0, 2);
      newDisplay = `${wholeFormatted}.${decimalPart}`;
    }

    setDisplayValue(newDisplay);

    // Compute minor units via service
    const fils = parseFilsFromMoneyString(cleaned);
    onChange(fils);
  };

  return (
    <div className={cn("relative flex items-center w-full max-w-[200px]", className)}>
      {/* Prefixed AED currency label */}
      <span
        aria-hidden="true"
        className="absolute left-2.5 text-xs font-semibold text-muted-foreground select-none pointer-events-none"
      >
        AED
      </span>

      {/* Money-masked input without native spinner arrows */}
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        id={id}
        name={name}
        value={displayValue}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        disabled={disabled}
        placeholder={placeholder}
        aria-label={ariaLabel || "Amount in AED"}
        className={cn(
          "w-full h-8 pl-11 pr-2.5 text-xs text-right font-mono font-medium text-foreground bg-card dark:bg-background rounded-md border border-border shadow-2xs transition-colors",
          "focus:outline-hidden focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary",
          exceedsMax && "border-destructive text-destructive focus-visible:ring-destructive focus-visible:border-destructive",
          disabled && "opacity-50 cursor-not-allowed bg-muted/40",
          // CSS rules suppressing native number spinner arrows
          "[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none",
          inputClassName
        )}
      />
    </div>
  );
}
