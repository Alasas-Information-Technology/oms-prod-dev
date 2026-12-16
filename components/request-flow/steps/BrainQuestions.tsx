'use client';

import { AlertTriangle } from 'lucide-react';
import { FlagBadge } from '@/components/oms/requests/ui/FlagBadge';
import { ANSWER_LABELS, optionsFor } from '@/lib/request-flow/answers';
import type {
  AnswerKey,
  ChosenAnswer,
  DurationStop,
  JobProfileSummary,
  PresetField,
  RequestCatalog,
} from '@/lib/request-flow/types';
import { CardRadioGroup, type CardOption } from '../CardRadioGroup';
import { DurationSlider } from '../DurationSlider';
import { ProfilePreset } from '../ProfilePreset';
import {
  BrainOptionCard,
  QUESTION_CAPTION,
  QUESTION_CARD_VARIANT,
  VARIANT_GRID_CLASS,
} from './BrainOptionCard';

export interface BrainSectionConfig {
  step: number;
  title: string;
  keys: AnswerKey[];
  highlighted?: boolean;
}

/** Single source of truth for how the 7 Brain questions group into Step 2 sections. */
export const BRAIN_SECTIONS: BrainSectionConfig[] = [
  { step: 1, title: 'Work Scope & Profile Defaults', keys: ['workType', 'level', 'location'], highlighted: true },
  { step: 2, title: 'Timing & Schedule', keys: ['speed', 'hours'] },
  { step: 3, title: 'Context & Engagement Period', keys: ['situation', 'duration'] },
];

export function isQuestionAnswered(
  key: AnswerKey,
  answers: Record<AnswerKey, ChosenAnswer | null>,
  durationValue: number | null,
  durationUnit: 'WEEK' | 'MONTH' | null,
): boolean {
  if (key === 'duration') return durationValue != null && durationUnit != null;
  return Boolean(answers[key]?.value);
}

interface ChoiceQuestionProps {
  questionKey: AnswerKey;
  catalog: RequestCatalog;
  chosen: ChosenAnswer | null;
  profile?: JobProfileSummary | null;
  resetting?: boolean;
  onSelect: (key: AnswerKey, value: string, label: string) => void;
  onReset?: (field: PresetField) => void;
}

/** Renders one Brain radio-card question, including search, preset badge, and missing-option fallback. */
export function ChoiceQuestion({
  questionKey,
  catalog,
  chosen,
  profile,
  resetting,
  onSelect,
  onReset,
}: ChoiceQuestionProps) {
  const options: CardOption[] = optionsFor(catalog, questionKey).map((option) => ({
    value: option.value,
    label: option.label,
    hint: option.hint,
    testId: `option-card-${questionKey}-${option.value}`,
    badge: null,
  }));

  const isMissingFromCatalog = Boolean(chosen && !options.some((option) => option.value === chosen.value));
  if (chosen && isMissingFromCatalog) {
    options.push({
      value: chosen.value,
      label: chosen.label,
      hint: null,
      testId: `option-card-${questionKey}-unavailable`,
      badge: (
        <span data-testid="unavailable-badge">
          <FlagBadge
            text="Unavailable"
            variant="danger"
            icon={<AlertTriangle className="size-3" aria-hidden="true" />}
            className="gap-1 px-2 text-[10px] font-semibold uppercase tracking-wide"
          />
        </span>
      ),
    });
  }

  const variant = QUESTION_CARD_VARIANT[questionKey] ?? 'scope';
  const caption = QUESTION_CAPTION[questionKey];
  const searchable = questionKey === 'level' || questionKey === 'workType' || questionKey === 'location';

  return (
    <section
      id={`question-group-${questionKey}`}
      data-testid={`question-group-${questionKey}`}
      className="space-y-3 pt-1 scroll-mt-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
            <span>{ANSWER_LABELS[questionKey]}</span>
            <span className="text-destructive">*</span>
          </h3>
          {questionKey === 'level' && (
            <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
              {options.length} available
            </span>
          )}
        </div>
        {questionKey === 'level' || questionKey === 'location' ? (
          <ProfilePreset
            profile={profile}
            onReset={onReset}
            resetting={resetting}
            field={questionKey === 'level' ? 'LEVEL' : 'LOCATION'}
          />
        ) : caption ? (
          <span className="text-xs text-muted-foreground">{caption}</span>
        ) : null}
      </div>

      <div className="relative">
        {variant === 'timeline' && options.length > 1 && (
          <div
            aria-hidden="true"
            className="pointer-events-none hidden lg:block absolute left-14 right-14 top-7 border-t-2 border-dashed border-border"
          />
        )}
        <CardRadioGroup
          ariaLabel={ANSWER_LABELS[questionKey]}
          options={options}
          selected={chosen?.value ?? null}
          idPrefix={`answer-${questionKey}`}
          testId={`radiogroup-${questionKey}`}
          browseCatalog={searchable}
          searchLayout="minimal"
          gridClassName={VARIANT_GRID_CLASS[variant]}
          onSelect={(value) => {
            const picked = options.find((item) => item.value === value);
            onSelect(questionKey, value, picked?.label ?? value);
          }}
          renderOption={(option, state) => (
            <BrainOptionCard
              key={option.value || 'none'}
              questionKey={questionKey}
              option={option}
              index={state.index}
              selected={state.selected}
              disabled={state.disabled}
              variant={variant}
              buttonProps={state.buttonProps}
            />
          )}
        />
      </div>

      {isMissingFromCatalog && (
        <p
          className="flex items-center gap-1.5 text-xs text-destructive"
          data-testid={`unavailable-note-${questionKey}`}
        >
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>This answer is no longer in the catalog. Choose another to continue.</span>
        </p>
      )}
    </section>
  );
}

