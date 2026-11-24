"use client";

import React from "react";
import { AlertCircle, RotateCcw, Save } from "lucide-react";

interface SettingsSaveBarProps {
  isDirty: boolean;
  changedCount: number;
  changedKeys: string[];
  isSaving: boolean;
  onDiscard: () => void;
  onSave: () => void;
}

export function SettingsSaveBar({
  isDirty,
  changedCount,
  changedKeys,
  isSaving,
  onDiscard,
  onSave,
}: SettingsSaveBarProps) {
  if (!isDirty) return null;

  return (
    <footer
      role="region"
      aria-label="Sourcing settings actions toolbar"
      className="sticky bottom-0 z-40 w-full border-t border-[var(--border)] bg-[var(--surface-1)]/95 backdrop-blur-md px-4 sm:px-6 py-3.5 shadow-xl transition-all duration-200"
    >
      <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4">
        {/* Left Side: Unsaved Changes Badge */}
        <div className="flex items-center gap-2.5">
          <div className="flex size-7 items-center justify-center rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 shrink-0">
            <AlertCircle className="size-4" />
          </div>
          <div>
            <span className="text-xs font-bold text-[var(--text-primary)]">
              {changedCount} unsaved {changedCount === 1 ? "modification" : "modifications"}
            </span>
            <span className="text-[11px] text-[var(--text-muted)] ml-2 hidden sm:inline">
              ({changedKeys.slice(0, 3).join(", ")}
              {changedKeys.length > 3 ? ` +${changedKeys.length - 3} more` : ""})
            </span>
          </div>
        </div>

        {/* Right Side: Action Controls */}
        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
          <button
            type="button"
            onClick={onDiscard}
            disabled={isSaving}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] hover:bg-[var(--surface-1)] text-xs font-semibold text-[var(--text-primary)] disabled:opacity-50 cursor-pointer min-h-[44px] transition-colors"
          >
            <RotateCcw className="size-3.5" />
            <span>Discard Changes</span>
          </button>

          <button
            type="button"
            onClick={onSave}
            disabled={isSaving}
            className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs disabled:opacity-50 cursor-pointer min-h-[44px] transition-all"
          >
            <Save className="size-4" />
            <span>{isSaving ? "Saving..." : "Review & Save"}</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
