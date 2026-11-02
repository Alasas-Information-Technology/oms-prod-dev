"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";
import { Search, ChevronDown } from "lucide-react";

interface CountryOption {
  value: string;
  label: string;
  flag?: string;
}

interface SearchableComboboxProps {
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
  /** Current selected value */
  value?: string;
  /** On value change */
  onChange: (value: string | null) => void;
  /** Available options */
  options: CountryOption[];
  /** Whether to show the required marker */
  showRequired?: boolean;
  /** Placeholder text */
  placeholder?: string;
}

export function SearchableCombobox({
  label,
  required: req,
  helperText,
  errorText,
  disabled,
  readOnly,
  value,
  onChange,
  options,
  showRequired = true,
  placeholder = "Select...",
}: SearchableComboboxProps) {
  const isDisabled = disabled || readOnly;
  const [open, setOpen] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState("");
  const filteredOptions = options.filter(
    (opt) =>
      opt.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (opt.flag?.toLowerCase().includes(searchTerm.toLowerCase()) &&
        searchTerm.length <= 3)
  );

  const [focusedIndex, setFocusedIndex] = React.useState(0);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (isDisabled) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        setFocusedIndex((prev) => Math.min(filteredOptions.length - 1, prev + 1));
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (open) {
        setFocusedIndex((prev) => Math.max(0, prev - 1));
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (open && filteredOptions[focusedIndex]) {
        onChange(filteredOptions[focusedIndex].value);
        setOpen(false);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (!open) setOpen(true);
      setSearchTerm((prev) => prev + e.key);
      setFocusedIndex(0);
    } else if (e.key === "Backspace") {
      setSearchTerm((prev) => prev.slice(0, -1));
      setFocusedIndex(0);
    }
  };

  const selectedOption = options.find((o) => o.value === value);

  return (
    <div className="space-y-1.5 min-w-0 relative">
      {/* Label */}
      <label className="block text-sm font-medium text-slate-800">
        {label}
        {showRequired && req ? (
          <>
            <span aria-hidden="true" className="ml-1 text-rose-700">*</span>
            <span className="sr-only"> required</span>
          </>
        ) : null}
      </label>

      {/* Combobox wrapper */}
      <div
        role="combobox"
        aria-label={label}
        tabIndex={isDisabled ? -1 : 0}
        aria-expanded={open}
        aria-controls="combobox-listbox"
        aria-disabled={isDisabled ? "true" : undefined}
        aria-readonly={!!readOnly}
        onClick={() => !isDisabled && setOpen(!open)}
        onKeyDown={handleKeyDown}
        className={cn(
          "relative flex items-center justify-between w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#252d55]/30 focus:border-[#252d55] hover:border-slate-400 cursor-pointer min-h-11 h-11",
          isDisabled && "opacity-50 cursor-not-allowed pointer-events-none",
        )}
      >
        <span className={cn("truncate", !searchTerm && !selectedOption && "text-slate-400")}>
          {searchTerm || selectedOption?.label || placeholder}
        </span>

        {/* Arrow indicator */}
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "text-slate-400 shrink-0 size-4 transition-transform duration-200",
            open && "rotate-180",
          )}
        />
      </div>

      {/* Listbox */}
      {open && !isDisabled && (
        <div
          id="combobox-listbox"
          role="listbox"
          className="absolute top-full left-0 right-0 w-full rounded-md border border-slate-300 bg-white shadow-lg max-h-60 overflow-y-auto z-30 mt-1 focus:outline-none p-1"
        >
          {filteredOptions.map((opt, idx) => (
            <div
              key={opt.value}
              role="option"
              aria-selected={idx === focusedIndex}
              tabIndex={-1}
              onClick={() => {
                onChange(opt.value);
                setOpen(false);
              }}
              onMouseEnter={() => setFocusedIndex(idx)}
              className={cn(
                "flex items-center rounded px-3 py-2 text-sm select-none transition-colors cursor-pointer",
                idx === focusedIndex ? "bg-[#252d55] text-white" : "hover:bg-slate-50 text-slate-800",
              )}
            >
              <span className="flex items-center gap-2">
                {opt.flag && <span className="text-base">{opt.flag}</span>}
                {opt.label}
              </span>
            </div>
          ))}

          {/* No results */}
          {filteredOptions.length === 0 && (
            <div
              role="option"
              tabIndex={-1}
              className="flex items-center rounded px-3 py-2 text-sm text-slate-500 select-none"
            >
              No matches found
            </div>
          )}
        </div>
      )}
    </div>
  );
}