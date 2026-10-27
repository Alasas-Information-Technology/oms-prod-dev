"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";
import { Search } from "lucide-react";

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
  const [focused, setFocused] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState("");

  const filteredOptions = options.filter(
    (opt) =>
      opt.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (opt.flag?.toLowerCase().includes(searchTerm.toLowerCase()) &&
        searchTerm.length <= 3)
  );

  return (
    <div className="space-y-1.5">
      {/* Label */}
      <label className="block text-sm font-medium text-[#1a1f3d] mb-1">
        {label}
        {showRequired && req ? (
          <span className="ml-1 text-xs font-semibold text-rose-600">*</span>
        ) : null}
      </label>

      {/* Combobox wrapper */}
      <div
        role="combobox"
        aria-expanded={open}
        aria-controls="combobox-listbox"
        aria-disabled={!!isDisabled}
        aria-readonly={!!readOnly}
        className={cn(
          "relative w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm disabled:opacity-50 disabled:pointer-events-none",
          "h-9",
        )}
      >
        {/* Input */}
        <div
          className={cn(
            "flex items-center rounded-full bg-white px-2.5 py-0.5 text-slate-500 hover:text-slate-700 transition-colors focus:outline-none outline-none",
            isDisabled && "disabled:cursor-not-allowed disabled:bg-slate-100",
          )}
        >
          <span>{searchTerm || placeholder}</span>
        </div>

        {/* Arrow indicator */}
        <svg
          aria-hidden="true"
          className={cn(
            "absolute right-2.5 text-slate-400 shrink-0",
            open && "rotate-180",
          )}
          viewBox="0 0 16 16"
        >
          <path
            fillRule="evenodd"
            d="M5.293 5.293a1 1 0 011.414 0L10.5 10.907a1 1 0 01-1.414 1.414L5.293 6.707a1 1 0 010-1.414z"
            clipRule="evenodd"
          />
        </svg>
      </div>

      {/* Listbox */}
      {open && (
        <div
          id="combobox-listbox"
          role="listbox"
          className={cn(
            "absolute top-full w-full rounded-md border border-slate-300 bg-white shadow-lg max-h-60 overflow-y-auto z-10",
            "mt-1",
            "focus:outline-none",
            disabled && "pointer-events-none opacity-50",
          )}
        >
          {filteredOptions.map((opt, idx) => (
            <div
              key={opt.value}
              role="option"
              tabIndex={-1}
              className={cn(
                "flex items-center rounded-sm px-2.5 py-1.5 text-sm select-none transition-colors cursor-pointer focus:outline-none focus:bg-slate-50 focus:text-slate-900",
                focused && "focus-bg-slate-50 focus:text-slate-900",
              )}
              onMouseOver={() => setFocused(true)}
            >
              <span className="flex items-center gap-2">
                {opt.flag && <span className="text-lg">{opt.flag}</span>}
                {opt.label}
              </span>
            </div>
          ))}

          {/* No results */}
          {filteredOptions.length === 0 && searchTerm.length > 0 && (
            <div
              role="option"
              tabIndex={-1}
              className="flex items-center rounded-sm px-2.5 py-1.5 text-sm text-slate-500 select-none"
            >
              No matches found
            </div>
          )}
        </div>
      )}
    </div>
  );
}