interface DurationQuestionProps {
  catalog: RequestCatalog;
  durationValue: number | null;
  durationUnit: 'WEEK' | 'MONTH' | null;
  durationResetNotice?: string | null;
  durationIssue?: string;
  durationSuggestion?: (DurationStop & { note?: string | null }) | null;
  onDurationChange: (stop: DurationStop) => void;
}

/** Renders the engagement duration slider, suggestion shortcut, and week-duration notice. */
export function DurationQuestion({
  catalog,
  durationValue,
  durationUnit,
  durationResetNotice,
  durationIssue,
  durationSuggestion,
  onDurationChange,
}: DurationQuestionProps) {
  const suggestedStop = durationSuggestion
    ? catalog.durationStops?.find(
      (item) => item.unit === durationSuggestion.unit && item.value === durationSuggestion.value,
    ) ?? null
    : null;

  return (
    <section
      id="question-group-duration"
      data-testid="question-group-duration"
      className="space-y-3 pt-1 scroll-mt-6"
    >
      <div>
        <h3 className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-foreground">
          <span>{ANSWER_LABELS.duration}</span>
          <span className="text-destructive">*</span>
        </h3>
        <p className="text-xs text-muted-foreground">
          Select a committed term from your available range.
        </p>
      </div>

      {durationUnit === 'WEEK' && durationValue != null && (
        <p role="status" className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          Current engagement period: {durationValue} {durationValue === 1 ? 'week' : 'weeks'}. Pick a monthly period below to change it.
        </p>
      )}
      {durationResetNotice && (
        <p role="status" className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          {durationResetNotice}
        </p>
      )}
      {durationIssue && <p role="status" className="text-sm text-destructive">{durationIssue}</p>}

      {durationSuggestion && suggestedStop && durationValue == null && (
        <button
          type="button"
          className="min-h-11 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted"
          onClick={() => onDurationChange(suggestedStop)}
        >
          Use suggested {durationSuggestion.label}
          {durationSuggestion.note ? ` · ${durationSuggestion.note}` : ''}
        </button>
      )}

      <DurationSlider
        stops={catalog.durationStops ?? []}
        value={durationUnit === 'MONTH' ? durationValue : null}
        onChange={onDurationChange}
      />
    </section>
  );
}
