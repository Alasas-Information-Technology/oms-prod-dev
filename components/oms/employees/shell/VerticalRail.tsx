"use client";

import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  CircleDashed,
  CircleDot,
  Lock,
  MinusCircle,
} from "lucide-react";
import type {
  FormStepDef,
  FormSectionDef,
  RequiredFieldMissing,
  StepProgressResult,
  SectionState,
} from "@/lib/employees/form/types";
import { cn } from "@/lib/utils";

export interface VerticalRailProps {
  steps: FormStepDef[];
  activeStep: number;
  onSelectStep: (stepId: number) => void;
  onSelectSection: (sectionId: string) => void;
  stepProgress: Record<number, StepProgressResult>;
  sectionStates: Record<string, SectionState>;
  activeSectionId?: string;
  employeeName?: string;
  employeeNumber?: string;
  completedRequired?: number;
  totalRequired?: number;
  requiredPercent?: number;
  missingRequired?: RequiredFieldMissing[];
  onJumpToField?: (stepId: number, sectionId: string, fieldKey: string) => void;
  className?: string;
}

/**
 * Returns icon corresponding to SectionState (never color alone)
 */
export function SectionStateIcon({ state }: { state: SectionState }) {
  switch (state) {
    case "complete":
      return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-label="Complete" />;
    case "not_applicable":
      return <MinusCircle className="h-3.5 w-3.5 text-muted-foreground shrink-0" aria-label="Not applicable" />;
    case "needs_attention":
      return <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" aria-label="Needs attention" />;
    case "in_progress":
      return <CircleDot className="h-3.5 w-3.5 text-primary shrink-0" aria-label="In progress" />;
    case "optional":
      return <CircleDashed className="h-3.5 w-3.5 text-muted-foreground shrink-0" aria-label="Optional" />;
    case "locked":
      return <Lock className="h-3.5 w-3.5 text-muted-foreground shrink-0" aria-label="Locked" />;
    case "not_started":
    default:
      return <Circle className="h-3.5 w-3.5 text-muted-foreground/50 shrink-0" aria-label="Not started" />;
  }
}

function getDisplayInitials(name?: string): string {
  const trimmed = name?.trim();
  if (!trimmed) return "NE";
  return (
    trimmed
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase() || "")
      .join("") || "NE"
  );
}

