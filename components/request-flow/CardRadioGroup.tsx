"use client";

import { ChoiceCard } from '@/components/oms/requests/ui/ChoiceCard';
import { CardRadioSearch } from './CardRadioSearch';
import styles from './RequestEditor.module.css';
import React, { useState } from 'react';

export interface CardOption {
  value: string;
  startText?: string;
  label: string;
  hint?: string | null;
  meta?: string | null;
  badge?: React.ReactNode;
  testId?: string;
  disabled?: boolean;
  disabledReason?: string | null;
}

export interface CardOptionButtonProps {
  type: 'button';
  role: 'radio';
  'aria-checked': boolean;
  'aria-disabled'?: true;
  disabled?: boolean;
  id: string;
  'data-testid'?: string;
  tabIndex: number;
  onFocus: () => void;
  onClick?: () => void;
}

export interface CardOptionRenderState {
  index: number;
  selected: boolean;
  disabled: boolean;
  buttonProps: CardOptionButtonProps;
}

interface CardRadioGroupProps {
  ariaLabel: string;
  options: CardOption[];
  selected: string | null;
  onSelect: (value: string) => void;
  idPrefix: string;
  testId?: string;
  browseCatalog?: boolean;
  treatment?: 'tiles' | 'rows' | 'compact';
  columns?: 'two' | 'three' | 'four';
  gridClassName?: string;
  searchLayout?: 'tools' | 'minimal';
  appearance?: 'requisition';
  renderOption?: (option: CardOption, state: CardOptionRenderState) => React.ReactNode;
}

const GRID_COLUMNS = {
  two: 'grid-cols-1 sm:grid-cols-2',
  three: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  four: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
};

function nextEnabledIndex(options: CardOption[], start: number, direction: 1 | -1) {
  const count = options.length;
  let index = start;
  for (let visited = 0; visited < count; visited++) {
    index = (index + direction + count) % count;
    if (!options[index].disabled) return index;
  }
  return -1;
}

function navigationIndex(key: string, options: CardOption[], index: number) {
  switch (key) {
    case 'ArrowRight':
    case 'ArrowDown':
      return nextEnabledIndex(options, index, 1);
    case 'ArrowLeft':
    case 'ArrowUp':
      return nextEnabledIndex(options, index, -1);
    case 'Home':
      return nextEnabledIndex(options, options.length - 1, 1);
    case 'End':
      return nextEnabledIndex(options, 0, -1);
    default:
      return null;
  }
}

/**
 * A radio group of cards. Arrow keys move the focus inside the group, Space or
 * Enter selects the focused card (spec W11).
 */
