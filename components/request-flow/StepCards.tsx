"use client";

import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  BriefcaseBusiness,
  Building2,
  CalendarClock,
  Clock3,
  Globe2,
  Layers3,
  LayoutGrid,
  MapPin,
  Search,
  Sparkles,
  Timer,
  Workflow,
} from 'lucide-react';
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
import { type CardOption } from './CardRadioGroup';
import styles from './RequestEditor.module.css';
import { Input } from '../ui/input';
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

const questionCaptions: Partial<Record<AnswerKey, string>> = {
  workType: 'Pick the primary focus',
  speed: 'How soon do you need them?',
  hours: 'Select schedule model',
  situation: 'What is driving this request?',
};

type BrainCardVariant = 'scope' | 'level' | 'location' | 'timeline' | 'schedule' | 'compact';

const QUESTION_CARD_VARIANT: Partial<Record<AnswerKey, BrainCardVariant>> = {
  workType: 'scope',
  level: 'level',
  location: 'location',
  speed: 'timeline',
  hours: 'schedule',
  situation: 'compact',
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
function AccordionStepNumber({
  step,
  completed,
  variant = 'default',
}: {
  step: number;
  completed: boolean;
  variant?: 'default' | 'dark';
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-colors',
        completed
          ? 'bg-primary text-secondary ring-2 ring-primary/25'
          : variant === 'dark'
            ? 'border border-white/25 bg-white/10 text-white'
            : 'border border-border bg-muted text-muted-foreground',
      )}
    >
      {step}
    </span>
  );
}

function getLocationOptionIcon(index: number) {
  const icons = [Building2, Globe2, MapPin, Sparkles];
  return icons[index % icons.length];
}

function getRadioCircle(selected: boolean) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex size-4 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
        selected ? 'border-primary bg-primary/15' : 'border-border',
      )}
    >
      {selected && <span className="size-2 rounded-full bg-primary" />}
    </span>
  );
}

