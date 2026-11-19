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
}

export function WizardRail({
  currentStep,
  completedSteps,
  onStepClick,
  answers,
  onSubrouteClick,
}: WizardRailProps) {
  const currentStepDef = WIZARD_STEPS.find((s) => s.number === currentStep) || WIZARD_STEPS[0];
  const progressPct = Math.round(((currentStep - 1) / (WIZARD_STEPS.length - 1)) * 100);

  const [activeSubroute, setActiveSubroute] = useState<AnswerKey | null>(null);
  const isManualScrollingRef = useRef(false);
  const manualScrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync active subroute with scroll position when on Brain step
  useEffect(() => {
    if (currentStep !== 2) {
      setActiveSubroute(null);
      return;
    }

    setActiveSubroute((prev) => prev || 'workType');

    const handleScroll = () => {
      if (isManualScrollingRef.current) return;

      const questions = BRAIN_QUESTIONS.map((key) => {
        const el = document.getElementById(`question-group-${key}`);
        if (!el) return null;
        const rect = el.getBoundingClientRect();
        return { key, top: rect.top, bottom: rect.bottom };
      }).filter(Boolean) as { key: AnswerKey; top: number; bottom: number }[];

      const current = questions.find((q) => q.top <= 240 && q.bottom > 90);
      if (current) {
        setActiveSubroute(current.key);
      } else if (questions.length > 0 && questions[0].top > 240) {
        setActiveSubroute(questions[0].key);
      }
    };

    const container = document.getElementById('main-content');
    container?.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    return () => {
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
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <Card className="sticky top-5 p-2! py-4! bg-secondary shadow-lg border-white/5">
      {/* Mobile progress bar (at 390px and small viewports) */}
      <div
        className="lg:hidden w-full bg-card border-b border-border 
      py-3 px-4 sticky top-0 z-20 space-y-2"
      >
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-foreground">
            Step {currentStep} of {WIZARD_STEPS.length}: {currentStepDef.label}
          </span>
          <span className="text-muted-foreground font-mono">{progressPct}%</span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Step ${currentStep} of ${WIZARD_STEPS.length}`}
          className="w-full h-1.5 bg-muted rounded-full overflow-hidden"
        >
          <div
            className="h-full bg-primary transition-all duration-300 motion-reduce:transition-none"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Desktop Left Rail (at 1024px and wider) */}
      <nav
        aria-label="Wizard Steps"
        className={cn("hidden lg:block w-64 xl:w-72 shrink-0 space-y-2 select-none transition-all", {
          "w-40 xl:w-64": currentStep === 3,
          "w-40 xl:w-40": currentStep === 4,
        })}
      >
        <div className="text-xs font-semibold uppercase tracking-wider text-white px-3 mb-4">
          Request progress
        </div>
        <ol className="space-y-1">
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
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-lg text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring 
                    ${isCurrent
                      ? 'text-primary font-semibold hover:bg-white/5'
                      : isCompleted
                        ? 'text-white hover:bg-white/10 font-medium'
                        : 'text-muted/60 cursor-not-allowed'
                    }`}
                >
                  <span
                    className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold shrink-0 transition-colors ${isCurrent
                      ? 'bg-primary text-white shadow-xs'
                      : isCompleted
                        ? 'bg-emerald-500 text-white'
                        : 'bg-muted-foreground text-muted'
                      }`}
                  >
                    {isCompleted && !isCurrent ? (
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    ) : step?.icon ? (
                      <step.icon className="size-4" />
                    ) : (
                      step.number
                    )}
                  </span>
                  <span className="truncate">{step.label}</span>
                </button>

                {/* Subroutes for Brain step - listed only when Brain Route is active */}
                {isCurrent && step.number === 2 && (
                  <div
                    data-testid="brain-index"
                    aria-label="Brain questions index"
                    className="relative ml-7 mt-1.5 mb-2 pl-3.5 border-l-2 border-primary/30 space-y-1 animate-in fade-in slide-in-from-top-1 duration-200"
                  >
                    {BRAIN_QUESTIONS.map((key, idx) => {
                      const isOptional = key === 'area';
                      const isAnswered = Boolean(
                        answers &&
                        answers[key] !== null &&
                        answers[key] !== undefined &&
                        (answers[key]?.value !== '' || answers[key]?.label === 'No specific area')
                      );
                      const isActive = activeSubroute === key;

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
                              ? 'text-white/85 hover:text-white hover:bg-white/10'
                              : 'text-white/50 hover:text-white/80 hover:bg-white/5'
                            }`}
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className={`font-mono text-[10px] shrink-0 ${isActive ? 'text-primary font-bold' : 'text-white/40'
                                }`}
                            >
                              {idx + 1}.
                            </span>
                            <span className="truncate">
                              {ANSWER_LABELS[key]}
                            </span>
                            {isOptional && (
                              <span className="text-[9px] uppercase tracking-wider text-white/40 font-normal shrink-0">
                                (opt)
                              </span>
                            )}
                          </div>
                          {isAnswered ? (
                            <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400 shrink-0">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                          ) : (
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 transition-colors ${isActive ? 'bg-primary ring-2 ring-primary/30' : 'bg-white/20'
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
      </nav>
    </Card>
  );
}
