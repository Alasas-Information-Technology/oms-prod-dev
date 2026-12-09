"use client";

import { AlertTriangle, Brain, BriefcaseBusiness, CalendarClock, Clock3, Layers3, LayoutGrid, MapPin, Timer, Workflow } from 'lucide-react';
import type {
  AnswerKey,
  ChosenAnswer,
  DurationStop,
  RequestCatalog,
} from '@/lib/request-flow/types';
import { DurationSlider } from './DurationSlider';
import {
  ANSWER_LABELS,
  BRAIN_QUESTIONS,
  BRAIN_REQUIRED_QUESTIONS,
  optionsFor,
  optionExists,
} from '@/lib/request-flow/answers';
import { FlagBadge } from "@/components/oms/requests/ui/FlagBadge";
import { CardRadioGroup, type CardOption } from './CardRadioGroup';
import styles from './RequestEditor.module.css';
import { Card, CardHeader } from '../ui/card';

const questionIcons = {
  workType: BriefcaseBusiness,
  level: Layers3,
  area: LayoutGrid,
  location: MapPin,
  speed: Timer,
  hours: Clock3,
  situation: Workflow,
  duration: CalendarClock,
  costBasis: BriefcaseBusiness,
};

import { ProfilePreset, type ProfilePresetProps } from './ProfilePreset';

interface StepCardsProps extends ProfilePresetProps {
  editDesign?: boolean;
  stepNumber: number;
  catalog: RequestCatalog;
  answers: Record<AnswerKey, ChosenAnswer | null>;
  durationValue: number | null;
  durationUnit: 'WEEK' | 'MONTH' | null;
  durationResetNotice?: string | null;
  durationIssue?: string;
  durationSuggestion?: (DurationStop & { note?: string | null }) | null;
  scoringPanel?: React.ReactNode;
  validationIssues?: { question: string; message: string }[];
  onSelect: (key: AnswerKey, value: string, label: string) => void;
  onDurationChange: (stop: DurationStop) => void;
}

export function StepCards({
  editDesign,
  stepNumber,
  catalog,
  answers,
  durationValue,
  durationUnit,
  durationResetNotice,
  durationIssue,
  durationSuggestion,
  scoringPanel,
  validationIssues = [],
  profile,
  onReset,
  resetting,
  onSelect,
  onDurationChange,
}: StepCardsProps) {
  // Step 2 is the Brain step with the 7 questions
  const keys = stepNumber === 2 ? BRAIN_QUESTIONS : [];

  const answeredRequiredCount = BRAIN_REQUIRED_QUESTIONS.filter((k) =>
    k === 'duration'
      ? durationValue != null && durationUnit != null
      : answers[k] !== null && answers[k]?.value !== '',
  ).length;

  return (
    <Card className="p-4 sm:p-6 space-y-6">
      <CardHeader className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4 px-0 pt-0">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
            <Brain className="size-5" aria-hidden="true" />
          </div>
          <div>
            <h1 data-wizard-step-heading tabIndex={-1} className="text-xl font-semibold tracking-tight text-foreground">
              The Brain
            </h1>
            <p className="text-sm text-muted-foreground">Answer a few questions about what you need.</p>
          </div>
        </div>
        {stepNumber === 2 && (
          <div
            data-testid="brain-mobile-progress"
            className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs font-semibold text-muted-foreground"
          >
            <span>
              <span className="text-foreground tabular-nums">{answeredRequiredCount}</span> of {BRAIN_REQUIRED_QUESTIONS.length} required answered
            </span>
            <div className="h-2 w-20 overflow-hidden rounded-full bg-border" aria-hidden="true">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-200"
                style={{ width: `${(answeredRequiredCount / Math.max(1, BRAIN_REQUIRED_QUESTIONS.length)) * 100}%` }}
              />
            </div>
          </div>
        )}
      </CardHeader>

      <div className="space-y-10" data-testid={`step-cards-${stepNumber}`}>
        {keys.map((key) => {
          const QuestionIcon = questionIcons[key];
          if (key === 'duration') {
            return (
              <section
                key={key}
                id={`question-group-${key}`}
                data-testid={`question-group-${key}`}
                className="space-y-3 pt-2 scroll-mt-6"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className={`${editDesign ? "flex flex-wrap items-center gap-2 " : ""}text-base font-bold text-foreground sm:text-lg`}>
                    {editDesign && <span className={styles.questionIcon}><QuestionIcon size={17} aria-hidden="true" /></span>}
                    {ANSWER_LABELS[key]}{' '}
                    <span className="text-destructive">*</span>
                  </h2>
                </div>
                {durationResetNotice && (
                  <p role="status" className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                    {durationResetNotice}
                  </p>
                )}
                {durationIssue && <p role="status" className="text-sm text-destructive">{durationIssue}</p>}
                {durationSuggestion && durationValue == null && (
                  <button type="button" className="min-h-11 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted"
                    onClick={() => { const stop = catalog.durationStops?.find((item) => item.unit === 'MONTH' && item.value === durationSuggestion.value); if (stop) onDurationChange(stop); }}>
                    Use suggested {durationSuggestion.label}{durationSuggestion.note ? ` · ${durationSuggestion.note}` : ''}
                  </button>
                )}
                <DurationSlider
                  stops={catalog.durationStops ?? []}
                  value={durationValue}
                  onChange={onDurationChange}
                />
              </section>
            );
          }
          const chosen = answers[key];
          const selectedValue = chosen?.value ?? null;
          const isOptional = false;
          const options: CardOption[] = optionsFor(catalog, key).map((option) => ({
            value: option.value,
            label: option.label,
            hint: option.hint,
            testId: `option-card-${key}-${option.value}`,
            badge: null, // Spec 15.7: No suggestions inside form cards
          }));

          if (chosen && !optionExists(catalog, key, chosen.value)) {
            options.push({
              value: chosen.value,
              label: chosen.label,
              hint: null,
              testId: `option-card-${key}-unavailable`,
              badge: editDesign ? (
                <span data-testid="unavailable-badge">
                  <FlagBadge
                    text="Unavailable"
                    variant="danger"
                    icon={<AlertTriangle className="size-3" aria-hidden="true" />}
                    className="gap-1 px-2 text-[10px] font-semibold uppercase tracking-wide"
                  />
                </span>
              ) : unavailableTag(),
            });
          }

          return (
            <section
              key={key}
              id={`question-group-${key}`}
              data-testid={`question-group-${key}`}
              className="space-y-3 pt-2 scroll-mt-6"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className={`${editDesign ? "flex flex-wrap items-center gap-2 " : ""}text-base font-bold text-foreground sm:text-lg`}>
                  {editDesign && <span className={styles.questionIcon}><QuestionIcon size={17} aria-hidden="true" /></span>}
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

              {(key === 'level' || key === 'location') && (
                <ProfilePreset profile={profile} onReset={onReset} resetting={resetting} field={key === 'level' ? 'LEVEL' : 'LOCATION'} />
              )}
              <CardRadioGroup
                browseCatalog={editDesign && (key === "level" || key === "workType" || key === "location")}
                treatment={editDesign
                  ? key === 'level' || key === 'situation' ? 'rows'
                    : key === 'speed' || key === 'hours' ? 'compact'
                      : 'tiles'
                  : undefined}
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
        {scoringPanel}
        {validationIssues.length > 0 && <ul role="status" className="space-y-1 text-sm text-destructive">
          {validationIssues.map((issue, index) => <li key={`${issue.question}-${index}`}>{issue.message}</li>)}
        </ul>}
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
