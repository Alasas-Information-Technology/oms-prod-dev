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
  optionsFor,
  optionExists,
} from '@/lib/request-flow/answers';
import { FlagBadge } from "@/components/oms/requests/ui/FlagBadge";
import { CardRadioGroup, type CardOption } from './CardRadioGroup';
import styles from './RequestEditor.module.css';
import { Card, CardHeader } from '../ui/card';
import { ProfilePreset, type ProfilePresetProps } from './ProfilePreset';
import StepCard from '@/components/request-flow/steps/Card';
import { Icon } from '@iconify/react';
import { cn } from '@/lib/utils';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/accordion';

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

interface StepCardsProps extends ProfilePresetProps {
  catalog: RequestCatalog;
  answers: Record<AnswerKey, ChosenAnswer | null>;
  durationValue: number | null;
  durationUnit: 'WEEK' | 'MONTH' | null;
  durationResetNotice?: string | null;
  durationIssue?: string;
  durationSuggestion?: (DurationStop & { note?: string | null }) | null;
  scoringPanel?: React.ReactNode;
  validationIssues?: { question: string; message: string }[];
  step1Summary?: {
    roleName?: string | null;
    resources?: number;
    routeName?: string | null;
  };
  onSelect: (key: AnswerKey, value: string, label: string) => void;
  onDurationChange: (stop: DurationStop) => void;
}

/** Numbered step badge for accordion section headers; highlights with primary color when completed. */
function AccordionStepNumber({ step, completed }: { step: number; completed: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-colors',
        completed
          ? 'bg-primary text-secondary ring-2 ring-primary/25'
          : 'border border-border bg-muted text-muted-foreground',
      )}
    >
      {step}
    </span>
  );
}

/** Step 2 ("The Brain"): captures the 7 operational parameters + KSCR scoring weights. */