export function CardRadioGroup({
  ariaLabel,
  options: catalogOptions,
  selected,
  onSelect,
  idPrefix,
  testId,
  columns = 'two',
  treatment,
  browseCatalog = false,
  gridClassName,
  searchLayout = 'tools',
  renderOption,
  appearance,
}: CardRadioGroupProps) {
  const [query, setQuery] = useState('');
  const searchable = browseCatalog && catalogOptions.length > 6;
  const search = searchable ? query.trim().toLocaleLowerCase() : '';
  const options = search
    ? catalogOptions.filter(({ label, hint, meta }) =>
      label.toLocaleLowerCase().includes(search) ||
      hint?.toLocaleLowerCase().includes(search) ||
      meta?.toLocaleLowerCase().includes(search))
    : catalogOptions;
  const current = searchable ? catalogOptions.find(({ value }) => value === selected) : undefined;
  const selectedIndex = options.findIndex((option) => option.value === selected);
  const [focusIndex, setFocusIndex] = useState(selectedIndex >= 0 ? selectedIndex : 0);
  const activeIndex = selectedIndex >= 0 ? selectedIndex : Math.max(0, Math.min(focusIndex, options.length - 1));

  function handleGroupKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const radio = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>('[role="radio"]');
    if (!radio) return;
    const radios = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]'));
    const index = radios.indexOf(radio);
    if (index < 0 || options.length === 0) return;

    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (!options[index]?.disabled) onSelect(options[index].value);
      return;
    }

    const nextIndex = navigationIndex(event.key, options, index);
    if (nextIndex === null) return;
    event.preventDefault();
    if (nextIndex < 0) return;
    setFocusIndex(nextIndex);
    radios[nextIndex]?.focus();
  }

  return (
    <>
      {searchable && (
        <CardRadioSearch
          ariaLabel={ariaLabel}
          query={query}
          onQueryChange={setQuery}
          layout={searchLayout}
          matchCount={options.length}
          optionCount={catalogOptions.length}
          selectedLabel={current?.label}
        />
      )}
      {browseCatalog && options.length === 0 ? (
        <p className={searchLayout === 'minimal' ? 'text-xs text-muted-foreground' : styles.catalogEmpty}>
          {search ? 'No options match your search.' : 'No options are available.'}
        </p>
      ) : (
        <div
          role="radiogroup"
          aria-label={ariaLabel}
          data-testid={testId}
          onKeyDown={handleGroupKeyDown}
          className={gridClassName ?? (treatment ? styles.options : `grid ${GRID_COLUMNS[columns]} gap-3`)}
          data-treatment={searchable ? "rows" : treatment}
          data-catalog-list={searchable || undefined}
        >
          {options.map((option, index) => {
            const isSelected = option.value === selected;
            const isDisabled = Boolean(option.disabled);
            const buttonProps: CardOptionButtonProps = {
              type: 'button',
              role: 'radio',
              'aria-checked': isSelected,
              'aria-disabled': isDisabled ? true : undefined,
              id: `${idPrefix}-${option.value || 'none'}`,
              'data-testid': option.testId,
              tabIndex: !isDisabled && index === activeIndex ? 0 : -1,
              onFocus: () => {
                if (!isDisabled) setFocusIndex(index);
              },
            };
            if (renderOption) {
              return renderOption(option, {
                index,
                selected: isSelected,
                disabled: isDisabled,
                buttonProps: {
                  ...buttonProps,
                  disabled: isDisabled,
                  onClick: () => !isDisabled && onSelect(option.value),
                },
              });
            }
            if (treatment && !isDisabled) {
              return (
                <ChoiceCard
                  key={option.value || 'none'}
                  title={option.label}
                  appearance={appearance}
                  startText={option.startText}
                  caption={option.hint ?? undefined}
                  trailingTag={option.meta ?? undefined}
                  badge={option.badge}
                  selected={isSelected}
                  onClick={() => onSelect(option.value)}
                  layout="trailing-indicator"
                  buttonProps={{ ...buttonProps, className: `${styles.optionMotion} min-w-0 p-3.5` }}
                />
              );
            }

            return (
              <button
                key={option.value || 'none'}
                {...buttonProps}
                type="button"
                onClick={() => {
                  if (!isDisabled) onSelect(option.value);
                }}
                className={`min-h-[44px] w-full rounded-xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isDisabled
                    ? 'cursor-not-allowed border-border/60 bg-muted/40 opacity-60'
                    : isSelected
                      ? 'border-primary bg-primary/10 ring-1 ring-primary'
                      : 'border-border bg-card hover:bg-muted/50'
                }`}
              >
                <span className="contents">
                  <span className="flex min-w-0 items-start justify-between gap-2">
                    <span className="text-sm font-semibold text-foreground [overflow-wrap:anywhere]">{option.label}</span>
                    {option.badge ? <span className="shrink-0">{option.badge}</span> : null}
                  </span>
                  {isDisabled && option.disabledReason ? (
                    <span className="mt-1 block text-xs font-medium text-muted-foreground">
                      {option.disabledReason}
                    </span>
                  ) : option.hint ? (
                    <span className="mt-1 block text-xs leading-relaxed text-muted-foreground break-words">
                      {option.hint}
                    </span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