export function VerticalRail({
  steps,
  activeStep,
  onSelectStep,
  onSelectSection,
  stepProgress,
  sectionStates,
  activeSectionId,
  employeeName,
  employeeNumber,
  completedRequired = 0,
  totalRequired = 20,
  requiredPercent = 0,
  missingRequired = [],
  onJumpToField,
  className = "",
}: VerticalRailProps) {
  const displayName = employeeName?.trim() || "New Employee";
  const displayEmpNumber = employeeNumber?.trim() || "Unassigned EMP#";
  const initials = getDisplayInitials(displayName);
  const clampedPercent = Math.max(0, Math.min(100, requiredPercent));

  return (
    <nav
      aria-label="Form Steps Navigation"
      className={cn(
        "w-[290px] shrink-0 sticky top-6 self-start rounded-2xl border border-border bg-card p-4 shadow-2xs",
        className,
      )}
    >
      {/* Top Employee Summary & Readiness */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-xs font-bold text-white shadow-2xs">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-foreground" title={displayName}>
                {displayName}
              </p>
              <p className="truncate text-xs text-muted-foreground" title={displayEmpNumber}>
                {displayEmpNumber}
              </p>
            </div>
          </div>

          <span
            data-testid="rail-ready-pill"
            className="shrink-0 rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground"
          >
            {completedRequired} / {totalRequired} ready
          </span>
        </div>

        <div
          role="progressbar"
          aria-valuenow={clampedPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Required fields progress"
          className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
        >
          <div
            className={cn(
              "h-full rounded-full transition-all duration-300",
              completedRequired >= totalRequired && totalRequired > 0
                ? "bg-emerald-600"
                : "bg-secondary dark:bg-primary",
            )}
            style={{ width: `${clampedPercent}%` }}
          />
        </div>
      </div>

      <div className="my-4 border-t border-border" />

      {/* Onboarding Steps Header */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Onboarding Steps
        </h2>
        <span className="rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
          Step {activeStep} of {steps.length}
        </span>
      </div>

      {/* Step Tree */}
      <ol className="relative space-y-2">
        {steps.map((step, index) => {
          const isActive = step.id === activeStep;
          const progress = stepProgress[step.id] || {
            stepId: step.id,
            status: "not_started",
            percent: 0,
            completedSections: 0,
            totalSections: step.sections.length,
            missingRequiredCount: 0,
            hasBlocker: false,
          };

          const isComplete = progress.status === "complete";
          const hasBlocker = progress.hasBlocker;
          const isLast = index === steps.length - 1;

          let statusText = `${progress.totalSections} sections`;
          if (isComplete) {
            statusText = "Complete";
          } else if (hasBlocker) {
            statusText = `${progress.missingRequiredCount} required missing`;
          } else if (progress.percent > 0) {
            statusText = `${progress.completedSections} of ${progress.totalSections} done`;
          }

          return (
            <li
              key={step.id}
              className="relative"
              aria-current={isActive ? "step" : undefined}
            >
              {!isLast && !isActive && (
                <div
                  aria-hidden="true"
                  className={cn(
                    "absolute left-[18px] top-8 -bottom-2.5 w-px z-0",
                    isComplete ? "bg-emerald-500/60" : "bg-border",
                  )}
                />
              )}

              {isActive ? (
                <div className="relative z-10 rounded-xl border border-primary/40 bg-primary/5 p-2.5">
                  <button
                    type="button"
                    onClick={() => onSelectStep(step.id)}
                    className="flex w-full items-start gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
                  >
                    <span
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                        isComplete
                          ? "bg-emerald-600 text-white"
                          : "bg-secondary text-white",
                      )}
                    >
                      {isComplete ? <Check className="size-3.5 stroke-[2.5]" /> : step.id}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-foreground">
                          {step.title}
                        </span>
                        <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-white">
                          Current
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] font-medium text-muted-foreground">
                        {statusText} · Step {step.id} of {steps.length}
                      </p>
                    </div>
                  </button>

                  {/* Nested Section Links */}
                  <ul
                    className="relative mt-2.5 ml-3.5 space-y-1 border-l border-primary/25 pl-3"
                    aria-label={`${step.title} sections`}
                  >
                    {step.sections.map((section: FormSectionDef, secIdx: number) => {
                      const secState = sectionStates[section.id] || "not_started";
                      const isSecActive = activeSectionId === section.id;
                      const isSecDone =
                        secState === "complete" || secState === "not_applicable";
                      const isOpt = secState === "optional";

                      return (
                        <li key={section.id}>
                          <button
                            type="button"
                            onClick={() => onSelectSection(section.id)}
                            className={cn(
                              "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                              isSecActive
                                ? "border border-primary/40 bg-card font-semibold text-foreground shadow-2xs"
                                : "text-muted-foreground hover:bg-card/70 hover:text-foreground",
                            )}
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              <span
                                className={cn(
                                  "flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                                  isSecActive
                                    ? "bg-primary text-white"
                                    : isSecDone
                                      ? "bg-emerald-600 text-white"
                                      : "border border-border bg-card text-muted-foreground",
                                )}
                              >
                                {isSecDone && !isSecActive ? (
                                  <Check className="size-3 stroke-[2.5]" />
                                ) : (
                                  secIdx + 1
                                )}
                              </span>
                              <span className="truncate">{section.title}</span>
                            </span>

                            {isSecActive ? (
                              <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
                            ) : isOpt ? (
                              <span className="shrink-0 text-[10px] font-medium text-muted-foreground">
                                Opt
                              </span>
                            ) : null}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onSelectStep(step.id)}
                  className="relative z-10 flex w-full items-start gap-2.5 rounded-xl px-2 py-2 text-left transition-colors hover:bg-muted/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                      isComplete
                        ? "border-emerald-500 bg-emerald-600 text-white"
                        : hasBlocker
                          ? "border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
                          : "border-border bg-card text-muted-foreground",
                    )}
                  >
                    {isComplete ? <Check className="size-3.5 stroke-[2.5]" /> : step.id}
                  </span>

                  <div className="min-w-0 flex-1 pt-0.5">
                    <span className="block truncate text-xs font-semibold text-foreground">
                      {step.title}
                    </span>
                    <p
                      className={cn(
                        "mt-0.5 truncate text-[11px]",
                        isComplete
                          ? "font-medium text-emerald-700 dark:text-emerald-400"
                          : hasBlocker
                            ? "font-medium text-amber-700 dark:text-amber-300"
                            : "text-muted-foreground",
                      )}
                    >
                      {statusText}
                    </p>
                  </div>
                </button>
              )}
            </li>
          );
        })}
      </ol>

      {missingRequired.length > 0 && (
        <div className="mt-4 border-t border-border pt-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Missing required
            </span>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300">
              {missingRequired.length} left
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {Array.from(
              missingRequired.reduce((map, item) => {
                const existing = map.get(item.stepId);
                if (existing) {
                  existing.count += 1;
                } else {
                  map.set(item.stepId, { count: 1, first: item });
                }
                return map;
              }, new Map<number, { count: number; first: RequiredFieldMissing }>()),
            ).map(([stepId, group]) => {
              const unit =
                stepId === 4
                  ? group.count === 1
                    ? "doc"
                    : "docs"
                  : stepId === 6
                    ? group.count === 1
                      ? "job field"
                      : "job fields"
                    : group.count === 1
                      ? "item"
                      : "items";
              return (
                <button
                  key={stepId}
                  type="button"
                  onClick={() =>
                    onJumpToField?.(
                      group.first.stepId,
                      group.first.sectionId,
                      group.first.fieldKey,
                    )
                  }
                  className="rounded-lg border border-border bg-muted/30 px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-muted"
                >
                  Step {stepId} · {group.count} {unit}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </nav>
  );
}
