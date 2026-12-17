import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import type { CardOption, CardOptionRenderState } from '../CardRadioGroup';
import styles from '../RequestEditor.module.css';

interface BrainOptionCardProps {
  state: CardOptionRenderState;
  className: string;
  children: ReactNode;
}

export function BrainOptionCard({ state, className, children }: BrainOptionCardProps) {
  const { selected, disabled, buttonProps } = state;
  const cardStateClass = disabled
    ? 'cursor-not-allowed border-border/60 bg-muted/40 opacity-60'
    : selected
      ? 'cursor-pointer border border-primary bg-primary/10 ring-[.75px] ring-primary/75 shadow-[0_0_15px_color-mix(in_oklab,#18e6e4_20%,transparent)]'
      : 'cursor-pointer border-border bg-card hover:bg-primary/10 hover:border-primary/75 group';

  return (
    <button
      {...buttonProps}
      className={cn(
        styles.optionMotion,
        'rounded-xl border-[.75px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        className,
        cardStateClass,
      )}
    >
      {children}
    </button>
  );
}

// Work Type and Level share the label layout and trailing radio indicator.
export function BrainOptionDetails({ option, selected, icon }: {
  option: CardOption;
  selected: boolean;
  icon?: ReactNode;
}) {
  return (
    <>
      <div className="flex h-full min-w-0 items-start gap-3">
        {icon}
        <div className="min-w-0 space-y-0.5">
          <div className="text-sm font-semibold text-foreground">{option.label}</div>
          {option.hint && <p className="text-xs text-muted-foreground">{option.hint}</p>}
          {option.badge && <div className="pt-1">{option.badge}</div>}
        </div>
      </div>
      <span
        aria-hidden="true"
        className={cn(
          'inline-flex size-4 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
          selected ? 'border-primary bg-primary/15' : 'border-border',
        )}
      >
        {selected && <span className="size-2 rounded-full bg-primary" />}
      </span>
    </>
  );
}
