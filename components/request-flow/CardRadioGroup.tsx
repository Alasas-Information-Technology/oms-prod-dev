"use client";

import React, { useRef, useState } from 'react';
import styles from './RequestWorksheet.module.css';

export interface CardOption {
  value: string;
  label: string;
  hint?: string | null;
  badge?: React.ReactNode;
  testId?: string;
}

interface CardRadioGroupProps {
  ariaLabel: string;
  options: CardOption[];
  selected: string | null;
  onSelect: (value: string) => void;
  idPrefix: string;
  testId?: string;
  layout?: 'list' | 'ladder' | 'index' | 'segments' | 'track';
  columns?: 'two' | 'three' | 'four';
}

/**
 * A radio group of cards. Arrow keys move the focus inside the group, Space or
 * Enter selects the focused card (spec W11).
 */
export function CardRadioGroup({
  ariaLabel,
  options,
  selected,
  onSelect,
  idPrefix,
  testId,
  columns = 'two',
  layout,
}: CardRadioGroupProps) {
  const selectedIndex = options.findIndex((option) => option.value === selected);
  const [focusIndex, setFocusIndex] = useState(selectedIndex >= 0 ? selectedIndex : 0);
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  const activeIndex = selectedIndex >= 0 ? selectedIndex : Math.min(focusIndex, options.length - 1);
  const gridClass =
    columns === 'four'
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
      : columns === 'three'
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        : 'grid-cols-1 sm:grid-cols-2';

  function moveFocus(nextIndex: number) {
    if (options.length === 0) return;
    const wrapped = (nextIndex + options.length) % options.length;
    setFocusIndex(wrapped);
    refs.current[wrapped]?.focus();
    if (layout) onSelect(options[wrapped].value);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      moveFocus(index + 1);
      return;
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      moveFocus(index - 1);
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      moveFocus(0);
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      moveFocus(options.length - 1);
      return;
    }
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      onSelect(options[index].value);
    }
  }

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      data-testid={testId}
      data-choice-layout={layout}
      className={layout ? styles.choices : `grid ${gridClass} gap-3`}
    >
      {options.map((option, index) => {
        const isSelected = option.value === selected;
        return (
          <button
            key={option.value || 'none'}
            ref={(element) => {
              refs.current[index] = element;
            }}
            type="button"
            role="radio"
            aria-checked={isSelected}
            id={`${idPrefix}-${option.value || 'none'}`}
            data-testid={option.testId}
            tabIndex={index === (activeIndex < 0 ? 0 : activeIndex) ? 0 : -1}
            onFocus={() => setFocusIndex(index)}
            onClick={() => onSelect(option.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={layout ? styles.choice : `min-h-[44px] w-full rounded-xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              isSelected
                ? 'border-primary bg-primary/10 ring-1 ring-primary'
                : 'border-border bg-card hover:bg-muted/50'
            }`}
          >
            {layout && <span className={styles.radio} aria-hidden="true" />}
            <span className={layout ? styles.choiceCopy : undefined}>
            <span className="flex items-start justify-between gap-2">
              <span className="text-sm font-semibold text-foreground break-words">{option.label}</span>
              {option.badge ? <span className="shrink-0">{option.badge}</span> : null}
            </span>
            {option.hint ? (
              <span className="mt-1 block text-xs leading-relaxed text-muted-foreground break-words">
                {option.hint}
              </span>
            ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}
