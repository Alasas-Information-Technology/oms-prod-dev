"use client";

import * as React from "react";
import { Icon } from "@iconify/react";
import {
  ArrowLeft,
  ArrowRight,
  Calendar as CalendarIcon,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { HrmsRow } from "@/components/oms/employees/employee-hrms";
import type { RequiredFieldMissing, SectionState } from "@/lib/employees/form/types";
import type { useEmployeeFormState } from "@/lib/employees/form/use-employee-form-state";
import { cn } from "@/lib/utils";

export type Step3FormController = ReturnType<typeof useEmployeeFormState>;

export type Step3SectionId = "family" | "sponsorship" | "religiousLeave";

const RELATIONSHIP_OPTIONS = ["Spouse", "Child", "Parent", "Sibling", "Other"];

const SPONSOR_TYPE_OPTIONS = [
  "Company Sponsored",
  "Self Sponsored",
  "Spouse / Family Sponsored",
  "Golden Visa",
];

const STATUS_BADGE_MAP: Record<SectionState, { label: string; className: string }> = {
  complete: {
    label: "Complete",
    className:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300",
  },
  not_applicable: {
    label: "None recorded",
    className: "border-primary/30 bg-primary/10 text-foreground",
  },
  in_progress: {
    label: "In progress",
    className:
      "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800/60 dark:bg-blue-950/40 dark:text-blue-300",
  },
  needs_attention: {
    label: "Required missing",
    className:
      "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300",
  },
  optional: {
    label: "Optional",
    className: "border-border bg-muted/40 text-muted-foreground",
  },
  locked: {
    label: "Restricted",
    className: "border-border bg-muted/40 text-muted-foreground",
  },
  not_started: {
    label: "Not started",
    className: "border-border bg-muted/40 text-muted-foreground",
  },
};

function parseIsoDate(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [y, m, d] = value.split("-").map(Number);
  const parsed = new Date(y, m - 1, d);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function FieldLabel({
  htmlFor,
  label,
  required,
}: {
  htmlFor?: string;
  label: string;
  required?: boolean;
}) {
  return (
    <label htmlFor={htmlFor} className="block text-xs font-medium text-foreground">
      {label}
      {required && (
        <>
          <span aria-hidden="true" className="ml-0.5 text-rose-600 dark:text-rose-400">
            *
          </span>
          <span className="sr-only"> required</span>
        </>
      )}
    </label>
  );
}

function DateInputControl({
  id,
  ariaLabel,
  value,
  onChange,
  disabled,
}: {
  id: string;
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const selectedDate = React.useMemo(() => parseIsoDate(value), [value]);

  return (
    <Input
      id={id}
      aria-label={ariaLabel}
      type="date"
      inputSize="md"
      disabled={disabled}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-10 rounded-xl bg-background pr-10 text-sm [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
      endIcon={
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={`Open ${ariaLabel.toLowerCase()} calendar`}
              disabled={disabled}
              className="flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
            >
              <CalendarIcon className="size-4" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-auto p-0">
            <Calendar
              mode="single"
              selected={selectedDate}
              defaultMonth={selectedDate}
              onSelect={(date) => {
                if (date) {
                  onChange(formatIsoDate(date));
                  setOpen(false);
                }
              }}
            />
          </PopoverContent>
        </Popover>
      }
    />
  );
}

function SelectControl({
  id,
  ariaLabel,
  placeholder,
  value,
  options,
  onChange,
  disabled,
}: {
  id?: string;
  ariaLabel: string;
  placeholder: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <Select value={value || undefined} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger
        id={id}
        aria-label={ariaLabel}
        size="md"
        className="h-10 w-full rounded-xl bg-background text-sm"
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function Step3Header({
  title,
  description,
  status,
}: {
  title: string;
  description: string;
  status: SectionState;
}) {
  const badge = STATUS_BADGE_MAP[status] || STATUS_BADGE_MAP.not_started;

  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
      <div>
        <h3 className="text-base font-bold text-foreground">{title}</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
      </div>
      <span
        className={cn(
          "inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium",
          badge.className,
        )}
      >
        {badge.label}
      </span>
    </div>
  );
}

function Step3Footer({
  prevLabel,
  onPrev,
  nextLabel,
  onNext,
  nextDisabled,
  rightSlot,
}: {
  prevLabel?: string;
  onPrev?: () => void;
  nextLabel?: string;
  onNext?: () => void;
  nextDisabled?: boolean;
  rightSlot?: React.ReactNode;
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

      <div className="flex flex-wrap items-center gap-2">
        {rightSlot}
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

function defaultDraftFor(sectionId: "family" | "sponsorship"): Record<string, string> {
  if (sectionId === "family") {
    return {
      name: "",
      relation: "Spouse",
      dob: "",
      phoneOrId: "",
    };
  }
  return {
    sponsorType: "Company Sponsored",
    visaNumber: "",
    visaEnd: "",
  };
}

function isDraftValid(
  sectionId: "family" | "sponsorship",
  draft: Record<string, string> | null,
): boolean {
  if (!draft) return false;
  if (sectionId === "family") {
    return Boolean(draft.name?.trim() && draft.relation?.trim());
  }
  return Boolean(draft.sponsorType?.trim());
}

export interface Step3FamilySponsorshipSectionProps {
  sectionId: Step3SectionId;
  state: Step3FormController;
  status: SectionState;
  missing: RequiredFieldMissing[];
  mode: "create" | "edit" | "view";
  onNavigateSection: (sectionId: string) => void;
  nextStepTitle?: string;
  stepHasMissing?: boolean;
  onContinueStep?: () => void;
}

export function Step3FamilySponsorshipSection({
  sectionId,
  state,
  status,
  missing,
  mode,
  onNavigateSection,
  nextStepTitle,
  stepHasMissing = false,
  onContinueStep,
}: Step3FamilySponsorshipSectionProps) {
  const readOnly = mode === "view";

  if (sectionId === "religiousLeave") {
    return (
      <Step3ReligiousLeaveSection
        state={state}
        status={status}
        readOnly={readOnly}
        onNavigateSection={onNavigateSection}
        nextStepTitle={nextStepTitle}
        stepHasMissing={stepHasMissing}
        onContinueStep={onContinueStep}
      />
    );
  }

  return (
    <Step3ListSection
      key={sectionId}
      sectionId={sectionId}
      state={state}
      status={status}
      missing={missing}
      readOnly={readOnly}
      onNavigateSection={onNavigateSection}
    />
  );
}

function Step3ReligiousLeaveSection({
  state,
  status,
  readOnly,
  onNavigateSection,
  nextStepTitle,
  stepHasMissing,
  onContinueStep,
}: {
  state: Step3FormController;
  status: SectionState;
  readOnly: boolean;
  onNavigateSection: (sectionId: string) => void;
  nextStepTitle?: string;
  stepHasMissing: boolean;
  onContinueStep?: () => void;
}) {
  const fullState = state.state;
  const markedNa = !!fullState.ui.noneFlags.religiousLeave;
  const savedDetails = fullState.data.extras.fields.religiousLeaveDetails || "";
  const [detailsDraft, setDetailsDraft] = React.useState(savedDetails);

  return (
    <section
      id="sec-religiousLeave"
      aria-labelledby="heading-religiousLeave"
      className="space-y-5"
    >
      <Step3Header
        title="Religious leave"
        description="Pilgrimage and statutory religious leave entitlements."
        status={status}
      />

      <div className="space-y-1.5">
        <FieldLabel htmlFor="field-religiousLeaveDetails" label="Religious leave details" />
        <Textarea
          id="field-religiousLeaveDetails"
          rows={4}
          disabled={readOnly}
          placeholder="Enter any planned pilgrimage leave or religious observance notes..."
          value={detailsDraft}
          onChange={(event) => {
            setDetailsDraft(event.target.value);
            state.setExtrasField("religiousLeaveDetails", event.target.value);
          }}
          className="min-h-28 rounded-xl bg-muted/40 text-sm focus-visible:bg-background"
        />
        <p className="text-xs text-muted-foreground">
          For example, pilgrimage leave or other religious observances.
        </p>
      </div>

      <Step3Footer
        prevLabel="Sponsorship"
        onPrev={() => onNavigateSection("sponsorship")}
        nextLabel={nextStepTitle || "Documents"}
        nextDisabled={stepHasMissing}
        onNext={onContinueStep}
        rightSlot={
          !readOnly && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-pressed={markedNa}
                onClick={() => state.toggleNoneFlag("religiousLeave")}
                className={cn(
                  "h-9 rounded-xl border-border px-4 text-xs font-semibold",
                  markedNa
                    ? "border-primary bg-primary/10 text-foreground"
                    : "bg-card text-foreground hover:bg-muted",
                )}
              >
                Not applicable
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  state.setExtrasField("religiousLeaveDetails", detailsDraft)
                }
                className="h-9 rounded-xl bg-secondary px-4 text-xs font-semibold text-white hover:bg-secondary-dark"
              >
                Save details
              </Button>
            </>
          )
        }
      />
    </section>
  );
}

function Step3ListSection({
  sectionId,
  state,
  status,
  missing,
  readOnly,
  onNavigateSection,
}: {
  sectionId: "family" | "sponsorship";
  state: Step3FormController;
  status: SectionState;
  missing: RequiredFieldMissing[];
  readOnly: boolean;
  onNavigateSection: (sectionId: string) => void;
}) {
  const fullState = state.state;
  const entries = (fullState.data.extras.lists[sectionId] || []) as HrmsRow[];
  const markedNone = !!fullState.ui.noneFlags[sectionId];

  const [draft, setDraftState] = React.useState<Record<string, string> | null>(null);
  const [editId, setEditId] = React.useState<string | null>(null);

  const setDraft = React.useCallback(
    (
      updater:
        | Record<string, string>
        | null
        | ((prev: Record<string, string> | null) => Record<string, string> | null),
    ) => {
      setDraftState((prev) => {
        const next = typeof updater === "function" ? updater(prev) : updater;
        if (!next) {
          state.setEntryEditor(sectionId, null);
        } else {
          const base = defaultDraftFor(sectionId);
          const hasTyped = Object.keys(next).some(
            (key) => (next[key] || "") !== (base[key] || ""),
          );
          state.setEntryEditor(sectionId, hasTyped ? next : null);
        }
        return next;
      });
    },
    [sectionId, state],
  );

  const isFamily = sectionId === "family";
  const title = isFamily ? "Family" : "Sponsorship";
  const description = isFamily
    ? "Family members, dependants and emergency relations."
    : "Residency sponsorship, visa sponsor and dependant coverage.";
  const addLabel = isFamily ? "Add family member" : "Add sponsorship";
  const emptyTitle = isFamily
    ? "No family member recorded. Add an entry or choose “None”."
    : "No sponsorship record added. Add an entry or choose “None”.";
  const EmptyIcon = isFamily ? Users : ShieldCheck;

  const canSaveDraft = isDraftValid(sectionId, draft);
  const hasPartialDraft = React.useMemo(() => {
    if (!draft) return false;
    const base = defaultDraftFor(sectionId);
    return Object.keys(draft).some(
      (key) => (draft[key] || "") !== (base[key] || ""),
    );
  }, [draft, sectionId]);
  const nextButtonDisabled =
    missing.length > 0 || (hasPartialDraft && !canSaveDraft);

  const saveDraft = () => {
    if (!draft || !canSaveDraft) return;
    const row: HrmsRow = {
      ...draft,
      id: editId || `${sectionId}-${Date.now()}`,
    };
    state.setList(
      sectionId,
      editId
        ? entries.map((item) => (item.id === editId ? row : item))
        : [...entries, row],
    );
    setDraft(null);
    setEditId(null);
  };

  return (
    <section
      id={`sec-${sectionId}`}
      aria-labelledby={`heading-${sectionId}`}
      className="space-y-5"
    >
      <Step3Header title={title} description={description} status={status} />

      {!readOnly && (
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setEditId(null);
              setDraft(defaultDraftFor(sectionId));
            }}
            className="h-9 gap-1.5 rounded-xl bg-secondary px-4 text-xs font-semibold text-white hover:bg-secondary-dark"
          >
            <Plus className="size-3.5" />
            <span>{addLabel}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-pressed={markedNone}
            onClick={() => {
              setDraft(null);
              setEditId(null);
              state.toggleNoneFlag(sectionId);
            }}
            className={cn(
              "h-9 rounded-xl border-border px-4 text-xs font-semibold",
              markedNone
                ? "border-primary bg-primary/10 text-foreground"
                : "bg-card text-foreground hover:bg-muted",
            )}
          >
            None recorded
          </Button>
        </div>
      )}

      {draft && !readOnly && (
        <div
          role="group"
          aria-label={`New ${title.toLowerCase()} entry`}
          className="space-y-4 rounded-xl border border-border bg-muted/15 p-4"
        >
          {isFamily ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <FieldLabel htmlFor="family-name" label="Full name" required />
                <Input
                  id="family-name"
                  inputSize="md"
                  placeholder="e.g. Amina Al-Mansoor"
                  value={draft.name || ""}
                  onChange={(event) =>
                    setDraft((d) => (d ? { ...d, name: event.target.value } : d))
                  }
                  className="h-10 rounded-xl bg-background text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <FieldLabel htmlFor="family-relation" label="Relationship" required />
                <SelectControl
                  id="family-relation"
                  ariaLabel="Relationship"
                  placeholder="Select relationship"
                  value={draft.relation || "Spouse"}
                  options={RELATIONSHIP_OPTIONS}
                  onChange={(value) =>
                    setDraft((d) => (d ? { ...d, relation: value } : d))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <FieldLabel htmlFor="family-dob" label="Date of birth" />
                <DateInputControl
                  id="family-dob"
                  ariaLabel="Date of birth"
                  value={draft.dob || ""}
                  onChange={(value) =>
                    setDraft((d) => (d ? { ...d, dob: value } : d))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <FieldLabel htmlFor="family-phone-id" label="Phone / National ID" />
                <Input
                  id="family-phone-id"
                  inputSize="md"
                  placeholder="+971 50 000 0000"
                  value={draft.phoneOrId || ""}
                  onChange={(event) =>
                    setDraft((d) => (d ? { ...d, phoneOrId: event.target.value } : d))
                  }
                  className="h-10 rounded-xl bg-background text-sm"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <FieldLabel htmlFor="sponsorship-type" label="Sponsor type" required />
                <SelectControl
                  id="sponsorship-type"
                  ariaLabel="Sponsor type"
                  placeholder="Select sponsor type"
                  value={draft.sponsorType || "Company Sponsored"}
                  options={SPONSOR_TYPE_OPTIONS}
                  onChange={(value) =>
                    setDraft((d) => (d ? { ...d, sponsorType: value } : d))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <FieldLabel
                  htmlFor="sponsorship-visa"
                  label="Visa / Permit number"
                />
                <Input
                  id="sponsorship-visa"
                  inputSize="md"
                  placeholder="e.g. 201/2026/1234567"
                  value={draft.visaNumber || ""}
                  onChange={(event) =>
                    setDraft((d) => (d ? { ...d, visaNumber: event.target.value } : d))
                  }
                  className="h-10 rounded-xl bg-background text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <FieldLabel htmlFor="sponsorship-expiry" label="Expiry date" />
                <DateInputControl
                  id="sponsorship-expiry"
                  ariaLabel="Expiry date"
                  value={draft.visaEnd || ""}
                  onChange={(value) =>
                    setDraft((d) => (d ? { ...d, visaEnd: value } : d))
                  }
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setDraft(null);
                setEditId(null);
              }}
              className="h-9 rounded-xl border-border bg-card px-4 text-xs font-semibold"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!canSaveDraft}
              onClick={saveDraft}
              className="h-9 rounded-xl bg-secondary px-4 text-xs font-semibold text-white hover:bg-secondary-dark disabled:opacity-50"
            >
              Save entry
            </Button>
          </div>
        </div>
      )}

      {entries.length > 0 ? (
        <ul className="space-y-2">
          {entries.map((row) => {
            const cardIcon = isFamily
              ? "solar:users-group-rounded-line-duotone"
              : "solar:shield-check-line-duotone";
            const cardTitle = isFamily ? row.name : row.sponsorType;
            const badgeText = isFamily ? row.relation : undefined;

            return (
              <li
                key={row.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-xs"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted-foreground/20">
                    <Icon icon={cardIcon} className="text-xl text-foreground" />
                  </span>
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="truncate text-base font-medium text-foreground">
                        {cardTitle}
                      </span>
                      {badgeText && (
                        <span className="inline-flex items-center gap-1 rounded-full border-[0.5px] border-primary bg-primary/10 px-2 py-[2px] text-xs text-muted-foreground lg:text-[13px]">
                          {badgeText}
                        </span>
                      )}
                    </div>

                    {isFamily ? (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                        <span className="flex items-center gap-1 text-xs text-muted-foreground lg:text-[13px]">
                          <Icon
                            icon="solar:calendar-linear"
                            className="text-sm text-muted-foreground"
                          />
                          DOB : {row.dob || "----"}
                        </span>
                        {row.phoneOrId && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground lg:text-[13px]">
                            <Icon
                              icon="solar:phone-linear"
                              className="text-sm text-muted-foreground"
                            />
                            {row.phoneOrId}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                        <span className="flex items-center gap-1 text-xs text-muted-foreground lg:text-[13px]">
                          <Icon
                            icon="solar:document-text-linear"
                            className="text-sm text-muted-foreground"
                          />
                          Visa / Permit : {row.visaNumber || "----"}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-muted-foreground lg:text-[13px]">
                          <Icon
                            icon="solar:calendar-linear"
                            className="text-sm text-muted-foreground"
                          />
                          Expiry : {row.visaEnd || "----"}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                {!readOnly && (
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Edit ${title.toLowerCase()}`}
                      onClick={() => {
                        setEditId(row.id);
                        setDraft({ ...row });
                      }}
                      className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <Pencil className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${title.toLowerCase()}`}
                      onClick={() =>
                        state.setList(
                          sectionId,
                          entries.filter((item) => item.id !== row.id),
                        )
                      }
                      className="rounded-lg p-2 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-4 py-10 text-center">
          <div className="mb-3 flex size-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground">
            <EmptyIcon className="size-4" />
          </div>
          <p className="text-xs text-muted-foreground">
            {markedNone ? "Marked as “None recorded” for this employee." : emptyTitle}
          </p>
        </div>
      )}

      <Step3Footer
        prevLabel={isFamily ? undefined : "Family"}
        onPrev={isFamily ? undefined : () => onNavigateSection("family")}
        nextLabel={isFamily ? "Sponsorship" : "Religious leave"}
        nextDisabled={nextButtonDisabled}
        onNext={() =>
          onNavigateSection(isFamily ? "sponsorship" : "religiousLeave")
        }
      />
    </section>
  );
}
