'use client';

import type { AnswerKey, ChosenAnswer, JobProfileSummary, PresetField, RequestCatalog } from '@/lib/request-flow/types';
import { DurationQuestion, type DurationQuestionProps } from './BrainDurationQuestion';
import { StepSection } from './StepSection';
import { HoursQuestion } from './HoursQuestion';
import { LevelQuestion } from './LevelQuestion';
import { LocationQuestion } from './LocationQuestion';
import { SituationQuestion } from './SituationQuestion';
import { SpeedQuestion } from './SpeedQuestion';
import { WorkTypeQuestion } from './WorkTypeQuestion';

export const SCORING_SECTION_STEP = 4;

export interface BrainQuestionData extends Omit<DurationQuestionProps, 'catalog' | 'onDurationChange'> {
  answers: Record<AnswerKey, ChosenAnswer | null>;
  profile?: JobProfileSummary | null;
  resetting?: boolean;
}

export interface BrainQuestionActions {
  onSelect: (key: AnswerKey, value: string, label: string) => void;
  onDurationChange: DurationQuestionProps['onDurationChange'];
  onReset?: (field: PresetField) => void;
}

export function answeredBrainQuestions(keys: AnswerKey[], data: BrainQuestionData): Set<AnswerKey> {
  return new Set(keys.filter((key) => key === 'duration'
    ? data.durationValue != null && data.durationUnit != null
    : Boolean(data.answers[key]?.value)));
}

function sectionProgress(answered: ReadonlySet<AnswerKey>, keys: AnswerKey[]) {
  const count = keys.filter((key) => answered.has(key)).length;
  return { completed: count === keys.length, statusLabel: `${count} / ${keys.length} answered` };
}

export function BrainQuestions({ catalog, data, actions, answered }: {
  catalog: RequestCatalog;
  data: BrainQuestionData;
  actions: BrainQuestionActions;
  answered: ReadonlySet<AnswerKey>;
}) {
  const { answers, profile, resetting, ...duration } = data;
  const { onSelect, onReset, onDurationChange } = actions;

  return (
    <>
      <StepSection
        step={1}
        idPrefix="brain-section"
        title="Work Scope & Profile Defaults"
        bgHighliteClass='border-primary/75 bg-primary/10'
        borderHighliteClass = ' border-primary/75'
      {...sectionProgress(answered, ['workType', 'level', 'location'])}
      >
      <WorkTypeQuestion catalog={catalog} chosen={answers.workType} onSelect={onSelect} />
      <LevelQuestion
        catalog={catalog}
        chosen={answers.level}
        onSelect={onSelect}
        profile={profile}
        resetting={resetting}
        onReset={onReset}
      />
      <LocationQuestion
        catalog={catalog}
        chosen={answers.location}
        onSelect={onSelect}
        profile={profile}
        resetting={resetting}
        onReset={onReset}
      />
    </StepSection >
      <StepSection
        step={2}
        idPrefix="brain-section"
        title="Timing & Schedule"
         bgHighliteClass='border-secondary/30 bg-secondary/10'
        borderHighliteClass = ' border-secondary/30'
        {...sectionProgress(answered, ['speed', 'hours'])}
      >
        <SpeedQuestion catalog={catalog} chosen={answers.speed} onSelect={onSelect} />
        <HoursQuestion catalog={catalog} chosen={answers.hours} onSelect={onSelect} />
      </StepSection>
      <StepSection
        step={3}
        idPrefix="brain-section"
        title="Context & Engagement Period"
         bgHighliteClass='border-accent/30 bg-accent/10'
        borderHighliteClass = ' border-secondary/30'
        {...sectionProgress(answered, ['situation', 'duration'])}
      >
        <SituationQuestion catalog={catalog} chosen={answers.situation} onSelect={onSelect} />
        <DurationQuestion catalog={catalog} {...duration} onDurationChange={onDurationChange} />
      </StepSection>
    </>
  );
}
