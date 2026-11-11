"use client";

import React, { useRef } from 'react';
import { RequestQuestion, FactorOption } from '@/lib/request-flow/types';
import { AlertTriangle, Sparkles, Check } from 'lucide-react';

interface SelectedAnswer {
  optionCode: string;
  source: 'USER' | 'EXTRACTED';
}

interface StepCardsProps {
  stepNumber: number;
  questions: RequestQuestion[];
  answers: Record<string, SelectedAnswer | undefined>;
  onSelectOption: (factorCode: string, optionCode: string) => void;
}

export function StepCards({
  stepNumber,
  questions,
  answers,
  onSelectOption,
}: StepCardsProps) {
  // Map step to relevant factor codes
  const stepFactorCodes: Record<number, string[]> = {
    2: ['BRAIN_TYPE', 'BRAIN_LEVEL', 'BRAIN_AREA'],
    3: ['LOCATION'],
    4: ['SPEED'],
    5: ['HOURS'],
    6: ['SITUATION', 'DURATION'],
    7: ['COST'],
  };

  const targetCodes = stepFactorCodes[stepNumber] || [];
  const stepQuestions = questions.filter((q) => targetCodes.includes(q.factorCode));

  // Sort questions to maintain standard order
  stepQuestions.sort(
    (a, b) => targetCodes.indexOf(a.factorCode) - targetCodes.indexOf(b.factorCode),
  );

  return (
    <div className="space-y-8" data-testid={`step-cards-${stepNumber}`}>
      {stepQuestions.map((q) => {
        const selected = answers[q.factorCode];
        const isOptional = q.factorCode === 'BRAIN_AREA';

        return (
          <div
            key={q.factorCode}
            data-testid={`question-group-${q.factorCode}`}
            className="space-y-3"
          >
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <h2 className="text-base sm:text-lg font-bold text-foreground">
                  {q.factorName} {!isOptional && <span className="text-danger">*</span>}
                </h2>
                {isOptional && (
                  <span className="text-xs text-muted-foreground uppercase font-medium">
                    Optional
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">{q.promptText}</p>
            </div>

            <div
              role="radiogroup"
              aria-label={q.factorName}
              data-testid={`radiogroup-${q.factorCode}`}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              {q.options.map((opt, idx) => {
                const isSelected = selected?.optionCode === opt.optionCode;
                const isExtracted = isSelected && selected?.source === 'EXTRACTED';
                const isDeactivated = !opt.isActive;

                return (
                  <button
                    key={opt.optionCode}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    data-testid={`option-card-${q.factorCode}-${opt.optionCode}`}
                    onClick={() => {
                      if (!isDeactivated) {
                        onSelectOption(q.factorCode, opt.optionCode);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                        e.preventDefault();
                        const nextIdx = (idx + 1) % q.options.length;
                        onSelectOption(q.factorCode, q.options[nextIdx].optionCode);
                      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                        e.preventDefault();
                        const prevIdx = (idx - 1 + q.options.length) % q.options.length;
                        onSelectOption(q.factorCode, q.options[prevIdx].optionCode);
                      }
                    }}
                    disabled={isDeactivated}
                    className={`min-h-[44px] p-4 rounded-xl border text-left transition-all relative flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      isDeactivated
                        ? 'border-border/60 bg-muted/40 opacity-75 cursor-not-allowed'
                        : isSelected
                        ? 'border-primary bg-primary/10 ring-1 ring-primary'
                        : 'border-border bg-card hover:bg-muted/50'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-foreground">
                          {opt.optionLabel}
                        </span>

                        {/* Extracted tag or Deactivated badge */}
                        {isExtracted ? (
                          <span
                            data-testid={`extracted-badge-${q.factorCode}`}
                            className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-wide uppercase px-2 py-0.5 rounded-full bg-primary/15 text-primary"
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>Suggested from your description</span>
                          </span>
                        ) : isDeactivated ? (
                          <span
                            data-testid={`deactivated-badge-${q.factorCode}`}
                            className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-danger/15 text-danger"
                          >
                            <AlertTriangle className="w-3 h-3" />
                            <span>No longer available</span>
                          </span>
                        ) : isSelected ? (
                          <span className="w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </span>
                        ) : null}
                      </div>

                      {opt.hint && (
                        <p className="text-xs text-muted-foreground leading-normal">
                          {opt.hint}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

