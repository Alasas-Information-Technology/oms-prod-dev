"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";
import { Rating } from "@/components/ui/rating";
import { Star } from "lucide-react";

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
  /** Custom level labels, e.g. ["Novice", "Beginner", "Competent", "Proficient", "Expert"] */
  levelLabels?: string[];
}

const DEFAULT_LEVEL_LABELS = ["Novice", "Beginner", "Competent", "Proficient", "Expert"];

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
  levelLabels = DEFAULT_LEVEL_LABELS,
}: RatingDotsProps) {
  const isDisabled = disabled || readOnly;
  const rating = value ?? 3;

  const activeLevel = rating >= 1 && rating <= levelLabels.length
    ? levelLabels[rating - 1]
    : "";

  return (
    <div className="space-y-1.5 min-w-0">
      {/* Label and Level Badge */}
      <div className="flex items-center gap-2">
        <label className="block text-sm font-medium text-slate-800">
          {label}
          {showRequired && req ? (
            <>
              <span aria-hidden="true" className="ml-1 text-rose-700">*</span>
              <span className="sr-only"> required</span>
            </>
          ) : null}
        </label>
        {activeLevel && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200/80 px-2 py-0.5 text-[11px] font-semibold text-amber-800 transition-all duration-200 select-none">
            <Star className="size-3 fill-amber-500 text-amber-500" />
            {activeLevel} ({rating}/{maxRating})
          </span>
        )}
      </div>

      {/* Stars control at 44px height */}
      <div className="flex items-center min-h-11 h-11">
        <Rating
          max={maxRating}
          value={rating}
          onValueChange={onChange}
          disabled={isDisabled}
          readOnly={readOnly}
          aria-label={`Rating: ${rating} of ${maxRating}`}
          size="default"
        />
      </div>

      {/* Helper text */}
      {helperText && <p className="text-xs text-slate-500">{helperText}</p>}

      {/* Error text */}
      {errorText && (
        <p role="alert" className="text-xs text-rose-600">
          {errorText}
        </p>
      )}
    </div>
  );
}

// Also export Rating as standalone component
export { Rating };