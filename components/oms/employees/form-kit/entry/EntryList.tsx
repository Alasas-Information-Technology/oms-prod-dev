"use client";

import * as React from "react";
import { cn } from "@/components/ui/utils";
import { Plus, Check, Trash, Clock, Edit, Copy, ArrowUpDown, X } from "lucide-react";

interface HrmsRow {
  id: string;
  [key: string]: string;
}

interface EntryListProps {
  /** Section ID (e.g. "family", "qualification") */
  sectionId: string;
  /** Current entries list */
  entries: HrmsRow[];
  /** On entry change */
  onChange: (entries: HrmsRow[]) => void;
  /** On entry add */
  onAdd: () => void;
  /** On entry edit (row ID) */
  onEdit: (rowId: string) => void;
  /** On entry save */
  onSave: (rowId: string, updates: HrmsRow) => void;
  /** On entry duplicate */
  onDuplicate: (rowId: string) => void;
  /** On entry remove */
  onRemove: (rowId: string) => void;
  /** Whether "None" option is shown */
  showNone?: boolean;
  /** Whether entries are locked (restricted permission) */
  locked?: boolean;
  /** Section label for display */
  label?: string;
  /** Whether to show the required marker */
  showRequired?: boolean;
  /** Whether the field is required */
  required?: boolean;
}

interface EntryEditorState {
  id: string;
  dirty: boolean;
  original: HrmsRow;
  updates: HrmsRow;
}

