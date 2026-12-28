import { cn } from '@/lib/utils';

/** Numbered step badge for accordion section headers; highlights with primary color when completed. */
export function AccordionStepNumber({ step, completed }: { step: number; completed: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-colors',
        completed
          ? 'bg-primary text-secondary ring-2 ring-primary/25'
          : 'border border-border bg-muted text-muted-foreground',
      )}
    >
      {step}
    </span>
  );
}
