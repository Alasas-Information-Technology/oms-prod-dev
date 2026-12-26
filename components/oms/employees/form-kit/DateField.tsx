"use client";

import * as React from "react";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/components/ui/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface DateFieldProps {
  /** Label displayed next to the control */
  label: string;
  /** Optional field key for id and data-testid */
  fieldKey?: string;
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
  /** Current date value (ISO string or null) */
  value?: string | Date | null;
  /** On value change */
  onChange: (value: string | Date | null) => void;
  /** Placeholder text */
  placeholder?: string;
  /** Minimum selectable date */
  minDate?: Date | string;
  /** Maximum selectable date */
  maxDate?: Date | string;
  /** Whether to show relative hint (e.g. "3 days ago") */
  showRelativeHint?: boolean;
  /** Reference date for relative calculation */
  referenceDate?: Date;
}

function toYmd(value?: string | Date | null): string {
  if (!value) return "";
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return "";
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, "0");
    const d = String(value.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  const trimmed = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return trimmed.slice(0, 10);
  return trimmed;
}

function parseYmd(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [y, m, d] = value.split("-").map(Number);
  const parsed = new Date(y, m - 1, d);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

export function DateField({
  label,
  fieldKey,
  required: req,
  helperText,
  errorText,
  disabled,
  readOnly,
  value,
  onChange,
  placeholder = "Select date",
  showRelativeHint = true,
  referenceDate,
}: DateFieldProps) {
  const isDisabled = disabled || readOnly;
  const [open, setOpen] = React.useState(false);
  const [uncontrolledValue, setUncontrolledValue] = React.useState<string>(() =>
    toYmd(value),
  );
  const textValue = value !== undefined ? toYmd(value) : uncontrolledValue;
  const setTextValue = (next: string) => {
    if (value === undefined) {
      setUncontrolledValue(next);
    }
  };

  const generatedId = React.useId();
  const fieldId = fieldKey ? `field-${fieldKey}` : generatedId;
  const selectedDate = React.useMemo(() => parseYmd(textValue), [textValue]);
  const relativeHint =
    showRelativeHint && referenceDate && textValue
      ? computeRelativeDate(textValue, referenceDate)
      : null;

  return (
    <div className="space-y-1.5 min-w-0">
      <label htmlFor={fieldId} className="block text-sm font-medium text-foreground">
        {label}
        {req ? (
          <span className="ml-1 text-xs font-semibold text-rose-600 dark:text-rose-400">*</span>
        ) : null}
      </label>

      <div className="relative flex items-center">
        <Input
          id={fieldId}
          data-testid={fieldKey ? `field-${fieldKey}` : undefined}
          aria-label={label}
          type="date"
          inputSize="md"
          placeholder={placeholder}
          disabled={isDisabled}
          aria-disabled={isDisabled ? "true" : undefined}
          aria-readonly={!!readOnly}
          aria-invalid={!!errorText}
          value={textValue}
          onChange={(e) => {
            const val = e.target.value;
            setTextValue(val);
            onChange(val);
          }}
          onFocus={() => {
            if (!isDisabled) setOpen(true);
          }}
          className={cn(
            "h-11 rounded-md pr-10 [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none",
            isDisabled && "opacity-50 cursor-not-allowed",
          )}
        />
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={isDisabled}
              aria-label="Toggle calendar"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 w-8 text-muted-foreground hover:text-foreground"
            >
              <CalendarIcon className="h-4 w-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-auto p-0">
            <Calendar
              mode="single"
              selected={selectedDate}
              defaultMonth={selectedDate}
              onSelect={(date: Date | undefined) => {
                if (date) {
                  const iso = toYmd(date);
                  setTextValue(iso);
                  setOpen(false);
                  onChange(iso);
                }
              }}
              disabled={isDisabled}
            />
          </PopoverContent>
        </Popover>
      </div>

      {relativeHint && (
        <p className="text-xs text-muted-foreground mt-1 italic" title={relativeHint}>
          {relativeHint}
        </p>
      )}

      {helperText && <p className="text-xs text-muted-foreground">{helperText}</p>}

      {errorText && (
        <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
          {errorText}
        </p>
      )}
    </div>
  );
}

/**
 * Compute relative date string (e.g. "3 days ago", "in 2 weeks")
 */
function computeRelativeDate(
  date: string | Date,
  reference: Date
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const r = reference;
  const diffMs = Math.abs(d.getTime() - r.getTime());
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays === -1) return "Yesterday";
  if (diffDays > 0) return `in ${diffDays} days`;
  if (diffDays > -7) return `${Math.abs(diffDays)} days ago`;
  if (diffDays > -30) {
    const weeks = Math.floor(diffDays / 7);
    return `${weeks} ${weeks === 1 ? "week" : "weeks"} ago`;
  }
  const months = Math.floor(diffDays / 30);
  return `${months} ${months === 1 ? "month" : "months"} ago`;
}