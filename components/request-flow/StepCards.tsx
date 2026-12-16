'use client';

import React from 'react';
import { BRAIN_QUESTIONS } from '@/lib/request-flow/answers';
import type {
  AnswerKey,
  ChosenAnswer,
  DurationStop,
  JobProfileSummary,
  PresetField,
  RequestCatalog,
} from '@/lib/request-flow/types';
import StepCard from '@/components/request-flow/steps/Card';
import { BrainHeader } from './steps/BrainHeader';
import {
  BRAIN_SECTIONS,
  ChoiceQuestion,
  DurationQuestion,
  isQuestionAnswered,
} from './steps/BrainQuestions';
import { BrainSection } from './steps/BrainSection';

export interface StepCardsData {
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
  profile?: JobProfileSummary | null;
  resetting?: boolean;
}

export interface StepCardsActions {
  onSelect: (key: AnswerKey, value: string, label: string) => void;
  onDurationChange: (stop: DurationStop) => void;
  onReset?: (field: PresetField) => void;
}

export interface StepCardsProps {
  catalog: RequestCatalog;
  data: StepCardsData;
  actions: StepCardsActions;
}

/** Step 2 ("The Brain"): captures the 7 operational parameters + KSCR scoring weights. */
export function StepCards({ catalog, data, actions }: StepCardsProps) {
  const {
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
    resetting,
  } = data;
  const { onReset, onSelect, onDurationChange } = actions;

  const answeredCount = BRAIN_QUESTIONS.filter((key) =>
    isQuestionAnswered(key, answers, durationValue, durationUnit),
  ).length;

  const step1SummaryParts = [
    step1Summary?.roleName,
    step1Summary?.resources != null
      ? `${step1Summary.resources} ${step1Summary.resources === 1 ? 'person' : 'people'}`
      : null,
    step1Summary?.routeName,
  ].filter((part): part is string => Boolean(part));

  const hasScoringPanel = React.Children.toArray(scoringPanel).length > 0;

  return (
    <StepCard
      header={
        <BrainHeader
          answeredCount={answeredCount}
          totalQuestions={BRAIN_QUESTIONS.length}
          summaryParts={step1SummaryParts}
        />
      }
      content={
        <div className="flex w-full min-w-0 flex-col gap-4 sm:gap-5" data-testid="step-cards-2">
          {BRAIN_SECTIONS.map((section) => {
            const sectionAnswered = section.keys.filter((key) =>
              isQuestionAnswered(key, answers, durationValue, durationUnit),
            ).length;

            return (
              <BrainSection
                key={section.step}
                step={section.step}
                title={section.title}
                completed={sectionAnswered === section.keys.length}
                highlighted={section.highlighted}
                statusLabel={`${sectionAnswered} / ${section.keys.length} answered`}
              >
                {section.keys.map((key) =>
                  key === 'duration' ? (
                    <DurationQuestion
                      key={key}
                      catalog={catalog}
                      durationValue={durationValue}
                      durationUnit={durationUnit}
                      durationResetNotice={durationResetNotice}
                      durationIssue={durationIssue}
                      durationSuggestion={durationSuggestion}
                      onDurationChange={onDurationChange}
                    />
                  ) : (
                    <ChoiceQuestion
                      key={key}
                      questionKey={key}
                      catalog={catalog}
                      chosen={answers[key]}
                      profile={profile}
                      resetting={resetting}
                      onSelect={onSelect}
                      onReset={onReset}
                    />
                  ),
                )}
              </BrainSection>
            );
          })}

          {hasScoringPanel && (
            <BrainSection
              step={BRAIN_SECTIONS.length + 1}
              title="Scoring weights (KSCR)"
              completed
              statusLabel="Auto-balances to 100%"
              bodyClassName="gap-4 divide-y-0"
            >
              {scoringPanel}
            </BrainSection>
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
  );
}
