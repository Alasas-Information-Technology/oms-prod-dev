/** @vitest-environment jsdom */
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LineScoring } from '@/lib/request-flow/types';
import { BrainScoringWeights } from './ScoringWeights';

vi.mock('@/lib/request-flow/api', () => ({
  saveLineWeights: vi.fn().mockResolvedValue({
    jobFamilyId: 'fam-1',
    state: 'TOTAL_NOT_100',
    totalPct: 100.5,
    overallPassMark: null,
    weightingProfile: null,
    flexis: { available: false, stale: false, noAdviceText: null },
    pillars: [],
  }),
  applyLineWeights: vi.fn(),
  readApiError: () => ({ message: 'Error' }),
}));

function makeScoring(): LineScoring {
  const specs = [
    { code: 'KNOWLEDGE', name: 'Knowledge', weight: 25 },
    { code: 'SKILLS', name: 'Skills', weight: 20 },
    { code: 'COMPETENCIES', name: 'Competencies', weight: 20 },
    { code: 'RESPONSIBILITY', name: 'Responsibility', weight: 10 },
    { code: 'CERTIFICATIONS', name: 'Certifications', weight: 10 },
    { code: 'EXPERIENCE', name: 'Work Experience', weight: 15 },
  ];
  return {
    jobFamilyId: 'fam-1',
    state: 'OK',
    totalPct: 100,
    overallPassMark: null,
    weightingProfile: null,
    flexis: { available: false, stale: false, noAdviceText: null },
    pillars: specs.map(({ code, name, weight }) => ({
      pillarCode: code,
      pillarName: name,
      familyWeight: weight,
      flexisWeight: null,
      flexisReason: null,
      weightPct: weight,
      source: 'FAMILY',
      min: 0,
      max: 100,
      step: 0.5,
      minPassingScore: null,
    })),
  };
}

afterEach(cleanup);

describe('BrainScoringWeights', () => {
  it('bounds each slider to ±5 around family default, steps by ±0.5 on click, and reflects overflow in the donut chart', () => {
    const onBusy = vi.fn();
    const onSaved = vi.fn();
    const onDraftTotalChange = vi.fn();

    render(
      <BrainScoringWeights
        scoring={makeScoring()}
        actions={{
          requestId: 'req-1',
          lineId: 'line-1',
          issues: [],
          onBusy,
          onSaved,
          onDraftTotalChange,
        }}
      />,
    );

    const sliders = screen.getAllByRole('slider');
    expect(sliders).toHaveLength(6);
    expect(sliders[0]).toHaveAttribute('min', '20');
    expect(sliders[0]).toHaveAttribute('max', '30');
    expect(sliders[0]).toHaveAttribute('step', '0.5');

    const incBtn = screen.getByRole('button', { name: 'Increase Knowledge by 0.5' });
    const decBtn = screen.getByRole('button', { name: 'Decrease Knowledge by 0.5' });

    fireEvent.click(incBtn);
    expect(sliders[0]).toHaveValue('25.5');
    expect(onDraftTotalChange).toHaveBeenLastCalledWith(100.5);
    expect(onBusy).toHaveBeenLastCalledWith(true);
    expect(screen.getByRole('img', { name: /totaling 100.5%/i })).toBeInTheDocument();
    expect(screen.getByText('Over by 0.5%')).toBeInTheDocument();
    expect(screen.getByText(/Weights must total 100%/i)).toBeInTheDocument();

    // Clicking + up to +5 cap stops at 30 (default 25 + 5)
    for (let i = 0; i < 12; i++) {
      fireEvent.click(incBtn);
    }
    expect(sliders[0]).toHaveValue('30');
    expect(incBtn).toBeDisabled();

    // Locking freezes -, +, and slider
    fireEvent.click(screen.getByRole('button', { name: 'Lock Knowledge' }));
    expect(decBtn).toBeDisabled();
    expect(sliders[0]).toBeDisabled();
  });
});
