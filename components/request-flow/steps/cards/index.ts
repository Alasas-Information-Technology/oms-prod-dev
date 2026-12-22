import type React from 'react';
import type { AnswerKey } from '@/lib/request-flow/types';
import type { BrainCardProps } from './BrainCardShell';
import { CompactCard } from './CompactCard';
import { LevelCard } from './LevelCard';
import { LocationCard } from './LocationCard';
import { ScheduleCard } from './ScheduleCard';
import { ScopeCard } from './ScopeCard';
import { TimelineCard } from './TimelineCard';

export interface BrainQuestionCardConfig {
  Card: React.ComponentType<BrainCardProps>;
  gridClassName: string;
  caption?: string;
  showTimelineConnector?: boolean;
}

const DEFAULT_QUESTION_CARD_CONFIG: BrainQuestionCardConfig = {
  Card: ScopeCard,
  gridClassName: 'grid grid-cols-1 sm:grid-cols-2 gap-3',
};

/** Maps each Brain choice question to its dedicated card component and grid layout. */
export const BRAIN_QUESTION_CARDS: Partial<Record<AnswerKey, BrainQuestionCardConfig>> = {
  workType: {
    Card: ScopeCard,
    gridClassName: 'grid grid-cols-1 sm:grid-cols-2 gap-3',
    caption: 'Pick the primary focus',
  },
  level: {
    Card: LevelCard,
    gridClassName: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5',
  },
  location: {
    Card: LocationCard,
    gridClassName: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5',
  },
  speed: {
    Card: TimelineCard,
    gridClassName: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5',
    caption: 'How soon do you need them?',
    showTimelineConnector: true,
  },
  hours: {
    Card: ScheduleCard,
    gridClassName: 'grid grid-cols-1 sm:grid-cols-2 gap-3',
    caption: 'Select schedule model',
  },
  situation: {
    Card: CompactCard,
    gridClassName: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5',
    caption: 'What is driving this request?',
  },
};

export function getBrainQuestionCardConfig(questionKey: AnswerKey): BrainQuestionCardConfig {
  return BRAIN_QUESTION_CARDS[questionKey] ?? DEFAULT_QUESTION_CARD_CONFIG;
}

export { BrainCardShell, RadioIndicator, type BrainCardProps } from './BrainCardShell';
export { CompactCard } from './CompactCard';
export { LevelCard } from './LevelCard';
export { LocationCard } from './LocationCard';
export { ScheduleCard } from './ScheduleCard';
export { ScopeCard } from './ScopeCard';
export { TimelineCard } from './TimelineCard';
