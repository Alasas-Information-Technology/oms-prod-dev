"use client";

import * as React from "react";
import { ArrowLeft, ArrowRight, Lock, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CountryBox,
  DateField,
  MonthYearField,
  RatingDots,
  SearchableCombobox,
  YesNoSwitch,
  type CountryOption,
  type EntityOption,
} from "@/components/oms/employees/form-kit";
import type { FormSectionDef, SectionState } from "@/lib/employees/form/types";
import type { HrmsRow } from "@/components/oms/employees/employee-hrms";
import type { useEmployeeFormState } from "@/lib/employees/form/use-employee-form-state";

export type StepFormController = ReturnType<typeof useEmployeeFormState>;

export const toIsoDate = (val: string | Date | null) =>
  val instanceof Date ? val.toISOString().slice(0, 10) : val || "";

export const options = (values: string[]) =>
  values.map((value) => ({ value, label: value }));

export const COUNTRY_OPTIONS: CountryOption[] = [
  { value: "United Arab Emirates", label: "United Arab Emirates", flag: "🇦🇪" },
  { value: "India", label: "India", flag: "🇮🇳" },
  { value: "Pakistan", label: "Pakistan", flag: "🇵🇰" },
  { value: "Philippines", label: "Philippines", flag: "🇵🇭" },
  { value: "Egypt", label: "Egypt", flag: "🇪🇬" },
  { value: "United Kingdom", label: "United Kingdom", flag: "🇬🇧" },
  { value: "United States", label: "United States", flag: "🇺🇸" },
  { value: "Other", label: "Other", flag: "🌐" },
];

export const UNIT_OPTIONS = [
  { id: "diez", name: "DIEZ Authority" },
  { id: "digital", name: "Digital Services", parentId: "diez" },
  { id: "hr", name: "Human Resources", parentId: "diez" },
  { id: "finance", name: "Finance", parentId: "diez" },
];

export const entityOptions = (
  type: "designation" | "grade" | "vendor" | "manager",
): (EntityOption & { value: string })[] => {
  const rows: Record<
    "designation" | "grade" | "vendor" | "manager",
    (EntityOption & { value: string })[]
  > = {
    designation: ["Senior Specialist", "Specialist", "Manager", "Director"].map(
      (value) => ({
        id: value,
        value,
        label: value,
        type: "designation",
        context: "DIEZ Authority",
      }),
    ),
    grade: ["G5", "G6", "G7", "G8", "G9"].map((value) => ({
      id: value,
      value,
      label: value,
      type: "grade",
      context: `Grade ${value.slice(1)}`,
    })),
    manager: ["Layla Hassan", "Aisha Rahman", "Omar Mahmoud"].map((value) => ({
      id: value,
      value,
      label: value,
      type: "manager",
      context: "Unit head / reporting manager",
    })),
    vendor: ["Falcon Services", "Global HR", "Other"].map((value) => ({
      id: value,
      value,
      label: value,
      type: "vendor",
      context: "Approved vendor",
    })),
  };
  return rows[type] || [];
};