export function StepCards({
  catalog,
  answers,
  durationValue,
  durationUnit,
  durationResetNotice,
  durationIssue,
  durationSuggestion,
  scoringPanel,
  validationIssues = [],
  step1Summary,
  profile,
  onReset,
  resetting,
  onSelect,
  onDurationChange,
}: StepCardsProps) {
  const answeredCount = BRAIN_QUESTIONS.filter((k) =>
    k === 'duration'
      ? durationValue != null && durationUnit != null
      : Boolean(answers[k]?.value),
  ).length;
  const isBrainQuestionsComplete = answeredCount === BRAIN_QUESTIONS.length;
  const step1SummaryParts = [
    step1Summary?.roleName,
    step1Summary?.resources != null
      ? `${step1Summary.resources} ${step1Summary.resources === 1 ? 'person' : 'people'}`
      : null,
  ].filter((part): part is string => Boolean(part));

  
  

  return (
    <>
      <StepCard
        header={
          <>
            {/* header */}
            <div className='flex min-w-0 items-start gap-3 sm:gap-4'>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary ring-4 ring-primary/30">
                <Icon icon="hugeicons:artificial-intelligence-02" className='size-5' />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <h1 data-wizard-step-heading tabIndex={-1} className="text-base sm:text-lg lg:text-xl font-semibold tracking-tight text-foreground">
                    The Brain
                  </h1>
                  {step1SummaryParts.length > 0 && (
                    <span
                      data-testid="step-need-summary"
                      className="inline-flex max-w-full flex-wrap items-center rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-foreground"
                    >
                      {step1SummaryParts.join(' · ')}
                    </span>
                  )}
                </div>
                <p className="text-xs lg:text-[13px] text-muted-foreground">
                  Answer a few questions about what you need.
                </p>
              </div>
            </div>
            <div className="w-full md:w-auto md:min-w-44 shrink-0 bg-secondary rounded-xl sm:rounded-2xl px-4 sm:px-5 py-2.5 flex flex-col gap-2">
              <span className="font-medium tabular-nums text-surface text-xs">
                {answeredCount} of {BRAIN_QUESTIONS.length}{' '}
                {answeredCount === BRAIN_QUESTIONS.length
                  ? 'Completed'
                  : 'Required Answered'}
              </span>

              <div className="flex gap-1" aria-hidden="true">
                {BRAIN_QUESTIONS.map((_, index) => (
                  <div
                    key={index}
                    className={cn(
                      'h-1.5 flex-1 rounded-full',
                      index < answeredCount
                        ? 'bg-primary'
                        : 'bg-muted-foreground/30'
                    )}
                  />
                ))}
              </div>
            </div>
          </>
        }

        content={
          <div className="flex w-full min-w-0 flex-col gap-4 sm:gap-6">
             <Accordion
              type="single"
              defaultValue="request-details"
              collapsible className="w-full">
              <AccordionItem value="request-details" className="w-full">

                <AccordionTrigger className="hover:no-underline">
                  <div className="flex w-full min-w-0 flex-row items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <AccordionStepNumber step={1} completed={isBrainQuestionsComplete} />
                      <h2 className="truncate font-medium text-sm">
                        Work Scope & Profile Defaults
                      </h2>
                    </div>
                  </div>
                </AccordionTrigger>

                <AccordionContent className='w-full flex flex-col gap-4'>
                  <div className="flex flex-col gap-4">
                  
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        }
      />
      <Card className="p-4 sm:p-6 space-y-6">
        {/* <CardHeader className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4 px-0 pt-0">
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
          <div
            data-testid="brain-mobile-progress"
            className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs font-semibold text-muted-foreground"
          >
            <span>
              <span className="text-foreground tabular-nums">{answeredCount}</span> of {BRAIN_QUESTIONS.length} required answered
            </span>
            <div className="h-2 w-20 overflow-hidden rounded-full bg-border" aria-hidden="true">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-200"
                style={{ width: `${(answeredCount / Math.max(1, BRAIN_QUESTIONS.length)) * 100}%` }}
              />
            </div>
          </div>
        </CardHeader> */}

        <div className="space-y-10" data-testid="step-cards-2">
          {BRAIN_QUESTIONS.map((key) => {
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
                    <h2 className="flex flex-wrap items-center gap-2 text-base font-bold text-foreground sm:text-lg">
                      <span className={styles.questionIcon}><QuestionIcon size={17} aria-hidden="true" /></span>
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
                      onClick={() => {
                        const stop = catalog.durationStops?.find((item) => item.unit === 'MONTH' && item.value === durationSuggestion.value);
                        if (stop) onDurationChange(stop);
                      }}>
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
            const isMissingFromCatalog = Boolean(chosen && !optionExists(catalog, key, chosen.value));
            const options: CardOption[] = optionsFor(catalog, key).map((option) => ({
              value: option.value,
              label: option.label,
              hint: option.hint,
              testId: `option-card-${key}-${option.value}`,
              badge: null,
            }));

            // Keep previously saved unavailable options visible so the user knows why they must replace them.
            if (chosen && isMissingFromCatalog) {
              options.push({
                value: chosen.value,
                label: chosen.label,
                hint: null,
                testId: `option-card-${key}-unavailable`,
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

            const treatment =
              key === 'level' || key === 'situation' ? 'rows'
                : key === 'speed' || key === 'hours' ? 'compact'
                  : 'tiles';

            return (
              <section
                key={key}
                id={`question-group-${key}`}
                data-testid={`question-group-${key}`}
                className="space-y-3 pt-2 scroll-mt-6"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="flex flex-wrap items-center gap-2 text-base font-bold text-foreground sm:text-lg">
                    <span className={styles.questionIcon}><QuestionIcon size={17} aria-hidden="true" /></span>
                    {ANSWER_LABELS[key]}{' '}
                    <span className="text-destructive">*</span>
                  </h2>
                </div>

                {(key === 'level' || key === 'location') && (
                  <ProfilePreset profile={profile} onReset={onReset} resetting={resetting} field={key === 'level' ? 'LEVEL' : 'LOCATION'} />
                )}

                <CardRadioGroup
                  browseCatalog={key === 'level' || key === 'workType' || key === 'location'}
                  treatment={treatment}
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

                {isMissingFromCatalog && (
                  <p className="flex items-center gap-1.5 text-xs text-destructive" data-testid={`unavailable-note-${key}`}>
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>This answer is no longer in the catalog. Choose another to continue.</span>
                  </p>
                )}
              </section>
            );
          })}
          {scoringPanel}
          {validationIssues.length > 0 && (
            <ul role="status" className="space-y-1 text-sm text-destructive">
              {validationIssues.map((issue, index) => <li key={`${issue.question}-${index}`}>{issue.message}</li>)}
            </ul>
          )}
        </div>
      </Card>
    </>
  );
}
