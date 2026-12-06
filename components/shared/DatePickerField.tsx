"use client";

import { useState } from "react";
import { Calendar as CalendarIcon, X } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/components/ui/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";

export interface DatePickerFieldProps {
  value?: Date;
  onChange?: (date: Date | undefined) => void;
  label?: string;
  placeholder?: string;
  error?: string;
  helperText?: string;
  disabled?: boolean;
  className?: string;
  dateFormat?: string;
  maxDate?: Date;
}

export function DatePickerField({
  value,
  onChange,
  label,
  placeholder = "Select date",
  error,
  helperText,
  disabled = false,
  className,
  dateFormat = "MMM d, yyyy",
  maxDate,
}: DatePickerFieldProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      {label && (
        <label className="text-xs font-medium text-muted-foreground">{label}</label>
      )}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            disabled={disabled}
            className={cn(
              "flex h-12 min-h-[48px] w-full min-w-0 items-center justify-between rounded-md border border-border/80 bg-surface-2 dark:bg-card/40 px-4 py-2.5 text-base text-left transition-all duration-150 ease-out outline-none shadow-2xs hover:border-border hover:bg-surface-2/80",
              "focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:border-primary focus-visible:bg-surface dark:focus-visible:bg-card",
              open && "border-primary ring-2 ring-primary/25 bg-surface dark:bg-card",
              !value ? "text-muted-foreground/70" : "text-foreground",
              error && "border-destructive text-destructive ring-destructive/20 focus-visible:ring-destructive/20 focus-visible:border-destructive",
              disabled && "opacity-50 cursor-not-allowed pointer-events-none"
            )}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <CalendarIcon size={16} className="text-muted-foreground shrink-0" />
              <span className="flex-1 truncate">{value ? format(value, dateFormat) : placeholder}</span>
            </div>
            {value && !disabled && (
              <div
                role="button"
                tabIndex={0}
                onClick={(e) => {
                  e.stopPropagation();
                  onChange?.(undefined);
                }}
                className="text-muted-foreground hover:text-foreground focus:outline-none p-0.5"
              >
                <X size={14} />
              </div>
            )}
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={value}
            disabled={maxDate ? (date) => date > maxDate : undefined}
            onSelect={(date) => {
              onChange?.(date);
              setOpen(false);
            }}
            autoFocus
          />
        </PopoverContent>
      </Popover>
      {error ? (
        <span className="text-xs text-destructive">{error}</span>
      ) : helperText ? (
        <span className="text-xs text-muted-foreground">{helperText}</span>
      ) : null}
    </div>
  );
}
