"use client";

import { useConfirm } from "@/hooks/use-confirm";
import * as React from "react";
import { cn } from "@/components/ui/utils";
import { Edit, Copy, Trash2 } from "lucide-react";

interface EntryCardProps {
  entry: Record<string, any>;
  onEdit: () => void;
  onDuplicate: () => void;
  onRemove: () => void;
  disabled?: boolean;
  summaryFields?: string[];
  statusChips?: Array<{ label: string; variant?: "default" | "success" | "warning" | "error" }>;
}

export function EntryCard({
  entry,
  onEdit,
  onDuplicate,
  onRemove,
  disabled = false,
  summaryFields = [],
  statusChips = [],
}: EntryCardProps) {
  const confirm = useConfirm();
  const confirmRemove = confirm({
    title: "Remove this entry?",
    description: "This entry will be removed from the form.",
    confirmLabel: "Remove entry",
    variant: "destructive",
  }, onRemove);
  const [showActions, setShowActions] = React.useState(false);

  // Build summary line from key fields
  const summary = summaryFields.length > 0
    ? summaryFields
        .map((field) => entry[field])
        .filter(Boolean)
        .join(" · ")
    : Object.entries(entry)
        .filter(([key]) => key !== "id" && key !== "dirty")
        .slice(0, 4)
        .map(([_, value]) => value)
        .filter(Boolean)
        .join(" · ");

  return (
    <div
      className={cn(
        "group relative rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:border-slate-300 hover:shadow-md",
        disabled && "opacity-50 cursor-not-allowed"
      )}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
      role="article"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Delete" && !disabled) {
          e.preventDefault();
          confirmRemove(e.currentTarget);
        }
        if (e.key === "Enter" && e.ctrlKey && !disabled) {
          e.preventDefault();
          onEdit();
        }
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium text-slate-900 mb-1">
            {summary || "(Empty entry)"}
          </div>
          {statusChips.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {statusChips.map((chip, idx) => (
                <span
                  key={idx}
                  className={cn(
                    "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium",
                    chip.variant === "success" && "bg-emerald-100 text-emerald-700",
                    chip.variant === "warning" && "bg-amber-100 text-amber-700",
                    chip.variant === "error" && "bg-rose-100 text-rose-700",
                    (!chip.variant || chip.variant === "default") && "bg-slate-100 text-slate-700"
                  )}
                >
                  {chip.label}
                </span>
              ))}
            </div>
          )}
        </div>

        <div
          className={cn(
            "flex items-center gap-1 transition-opacity",
            showActions || disabled ? "opacity-100" : "opacity-0"
          )}
        >
          {!disabled && (
            <>
              <button
                type="button"
                onClick={onEdit}
                className="p-1.5 rounded-md hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors"
                title="Edit"
                aria-label="Edit entry"
              >
                <Edit className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onDuplicate}
                className="p-1.5 rounded-md hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors"
                title="Duplicate"
                aria-label="Duplicate entry"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={confirmRemove}
                className="p-1.5 rounded-md hover:bg-rose-50 text-slate-600 hover:text-rose-700 transition-colors"
                title="Remove"
                aria-label="Remove entry"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
