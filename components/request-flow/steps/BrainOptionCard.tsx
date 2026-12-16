'use client';

import {
  BriefcaseBusiness,
  Building2,
  CalendarClock,
  Clock3,
  Globe2,
  Layers3,
  LayoutGrid,
  MapPin,
  Sparkles,
  Timer,
  Workflow,
} from 'lucide-react';
import type { AnswerKey } from '@/lib/request-flow/types';
import { cn } from '@/lib/utils';
import type { CardOption, CardOptionButtonProps } from '../CardRadioGroup';
import styles from '../RequestEditor.module.css';

export type BrainCardVariant = 'scope' | 'level' | 'location' | 'timeline' | 'schedule' | 'compact';

export const QUESTION_CARD_VARIANT: Partial<Record<AnswerKey, BrainCardVariant>> = {
  workType: 'scope',
  level: 'level',
  location: 'location',
  speed: 'timeline',
  hours: 'schedule',
  situation: 'compact',
};

export const QUESTION_CAPTION: Partial<Record<AnswerKey, string>> = {
  workType: 'Pick the primary focus',
  speed: 'How soon do you need them?',
  hours: 'Select schedule model',
  situation: 'What is driving this request?',
};

export const VARIANT_GRID_CLASS: Record<BrainCardVariant, string> = {
  scope: 'grid grid-cols-1 sm:grid-cols-2 gap-3',
  schedule: 'grid grid-cols-1 sm:grid-cols-2 gap-3',
  level: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5',
  compact: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5',
  location: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5',
  timeline: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5',
};

const QUESTION_ICONS = {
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

const LOCATION_ICONS = [Building2, Globe2, MapPin, Sparkles];

const VARIANT_SHELL_CLASS: Record<BrainCardVariant, string> = {
  timeline: 'relative z-10 flex min-h-11 flex-col items-center justify-center gap-1.5 px-3 py-3.5 text-center',
  schedule: 'flex min-h-11 items-center justify-between gap-3 px-4 py-3 text-left',
  location: 'flex min-h-11 items-center gap-2.5 px-3 py-2.5 text-left',
  compact: 'flex min-h-11 items-center gap-2.5 px-3 py-2.5 text-left',
  scope: 'flex min-h-11 items-start justify-between gap-3 p-3.5 text-left',
  level: 'flex min-h-11 items-start justify-between gap-3 p-3.5 text-left',
};

interface BrainOptionCardProps {
  questionKey: AnswerKey;
  option: CardOption;
  index: number;
  selected: boolean;
  disabled: boolean;
  variant: BrainCardVariant;
  buttonProps: CardOptionButtonProps;
}

/** Single button wrapper styling Step 2 radio options according to each question's variant. */
export function BrainOptionCard({
  questionKey,
  option,
  index,
  selected,
  disabled,
  variant,
  buttonProps,
}: BrainOptionCardProps) {
  const cardStateClass = disabled
    ? 'cursor-not-allowed border-border/60 bg-muted/40 opacity-60'
    : selected
      ? 'cursor-pointer border-primary bg-primary/10 ring-1 ring-primary'
      : 'cursor-pointer border-border bg-card hover:bg-muted/40 hover:border-primary/40';

  return (
    <button
      {...buttonProps}
      className={cn(
        styles.optionMotion,
        'rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        VARIANT_SHELL_CLASS[variant],
        cardStateClass,
      )}
    >
      <BrainOptionContent
        questionKey={questionKey}
        option={option}
        index={index}
        selected={selected}
        variant={variant}
      />
    </button>
  );
}

function BrainOptionContent({
  questionKey,
  option,
  index,
  selected,
  variant,
}: Pick<BrainOptionCardProps, 'questionKey' | 'option' | 'index' | 'selected' | 'variant'>) {
  const QuestionIcon = QUESTION_ICONS[questionKey];
  const LocationIcon = LOCATION_ICONS[index % LOCATION_ICONS.length];

  if (variant === 'timeline') {
    return (
      <>
        <span
          aria-hidden="true"
          className={cn(
            'flex size-8 items-center justify-center rounded-full border transition-colors',
            selected ? 'border-primary bg-primary text-secondary' : 'border-border bg-muted text-muted-foreground',
          )}
        >
          <QuestionIcon className="size-4" />
        </span>
        <span className="text-sm font-semibold text-foreground">{option.label}</span>
        {option.hint && <span className="text-xs text-muted-foreground line-clamp-2">{option.hint}</span>}
        {option.badge}
      </>
    );
  }

  if (variant === 'schedule') {
    const activeBars = Math.max(2, Math.min(8, (index + 1) * 2));
    return (
      <>
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-semibold text-foreground">{option.label}</span>
            {option.badge}
          </div>
          {option.hint && <p className="text-xs text-muted-foreground">{option.hint}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-0.5" aria-hidden="true">
          {Array.from({ length: 8 }).map((_, barIdx) => (
            <span
              key={barIdx}
              className={cn(
                'h-4 w-1 rounded-full transition-colors',
                barIdx < activeBars ? (selected ? 'bg-primary' : 'bg-primary/50') : 'bg-border',
              )}
            />
          ))}
        </div>
      </>
    );
  }

  if (variant === 'location') {
    return (
      <>
        <span
          aria-hidden="true"
          className={cn(
            'flex size-8 shrink-0 items-center justify-center rounded-lg',
            selected ? 'bg-primary text-secondary' : 'bg-muted text-muted-foreground',
          )}
        >
          <LocationIcon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold text-foreground">{option.label}</div>
          {option.hint && <div className="truncate text-xs text-muted-foreground">{option.hint}</div>}
          {option.badge}
        </div>
      </>
    );
  }

  if (variant === 'compact') {
    return (
      <>
        <span
          aria-hidden="true"
          className={cn(
            'flex size-7 shrink-0 items-center justify-center rounded-md',
            selected ? 'bg-primary text-secondary' : 'bg-muted text-muted-foreground',
          )}
        >
          <QuestionIcon className="size-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <span className="text-xs font-semibold text-foreground">{option.label}</span>
          {option.hint && <span className="ml-1.5 text-xs text-muted-foreground">· {option.hint}</span>}
          {option.badge && <div className="mt-1">{option.badge}</div>}
        </div>
      </>
    );
  }

  return (
    <>
      <div className="flex min-w-0 items-start gap-3">
        {variant === 'scope' && (
          <span
            aria-hidden="true"
            className={cn(
              'flex size-9 shrink-0 items-center justify-center rounded-lg',
              selected ? 'bg-primary text-secondary' : 'bg-muted text-muted-foreground',
            )}
          >
            <QuestionIcon className="size-4" />
          </span>
        )}
        <div className="min-w-0 space-y-0.5">
          <div className="text-sm font-semibold text-foreground">{option.label}</div>
          {option.hint && <p className="text-xs text-muted-foreground">{option.hint}</p>}
          {option.badge && <div className="pt-1">{option.badge}</div>}
        </div>
      </div>
      <span
        aria-hidden="true"
        className={cn(
          'inline-flex size-4 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
          selected ? 'border-primary bg-primary/15' : 'border-border',
        )}
      >
        {selected && <span className="size-2 rounded-full bg-primary" />}
      </span>
    </>
  );
}