export function Fields({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2">{children}</div>;
}

export function TextField({
  label,
  value,
  onChange,
  required,
  type = "text",
  errorText,
  placeholder,
  disabled,
  readOnly,
  autoComplete,
  fieldKey,
}: {
  label: string;
  value?: string;
  onChange: (value: string) => void;
  required?: boolean;
  type?: string;
  errorText?: string;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  autoComplete?: string;
  fieldKey?: string;
}) {
  const generatedId = React.useId();
  const id = fieldKey ? `field-${fieldKey}` : generatedId;
  const helpId = `${id}-error`;

  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-foreground">
        {label}
        {required && (
          <>
            <span
              aria-hidden="true"
              className="ml-1 text-rose-700 dark:text-rose-400"
            >
              *
            </span>
            <span className="sr-only"> required</span>
          </>
        )}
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
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={!!errorText}
        aria-describedby={errorText ? helpId : undefined}
        className="h-11 rounded-md"
      />
      {errorText && (
        <p id={helpId} role="alert" className="text-sm text-rose-700 dark:text-rose-400">
          {errorText}
        </p>
      )}
    </div>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  values,
  required,
  fieldKey,
  disabled,
}: {
  label: string;
  value?: string;
  onChange: (value: string) => void;
  values: string[];
  required?: boolean;
  fieldKey?: string;
  disabled?: boolean;
}) {
  const generatedId = React.useId();
  const id = fieldKey ? `field-${fieldKey}` : generatedId;

  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-foreground">
        {label}
        {required && (
          <>
            <span
              aria-hidden="true"
              className="ml-1 text-rose-700 dark:text-rose-400"
            >
              *
            </span>
            <span className="sr-only"> required</span>
          </>
        )}
      </label>
      <Select
        value={value || undefined}
        onValueChange={onChange}
        disabled={disabled}
      >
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
          {values.map((item) => (
            <SelectItem key={item} value={item}>
              {item}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function ToggleField({
  label,
  value,
  onChange,
  required,
  disabled,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  required?: boolean;
  disabled?: boolean;
}) {
  return (
    <YesNoSwitch
      label={label}
      value={value ? "yes" : "no"}
      onChange={(next) => onChange(next === "yes")}
      required={required}
      disabled={disabled}
    />
  );
}

export function StepSectionCard({
  section,
  status,
  children,
  locked,
}: {
  section: FormSectionDef;
  status: SectionState;
  children: React.ReactNode;
  locked?: boolean;
}) {
  const badge: Record<SectionState, string> = {
    complete: "Complete",
    not_applicable: "Not applicable",
    in_progress: "In progress",
    needs_attention: "Required missing",
    optional: "Optional",
    locked: "Restricted",
    not_started: "Not started",
  };
  const colors: Record<SectionState, string> = {
    complete: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300",
    not_applicable: "border-border bg-muted/40 text-muted-foreground",
    in_progress: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800/60 dark:bg-blue-950/40 dark:text-blue-300",
    needs_attention: "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300",
    optional: "border-border bg-muted/40 text-muted-foreground",
    locked: "border-border bg-muted/40 text-muted-foreground",
    not_started: "border-border bg-card text-muted-foreground",
  };

  return (
    <section
      id={`sec-${section.id}`}
      aria-labelledby={`heading-${section.id}`}
      className="scroll-mt-24 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6 transition-all duration-200"
    >
      <div className="mb-5 flex flex-col gap-2 border-b border-border pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3
            id={`heading-${section.id}`}
            className="text-base font-semibold text-foreground"
          >
            {section.title}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {section.description}
          </p>
        </div>
        <span
          className={`inline-flex min-h-7 shrink-0 items-center gap-1 rounded-full border px-2.5 text-xs font-semibold ${colors[status]}`}
        >
          {locked && <Lock className="size-3.5" aria-hidden="true" />}
          {badge[status]}
        </span>
      </div>
      {children}
    </section>
  );
}

export function StepNavFooter({
  prevLabel,
  onPrev,
  nextLabel,
  onNext,
  nextDisabled,
}: {
  prevLabel?: string;
  onPrev?: () => void;
  nextLabel?: string;
  onNext?: () => void;
  nextDisabled?: boolean;
}) {
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
      <div>
        {prevLabel && onPrev && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onPrev}
            className="h-9 gap-1.5 rounded-xl border-border bg-muted/30 px-3.5 text-xs font-semibold text-foreground hover:bg-muted"
          >
            <ArrowLeft className="size-3.5" />
            <span>{prevLabel}</span>
          </Button>
        )}
      </div>

      <div>
        {nextLabel && onNext && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={nextDisabled}
            onClick={onNext}
            className="h-9 gap-1.5 rounded-xl border-primary/30 bg-primary/10 px-4 text-xs font-semibold text-foreground hover:bg-primary/20 disabled:opacity-50"
          >
            <span>Next: {nextLabel}</span>
            <ArrowRight className="size-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}

export function NoneOption({
  state,
  section,
}: {
  state: StepFormController;
  section: FormSectionDef;
}) {
  if (!section.hasNoneOption) return null;
  const checked = !!state.state.ui.noneFlags?.[section.id];

  return (
    <Button
      type="button"
      variant="outline"
      aria-pressed={checked}
      className="min-h-11 rounded-lg px-3 text-sm font-medium"
      onClick={() => state.toggleNoneFlag(section.id)}
    >
      {checked
        ? `Marked: ${section.noneOptionLabel || "None"}`
        : `Mark “${section.noneOptionLabel || "None"}”`}
    </Button>
  );
}

export interface EntryFieldSpec {
  key: string;
  label: string;
  type?: "text" | "date" | "month" | "rating" | "country";
  options?: string[];
}

function EntryControl({
  field,
  value,
  onChange,
  disabled,
}: {
  field: EntryFieldSpec;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  if (field.type === "date") {
    return (
      <DateField
        label={field.label}
        value={value}
        onChange={(next) => onChange(toIsoDate(next))}
        disabled={disabled}
      />
    );
  }
  if (field.type === "month") {
    return (
      <MonthYearField
        label={field.label}
        value={
          value && /^\d{4}-\d{2}$/.test(value)
            ? { year: Number(value.slice(0, 4)), month: Number(value.slice(5)) }
            : null
        }
        onChange={(next) =>
          onChange(
            next ? `${next.year}-${String(next.month).padStart(2, "0")}` : "",
          )
        }
        disabled={disabled}
      />
    );
  }
  if (field.type === "rating") {
    return (
      <RatingDots
        label={field.label}
        value={Number(value) || 0}
        onChange={(next) => onChange(String(next))}
        disabled={disabled}
      />
    );
  }
  if (field.type === "country") {
    return (
      <CountryBox
        label={field.label}
        countries={COUNTRY_OPTIONS}
        value={value}
        onChange={(next) => onChange(next || "")}
        disabled={disabled}
      />
    );
  }
  if (field.options) {
    return (
      <SearchableCombobox
        label={field.label}
        options={options(field.options)}
        value={value}
        onChange={(next) => onChange(next || "")}
        disabled={disabled}
      />
    );
  }
  return (
    <TextField
      label={field.label}
      value={value}
      onChange={onChange}
      disabled={disabled}
    />
  );
}

export function EntrySection({
  state,
  listKey,
  title,
  fields,
  locked = false,
}: {
  state: StepFormController;
  listKey: string;
  title: string;
  fields: EntryFieldSpec[];
  locked?: boolean;
}) {
  const fullState = state.state;
  const entries = (fullState.data.extras.lists[listKey] || []) as HrmsRow[];
  const [draft, setDraft] = React.useState<Record<string, string> | null>(null);
  const [editId, setEditId] = React.useState<string | null>(null);
  const [undo, setUndo] = React.useState<HrmsRow | null>(null);
  const undoTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (undoTimeoutRef.current) clearTimeout(undoTimeoutRef.current);
    };
  }, []);

  const updateRow = (rowId: string, patch: Record<string, string>) =>
    state.setList(
      listKey,
      entries.map((row) => (row.id === rowId ? { ...row, ...patch } : row)),
    );

  const save = () => {
    if (!draft) return;
    const row: HrmsRow = { ...draft, id: editId || `${listKey}-${Date.now()}` };
    state.setList(
      listKey,
      editId
        ? entries.map((item) => (item.id === editId ? row : item))
        : [...entries, row],
    );
    setDraft(null);
    setEditId(null);
  };

  const remove = (rowId: string) => {
    const row = entries.find((item) => item.id === rowId);
    if (!row) return;
    setUndo(row);
    state.setList(
      listKey,
      entries.filter((item) => item.id !== rowId),
    );
    if (undoTimeoutRef.current) clearTimeout(undoTimeoutRef.current);
    undoTimeoutRef.current = setTimeout(() => setUndo(null), 8000);
  };

  return (
    <div className="space-y-4">
      {locked && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Lock className="size-4" />
          Restricted. You need the disciplinary-records permission to view or add entries.
        </p>
      )}
      {!locked && (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            className="gap-2 rounded-lg bg-secondary px-4 py-2 text-sm font-semibold text-white hover:bg-secondary-dark"
            onClick={() => {
              setEditId(null);
              setDraft(
                Object.fromEntries(
                  fields.map((field) => [
                    field.key,
                    field.type === "rating" ? "3" : "",
                  ]),
                ),
              );
            }}
          >
            <Plus className="size-4" />
            Add {title.toLowerCase()}
          </Button>
          <Button
            type="button"
            variant="outline"
            aria-pressed={!!fullState.ui.noneFlags?.[listKey]}
            className="rounded-lg px-3 text-sm font-medium"
            onClick={() => state.toggleNoneFlag(listKey)}
          >
            {fullState.ui.noneFlags?.[listKey] ? "Undo None" : "None recorded"}
          </Button>
        </div>
      )}

      {draft && !locked && (
        <div
          role="group"
          aria-label={`New ${title.toLowerCase()}`}
          className="grid gap-4 rounded-xl border border-accent/40 bg-accent/5 p-4 sm:grid-cols-2"
        >
          {fields.map((field) => {
            const isColSpan2 =
              field.key === "remarks" ||
              field.key === "responsibility" ||
              field.key === "attestedDetail" ||
              field.key === "otherEligibility";
            return (
              <div
                key={field.key}
                className={isColSpan2 ? "sm:col-span-2" : undefined}
              >
                <EntryControl
                  field={field}
                  value={draft[field.key] || (field.type === "rating" ? "3" : "")}
                  onChange={(value) =>
                    setDraft((current) =>
                      current ? { ...current, [field.key]: value } : current,
                    )
                  }
                />
              </div>
            );
          })}
          <div className="flex gap-2 sm:col-span-2 pt-1">
            <Button
              type="button"
              className="rounded-lg bg-secondary px-4 text-sm font-semibold text-white hover:bg-secondary-dark"
              onClick={save}
            >
              Save entry
            </Button>
            <Button
              type="button"
              variant="outline"
              className="rounded-lg px-4 text-sm font-medium"
              onClick={() => {
                setDraft(null);
                setEditId(null);
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {entries.length === 0 && !draft && (
        <p className="rounded-xl border border-border bg-muted/20 px-4 py-3 text-[13px] text-muted-foreground">
          {fullState.ui.noneFlags?.[listKey]
            ? "None recorded"
            : `No ${title.toLowerCase()} recorded. Add an entry or choose “None”.`}
        </p>
      )}

      {entries.length > 0 && (
        <ul className="space-y-3">
          {entries.map((row) => (
            <li
              key={row.id}
              className="rounded-xl border border-border bg-card p-4 shadow-2xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="grid flex-1 gap-3 sm:grid-cols-2">
                  {fields.map((field) => (
                    <EntryControl
                      key={field.key}
                      field={field}
                      value={row[field.key] || ""}
                      onChange={(value) =>
                        updateRow(row.id, { [field.key]: value })
                      }
                      disabled={locked}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${title.toLowerCase()}`}
                  disabled={locked}
                  className="size-10 rounded-lg flex items-center justify-center text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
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
        <Button
          type="button"
          variant="outline"
          className="border-amber-400 bg-amber-50 px-3 text-sm font-medium text-amber-950 hover:bg-amber-100"
          onClick={() => {
            state.setList(listKey, [
              ...((fullState.data.extras.lists[listKey] || []) as HrmsRow[]),
              undo,
            ]);
            setUndo(null);
          }}
        >
          Undo remove {undo.name ? `of ${undo.name}` : ""}
        </Button>
      )}
    </div>
  );
}
