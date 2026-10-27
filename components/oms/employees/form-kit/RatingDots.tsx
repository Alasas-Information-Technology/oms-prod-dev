"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";

interface RatingDotsProps {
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
  /** Current rating value (1-5) */
  value?: number;
  /** On value change */
  onChange: (value: number) => void;
  /** Maximum rating (default 5) */
  maxRating?: number;
  /** Whether to show the required marker */
  showRequired?: boolean;
}

export function RatingDots({
  label,
  required: req,
  helperText,
  errorText,
  disabled,
  readOnly,
  value,
  onChange,
  maxRating = 5,
  showRequired = true,
}: RatingDotsProps) {
  const isDisabled = disabled || readOnly;
  const rating = value ?? 3; // Default to 3 stars
  const halfStar = rating !== Math.floor(rating);

  return (
    <div className="space-y-1.5">
      {/* Label */}
      <label className="block text-sm font-medium text-[#1a1f3d] mb-1">
        {label}
        {showRequired && req ? (
          <span className="ml-1 text-xs font-semibold text-rose-600">*</span>
        ) : null}
      </label>

      {/* Rating dots */}
      <div
        role="radiogroup"
        aria-label={`Rating from 1 to ${maxRating}`}
        aria-disabled={!!isDisabled}
        className={cn("flex gap-1.5", isDisabled && "opacity-50 pointer-events-none")}
      >
        {Array.from({ length: maxRating }, (_, i) => i + 1).map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            className={cn(
              "rounded-full bg-slate-200 p-2 flex items-center justify-center text-slate-400 hover:bg-slate-300 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500",
              isDisabled
                ? "disabled:cursor-not-allowed disabled:opacity-40"
                : "",
              star <= rating
                ? star === Math.floor(rating) && !halfStar
                  ? "text-emerald-600"
                  : "text-emerald-400"
                : "text-slate-200"
            )}
            aria-checked={star <= rating}
            aria-disabled={!!isDisabled}
          >
            <span className="text-2xl">★</span>
          </button>
        ))}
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