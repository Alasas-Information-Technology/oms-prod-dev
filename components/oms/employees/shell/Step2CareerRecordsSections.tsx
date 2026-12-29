"use client";

import * as React from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award as AwardIcon,
  Brain,
  Briefcase,
  Calendar as CalendarIcon,
  GraduationCap,
  Lock,
  Pencil,
  Plus,
  Trash2,
  Trophy,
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
import type { HrmsRow } from "@/components/oms/employees/employee-hrms";
import type { RequiredFieldMissing, SectionState } from "@/lib/employees/form/types";
import type { useEmployeeFormState } from "@/lib/employees/form/use-employee-form-state";
import { cn } from "@/lib/utils";
import { Icon } from "@iconify/react";

export type Step2FormController = ReturnType<typeof useEmployeeFormState>;

export type Step2SectionId =
  | "qualification"
  | "experience"
  | "skills"
  | "awards"
  | "disciplinary";

const ATTESTATION_OPTIONS = [
  "MOFA Attested",
  "Home Country Attested",
  "Pending",
  "Not Attested",
];

const SKILL_CATEGORIES = [
  "Technical",
  "Communication",
  "Leadership",
  "Language",
  "Other",
];

const SKILL_PROFICIENCY = [
  "Novice",
  "Beginner",
  "Intermediate",
  "Proficient",
  "Expert",
];

