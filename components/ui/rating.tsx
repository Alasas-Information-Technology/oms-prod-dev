
"use client";

import * as React from "react";
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import { Star } from "lucide-react";
import { cn } from "./utils";

export interface RatingProps
  extends Omit<
    React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>,
    "onChange" | "value" | "onValueChange"
  > {
  max?: number;
  value?: number | string;
  onValueChange?: (value: number) => void;
  readOnly?: boolean;
  size?: "sm" | "default" | "lg";
}

const sizeClasses = {
  sm: "size-4",
  default: "size-6",
  lg: "size-8",
};

const itemSizeClasses = {
  sm: "size-6",
  default: "size-8",
  lg: "size-10",
};

export const Rating = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Root>,
  RatingProps
>(
  (
    {
      className,
      max = 5,
      value,
      defaultValue,
      onValueChange,
      disabled,
      readOnly,
      size = "default",
      ...props
    },
    ref,
  ) => {
    const [internalValue, setInternalValue] =
      React.useState<number>(
        defaultValue !== undefined
          ? Number(defaultValue)
          : 0,
      );

    const [hoverValue, setHoverValue] =
      React.useState<number | null>(null);

    const currentValue =
      value !== undefined
        ? Number(value)
        : internalValue;

    const displayValue =
      hoverValue !== null
        ? hoverValue
        : currentValue;

    const isDisabled =
      disabled || readOnly;

    const handleValueChange = (val: string) => {
      if (isDisabled) return;

      const num = Number(val);
      setInternalValue(num);
      onValueChange?.(num);
    };

    const stars = Array.from(
      { length: max },
      (_, i) => i + 1,
    );

    return (
      <RadioGroupPrimitive.Root
        ref={ref}
        value={
          currentValue
            ? String(currentValue)
            : ""
        }
        onValueChange={handleValueChange}
        disabled={isDisabled}
        aria-disabled={
          isDisabled ? "true" : undefined
        }
        aria-label={
          props["aria-label"] ||
          `Rating: ${currentValue} of ${max}`
        }
        onMouseLeave={() =>
          !isDisabled &&
          setHoverValue(null)
        }
        className={cn(
          "inline-flex items-center gap-1",
          isDisabled &&
            "opacity-50 cursor-not-allowed pointer-events-none",
          className,
        )}
        {...props}
      >
        {stars.map((star) => {
          const isFilled =
            star <= displayValue;

          const isSelected =
            star === currentValue;

          return (
            <RadioGroupPrimitive.Item
              key={star}
              value={String(star)}
              disabled={isDisabled}
              aria-disabled={
                isDisabled
                  ? "true"
                  : undefined
              }
              aria-label={`${star} star${star > 1 ? "s" : ""}`}
              onMouseEnter={() =>
                !isDisabled &&
                setHoverValue(star)
              }
              className={cn(
                "group relative flex items-center justify-center rounded-lg outline-none select-none transition-all duration-150",
                itemSizeClasses[size],
                "focus-visible:ring-2 focus-visible:ring-[#252d55] focus-visible:ring-offset-2",
                !isDisabled &&
                  "cursor-pointer hover:scale-115 active:scale-90",
                isSelected &&
                  "text-amber-500",
                isDisabled &&
                  "cursor-not-allowed",
              )}
            >
              <Star
                className={cn(
                  sizeClasses[size],
                  "transition-all duration-150",
                  isFilled
                    ? "fill-amber-400 text-amber-500 drop-shadow-xs"
                    : "fill-transparent text-slate-300 group-hover:text-amber-300",
                )}
              />
            </RadioGroupPrimitive.Item>
          );
        })}
      </RadioGroupPrimitive.Root>
    );
  },
);

Rating.displayName = "Rating";
