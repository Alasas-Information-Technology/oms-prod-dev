/**
 * The nine answers of a request, their screens, and how they map to the catalog
 * and to the autosave payload (spec 9.3).
 */

import type {
  AnswerKey,
  ChosenAnswer,
  DraftAnswerInput,
  DraftAnswers,
  MasterOption,
  RequestCatalog,
  RequestLimits,
  RequestPage,
} from './types';

export const ANSWER_KEYS: AnswerKey[] = [
  'workType',
  'level',
  'area',
  'location',
  'speed',
  'hours',
  'situation',
  'duration',
  'costBasis',
];

export const ANSWER_LABELS: Record<AnswerKey, string> = {
  workType: 'Type of work',
  level: 'Level',
  area: 'Area',
  location: 'Location',
  speed: 'Speed',
  hours: 'Working hours',
  situation: 'Situation',
  duration: 'How long is it needed',
  costBasis: 'Cost',
};

/** The questions the brief reader can suggest (it never suggests role, level, location or area). */
export const SUGGESTED_QUESTIONS: Record<string, AnswerKey> = {
  workType: 'workType',
  speed: 'speed',
  hours: 'hours',
  situation: 'situation',
  duration: 'duration',
  costBasis: 'costBasis',
};

export const BRAIN_QUESTIONS: AnswerKey[] = [
  'workType',
  'level',
  'area',
  'location',
  'speed',
  'hours',
  'situation',
  'duration',
];

export const BRAIN_REQUIRED_QUESTIONS: AnswerKey[] = [
  'workType',
  'level',
  'location',
  'speed',
  'hours',
  'situation',
  'duration',
];

export const STEP_QUESTIONS: Record<number, AnswerKey[]> = {
  2: BRAIN_QUESTIONS,
  3: ['costBasis'],
};

export const REQUIRED_ANSWERS: AnswerKey[] = [
  'workType',
  'level',
  'location',
  'speed',
  'hours',
  'situation',
  'duration',
  'costBasis',
];

export interface CardOption {
  value: string;
  label: string;
  hint: string | null;
}

export interface AnswersState {
  workType: ChosenAnswer | null;
  level: ChosenAnswer | null;
  area: ChosenAnswer | null;
  location: ChosenAnswer | null;
  speed: ChosenAnswer | null;
  hours: ChosenAnswer | null;
  situation: ChosenAnswer | null;
  duration: ChosenAnswer | null;
  costBasis: ChosenAnswer | null;
}

export function emptyAnswers(): AnswersState {
  return {
    workType: null,
    level: null,
    area: null,
    location: null,
    speed: null,
    hours: null,
    situation: null,
    duration: null,
    costBasis: null,
  };
}

function masterCard(option: MasterOption): CardOption {
  return { value: option.code, label: option.name, hint: option.hint };
}

export function optionsFor(catalog: RequestCatalog, key: AnswerKey): CardOption[] {
  switch (key) {
    case 'workType':
      return catalog.workTypes.map(masterCard);
    case 'level':
      return catalog.levels.map((option) => ({
        value: option.id,
        label: option.name,
        hint: option.hint,
      }));
    case 'area':
      return catalog.areas.map((option) => ({
        value: option.id,
        label: option.name,
        hint: option.hint,
      }));
    case 'location':
      return catalog.locations.map((option) => ({
        value: option.id,
        label: option.name,
        hint: option.hint,
      }));
    case 'speed':
      return catalog.speeds.map(masterCard);
    case 'hours':
      return catalog.hours.map(masterCard);
    case 'situation':
      return catalog.situations.map(masterCard);
    case 'duration':
      return catalog.durations.map(masterCard);
    case 'costBasis':
      return catalog.costBases.map(masterCard);
  }
}

export function optionExists(catalog: RequestCatalog, key: AnswerKey, value: string): boolean {
  return optionsFor(catalog, key).some((option) => option.value === value);
}

function chosenFromPage(
  answer: DraftAnswers[AnswerKey],
  source: ChosenAnswer['source'],
): ChosenAnswer | null {
  if (!answer) return null;
  if ('id' in answer) return { value: answer.id, label: answer.name, source };
  return { value: answer.code, label: answer.name, source };
}

export function answersFromPage(page: RequestPage): AnswersState {
  return {
    workType: chosenFromPage(page.answers.workType, 'SAVED'),
    level: chosenFromPage(page.answers.level, 'SAVED'),
    area: chosenFromPage(page.answers.area, 'SAVED'),
    location: chosenFromPage(page.answers.location, 'SAVED'),
    speed: chosenFromPage(page.answers.speed, 'SAVED'),
    hours: chosenFromPage(page.answers.hours, 'SAVED'),
    situation: chosenFromPage(page.answers.situation, 'SAVED'),
    duration: chosenFromPage(page.answers.duration, 'SAVED'),
    costBasis: chosenFromPage(page.answers.costBasis, 'SAVED'),
  };
}

export function draftAnswerInput(answers: AnswersState): DraftAnswerInput {
  return {
    categoryId: answers.level?.value ?? null,
    deploymentId: answers.location?.value ?? null,
    jobFamilyId: answers.area?.value ?? null,
    workTypeCode: answers.workType?.value ?? null,
    speedCode: answers.speed?.value ?? null,
    hoursCode: answers.hours?.value ?? null,
    situationCode: answers.situation?.value ?? null,
    durationCode: answers.duration?.value ?? null,
    costBasisCode: answers.costBasis?.value ?? null,
  };
}

export interface StepProblem {
  key: AnswerKey | 'designation' | 'need' | 'resources';
  message: string;
}

export function stepProblems(
  step: number,
  input: {
    designationId: string | null;
    needText: string;
    resources: number;
    limits: RequestLimits;
    catalog: RequestCatalog;
    answers: AnswersState;
  },
): StepProblem[] {
  const problems: StepProblem[] = [];
  const { designationId, needText, resources, limits, catalog, answers } = input;

  if (step === 1) {
    if (!designationId) {
      problems.push({ key: 'designation', message: 'Pick a role from the list.' });
    }
    if (needText.length > limits.maxNeedLength) {
      problems.push({
        key: 'need',
        message: `The need can be at most ${limits.maxNeedLength} characters.`,
      });
    }
    if (resources < 1 || resources > limits.maxResources) {
      problems.push({
        key: 'resources',
        message: `Choose how many people you need, from 1 to ${limits.maxResources}.`,
      });
    }
    return problems;
  }

  for (const key of STEP_QUESTIONS[step] ?? []) {
    const chosen = answers[key];
    if (key === 'area') {
      if (chosen && !optionExists(catalog, key, chosen.value)) {
        problems.push({
          key,
          message: `${ANSWER_LABELS[key]} "${chosen.label}" is no longer available. Choose another.`,
        });
      }
      continue;
    }
    if (!chosen) {
      problems.push({ key, message: `Choose ${ANSWER_LABELS[key].toLowerCase()}.` });
      continue;
    }
    if (!optionExists(catalog, key, chosen.value)) {
      problems.push({
        key,
        message: `${ANSWER_LABELS[key]} "${chosen.label}" is no longer available. Choose another.`,
      });
    }
  }
  return problems;
}
