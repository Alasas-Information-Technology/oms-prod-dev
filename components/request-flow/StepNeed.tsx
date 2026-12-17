import type { ReactNode } from 'react';
import { MessageCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import StepCard from './steps/Card';

interface StepNeedProps {
  completedChecks: number;
  children: ReactNode;
}

const REQUIRED_CHECKS = 4;

export function StepNeed({ completedChecks, children }: StepNeedProps) {
  return (
    <StepCard
      header={
        <>
          <div className='flex min-w-0 items-start gap-3 sm:gap-4'>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary ring-4 ring-primary/30">
              <MessageCircle className="size-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1 data-wizard-step-heading tabIndex={-1} className="text-base sm:text-lg lg:text-xl font-semibold tracking-tight text-foreground">
                Define your Need
              </h1>
              <p className="text-xs lg:text-[13px] text-muted-foreground">
                Define your outsource workforce requirements.
              </p>
            </div>
          </div>
          <div className='w-full md:w-auto md:min-w-44 shrink-0 bg-secondary rounded-xl sm:rounded-2xl px-4 sm:px-5 py-2.5 flex flex-col gap-2'>
            <span className="font-medium tabular-nums text-surface text-xs">
              {completedChecks} of {REQUIRED_CHECKS}{' '}
              {completedChecks === REQUIRED_CHECKS ? 'Completed' : 'Required Answered'}
            </span>
            <div className='flex gap-1'>
              {Array.from({ length: REQUIRED_CHECKS }, (_, index) => (
                <div
                  key={index}
                  className={cn(
                    'h-1.5 flex-1 gap-1.5 rounded-full',
                    index < completedChecks
                      ? 'bg-primary'
                      : 'bg-muted-foreground/30'
                  )}
                />
              ))}
            </div>
          </div>
        </>
      }
      content={
        <div className="flex w-full min-w-0 flex-col gap-4 sm:gap-6" data-testid="step-need-container">
          {children}
        </div>
      }
    />
  );
}
