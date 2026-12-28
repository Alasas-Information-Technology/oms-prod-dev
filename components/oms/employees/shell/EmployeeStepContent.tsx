"use client";

import * as React from "react";
import { Step1IdentityContactSection } from "./Step1IdentityContactSections";
import { Step2CareerRecordsSection, type Step2SectionId } from "./Step2CareerRecordsSections";
import { Step3FamilySponsorshipSection, type Step3SectionId } from "./Step3FamilySponsorshipSections";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { FormSectionDef, FormSectionDef as SectionDef, SectionState, RequiredFieldMissing } from "@/lib/employees/form/types";
import { FORM_STEPS } from "@/lib/employees/form/steps";
import { EmployeeDocumentsSection } from "@/components/oms/employees/documents";
import { AvatarUploader } from "@/components/oms/employees/photo";
import { AutoGrowTextarea, ChipGroup, CountryBox, DateField, DateRangeField, EntityPicker, MoneyNumberField, MonthYearField, OrgUnitPicker, PhoneField, RatingDots, SearchableCombobox, SegmentedChoice, SliderField, YesNoSwitch, type CountryOption, type EntityOption } from "@/components/oms/employees/form-kit";
import { ArrowLeft, ArrowRight, Lock, Plus, Trash2, Pencil, Star, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { checkWorkEmail } from "@/lib/api/employees";
import { getFieldValue } from "@/lib/employees/form/progress-engine";

type Missing = RequiredFieldMissing;

const toIsoDate = (val: string | Date | null) => (val instanceof Date ? val.toISOString().slice(0, 10) : (val || ""));

const TENANCY_PRESETS = [
  { label: "1 year", start: "2025-01-01", end: "2025-12-31" },
  { label: "2 years", start: "2025-01-01", end: "2026-12-31" },
];

const COUNTRY_OPTIONS: CountryOption[] = [
  { value: "United Arab Emirates", label: "United Arab Emirates", flag: "🇦🇪" },
  { value: "India", label: "India", flag: "🇮🇳" },
  { value: "Pakistan", label: "Pakistan", flag: "🇵🇰" },
  { value: "Philippines", label: "Philippines", flag: "🇵🇭" },
  { value: "Egypt", label: "Egypt", flag: "🇪🇬" },
  { value: "United Kingdom", label: "United Kingdom", flag: "🇬🇧" },
  { value: "United States", label: "United States", flag: "🇺🇸" },
  { value: "Other", label: "Other", flag: "🌐" },
];
const UNIT_OPTIONS = [
  { id: "diez", name: "DIEZ Authority" },
  { id: "digital", name: "Digital Services", parentId: "diez" },
  { id: "hr", name: "Human Resources", parentId: "diez" },
  { id: "finance", name: "Finance", parentId: "diez" },
];
const entityOptions = (type: "designation" | "grade" | "vendor" | "manager"): (EntityOption & { value: string })[] => {
  const rows: Record<"designation" | "grade" | "vendor" | "manager", (EntityOption & { value: string })[]> = {
    designation: ["Senior Specialist", "Specialist", "Manager", "Director"].map(value => ({ id: value, value, label: value, type: "designation", context: "DIEZ Authority" })),
    grade: ["G5", "G6", "G7", "G8", "G9"].map(value => ({ id: value, value, label: value, type: "grade", context: `Grade ${value.slice(1)}` })),
    manager: ["Layla Hassan", "Aisha Rahman", "Omar Mahmoud"].map(value => ({ id: value, value, label: value, type: "manager", context: "Unit head / reporting manager" })),
    vendor: ["Falcon Services", "Global HR", "Other"].map(value => ({ id: value, value, label: value, type: "vendor", context: "Approved vendor" })),
  };
  return rows[type] || [];
};
const options = (values: string[]) => values.map(value => ({ value, label: value }));

function TextField({ label, value, onChange, required, type = "text", errorText, placeholder, disabled, readOnly, autoComplete, fieldKey }: { label: string; value?: string; onChange: (value: string) => void; required?: boolean; type?: string; errorText?: string; placeholder?: string; disabled?: boolean; readOnly?: boolean; autoComplete?: string; fieldKey?: string }) {
  const generatedId = React.useId(); const id = fieldKey ? `field-${fieldKey}` : generatedId; const helpId = `${id}-error`;
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-foreground">
        {label}
        {required && <><span aria-hidden="true" className="ml-1 text-rose-700 dark:text-rose-400">*</span><span className="sr-only"> required</span></>}
      </label>
      <Input
        id={id}
        data-testid={fieldKey ? `field-${fieldKey}` : undefined}
        type={type}
        inputSize="md"
        autoComplete={autoComplete}
        value={value || ""}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        onChange={event => onChange(event.target.value)}
        aria-invalid={!!errorText}
        aria-describedby={errorText ? helpId : undefined}
        className="h-11 rounded-md"
      />
      {errorText && <p id={helpId} role="alert" className="text-sm text-rose-700 dark:text-rose-400">{errorText}</p>}
    </div>
  );
}

