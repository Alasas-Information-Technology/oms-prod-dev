"use client";

import { useState, useRef, useEffect } from "react";
import { ChevronDown, X, Search, Check } from "lucide-react";
import { cn } from "@/components/ui/utils";

export interface SelectOption {
  value: string;
  label: string;
  group?: string;
}

export interface MultiSelectProps {
  options: SelectOption[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  label?: string;
  error?: string;
  helperText?: string;
  disabled?: boolean;
  className?: string;
  maxDisplay?: number;
}

export function MultiSelect({
  options,
  value,
  onChange,
  placeholder = "Select options...",
  searchPlaceholder = "Search...",
  label,
  error,
  helperText,
  disabled = false,
  className,
  maxDisplay = 3,
}: MultiSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const filtered = options.filter((opt) =>
    opt.label.toLowerCase().includes(search.toLowerCase())
  );

  const toggle = (val: string) => {
    onChange(value.includes(val) ? value.filter((v) => v !== val) : [...value, val]);
  };

  const selectedOptions = options.filter((opt) => value.includes(opt.value));

  return (
    <div className={cn("relative flex flex-col gap-1", className)} ref={containerRef}>
      {label && (
        <label className="text-sm font-medium text-foreground">{label}</label>
      )}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={cn(
          "w-full min-h-[48px] px-4 py-2 flex items-center flex-wrap gap-2 rounded-md border border-border/80 text-left transition-all duration-150 ease-out shadow-2xs",
          "bg-surface-2 dark:bg-card/40 text-foreground hover:border-border hover:bg-surface-2/80",
          "focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:border-primary focus-visible:bg-surface dark:focus-visible:bg-card",
          open && "border-primary ring-2 ring-primary/25 bg-surface dark:bg-card",
          error && "border-destructive ring-destructive/20 text-destructive",
          disabled && "opacity-50 cursor-not-allowed"
        )}
      >
        <div className="flex flex-wrap gap-1.5 flex-1 min-w-0">
          {selectedOptions.length === 0 && (
            <span className="text-base text-muted-foreground/70">{placeholder}</span>
          )}
          {selectedOptions.slice(0, maxDisplay).map((opt) => (
            <span
              key={opt.value}
              className="inline-flex items-center gap-1 bg-primary/10 text-primary border border-primary/20 rounded-sm px-2 py-0.5 text-xs font-medium shadow-2xs"
            >
              {opt.label}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggle(opt.value);
                }}
                className="hover:text-primary/70 focus:outline-none"
              >
                <X size={12} />
              </button>
            </span>
          ))}
          {selectedOptions.length > maxDisplay && (
            <span className="text-xs text-muted-foreground self-center">
              +{selectedOptions.length - maxDisplay} more
            </span>
          )}
        </div>
        <ChevronDown
          size={14}
          className={cn(
            "text-muted-foreground/70 shrink-0 transition-transform duration-200 ease-out",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div className="absolute top-full left-0 z-50 mt-1.5 w-full rounded-lg border border-border/80 dark:border-white/[0.08] bg-popover/95 backdrop-blur-md text-popover-foreground shadow-lg overflow-hidden animate-in fade-in-0 zoom-in-95 duration-150">
          <div className="flex items-center gap-2 px-3 py-2 border-b border-border/70">
            <Search size={14} className="text-muted-foreground shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full text-sm bg-transparent outline-none placeholder:text-muted-foreground/70"
              autoFocus
            />
          </div>
          <div className="max-h-52 overflow-y-auto p-1.5 space-y-0.5">
            {filtered.length === 0 ? (
              <div className="py-6 text-center text-sm text-muted-foreground">
                No options found
              </div>
            ) : (
              filtered.map((opt) => {
                const isSelected = value.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => toggle(opt.value)}
                    className={cn(
                      "w-full flex items-center justify-between px-2.5 py-2 rounded-md text-sm text-left transition-colors duration-150 ease-out",
                      isSelected
                        ? "bg-primary/10 text-primary font-medium dark:bg-primary/20"
                        : "hover:bg-muted/60 text-foreground"
                    )}
                  >
                    <span>{opt.label}</span>
                    {isSelected && <Check size={14} className="text-primary shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {error ? (
        <span className="text-xs text-destructive">{error}</span>
      ) : helperText ? (
        <span className="text-xs text-muted-foreground">{helperText}</span>
      ) : null}
    </div>
  );
}
