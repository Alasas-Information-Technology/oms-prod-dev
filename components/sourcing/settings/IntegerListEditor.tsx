"use client";

import React, { useState } from "react";
import { Plus, X, AlertCircle } from "lucide-react";

interface IntegerListEditorProps {
  values: number[];
  onChange: (vals: number[]) => void;
  maxItems?: number;
  minItem?: number;
  maxItem?: number;
  disabled?: boolean;
  error?: string;
}

export function IntegerListEditor({
  values = [],
  onChange,
  maxItems = 3,
  minItem = 1,
  maxItem = 168,
  disabled = false,
  error,
}: IntegerListEditorProps) {
  const [inputVal, setInputVal] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const handleAdd = () => {
    if (disabled || values.length >= maxItems) return;
    const num = parseInt(inputVal.trim(), 10);
    if (isNaN(num)) {
      setLocalError("Please enter a valid integer");
      return;
    }
    if (num < minItem || num > maxItem) {
      setLocalError(`Hours must be between ${minItem} and ${maxItem}`);
      return;
    }
    if (values.includes(num)) {
      setLocalError("This interval is already configured");
      return;
    }

    const next = [...values, num].sort((a, b) => b - a); // sort descending
    onChange(next);
    setInputVal("");
    setLocalError(null);
  };

  const handleRemove = (num: number) => {
    if (disabled) return;
    onChange(values.filter((v) => v !== num));
    setLocalError(null);
  };

  const isFull = values.length >= maxItems;

  return (
    <div className="space-y-2">
      {/* Existing Values Chips */}
      <div className="flex flex-wrap items-center gap-2">
        {values.length === 0 ? (
          <span className="text-xs text-[var(--text-muted)] italic">No reminder intervals configured</span>
        ) : (
          values.map((val) => (
            <span
              key={val}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--surface-2)] text-[var(--text-primary)] border border-[var(--border)] text-xs font-semibold"
            >
              <span>{val} hours before</span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => handleRemove(val)}
                  className="size-4 rounded-full hover:bg-[var(--surface-1)] text-[var(--text-muted)] hover:text-red-600 dark:hover:text-red-400 flex items-center justify-center transition-colors cursor-pointer"
                  aria-label={`Remove ${val} hours`}
                >
                  <X className="size-3" />
                </button>
              )}
            </span>
          ))
        )}
      </div>

      {/* Add New Value Control */}
      {!disabled && !isFull && (
        <div className="flex items-center gap-2 pt-1">
          <div className="relative w-36">
            <input
              type="number"
              min={minItem}
              max={maxItem}
              value={inputVal}
              onChange={(e) => {
                setInputVal(e.target.value);
                setLocalError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAdd();
                }
              }}
              placeholder={`e.g. 12`}
              className="w-full text-xs px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface-1)] text-[var(--text-primary)] focus:outline-hidden focus:ring-2 focus:ring-teal-500"
            />
            <span className="absolute right-2.5 top-2 text-[10px] text-[var(--text-muted)]">hours</span>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[var(--surface-2)] hover:bg-[var(--surface-1)] text-[var(--text-primary)] border border-[var(--border)] text-xs font-semibold cursor-pointer transition-colors"
          >
            <Plus className="size-3.5" />
            <span>Add</span>
          </button>
        </div>
      )}

      {/* Info & Limit Note */}
      <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
        <span>
          Each interval must be {minItem} to {maxItem} hours before the deadline.
        </span>
        <span className="font-mono">
          {values.length} / {maxItems} intervals
        </span>
      </div>

      {/* Error Displays */}
      {(localError || error) && (
        <div className="flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400">
          <AlertCircle className="size-3.5 shrink-0" />
          <span>{localError || error}</span>
        </div>
      )}
    </div>
  );
}
