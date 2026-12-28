'use client';

import type React from 'react';
import { cn } from '@/lib/utils';
import type { CardOption, CardOptionRenderState } from '../../CardRadioGroup';
import styles from '../../RequestEditor.module.css';

export interface BrainCardProps {
  option: CardOption;
  state: CardOptionRenderState;
}

interface BrainCardShellProps {
  state: CardOptionRenderState;
  className?: string;
  children: React.ReactNode;
}

/** Shared accessible radio-button shell for Step 2 option cards. */
export function BrainCardShell({ state, className, children }: BrainCardShellProps) {
  const { selected, disabled, buttonProps } = state;
  const stateClass = disabled
    ? 'cursor-not-allowed border-border/60 bg-muted/40 opacity-60'
    : selected
      ? 'cursor-pointer border-primary bg-primary/10 ring-1 ring-primary'
      : 'cursor-pointer border-border bg-card hover:bg-muted/40 hover:border-primary/40';

  return (
    <button
      {...buttonProps}
      className={cn(
        styles.optionMotion,
        'min-h-11 rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        stateClass,
        className,
      )}
    >
      {children}
    </button>
  );
}

/** Trailing radio selection dot used by Scope and Level cards. */
export function RadioIndicator({ selected }: { selected: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex size-4 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
        selected ? 'border-primary bg-primary/15' : 'border-border',
      )}
    >
      {selected && <span className="size-2 rounded-full bg-primary" />}
    </span>
  );
}