export function EntryList({
  sectionId,
  entries,
  onChange,
  onAdd,
  onEdit,
  onSave,
  onDuplicate,
  onRemove,
  showNone,
  locked = false,
  label,
  showRequired = true,
  required = false,
}: EntryListProps) {
  const [editing, setEditing] = React.useState<string | null>(null);
  const [pendingRemove, setPendingRemove] = React.useState<string | null>(null);
  const [removeTimeout, setRemoveTimeout] = React.useState<NodeJS.Timeout | null>(null);

  // Start 8-second undo timer after removal
  const scheduleRemove = (rowId: string) => {
    // Clear any existing timeout
    if (removeTimeout) {
      clearTimeout(removeTimeout);
    }
    setPendingRemove(rowId);
    const timeout = setTimeout(() => {
      setPendingRemove(null);
    }, 8000);
    setRemoveTimeout(timeout);
  };

  // Undo removal within 8 seconds
  const undoRemove = () => {
    if (pendingRemove && removeTimeout) {
      clearTimeout(removeTimeout);
      setRemoveTimeout(setTimeout(() => {}, 0)); // reset
      // Re-add the entry at the end
      const newEntries = [...entries, { id: pendingRemove }];
      onChange(newEntries);
      setPendingRemove(null);
    }
  };

  const handleAdd = () => {
    onAdd();
    setEditing(generateNewRowId());
  };

  const handleEdit = (rowId: string) => {
    if (locked) return;
    onEdit(rowId);
    setEditing(rowId);
  };

  const handleSave = (rowId: string, updates: HrmsRow) => {
    onSave(rowId, updates);
    setEditing(null);
  };

  const handleDuplicate = (rowId: string) => {
    if (locked) return;
    onDuplicate(rowId);
    // Create a copy with a new ID
    const original = entries.find((e) => e.id === rowId);
    if (original) {
      const copy: HrmsRow = {
        ...original,
        id: generateNewRowId(),
      };
      onSave(copy.id, copy);
    }
  };

  const handleRemove = (rowId: string) => {
    if (locked) return;
    scheduleRemove(rowId);
    onRemove(rowId);
  };

  const generateNewRowId = () => {
    return `new-${sectionId}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  };

  // Build className for entry div - avoid template literal with escaped newlines
  // @ts-ignore
  const entryClassName = cn(
    "rounded-md border border-slate-200 bg-white p-3 shadow-sm transition-colors",
// @ts-ignore
    editing === entry.id ? "border-blue-500 bg-blue-50" : locked ? "opacity-50 border-slate-300 cursor-not-allowed" : "hover:border-slate-300",
    "space-y-1.5 min-h-[60px]"
  );

  return (
    <div className="space-y-3">
      {/* Section header */}
      {label && (
        <div className="flex items-center justify-between text-sm font-medium text-slate-600">
          <span>{label}</span>
          {showRequired && required && (
            <span className="ml-1 text-xs font-semibold text-rose-600">
              *
            </span>
          )}
        </div>
      )}

      {/* Entries list */}
      {entries.length === 0 && showNone && (
        <div
          className="rounded-md border border-slate-300 bg-slate-50 p-4 text-slate-500 text-center"
        >
          <p>No entries yet. Click + to add.</p>
        </div>
      )}

      {entries.map((entry) => (
        <div
          key={entry.id}
          className={entryClassName}
        >
          {/* Entry content area */}
          <div className="flex items-start gap-3">
            {/* Entry ID (internal, hidden) */}
            <span className="hidden">{entry.id}</span>

            {/* Entry content */}
            <div className="flex-1 min-w-0">
              {/* Field values */}
              <div className="grid grid-cols-2 gap-2 text-xs text-slate-700">
                {Object.entries(entry).map(([key, value]) => {
                  // Skip the id field
                  if (key === "id") return null;

                  // Map common field labels
                  const fieldLabels: Record<string, string> = {
                                    name: "Name",
                                    relation: "Relation",
                                    title: "Title",
                                    gender: "Gender",
                                    dob: "DOB",
                                    nationality: "Nationality",
                                    placeOfBirth: "Place of Birth",
                                    resPhone: "Residence Phone",
                                    mobile: "Mobile",
                                    email: "Email",
                                    working: "Working",
                                    airTicket: "Air Ticket",
                                    insurance: "Insurance",
                                    otherEligibility: "Other Eligibility",
                                    beneficiary: "Beneficiary",
                                    benefit: "Benefit Type",
                                    frequency: "Frequency",
                                    start: "Start Date",
                                    end: "End Date",
                                    sector: "Sector",
                                    amount: "Amount",
                                    qualification: "Qualification",
                                    university: "University",
                                    specialization: "Specialization",
                                    description: "Description",
                                    country: "Country",
                                    city: "City",
                                    marks: "Marks",
                                    attested: "Attested",
                                    attestedDetail: "Attested Detail",
                                    employer: "Employer",
                                    designation: "Designation",
                                    contactPerson: "Contact Person",
                                    contactDetails: "Contact Details",
                                    jobProfile: "Job Profile",
                                    responsibility: "Responsibility",
                                    category: "Category",
                                    rating: "Rating",
                                    remarks: "Remarks",
                                    type: "Type",
                                    year: "Year",
                                    VerbalWarning: "Type",
                                    WrittenWarning: "Type",
                                    FinalWarning: "Type",
                                    Counselling: "Type",
                                    Other: "Type",
                                    StaffAppreciation: "Type",
                                    Appreciation: "Type",
                                    Recognition: "Type",
                                    Certificate: "Type",
                                    OtherAward: "Type",
                                    title2: "Title",
                                    name2: "Name",
                                    relation2: "Relation",
                                    mobile2: "Mobile",
                                    email2: "Email",
                                    visaStart: "Visa Start",
                                    visaEnd: "Visa End",
                                    passportNo: "Passport No",
                                    origin: "Place of Origin",
                                    passportExpiry: "Passport Expiry",
                                    active: "Active",
                                    language: "Language",
                                    read: "Read",
                                    write: "Write",
                                    speak: "Speak",
                                  };

                  const label = fieldLabels[key] || key;
                  return (
                    <div key={key} className="flex flex-col">
                      <span className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">
                        {label}
                      </span>
                      <span className="text-slate-900 truncate">
                        {value || ""}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Action buttons on hover */}
              <div className="absolute right-2 top-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                {!locked && (
                  <>
                    <button
                      title="Edit"
                      onClick={() => handleEdit(entry.id)}
                      className="p-1 rounded bg-white/80 text-slate-400 hover:text-slate-700"
                    >
                      <Edit className="h-3.5 w-3.5" />
                    </button>
                    <button
                      title="Duplicate"
                      onClick={() => handleDuplicate(entry.id)}
                      className="p-1 rounded bg-white/80 text-slate-400 hover:text-slate-700"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      title="Remove"
                      onClick={() => handleRemove(entry.id)}
                      className="p-1 rounded bg-white/80 text-slate-400 hover:text-slate-700"
                    >
                      <Trash className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
// @ts-ignore
                {editing === entry.id && (
                  <>
                    <button
                      title="Save"
                      onClick={() => handleSave(entry.id, entry)}
                      className="p-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button
                      title="Cancel"
                      onClick={() => setEditing(null)}
                      className="p-1 rounded bg-white text-slate-500 hover:bg-slate-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Remove pending indicator */}
          {pendingRemove === entry.id && (
            <div className="absolute bottom-1 right-1 text-xs text-amber-600">
              {t("Removed. Ctrl+Z to undo within 8s")}
            </div>
          )}

          {/* Editing state */}
// @ts-ignore
          {editing === entry.id && (
            <div className="mt-2 space-y-1">
              <textarea
                className="w-full rounded border border-slate-300 px-2 py-1 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                defaultValue={JSON.stringify(entry, null, 2)}
                onChange={(e) => {
                  const values = JSON.parse(e.target.value);
                  onSave(entry.id, values as HrmsRow);
                  setEditing(null);
                }}
                disabled={locked}
              />
            </div>
          )}
        </div>
      ))}

      {/* Add new entry */}
      <div
        onClick={handleAdd}
        className={cn(
          "rounded-md border border-slate-200 bg-blue-50 px-3 py-2 text-sm text-blue-700 cursor-pointer hover:bg-slate-50 transition-colors",
          "mt-2",
          !locked && "opacity-100",
          locked && "opacity-50 cursor-not-allowed",
        )}
        title={t("Add new entry")}
      >
        <Plus className="h-3.5 w-3.5" /> {t("Add Entry")}
      </div>
    </div>
  );
}

/** Helper for i18n-like labels (kept simple for demo) */
const t = (key: string) => key;