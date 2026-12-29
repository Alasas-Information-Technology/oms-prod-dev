import { Building2, Globe2, MapPin, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ProfilePreset } from '../ProfilePreset';
import { BrainChoiceQuestion, type PresetChoiceAnswerProps } from './BrainChoiceQuestion';

const locationIcons = [Building2, Globe2, MapPin, Sparkles];

export function LocationQuestion({ profile, resetting, onReset, ...answer }: PresetChoiceAnswerProps) {
  return (
    <BrainChoiceQuestion
      {...answer}
      questionKey="location"
      gridClassName="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5"
      groupClassName='bg-background p-3 border border-border rounded-2xl'
      optionClassName="flex min-h-11 items-center gap-2.5 px-3 py-2.5 text-left"
      headerAside={<ProfilePreset profile={profile} resetting={resetting} onReset={onReset} field="LOCATION" />}
      browseCatalog
      renderOption={(option, { index, selected }) => {
        const LocationIcon = locationIcons[index % locationIcons.length];
        return (
          <>
            <span
              aria-hidden="true"
              className={cn(
                'flex size-8 shrink-0 items-center justify-center rounded-lg',
                selected ? 'bg-primary text-secondary' : 'bg-primary/20 text-muted-foreground',
              )}
            >
              <LocationIcon className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-foreground">{option.label}</div>
              {option.hint && <div className="truncate text-xs text-muted-foreground">{option.hint}</div>}
              {option.badge}
            </div>
          </>
        );
      }}
    />
  );
}
