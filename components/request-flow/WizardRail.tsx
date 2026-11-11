"use client";

import React from 'react';
import { Check } from 'lucide-react';

export interface StepDefinition {
  number: number;
  label: string;
  shortName: string;
}

export const WIZARD_STEPS: StepDefinition[] = [
  { number: 1, label: 'The need', shortName: 'Need' },
  { number: 2, label: 'Scope', shortName: 'Scope' },
  { number: 3, label: 'Location', shortName: 'Location' },
  { number: 4, label: 'Speed', shortName: 'Speed' },
  { number: 5, label: 'Working hours', shortName: 'Hours' },
  { number: 6, label: 'Situation', shortName: 'Situation' },
  { number: 7, label: 'Cost', shortName: 'Cost' },
  { number: 8, label: 'Review', shortName: 'Review' },
];

interface WizardRailProps {
  currentStep: number;
  completedSteps: Set<number>;
  onStepClick: (step: number) => void;
}

export function WizardRail({ currentStep, completedSteps, onStepClick }: WizardRailProps) {
  const currentStepDef = WIZARD_STEPS.find((s) => s.number === currentStep) || WIZARD_STEPS[0];
  const progressPct = Math.round(((currentStep - 1) / (WIZARD_STEPS.length - 1)) * 100);

  return (
    <>
      {/* Mobile progress bar (at 390px and small viewports) */}
      <div className="lg:hidden w-full bg-card border-b border-border py-3 px-4 sticky top-0 z-20 space-y-2">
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
        className="hidden lg:block w-64 shrink-0 pr-6 border-r border-border space-y-2 select-none"
      >
        <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-3 mb-4">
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
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-lg text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    isCurrent
                      ? 'bg-primary/10 text-primary font-semibold'
                      : isCompleted
                      ? 'text-foreground hover:bg-muted font-medium'
                      : 'text-muted-foreground/60 cursor-not-allowed'
                  }`}
                >
                  <span
                    className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold shrink-0 transition-colors ${
                      isCurrent
                        ? 'bg-primary text-primary-foreground'
                        : isCompleted
                        ? 'bg-primary/20 text-primary'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {isCompleted && !isCurrent ? (
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    ) : (
                      step.number
                    )}
                  </span>
                  <span className="truncate">{step.label}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}

