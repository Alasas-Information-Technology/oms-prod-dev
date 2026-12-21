import { Timer } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BrainChoiceQuestion, type ChoiceAnswerProps } from './BrainChoiceQuestion';

export function SpeedQuestion(answer: ChoiceAnswerProps) {
  return (
    <BrainChoiceQuestion
      {...answer}
      questionKey="speed"
      gridClassName="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5"
      optionClassName="relative z-10 flex min-h-11 flex-col items-center justify-center gap-1.5 px-3 py-3.5 text-center"
      headerAside={<span className="text-xs text-muted-foreground">How soon do you need them?</span>}
      beforeOptions={(optionCount) => optionCount > 1 && (
        <div
          aria-hidden="true"
          className="pointer-events-none hidden lg:block absolute left-14 right-14 top-7 border-t-2 border-dashed border-border"
        />
      )}
      renderOption={(option, { selected }) => (
        <>
          <span
            aria-hidden="true"
            className={cn(
              'flex size-8 items-center justify-center rounded-full border transition-colors',
              selected ? 'border-primary bg-primary text-secondary' : 'border-border bg-muted text-muted-foreground',
            )}
          >
            <Timer className="size-4" />
          </span>
          <span className="text-sm font-semibold text-foreground">{option.label}</span>
          {option.hint && <span className="text-xs text-muted-foreground line-clamp-2">{option.hint}</span>}
          {option.badge}
        </>
      )}
    />
  );
}
