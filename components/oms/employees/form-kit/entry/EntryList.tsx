"use client";

import { useConfirm } from "@/hooks/use-confirm";
import * as React from "react";
import { cn } from "@/components/ui/utils";
import { Plus, Clock } from "lucide-react";
import { EntryCard } from "./EntryCard";
import { InlineEntryEditor } from "./InlineEntryEditor";
import { YesNoSwitch } from "../YesNoSwitch";
import { ShieldCheck } from "lucide-react";

interface FieldConfig {
  key: string;
  label: string;
  type?: "text" | "date" | "select" | "textarea" | "number" | "email" | "tel";
  options?: string[];
  required?: boolean;
  placeholder?: string;
}

interface HrmsRow {
  id: string;
  [key: string]: string;
}

interface EntryListProps {
  sectionId: string;
  entries: HrmsRow[];
  onChange: (entries: HrmsRow[]) => void;
  onAdd?: () => void;
  onEdit?: (rowId: string) => void;
  onSave?: (rowId: string, updates: HrmsRow) => void;
  onDuplicate?: (rowId: string) => void;
  onRemove?: (rowId: string) => void;
  showNone?: boolean;
  locked?: boolean;
  label?: string;
  showRequired?: boolean;
  required?: boolean;
  fields?: FieldConfig[];
  summaryFields?: string[];
  noneOptionLabel?: string;
  onNoneChange?: (isNone: boolean) => void;
  isNone?: boolean;
  onUnsavedChange?: (hasUnsaved: boolean) => void;
}

interface UndoState {
  entry: HrmsRow;
  timeoutId: NodeJS.Timeout;
}

