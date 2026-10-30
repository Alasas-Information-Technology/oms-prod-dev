"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";
import { Save, Plus, X } from "lucide-react";

interface FieldConfig {
  key: string;
  label: string;
  type?: "text" | "date" | "select" | "textarea" | "number" | "email" | "tel";
  options?: string[];
  required?: boolean;
  placeholder?: string;
}

interface InlineEntryEditorProps {
  fields: FieldConfig[];
  initialValues?: Record<string, string>;
  onSave: (values: Record<string, string>) => void;
  onSaveAndAddAnother: (values: Record<string, string>) => void;
  onCancel: () => void;
  mode?: "add" | "edit";
  showMoreDetails?: boolean;
}

export function InlineEntryEditor({
  fields,
  initialValues = {},
  onSave,
  onSaveAndAddAnother,
  onCancel,
  mode = "add",
  showMoreDetails = true,
}: InlineEntryEditorProps) {
  const [values, setValues] = React.useState<Record<string, string>>(initialValues);
  const [showMore, setShowMore] = React.useState(false);

  // Split fields into required/visible and more details
  const requiredFields = fields.filter((f) => f.required !== false);
  const moreFields = fields.filter((f) => f.required === false);

  const handleChange = (key: string, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = (e?: React.FormEvent) => {
    e?.preventDefault();
    onSave(values);
  };

  const handleSaveAndAddAnother = (e?: React.FormEvent) => {
    e?.preventDefault();
    onSaveAndAddAnother(values);
  };

  // Keyboard shortcuts
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCancel();
      }
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        handleSave();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [values]);

  const renderField = (field: FieldConfig) => {
    const value = values[field.key] || "";

    if (field.type === "select" && field.options) {
      return (
        <div key={field.key} className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700">
            {field.label}
            {field.required !== false && <span className="text-rose-600 ml-1">*</span>}
          </label>
          <select
            value={value}
            onChange={(e) => handleChange(field.key, e.target.value)}
            className="w-full min-h-11 rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            required={field.required !== false}
          >
            <option value="">Select...</option>
            {field.options.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      );
    }

    if (field.type === "textarea") {
      return (
        <div key={field.key} className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700">
            {field.label}
            {field.required !== false && <span className="text-rose-600 ml-1">*</span>}
          </label>
          <textarea
            value={value}
            onChange={(e) => handleChange(field.key, e.target.value)}
            placeholder={field.placeholder}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            rows={3}
            required={field.required !== false}
          />
        </div>
      );
    }

    return (
      <div key={field.key} className="space-y-1.5">
        <label className="block text-sm font-medium text-slate-700">
          {field.label}
          {field.required !== false && <span className="text-rose-600 ml-1">*</span>}
        </label>
        <input
          type={field.type || "text"}
          value={value}
          onChange={(e) => handleChange(field.key, e.target.value)}
          placeholder={field.placeholder}
          className="w-full min-h-11 rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          required={field.required !== false}
        />
      </div>
    );
  };

  return (
    <div
      className="rounded-xl border-2 border-blue-400 bg-blue-50/30 p-4 space-y-4 shadow-sm"
      role="group"
      aria-label={mode === "add" ? "Add new entry" : "Edit entry"}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {requiredFields.map(renderField)}
      </div>

      {showMoreDetails && moreFields.length > 0 && (
        <div>
          <button
            type="button"
            onClick={() => setShowMore(!showMore)}
            className="text-sm text-blue-600 hover:text-blue-800 font-medium"
          >
            {showMore ? "Less details" : "More details"}
          </button>
          {showMore && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
              {moreFields.map(renderField)}
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-blue-200">
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center gap-2 min-h-10 px-4 rounded-md bg-blue-700 text-white hover:bg-blue-800 transition-colors text-sm font-medium"
        >
          <Save className="h-4 w-4" />
          Save entry
        </button>
        <button
          type="button"
          onClick={handleSaveAndAddAnother}
          className="inline-flex items-center gap-2 min-h-10 px-4 rounded-md bg-blue-600 text-white hover:bg-blue-700 transition-colors text-sm font-medium"
        >
          <Plus className="h-4 w-4" />
          Save and add another
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-2 min-h-10 px-4 rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors text-sm font-medium"
        >
          <X className="h-4 w-4" />
          Cancel
        </button>
        <span className="text-xs text-slate-500 ml-auto">
          Enter/Ctrl+Enter to save • Esc to cancel
        </span>
      </div>
    </div>
  );
}
