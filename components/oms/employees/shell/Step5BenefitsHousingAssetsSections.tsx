"use client";

import * as React from "react";
import {
  ArrowLeft,
  ArrowRight,
  Calendar as CalendarIcon,
  Check,
  Gift,
  Plus,
  Trash2,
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
import { Switch } from "@/components/ui/switch";
import type { EmployeeRecord } from "@/components/oms/employees/employee-store";
import type { HrmsRow } from "@/components/oms/employees/employee-hrms";
import type { FormSectionDef, SectionState } from "@/lib/employees/form/types";
import { cn } from "@/lib/utils";
import type { StepFormController } from "./StepShellPrimitives";

export type Step5SectionId = "benefits" | "tenancy" | "assets";

const QUICK_BENEFITS = [
  "Accommodation allowance",
  "Air ticket",
  "Medical",
  "Insurance",
  "Transport",
  "Bonus",
];

const LEASE_TYPES = ["Company lease", "Employee lease", "Other"];

const STATUS_BADGE_MAP: Record<
  SectionState,
  { label: string; className: string }
> = {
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

function formatDisplayDate(value?: string): string {
  if (!value) return "";
  const parsed = parseIsoDate(value);
  if (!parsed) return value;
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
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
    <div className="relative flex items-center">
      <Input
        id={id}
        aria-label={ariaLabel}
        type="date"
        inputSize="md"
        disabled={disabled}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 rounded-xl bg-background pr-10 text-sm [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
      />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Open ${ariaLabel.toLowerCase()} calendar`}
            disabled={disabled}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 h-7 w-7 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <CalendarIcon className="size-4" />
          </Button>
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
    </div>
  );
}

function Step5Header({
  title,
  description,
  status,
  overrideLabel,
}: {
  title: string;
  description: string;
  status: SectionState;
  overrideLabel?: string;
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
          overrideLabel
            ? "border-primary/30 bg-primary/10 text-foreground"
            : badge.className,
        )}
      >
        {overrideLabel || badge.label}
      </span>
    </div>
  );
}

function Step5Footer({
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

export interface Step5BenefitsHousingAssetsSectionProps {
  section: FormSectionDef;
  state: StepFormController;
  status: SectionState;
  mode: "create" | "edit" | "view";
  onNavigateSection: (sectionId: string) => void;
  nextStepTitle?: string;
  stepHasMissing?: boolean;
  onContinueStep?: () => void;
}

export function Step5BenefitsHousingAssetsSection({
  section,
  state,
  status,
  mode,
  onNavigateSection,
  nextStepTitle,
  stepHasMissing = false,
  onContinueStep,
}: Step5BenefitsHousingAssetsSectionProps) {
  const sectionId = section.id as Step5SectionId;
  const readOnly = mode === "view";

  if (sectionId === "benefits") {
    return (
      <Step5BenefitsSection
        state={state}
        status={status}
        readOnly={readOnly}
        onNavigateSection={onNavigateSection}
      />
    );
  }

  if (sectionId === "tenancy") {
    return (
      <Step5TenancySection
        section={section}
        state={state}
        status={status}
        readOnly={readOnly}
        onNavigateSection={onNavigateSection}
      />
    );
  }

  return (
    <Step5AssetsSection
      section={section}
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

function defaultBenefitDraft(benefit = ""): Record<string, string> {
  return {
    beneficiary: "Employee",
    benefit,
    amount: "",
    start: "",
    end: "",
    sector: "",
  };
}

function Step5BenefitsSection({
  state,
  status,
  readOnly,
  onNavigateSection,
}: {
  state: StepFormController;
  status: SectionState;
  readOnly: boolean;
  onNavigateSection: (sectionId: string) => void;
}) {
  const fullState = state.state;
  const { extras } = fullState.data;
  const entries = (extras.lists.benefits || []) as HrmsRow[];
  const markedNone = !!fullState.ui.noneFlags.benefits;
  const [draft, setDraftState] = React.useState<Record<string, string> | null>(
    null,
  );

  const beneficiaryOptions = React.useMemo(() => {
    const familyRows = (extras.lists.family || []) as HrmsRow[];
    return [
      "Employee",
      ...familyRows
        .map((row) => row.name)
        .filter((name): name is string => Boolean(name)),
    ];
  }, [extras.lists.family]);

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
          state.setEntryEditor("benefits", null);
        } else {
          const hasTyped = Boolean(
            next.benefit?.trim() ||
              next.amount?.trim() ||
              next.start?.trim() ||
              next.end?.trim() ||
              next.sector?.trim(),
          );
          state.setEntryEditor("benefits", hasTyped ? next : null);
        }
        return next;
      });
    },
    [state],
  );

  const canSaveDraft = Boolean(
    draft?.beneficiary?.trim() && draft?.benefit?.trim(),
  );
  const hasPartialDraft = Boolean(draft) && !canSaveDraft;

  const saveDraft = () => {
    if (!draft || !canSaveDraft) return;
    const row: HrmsRow = {
      id: `benefits-${Date.now()}`,
      beneficiary: draft.beneficiary || "Employee",
      benefit: draft.benefit.trim(),
      amount: draft.amount?.trim() || "",
      start: draft.start || "",
      end: draft.end || "",
      sector: draft.sector?.trim() || "",
    };
    state.setList("benefits", [...entries, row]);
    setDraft(null);
  };

  const toggleQuickBenefit = (label: string) => {
    if (readOnly) return;
    const exists = entries.some((row) => row.benefit === label);
    if (exists) {
      state.setList(
        "benefits",
        entries.filter((row) => row.benefit !== label),
      );
    } else {
      state.setList("benefits", [
        ...entries,
        {
          id: `benefit-${label}`,
          beneficiary: "Employee",
          benefit: label,
          amount: "",
          start: "",
          end: "",
          sector: "",
        },
      ]);
    }
  };

  return (
    <section
      id="sec-benefits"
      aria-labelledby="heading-benefits"
      className="space-y-5"
    >
      <Step5Header
        title="Benefits"
        description="Allowances, air ticket entitlement and health insurance."
        status={status}
        overrideLabel={entries.length > 0 ? `${entries.length} recorded` : undefined}
      />

      {/* Quick add benefit row */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <span className="text-xs font-semibold text-foreground">
            Quick add benefit
          </span>
          {!readOnly && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                id="btn-add-benefit"
                onClick={() => setDraft(defaultBenefitDraft())}
                className="h-9 gap-1.5 rounded-xl bg-secondary px-4 text-xs font-semibold text-white hover:bg-secondary-dark"
              >
                <Plus className="size-3.5" />
                <span>Add benefit</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-pressed={markedNone}
                onClick={() => {
                  setDraft(null);
                  state.toggleNoneFlag("benefits");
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
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {QUICK_BENEFITS.map((label) => {
            const isSelected = entries.some((row) => row.benefit === label);
            return (
              <button
                key={label}
                type="button"
                aria-pressed={isSelected}
                disabled={readOnly}
                onClick={() => toggleQuickBenefit(label)}
                className={cn(
                  "inline-flex h-8 items-center rounded-lg border px-3 text-xs font-medium transition-colors disabled:opacity-50",
                  isSelected
                    ? "border-primary bg-primary/15 text-foreground font-semibold"
                    : "border-border bg-card text-foreground hover:bg-muted",
                )}
              >
                {label}
              </button>
            );
          })}
          {!readOnly && (
            <button
              type="button"
              onClick={() => setDraft(defaultBenefitDraft())}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-dashed border-border bg-background px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            >
              <Plus className="size-3" />
              <span>Custom</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline Add Benefit Entry form (shown on + Add benefit / + Custom click) */}
      {draft && !readOnly && (
        <div
          role="group"
          aria-label="Add Benefit Entry"
          className="space-y-4 rounded-xl border border-border bg-muted/15 p-4"
        >
          <div className="flex items-start gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground">
              <Gift className="size-4" />
            </span>
            <div>
              <h4 className="text-sm font-semibold text-foreground">
                Add Benefit Entry
              </h4>
              <p className="text-xs text-muted-foreground">
                Select a beneficiary, validity dates, and optional air ticket sector.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <FieldLabel
                htmlFor="benefit-beneficiary"
                label="Beneficiary"
                required
              />
              <Select
                value={draft.beneficiary || "Employee"}
                onValueChange={(value) =>
                  setDraft((d) => (d ? { ...d, beneficiary: value } : d))
                }
              >
                <SelectTrigger
                  id="benefit-beneficiary"
                  aria-label="Beneficiary"
                  size="md"
                  className="h-10 w-full rounded-xl bg-background text-sm"
                >
                  <SelectValue placeholder="Select beneficiary" />
                </SelectTrigger>
                <SelectContent>
                  {beneficiaryOptions.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option === "Employee" ? "Employee (Self)" : option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <FieldLabel htmlFor="benefit-name" label="Benefit" required />
              <Input
                id="benefit-name"
                inputSize="md"
                placeholder="e.g. Air ticket"
                value={draft.benefit || ""}
                onChange={(event) =>
                  setDraft((d) => (d ? { ...d, benefit: event.target.value } : d))
                }
                className="h-10 rounded-xl bg-background text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <FieldLabel htmlFor="benefit-amount" label="Amount (AED)" />
              <Input
                id="benefit-amount"
                inputSize="md"
                placeholder="e.g. 2,800"
                value={draft.amount || ""}
                onChange={(event) =>
                  setDraft((d) => (d ? { ...d, amount: event.target.value } : d))
                }
                className="h-10 rounded-xl bg-background text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <FieldLabel htmlFor="benefit-start" label="Start date" />
              <DateInputControl
                id="benefit-start"
                ariaLabel="Start date"
                value={draft.start || ""}
                onChange={(value) =>
                  setDraft((d) => (d ? { ...d, start: value } : d))
                }
              />
            </div>

            <div className="space-y-1.5">
              <FieldLabel htmlFor="benefit-end" label="End date" />
              <DateInputControl
                id="benefit-end"
                ariaLabel="End date"
                value={draft.end || ""}
                onChange={(value) =>
                  setDraft((d) => (d ? { ...d, end: value } : d))
                }
              />
            </div>

            <div className="space-y-1.5">
              <FieldLabel
                htmlFor="benefit-sector"
                label="Air ticket sector / Notes"
              />
              <Input
                id="benefit-sector"
                inputSize="md"
                placeholder="e.g. DXB – BOM – DXB"
                value={draft.sector || ""}
                onChange={(event) =>
                  setDraft((d) => (d ? { ...d, sector: event.target.value } : d))
                }
                className="h-10 rounded-xl bg-background text-sm"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDraft(null)}
              className="h-9 rounded-xl border-border bg-card px-4 text-xs font-semibold"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!canSaveDraft}
              onClick={saveDraft}
              className="h-9 gap-1.5 rounded-xl bg-secondary px-4 text-xs font-semibold text-white hover:bg-secondary-dark disabled:opacity-50"
            >
              <Check className="size-3.5" />
              <span>Save entry</span>
            </Button>
          </div>
        </div>
      )}

      {/* Recorded Benefits Table */}
      {entries.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/20 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-foreground">
                Recorded Benefits
              </span>
              <span className="rounded-full border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                {entries.length} {entries.length === 1 ? "entry" : "entries"}
              </span>
            </div>
            <span className="text-[11px] text-muted-foreground">
              Entitlements active for current contract cycle
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border text-[11px] font-medium text-muted-foreground">
                  <th className="px-4 py-2.5">Benefit</th>
                  <th className="px-4 py-2.5">Beneficiary</th>
                  <th className="px-4 py-2.5">Validity Period</th>
                  <th className="px-4 py-2.5">Sector / Details</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                  {!readOnly && <th className="px-4 py-2.5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {entries.map((row) => (
                  <tr key={row.id} className="hover:bg-muted/20">
                    <td className="px-4 py-3 font-semibold text-foreground">
                      <span className="inline-flex items-center gap-2">
                        <span className="size-1.5 rounded-full bg-primary" />
                        {row.benefit}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[11px] font-medium text-foreground">
                        {row.beneficiary || "Employee"}
                      </span>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-muted-foreground">
                      {row.start || row.end
                        ? `${formatDisplayDate(row.start) || "—"} – ${formatDisplayDate(row.end) || "—"}`
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {row.sector || "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-foreground">
                      {row.amount ? `AED ${row.amount}` : "—"}
                    </td>
                    {!readOnly && (
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          aria-label={`Remove ${row.benefit || "benefit"}`}
                          onClick={() =>
                            state.setList(
                              "benefits",
                              entries.filter((item) => item.id !== row.id),
                            )
                          }
                          className="rounded-lg p-1.5 text-muted-foreground hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30 dark:hover:text-rose-400"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-4 py-10 text-center">
          <div className="mb-3 flex size-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground">
            <Gift className="size-4" />
          </div>
          <p className="text-xs text-muted-foreground">
            {markedNone
              ? "Marked as “None recorded” for this employee."
              : "No benefits recorded yet. Add a benefit or choose “None recorded”."}
          </p>
        </div>
      )}

      <Step5Footer
        nextLabel="Tenancy"
        nextDisabled={hasPartialDraft}
        onNext={() => onNavigateSection("tenancy")}
      />
    </section>
  );
}

function Step5TenancySection({
  section,
  state,
  status,
  readOnly,
  onNavigateSection,
}: {
  section: FormSectionDef;
  state: StepFormController;
  status: SectionState;
  readOnly: boolean;
  onNavigateSection: (sectionId: string) => void;
}) {
  const fullState = state.state;
  const get = (key: string) => fullState.data.extras.fields[key] || "";
  const set = (key: string, value: string) => state.setExtrasField(key, value);
  const markedNone = !!fullState.ui.noneFlags[section.id];

  const applyPresetYears = (years: number) => {
    const startIso = get("tenancyStart") || formatIsoDate(new Date());
    const startDate = parseIsoDate(startIso) || new Date();
    const endDate = new Date(startDate);
    endDate.setFullYear(endDate.getFullYear() + years);
    endDate.setDate(endDate.getDate() - 1);
    set("tenancyStart", formatIsoDate(startDate));
    set("tenancyEnd", formatIsoDate(endDate));
  };

  return (
    <section
      id="sec-tenancy"
      aria-labelledby="heading-tenancy"
      className="space-y-5"
    >
      <Step5Header
        title="Tenancy"
        description="Ejari lease contract and residential address tracking."
        status={status}
      />

      <div className="space-y-1.5">
        <FieldLabel htmlFor="field-tenancyType" label="Lease type" />
        <Select
          value={get("tenancyType") || undefined}
          onValueChange={(value) => set("tenancyType", value)}
          disabled={readOnly}
        >
          <SelectTrigger
            id="field-tenancyType"
            aria-label="Lease type"
            size="md"
            className="h-10 w-full rounded-xl bg-muted/40 text-sm"
          >
            <SelectValue placeholder="Select..." />
          </SelectTrigger>
          <SelectContent>
            {LEASE_TYPES.map((type) => (
              <SelectItem key={type} value={type}>
                {type}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <FieldLabel htmlFor="field-tenancyName" label="Name in contract" />
          <Input
            id="field-tenancyName"
            inputSize="md"
            placeholder="Full name as on Ejari"
            disabled={readOnly}
            value={get("tenancyName")}
            onChange={(event) => set("tenancyName", event.target.value)}
            className="h-10 rounded-xl bg-muted/40 text-sm focus-visible:bg-background"
          />
        </div>

        <div className="space-y-1.5">
          <FieldLabel htmlFor="field-tenancyAddress" label="Address" />
          <Input
            id="field-tenancyAddress"
            inputSize="md"
            placeholder="Building, unit, community, Emirate"
            disabled={readOnly}
            value={get("tenancyAddress")}
            onChange={(event) => set("tenancyAddress", event.target.value)}
            className="h-10 rounded-xl bg-muted/40 text-sm focus-visible:bg-background"
          />
        </div>
      </div>

      <div className="space-y-2.5">
        <FieldLabel label="Tenancy period" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <DateInputControl
            id="field-tenancyStart"
            ariaLabel="Tenancy start date"
            disabled={readOnly}
            value={get("tenancyStart")}
            onChange={(value) => set("tenancyStart", value)}
          />
          <DateInputControl
            id="field-tenancyEnd"
            ariaLabel="Tenancy end date"
            disabled={readOnly}
            value={get("tenancyEnd")}
            onChange={(value) => set("tenancyEnd", value)}
          />
        </div>
        {!readOnly && (
          <div className="flex flex-wrap items-center gap-2">
            {[1, 2].map((years) => (
              <Button
                key={years}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => applyPresetYears(years)}
                className="h-8 rounded-lg border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-muted"
              >
                {years === 1 ? "1 year" : "2 years"}
              </Button>
            ))}
          </div>
        )}
      </div>

      {!readOnly && (
        <div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-pressed={markedNone}
            onClick={() => state.toggleNoneFlag(section.id)}
            className={cn(
              "h-9 rounded-xl border-border px-4 text-xs font-semibold",
              markedNone
                ? "border-primary bg-primary/10 text-foreground"
                : "bg-card text-foreground hover:bg-muted",
            )}
          >
            {markedNone
              ? "Marked: Company-provided or not applicable"
              : "Mark “Company-provided or not applicable”"}
          </Button>
        </div>
      )}

      <Step5Footer
        prevLabel="Benefits"
        onPrev={() => onNavigateSection("benefits")}
        nextLabel="Assets"
        onNext={() => onNavigateSection("assets")}
      />
    </section>
  );
}

function Step5AssetsSection({
  section,
  state,
  status,
  readOnly,
  onNavigateSection,
  nextStepTitle,
  stepHasMissing,
  onContinueStep,
}: {
  section: FormSectionDef;
  state: StepFormController;
  status: SectionState;
  readOnly: boolean;
  onNavigateSection: (sectionId: string) => void;
  nextStepTitle?: string;
  stepHasMissing: boolean;
  onContinueStep?: () => void;
}) {
  const fullState = state.state;
  const { employee, extras } = fullState.data;
  const get = (key: string) => extras.fields[key] || "";
  const set = (key: string, value: string) => state.setExtrasField(key, value);
  const emp = (key: keyof EmployeeRecord) =>
    employee[key] == null ? "" : String(employee[key]);
  const setEmp = (key: keyof EmployeeRecord, value: unknown) =>
    state.setEmployeeField(key, value);
  const markedNone = !!fullState.ui.noneFlags[section.id];
  const hasAccommodation = get("companyAccommodation") === "Yes";

  return (
    <section
      id="sec-assets"
      aria-labelledby="heading-assets"
      className="space-y-5"
    >
      <Step5Header
        title="Assets"
        description="Company vehicle, accommodation, RFID and asset tags."
        status={status}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <FieldLabel htmlFor="field-vehicleNumber" label="Vehicle number" />
          <Input
            id="field-vehicleNumber"
            inputSize="md"
            placeholder="e.g. VH-4082"
            disabled={readOnly}
            value={emp("vehicleNumber")}
            onChange={(event) => setEmp("vehicleNumber", event.target.value)}
            className="h-10 rounded-xl bg-muted/40 text-sm focus-visible:bg-background"
          />
        </div>

        <div className="space-y-1.5">
          <FieldLabel htmlFor="field-plateNumber1" label="Plate number 1" />
          <Input
            id="field-plateNumber1"
            inputSize="md"
            placeholder="e.g. DXB A 48291"
            disabled={readOnly}
            value={get("plateNumber1")}
            onChange={(event) => set("plateNumber1", event.target.value)}
            className="h-10 rounded-xl bg-muted/40 text-sm focus-visible:bg-background"
          />
        </div>

        <div className="space-y-1.5">
          <FieldLabel htmlFor="field-plateNumber2" label="Plate number 2" />
          <Input
            id="field-plateNumber2"
            inputSize="md"
            placeholder="Optional secondary plate"
            disabled={readOnly}
            value={get("plateNumber2")}
            onChange={(event) => set("plateNumber2", event.target.value)}
            className="h-10 rounded-xl bg-muted/40 text-sm focus-visible:bg-background"
          />
        </div>

        <div className="space-y-1.5">
          <FieldLabel htmlFor="field-tagNumber1" label="Tag number 1" />
          <Input
            id="field-tagNumber1"
            inputSize="md"
            placeholder="e.g. RFID-99104"
            disabled={readOnly}
            value={get("tagNumber1")}
            onChange={(event) => set("tagNumber1", event.target.value)}
            className="h-10 rounded-xl bg-muted/40 text-sm focus-visible:bg-background"
          />
        </div>

        <div className="space-y-1.5">
          <FieldLabel htmlFor="field-tagNumber2" label="Tag number 2" />
          <Input
            id="field-tagNumber2"
            inputSize="md"
            placeholder="Optional secondary tag"
            disabled={readOnly}
            value={get("tagNumber2")}
            onChange={(event) => set("tagNumber2", event.target.value)}
            className="h-10 rounded-xl bg-muted/40 text-sm focus-visible:bg-background"
          />
        </div>
      </div>

      <div className="space-y-3">
        <div className="space-y-1.5">
          <FieldLabel
            htmlFor="field-companyAccommodation"
            label="Company accommodation"
          />
          <div className="flex items-center gap-2.5">
            <Switch
              id="field-companyAccommodation"
              aria-label="Company accommodation"
              disabled={readOnly}
              checked={hasAccommodation}
              onCheckedChange={(checked) =>
                set("companyAccommodation", checked ? "Yes" : "No")
              }
            />
            <span className="text-xs font-medium text-foreground">
              {hasAccommodation ? "Yes" : "No"}
            </span>
          </div>
        </div>

        {hasAccommodation && (
          <div className="space-y-1.5">
            <FieldLabel
              htmlFor="field-accommodationDetails"
              label="Accommodation details"
            />
            <Input
              id="field-accommodationDetails"
              inputSize="md"
              placeholder="Villa / apartment / compound details"
              disabled={readOnly}
              value={get("accommodationDetails")}
              onChange={(event) =>
                set("accommodationDetails", event.target.value)
              }
              className="h-10 rounded-xl bg-muted/40 text-sm focus-visible:bg-background"
            />
          </div>
        )}
      </div>

      <Step5Footer
        prevLabel="Tenancy"
        onPrev={() => onNavigateSection("tenancy")}
        nextLabel={nextStepTitle || "Job & approval"}
        nextDisabled={stepHasMissing}
        onNext={onContinueStep}
        rightSlot={
          !readOnly && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-pressed={markedNone}
                onClick={() => state.toggleNoneFlag(section.id)}
                className={cn(
                  "h-9 rounded-xl border-border px-4 text-xs font-semibold",
                  markedNone
                    ? "border-primary bg-primary/10 text-foreground"
                    : "bg-card text-foreground hover:bg-muted",
                )}
              >
                {markedNone ? "Marked: None assigned" : "None assigned"}
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => state.setTouched(section.id)}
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
