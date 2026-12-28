"use client";

import { ANSWER_LABELS, BRAIN_QUESTIONS } from '@/lib/request-flow/answers';
import type { AnswerKey, ChosenAnswer } from '@/lib/request-flow/types';
import { cn } from '@/lib/utils';
import { Brain, Check, FileChartColumnIncreasing, MessageCircle, Wallet } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';

export interface StepDefinition {
  number: number;
  label: string;
  shortName: string;
  subtitle: string;
  icon?: React.ComponentType<{ className?: string }>;
}

export const WIZARD_STEPS: StepDefinition[] = [
  { number: 1, label: 'The Need', shortName: 'Need', subtitle: 'Role · Headcount · Route', icon: MessageCircle },
  { number: 2, label: 'Brain', shortName: 'Brain', subtitle: 'Scope · Duration · KSCR', icon: Brain },
  { number: 3, label: 'Budget', shortName: 'Budget', subtitle: 'Rate · Cost center', icon: Wallet },
  { number: 4, label: 'Review', shortName: 'Review', subtitle: 'Full brief & submit', icon: FileChartColumnIncreasing },
];

interface WizardRailProps {
  currentStep: number;
  completedSteps: Set<number>;
  onStepClick: (step: number) => void;
  answers?: Record<AnswerKey, ChosenAnswer | null>;
  durationValue?: number | null;
  durationUnit?: 'WEEK' | 'MONTH' | null;
  onSubrouteClick?: (key: AnswerKey) => void;
  budgetStatus?: {
    gradesDone?: boolean;
    fundingDone?: boolean;
  };
  summary?: {
    roleName?: string | null;
    resources?: number;
    routeName?: string | null;
    durationLabel?: string | null;
  };
}

