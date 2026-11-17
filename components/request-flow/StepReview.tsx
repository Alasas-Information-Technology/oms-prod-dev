"use client";

import React from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Edit2, Sparkles } from 'lucide-react';
import type {
  AnswerKey,
  ChosenAnswer,
  RequestCatalog,
  ValidationItem,
} from '@/lib/request-flow/types';
import { ANSWER_LABELS, optionsFor, optionExists } from '@/lib/request-flow/answers';

interface StepReviewProps {
  catalog: RequestCatalog;
  answers: Record<AnswerKey, ChosenAnswer | null>;
  briefText: string;
  advisorName: string;
  items: ValidationItem[];
  loading: boolean;
  hasUnavailable: boolean;
  onEditStep: (step: number) => void;
  onGetAdvice: () => void;
  advicePendingSave: boolean;
}

interface SummaryCard {
  key: string;
  title: string;
  step: number;
  lines: Array<{ label: string | null; value: string; unavailable: boolean }>;
}

function valueLine(
  catalog: RequestCatalog,
  answers: Record<AnswerKey, ChosenAnswer | null>,
  key: AnswerKey,
): { label: string | null; value: string; unavailable: boolean } {
  const chosen = answers[key];
  if (!chosen) {
    return { label: ANSWER_LABELS[key], value: 'Not answered', unavailable: false };
  }
  const exists = optionExists(catalog, key, chosen.value);
  return {
    label: ANSWER_LABELS[key],
    value: exists ? chosen.label : `${chosen.label} (no longer available)`,
    unavailable: !exists,
  };
}

function buildCards(
  catalog: RequestCatalog,
  answers: Record<AnswerKey, ChosenAnswer | null>,
): SummaryCard[] {
  return [
    {
      key: 'theWork',
      title: 'The work',
      step: 2,
      lines: [
        valueLine(catalog, answers, 'workType'),
        valueLine(catalog, answers, 'level'),
        valueLine(catalog, answers, 'area'),
      ],
    },
    {
      key: 'whereWhen',
      title: 'Where and when',
      step: 2,
      lines: [
        valueLine(catalog, answers, 'location'),
        valueLine(catalog, answers, 'speed'),
        valueLine(catalog, answers, 'hours'),
        valueLine(catalog, answers, 'situation'),
        valueLine(catalog, answers, 'duration'),
      ],
    },
    {
      key: 'budget',
      title: 'Budget',
      step: 3,
      lines: [
        valueLine(catalog, answers, 'costBasis'),
        { label: 'Funding type', value: 'OPEX', unavailable: false },
        { label: 'Grades', value: 'G1 x 2', unavailable: false },
        { label: 'Covered', value: 'Yes', unavailable: false },
      ],
    },
  ];
}

export function StepReview({
  catalog,
  answers,
  briefText,
  advisorName,
  items,
  loading,
  hasUnavailable,
  onEditStep,
  onGetAdvice,
  advicePendingSave,
}: StepReviewProps) {
  const cards = buildCards(catalog, answers);
  const valid = items.length === 0 && !hasUnavailable && !loading;

  return (
    <div className="space-y-8" data-testid="step-review-container">
      <section className="space-y-3 rounded-xl border border-border bg-card p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Your request brief</span>
          </div>
          <button
            type="button"
            data-testid="edit-brief-link"
            onClick={() => onEditStep(1)}
            className="inline-flex min-h-[44px] items-center gap-1 rounded text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Edit2 className="h-3 w-3" aria-hidden="true" />
            <span>Edit need</span>
          </button>
        </div>
        {loading ? (
          <p className="text-sm text-muted-foreground" role="status">
            Checking your request…
          </p>
        ) : (
          <p
            data-testid="brief-text-display"
            className="text-sm leading-relaxed text-foreground sm:text-base"
          >
            {briefText}
          </p>
        )}
      </section>

      {items.length > 0 || hasUnavailable ? (
        <section
          data-testid="missing-items-box"
          className="space-y-2 rounded-xl border border-danger/30 bg-danger/5 p-4"
        >
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-danger">
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            <span>Still needed before advice</span>
          </div>
          <ul className="space-y-1.5">
            {items.map((item, index) => (
              <li
                key={`${item.question}-${index}`}
                data-testid={`missing-item-${item.step}`}
                className="flex flex-wrap items-center justify-between gap-2 text-xs text-danger"
              >
                <span>{item.message}</span>
                <button
                  type="button"
                  data-testid={`jump-to-step-${item.step}`}
                  onClick={() => onEditStep(item.step)}
                  className="min-h-[44px] font-semibold underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Go to step {item.step}
                </button>
              </li>
            ))}
            {hasUnavailable ? (
              <li className="flex flex-wrap items-center justify-between gap-2 text-xs text-danger">
                <span>One answer is no longer available. Choose another.</span>
                <button
                  type="button"
                  data-testid="jump-to-unavailable"
                  onClick={() => onEditStep(2)}
                  className="min-h-[44px] font-semibold underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Review the answers
                </button>
              </li>
            ) : null}
          </ul>
        </section>
      ) : null}

      <div className="space-y-3">
        <h2 className="text-base font-bold text-foreground">Summary</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {cards.map((card) => (
            <section
              key={card.key}
              data-testid={`summary-card-${card.key}`}
              className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {card.title}
                  </h3>
                  <button
                    type="button"
                    data-testid={`edit-step-${card.step}`}
                    onClick={() => onEditStep(card.step)}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Edit2 className="h-3 w-3" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                </div>
                <dl className="space-y-1 text-sm">
                  {card.lines.map((line) => (
                    <div key={`${card.key}-${line.label}`} className="flex flex-wrap gap-x-2">
                      {line.label ? (
                        <dt className="text-muted-foreground">{line.label}:</dt>
                      ) : null}
                      <dd
                        className={line.unavailable ? 'font-medium text-danger' : 'font-medium text-foreground'}
                      >
                        {line.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>
          ))}
        </div>
      </div>

      <div className="flex flex-col justify-between gap-4 border-t border-border pt-4 sm:flex-row sm:items-center">
        <p className="max-w-md text-xs text-muted-foreground">
          {valid
            ? `${advisorName} will compare these details with the seven routes.`
            : 'Answer the required questions to request advice.'}
        </p>
        <button
          type="button"
          data-testid="get-advice-button"
          disabled={!valid || advicePendingSave}
          onClick={onGetAdvice}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-primary px-8 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {valid ? (
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          )}
          <span>Get {advisorName} advice</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
