import { Workflow } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BrainChoiceQuestion, type ChoiceAnswerProps } from './BrainChoiceQuestion';

export function SituationQuestion(answer: ChoiceAnswerProps) {
  return (
    <BrainChoiceQuestion
      {...answer}
      questionKey="situation"
      gridClassName="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5"
      groupClassName='bg-accent/5 p-3 rounded-2xl border border-accent/20'
      optionClassName="flex min-h-11 items-center gap-2.5 px-3 py-2.5 text-left"
      headerAside={<span className="text-xs text-muted-foreground">What is driving this request?</span>}
      renderOption={(option, { selected }) => (
        <>
          <span
            aria-hidden="true"
            className={cn(
              'flex size-7 shrink-0 items-center justify-center rounded-md',
              selected ? 'bg-primary text-secondary' : 'bg-muted text-muted-foreground',
            )}
          >
            <Workflow className="size-3.5" />
          </span>
          <div className="min-w-0 flex-1">
            <span className="text-xs font-semibold text-foreground">{option.label}</span>
            {option.hint && <span className="ml-1.5 text-xs text-muted-foreground">· {option.hint}</span>}
            {option.badge && <div className="mt-1">{option.badge}</div>}
          </div>
        </>
      )}
    />
  );
}
