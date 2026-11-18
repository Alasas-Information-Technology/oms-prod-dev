'use client';

import * as React from 'react';
import { LoaderCircle, UserRound } from 'lucide-react';
import { cn } from '@/components/ui/utils';

export function EmployeeDetailLoading({
  title = 'Loading employee details',
  description = 'Retrieving this employee’s profile and employment information.',
  page = false,
  className,
}: {
  title?: string;
  description?: string;
  page?: boolean;
  className?: string;
}) {
  const [takingLonger, setTakingLonger] = React.useState(false);

  React.useEffect(() => {
    setTakingLonger(false);
    const timeout = window.setTimeout(() => setTakingLonger(true), 8000);
    return () => window.clearTimeout(timeout);
  }, [title, description]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={cn('flex w-full flex-col items-center justify-center px-6 py-10 text-center', page && 'min-h-[55dvh]', className)}
    >
      <div aria-hidden="true" className="relative mb-5 flex size-16 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary shadow-xs">
        <UserRound className="size-6" strokeWidth={1.5} />
        <span className="absolute -bottom-1.5 -end-1.5 rounded-full bg-card p-1.5 shadow-xs">
          <LoaderCircle className="size-4 motion-safe:animate-spin" />
        </span>
      </div>
      <p className="text-base font-semibold tracking-tight text-foreground">{title}</p>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>
      {takingLonger && (
        <p className="mt-4 max-w-sm text-xs leading-relaxed text-muted-foreground">
          This is taking longer than usual. We’re still waiting for a response.
        </p>
      )}
    </div>
  );
}
