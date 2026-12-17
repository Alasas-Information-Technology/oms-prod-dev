import { ProfilePreset } from '../ProfilePreset';
import { BrainOptionDetails } from './BrainOptionCard';
import { BrainChoiceQuestion, type PresetChoiceAnswerProps } from './BrainChoiceQuestion';
import { cn } from '@/lib/utils';

export function LevelQuestion({ profile, resetting, onReset, ...answer }: PresetChoiceAnswerProps) {
  return (
    <BrainChoiceQuestion
      {...answer}
      questionKey="level"
      gridClassName="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5"
      optionClassName="flex min-h-11 items-start justify-between gap-3 p-3.5 text-left"
      headerAside={<ProfilePreset profile={profile} resetting={resetting} onReset={onReset} field="LEVEL" />}
      browseCatalog
      headingAside={(optionCount) => (
        <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
          {optionCount} available
        </span>
      )}
      renderOption={(option, { selected }) => 
      <BrainOptionDetails 
      option={option} 
      selected={selected} 
      icon={
        <span className={cn('h-full w-3 rounded-2xl',selected ? 'bg-primary/75' : 'bg-primary/30')}
         
        />
      }
      />
    }
    />
  );
}
