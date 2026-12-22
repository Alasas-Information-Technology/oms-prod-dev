'use client';

import { Icon } from '@iconify/react';
import { cn } from '@/lib/utils';

export interface BrainNeedSummary {
  roleName?: string | null;
  resources?: number;
  routeName?: string | null;
}

export function getSummary(summary?: BrainNeedSummary) {
  const resources = summary?.resources;
  const headcount =
    resources == null
      ? null
      : `${resources} ${resources === 1 ? 'person' : 'people'}`;

  return [summary?.roleName, headcount, summary?.routeName].filter(Boolean);
}

interface BrainHeaderProps {
  checks?: boolean[];
  answeredCount: number;
  totalQuestions: number;
  summary?: BrainNeedSummary;
}

/** Step 2 header banner showing the Step 1 context pill and 7-question completion bar. */
export function BrainHeader({
  checks,
  answeredCount,
  totalQuestions,
  summary,
}: BrainHeaderProps) {
  const orderedChecks =
    checks ?? Array.from({ length: totalQuestions }, (_, index) => index < answeredCount);
  const summaryParts = getSummary(summary);
  const allDone = answeredCount === totalQuestions;

  return (
    <>
      <div className="flex min-w-0 items-start gap-3 sm:gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary ring-4 ring-primary/30">
          <Icon icon="hugeicons:artificial-intelligence-02" className="size-5" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h1
              data-wizard-step-heading
              tabIndex={-1}
              className="text-base sm:text-lg lg:text-xl font-semibold tracking-tight text-foreground"
            >
              The Brain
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
            Answer a few questions about what you need.
          </p>
        </div>
      </div>

      <div className="w-full md:w-auto md:min-w-44 shrink-0 bg-secondary rounded-xl sm:rounded-2xl px-4 sm:px-5 py-2.5 flex flex-col gap-2">
        <span className="font-medium tabular-nums text-surface text-xs">
          {answeredCount} of {totalQuestions} {allDone ? 'Completed' : 'Required Answered'}
        </span>
        <div className="flex gap-1" aria-hidden="true" data-testid="brain-progress-bars">
          {orderedChecks.map((isDone, index) => (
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
