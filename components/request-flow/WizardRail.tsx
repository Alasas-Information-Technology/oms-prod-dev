"use client";

import { ANSWER_LABELS, BRAIN_QUESTIONS } from '@/lib/request-flow/answers';
import type { AnswerKey, ChosenAnswer } from '@/lib/request-flow/types';
import { cn } from '@/lib/utils';
import { Banknote, Brain, Check, FileChartColumnIncreasing, MessageCircle } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { Card } from '../ui/card';

export interface StepDefinition {
  number: number;
  label: string;
  shortName: string;
  icon?: React.ComponentType<{ className?: string }>;
}

export const WIZARD_STEPS: StepDefinition[] = [
  { number: 1, label: 'The Need', shortName: 'Need', icon: MessageCircle },
  { number: 2, label: 'Brain', shortName: 'Brain', icon: Brain },
  { number: 3, label: 'Budget', shortName: 'Budget', icon: Banknote },
  { number: 4, label: 'Review', shortName: 'Review', icon: FileChartColumnIncreasing },
];

interface WizardRailProps {
  currentStep: number;
  completedSteps: Set<number>;
  onStepClick: (step: number) => void;
  answers?: Record<AnswerKey, ChosenAnswer | null>;
  onSubrouteClick?: (key: AnswerKey) => void;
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
  onSubrouteClick,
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
  const hasSnapshot = Boolean(summary?.roleName || summary?.routeName || summary?.durationLabel);

  return (
    <Card
      className={cn(
        "w-full gap-0 border-border bg-card p-1 lg:border-white/5 lg:bg-secondary lg:p-2",
        isReviewDashboard
          ? "lg:px-3 lg:py-2.5"
          : "lg:sticky lg:top-5 lg:w-auto lg:py-4",
      )}
    >
      <nav
        aria-label="Wizard Steps"
        className={cn(
          "min-w-0 select-none",
          isReviewDashboard ? "w-full" : "lg:w-64 lg:space-y-2 xl:w-72",
        )}
      >
        {!isReviewDashboard && (
          <h2 className="mb-3 hidden px-3 text-xs font-semibold uppercase tracking-wider text-white/90 lg:block">
            Request progress
          </h2>
        )}
        <ol
          className={cn(
            "grid grid-cols-4 gap-1",
            isReviewDashboard ? "lg:grid-cols-4 lg:gap-2" : "lg:block lg:space-y-1",
          )}
        >
          {WIZARD_STEPS.map((step) => {
            const isCurrent = step.number === currentStep;
            const isCompleted = completedSteps.has(step.number);
            const isClickable = isCompleted || step.number < currentStep || isCurrent;

            return (
              <li key={step.number}>
                <button
                  type="button"
                  onClick={() => isClickable && onStepClick(step.number)}
                  disabled={!isClickable}
                  aria-current={isCurrent ? 'step' : undefined}
                  aria-label={step.label}
                  className={cn(
                    "flex min-h-11 w-full items-center justify-center gap-2 rounded-lg px-1 py-2 text-center text-xs transition-colors lg:justify-start lg:gap-3 lg:px-3 lg:text-left lg:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isCurrent
                      ? "bg-primary-tint text-foreground font-semibold lg:bg-white/12 lg:text-white lg:ring-1 lg:ring-primary/50 lg:hover:bg-white/15"
                      : isCompleted
                        ? "text-foreground hover:bg-muted font-medium lg:text-white lg:hover:bg-white/10"
                        : "text-muted-foreground cursor-not-allowed lg:text-white/60",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold shrink-0 transition-colors",
                      isCurrent
                        ? "bg-primary text-[#1A1F3D] shadow-xs"
                        : isCompleted
                          ? "bg-emerald-500 text-white"
                          : "bg-white/15 text-white/75",
                    )}
                  >
                    {isCompleted && !isCurrent ? (
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    ) : step?.icon ? (
                      <step.icon className="size-3.5" />
                    ) : (
                      step.number
                    )}
                  </span>
                  <span className="lg:hidden">{step.shortName}</span>
                  <span className="hidden truncate lg:inline">{step.label}</span>
                  {isReviewDashboard && isCompleted && !isCurrent && (
                    <span className="ms-auto hidden text-[11px] font-medium text-emerald-300 xl:inline">Done</span>
                  )}
                </button>

                {/* Subroutes for Brain step - listed only when Brain Route is active */}
                {isCurrent && step.number === 2 && (
                  <div
                    data-testid="brain-index"
                    aria-label="Brain questions index"
                    className="relative ml-7 mt-1.5 mb-2 pl-3.5 border-l-2 border-primary/30 space-y-1 hidden lg:block animate-in fade-in slide-in-from-top-1 duration-200"
                  >
                    {BRAIN_QUESTIONS.map((key, idx) => {
                      const isOptional = false;
                      const isAnswered = Boolean(
                        answers &&
                        answers[key] !== null &&
                        answers[key] !== undefined &&
                        answers[key]?.value !== ''
                      );
                      const isActive = (activeSubroute ?? 'workType') === key;

                      return (
                        <button
                          key={key}
                          type="button"
                          data-testid={`brain-index-item-${key}`}
                          data-answered={isAnswered ? 'true' : 'false'}
                          onClick={() => handleSubrouteClick(key)}
                          className={`group w-full flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-md text-xs text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary ${isActive
                            ? 'bg-primary/20 text-white font-medium shadow-xs'
                            : isAnswered
                              ? 'text-white/90 hover:text-white hover:bg-white/10'
                              : 'text-white/70 hover:text-white hover:bg-white/5'
                            }`}
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className={`font-mono text-[10px] shrink-0 ${isActive ? 'text-primary-light font-bold' : 'text-white/60'
                                }`}
                            >
                              {idx + 1}.
                            </span>
                            <span className="truncate">
                              {ANSWER_LABELS[key]}
                            </span>
                            {isOptional && (
                              <span className="text-[9px] uppercase tracking-wider text-white/60 font-normal shrink-0">
                                (opt)
                              </span>
                            )}
                          </div>
                          {isAnswered ? (
                            <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-300 shrink-0">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                          ) : (
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 transition-colors ${isActive ? 'bg-primary ring-2 ring-primary/30' : 'bg-white/25'
                                }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </li>
            );
          })}
        </ol>

        {!isReviewDashboard && hasSnapshot && (
          <dl className="mt-4 hidden space-y-2 border-t border-white/10 px-3 pt-3 text-xs text-white/85 lg:block">
            {summary?.roleName && (
              <div className="min-w-0">
                <dt className="text-white/65">Role</dt>
                <dd className="truncate font-semibold text-white">{summary.roleName}</dd>
              </div>
            )}
            <div className="flex items-center justify-between gap-2">
              {summary?.resources != null && (
                <div>
                  <dt className="text-white/65">Headcount</dt>
                  <dd className="font-semibold tabular-nums text-white">{summary.resources}</dd>
                </div>
              )}
              {summary?.durationLabel && (
                <div className="text-right">
                  <dt className="text-white/65">Period</dt>
                  <dd className="font-semibold tabular-nums text-white">{summary.durationLabel}</dd>
                </div>
              )}
            </div>
            {summary?.routeName && (
              <div className="min-w-0">
                <dt className="text-white/65">Route</dt>
                <dd className="truncate font-medium text-white">{summary.routeName}</dd>
              </div>
            )}
          </dl>
        )}
      </nav>
    </Card>
  );
}
