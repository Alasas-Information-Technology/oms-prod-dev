'use client';

import React from 'react';
import { BRAIN_QUESTIONS } from '@/lib/request-flow/answers';
import type { RequestCatalog } from '@/lib/request-flow/types';
import StepCard from '@/components/request-flow/steps/Card';
import { BrainHeader, type BrainNeedSummary } from './steps/BrainHeader';
import {
  answeredBrainQuestions,
  BrainQuestions,
  SCORING_SECTION_STEP,
  type BrainQuestionActions,
  type BrainQuestionData,
} from './steps/BrainQuestions';
import { StepSection } from './steps/StepSection';

export interface StepCardsData extends BrainQuestionData {
  scoringPanel?: React.ReactNode;
  scoringSummary?: {
    totalPct: number;
    balanced: boolean;
  } | null;
  validationIssues?: { question: string; message: string }[];
  step1Summary?: BrainNeedSummary;
}

export type StepCardsActions = BrainQuestionActions;

export interface StepCardsProps {
  catalog: RequestCatalog;
  data: StepCardsData;
  actions: StepCardsActions;
}

/** Step 2 ("The Brain"): captures the 7 operational parameters + KSCR scoring weights. */
export function StepCards({ catalog, data, actions }: StepCardsProps) {
  const { scoringPanel, scoringSummary, validationIssues = [], step1Summary, ...questionData } = data;
  const answered = answeredBrainQuestions(BRAIN_QUESTIONS, questionData);
  const hasScoringPanel = React.Children.toArray(scoringPanel).length > 0;
  const isScoringBalanced = scoringSummary ? scoringSummary.balanced : true;
  const scoringStatusLabel = scoringSummary
    ? scoringSummary.balanced
      ? '100% balanced'
      : `Total ${scoringSummary.totalPct}%`
    : '100% balanced';

  return (
    <StepCard
      header={
        <BrainHeader
          checks={BRAIN_QUESTIONS.map((key) => answered.has(key))}
          answeredCount={answered.size}
          totalQuestions={BRAIN_QUESTIONS.length}
          summary={step1Summary}
        />
      }
      content={
        <div className="flex w-full min-w-0 flex-col gap-4 sm:gap-5" data-testid="step-cards-2">
          <BrainQuestions catalog={catalog} data={questionData} actions={actions} answered={answered} />
          {hasScoringPanel && (
            <StepSection
              step={SCORING_SECTION_STEP}
              idPrefix="brain-section"
              title="Scoring weights (KSCR)"
              headerVariant="dark"
              completed={isScoringBalanced}
              statusLabel={scoringStatusLabel}
              statusBadgeClassName={
                isScoringBalanced
                  ? 'rounded-full bg-primary px-3 py-1 font-semibold text-primary-foreground'
                  : 'rounded-full bg-destructive px-3 py-1 font-semibold text-destructive-foreground'
              }
              bodyClassName="gap-4 divide-y-0 p-3.5 sm:p-4 lg:p-5"
            >
              {scoringPanel}
            </StepSection>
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
