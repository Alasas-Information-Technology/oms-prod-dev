import { describe, expect, it } from 'vitest';
import {
  buildAutosavePayload,
  createInitialWizardState,
  wizardReducer,
} from './wizardReducer';
import type { AutosaveDraftResult, RequestPage } from '@/lib/request-flow/types';

function makePage(overrides: Partial<RequestPage> = {}): RequestPage {
  return {
    id: 'req-1',
    lineId: 'line-1',
    requisitionNo: 'REQ-1',
    version: 3,
    wizardStep: 2,
    status: 'DRAFT',
    role: { id: 'des-1', code: 'ENG', name: 'Engineer' },
    answers: {
      workType: { code: 'OPS', name: 'Operations' },
      level: { id: 'cat-1', name: 'Professional' },
      location: { id: 'dep-1', name: 'On-site' },
    },
    resources: 2,
    routeInMind: 'X',
    jobFamilyId: 'fam-1',
    salaryGradeId: 'sg-1',
    jdAdditionalText: 'Need a cloud engineer.',
    ...overrides,
  } as RequestPage;
}

describe('wizardReducer', () => {
  it('hydrates Step 1 and Step 2 state from APPLY_PAGE', () => {
    const initial = createInitialWizardState(null);
    const next = wizardReducer(initial, { type: 'APPLY_PAGE', page: makePage() });

    expect(next.draftId).toBe('req-1');
    expect(next.step).toBe(2);
    expect(next.resources).toBe(2);
    expect(next.countTouched).toBe(true);
    expect(next.answers.workType?.value).toBe('OPS');
    expect(next.scoringLines).toHaveLength(1);
    expect(next.scoringLines[0].lineId).toBe('line-1');
  });

  it('clears dependent profile fields on CHANGE_JOB_FAMILY', () => {
    const loaded = wizardReducer(createInitialWizardState(), {
      type: 'APPLY_PAGE',
      page: makePage(),
    });
    const next = wizardReducer(loaded, {
      type: 'CHANGE_JOB_FAMILY',
      jobFamilyId: 'fam-2',
      familyName: 'Finance',
    });

    expect(next.jobFamilyId).toBe('fam-2');
    expect(next.salaryGradeId).toBeNull();
    expect(next.designation).toBeNull();
    expect(next.scoringLines).toEqual([]);
    expect(next.familyWeightNotice).toContain('Finance');
    expect(next.jdNote).toContain('additional text');
  });

  it('populates designation, level, and location on first-time profile APPLY_AUTOSAVE_RESULT', () => {
    const loaded = wizardReducer(createInitialWizardState(), {
      type: 'APPLY_PAGE',
      page: makePage({ salaryGradeId: null, role: null }),
    });
    const sent = buildAutosavePayload(loaded, 1, 3, 10);
    const next = wizardReducer(loaded, {
      type: 'APPLY_AUTOSAVE_RESULT',
      sentPayload: sent,
      result: {
        version: 4,
        wizardStep: 1,
        savedAt: '2026-12-16T00:00:00Z',
        salaryGradeId: 'sg-new',
        profile: {
          jobLevel: { designationId: 'des-9', name: 'Lead Architect' },
          category: { categoryId: 'cat-9', code: 'EXEC' },
          deployment: { deploymentId: 'dep-9', name: 'Hybrid' },
        },
      } as unknown as AutosaveDraftResult,
    });

    expect(next.salaryGradeId).toBe('sg-new');
    expect(next.designation?.name).toBe('Lead Architect');
    expect(next.answers.level?.value).toBe('cat-9');
    expect(next.answers.location?.value).toBe('dep-9');
  });

  it('clears matching Brain validation issues on UPDATE_ANSWER and CHANGE_DURATION', () => {
    let state = wizardReducer(createInitialWizardState(), {
      type: 'SET_BRAIN_ISSUES',
      issues: [
        { step: 2, question: 'speed', code: 'REQUIRED', message: 'Pick speed' },
        { step: 2, question: 'duration', code: 'REQUIRED', message: 'Pick duration' },
      ],
    });
    state = wizardReducer(state, {
      type: 'UPDATE_ANSWER',
      key: 'speed',
      answer: { value: 'FAST', label: 'Fast', source: 'USER' },
    });
    expect(state.brainIssues.map((i) => i.question)).toEqual(['duration']);

    state = wizardReducer(state, {
      type: 'CHANGE_DURATION',
      stop: { value: 6, unit: 'MONTH', months: 6, label: '6 months' },
    });
    expect(state.brainIssues).toEqual([]);
    expect(state.durationValue).toBe(6);
  });
});
