import { Calendar, CalendarCheck, Clock3, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BrainChoiceQuestion, type ChoiceAnswerProps } from './BrainChoiceQuestion';

const SPEED_ICONS = [Zap, Clock3, Calendar, CalendarCheck];

export function SpeedQuestion(answer: ChoiceAnswerProps) {
  return (
    <BrainChoiceQuestion
      {...answer}
      questionKey="speed"
      gridClassName="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5"
      groupClassName="isolate bg-secondary/5 p-3 rounded-2xl border border-secondary/20"
      optionClassName="flex min-h-11 flex-col items-center justify-start gap-1.5 px-3 py-3.5 text-center"
      headerAside={<span className="text-xs text-muted-foreground">How soon do you need them?</span>}
      beforeOptions={(optionCount) => optionCount > 1 && (
        <div
          aria-hidden="true"
          className="pointer-events-none hidden lg:block absolute left-12 right-12 top-[42px] z-1 border-t-2 border-dashed border-border"
        />
      )}
      renderOption={(option, { index, selected }) => {
        const SpeedIcon = SPEED_ICONS[index % SPEED_ICONS.length];
        return (
          <>
            <span
              aria-hidden="true"
              className={cn(
                'relative z-2 flex size-8 items-center justify-center rounded-full ring-4 ring-card transition-colors',
                selected
                  ? 'bg-primary text-secondary'
                  : 'bg-primary-tint text-secondary dark:bg-muted dark:text-foreground',
              )}
            >
              <SpeedIcon className="size-4" />
            </span>
            <span className="relative z-2 text-sm font-semibold text-foreground">{option.label}</span>
            {option.hint && (
              <span className="relative z-2 text-xs text-muted-foreground line-clamp-2">{option.hint}</span>
            )}
            {option.badge}
          </>
        );
      }}
    />
  );
}
