"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";
import { ChevronDown } from "lucide-react";

interface CountryOption {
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

export function CountryBox({
  label,
  required: req,
  helperText,
  errorText,
  disabled,
  readOnly,
  value,
  onChange,
  countries,
  showRequired = true,
}: CountryBoxProps) {
  const isDisabled = disabled || readOnly;
  const [open, setOpen] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState("");

  const filteredCountries = countries.filter(
    (country) =>
      country.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
      country.flag.toLowerCase().includes(searchTerm.toLowerCase())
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

      {/* Country selector wrapper */}
      <div
        role="button"
        onClick={() => setOpen(!open)}
        className={cn(
          "relative w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm cursor-pointer disabled:opacity-50 disabled:pointer-events-none",
          "h-9",
        )}
      >
        <div className="flex items-center justify-between">
          <span>
            {value
              ? countries.find((c) => c.value === value)?.label ||
                `${searchTerm || "Select Country"}`
              : searchTerm || "Select Country"}
          </span>
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 text-slate-400 shrink-0",
              open && "rotate-180",
            )}
          />
        </div>
      </div>

      {/* Listbox */}
      {open && (
        <div
          role="menu"
          className={cn(
            "absolute top-full w-48 rounded-md border border-slate-300 bg-white shadow-lg max-h-80 overflow-y-auto z-10 mt-1",
            "focus:outline-none",
            disabled && "pointer-events-none opacity-50",
          )}
        >
          {filteredCountries.map((country) => (
            <div
              key={country.value}
              role="menuitem"
              className={cn(
                "flex items-center rounded-sm px-2.5 py-1.5 text-sm select-none cursor-pointer focus:outline-none focus:bg-slate-50 focus:text-slate-900",
                focused && "focus-bg-slate-50 focus:text-slate-900",
              )}
              onMouseOver={() => setFocused(true)}
              onClick={() => {
                setOpen(false);
                onChange(country.value);
              }}
            >
              <span className="flex items-center gap-2">
                <span className="text-lg">{country.flag}</span>
                {country.label}
              </span>
            </div>
          ))}

          {/* UAE separator note */}
          {countries[0]?.value === "AE" && (
            <div
              role="menuitem"
              tabIndex={-1}
              className="flex items-center rounded-sm px-2.5 py-1.5 text-xs text-slate-500 select-none"
            >
              {"UAE (United Arab Emirates) suggested first"}
            </div>
          )}
        </div>
      )}
    </div>
  );
}