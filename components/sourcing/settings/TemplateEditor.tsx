"use client";

import React, { useMemo, useRef } from "react";
import { SourcingSettingPlaceholder } from "@/lib/sourcing/types";
import { AlertCircle, Eye, Sparkles } from "lucide-react";

interface TemplateEditorProps {
  value: string;
  onChange: (val: string) => void;
  placeholders: SourcingSettingPlaceholder[];
  disabled?: boolean;
  error?: string;
}

export function TemplateEditor({
  value,
  onChange,
  placeholders,
  disabled = false,
  error,
}: TemplateEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Detect unknown placeholders in real-time
  const unknownPlaceholders = useMemo(() => {
    const allowed = new Set(placeholders.map((p) => p.name));
    const matches = value.match(/\{[^}]+\}/g) || [];
    return Array.from(new Set(matches.filter((m) => !allowed.has(m))));
  }, [value, placeholders]);

  // Insert placeholder at cursor
  const handleInsert = (placeholderName: string) => {
    if (disabled) return;
    const textarea = textareaRef.current;
    if (!textarea) {
      onChange(value + placeholderName);
      return;
    }
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const nextVal = value.substring(0, start) + placeholderName + value.substring(end);
    onChange(nextVal);

    setTimeout(() => {
      textarea.focus();
      const pos = start + placeholderName.length;
      textarea.setSelectionRange(pos, pos);
    }, 10);
  };

  // Render live preview by replacing placeholders with sample values
  const previewText = useMemo(() => {
    if (!value) return "";
    let rendered = value;
    for (const p of placeholders) {
      rendered = rendered.split(p.name).join(p.sample || "Not specified");
    }
    return rendered;
  }, [value, placeholders]);

  const isLengthInvalid = value.length < 50 || value.length > 4000;

  return (
    <div className="space-y-4">
      {/* Available Placeholders Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
            <Sparkles className="size-3.5 text-teal-600 dark:text-teal-400" />
            <span>Click to insert placeholder at cursor:</span>
          </span>
          <span
            className={`font-mono text-xs ${
              isLengthInvalid ? "text-amber-600 dark:text-amber-400 font-bold" : "text-[var(--text-muted)]"
            }`}
          >
            {value.length} / 4,000 chars (min 50)
          </span>
        </div>
        <div
          tabIndex={0}
          role="region"
          aria-label="Available brief placeholders"
          className="flex flex-wrap gap-1.5 p-2 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] max-h-36 overflow-y-auto focus:outline-hidden focus:ring-1 focus:ring-teal-500"
        >
          {placeholders.map((p) => (
            <button
              key={p.name}
              type="button"
              disabled={disabled}
              onClick={() => handleInsert(p.name)}
              title={`${p.label}: "${p.sample}"`}
              className="px-2 py-1 text-xs font-mono font-medium rounded bg-[var(--surface-1)] hover:bg-teal-50 dark:hover:bg-teal-950/40 text-teal-700 dark:text-teal-300 border border-[var(--border)] hover:border-teal-500 transition-colors disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {/* Editor & Preview Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Editor Textarea */}
        <div className="space-y-1">
          <label className="text-xs font-semibold text-[var(--text-secondary)] block">
            Template Source
          </label>
          <textarea
            ref={textareaRef}
            value={value}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
            rows={12}
            className={`w-full font-mono text-xs p-3 rounded-lg border bg-[var(--surface-1)] text-[var(--text-primary)] focus:outline-hidden focus:ring-2 focus:ring-teal-500 transition-all ${
              unknownPlaceholders.length > 0 || error
                ? "border-amber-500 dark:border-amber-400 ring-1 ring-amber-500"
                : "border-[var(--border)]"
            } disabled:opacity-60 disabled:cursor-not-allowed`}
            placeholder="Enter vendor brief template with placeholders..."
          />
        </div>

        {/* Live Preview Panel */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
              <Eye className="size-3.5 text-teal-600 dark:text-teal-400" />
              <span>Live Preview (with sample values)</span>
            </label>
            <span className="text-[11px] text-[var(--text-muted)]">Read-only render</span>
          </div>
          <div
            data-testid="brief-template-preview"
            tabIndex={0}
            role="region"
            aria-label="Brief template preview"
            className="p-3 rounded-lg border border-[var(--border)] bg-[var(--surface-2)]/60 text-xs text-[var(--text-primary)] font-sans whitespace-pre-wrap min-h-[240px] max-h-[300px] overflow-y-auto leading-relaxed focus:outline-hidden focus:ring-1 focus:ring-teal-500"
          >
            {previewText || <span className="text-[var(--text-muted)] italic">Preview appears here...</span>}
          </div>
        </div>
      </div>

      {/* Unknown Placeholders Warning Banner */}
      {unknownPlaceholders.length > 0 && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs">
          <AlertCircle className="size-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-bold">Unknown placeholder flagged: </span>
            <div className="flex flex-wrap gap-1 mt-1">
              {unknownPlaceholders.map((up) => (
                <span
                  key={up}
                  className="px-1.5 py-0.5 rounded bg-amber-200 dark:bg-amber-900 font-mono font-bold"
                >
                  {up}
                </span>
              ))}
            </div>
            <p className="text-[11px] opacity-90 mt-1">
              Placeholders must match the official registry list. Unknown placeholders will be rejected with error 422 upon saving.
            </p>
          </div>
        </div>
      )}

      {/* Backend 422 Error Banner */}
      {error && (
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs">
          <AlertCircle className="size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
