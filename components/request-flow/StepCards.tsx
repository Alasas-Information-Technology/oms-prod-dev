"use client";

import React from 'react';
import { AlertTriangle, Sparkles } from 'lucide-react';
import type {
  AnswerKey,
  ChosenAnswer,
  ExtractSuggestion,
  RequestCatalog,
} from '@/lib/request-flow/types';
import {
  ANSWER_LABELS,
  STEP_QUESTIONS,
  optionsFor,
  optionExists,
} from '@/lib/request-flow/answers';
import { CardRadioGroup, type CardOption } from './CardRadioGroup';

interface StepCardsProps {
  stepNumber: number;
  catalog: RequestCatalog;
  answers: Record<AnswerKey, ChosenAnswer | null>;
  suggestions: Partial<Record<AnswerKey, ExtractSuggestion>>;
  onSelect: (key: AnswerKey, value: string, label: string) => void;
}

export function StepCards({
  stepNumber,
  catalog,
  answers,
  suggestions,
  onSelect,
}: StepCardsProps) {
  const keys = STEP_QUESTIONS[stepNumber] ?? [];

  return (
    <div className="space-y-8" data-testid={`step-cards-${stepNumber}`}>
      {keys.map((key) => {
        const chosen = answers[key];
        const suggestion = chosen ? null : suggestions[key];
        const suggestionValue = suggestion
          ? optionsFor(catalog, key).find((option) => option.value === suggestion.code)?.value ?? null
          : null;
        const selectedValue = chosen?.value ?? suggestionValue ?? (key === 'area' ? '' : null);
        const isOptional = key === 'area';
        const options: CardOption[] = optionsFor(catalog, key).map((option) => ({
          value: option.value,
          label: option.label,
          hint: option.hint,
          testId: `option-card-${key}-${option.value}`,
          badge:
            suggestionValue === option.value
              ? suggestedTag()
              : null,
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
          <section key={key} data-testid={`question-group-${key}`} className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-bold text-foreground sm:text-lg">
                {ANSWER_LABELS[key]}{' '}
                {isOptional ? (
                  <span className="text-xs font-normal uppercase text-muted-foreground">
                    Optional
                  </span>
                ) : (
                  <span className="text-danger">*</span>
                )}
              </h2>
            </div>

            <CardRadioGroup
              ariaLabel={ANSWER_LABELS[key]}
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
              <p className="flex items-center gap-1.5 text-xs text-danger" data-testid={`unavailable-note-${key}`}>
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>This answer is no longer in the catalog. Choose another to continue.</span>
              </p>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}

function suggestedTag() {
  return (
    <span
      data-testid="suggested-badge"
      className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary"
    >
      <Sparkles className="h-3 w-3" aria-hidden="true" />
      <span>Suggested from your description</span>
    </span>
  );
}

function unavailableTag() {
  return (
    <span
      data-testid="unavailable-badge"
      className="inline-flex items-center gap-1 rounded-full bg-danger/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-danger"
    >
      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
      <span>No longer available</span>
    </span>
  );
}
