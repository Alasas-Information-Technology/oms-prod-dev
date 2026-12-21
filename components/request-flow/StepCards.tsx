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
import { BrainSection } from './steps/BrainSection';

export interface StepCardsData extends BrainQuestionData {
  scoringPanel?: React.ReactNode;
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
  const { scoringPanel, validationIssues = [], step1Summary, ...questionData } = data;
  const answered = answeredBrainQuestions(BRAIN_QUESTIONS, questionData);
  const hasScoringPanel = React.Children.toArray(scoringPanel).length > 0;

  return (
    <StepCard
      header={
        <BrainHeader
          answeredCount={answered.size}
          totalQuestions={BRAIN_QUESTIONS.length}
          summary={step1Summary}
        />
      }
      content={
        <div className="flex w-full min-w-0 flex-col gap-4 sm:gap-5" data-testid="step-cards-2">
          <BrainQuestions catalog={catalog} data={questionData} actions={actions} answered={answered} />

          {hasScoringPanel && (
            // brain section is a generic section component used to group related questions
            <BrainSection
              step={SCORING_SECTION_STEP}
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