/** Question-specific card radio group matching the grouped Brain layout with keyboard navigation. */
function BrainRadioCards({
  questionKey,
  ariaLabel,
  options: catalogOptions,
  selected,
  onSelect,
  variant,
  searchable = false,
}: {
  questionKey: AnswerKey;
  ariaLabel: string;
  options: CardOption[];
  selected: string | null;
  onSelect: (value: string) => void;
  variant: BrainCardVariant;
  searchable?: boolean;
}) {
  const [query, setQuery] = useState('');
  const [focusIndex, setFocusIndex] = useState(0);
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  const showSearch = searchable && catalogOptions.length > 6;
  const search = showSearch ? query.trim().toLocaleLowerCase() : '';
  const options = search
    ? catalogOptions.filter(
        ({ label, hint }) =>
          label.toLocaleLowerCase().includes(search) || hint?.toLocaleLowerCase().includes(search),
      )
    : catalogOptions;

  const selectedIndex = options.findIndex((o) => o.value === selected);
  const activeIndex = selectedIndex >= 0 ? selectedIndex : Math.min(focusIndex, Math.max(0, options.length - 1));

  function moveFocus(nextIndex: number) {
    if (options.length === 0) return;
    const step = nextIndex >= focusIndex ? 1 : -1;
    let idx = (nextIndex + options.length) % options.length;
    for (let i = 0; i < options.length; i++) {
      if (!options[idx]?.disabled) {
        setFocusIndex(idx);
        refs.current[idx]?.focus();
        return;
      }
      idx = (idx + step + options.length) % options.length;
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      moveFocus(index + 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      moveFocus(index - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      const first = options.findIndex((o) => !o.disabled);
      if (first >= 0) {
        setFocusIndex(first);
        refs.current[first]?.focus();
      }
    } else if (event.key === 'End') {
      event.preventDefault();
      for (let i = options.length - 1; i >= 0; i--) {
        if (!options[i]?.disabled) {
          setFocusIndex(i);
          refs.current[i]?.focus();
          return;
        }
      }
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (!options[index]?.disabled) onSelect(options[index].value);
    }
  }

  const gridClass =
    variant === 'scope' || variant === 'schedule'
      ? 'grid-cols-1 sm:grid-cols-2 gap-3'
      : variant === 'level' || variant === 'compact'
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5';

  const QuestionIcon = questionIcons[questionKey];

  return (
    <div className="space-y-2.5">
      {showSearch && (
        <div className="relative min-w-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={`Search ${ariaLabel.toLowerCase()} options`}
            placeholder={`Search ${ariaLabel.toLowerCase()} options`}
            className="min-h-10 pl-9 bg-card text-sm"
          />
        </div>
      )}

      {options.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          {search ? 'No options match your search.' : 'No options are available.'}
        </p>
      ) : (
        <div className="relative">
          {variant === 'timeline' && options.length > 1 && (
            <div
              aria-hidden="true"
              className="pointer-events-none hidden lg:block absolute left-14 right-14 top-7 border-t-2 border-dashed border-border"
            />
          )}
          <div
            role="radiogroup"
            aria-label={ariaLabel}
            data-testid={`radiogroup-${questionKey}`}
            className={cn('grid', gridClass)}
          >
            {options.map((option, index) => {
              const isSelected = option.value === selected;
              const isDisabled = Boolean(option.disabled);
              const LocationIcon = getLocationOptionIcon(index);

              const sharedProps = {
                ref: (el: HTMLButtonElement | null) => {
                  refs.current[index] = el;
                },
                type: 'button' as const,
                role: 'radio' as const,
                'aria-checked': isSelected,
                'aria-disabled': isDisabled ? true : undefined,
                disabled: isDisabled,
                id: `answer-${questionKey}-${option.value || 'none'}`,
                'data-testid': option.testId,
                tabIndex: isDisabled ? -1 : index === activeIndex ? 0 : -1,
                onFocus: () => {
                  if (!isDisabled) setFocusIndex(index);
                },
                onKeyDown: (e: React.KeyboardEvent<HTMLButtonElement>) => handleKeyDown(e, index),
                onClick: () => !isDisabled && onSelect(option.value),
              };

              const cardStateClass = isSelected
                ? 'border-primary bg-primary/10 ring-1 ring-primary'
                : 'border-border bg-card hover:bg-muted/40 hover:border-primary/40';

              if (variant === 'timeline') {
                return (
                  <button
                    key={option.value || 'none'}
                    {...sharedProps}
                    className={cn(
                      styles.optionMotion,
                      'relative z-10 flex min-h-11 flex-col items-center justify-center gap-1.5 rounded-xl border px-3 py-3.5 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer',
                      cardStateClass,
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'flex size-8 items-center justify-center rounded-full border transition-colors',
                        isSelected
                          ? 'border-primary bg-primary text-secondary'
                          : 'border-border bg-muted text-muted-foreground',
                      )}
                    >
                      <QuestionIcon className="size-4" />
                    </span>
                    <span className="text-sm font-semibold text-foreground">{option.label}</span>
                    {option.hint && (
                      <span className="text-xs text-muted-foreground line-clamp-2">{option.hint}</span>
                    )}
                    {option.badge}
                  </button>
                );
              }

              if (variant === 'schedule') {
                const activeBars = Math.max(2, Math.min(8, (index + 1) * 2));
                return (
                  <button
                    key={option.value || 'none'}
                    {...sharedProps}
                    className={cn(
                      styles.optionMotion,
                      'flex min-h-11 items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer',
                      cardStateClass,
                    )}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-semibold text-foreground">{option.label}</span>
                        {option.badge}
                      </div>
                      {option.hint && (
                        <p className="text-xs text-muted-foreground">{option.hint}</p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5" aria-hidden="true">
                      {Array.from({ length: 8 }).map((_, barIdx) => (
                        <span
                          key={barIdx}
                          className={cn(
                            'h-4 w-1 rounded-full transition-colors',
                            barIdx < activeBars
                              ? isSelected
                                ? 'bg-primary'
                                : 'bg-primary/50'
                              : 'bg-border',
                          )}
                        />
                      ))}
                    </div>
                  </button>
                );
              }

              if (variant === 'location') {
                return (
                  <button
                    key={option.value || 'none'}
                    {...sharedProps}
                    className={cn(
                      styles.optionMotion,
                      'flex min-h-11 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer',
                      cardStateClass,
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'flex size-8 shrink-0 items-center justify-center rounded-lg',
                        isSelected ? 'bg-primary text-secondary' : 'bg-muted text-muted-foreground',
                      )}
                    >
                      <LocationIcon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-foreground">{option.label}</div>
                      {option.hint && (
                        <div className="truncate text-xs text-muted-foreground">{option.hint}</div>
                      )}
                      {option.badge}
                    </div>
                  </button>
                );
              }

              if (variant === 'compact') {
                return (
                  <button
                    key={option.value || 'none'}
                    {...sharedProps}
                    className={cn(
                      styles.optionMotion,
                      'flex min-h-11 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer',
                      cardStateClass,
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'flex size-7 shrink-0 items-center justify-center rounded-md',
                        isSelected ? 'bg-primary text-secondary' : 'bg-muted text-muted-foreground',
                      )}
                    >
                      <QuestionIcon className="size-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="text-xs font-semibold text-foreground">{option.label}</span>
                      {option.hint && (
                        <span className="ml-1.5 text-xs text-muted-foreground">· {option.hint}</span>
                      )}
                      {option.badge && <div className="mt-1">{option.badge}</div>}
                    </div>
                  </button>
                );
              }

              // 'scope' and 'level'
              return (
                <button
                  key={option.value || 'none'}
                  {...sharedProps}
                  className={cn(
                    styles.optionMotion,
                    'flex min-h-11 items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer',
                    cardStateClass,
                  )}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    {variant === 'scope' && (
                      <span
                        aria-hidden="true"
                        className={cn(
                          'flex size-9 shrink-0 items-center justify-center rounded-lg',
                          isSelected ? 'bg-primary text-secondary' : 'bg-muted text-muted-foreground',
                        )}
                      >
                        <QuestionIcon className="size-4" />
                      </span>
                    )}
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-sm font-semibold text-foreground">{option.label}</div>
                      {option.hint && (
                        <p className="text-xs text-muted-foreground">{option.hint}</p>
                      )}
                      {option.badge && <div className="pt-1">{option.badge}</div>}
                    </div>
                  </div>
                  {getRadioCircle(isSelected)}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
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

  const scopeKeys: AnswerKey[] = ['workType', 'level', 'location'];
  const timingKeys: AnswerKey[] = ['speed', 'hours'];
  const scopeAnsweredCount = scopeKeys.filter((k) => Boolean(answers[k]?.value)).length;
  const timingAnsweredCount = timingKeys.filter((k) => Boolean(answers[k]?.value)).length;
  const contextAnsweredCount =
    (answers.situation?.value ? 1 : 0) +
    (durationValue != null && durationUnit != null ? 1 : 0);

  const step1SummaryParts = [
    step1Summary?.roleName,
    step1Summary?.resources != null
      ? `${step1Summary.resources} ${step1Summary.resources === 1 ? 'person' : 'people'}`
      : null,
    step1Summary?.routeName,
  ].filter((part): part is string => Boolean(part));

  function renderQuestionBlock(key: AnswerKey) {
    if (key === 'duration') {
      return (
        <section
          key={key}
          id={`question-group-${key}`}
          data-testid={`question-group-${key}`}
          className="space-y-3 pt-1 scroll-mt-6"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h3 className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-foreground">
                <span>{ANSWER_LABELS[key]}</span>
                <span className="text-destructive">*</span>
              </h3>
              <p className="text-xs text-muted-foreground">
                Select a committed term from your available range.
              </p>
            </div>
          </div>
          {durationResetNotice && (
            <p role="status" className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              {durationResetNotice}
            </p>
          )}
          {durationIssue && <p role="status" className="text-sm text-destructive">{durationIssue}</p>}
          {durationSuggestion && durationValue == null && (
            <button
              type="button"
              className="min-h-11 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted"
              onClick={() => {
                const stop = catalog.durationStops?.find((item) => item.unit === 'MONTH' && item.value === durationSuggestion.value);
                if (stop) onDurationChange(stop);
              }}
            >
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

    const variant = QUESTION_CARD_VARIANT[key] ?? 'scope';
    const caption = questionCaptions[key];

    return (
      <section
        key={key}
        id={`question-group-${key}`}
        data-testid={`question-group-${key}`}
        className="space-y-3 pt-1 scroll-mt-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <span>{ANSWER_LABELS[key]}</span>
              <span className="text-destructive">*</span>
            </h3>
            {key === 'level' && (
              <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
                {options.length} available
              </span>
            )}
          </div>
          {key === 'level' || key === 'location' ? (
            <ProfilePreset
              profile={profile}
              onReset={onReset}
              resetting={resetting}
              field={key === 'level' ? 'LEVEL' : 'LOCATION'}
            />
          ) : caption ? (
            <span className="text-xs text-muted-foreground">{caption}</span>
          ) : null}
        </div>

        <BrainRadioCards
          questionKey={key}
          ariaLabel={ANSWER_LABELS[key]}
          options={options}
          selected={selectedValue}
          variant={variant}
          searchable={key === 'level' || key === 'workType' || key === 'location'}
          onSelect={(value) => {
            const option = options.find((item) => item.value === value);
            onSelect(key, value, option?.label ?? value);
          }}
        />

        {isMissingFromCatalog && (
          <p className="flex items-center gap-1.5 text-xs text-destructive" data-testid={`unavailable-note-${key}`}>
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>This answer is no longer in the catalog. Choose another to continue.</span>
          </p>
        )}
      </section>
    );
  }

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
          <div className="flex w-full min-w-0 flex-col gap-4 sm:gap-5" data-testid="step-cards-2">
            {/* 1. Work Scope & Profile Defaults */}
            <Accordion type="single" defaultValue="request-details" collapsible className="w-full" >
              <AccordionItem value="request-details" className="w-full">
                <AccordionTrigger className="hover:no-underline  p-3.5 sm:p-4 lg:p-5 bg-primary/10 border-primary/75 border rounded-t-2xl rounded-b-none has-data-[state=closed]:rounded-b-2xl!">
                  <div className="flex w-full min-w-0 flex-row items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <AccordionStepNumber step={1} completed={scopeAnsweredCount === 3} />
                      <h2 className="truncate font-medium text-sm">
                        Work Scope &amp; Profile Defaults
                      </h2>
                    </div>
                    <span className="shrink-0 text-xs font-medium tabular-nums text-muted-foreground">
                      {scopeAnsweredCount} / 3 answered
                    </span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="w-full flex flex-col gap-6 divide-y divide-border/60 [&>section:not(:first-child)]:pt-5">
                  {scopeKeys.map((key) => renderQuestionBlock(key))}
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            {/* 2. Timing & Schedule */}
            <Accordion type="single" defaultValue="request-details" collapsible className="w-full">
              <AccordionItem value="request-details" className="w-full">
                <AccordionTrigger className="hover:no-underline  p-3.5 sm:p-4 lg:p-5">
                  <div className="flex w-full min-w-0 flex-row items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <AccordionStepNumber step={2} completed={timingAnsweredCount === 2} />
                      <h2 className="truncate font-medium text-sm">
                        Timing &amp; Schedule
                      </h2>
                    </div>
                    <span className="shrink-0 text-xs font-medium tabular-nums text-muted-foreground">
                      {timingAnsweredCount} / 2 answered
                    </span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="w-full flex flex-col gap-6 divide-y divide-border/60 [&>section:not(:first-child)]:pt-5">
                  {timingKeys.map((key) => renderQuestionBlock(key))}
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            {/* 3. Context & Engagement Period */}
            <Accordion type="single" defaultValue="request-details" collapsible className="w-full">
              <AccordionItem value="request-details" className="w-full">
                <AccordionTrigger className="hover:no-underline  p-3.5 sm:p-4 lg:p-5">
                  <div className="flex w-full min-w-0 flex-row items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <AccordionStepNumber step={3} completed={contextAnsweredCount === 2} />
                      <h2 className="truncate font-medium text-sm">
                        Context &amp; Engagement Period
                      </h2>
                    </div>
                    <span className="shrink-0 text-xs font-medium tabular-nums text-muted-foreground">
                      {contextAnsweredCount} / 2 answered
                    </span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="w-full flex flex-col gap-6 divide-y divide-border/60 [&>section:not(:first-child)]:pt-5">
                  {renderQuestionBlock('situation')}
                  {renderQuestionBlock('duration')}
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            {/* 4. Scoring Weights (KSCR) */}
            {scoringPanel && (
              <Accordion type="single" defaultValue="request-details" collapsible className="w-full">
                <AccordionItem value="request-details" className="w-full">
                  <AccordionTrigger className="hover:no-underline  p-3.5 sm:p-4 lg:p-5">
                    <div className="flex w-full min-w-0 flex-row items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <AccordionStepNumber step={4} completed={true} />
                        <h2 className="truncate font-medium text-sm">
                          Scoring weights (KSCR)
                        </h2>
                      </div>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        Auto-balances to 100%
                      </span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="w-full flex flex-col gap-4">
                    {scoringPanel}
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            )}

            {validationIssues.length > 0 && (
              <ul role="status" className="space-y-1 text-sm text-destructive">
                {validationIssues.map((issue, index) => (
                  <li key={`${issue.question}-${index}`}>{issue.message}</li>
                ))}
              </ul>
            )}
          </div>
        }
      />

      {/* Legacy card layout commented out per request:
      <Card className="p-4 sm:p-6 space-y-6">
        <div className="space-y-10" data-testid="step-cards-2">
          {BRAIN_QUESTIONS.map((key) => {
            ...
          })}
          {scoringPanel}
        </div>
      </Card>
      */}
    </>
  );
}
