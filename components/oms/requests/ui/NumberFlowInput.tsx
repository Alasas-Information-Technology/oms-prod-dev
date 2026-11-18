"use client";

import React, { useRef, useState } from "react";
import NumberFlow from "@number-flow/react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface NumberFlowInputProps {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  onChange: (value: number) => void;
  ariaLabel?: string;
  className?: string;
  id?: string;
  testId?: string;
  "data-testid"?: string;
  error?: boolean;
}

export function NumberFlowInput({
  value,
  min = 1,
  max = 999,
  step = 1,
  suffix,
  onChange,
  ariaLabel = "Number input",
  className,
  id,
  testId,
  "data-testid": dataTestId,
  error,
}: NumberFlowInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [animated, setAnimated] = useState(true);
  const [showCaret, setShowCaret] = useState(true);

  const handleInput: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    setAnimated(false);
    const raw = e.target.value;
    if (raw === "") {
      onChange(min);
      return;
    }
    const num = parseInt(raw, 10);
    if (!isNaN(num)) {
      const clamped = Math.min(Math.max(num, min), max);
      onChange(clamped);
    }
  };

  const handleAdjust = (diff: number) => (e: React.PointerEvent<HTMLButtonElement>) => {
    setAnimated(true);
    if (e.pointerType === "mouse") {
      e.preventDefault();
      inputRef.current?.focus();
    }
    const next = Math.min(Math.max((value || min) + diff, min), max);
    onChange(next);
  };

  return (
    <div
      className={cn(
        "group inline-flex items-center rounded-xl border border-border/80 bg-card dark:bg-background font-heading font-black text-xl text-foreground shadow-2xs transition-all focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20",
        error && "border-destructive focus-within:border-destructive focus-within:ring-destructive/20",
        className
      )}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label={`Decrease ${ariaLabel}`}
        disabled={value <= min}
        onPointerDown={handleAdjust(-step)}
        className="flex size-11 items-center justify-center rounded-l-xl text-muted-foreground transition-all duration-150 hover:bg-muted/80 hover:text-foreground active:scale-90 disabled:cursor-not-allowed disabled:opacity-30 cursor-pointer"
      >
        <Minus className="size-4" strokeWidth={2.5} />
      </button>

      <div className="relative grid min-w-16 items-center justify-items-center px-2 [grid-template-areas:'overlap'] *:[grid-area:overlap]">
        <input
          ref={inputRef}
          id={id}
          data-testid={testId || dataTestId}
          type="number"
          min={min}
          max={max}
          value={value ?? ""}
          onChange={handleInput}
          aria-label={ariaLabel}
          aria-invalid={error ? true : undefined}
          style={{ fontKerning: "none" }}
          className={cn(
            "w-full bg-transparent py-2 text-center font-[inherit] text-transparent outline-none tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none",
            showCaret ? "caret-foreground" : "caret-transparent"
          )}
        />
        <div className="pointer-events-none flex items-center gap-0.5">
          <NumberFlow
            value={value ?? min}
            locales="en-US"
            format={{ useGrouping: false }}
            animated={animated}
            onAnimationsStart={() => setShowCaret(false)}
            onAnimationsFinish={() => setShowCaret(true)}
            willChange
          />
          {suffix && <span className="text-xs font-semibold text-muted-foreground ml-0.5">{suffix}</span>}
        </div>
      </div>

      <button
        type="button"
        tabIndex={-1}
        aria-label={`Increase ${ariaLabel}`}
        disabled={value >= max}
        onPointerDown={handleAdjust(step)}
        className="flex size-11 items-center justify-center rounded-r-xl text-muted-foreground transition-all duration-150 hover:bg-secondary/10 hover:text-secondary active:scale-90 disabled:cursor-not-allowed disabled:opacity-30 cursor-pointer"
      >
        <Plus className="size-4" strokeWidth={2.5} />
      </button>
    </div>
  );
}
