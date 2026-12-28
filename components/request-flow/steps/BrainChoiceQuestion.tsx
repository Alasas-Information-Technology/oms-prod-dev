import type { ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { FlagBadge } from '@/components/oms/requests/ui/FlagBadge';
import { ANSWER_LABELS, optionsFor } from '@/lib/request-flow/answers';
import type { AnswerKey, ChosenAnswer, RequestCatalog } from '@/lib/request-flow/types';
import { CardRadioGroup, type CardOption, type CardOptionRenderState } from '../CardRadioGroup';
import type { ProfilePresetProps } from '../ProfilePreset';
import { BrainOptionCard } from './BrainOptionCard';
import { cn } from '@/lib/utils';

export interface ChoiceAnswerProps {
  catalog: RequestCatalog;
  chosen: ChosenAnswer | null;
  onSelect: (key: AnswerKey, value: string, label: string) => void;
}

export type PresetChoiceAnswerProps = ChoiceAnswerProps & ProfilePresetProps;

interface ChoiceQuestionProps extends ChoiceAnswerProps {
  questionKey: AnswerKey;
  gridClassName: string;
  groupClassName?: string;
  optionClassName: string;
  browseCatalog?: boolean;
  headerAside?: ReactNode;
  headingAside?: (optionCount: number) => ReactNode;
  beforeOptions?: (optionCount: number) => ReactNode;
  renderOption: (option: CardOption, state: CardOptionRenderState) => ReactNode;
}

export function BrainChoiceQuestion({
  questionKey,
  catalog,
  chosen,
  onSelect,
  gridClassName,
  groupClassName,
  optionClassName,
  browseCatalog,
  headerAside,
  headingAside,
  beforeOptions,
  renderOption,
}: ChoiceQuestionProps) {
  const options: CardOption[] = optionsFor(catalog, questionKey).map((option) => ({
    value: option.value,
    label: option.label,
    hint: option.hint,
    testId: `option-card-${questionKey}-${option.value}`,
    badge: null,
  }));

  const isMissingFromCatalog = Boolean(chosen && !options.some((option) => option.value === chosen.value));
  if (chosen && isMissingFromCatalog) {
    options.push({
      value: chosen.value,
      label: chosen.label,
      hint: null,
      testId: `option-card-${questionKey}-unavailable`,
      badge: (
        <span data-testid="unavailable-badge">
          <FlagBadge
            text="Unavailable"
            variant="danger"
            icon={<AlertTriangle className="size-3" aria-hidden="true" />}
            className="gap-1 px-2 text-[10px] font-semibold uppercase tracking-wide"
          />
        </span>
      ),
    });
  }

  const label = ANSWER_LABELS[questionKey];

  return (
    <section
      id={`question-group-${questionKey}`}
      data-testid={`question-group-${questionKey}`}
      className="space-y-3 croll-mt-6 pb-5 pt-0!"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
            <span>{label}</span>
            <span className="text-destructive">*</span>
          </h3>
          {headingAside?.(options.length)}
        </div>
        {headerAside}
      </div>

      <div className={cn("relative", groupClassName)}>
        {beforeOptions?.(options.length)}
        <CardRadioGroup
          ariaLabel={label}
          options={options}
          selected={chosen?.value ?? null}
          idPrefix={`answer-${questionKey}`}
          testId={`radiogroup-${questionKey}`}
          browseCatalog={browseCatalog}
          searchLayout="minimal"
          gridClassName={gridClassName}
          onSelect={(value) => {
            const picked = options.find((option) => option.value === value);
            onSelect(questionKey, value, picked?.label ?? value);
          }}
          renderOption={(option, state) => (
            <BrainOptionCard key={option.value || 'none'} className={optionClassName} state={state}>
              {renderOption(option, state)}
            </BrainOptionCard>
          )}
        />
      </div>

      {isMissingFromCatalog && (
        <p
          className="flex items-center gap-1.5 text-xs text-destructive"
          data-testid={`unavailable-note-${questionKey}`}
        >
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>This answer is no longer in the catalog. Choose another to continue.</span>
        </p>
      )}
    </section>
  );
}