function SelectField({ label, value, onChange, values, required, fieldKey, disabled }: { label: string; value?: string; onChange: (value: string) => void; values: string[]; required?: boolean; fieldKey?: string; disabled?: boolean }) {
  const generatedId = React.useId();
  const id = fieldKey ? `field-${fieldKey}` : generatedId;
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-foreground">
        {label}
        {required && <><span aria-hidden="true" className="ml-1 text-rose-700 dark:text-rose-400">*</span><span className="sr-only"> required</span></>}
      </label>
      <Select value={value || undefined} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger
          id={id}
          data-testid={fieldKey ? `field-${fieldKey}` : undefined}
          aria-label={label}
          size="md"
          className="h-11 w-full rounded-md"
        >
          <SelectValue placeholder="Select…" />
        </SelectTrigger>
        <SelectContent>
          {values.map(item => <SelectItem key={item} value={item}>{item}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}

function ToggleField({ label, value, onChange, required, disabled }: { label: string; value: boolean; onChange: (value: boolean) => void; required?: boolean; disabled?: boolean }) {
  return <YesNoSwitch label={label} value={value ? "yes" : "no"} onChange={next => onChange(next === "yes")} required={required} disabled={disabled} />;
}

function WorkEmailFieldWithAccountPreview({
  value,
  onChange,
  disabled,
  readOnly,
  mode,
  sendInvite,
  onToggleSendInvite,
  serverError,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  readOnly?: boolean;
  mode?: string;
  sendInvite: boolean;
  onToggleSendInvite: (val: boolean) => void;
  serverError?: string;
}) {
  const [liveError, setLiveError] = React.useState<string | null>(null);
  const [checking, setChecking] = React.useState(false);
  const [isAvailable, setIsAvailable] = React.useState<boolean | null>(null);

  React.useEffect(() => {
    const trimmed = (value || "").trim().toLowerCase();
    if (!trimmed) {
      setLiveError("Enter a valid work email.");
      setIsAvailable(null);
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
      setLiveError("Enter a valid work email.");
      setIsAvailable(null);
      return;
    }

    setLiveError(null);
    setChecking(true);
    const timer = setTimeout(async () => {
      try {
        const res = await checkWorkEmail(trimmed);
        if (!res.available) {
          setLiveError(
            res.reason || "This work email is already used by someone else: choose a different work email."
          );
          setIsAvailable(false);
        } else {
          setLiveError(null);
          setIsAvailable(true);
        }
      } catch (err: any) {
        setIsAvailable(null);
      } finally {
        setChecking(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [value]);

  const displayError = serverError || liveError;

  return (
    <div className="space-y-4">
      <div className="min-w-0 space-y-1.5">
        <label htmlFor="field-workEmail" className="block text-sm font-medium text-slate-800">
          Work email
          <span aria-hidden="true" className="ml-1 text-rose-700">*</span>
          <span className="sr-only"> required</span>
        </label>
        <div className="relative">
          <input
            id="field-workEmail"
            data-testid="field-workEmail"
            type="email"
            autoComplete="work email"
            value={value || ""}
            placeholder="name@company.com"
            disabled={disabled}
            readOnly={readOnly}
            onChange={(e) => onChange(e.target.value)}
            aria-invalid={!!displayError}
            aria-describedby={displayError ? "field-workEmail-error" : undefined}
            className="min-h-11 h-11 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition-all duration-150 focus-visible:border-[#252d55] focus-visible:ring-2 focus-visible:ring-[#252d55]/30 disabled:bg-slate-100 read-only:bg-slate-50 hover:border-slate-400"
          />
          {checking && (
            <span className="absolute right-3 top-3 text-xs text-slate-400 animate-pulse">
              Checking uniqueness…
            </span>
          )}
        </div>
        {displayError && (
          <p id="field-workEmail-error" role="alert" className="text-sm text-rose-700 font-medium">
            {displayError}
          </p>
        )}
        {!displayError && isAvailable && (
          <p className="text-sm text-emerald-700 font-medium flex items-center gap-1">
            <CheckCircle2 className="size-4 inline" /> Work email is available.
          </p>
        )}
      </div>

      {mode === "create" && (
        <div
          data-testid="account-preview-card"
          className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 space-y-3"
        >
          <div className="flex items-center justify-between border-b border-blue-200/70 pb-2">
            <div>
              <h4 className="text-sm font-semibold text-[#252d55]">
                Sign-in & Portal Access Preview
              </h4>
              <p className="text-xs text-slate-600">
                Created in the same transaction as the employee record.
              </p>
            </div>
            <span
              data-testid="preview-account-status"
              className={`px-2.5 py-1 text-xs font-bold rounded-full uppercase tracking-wider ${
                sendInvite
                  ? "bg-blue-100 text-blue-800 border border-blue-300"
                  : "bg-amber-100 text-amber-800 border border-amber-300"
              }`}
            >
              {sendInvite ? "INVITED" : "NOT_ACTIVATED"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <span className="font-semibold text-slate-600 block">Sign-in name</span>
              <span data-testid="preview-signin-name" className="text-sm font-mono text-slate-900 font-medium">
                {value ? value.trim().toLowerCase() : "(will be set to work email)"}
              </span>
            </div>
            <div>
              <span className="font-semibold text-slate-600 block">Assigned Role</span>
              <span data-testid="preview-role" className="inline-block mt-0.5 px-2 py-0.5 rounded bg-slate-200 text-slate-800 font-semibold font-mono text-xs">
                EMPLOYEE
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-blue-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="space-y-0.5">
              <label htmlFor="invitation-toggle" className="text-xs font-semibold text-slate-800 block cursor-pointer">
                Send invitation email upon creation
              </label>
              <p className="text-2xs text-slate-500">
                {sendInvite
                  ? "A 7-day one-time secure activation link will be mailed to the work email."
                  : "Login is created with status NOT_ACTIVATED. Invitation can be sent later."}
              </p>
            </div>
            <YesNoSwitch
              id="invitation-toggle"
              label="Send invitation email upon creation"
              value={sendInvite ? "yes" : "no"}
              onChange={(val) => onToggleSendInvite(val === "yes")}
              disabled={disabled || readOnly}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function Card({ section, status, children, locked }: { section: SectionDef; status: SectionState; children: React.ReactNode; locked?: boolean }) {
  const badge: Record<SectionState, string> = { complete: "Complete", not_applicable: "Not applicable", in_progress: "In progress", needs_attention: "Required missing", optional: "Optional", locked: "Restricted", not_started: "Not started" };
  const colors: Record<SectionState, string> = { complete: "border-emerald-200 bg-emerald-50 text-emerald-800", not_applicable: "border-slate-200 bg-slate-100 text-slate-700", in_progress: "border-blue-200 bg-blue-50 text-blue-800", needs_attention: "border-amber-300 bg-amber-50 text-amber-900", optional: "border-slate-200 bg-slate-50 text-slate-600", locked: "border-slate-200 bg-slate-100 text-slate-700", not_started: "border-slate-200 bg-white text-slate-600" };
  return <section id={`sec-${section.id}`} aria-labelledby={`heading-${section.id}`} className="scroll-mt-24 rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6 transition-all duration-200 hover:shadow-md"><div className="mb-5 flex flex-col gap-2 border-b border-slate-100 pb-4 sm:flex-row sm:items-start sm:justify-between"><div><h3 id={`heading-${section.id}`} className="text-base font-semibold text-[#252d55]">{section.title}</h3><p className="mt-1 text-sm text-slate-600">{section.description}</p></div><span className={`inline-flex min-h-7 shrink-0 items-center gap-1 rounded-full border px-2.5 text-xs font-semibold ${colors[status]}`}>{locked && <Lock className="size-3.5" aria-hidden="true" />}{badge[status]}</span></div>{children}</section>;
}

const SKILL_LEVELS = ["Novice", "Beginner", "Competent", "Proficient", "Expert"];

function EntrySection({ state, listKey, title, fields, locked = false }: { state: any; listKey: string; title: string; fields: { key: string; label: string; type?: "text" | "date" | "month" | "rating" | "country"; options?: string[] }[]; locked?: boolean }) {
  const fullState = state?.state || state;
  const entries = fullState?.data?.extras?.lists?.[listKey] || [];
  const [draft, setDraft] = React.useState<Record<string, string> | null>(null);
  const [editId, setEditId] = React.useState<string | null>(null);
  const [undo, setUndo] = React.useState<typeof entries[number] | null>(null);
  const undoTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSkills = listKey === "skills";

  React.useEffect(() => {
    return () => {
      if (undoTimeoutRef.current) clearTimeout(undoTimeoutRef.current);
    };
  }, []);

  const updateRow = (rowId: string, patch: Record<string, string>) => state.setList(listKey, entries.map((row: any) => row.id === rowId ? { ...row, ...patch } : row));
  const save = () => {
    if (!draft) return;
    const row = { ...draft, id: editId || `${listKey}-${Date.now()}` };
    state.setList(listKey, editId ? entries.map((item: any) => item.id === editId ? row : item) : [...entries, row]);
    setDraft(null);
    setEditId(null);
  };
  const remove = (rowId: string) => {
    const row = entries.find((item: any) => item.id === rowId); if (!row) return;
    setUndo(row);
    state.setList(listKey, entries.filter((item: any) => item.id !== rowId));
    if (undoTimeoutRef.current) clearTimeout(undoTimeoutRef.current);
    undoTimeoutRef.current = setTimeout(() => setUndo(null), 8000);
  };

  return (
    <div className="space-y-4">
      {locked && <p className="flex items-center gap-2 text-sm text-slate-700"><Lock className="size-4" />Restricted. You need the disciplinary-records permission to view or add entries.</p>}
      {!locked && (
        <button
          type="button"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#252d55] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#1d2446] active:scale-[0.97] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#252d55]"
          onClick={() => { setEditId(null); setDraft(Object.fromEntries(fields.map(field => [field.key, field.type === "rating" ? "3" : ""]))); }}
        >
          <Plus className="size-4" />
          Add {title.toLowerCase()}
        </button>
      )}

      {/* Editor Draft Form */}
      {draft && !locked && (
        <div role="group" aria-label={`New ${title.toLowerCase()}`} className="grid gap-4 rounded-xl border-[0.5px] border-accent/75 bg-accent/5 p-4 sm:grid-cols-2 animate-in fade-in-50">
          {fields.map(field => {
            const isColSpan2 = !isSkills && (field.key === "remarks" || field.key === "responsibility" || field.key === "attestedDetail" || field.key === "otherEligibility");
            return (
              <div key={field.key} className={isColSpan2 ? "sm:col-span-2" : undefined}>
                <EntryControl
                  field={field}
                  value={draft[field.key] || (field.type === "rating" ? "3" : "")}
                  onChange={value => setDraft(current => current ? { ...current, [field.key]: value } : current)}
                />
              </div>
            );
          })}
          <div className="flex gap-2 sm:col-span-2 pt-1">
            <button
              type="button"
              className="min-h-11 rounded-lg bg-[#252d55] px-4 text-sm font-semibold text-white shadow-xs hover:bg-[#344e96] active:scale-[0.97] transition-all"
              onClick={save}
            >
              Save entry
            </button>
            <button
              type="button"
              className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium hover:bg-slate-50 active:scale-[0.97] transition-all"
              onClick={() => { setDraft(null); setEditId(null); }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {entries.length === 0 && !draft && (
        <p className="rounded-xl bg-slate-50/80 border border-slate-100 p-4 text-sm text-slate-600">
          No {title.toLowerCase()} recorded. Add an entry or choose “None”.
        </p>
      )}

      {/* Compact Skill Listing */}
      {isSkills ? (
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {entries.map((row: any) => {
            const rating = Number(row.rating) || 3;
            const levelLabel = SKILL_LEVELS[rating - 1] || "Competent";
            return (
              <li
                key={row.id}
                className="group relative flex items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white p-3 shadow-2xs hover:border-[#252d55]/40 hover:shadow-xs transition-all duration-200"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-bold text-slate-800 truncate">{row.name || "Untitled skill"}</span>
                    <span className="rounded-full bg-blue-50 border border-blue-200/70 px-2 py-0.5 text-[11px] font-semibold text-blue-800">
                      {row.category || "General"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-800 bg-amber-50/80 border border-amber-200/60 px-1.5 py-0.5 rounded-md">
                      <Star className="size-3 fill-amber-500 text-amber-500" />
                      {levelLabel} ({rating}/5)
                    </span>
                    {row.remarks && (
                      <span className="truncate text-slate-400 max-w-[140px]" title={row.remarks}>
                        • {row.remarks}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`Edit ${title.toLowerCase()}`}
                    className="size-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                    onClick={() => {
                      setEditId(row.id);
                      setDraft({ ...row });
                    }}
                  >
                    <Pencil className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${title.toLowerCase()}`}
                    className="size-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    onClick={() => remove(row.id)}
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        /* Regular Entry Cards for Qualifications, Experience, Family, etc. */
        <ul className="space-y-3">
          {entries.map((row: any) => (
            <li key={row.id} className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs hover:border-slate-300 transition-all duration-150">
              <div className="flex items-start justify-between gap-3">
                <div className="grid flex-1 gap-3 sm:grid-cols-2">
                  {fields.map(field => (
                    <EntryControl
                      key={field.key}
                      field={field}
                      value={row[field.key] || ""}
                      onChange={value => updateRow(row.id, { [field.key]: value })}
                      disabled={locked}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${title.toLowerCase()}`}
                  disabled={locked}
                  className="size-10 rounded-lg flex items-center justify-center text-rose-700 hover:bg-rose-50 active:scale-95 transition-all"
                  onClick={() => remove(row.id)}
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {undo && (
        <button
          type="button"
          className="min-h-11 rounded-lg border border-amber-400 bg-amber-50 px-3 text-sm font-medium text-amber-950 hover:bg-amber-100 active:scale-[0.98] transition-all"
          onClick={() => { state.setList(listKey, [...(fullState?.data?.extras?.lists?.[listKey] || []), undo]); setUndo(null); }}
        >
          Undo remove {undo.name ? `of ${undo.name}` : ""}
        </button>
      )}

      {fullState?.ui?.noneFlags?.[listKey] && <p className="text-sm text-slate-600">None recorded</p>}
      {!locked && (
        <button
          type="button"
          aria-pressed={!!fullState?.ui?.noneFlags?.[listKey]}
          className="min-h-11 rounded-lg border border-slate-300 px-3 text-sm font-medium hover:bg-slate-50 active:scale-[0.98] transition-all"
          onClick={() => state.toggleNoneFlag(listKey)}
        >
          {fullState?.ui?.noneFlags?.[listKey] ? "Undo None" : "None recorded"}
        </button>
      )}
    </div>
  );
}

function EntryControl({ field, value, onChange, disabled }: { field: { key: string; label: string; type?: "text" | "date" | "month" | "rating" | "country"; options?: string[] }; value: string; onChange: (value: string) => void; disabled?: boolean }) {
  if (field.type === "date") return <DateField label={field.label} value={value} onChange={next => onChange(toIsoDate(next))} disabled={disabled} />;
  if (field.type === "month") return <MonthYearField label={field.label} value={value && /^\d{4}-\d{2}$/.test(value) ? { year: Number(value.slice(0, 4)), month: Number(value.slice(5)) } : null} onChange={next => onChange(next ? `${next.year}-${String(next.month).padStart(2, "0")}` : "")} disabled={disabled} />;
  if (field.type === "rating") return <RatingDots label={field.label} value={Number(value) || 0} onChange={next => onChange(String(next))} disabled={disabled} />;
  if (field.type === "country") return <CountryBox label={field.label} countries={COUNTRY_OPTIONS} value={value} onChange={next => onChange(next || "")} disabled={disabled} />;
  if (field.options) return <SearchableCombobox label={field.label} options={options(field.options)} value={value} onChange={next => onChange(next || "")} disabled={disabled} />;
  return <TextField label={field.label} value={value} onChange={onChange} disabled={disabled} />;
}

function NoneOption({ state, section }: { state: any; section: SectionDef }) {
  if (!section.hasNoneOption) return null;
  const fullState = state?.state || state;
  const checked = !!fullState?.ui?.noneFlags?.[section.id];
  return <button type="button" aria-pressed={checked} className="min-h-11 rounded-lg border border-slate-300 px-3 text-sm font-medium hover:bg-slate-50 active:scale-[0.98] transition-all" onClick={() => state.toggleNoneFlag(section.id)}>{checked ? `Marked: ${section.noneOptionLabel || "None"}` : `Mark “${section.noneOptionLabel || "None"}”`}</button>;
}

function Fields({ children }: { children: React.ReactNode }) { return <div className="grid gap-4 sm:grid-cols-2">{children}</div>; }

function SectionFields({ section, state, missing, mode }: { section: FormSectionDef; state: any; missing: Missing[]; mode: "create" | "edit" | "view" }) {
  const fullState = state?.state || state;
  const { employee, extras } = fullState.data;
  const get = (key: string) => extras.fields[key] || "";
  const namePart = (key: "firstName" | "middleName" | "lastName") => String(getFieldValue(fullState.data, key) || "");
  const setNamePart = (key: "firstName" | "middleName" | "lastName", value: string) => {
    set(key, value);
    const parts = { firstName: key === "firstName" ? value : namePart("firstName"), middleName: key === "middleName" ? value : namePart("middleName"), lastName: key === "lastName" ? value : namePart("lastName") };
    setEmp("fullName", [get("title"), parts.firstName, parts.middleName, parts.lastName].filter(Boolean).join(" "));
  };
  const set = (key: string, value: string) => state.setExtrasField(key, value);
  const emp = (key: keyof typeof employee) => employee[key] == null ? "" : String(employee[key]);
  const setEmp = (key: keyof typeof employee, value: unknown) => state.setEmployeeField(key, value);
  const error = (key: string) => fullState?.ui?.attemptedCreate ? missing.find(item => item.fieldKey === key)?.message : undefined;
  const readOnly = mode === "view";
  const commonNone = <NoneOption state={state} section={section} />;
  const [profileFile, setProfileFile] = React.useState<File | null>(null);
  const [docFiles, setDocFiles] = React.useState<File[]>(fullState?.data?.documents?.map((document: { file: File }) => document.file) || []);

  switch (section.id) {
    case "identity": return (
      <div className="space-y-5">
        <Fields>
          <SegmentedChoice label="Title" options={options(["Mr", "Mrs", "Ms", "Dr"])} value={get("title")} onChange={value => set("title", value)} readOnly={readOnly} />
          <TextField label="First name" fieldKey="firstName" required value={namePart("firstName")} errorText={error("firstName")} onChange={value => setNamePart("firstName", value)} autoComplete="given-name" disabled={readOnly} />
          <TextField label="Middle name" fieldKey="middleName" value={namePart("middleName")} onChange={value => setNamePart("middleName", value)} disabled={readOnly} />
          <TextField label="Last name" fieldKey="lastName" required value={namePart("lastName")} errorText={error("lastName")} onChange={value => setNamePart("lastName", value)} autoComplete="family-name" disabled={readOnly} />
          <TextField label="Employee number" fieldKey="employeeId" required value={emp("employeeId")} errorText={error("employeeId")} onChange={value => setEmp("employeeId", value)} disabled={readOnly} />
          <div className="flex flex-col items-start gap-2 pt-1">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Profile photo</span>
            <AvatarUploader
              mode="create"
              fullName={[namePart("firstName"), namePart("lastName")].filter(Boolean).join(" ") || "Employee"}
              size={80}
              currentPhotoUrl={get("photoPreviewUrl") || ""}
              onDraftPhotoChanged={(draft) => {
                if (draft) {
                  set("photoFileId", draft.stagingId);
                  set("photoPreviewUrl", draft.previewUrl);
                  set("photoCrop", draft.crop);
                } else {
                  set("photoFileId", "");
                  set("photoPreviewUrl", "");
                  set("photoCrop", null);
                }
              }}
            />
          </div>
        </Fields>
        <p className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-sm text-slate-700 shadow-2xs" aria-live="polite">
          <strong>Name preview:</strong> {[get("title"), namePart("firstName"), namePart("middleName"), namePart("lastName")].filter(Boolean).join(" ") || "Enter a name above"}
        </p>
      </div>
    );
    case "personal": return (
      <Fields>
        <CountryBox label="Nationality" required countries={COUNTRY_OPTIONS} value={get("nationality")} onChange={value => set("nationality", value || "")} readOnly={readOnly} />
        <SegmentedChoice label="Gender" required value={get("gender")} options={options(["Male", "Female", "Other"])} onChange={value => set("gender", value)} readOnly={readOnly} />
        <div>
          <DateField label="Date of birth" readOnly={readOnly} required value={emp("dateOfBirth")} errorText={error("dateOfBirth")} onChange={value => setEmp("dateOfBirth", toIsoDate(value))} />
          {emp("dateOfBirth") && (
            <p className="mt-1 text-sm font-medium text-slate-700" aria-live="polite">
              Age: {(() => { const birthDate = new Date(`${emp("dateOfBirth")}T00:00:00`); const now = new Date(); return Math.max(0, now.getFullYear() - birthDate.getFullYear() - (now < new Date(now.getFullYear(), birthDate.getMonth(), birthDate.getDate()) ? 1 : 0)); })()} years
            </p>
          )}
        </div>
        <CountryBox label="Country of birth" countries={COUNTRY_OPTIONS} value={get("countryOfBirth")} onChange={value => set("countryOfBirth", value || "")} readOnly={readOnly} />
        <SegmentedChoice label="Marital status" options={options(["Single", "Married", "Divorced", "Widowed"])} value={get("maritalStatus")} onChange={value => set("maritalStatus", String(value))} readOnly={readOnly} />
        <ChipGroup label="Blood group" options={options(["A+", "A−", "B+", "B−", "AB+", "AB−", "O+", "O−"])} value={get("bloodGroup")} onChange={value => set("bloodGroup", String(value))} readOnly={readOnly} />
        <SliderField label="Height (cm)" value={get("height") || 170} min={120} max={220} unit="cm" onChange={value => set("height", String(value))} readOnly={readOnly} />
        <SliderField label="Weight (kg)" value={get("weight") || 70} min={40} max={180} unit="kg" onChange={value => set("weight", String(value))} readOnly={readOnly} />
      </Fields>
    );
    case "contact": return (
      <div className="space-y-5">
        <WorkEmailFieldWithAccountPreview
          value={get("work_email") || get("workEmail")}
          onChange={value => {
            set("work_email", value);
            set("workEmail", value);
            setEmp("email", value);
          }}
          disabled={readOnly}
          readOnly={readOnly}
          mode={mode}
          sendInvite={get("sendInvitationImmediately") !== "No"}
          onToggleSendInvite={checked => set("sendInvitationImmediately", checked ? "Yes" : "No")}
          serverError={error("workEmail")}
        />
        <Fields>
          <TextField label="Personal email" type="email" value={get("personal_email")} onChange={value => set("personal_email", value)} />
          <TextField label="Present flat / unit" disabled={readOnly} required value={get("present_flat")} onChange={value => set("present_flat", value)} />
          <TextField label="Present building" disabled={readOnly} required value={get("present_building")} onChange={value => set("present_building", value)} />
          <TextField label="Present postal code" disabled={readOnly} required value={get("present_postal")} onChange={value => set("present_postal", value)} />
          <CountryBox label="Present country" required countries={COUNTRY_OPTIONS} value={get("present_country")} onChange={value => set("present_country", value || "")} readOnly={readOnly} />
          <TextField label="Present city" disabled={readOnly} required value={get("present_city")} onChange={value => set("present_city", value)} />
          <PhoneField label="Present mobile" readOnly={readOnly} required value={get("present_mobile")} onChange={value => set("present_mobile", value)} />
        </Fields>
        <ToggleField label="Permanent address is the same as present" value={get("same_as_present") === "Yes"} disabled={readOnly} onChange={checked => { set("same_as_present", checked ? "Yes" : "No"); if (checked) for (const part of ["flat", "building", "postal", "country", "city", "mobile"]) set(`permanent_${part}`, get(`present_${part}`)); }} />
        {get("same_as_present") === "Yes" ? (
          <p className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-sm text-slate-700 shadow-2xs">Permanent address matches the present address and stays in sync.</p>
        ) : (
          <Fields>{["flat", "building", "postal", "country", "city", "mobile"].map(part => <TextField key={part} label={`Permanent ${part}`} disabled={readOnly} value={get(`permanent_${part}`)} onChange={value => set(`permanent_${part}`, value)} />)}</Fields>
        )}
        <EntrySection state={state} listKey="emergencyContacts" title="Emergency contact" fields={[{ key: "name", label: "Name" }, { key: "relation", label: "Relation", options: ["Spouse", "Parent", "Child", "Sibling", "Other"] }, { key: "mobile", label: "Mobile" }, { key: "email", label: "Email" }]} />
      </div>
    );
    case "languages": return <div className="space-y-4"><EntrySection state={state} listKey="languages" title="Language" fields={[{ key: "language", label: "Language", options: ["Arabic", "English", "Hindi", "Urdu", "Malayalam", "Tamil", "Telugu", "French", "Other"] }, { key: "read", label: "Read", options: ["Yes", "No"] }, { key: "write", label: "Write", options: ["Yes", "No"] }, { key: "speak", label: "Speak", options: ["Yes", "No"] }]} />{commonNone}</div>;
    case "additional": return <div className="space-y-4"><Fields><CountryBox label="Previous nationality" countries={COUNTRY_OPTIONS} value={get("previousNationality")} onChange={value => set("previousNationality", value || "")} /><TextField label="Region of birth" value={get("regionOfBirth")} onChange={value => set("regionOfBirth", value)} /><TextField label="First point of entry" value={get("firstPointOfEntry")} onChange={value => set("firstPointOfEntry", value)} /><DateField label="Date of death" value={get("dateOfDeath")} onChange={value => set("dateOfDeath", toIsoDate(value))} disabled /><AutoGrowTextarea label="Notes" value={get("notes")} onChange={value => set("notes", value)} /></Fields>{commonNone}</div>;
    case "qualification": return <EntrySection state={state} listKey="qualification" title="qualification" fields={[{ key: "qualification", label: "Qualification", options: ["10th", "12th", "Diploma", "Bachelor", "Master", "PhD", "Certification", "Other"] }, { key: "university", label: "Institution" }, { key: "country", label: "Country", type: "country" }, { key: "city", label: "City" }, { key: "year", label: "Month and year", type: "month" }, { key: "attested", label: "Attested", options: ["Yes", "No"] }, { key: "attestedDetail", label: "Attestation details" }]} />;
    case "experience": return <EntrySection state={state} listKey="experience" title="experience" fields={[{ key: "employer", label: "Employer" }, { key: "designation", label: "Designation" }, { key: "country", label: "Country", type: "country" }, { key: "city", label: "City" }, { key: "start", label: "Start date", type: "date" }, { key: "end", label: "End date", type: "date" }, { key: "responsibility", label: "Responsibilities" }]} />;
    case "skills": return <EntrySection state={state} listKey="skills" title="skill" fields={[{ key: "category", label: "Skill category", options: ["Technical", "Communication", "Leadership", "Language", "Other"] }, { key: "name", label: "Skill" }, { key: "rating", label: "Rating", type: "rating" }, { key: "remarks", label: "Remarks" }]} />;
    case "awards": return <EntrySection state={state} listKey="awards" title="award" fields={[{ key: "type", label: "Award type", options: ["Appreciation", "Recognition", "Certificate", "Other"] }, { key: "year", label: "Year" }, { key: "remarks", label: "Remarks" }]} />;
    case "disciplinary": return <EntrySection state={state} listKey="disciplinary" title="disciplinary record" locked fields={[{ key: "type", label: "Record type" }, { key: "year", label: "Year" }, { key: "remarks", label: "Remarks" }]} />;
    case "family": return <EntrySection state={state} listKey="family" title="family member" fields={[{ key: "name", label: "Name" }, { key: "relation", label: "Relation", options: ["Spouse", "Child", "Parent", "Sibling", "Other"] }, { key: "gender", label: "Gender", options: ["Female", "Male", "Other"] }, { key: "dob", label: "Date of birth", type: "date" }, { key: "nationality", label: "Nationality", type: "country" }, { key: "mobile", label: "Mobile" }, { key: "email", label: "Email" }, { key: "working", label: "Working", options: ["Yes", "No"] }, { key: "airTicket", label: "Air ticket eligible", options: ["Yes", "No"] }, { key: "insurance", label: "Insurance eligible", options: ["Yes", "No"] }, { key: "otherEligibility", label: "Other eligibility" }, { key: "sponsored", label: "Sponsored by company", options: ["Yes", "No"] }, { key: "visaStart", label: "Visa start", type: "date" }, { key: "visaEnd", label: "Visa end", type: "date" }, { key: "passportNo", label: "Passport number" }, { key: "origin", label: "Place of origin" }, { key: "passportExpiry", label: "Passport expiry", type: "date" }]} />;
    case "sponsorship": return <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-4 text-sm text-slate-700 shadow-2xs"><p>Sponsorship details are captured within each sponsored family member card.</p><p className="mt-2">{(extras.lists.family || []).filter((row: any) => row.sponsored === "Yes").length} family members marked as sponsored.</p></div>;
    case "religiousLeave": return <div className="space-y-4"><AutoGrowTextarea label="Religious leave details" helperText="For example, pilgrimage leave or other religious observances." value={get("religiousLeaveDetails")} onChange={value => set("religiousLeaveDetails", value)} readOnly={readOnly} /><button type="button" aria-pressed={!!fullState?.ui?.noneFlags?.[section.id]} className="min-h-11 rounded-lg border border-slate-300 px-3 text-sm font-medium hover:bg-slate-50 active:scale-[0.98] transition-all" onClick={() => state.toggleNoneFlag(section.id)}>Not applicable</button></div>;
    case "documents": return (
      <div className="space-y-4">
        <EmployeeDocumentsSection
          mode={mode === "view" ? "view" : mode === "edit" ? "edit" : "create"}
          draftDocuments={fullState?.data?.documents || []}
          onDraftDocumentsChange={(docs) => {
            state.setDocuments(docs);
          }}
          canManage={true}
          canViewSensitive={true}
        />
      </div>
    );
    case "benefits": return <div className="space-y-5"><ChipGroup label="Quick add benefit" mode="multi" options={options(["Accommodation allowance", "Air ticket", "Medical", "Insurance", "Transport", "Bonus"])} value={(extras.lists.benefits || []).map((row: any) => row.benefit || "").filter(Boolean)} onChange={value => { const chosen = value as string[]; state.setList("benefits", chosen.map(benefit => (extras.lists.benefits as any[] || []).find((row: any) => row.benefit === benefit) || { id: `benefit-${benefit}`, benefit, beneficiary: "Employee", start: "", end: "", sector: "", amount: "" })); }} /><EntrySection state={state} listKey="benefits" title="benefit" fields={[{ key: "beneficiary", label: "Beneficiary", options: ["Employee", ...(extras.lists.family || []).map((row: any) => row.name || "Family member")] }, { key: "benefit", label: "Benefit" }, { key: "start", label: "Start date", type: "date" }, { key: "end", label: "End date", type: "date" }, { key: "sector", label: "Air ticket sector" }, { key: "amount", label: "Air ticket amount" }]} /></div>;
    case "tenancy": return <div className="space-y-4"><SelectField label="Lease type" value={get("tenancyType")} values={["Company lease", "Employee lease", "Other"]} onChange={value => set("tenancyType", value)} /><Fields><TextField label="Name in contract" value={get("tenancyName")} onChange={value => set("tenancyName", value)} /><TextField label="Address" value={get("tenancyAddress")} onChange={value => set("tenancyAddress", value)} /></Fields><DateRangeField label="Tenancy period" value={{ start: get("tenancyStart"), end: get("tenancyEnd") }} presets={TENANCY_PRESETS} onChange={value => { set("tenancyStart", toIsoDate(value.start)); set("tenancyEnd", toIsoDate(value.end)); }} />{commonNone}</div>;
    case "assets": return <div className="space-y-4"><Fields><TextField label="Vehicle number" value={emp("vehicleNumber")} onChange={value => setEmp("vehicleNumber", value)} /><TextField label="Plate number 1" value={get("plateNumber1")} onChange={value => set("plateNumber1", value)} /><TextField label="Plate number 2" value={get("plateNumber2")} onChange={value => set("plateNumber2", value)} /><TextField label="Tag number 1" value={get("tagNumber1")} onChange={value => set("tagNumber1", value)} /><TextField label="Tag number 2" value={get("tagNumber2")} onChange={value => set("tagNumber2", value)} /></Fields><ToggleField label="Company accommodation" value={get("companyAccommodation") === "Yes"} onChange={value => set("companyAccommodation", value ? "Yes" : "No")} />{get("companyAccommodation") === "Yes" && <TextField label="Accommodation details" value={get("accommodationDetails")} onChange={value => set("accommodationDetails", value)} />}</div>;
    case "employment": return <Fields><DateField label="Joining date" fieldKey="dateOfJoin" required value={emp("dateOfJoin")} errorText={error("dateOfJoin")} onChange={value => setEmp("dateOfJoin", toIsoDate(value))} readOnly={readOnly} /><SegmentedChoice label="Employment type" required value={emp("employmentType")} options={options(["PERMANENT", "FIXED_TERM", "TEMPORARY", "PART_TIME", "INTERN"])} errorText={error("employmentType")} onChange={value => setEmp("employmentType", value)} readOnly={readOnly} /><SegmentedChoice label="Status" required value={emp("status")} options={options(["ACTIVE", "ON_LEAVE", "INACTIVE"])} errorText={error("status")} onChange={value => setEmp("status", value)} readOnly={readOnly} /><TextField label="Legal employer" fieldKey="companyName" required value={emp("companyName")} errorText={error("companyName")} onChange={value => setEmp("companyName", value)} disabled={readOnly} /><TextField label="Offer letter reference" fieldKey="offerLetter" required value={get("offerLetter")} errorText={error("offerLetter")} onChange={value => set("offerLetter", value)} disabled={readOnly} /><SelectField label="Organisation type" value={get("organisationType")} values={["Government", "Government-owned", "Private", "Other"]} onChange={value => set("organisationType", value)} /><SelectField label="End of service" value={get("endOfService")} values={["None", "End of service benefit", "Gratuity"]} onChange={value => set("endOfService", value)} /></Fields>;
    case "placement": return <Fields><OrgUnitPicker label="Organisation unit" units={UNIT_OPTIONS} value={get("orgUnitId") || get("orgUnit") || emp("businessUnit")} required errorText={error("businessUnit")} onChange={value => { const unit = UNIT_OPTIONS.find(item => item.id === value); const selected = unit?.name || value || ""; const unitId = value || selected; const unitPath = unit ? ["DIEZ Authority", unit.name].filter((name, index, values) => values.indexOf(name) === index).join(" > ") : selected; set("orgUnit", selected); set("orgUnitId", unitId); setEmp("businessUnit", selected); setEmp("department", selected); setEmp("section", unitPath); setEmp("costCenter", get("costCenter") || ""); }} readOnly={readOnly} /><EntityPicker label="Designation" entities={entityOptions("designation")} value={get("designationId") || emp("position")} required errorText={error("position")} onChange={value => { set("designationId", value || ""); setEmp("position", value || ""); }} readOnly={readOnly} /><EntityPicker label="Grade" entities={entityOptions("grade")} value={get("gradeId") || emp("gradeNumber")} onChange={value => { const grade = entityOptions("grade").find(option => option.value === value || option.id === value); set("gradeId", value || ""); setEmp("gradeNumber", value || ""); setEmp("gradeName", grade?.label || ""); }} readOnly={readOnly} /><TextField label="Grade name" value={emp("gradeName")} onChange={value => setEmp("gradeName", value)} disabled={readOnly} /><EntityPicker label="Reporting manager" entities={entityOptions("manager")} value={get("reportingManagerId") || emp("reportingManager")} required errorText={error("reportingManager")} onChange={value => { set("reportingManagerId", value || ""); setEmp("reportingManager", value || ""); }} readOnly={readOnly} /><TextField label="Plant manager" value={emp("plantManager")} onChange={value => setEmp("plantManager", value)} disabled={readOnly} /><TextField label="Plant administrator" value={emp("plantAdmin")} onChange={value => setEmp("plantAdmin", value)} disabled={readOnly} /><TextField label="Branch head" value={emp("branchHead")} onChange={value => setEmp("branchHead", value)} disabled={readOnly} /><TextField label="Cost centre" value={emp("costCenter")} onChange={value => setEmp("costCenter", value)} disabled={readOnly} /></Fields>;
    case "workSetup": return <Fields><TextField label="Work location" disabled={readOnly} required value={emp("location")} errorText={error("location")} onChange={value => setEmp("location", value)} /><TextField label="Site code" disabled={readOnly} value={emp("siteCode")} onChange={value => setEmp("siteCode", value || "")} /><SegmentedChoice label="Shift" readOnly={readOnly} required value={emp("shift")} options={options(["General Shift", "Morning Shift", "Night Shift", "Rotating Shift"])} errorText={error("shift")} onChange={value => setEmp("shift", value)} /><SegmentedChoice label="Work arrangement" readOnly={readOnly} required value={emp("workArrangement")} options={options(["ONSITE", "HYBRID", "REMOTE"])} errorText={error("workArrangement")} onChange={value => setEmp("workArrangement", value)} /><ToggleField label="Overtime eligible" required value={employee.otEligible} disabled={readOnly} onChange={value => setEmp("otEligible", value)} /><ToggleField label="Attendance tracking" required value={employee.attendanceRequired ?? false} disabled={readOnly} onChange={value => setEmp("attendanceRequired", value)} /><ToggleField label="Outsourced" required value={employee.outsourced} disabled={readOnly} onChange={value => setEmp("outsourced", value)} />{employee.otEligible && <MoneyNumberField label="Overtime rate" readOnly={readOnly} value={get("overtimeRate")} onChange={value => set("overtimeRate", value == null ? "" : String(value))} currency="AED/hour" />}{employee.outsourced && <EntityPicker label="Vendor" required entities={entityOptions("vendor")} value={emp("outsourceVendor")} errorText={error("outsourceVendor")} onChange={value => { set("vendorId", value || ""); setEmp("outsourceVendor", value || ""); }} />}<TextField label="Machine code" disabled={readOnly} value={get("machineCode")} onChange={value => set("machineCode", value)} /><ToggleField label="Full-time availability" value={get("fullTimeAvailability") === "Yes"} onChange={value => set("fullTimeAvailability", value ? "Yes" : "No")} /><ToggleField label="Portal access requested" value={get("portalAccess") === "Yes"} onChange={value => set("portalAccess", value ? "Yes" : "No")} /></Fields>;
    case "contractProbation": return <div className="space-y-4"><Fields><DateField label="Contract end date" value={emp("contractEndDate")} errorText={error("contractEndDate")} onChange={value => setEmp("contractEndDate", toIsoDate(value))} /><DateField label="Offer date" value={get("offerDate")} errorText={error("offerDate")} onChange={value => set("offerDate", toIsoDate(value))} /><DateField label="Confirmation date" value={get("confirmationDate")} errorText={error("confirmationDate")} onChange={value => set("confirmationDate", toIsoDate(value))} /><ToggleField label="Probation applies" value={get("probationApplicable") === "Yes"} onChange={value => { set("probationApplicable", value ? "Yes" : "No"); if (value && emp("dateOfJoin")) { const end = new Date(`${emp("dateOfJoin")}T00:00:00`); end.setMonth(end.getMonth() + Number(get("probationMonths") || 3)); set("probationEndDate", end.toISOString().slice(0, 10)); } }} />{get("probationApplicable") === "Yes" && <><TextField label="Probation months" type="number" value={get("probationMonths")} onChange={value => { set("probationMonths", value); if (emp("dateOfJoin") && Number(value) > 0) { const end = new Date(`${emp("dateOfJoin")}T00:00:00`); end.setMonth(end.getMonth() + Number(value)); set("probationEndDate", end.toISOString().slice(0, 10)); } }} /><DateField label="Probation end date" value={get("probationEndDate")} errorText={error("probationEndDate")} onChange={value => set("probationEndDate", toIsoDate(value))} /></>}</Fields><div className="flex flex-wrap gap-2">{[6, 12, 24].map(months => <button key={months} type="button" disabled={readOnly} className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium disabled:opacity-50 hover:bg-slate-50 active:scale-[0.98] transition-all" onClick={() => { if (!emp("dateOfJoin")) return; const end = new Date(`${emp("dateOfJoin")}T00:00:00`); end.setMonth(end.getMonth() + months); setEmp("contractEndDate", end.toISOString().slice(0, 10)); }}>+{months === 12 ? "1 year" : months === 24 ? "2 years" : "6 months"}</button>)}</div>{mode === "edit" && <details className="rounded-xl border border-slate-200 p-4"><summary className="cursor-pointer text-sm font-semibold">HR record</summary><Fields><DateField label="Last date verified" value={get("lastDateVerified")} onChange={value => set("lastDateVerified", toIsoDate(value))} /><TextField label="Change reason" value={get("changeReason")} onChange={value => set("changeReason", value)} /><TextField label="AD path" value={get("adPath")} onChange={value => set("adPath", value)} /><TextField label="Organisation reference" value={get("organisationReference")} onChange={value => set("organisationReference", value)} /><TextField label="Location reference" value={get("locationReference")} onChange={value => set("locationReference", value)} /><TextField label="Area reference" value={get("areaReference")} onChange={value => set("areaReference", value)} /></Fields></details>}</div>;
    case "approvalRights": return <div className="space-y-4"><p className="text-sm text-slate-600">Reference only; these entries do not run live workflows.</p><EntrySection state={state} listKey="approvalRights" title="approval right" fields={[{ key: "applicationType", label: "Application type", options: ["Leave", "Purchase", "Travel", "Other"] }, { key: "approverRole", label: "Approver role", options: ["Manager", "Department head", "HR"] }, { key: "priority", label: "Priority", type: "rating" }]} /><SelectField label="Default approval role" value={get("approvalRole")} values={["Manager", "Department head", "HR"]} onChange={value => set("approvalRole", value)} /></div>;
    default: return <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">This section has no additional fields defined in the form specification.</p>;
  }
}

export function EmployeeStepContent({
  state,
  sectionStates,
  requiredMissing,
  mode = "create",
  nextStepTitle,
  onContinueStep,
}: {
  state: any;
  sectionStates: Record<string, SectionState>;
  requiredMissing: Missing[];
  mode?: "create" | "edit" | "view";
  nextStepTitle?: string;
  onContinueStep?: () => void;
}) {
  const fullState = state?.state || state;
  const ui = fullState?.ui || { activeStep: 1, activeSection: "identity", noneFlags: {}, lockedSections: {}, attemptedCreate: false };
  const step = FORM_STEPS.find(item => item.id === ui.activeStep) || FORM_STEPS[0];
  const visibleSections = step.sections;
  const activeIndex = Math.max(0, visibleSections.findIndex(section => section.id === ui.activeSection));
  const activeSection = visibleSections[activeIndex] || visibleSections[0];
  const stepHasMissing = requiredMissing.some(item => item.stepId === step.id);

  if (step.id === 1 && activeSection) {
    return (
      <Step1IdentityContactSection
        sectionId={activeSection.id as "identity" | "personal" | "contact" | "languages" | "additional"}
        state={state}
        missing={requiredMissing.filter(item => item.sectionId === activeSection.id)}
        mode={mode}
        onNavigateSection={(nextId) => state.setActiveSection(nextId)}
        nextStepTitle={nextStepTitle}
        stepHasMissing={stepHasMissing}
        onContinueStep={onContinueStep}
      />
    );
  }

  if (step.id === 2 && activeSection) {
    return (
      <Step2CareerRecordsSection
        sectionId={activeSection.id as Step2SectionId}
        state={state}
        status={sectionStates[activeSection.id] || "not_started"}
        missing={requiredMissing.filter(item => item.sectionId === activeSection.id)}
        mode={mode}
        onNavigateSection={(nextId) => state.setActiveSection(nextId)}
        nextStepTitle={nextStepTitle}
        stepHasMissing={stepHasMissing}
        onContinueStep={onContinueStep}
      />
    );
  }

  if (step.id === 3 && activeSection) {
    return (
      <Step3FamilySponsorshipSection
        sectionId={activeSection.id as Step3SectionId}
        state={state}
        status={sectionStates[activeSection.id] || "not_started"}
        missing={requiredMissing.filter(item => item.sectionId === activeSection.id)}
        mode={mode}
        onNavigateSection={(nextId) => state.setActiveSection(nextId)}
        nextStepTitle={nextStepTitle}
        stepHasMissing={stepHasMissing}
        onContinueStep={onContinueStep}
      />
    );
  }

  const prevSection = activeIndex > 0 ? visibleSections[activeIndex - 1] : null;
  const nextSection = activeIndex < visibleSections.length - 1 ? visibleSections[activeIndex + 1] : null;
  const activeSectionMissing = activeSection
    ? requiredMissing.filter(item => item.sectionId === activeSection.id)
    : [];

  return (
    <div className="space-y-4">
      {activeSection && (
        <Card
          key={activeSection.id}
          section={activeSection}
          status={sectionStates[activeSection.id] || "not_started"}
          locked={!!ui.lockedSections?.[activeSection.id]}
        >
          <SectionFields
            section={activeSection}
            state={state}
            missing={activeSectionMissing}
            mode={mode}
          />

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <div>
              {prevSection && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => state.setActiveSection(prevSection.id)}
                  className="h-9 gap-1.5 rounded-xl border-border bg-muted/30 px-3.5 text-xs font-semibold text-foreground hover:bg-muted"
                >
                  <ArrowLeft className="size-3.5" />
                  <span>{prevSection.title}</span>
                </Button>
              )}
            </div>

            <div>
              {nextSection ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={activeSectionMissing.length > 0}
                  onClick={() => state.setActiveSection(nextSection.id)}
                  className="h-9 gap-1.5 rounded-xl border-primary/30 bg-primary/10 px-4 text-xs font-semibold text-foreground hover:bg-primary/20 disabled:opacity-50"
                >
                  <span>Next: {nextSection.title}</span>
                  <ArrowRight className="size-3.5" />
                </Button>
              ) : nextStepTitle && onContinueStep ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={stepHasMissing}
                  onClick={onContinueStep}
                  className="h-9 gap-1.5 rounded-xl border-primary/30 bg-primary/10 px-4 text-xs font-semibold text-foreground hover:bg-primary/20 disabled:opacity-50"
                >
                  <span>Next: {nextStepTitle}</span>
                  <ArrowRight className="size-3.5" />
                </Button>
              ) : null}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
