"use client";

import { AdaptiveDialog } from "@/components/ui/adaptive-dialog";
import * as React from "react";
import { cn } from "@/components/ui/utils";
import { ChevronDown, ChevronUp, Folder } from "lucide-react";

interface OrgUnitNode {
  id: string;
  name: string;
  parentId?: string;
  level?: number;
  children?: OrgUnitNode[];
}

interface OrgUnitPickerProps {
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
  /** Current selected org unit ID */
  value?: string;
  /** On value change */
  onChange: (value: string | null) => void;
  /** Available org units (tree data) */
  units: OrgUnitNode[];
  /** Whether to show the required marker */
  showRequired?: boolean;
}

export function OrgUnitPicker({
  label,
  required: req,
  helperText,
  errorText,
  disabled,
  readOnly,
  value,
  onChange,
  units,
  showRequired = true,
}: OrgUnitPickerProps) {
  const isDisabled = disabled || readOnly;
  const [open, setOpen] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [selectedNode, setSelectedNode] = React.useState<OrgUnitNode | null>(() => {
    if (value) return units.find((u) => u.id === value || u.name === value) || null;
    return null;
  });

  React.useEffect(() => {
    if (value) {
      const found = units.find((u) => u.id === value || u.name === value);
      setSelectedNode(found || null);
    } else {
      setSelectedNode(null);
    }
  }, [value, units]);

  // Find root units (no parent)
  const rootUnits = units.filter((u) => !u.parentId);

  // Get all descendants of a node
  const getAllDescendants = (node: OrgUnitNode): OrgUnitNode[] => {
    const descendants: OrgUnitNode[] = [];
    const traverse = (n: OrgUnitNode) => {
      if (n.children) {
        n.children.forEach((child) => {
          descendants.push(child);
          traverse(child);
        });
      }
    };
    traverse(node);
    return descendants;
  };

  // Get path from root to a node
  const getPath = (node: OrgUnitNode): string => {
    const path: string[] = [];
    let current: OrgUnitNode | null = node;
    let count = 0;
    while (current && count < 10) {
      path.unshift(current.name);
      current = units.find((u) => u.id === current?.parentId) ?? null;
      count++;
    }
    return path.join(" > ");
  };

  // Filter nodes by search term
  const filteredUnits = React.useMemo(() => {
    if (!searchTerm) return units;
    const term = searchTerm.toLowerCase();
    const matchNode = (node: OrgUnitNode): boolean => {
      const matches = node.name.toLowerCase().includes(term);
      if (matches) return true;
      if (node.children) {
        return node.children.some(matchNode);
      }
      return false;
    };
    return units.filter((u) => matchNode(u) || u.name.toLowerCase().includes(term));
  }, [searchTerm, units]);

  const [expandedNodes, setExpandedNodes] = React.useState<Set<string>>(
    new Set(units.map((u) => u.id))
  );

  return (
    <div className="relative space-y-1.5 min-w-0">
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

      {/* Org unit picker wrapper */}
      <div
        role="button"
        aria-label={selectedNode ? getPath(selectedNode) : "Search and select an organisation unit"}
        tabIndex={isDisabled ? -1 : 0}
        aria-disabled={isDisabled ? "true" : undefined}
        aria-readonly={!!readOnly}
        onClick={() => !isDisabled && setOpen(!open)}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !isDisabled) {
            e.preventDefault();
            setOpen(!open);
          }
        }}
        className={cn(
          "relative flex items-center justify-between w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#252d55] shadow-sm cursor-pointer min-h-11 h-11",
          isDisabled && "opacity-50 cursor-not-allowed pointer-events-none",
        )}
      >
        <span className="truncate">{selectedNode ? getPath(selectedNode) : "Search and select an organisation unit"}</span>
        <ChevronDown
          className={cn("h-4 w-4 text-slate-400 shrink-0 transition-transform", open && "rotate-180")}
        />
      </div>

      {/* Tree view */}
      <AdaptiveDialog open={open} onClose={() => setOpen(false)} label="Org unit picker"
        className={cn(
          "absolute top-full left-0 w-full max-w-md rounded-md border border-slate-300 bg-white shadow-lg z-50 mt-1 max-h-80 overflow-y-auto",
          "focus:outline-none",
          disabled && "pointer-events-none opacity-50",
        )}
      >
        <div className="p-3 border-b border-slate-200 space-y-2">
          <h3 className="text-sm font-medium text-slate-600">
            Select Organizational Unit
          </h3>
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search organisation units…"
            className="w-full h-9 rounded-md border border-slate-300 px-2.5 text-sm outline-none focus:ring-2 focus:ring-[#252d55]"
          />
        </div>
        <div className="p-2 space-y-1 max-h-60 overflow-y-auto">
          {filteredUnits.length === 0 && !searchTerm && (
            <div className="p-3 text-sm text-slate-500 text-center">
              No organisation units available.
            </div>
          )}
          {filteredUnits.map((unit) => {
            const isExpanded = expandedNodes.has(unit.id);
            const isSelected = selectedNode?.id === unit.id;
            const path = getPath(unit);
            const hasChildren = unit.children && unit.children.length > 0;

            return (
              <div
                key={unit.id}
                role="option"
                aria-selected={isSelected}
                aria-label={unit.name}
                className={cn(
                  "flex items-center rounded-sm px-2 py-1.5 select-none cursor-pointer focus:outline-none focus:bg-slate-50 focus:text-slate-900 group",
                  isSelected
                    ? "bg-blue-50 text-blue-700 font-medium"
                    : "",
                  focused && "focus-bg-slate-50 focus:text-slate-900",
                )}
                onMouseOver={() => setFocused(true)}
                onClick={() => {
                  setOpen(false);
                  onChange(unit.id);
                  setSelectedNode(unit);
                }}
              >
                  <div className="flex items-center gap-2 min-w-0">
                    {/* Icon based on children */}
                    <svg
                      className={cn(
                        "h-4 w-4 text-slate-400 shrink-0",
                        hasChildren && "text-blue-500",
                        isSelected && "text-blue-700",
                        !hasChildren && "text-emerald-500"
                      )}
                      viewBox="0 0 20 20"
                    >
                      {hasChildren ? (
                        <g>
                          <path
                            fillRule="evenodd"
                            d="M5.293 5.293a1 1 0 011.414 0L10.5 10.907a1 1 0 01-1.414 1.414L5.293 6.707a1 1 0 010-1.414z"
                            clipRule="evenodd"
                          />
                          {hasChildren && (
                            <path
                              fillRule="evenodd"
                              d="M1.75 9.25a.75.75 0 01.75-.75h11.5a.75.75 0 010 1.5h-11.5a.75.75 0 01-.75-.75z"
                              clipRule="evenodd"
                            />
                          )}
                        </g>
                      ) : (
                        <Folder className="h-4 w-4" />
                      )}
                    </svg>

                    <span className="flex-1 truncate">
                      <span className="font-medium text-slate-900">{unit.name}</span>
                      {path && <span className="text-xs text-slate-500 block truncate">{path}</span>}
                      {searchTerm && unit.name.toLowerCase().includes(searchTerm.toLowerCase()) && (
                        <span className="bg-blue-500 text-white text-xs px-1 rounded ml-1">
                          matched
                        </span>
                      )}
                    </span>

                    {hasChildren && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setExpandedNodes((prev) => {
                            const next = new Set(prev);
                            if (next.has(unit.id)) {
                              next.delete(unit.id);
                            } else {
                              next.add(unit.id);
                            }
                            return next;
                          });
                        }}
                        className={cn(
                          "ml-2 p-0.5 rounded border border-slate-200",
                          expandedNodes.has(unit.id)
                            ? "rotate-180"
                            : "",
                          "h-3 w-3 text-slate-400 shrink-0"
                        )}
                        aria-pressed={expandedNodes.has(unit.id)}
                      >
                        {expandedNodes.has(unit.id) ? <ChevronUp /> : <ChevronDown />}
                      </button>
                    )}
                  </div>

                  {hasChildren && isExpanded && (
                    <div className="pl-4 text-xs text-slate-500">{unit.name}</div>
                  )}
                </div>
              );
            })}
          </div>

          {/* No results */}
          {!filteredUnits.length && searchTerm.length > 0 && (
            <div
              role="option"
              className="p-2 text-slate-500 text-center"
            >
              No units match your search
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
                if (selectedNode) {
                  onChange(selectedNode.id);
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
      </AdaptiveDialog>
    </div>
  );
}