const STATUS_BADGE_MAP: Record<SectionState, { label: string; className: string }> = {
  complete: {
    label: "Complete",
    className:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300",
  },
  not_applicable: {
    label: "None recorded",
    className:
      "border-primary/30 bg-primary/10 text-foreground",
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

function Step2Header({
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

function Step2Footer({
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

interface Step2SectionConfig {
  id: Step2SectionId;
  title: string;
  description: string;
  addLabel: string;
  emptyTitle: string;
  icon: React.ComponentType<{ className?: string }>;
  prev?: { id: Step2SectionId; label: string };
  next?: { id: Step2SectionId; label: string };
  lockedByDefault?: boolean;
}

const SECTION_CONFIGS: Record<Step2SectionId, Step2SectionConfig> = {
  qualification: {
    id: "qualification",
    title: "Qualification",
    description: "Degrees, diplomas and attested certifications.",
    addLabel: "Add qualification",
    emptyTitle: "No qualification recorded. Add an entry or choose “None”.",
    icon: GraduationCap,
    next: { id: "experience", label: "Experience" },
  },
  experience: {
    id: "experience",
    title: "Experience",
    description: "Prior employment history and designatory records.",
    addLabel: "Add experience",
    emptyTitle: "No experience recorded. Add an entry or choose “None”.",
    icon: Briefcase,
    prev: { id: "qualification", label: "Qualification" },
    next: { id: "skills", label: "Skills" },
  },
  skills: {
    id: "skills",
    title: "Skills",
    description: "Core skill categories and proficiency ratings.",
    addLabel: "Add skill",
    emptyTitle: "No skill recorded. Add an entry or choose “None”.",
    icon: Brain,
    prev: { id: "experience", label: "Experience" },
    next: { id: "awards", label: "Awards" },
  },
  awards: {
    id: "awards",
    title: "Awards",
    description: "Honors, recognitions and merit certificates.",
    addLabel: "Add award",
    emptyTitle: "No award recorded. Add an entry or choose “None”.",
    icon: Trophy,
    prev: { id: "skills", label: "Skills" },
    next: { id: "disciplinary", label: "Disciplinary" },
  },
  disciplinary: {
    id: "disciplinary",
    title: "Disciplinary",
    description: "Restricted warning logs and formal counselling records.",
    addLabel: "Add disciplinary record",
    emptyTitle: "No disciplinary record recorded. Add an entry or choose “None”.",
    icon: AwardIcon,
    prev: { id: "awards", label: "Awards" },
    lockedByDefault: true,
  },
};

function defaultDraftFor(sectionId: Step2SectionId): Record<string, string> {
  switch (sectionId) {
    case "qualification":
      return {
        qualification: "",
        university: "",
        year: "",
        attestedDetail: "MOFA Attested",
      };
    case "experience":
      return {
        employer: "",
        designation: "",
        start: "",
        end: "",
      };
    case "skills":
      return {
        name: "",
        category: "Technical",
        proficiency: "Intermediate",
      };
    case "awards":
      return {
        type: "",
        organization: "",
      };
    case "disciplinary":
      return {
        type: "",
        year: "",
        remarks: "",
      };
  }
}

function isDraftValid(
  sectionId: Step2SectionId,
  draft: Record<string, string> | null,
): boolean {
  if (!draft) return false;
  switch (sectionId) {
    case "qualification":
      return Boolean(draft.qualification?.trim() && draft.university?.trim());
    case "experience":
      return Boolean(draft.employer?.trim() && draft.designation?.trim());
    case "skills":
      return Boolean(draft.name?.trim());
    case "awards":
      return Boolean(draft.type?.trim());
    case "disciplinary":
      return Boolean(draft.type?.trim());
  }
}

export interface Step2CareerRecordsSectionProps {
  sectionId: Step2SectionId;
  state: Step2FormController;
  status: SectionState;
  missing: RequiredFieldMissing[];
  mode: "create" | "edit" | "view";
  onNavigateSection: (sectionId: string) => void;
  nextStepTitle?: string;
  stepHasMissing?: boolean;
  onContinueStep?: () => void;
}

export function Step2CareerRecordsSection({
  sectionId,
  state,
  status,
  missing,
  mode,
  onNavigateSection,
  nextStepTitle,
  stepHasMissing = false,
  onContinueStep,
}: Step2CareerRecordsSectionProps) {
  const fullState = state.state;
  const readOnly = mode === "view";
  const config = SECTION_CONFIGS[sectionId];
  const entries = (fullState.data.extras.lists[sectionId] || []) as HrmsRow[];
  const markedNone = !!fullState.ui.noneFlags[sectionId];
  const isLocked =
    Boolean(fullState.ui.lockedSections?.[sectionId]) ||
    Boolean(config.lockedByDefault);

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

  const EmptyIcon = config.icon;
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

  const openNewDraft = () => {
    setEditId(null);
    setDraft(defaultDraftFor(sectionId));
  };

  const saveDraft = () => {
    if (!draft || !canSaveDraft) return;
    const row: HrmsRow = {
      ...draft,
      id: editId || `${sectionId}-${Date.now()}`,
      ...(sectionId === "skills"
        ? {
          rating: String(
            Math.max(1, SKILL_PROFICIENCY.indexOf(draft.proficiency || "Intermediate") + 1),
          ),
        }
        : {}),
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
      <Step2Header
        title={config.title}
        description={config.description}
        status={status}
      />

      {isLocked ? (
        <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/20 p-3.5 text-xs text-foreground">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground">
            <Lock className="size-4" />
          </span>
          <p>
            Restricted. You need the{" "}
            <strong className="font-semibold">disciplinary-records</strong> permission to
            view or add entries.
          </p>
        </div>
      ) : (
        !readOnly && (
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              size="sm"
              onClick={openNewDraft}
              className="h-9 gap-1.5 rounded-xl bg-secondary px-4 text-xs font-semibold text-white hover:bg-secondary-dark"
            >
              <Plus className="size-3.5" />
              <span>{config.addLabel}</span>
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
        )
      )}

      {/* Inline Entry Editor */}
      {draft && !isLocked && !readOnly && (
        <div
          role="group"
          aria-label={`New ${config.title.toLowerCase()} entry`}
          className="space-y-4 rounded-xl border border-border bg-muted/15 p-4"
        >
          {sectionId === "qualification" && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <FieldLabel htmlFor="qual-degree" label="Degree / Certificate" required />
                <Input
                  id="qual-degree"
                  inputSize="md"
                  placeholder="e.g. B.Sc. Computer Science"
                  value={draft.qualification || ""}
                  onChange={(event) =>
                    setDraft((d) =>
                      d ? { ...d, qualification: event.target.value } : d,
                    )
                  }
                  className="h-10 rounded-xl bg-background text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <FieldLabel htmlFor="qual-university" label="Institution" required />
                <Input
                  id="qual-university"
                  inputSize="md"
                  placeholder="University or issuing body"
                  value={draft.university || ""}
                  onChange={(event) =>
                    setDraft((d) => (d ? { ...d, university: event.target.value } : d))
                  }
                  className="h-10 rounded-xl bg-background text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <FieldLabel htmlFor="qual-year" label="Graduation year" />
                <Input
                  id="qual-year"
                  inputSize="md"
                  placeholder="2022"
                  value={draft.year || ""}
                  onChange={(event) =>
                    setDraft((d) => (d ? { ...d, year: event.target.value } : d))
                  }
                  className="h-10 rounded-xl bg-background text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <FieldLabel htmlFor="qual-attestation" label="Attestation status" />
                <SelectControl
                  id="qual-attestation"
                  ariaLabel="Attestation status"
                  placeholder="Select status"
                  value={draft.attestedDetail || "MOFA Attested"}
                  options={ATTESTATION_OPTIONS}
                  onChange={(value) =>
                    setDraft((d) => (d ? { ...d, attestedDetail: value } : d))
                  }
                />
              </div>
            </div>
          )}

          {sectionId === "experience" && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <FieldLabel htmlFor="exp-employer" label="Company name" required />
                <Input
                  id="exp-employer"
                  inputSize="md"
                  placeholder="Previous employer"
                  value={draft.employer || ""}
                  onChange={(event) =>
                    setDraft((d) => (d ? { ...d, employer: event.target.value } : d))
                  }
                  className="h-10 rounded-xl bg-background text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <FieldLabel htmlFor="exp-designation" label="Designation / Role" required />
                <Input
                  id="exp-designation"
                  inputSize="md"
                  placeholder="e.g. Senior Operations Lead"
                  value={draft.designation || ""}
                  onChange={(event) =>
                    setDraft((d) => (d ? { ...d, designation: event.target.value } : d))
                  }
                  className="h-10 rounded-xl bg-background text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <FieldLabel htmlFor="exp-start" label="Start date" />
                <DateInputControl
                  id="exp-start"
                  ariaLabel="Start date"
                  value={draft.start || ""}
                  onChange={(value) =>
                    setDraft((d) => (d ? { ...d, start: value } : d))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <FieldLabel htmlFor="exp-end" label="End date" />
                <DateInputControl
                  id="exp-end"
                  ariaLabel="End date"
                  value={draft.end || ""}
                  onChange={(value) =>
                    setDraft((d) => (d ? { ...d, end: value } : d))
                  }
                />
              </div>
            </div>
          )}

          {sectionId === "skills" && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <FieldLabel htmlFor="skill-name" label="Skill name" required />
                <Input
                  id="skill-name"
                  inputSize="md"
                  placeholder="e.g. Project Management"
                  value={draft.name || ""}
                  onChange={(event) =>
                    setDraft((d) => (d ? { ...d, name: event.target.value } : d))
                  }
                  className="h-10 rounded-xl bg-background text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <FieldLabel htmlFor="skill-category" label="Category" />
                <SelectControl
                  id="skill-category"
                  ariaLabel="Category"
                  placeholder="Select category"
                  value={draft.category || "Technical"}
                  options={SKILL_CATEGORIES}
                  onChange={(value) =>
                    setDraft((d) => (d ? { ...d, category: value } : d))
                  }
                />
              </div>

              <div className="space-y-1.5">
                <FieldLabel htmlFor="skill-proficiency" label="Proficiency" />
                <SelectControl
                  id="skill-proficiency"
                  ariaLabel="Proficiency"
                  placeholder="Select proficiency"
                  value={draft.proficiency || "Intermediate"}
                  options={SKILL_PROFICIENCY}
                  onChange={(value) =>
                    setDraft((d) => (d ? { ...d, proficiency: value } : d))
                  }
                />
              </div>
            </div>
          )}

          {sectionId === "awards" && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <FieldLabel htmlFor="award-title" label="Award title" required />
                <Input
                  id="award-title"
                  inputSize="md"
                  placeholder="e.g. Excellence in Delivery"
                  value={draft.type || ""}
                  onChange={(event) =>
                    setDraft((d) => (d ? { ...d, type: event.target.value } : d))
                  }
                  className="h-10 rounded-xl bg-background text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <FieldLabel htmlFor="award-org" label="Issuing organization" />
                <Input
                  id="award-org"
                  inputSize="md"
                  placeholder="Organization or body"
                  value={draft.organization || ""}
                  onChange={(event) =>
                    setDraft((d) => (d ? { ...d, organization: event.target.value } : d))
                  }
                  className="h-10 rounded-xl bg-background text-sm"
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

      {/* Saved Entries List or Empty Dashed Card */}
      {entries.length > 0 ? (
        <ul className="space-y-2">
          {entries.map((row) => {
            const cardIcon =
              sectionId === "qualification"
                ? "solar:square-academic-cap-line-duotone"
                : sectionId === "experience"
                  ? "solar:case-minimalistic-line-duotone"
                  : sectionId === "skills"
                    ? "solar:cpu-bolt-line-duotone"
                    : "solar:cup-star-line-duotone";

            const cardTitle =
              sectionId === "qualification"
                ? row.qualification
                : sectionId === "experience"
                  ? row.designation || row.employer
                  : sectionId === "skills"
                    ? row.name
                    : row.type;

            const badgeText =
              sectionId === "qualification"
                ? row.attestedDetail
                : sectionId === "experience"
                  ? row.employer
                  : sectionId === "skills"
                    ? row.proficiency || "Intermediate"
                    : undefined;

            const badgeIcon =
              sectionId === "qualification"
                ? "solar:verified-check-linear"
                : sectionId === "experience"
                  ? "solar:buildings-2-linear"
                  : "solar:star-linear";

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
                          <Icon
                            icon={badgeIcon}
                            className={cn(
                              "text-sm",
                              sectionId === "qualification"
                                ? "text-success"
                                : "text-primary",
                            )}
                          />
                          {badgeText}
                        </span>
                      )}
                    </div>

                    {sectionId === "qualification" && (
                      <div className="flex flex-wrap items-center gap-x-10 gap-y-1">
                        <span className="flex items-center gap-1 text-xs text-muted-foreground lg:text-[13px]">
                          <Icon
                            icon="solar:bank-linear"
                            className="text-sm text-muted-foreground"
                          />
                          {row.university}
                        </span>
                        <span className="text-[11px] text-muted-foreground lg:text-xs">
                          Passout Year : {row.year || "----"}
                        </span>
                      </div>
                    )}

                    {sectionId === "experience" && (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                        <span className="flex items-center gap-1 text-xs text-muted-foreground lg:text-[13px]">
                          <Icon
                            icon="solar:calendar-linear"
                            className="text-sm text-muted-foreground"
                          />
                          Start : {row.start || "----"}
                        </span>
                        <span className="text-[11px] text-muted-foreground lg:text-xs">
                          End : {row.end || "Present"}
                        </span>
                      </div>
                    )}

                    {sectionId === "skills" && (
                      <div className="flex flex-wrap items-center gap-x-10 gap-y-1">
                        <span className="text-xs text-muted-foreground lg:text-[13px]">
                          Category : {row.category || "Technical"}
                        </span>
                      </div>
                    )}

                    {sectionId === "awards" && (
                      <div className="flex flex-wrap items-center gap-x-10 gap-y-1">
                        <span className="text-xs text-muted-foreground lg:text-[13px]">
                          Organization : {row.organization || "----"}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {!readOnly && !isLocked && (
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Edit ${config.title.toLowerCase()}`}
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
                      aria-label={`Remove ${config.title.toLowerCase()}`}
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
          {!isLocked && (
            <div className="mb-3 flex size-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground">
              <EmptyIcon className="size-4" />
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            {markedNone
              ? "Marked as “None recorded” for this employee."
              : config.emptyTitle}
          </p>
        </div>
      )}

      {/* Footer Navigation */}
      <Step2Footer
        prevLabel={config.prev?.label}
        onPrev={config.prev ? () => onNavigateSection(config.prev!.id) : undefined}
        nextLabel={
          config.next
            ? config.next.label
            : nextStepTitle || "Family & sponsorship"
        }
        nextDisabled={config.next ? nextButtonDisabled : stepHasMissing}
        onNext={
          config.next
            ? () => onNavigateSection(config.next!.id)
            : onContinueStep
        }
        rightSlot={
          sectionId === "disciplinary" && !readOnly ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={markedNone}
              onClick={() => state.toggleNoneFlag("disciplinary")}
              className={cn(
                "h-9 rounded-xl border-border px-4 text-xs font-semibold",
                markedNone
                  ? "border-primary bg-primary/10 text-foreground"
                  : "bg-card text-foreground hover:bg-muted",
              )}
            >
              {markedNone ? "Marked: None recorded" : "Mark “None recorded”"}
            </Button>
          ) : undefined
        }
      />
    </section>
  );
}
