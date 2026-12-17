import { cn } from '@/lib/utils';
import { BrainChoiceQuestion, type ChoiceAnswerProps } from './BrainChoiceQuestion';

export function HoursQuestion(answer: ChoiceAnswerProps) {
  return (
    <BrainChoiceQuestion
      {...answer}
      questionKey="hours"
      gridClassName="grid grid-cols-1 sm:grid-cols-2 gap-3"
      groupClassName='bg-secondary/5 p-3 rounded-2xl border border-secondary/20'
      optionClassName="flex min-h-11 items-center justify-between gap-3 px-4 py-3 text-left"
      headerAside={<span className="text-xs text-muted-foreground">Select schedule model</span>}
      renderOption={(option, { index, selected }) => {
        const activeBars = Math.max(2, Math.min(8, (index + 1) * 2));
        return (
          <>
            <div className="min-w-0 min-h-10 space-y-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-sm font-semibold text-foreground">{option.label}</span>
                {option.badge}
              </div> 
              {option.hint && <p className="text-xs text-muted-foreground">{option.hint}</p>}
            </div>
            <div className="flex shrink-0 items-center gap-0.5" aria-hidden="true">
              {Array.from({ length: 8 }).map((_, barIdx) => (
                <span
                  key={barIdx}
                  className={cn(
                    'h-4 w-1 rounded-full transition-colors',
                    barIdx < activeBars ? (selected ? 'bg-primary' : 'bg-primary/80') : 'bg-border',
                  )}
                />
              ))}
            </div>
          </>
        );
      }}
    />
  );
}
