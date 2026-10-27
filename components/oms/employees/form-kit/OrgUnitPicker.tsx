"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";
import { ChevronDown, Search, Folder, FolderOpen } from "lucide-react";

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
  const [selectedNode, setSelectedNode] = React.useState<OrgUnitNode | null>(null);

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
    while (current) {
      path.unshift(current.name);
      current = units.find((u) => u.id === current.parentId) ?? null;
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
  }, [searchTerm]);

  const [expandedNodes, setExpandedNodes] = React.useState<Set<string>>(
    new Set(rootUnits.map((u) => u.id))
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

      {/* Org unit picker wrapper */}
      <div
        role="button"
        onClick={() => setOpen(!open)}
        className={cn(
          "relative w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm cursor-pointer disabled:opacity-50 disabled:pointer-events-none",
          "h-9",
        )}
      >
        <div className="flex items-center justify-between">
          <span>{selectedNode ? getPath(selectedNode) : "Select org unit"}</span>
          <ChevronDown
            className={cn("h-3.5 w-3.5 text-slate-400 shrink-0", open && "rotate-180")}
          />
        </div>
      </div>

      {/* Tree view */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Org unit picker"
          className={cn(
            "absolute top-full w-full max-w-md rounded-md border border-slate-300 bg-white shadow-lg z-10 mt-1 max-h-80 overflow-y-auto",
            "focus:outline-none",
            disabled && "pointer-events-none opacity-50",
          )}
        >
          <div className="p-4 border-b border-slate-200">
            <h3 className="text-sm font-medium text-slate-600">
              Select Organizational Unit
            </h3>
          </div>
          <div className="p-4 space-y-1 max-h-72 overflow-y-auto">
            {filteredUnits.map((unit) => {
              const isExpanded = expandedNodes.has(unit.id);
              const isSelected = selectedNode?.id === unit.id;
              const path = getPath(unit);
              const hasChildren = unit.children && unit.children.length > 0;

              return (
                <div
                  key={unit.id}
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
                      {unit.name}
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
                            next.toggle(unit.id);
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
        </div>
      )}
    </div>
  );
}