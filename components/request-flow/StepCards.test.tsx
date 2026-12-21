/** @vitest-environment jsdom */
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { emptyAnswers } from '@/lib/request-flow/answers';
import type { RequestCatalog } from '@/lib/request-flow/types';
import { StepCards } from './StepCards';

afterEach(cleanup);

function makeCatalog(): RequestCatalog {
  return {
    routes: [{ routeCode: 'X', routeName: 'Route X' }],
    levels: [
      { id: 'cat-1', name: 'Junior', hint: '0-2 yrs' },
      { id: 'cat-2', name: 'Senior', hint: '5+ yrs' },
    ],
    locations: [{ id: 'dep-1', name: 'On-site', hint: 'Office' }],
    workTypes: [
      { code: 'OPS', name: 'Operations', hint: 'Day-to-day' },
      { code: 'PRJ', name: 'Project', hint: 'Fixed scope' },
    ],
    speeds: [{ code: 'STD', name: 'Standard', hint: '4 weeks' }],
    hours: [{ code: 'FT', name: 'Full time', hint: '40h/wk' }],
    situations: [{ code: 'NEW', name: 'New need', hint: 'Expansion' }],
    durations: [],
    durationStops: [
      { value: 2, unit: 'WEEK', label: '2 weeks', months: 0.5 },
      { value: 3, unit: 'MONTH', label: '3 months', months: 3 },
      { value: 6, unit: 'MONTH', label: '6 months', months: 6 },
    ],
    costBases: [],
    fundingTypes: [],
  } as unknown as RequestCatalog;
}

describe('StepCards (Step 2 - The Brain)', () => {
  it('renders section counts, Step 1 summary, and allows card click + keyboard selection', () => {
    const onSelect = vi.fn();
    const answers = {
      ...emptyAnswers(),
      workType: { value: 'OPS', label: 'Operations', source: 'USER' as const },
    };

    render(
      <StepCards
        catalog={makeCatalog()}
        data={{
          answers,
          durationValue: 3,
          durationUnit: 'MONTH',
          step1Summary: { roleName: 'Cloud Engineer', resources: 2, routeName: 'Route X' },
        }}
        actions={{
          onSelect,
          onDurationChange: vi.fn(),
        }}
      />,
    );

    expect(screen.getByTestId('step-need-summary').textContent).toBe('Cloud Engineer · 2 people · Route X');
    expect(screen.getByText('2 of 7 Required Answered')).toBeTruthy();
    expect(screen.getByText('1 / 3 answered')).toBeTruthy();
    expect(screen.getByText('1 / 2 answered')).toBeTruthy();

    fireEvent.click(screen.getByTestId('option-card-level-cat-2'));
    expect(onSelect).toHaveBeenCalledWith('level', 'cat-2', 'Senior');

    const firstWorkType = screen.getByTestId('option-card-workType-OPS');
    firstWorkType.focus();
    fireEvent.keyDown(firstWorkType, { key: 'ArrowRight' });
    const nextWorkType = screen.getByTestId('option-card-workType-PRJ');
    expect(document.activeElement).toBe(nextWorkType);
    fireEvent.keyDown(nextWorkType, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith('workType', 'PRJ', 'Project');
  });

  it('shows unavailable fallback when saved answer is no longer in catalog', () => {
    const answers = {
      ...emptyAnswers(),
      speed: { value: 'LEGACY_FAST', label: 'Same day', source: 'SAVED' as const },
    };

    render(
      <StepCards
        catalog={makeCatalog()}
        data={{
          answers,
          durationValue: null,
          durationUnit: null,
        }}
        actions={{
          onSelect: vi.fn(),
          onDurationChange: vi.fn(),
        }}
      />,
    );

    expect(screen.getByTestId('option-card-speed-unavailable')).toBeTruthy();
    expect(screen.getByTestId('unavailable-badge')).toBeTruthy();
    expect(screen.getByTestId('unavailable-note-speed')).toBeTruthy();
  });

  it('wires profile resets and selections to the answer owned by each question', () => {
    const onReset = vi.fn();
    const onSelect = vi.fn();

    render(
      <StepCards
        catalog={makeCatalog()}
        data={{
          answers: emptyAnswers(),
          durationValue: null,
          durationUnit: null,
          profile: {
            salaryGradeId: 'SG1',
            profileCode: null,
            profileName: null,
            changed: ['LEVEL', 'LOCATION'],
          },
        }}
        actions={{ onSelect, onDurationChange: vi.fn(), onReset }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reset Level' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reset Location' }));
    expect(onReset.mock.calls).toEqual([['LEVEL'], ['LOCATION']]);

    fireEvent.click(screen.getByTestId('option-card-location-dep-1'));
    fireEvent.click(screen.getByTestId('option-card-speed-STD'));
    fireEvent.click(screen.getByTestId('option-card-hours-FT'));
    fireEvent.click(screen.getByTestId('option-card-situation-NEW'));
    expect(onSelect.mock.calls).toEqual([
      ['location', 'dep-1', 'On-site'],
      ['speed', 'STD', 'Standard'],
      ['hours', 'FT', 'Full time'],
      ['situation', 'NEW', 'New need'],
    ]);
  });

  it('supports WEEK duration suggestion without falsely selecting a matching MONTH stop', () => {
    const onDurationChange = vi.fn();

    const { rerender } = render(
      <StepCards
        catalog={makeCatalog()}
        data={{
          answers: emptyAnswers(),
          durationValue: null,
          durationUnit: null,
          durationSuggestion: { value: 2, unit: 'WEEK', label: '2 weeks', months: 0.5 },
        }}
        actions={{
          onSelect: vi.fn(),
          onDurationChange,
        }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Use suggested 2 weeks/i }));
    expect(onDurationChange).toHaveBeenCalledWith({
      value: 2,
      unit: 'WEEK',
      label: '2 weeks',
      months: 0.5,
    });

    rerender(
      <StepCards
        catalog={makeCatalog()}
        data={{
          answers: emptyAnswers(),
          durationValue: 3,
          durationUnit: 'WEEK',
        }}
        actions={{
          onSelect: vi.fn(),
          onDurationChange,
        }}
      />,
    );

    expect(screen.getByText(/Current engagement period: 3 weeks/i)).toBeTruthy();
    expect(screen.getByTestId('option-card-duration-3').getAttribute('aria-checked')).toBe('false');
  });
});
