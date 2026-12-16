"use client";

import { Search } from 'lucide-react';
import { ChoiceCard } from '@/components/oms/requests/ui/ChoiceCard';
import { Input } from '@/components/ui/input';
import styles from './RequestEditor.module.css';
import React, { useCallback, useRef, useState } from 'react';

export interface CardOption {
  value: string;
  label: string;
  hint?: string | null;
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
  renderOption?: (option: CardOption, state: CardOptionRenderState) => React.ReactNode;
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
}: CardRadioGroupProps) {
  const [query, setQuery] = useState('');
  const searchable = browseCatalog && catalogOptions.length > 6;
  const search = searchable ? query.trim().toLocaleLowerCase() : '';
  const options = search
    ? catalogOptions.filter(({ label, hint }) =>
      label.toLocaleLowerCase().includes(search) || hint?.toLocaleLowerCase().includes(search))
    : catalogOptions;
  const current = searchable ? catalogOptions.find(({ value }) => value === selected) : undefined;
  const selectedIndex = options.findIndex((option) => option.value === selected);
  const [focusIndex, setFocusIndex] = useState(selectedIndex >= 0 ? selectedIndex : 0);
  const groupRef = useRef<HTMLDivElement | null>(null);

  const activeIndex = selectedIndex >= 0 ? selectedIndex : Math.min(focusIndex, options.length - 1);
  const gridClass =
    columns === 'four'
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
      : columns === 'three'
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        : 'grid-cols-1 sm:grid-cols-2';

  const handleGroupKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      const radio = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>('[role="radio"]');
      if (!radio || !groupRef.current) return;
      const radios = Array.from(groupRef.current.querySelectorAll<HTMLButtonElement>('[role="radio"]'));
      const index = radios.indexOf(radio);
      if (index < 0 || options.length === 0) return;

      if (event.key === 'ArrowRight' || event.key === 'ArrowDown' || event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault();
        const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1;
        let idx = (index + step + options.length) % options.length;
        for (let i = 0; i < options.length; i++) {
          if (!options[idx]?.disabled) {
            setFocusIndex(idx);
            radios[idx]?.focus();
            return;
          }
          idx = (idx + step + options.length) % options.length;
        }
        return;
      }
      if (event.key === 'Home') {
        event.preventDefault();
        const firstEnabled = options.findIndex((o) => !o.disabled);
        if (firstEnabled >= 0) {
          setFocusIndex(firstEnabled);
          radios[firstEnabled]?.focus();
        }
        return;
      }
      if (event.key === 'End') {
        event.preventDefault();
        for (let i = options.length - 1; i >= 0; i--) {
          if (!options[i]?.disabled) {
            setFocusIndex(i);
            radios[i]?.focus();
            return;
          }
        }
        return;
      }
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        if (!options[index]?.disabled) onSelect(options[index].value);
      }
    },
    [onSelect, options],
  );

  return (
    <>
      {searchable && (
        searchLayout === 'minimal' ? (
          <div className="relative min-w-0 mb-2.5">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label={`Search ${ariaLabel.toLowerCase()} options`}
              placeholder={`Search ${ariaLabel.toLowerCase()} options`}
              className="min-h-10 pl-9 bg-card text-sm"
            />
          </div>
        ) : (
          <div className={styles.catalogTools}>
            <div className="relative min-w-0">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
                aria-label={`Search ${ariaLabel.toLowerCase()} options`}
                placeholder={`Search ${ariaLabel.toLowerCase()} options`} className="min-h-11 pl-9" />
            </div>
            <div className={styles.catalogMeta}>
              <span role="status">{search ? `${options.length} of ${catalogOptions.length}` : options.length} options</span>
              {current && <span>Selected: <strong>{current.label}</strong></span>}
            </div>
          </div>
        )
      )}
      {browseCatalog && options.length === 0 ? (
        <p className={searchLayout === 'minimal' ? 'text-xs text-muted-foreground' : styles.catalogEmpty}>
          {search ? 'No options match your search.' : 'No options are available.'}
        </p>
      ) : (
        <div
          ref={groupRef}
          role="radiogroup"
          aria-label={ariaLabel}
          data-testid={testId}
          onKeyDown={handleGroupKeyDown}
          className={gridClassName ?? (treatment ? styles.options : `grid ${gridClass} gap-3`)}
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
              tabIndex: isDisabled ? -1 : index === (activeIndex < 0 ? 0 : activeIndex) ? 0 : -1,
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
                  caption={option.hint ?? undefined}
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
