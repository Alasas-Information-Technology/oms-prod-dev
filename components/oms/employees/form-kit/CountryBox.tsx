"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";
import { ChevronDown } from "lucide-react";

export interface CountryOption {
  value: string;
  label: string;
  flag: string;
}

interface CountryBoxProps {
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
  /** Current selected country value */
  value?: string;
  /** On value change */
  onChange: (value: string) => void;
  /** Available countries (first should be UAE) */
  countries: CountryOption[];
  /** Whether to show the required marker */
  showRequired?: boolean;
}

export const DEFAULT_COUNTRIES: CountryOption[] = [
  { value: "AE", label: "United Arab Emirates", flag: "🇦🇪" },
  { value: "SA", label: "Saudi Arabia", flag: "🇸🇦" },
  { value: "EG", label: "Egypt", flag: "🇪🇬" },
  { value: "IN", label: "India", flag: "🇮🇳" },
  { value: "PK", label: "Pakistan", flag: "🇵🇰" },
  { value: "PH", label: "Philippines", flag: "🇵🇭" },
  { value: "GB", label: "United Kingdom", flag: "🇬🇧" },
  { value: "US", label: "United States", flag: "🇺🇸" },
  { value: "CA", label: "Canada", flag: "🇨🇦" },
  { value: "AU", label: "Australia", flag: "🇦🇺" },
];

export function CountryBox({
  label,
  required: req,
  helperText,
  errorText,
  disabled,
  readOnly,
  value,
  onChange,
  countries = DEFAULT_COUNTRIES,
  showRequired = true,
}: CountryBoxProps & { countries?: CountryOption[] }) {
  const isDisabled = disabled || readOnly;
  const [open, setOpen] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [focusedIndex, setFocusedIndex] = React.useState(0);

  const orderedCountries = React.useMemo(() => {
    const list = countries || DEFAULT_COUNTRIES;
    return [...list].sort((a, b) =>
      a.value === "AE" || a.value === "United Arab Emirates" || a.label.includes("United Arab Emirates")
        ? -1
        : b.value === "AE" || b.value === "United Arab Emirates" || b.label.includes("United Arab Emirates")
        ? 1
        : 0
    );
  }, [countries]);

  const filteredCountries = orderedCountries.filter(
    (country) =>
      country.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
      country.value.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const selectedCountry = orderedCountries.find((c) => c.value === value || c.label === value);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (isDisabled) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        setFocusedIndex((prev) => Math.min(filteredCountries.length - 1, prev + 1));
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (open) {
        setFocusedIndex((prev) => Math.max(0, prev - 1));
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (open && filteredCountries[focusedIndex]) {
        onChange(filteredCountries[focusedIndex].value || filteredCountries[focusedIndex].label);
        setOpen(false);
        setSearchTerm("");
      } else if (!open) {
        setOpen(true);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      setSearchTerm("");
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (!open) setOpen(true);
      setSearchTerm((prev) => prev + e.key);
      setFocusedIndex(0);
    } else if (e.key === "Backspace") {
      setSearchTerm((prev) => prev.slice(0, -1));
      setFocusedIndex(0);
    }
  };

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

      {/* Country selector wrapper */}
      <div
        role="combobox"
        aria-label={label}
        tabIndex={isDisabled ? -1 : 0}
        aria-expanded={open}
        aria-controls="countrybox-listbox"
        aria-disabled={isDisabled ? "true" : undefined}
        aria-readonly={!!readOnly}
        onClick={() => !isDisabled && setOpen(!open)}
        onKeyDown={handleKeyDown}
        className={cn(
          "relative flex items-center justify-between w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#252d55]/30 focus:border-[#252d55] hover:border-slate-400 cursor-pointer min-h-11 h-11",
          isDisabled && "opacity-50 cursor-not-allowed pointer-events-none",
        )}
      >
        <span className="flex items-center gap-2 truncate">
          {searchTerm ? (
            <span>{searchTerm}</span>
          ) : selectedCountry ? (
            <>
              <span className="text-base">{selectedCountry.flag}</span>
              <span>{selectedCountry.label}</span>
            </>
          ) : (
            <span className="text-slate-400">Select Country</span>
          )}
        </span>
        <ChevronDown
          className={cn("h-4 w-4 text-slate-400 shrink-0 transition-transform", open && "rotate-180")}
        />
      </div>

      {/* Listbox */}
      {open && !isDisabled && (
        <div
          id="countrybox-listbox"
          role="listbox"
          className="absolute top-full left-0 right-0 w-full rounded-md border border-slate-300 bg-white shadow-lg max-h-60 overflow-y-auto z-30 mt-1 focus:outline-none p-1"
        >
          {filteredCountries.map((country, idx) => (
            <div
              key={country.value}
              role="option"
              aria-selected={idx === focusedIndex}
              tabIndex={-1}
              onClick={() => {
                setOpen(false);
                setSearchTerm("");
                onChange(country.value || country.label);
              }}
              onMouseEnter={() => setFocusedIndex(idx)}
              className={cn(
                "flex items-center rounded px-3 py-2 text-sm select-none transition-colors cursor-pointer",
                idx === focusedIndex ? "bg-[#252d55] text-white" : "hover:bg-slate-50 text-slate-800",
              )}
            >
              <span className="flex items-center gap-2">
                <span className="text-base">{country.flag}</span>
                <span>{country.label}</span>
              </span>
            </div>
          ))}

          {filteredCountries.length === 0 && (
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