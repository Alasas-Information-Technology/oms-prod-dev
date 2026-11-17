"use client";

import React from 'react';
import { AlertTriangle, Check } from 'lucide-react';
import type {
  AnswerKey,
  ChosenAnswer,
  RequestCatalog,
} from '@/lib/request-flow/types';
import {
  ANSWER_LABELS,
  BRAIN_QUESTIONS,
  BRAIN_REQUIRED_QUESTIONS,
  optionsFor,
  optionExists,
} from '@/lib/request-flow/answers';
import { CardRadioGroup, type CardOption } from './CardRadioGroup';
import { Card } from '../ui/card';

interface StepCardsProps {
  presentation?: 'worksheet';
  stepNumber: number;
  catalog: RequestCatalog;
  answers: Record<AnswerKey, ChosenAnswer | null>;
  onSelect: (key: AnswerKey, value: string, label: string) => void;
}

export function StepCards({
  presentation,
  stepNumber,
  catalog,
  answers,
  onSelect,
}: StepCardsProps) {
  // Step 2 is the Brain step with the 8 questions
  const keys = stepNumber === 2 ? BRAIN_QUESTIONS : [];

  const answeredRequiredCount = BRAIN_REQUIRED_QUESTIONS.filter(
    (k) => answers[k] !== null && answers[k]?.value !== '',
  ).length;

  return (
    <Card data-worksheet-section={presentation} className="p-4 sm:p-6 space-y-6">
      {/* Top Question Index for Brain Step (Spec 15.2a) */}
      {stepNumber === 2 && (
        <div className="border-b border-border pb-4 space-y-2">
          {/* Mobile counter: e.g. "5 of 7 answered" */}
          <div
            data-testid="brain-mobile-progress"
            className="sm:hidden text-xs font-semibold text-muted-foreground"
          >
            <span className="text-foreground">{answeredRequiredCount}</span> of {BRAIN_REQUIRED_QUESTIONS.length} required answered
          </div>

          {/* Desktop horizontal jump index */}
          <nav
            aria-label="Brain questions index"
            data-testid="brain-index"
            className={presentation ? "flex flex-wrap items-center gap-x-4" : "hidden sm:flex flex-wrap items-center gap-2"}
          >
            {keys.map((key, idx) => {
              const isOptional = key === 'area';
              const isAnswered = answers[key] !== null && answers[key]?.value !== '';

              return (
                <button
                  key={key}
                  type="button"
                  data-testid={`brain-index-item-${key}`}
                  data-answered={isAnswered ? 'true' : 'false'}
                  onClick={() => {
                    const el = document.getElementById(`question-group-${key}`);
                    el?.scrollIntoView({ behavior: presentation ? 'instant' : 'smooth', block: 'start' });
                    if (presentation) el?.querySelector<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: true });
                  }}
                  className={presentation ? "inline-flex min-h-[44px] items-center gap-1.5 border-b border-border text-left text-xs hover:text-primary focus-visible:ring-2 focus-visible:ring-ring" : `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors min-h-[36px] ${
                    isAnswered
                      ? 'bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  }`}
                >
                  <span className="font-mono text-[10px] text-muted-foreground">{idx + 1}.</span>
                  <span>{ANSWER_LABELS[key]}</span>
                  {isOptional && (
                    <span className="text-[10px] uppercase opacity-70">(opt)</span>
                  )}
                  {isAnswered && (
                    <Check className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      )}

      <div className="space-y-10" data-testid={`step-cards-${stepNumber}`}>
        {keys.map((key) => {
          const chosen = answers[key];
          const selectedValue = chosen?.value ?? (key === 'area' ? '' : null);
          const isOptional = key === 'area';
          const options: CardOption[] = optionsFor(catalog, key).map((option) => ({
            value: option.value,
            label: option.label,
            hint: option.hint,
            testId: `option-card-${key}-${option.value}`,
            badge: null, // Spec 15.7: No suggestions inside form cards
          }));

          if (key === 'area') {
            options.push({
              value: '',
              label: 'No specific area',
              hint: null,
              testId: 'option-card-area-none',
            });
          }

          if (chosen && !optionExists(catalog, key, chosen.value)) {
            options.push({
              value: chosen.value,
              label: chosen.label,
              hint: null,
              testId: `option-card-${key}-unavailable`,
              badge: unavailableTag(),
            });
          }

          return (
            <section
              key={key}
              id={`question-group-${key}`}
              data-testid={`question-group-${key}`}
              className={presentation ? "space-y-3 border-t border-border pt-5" : "space-y-3 pt-2"}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-bold text-foreground sm:text-lg">
                  {ANSWER_LABELS[key]}{' '}
                  {isOptional ? (
                    <span className="text-xs font-normal uppercase text-muted-foreground">
                      (Optional)
                    </span>
                  ) : (
                    <span className="text-destructive">*</span>
                  )}
                </h2>
              </div>

              <CardRadioGroup
                ariaLabel={ANSWER_LABELS[key]}
                layout={presentation ? (
                  key === 'level' ? 'ladder'
                    : key === 'area' || key === 'location' ? 'index'
                    : key === 'hours' && options.length <= 4 && options.every(({ label }) => label.length <= 20) ? 'segments'
                    : (key === 'speed' || key === 'duration') &&
                      options.length > 1 && options.length <= 5 &&
                      options.every(({ label }) => label.length <= 24 && /\b(?:day|week|month|year)s?\b|immediate/i.test(label)) ? 'track'
                    : 'list'
                ) : undefined}
                options={options}
                selected={selectedValue}
                onSelect={(value) => {
                  const option = options.find((item) => item.value === value);
                  onSelect(key, value, option?.label ?? value);
                }}
                idPrefix={`answer-${key}`}
                testId={`radiogroup-${key}`}
              />

              {chosen && !optionExists(catalog, key, chosen.value) ? (
                <p
                  className="flex items-center gap-1.5 text-xs text-destructive"
                  data-testid={`unavailable-note-${key}`}
                >
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>This answer is no longer in the catalog. Choose another to continue.</span>
                </p>
              ) : null}
            </section>
          );
        })}
      </div>
    </Card>
  );
}

function unavailableTag() {
  return (
    <span
      data-testid="unavailable-badge"
      className="inline-flex items-center gap-1 rounded-full bg-destructive/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-destructive"
    >
      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
      <span>No longer available</span>
    </span>
  );
}
