"use client";

import React from 'react';
import { AlertTriangle, Brain, BriefcaseBusiness, CalendarClock, Check, Clock3, Layers3, LayoutGrid, MapPin, Timer, Workflow } from 'lucide-react';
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

interface StepCardsProps {
  editDesign?: boolean;
  stepNumber: number;
  catalog: RequestCatalog;
  answers: Record<AnswerKey, ChosenAnswer | null>;
  onSelect: (key: AnswerKey, value: string, label: string) => void;
}

export function StepCards({
  editDesign,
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
    <Card className="p-4 sm:p-6 space-y-6">
      <CardHeader className='mb-4 flex gap-3 items-center'>
        <div className="flex justify-center items-center h-12 w-12 rounded-full bg-secondary">
          <Brain className='text-primary' />
        </div>
        <div className="">
          <h1 className='text-nold'>The Brain</h1>
          <p className='text-muted-foreground'>Answer a few questions about what you need.</p>

        </div>
      </CardHeader>
      {/* Mobile Question Counter for Brain Step */}
      {stepNumber === 2 && (
        <div className="lg:hidden border-b border-border pb-3">
          <div
            data-testid="brain-mobile-progress"
            className="text-xs font-semibold text-muted-foreground"
          >
            <span className="text-foreground">{answeredRequiredCount}</span> of {BRAIN_REQUIRED_QUESTIONS.length} required answered
          </div>
        </div>
      )}

      <div className="space-y-10" data-testid={`step-cards-${stepNumber}`}>
        {keys.map((key) => {
          const chosen = answers[key];
          const selectedValue = chosen?.value ?? (key === 'area' ? '' : null);
          const isOptional = key === 'area';
          const QuestionIcon = questionIcons[key];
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

              <CardRadioGroup
                browseCatalog={editDesign && (key === "level" || key === "workType" || key === "location")}
                treatment={editDesign
                  ? key === 'level' || key === 'situation' ? 'rows'
                    : key === 'speed' || key === 'hours' || key === 'duration' ? 'compact'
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
