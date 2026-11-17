"use client";

import { Banknote, Brain, Check, Clock, FileChartColumnIncreasing, Gauge, Layers, MapPin, MessageCircle } from 'lucide-react';
import React from 'react';
import { Card } from '../ui/card';

export interface StepDefinition {
  number: number;
  label: string;
  shortName: string;
  icon?: React.ComponentType<{ className?: string }>;
}

export const WIZARD_STEPS: StepDefinition[] = [
  { number: 1, label: 'The need', shortName: 'Need', icon: MessageCircle },
  { number: 2, label: 'Brain', shortName: 'Brain', icon: Brain },
  { number: 3, label: 'Budget', shortName: 'Budget', icon: Banknote },
  { number: 4, label: 'Review', shortName: 'Review', icon: FileChartColumnIncreasing },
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
    <Card className='sticky top-5 p-2! py-4! bg-secondary'>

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
        className="hidden lg:block w-64 shrink-0 space-y-2 select-none"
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
                  className={`w-full min-h-[44px] hover:bg-primary/60 flex items-center gap-3 px-3 py-2 rounded-lg text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring 
                    ${isCurrent
                      ? 'text-primary font-semibold'
                      : isCompleted
                        ? 'text-white hover:bg-muted font-medium'
                        : 'text-muted/60 cursor-not-allowed'
                    }`}
                >
                  <span
                    className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold shrink-0 transition-colors ${isCurrent
                      ? 'bg-primary text-white'
                      : isCompleted
                        ? 'bg-emerald-500 text-white'
                        : 'bg-muted-foreground text-muted'
                      }`}
                  >
                    {isCompleted && !isCurrent ? (
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    ) : (
                      step?.icon ? <step.icon className='size-4' /> : step.number
                    )}
                  </span>
                  <span className="truncate">{step.label}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
    </Card>
  );
}
