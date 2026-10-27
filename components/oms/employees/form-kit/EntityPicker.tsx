"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";
import { User, Shield, Briefcase, Award, ChevronDown, ChevronRight } from "lucide-react";

interface EntityOption {
  id: string;
  label: string;
  type: "designation" | "grade" | "vendor" | "manager";
  context?: string; // Additional context line
}

interface EntityPickerProps {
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
  /** Current selected entity ID */
  value?: string;
  /** On value change */
  onChange: (value: string | null) => void;
  /** Available entities */
  entities: EntityOption[];
  /** Whether to show the required marker */
  showRequired?: boolean;
}

export function EntityPicker({
  label,
  required: req,
  helperText,
  errorText,
  disabled,
  readOnly,
  value,
  onChange,
  entities,
  showRequired = true,
}: EntityPickerProps) {
  const isDisabled = disabled || readOnly;
  const [open, setOpen] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState("");

  const filteredEntities = React.useMemo(() => {
    if (!searchTerm) return entities;
    const term = searchTerm.toLowerCase();
    return entities.filter(
      (e) =>
        e.label.toLowerCase().includes(term) ||
        (e.context?.toLowerCase().includes(term) ?? false)
    );
  }, [searchTerm]);

  const [selectedEntity, setSelectedEntity] = React.useState<EntityOption | null>(
    value ? entities.find((e) => e.id === value) ?? null : null
  );

  const displayLabel = selectedEntity
    ? `${selectedEntity.label}${
        selectedEntity.context
          ? `\n${selectedEntity.context}`
          : ""
      }`
    : "Select entity";

  return (
    <div className="space-y-1.5">
      {/* Label */}
      <label className="block text-sm font-medium text-[#1a1f3d] mb-1">
        {label}
        {showRequired && req ? (
          <span className="ml-1 text-xs font-semibold text-rose-600">*</span>
        ) : null}
      </label>

      {/* Entity picker wrapper */}
      <div
        role="button"
        onClick={() => setOpen(!open)}
        className={cn(
          "relative w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm cursor-pointer disabled:opacity-50 disabled:pointer-events-none",
          "h-9",
        )}
      >
        <div className="flex items-center justify-between">
          <span>{displayLabel}</span>
          <ChevronDown
            className={cn("h-3.5 w-3.5 text-slate-400 shrink-0", open && "rotate-180")}
          />
        </div>
      </div>

      {/* Entity list */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Entity picker"
          className={cn(
            "absolute top-full w-full max-w-md rounded-md border border-slate-300 bg-white shadow-lg z-10 mt-1 max-h-80 overflow-y-auto",
            "focus:outline-none",
            disabled && "pointer-events-none opacity-50",
          )}
        >
          <div className="p-4 border-b border-slate-200">
            <h3 className="text-sm font-medium text-slate-600">
              Select Entity
            </h3>
          </div>
          <div className="p-4 space-y-1 max-h-72 overflow-y-auto">
            {filteredEntities.map((entity) => {
              const isSelected = selectedEntity?.id === entity.id;

              return (
                <div
                  key={entity.id}
                  className={cn(
                    "flex items-start rounded-sm px-2 py-1.5 select-none cursor-pointer focus:outline-none focus:bg-slate-50 focus:text-slate-900 group",
                    isSelected
                      ? "bg-blue-50 text-blue-700 font-medium"
                      : "",
                    focused && "focus-bg-slate-50 focus:text-slate-900",
                  )}
                  onMouseOver={() => setFocused(true)}
                  onClick={() => {
                    setOpen(false);
                    onChange(entity.id);
                  }}
                >
                  <div className="flex items-start gap-2">
                    {/* Type icon */}
                    <svg
                      className={cn(
                        "h-4 w-4 mt-0.5 flex-shrink-0",
                        entity.type === "designation" && "text-blue-500",
                        entity.type === "grade" && "text-emerald-600",
                        entity.type === "vendor" && "text-amber-500",
                        entity.type === "manager" && "text-rose-600"
                      )}
                      viewBox="0 0 20 20"
                    >
                      {entity.type === "designation" && (
                        <Briefcase className="h-4 w-4" />
                      )}
                      {entity.type === "grade" && (
                        <Award className="h-4 w-4" />
                      )}
                      {entity.type === "vendor" && (
                        <Briefcase className="h-4 w-4" />
                      )}
                      {entity.type === "manager" && (
                        <User className="h-4 w-4" />
                      )}
                    </svg>

                    <div className="flex-1 min-w-0">
                      <span className="font-medium text-slate-900 truncate">
                        {entity.label}
                      </span>
                      {entity.context && (
                        <span className="text-xs text-slate-500 truncate line-through/20 block ml-2">
                          {entity.context}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* No results */}
          {!filteredEntities.length && searchTerm.length > 0 && (
            <div
              role="option"
              className="p-2 text-slate-500 text-center"
            >
              No entities match your search
            </div>
          )}

          {/* Apply button */}
          <div className="p-4 border-t border-slate-200 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className={cn(
                "px-4 py-1.5 rounded border border-slate-300 text-sm text-slate-600 hover:bg-slate-50 transition-colors",
                isDisabled && "opacity-50 pointer-events-none",
              )}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                if (selectedEntity) {
                  onChange(selectedEntity.id);
                }
              }}
              className={cn(
                "px-4 py-1.5 rounded bg-blue-500 text-white text-sm font-medium hover:bg-blue-600 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400",
                isDisabled && "opacity-50 pointer-events-none",
              )}
            >
              Select
            </button>
          </div>
        </div>
      )}
    </div>
  );
}