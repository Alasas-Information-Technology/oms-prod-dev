import { BriefcaseBusiness } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BrainOptionDetails } from './BrainOptionCard';
import { BrainChoiceQuestion, type ChoiceAnswerProps } from './BrainChoiceQuestion';
import { div } from 'three/src/nodes/math/OperatorNode.js';

export function WorkTypeQuestion(answer: ChoiceAnswerProps) {
  return (
     <BrainChoiceQuestion
      {...answer}
      questionKey="workType"
      gridClassName="grid grid-cols-1 sm:grid-cols-2 gap-3"
      groupClassName='bg-background p-3 rounded-2xl border border-border'
      optionClassName="flex min-h-11 items-start justify-between gap-3 p-3.5 text-left"
      headerAside={<span className="text-xs text-muted-foreground">Pick the primary focus</span>}
      browseCatalog
      renderOption={(option, { selected }) => (
          <BrainOptionDetails
          option={option}
          selected={selected}
          icon={
            <span
              aria-hidden="true"
              className={cn(
                'flex size-9 shrink-0 items-center justify-center rounded-lg group:hover-bg-surface!',
                selected ? 'bg-primary text-secondary' : 'bg-primary/20 text-muted-foreground',
              )}
            >
              <BriefcaseBusiness className="size-4" />
            </span>
          }
        />
      )}
    />
  );
}
