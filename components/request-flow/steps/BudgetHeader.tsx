'use client';

import { Icon } from '@iconify/react';
import { cn } from '@/lib/utils';
import { getSummary, type BrainNeedSummary } from './BrainHeader';

interface BudgetHeaderProps {
  checks: boolean[];
  summary?: BrainNeedSummary;
}

/** Step 3 header banner showing Step 1 context pill and positional budget completion bars. */
export function BudgetHeader({ checks, summary }: BudgetHeaderProps) {
  const summaryParts = getSummary(summary);
  const completedCount = checks.filter(Boolean).length;
  const totalCount = checks.length;
  const allDone = completedCount === totalCount;

  return (
    <>
      <div className="flex min-w-0 items-start gap-3 sm:gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary ring-4 ring-primary/30">
          <Icon icon="solar:wallet-money-broken" className="text-2xl" />
        </div>
        <div className="min-w-0 flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h1
              data-wizard-step-heading
              tabIndex={-1}
              className="text-base sm:text-lg lg:text-xl font-semibold tracking-tight text-foreground"
            >
              Budget
            </h1>
            {summaryParts.length > 0 && (
              <span
                data-testid="step-need-summary"
                className="inline-flex max-w-full flex-wrap items-center rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-foreground"
              >
                {summaryParts.join(' · ')}
              </span>
            )}
          </div>
          <p className="text-xs lg:text-[13px] text-muted-foreground">
            Assign grades for your headcount and specify where the funding comes from.
          </p>
        </div>
      </div>

      <div className="w-full md:w-auto md:min-w-44 shrink-0 bg-secondary rounded-xl sm:rounded-2xl px-4 sm:px-5 py-2.5 flex flex-col gap-2">
        <span className="font-medium tabular-nums text-surface text-xs">
          {completedCount} of {totalCount} {allDone ? 'Completed' : 'Required Answered'}
        </span>
        <div className="flex gap-1" aria-hidden="true" data-testid="step-budget-progress-bars">
          {checks.map((isDone, index) => (
            <div
              key={index}
              data-complete={isDone ? 'true' : 'false'}
              className={cn(
                'h-1.5 flex-1 rounded-full',
                isDone ? 'bg-primary' : 'bg-muted-foreground/30',
              )}
            />
          ))}
        </div>
      </div>
    </>
  );
}