export function WizardRail({
  currentStep,
  completedSteps,
  onStepClick,
  answers,
  durationValue,
  durationUnit,
  onSubrouteClick,
  budgetStatus,
  summary,
}: WizardRailProps) {

  const [activeSubroute, setActiveSubroute] = useState<AnswerKey | null>(null);
  const isManualScrollingRef = useRef(false);
  const manualScrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync active subroute with scroll position when on Brain step
  useEffect(() => {
    if (currentStep !== 2) return;

    let rafId: number | null = null;
    const measureScroll = () => {
      rafId = null;
      if (isManualScrollingRef.current) return;

      let nextKey: AnswerKey | null = null;
      let firstKey: AnswerKey | null = null;
      let firstTop = 0;

      for (const key of BRAIN_QUESTIONS) {
        const el = document.getElementById(`question-group-${key}`);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (firstKey === null) {
          firstKey = key;
          firstTop = rect.top;
        }
        if (rect.top <= 240 && rect.bottom > 90) {
          nextKey = key;
          break;
        }
      }

      if (!nextKey && firstKey && firstTop > 240) {
        nextKey = firstKey;
      }
      if (nextKey) {
        setActiveSubroute((prev) => (prev === nextKey ? prev : nextKey));
      }
    };

    const handleScroll = () => {
      if (isManualScrollingRef.current || rafId !== null) return;
      rafId = window.requestAnimationFrame(measureScroll);
    };

    const container = document.getElementById('main-content');
    container?.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    rafId = window.requestAnimationFrame(measureScroll);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      isManualScrollingRef.current = false;
      container?.removeEventListener('scroll', handleScroll);
      window.removeEventListener('scroll', handleScroll);
      if (manualScrollTimerRef.current) clearTimeout(manualScrollTimerRef.current);
    };
  }, [currentStep]);

  const handleSubrouteClick = (key: AnswerKey) => {
    setActiveSubroute(key);
    isManualScrollingRef.current = true;
    if (manualScrollTimerRef.current) clearTimeout(manualScrollTimerRef.current);
    manualScrollTimerRef.current = setTimeout(() => {
      isManualScrollingRef.current = false;
    }, 600);

    if (onSubrouteClick) {
      onSubrouteClick(key);
      return;
    }

    const el = document.getElementById(`question-group-${key}`);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el?.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'start' });
  };

  const isReviewDashboard = currentStep === 4;

  return (
    <aside
      className={cn(
        "w-full overflow-hidden rounded-2xl border dark:border-border dark:bg-card print:hidden",
        isReviewDashboard
          ? "lg:p-2 bg-surface border-border"
          : "lg:sticky lg:top-5 lg:w-72 lg:shrink-0  border-primary/40 bg-primary/10 lg:max-w-65.5",
      )}
    >
      <nav
        aria-label="Wizard Steps"
        className={cn("min-w-0 select-none w-full",
          isReviewDashboard
          ? "flex w-full justify-center xl:justify-start gap-x-4 items-center"
          : ""
  )}
      >

          <div className={cn(" hidden xl:flex flex-row items-center justify-between gap-2 bg-secondary lg:items-start lg:gap-1",
            isReviewDashboard
            ? " w-max h-min rounded-xl px-4 py-2 items-center"
            : "w-full rounded-t-2xl lg:flex-col py-2.5 px-4 lg:px-5 lg:py-4"
          )}>
            <h2 className={cn("font-semibold uppercase tracking-wider text-white/90 ",
              isReviewDashboard
              ? "text-xs"
              : " text-sm lg:text-lg"
            )}>
              Requisition
            </h2>
            <span className="bg-primary shrink-0 rounded-full px-2.5 py-0.5 text-primary-foreground text-xs font-medium">
              Step {currentStep} of 4
            </span>
          </div>
        <ol
          className={cn(
            "grid grid-cols-4 gap-1 p-1.5",
            isReviewDashboard ? "lg:grid-cols-4 lg:gap-2 p-2 lg:p-0" : "lg:flex lg:flex-col lg:gap-0 lg:px-5 lg:py-5",
          )}
        >
          {WIZARD_STEPS.map((step, stepIndex) => {
            const isCurrent = step.number === currentStep;
            const isCompleted = completedSteps.has(step.number);
            const isClickable = isCompleted || step.number < currentStep || isCurrent;
            const isLast = stepIndex === WIZARD_STEPS.length - 1;
            const stepSubtitle =
              step.number === 2
                ? `Scope · ${summary?.durationLabel ?? 'Duration'} · KSCR`
                : step.subtitle;
            const hasExpandedSubitems =
              !isReviewDashboard && isCurrent && (step.number === 2 || step.number === 3);

            return (
              <li
                key={step.number}
                className={cn(
                  !isReviewDashboard && "lg:flex lg:items-stretch lg:gap-3.5",
                )}
              >
                {/* Desktop vertical timeline icon + dashed connector */}
                {!isReviewDashboard && (
                  <div
                    aria-hidden="true"
                    className="hidden lg:flex w-10 shrink-0 flex-col items-center"
                  >
                    {isCurrent ? (
                      <span
                        className={cn(
                          "flex size-10 items-center justify-center rounded-full border-2 border-dashed p-1 transition-colors",
                          step.number === 1 && isCompleted ? "border-emerald-700 dark:border-emerald-500" : "border-primary",
                        )}
                      >
                        <span
                          className={cn(
                            "flex size-full items-center justify-center rounded-full shadow-xs transition-colors",
                            step.number === 1 && isCompleted
                              ? "bg-emerald-700 dark:bg-emerald-600 text-white"
                              : "bg-primary text-primary-foreground",
                          )}
                        >
                          {step.number === 1 && isCompleted ? (
                            <Check className="size-4 stroke-[2.75]" />
                          ) : step.icon ? (
                            <step.icon className="size-4" />
                          ) : (
                            step.number
                          )}
                        </span>
                      </span>
                    ) : isCompleted ? (
                      <span className="flex size-8 items-center justify-center rounded-full bg-emerald-700 dark:bg-emerald-600 text-white shadow-2xs transition-colors">
                        <Check className="size-4 stroke-[2.75]" />
                      </span>
                    ) : (
                      <span className="flex size-8 items-center justify-center rounded-full text-primary-foreground bg-primary  transition-colors">
                        {step.icon ? <step.icon className="size-4" /> : step.number}
                      </span>
                    )}

                    {!isLast && (
                      <span
                        className={cn(
                          "my-1.5 w-0 flex-1 min-h-6 border-l-2 border-dashed transition-colors",
                          isCompleted
                            ? "border-emerald-700/60 dark:border-emerald-500/50"
                            : isCurrent
                              ? "border-primary/60"
                              : "border-border",
                        )}
                      />
                    )}
                  </div>
                )}

                <div
                  className={cn(
                    "min-w-0 flex-1 bg-inherit",
                    !isReviewDashboard && !isLast && "lg:pb-5",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => isClickable && onStepClick(step.number)}
                    disabled={!isClickable}
                    aria-current={isCurrent ? 'step' : undefined}
                    aria-label={step.label}
                    className={cn(
                      "relative flex flex-col gap-y-[2px] sm:flex-row min-h-11 w-full items-center lg:items-start justify-start sm:gap-2 rounded-lg px-1 py-2 text-center text-xs transition-colors disabled:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring bg-inherit dark:bg-card",
                      isReviewDashboard
                        ? cn(
                          "lg:justify-start lg:gap-3 lg:px-3 lg:text-left lg:text-sm",
                          isCurrent
                            ? "text-secondary font-semibold"
                            : isCompleted
                              ? "text-foreground hover:bg-muted font-medium"
                              : "text-foreground cursor-not-allowed",
                        )
                        : cn(
                          "lg:min-h-8 lg:items-start lg:justify-between lg:px-0 lg:py-0.5 lg:text-left lg:text-sm",
                          isCurrent
                            ? "max-lg:bg-primary-tint text-foreground font-semibold"
                            : isCompleted
                              ? "text-foreground font-medium max-lg:hover:bg-muted lg:hover:opacity-80"
                              : "text-foreground cursor-not-allowed",
                        ),
                    )}
                  >
                    {isReviewDashboard && (
                      <span className="relative inline-flex shrink-0 bg-inherit">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "relative z-10 flex size-4 lg:size-7 items-center justify-center rounded-full text-xs font-bold transition-colors",
                            isCurrent
                              ? "bg-primary text-primary-foreground shadow-xs ring-4 ring-primary/45"
                              : isCompleted
                                ? "bg-emerald-700 dark:bg-emerald-600 text-white"
                                : "bg-muted text-foreground",
                          )}
                        >
                          {isCompleted && !isCurrent ? (
                            <Check className="size-2 lg:size-3.5 stroke-[3]" />
                          ) : step.icon ? (
                            <step.icon
                              className={cn(
                                "size-2 lg:size-3.5",
                                isCurrent ? "text-secondary" : "text-muted-foreground"
                              )}
                            />
                          ) : (
                            step.number
                          )}
                        </span>
                      </span>
                    )}

                    {isReviewDashboard && !isLast &&  (
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute z-8 right-[-40%] -translate-x-1/2 top-1/2 w-[calc(40%-2px)] sm:-translate-x-full sm:w-[calc(38%-2px)] border-t-2 border-dashed lg:w-[34%] lg:-translate-y-1/2",
                          isCompleted
                            ? "border-emerald-700/60 dark:border-emerald-500/50"
                            : "border-border",
                        )}
                      />
                    )}
                    <span className="relative z-20 truncate lg:hidden bg-inherit">{step.shortName}</span>

                    {isReviewDashboard ? (
                      <>
                        <span className="hidden min-w-0 flex-1 lg:block">
                          <span className="block truncate">{step.label}</span>
                          <span className="mt-0.5 block truncate text-xs font-normal text-foreground/75">
                            {stepSubtitle}
                          </span>
                        </span>
                        {/* {isCompleted && !isCurrent && (
                          <span className="ms-auto hidden text-[11px] font-medium text-emerald-700 dark:text-emerald-400 xl:inline">
                            Done
                          </span>
                        )} */}
                      </>
                    ) : (
                      <span className="hidden min-w-0 flex-1 lg:block">
                        <span className="flex items-center justify-between gap-2">
                          <span
                            className={cn(
                              "truncate text-sm text-foreground",
                              isCurrent || isCompleted
                                ? "font-semibold"
                                : "font-medium",
                            )}
                          >
                            {step.label}
                          </span>
                          {isCompleted && !isCurrent && (
                            <span className="shrink-0 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                              Done
                            </span>
                          )}
                        </span>
                        {!hasExpandedSubitems && (
                          <span className="mt-0.5 block truncate text-xs font-normal text-foreground/75">
                            {stepSubtitle}
                          </span>
                        )}
                      </span>
                    )}
                  </button>

                  {/* Subroutes for Brain step - listed only when Brain step is active */}
                  {isCurrent && step.number === 2 && (
                    <div
                      data-testid="brain-index"
                      aria-label="Brain questions index"
                      className="mt-2 hidden space-y-1 lg:block animate-in fade-in slide-in-from-top-1 duration-200 motion-reduce:animate-none"
                    >
                      {BRAIN_QUESTIONS.map((key, idx) => {
                        const isAnswered =
                          key === 'duration'
                            ? durationValue != null && durationUnit != null
                            : Boolean(answers?.[key]?.value);
                        const isActive = (activeSubroute ?? 'workType') === key;

                        return (
                          <button
                            key={key}
                            type="button"
                            data-testid={`brain-index-item-${key}`}
                            data-answered={isAnswered ? 'true' : 'false'}
                            onClick={() => handleSubrouteClick(key)}
                            className={cn(
                              "group flex w-full items-center justify-between gap-2 rounded-md px-1.5 py-1 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary",
                              isActive
                                ? "bg-primary/15 font-medium text-foreground"
                                : isAnswered
                                  ? "text-foreground hover:bg-muted/60"
                                  : "text-foreground/75 hover:bg-muted/60 hover:text-foreground",
                            )}
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              <span
                                className={cn(
                                  "size-1.5 rounded-full shrink-0",
                                  isAnswered
                                    ? "bg-emerald-700 dark:bg-emerald-500"
                                    : isActive
                                      ? "bg-primary"
                                      : "bg-muted-foreground/45",
                                )}
                              />
                              <span className="truncate">
                                {idx + 1}. {ANSWER_LABELS[key]}
                              </span>
                            </span>
                            {isAnswered && (
                              <span className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-emerald-700 dark:bg-emerald-600 text-white">
                                <Check className="size-2.5 stroke-[3]" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Sub-items for Budget step when active */}
                  {!isReviewDashboard && isCurrent && step.number === 3 && (
                    <ul className="mt-2 hidden space-y-1.5 lg:block animate-in fade-in slide-in-from-top-1 duration-200 motion-reduce:animate-none">
                      {[
                        { label: '1. Grades & cost', done: Boolean(budgetStatus?.gradesDone) },
                        { label: '2. Funding type', done: Boolean(budgetStatus?.fundingDone) },
                      ].map((item) => (
                        <li
                          key={item.label}
                          className="flex items-center justify-between gap-2 px-1 py-0.5 text-xs text-foreground"
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <span
                              className={cn(
                                "size-1.5 rounded-full shrink-0",
                                item.done ? "bg-emerald-700 dark:bg-emerald-500" : "bg-muted-foreground/45",
                              )}
                            />
                            <span className="truncate">{item.label}</span>
                          </span>
                          {item.done && (
                            <span className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-emerald-700 dark:bg-emerald-600 text-white">
                              <Check className="size-2.5 stroke-[3]" />
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </nav>
    </aside>
  );
}
