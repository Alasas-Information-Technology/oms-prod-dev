'use client';

import { ANSWER_LABELS } from '@/lib/request-flow/answers';
import type { DurationStop, RequestCatalog } from '@/lib/request-flow/types';
import { DurationSlider } from '../DurationSlider';

export interface DurationQuestionProps {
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