export function EntryList({
  sectionId,
  entries = [],
  onChange,
  onAdd,
  onEdit,
  onSave,
  onDuplicate,
  onRemove,
  showNone = false,
  locked = false,
  label,
  showRequired = false,
  required = false,
  fields = [],
  summaryFields = [],
  noneOptionLabel = "None",
  onNoneChange,
  isNone = false,
  onUnsavedChange,
}: EntryListProps) {
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [isAdding, setIsAdding] = React.useState(false);
  const [pendingUndo, setPendingUndo] = React.useState<UndoState | null>(null);
  const [hasUnsaved, setHasUnsaved] = React.useState(false);

  React.useEffect(() => {
    onUnsavedChange?.(hasUnsaved || isAdding || editingId !== null);
  }, [hasUnsaved, isAdding, editingId, onUnsavedChange]);

  const generateNewRowId = () => {
    return `new-${sectionId}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  };

  const handleAdd = () => {
    if (locked) return;
    setIsAdding(true);
    setEditingId(null);
    setHasUnsaved(true);
    onAdd?.();
  };

  const handleSaveNew = (values: Record<string, string>) => {
    const newEntry: HrmsRow = {
      id: generateNewRowId(),
      ...values,
    };
    onChange([...entries, newEntry]);
    onSave?.(newEntry.id, newEntry);
    setIsAdding(false);
    setHasUnsaved(false);
  };

  const handleSaveAndAddAnother = (values: Record<string, string>) => {
    const newEntry: HrmsRow = {
      id: generateNewRowId(),
      ...values,
    };
    onChange([...entries, newEntry]);
    onSave?.(newEntry.id, newEntry);
    // Keep editor open for another entry
    setHasUnsaved(true);
  };

  const confirm = useConfirm();
  function cancelEdit(discard: () => void, anchor: HTMLElement | null) {
    if (hasUnsaved) {
      confirm({ title: "Discard changes to this entry?", description: "Your unsaved changes will be lost.", confirmLabel: "Discard", variant: "destructive" }, discard)(anchor);
    } else discard();
  }

  const handleCancelAdd = (anchor: HTMLElement | null) => cancelEdit(() => {
    setIsAdding(false);
    setHasUnsaved(false);
  }, anchor);

  const handleEdit = (rowId: string) => {
    if (locked) return;
    setEditingId(rowId);
    setIsAdding(false);
    setHasUnsaved(true);
    onEdit?.(rowId);
  };

  const handleSaveEdit = (rowId: string, values: Record<string, string>) => {
    const updatedEntry: HrmsRow = { ...entries.find((e) => e.id === rowId), ...values, id: rowId };
    const updatedEntries = entries.map((e) => (e.id === rowId ? updatedEntry : e));
    onChange(updatedEntries);
    onSave?.(rowId, updatedEntry);
    setEditingId(null);
    setHasUnsaved(false);
  };

  const handleCancelEdit = (anchor: HTMLElement | null) => cancelEdit(() => {
    setEditingId(null);
    setHasUnsaved(false);
  }, anchor);

  const handleDuplicate = (rowId: string) => {
    if (locked) return;
    const original = entries.find((e) => e.id === rowId);
    if (original) {
      const duplicate: HrmsRow = {
        ...original,
        id: generateNewRowId(),
      };
      onChange([...entries, duplicate]);
      onDuplicate?.(rowId);
    }
  };

  const handleRemove = (rowId: string) => {
    if (locked) return;
    const entryToRemove = entries.find((e) => e.id === rowId);
    if (!entryToRemove) return;

    // Remove from list
    const updatedEntries = entries.filter((e) => e.id !== rowId);
    onChange(updatedEntries);
    onRemove?.(rowId);

    // Start 8-second undo timer
    const timeoutId = setTimeout(() => {
      setPendingUndo(null);
    }, 8000);

    setPendingUndo({
      entry: entryToRemove,
      timeoutId,
    });
  };

  const handleUndoRemove = () => {
    if (!pendingUndo) return;
    clearTimeout(pendingUndo.timeoutId);
    // Re-add the entry
    onChange([...entries, pendingUndo.entry]);
    setPendingUndo(null);
  };

  const handleNoneToggle = () => {
    if (onNoneChange) {
      onNoneChange(!isNone);
    }
  };

  const getStatusChips = (entry: HrmsRow) => {
    const chips = [];
    if (entry.attested === "Yes") {
      chips.push({ label: "Attested", variant: "success" as const });
    }
    if (entry.expired === "true" || entry.expired === "Yes") {
      chips.push({ label: "Expired", variant: "error" as const });
    }
    if (entry.primary === "true" || entry.primary === "Yes") {
      chips.push({ label: "Primary", variant: "default" as const });
    }
    return chips;
  };

  return (
    <div className="space-y-3">
      {/* Section header */}
      {(label || showRequired) && (
        <div className="flex items-center justify-between">
          {label && (
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-semibold text-slate-900">{label}</h4>
              {showRequired && required && (
                <span className="text-xs font-semibold text-rose-600">*</span>
              )}
            </div>
          )}
          <div className="text-xs text-slate-500">
            {entries.length} {entries.length === 1 ? "entry" : "entries"}
          </div>
        </div>
      )}

      {/* None option */}
      {showNone && !locked && (
        <button
          type="button"
          onClick={handleNoneToggle}
          className={cn(
            "w-full text-left px-3 py-2 rounded-md border transition-colors text-sm",
            isNone
              ? "border-slate-400 bg-slate-100 text-slate-700"
              : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
          )}
          aria-pressed={isNone}
        >
          {isNone ? `✓ ${noneOptionLabel}` : noneOptionLabel}
        </button>
      )}

      {/* Unsaved entry amber state */}
      {(hasUnsaved || isAdding || editingId !== null) && (
        <div className="px-3 py-2 rounded-md bg-amber-50 border border-amber-300 text-amber-800 text-xs font-medium">
          ⚠ Unsaved entry
        </div>
      )}

      {/* Add button */}
      {!locked && !isAdding && !isNone && (
        <button
          type="button"
          onClick={handleAdd}
          className="w-full flex items-center justify-center gap-2 min-h-11 px-4 rounded-md border-2 border-dashed border-slate-300 bg-white text-slate-700 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 transition-colors text-sm font-medium"
        >
          <Plus className="h-4 w-4" />
          Add {label?.toLowerCase() || "entry"}
        </button>
      )}

      {/* Inline editor for new entry */}
      {isAdding && !locked && (
        <InlineEntryEditor
          fields={fields}
          initialValues={{}}
          onSave={handleSaveNew}
          onSaveAndAddAnother={handleSaveAndAddAnother}
          onCancel={handleCancelAdd}
          mode="add"
        />
      )}

      {/* Entries list */}
      {!isNone && (
        <div className="space-y-2">
          {entries.map((entry) => (
            <div key={entry.id}>
              {editingId === entry.id ? (
                <InlineEntryEditor
                  fields={fields}
                  initialValues={entry}
                  onSave={(values) => handleSaveEdit(entry.id, values)}
                  onSaveAndAddAnother={(values) => {
                    handleSaveEdit(entry.id, values);
                    handleAdd();
                  }}
                  onCancel={handleCancelEdit}
                  mode="edit"
                />
              ) : (
                <div>
                  <EntryCard
                    entry={entry}
                    onEdit={() => handleEdit(entry.id)}
                    onDuplicate={() => handleDuplicate(entry.id)}
                    onRemove={() => handleRemove(entry.id)}
                    disabled={locked}
                    summaryFields={summaryFields}
                    statusChips={getStatusChips(entry)}
                  />
                  {/* Sponsorship panel inside family card */}
                  {sectionId === "family" && (
                    <div className="mt-2 p-3 bg-white border border-blue-200 rounded-lg space-y-3">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-blue-600" />
                        <span className="text-sm font-medium text-blue-900">Sponsorship</span>
                      </div>
                      <YesNoSwitch
                        label="Sponsored by the company"
                        value={entry.sponsored === "Yes" ? "yes" : "no"}
                        onChange={(val) => {
                          const updatedEntries = entries.map((e) =>
                            e.id === entry.id ? { ...e, sponsored: val === "yes" ? "Yes" : "No" } : e
                          );
                          onChange(updatedEntries);
                        }}
                      />
                      {entry.sponsored === "Yes" && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pl-2">
                          <div>
                            <label className="text-xs text-slate-600">Name</label>
                            <input
                              type="text"
                              value={entry.name || ""}
                              readOnly
                              className="w-full min-h-9 rounded-md border border-slate-200 px-2 py-1 text-sm bg-slate-50"
                            />
                          </div>
                          <div>
                            <label className="text-xs text-slate-600">Relation</label>
                            <input
                              type="text"
                              value={entry.relation || ""}
                              readOnly
                              className="w-full min-h-9 rounded-md border border-slate-200 px-2 py-1 text-sm bg-slate-50"
                            />
                          </div>
                          <div>
                            <label className="text-xs text-slate-600">Mobile</label>
                            <input
                              type="text"
                              value={entry.mobile || ""}
                              readOnly
                              className="w-full min-h-9 rounded-md border border-slate-200 px-2 py-1 text-sm bg-slate-50"
                            />
                          </div>
                          <div>
                            <label className="text-xs text-slate-600">Email</label>
                            <input
                              type="email"
                              value={entry.email || ""}
                              readOnly
                              className="w-full min-h-9 rounded-md border border-slate-200 px-2 py-1 text-sm bg-slate-50"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Undo remove notification */}
      {pendingUndo && (
        <div className="flex items-center justify-between px-3 py-2 rounded-md bg-amber-50 border border-amber-300 text-amber-800 text-sm">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            <span>Entry removed</span>
          </div>
          <button
            type="button"
            onClick={handleUndoRemove}
            className="font-medium hover:underline"
          >
            Undo
          </button>
        </div>
      )}
    </div>
  );
}
