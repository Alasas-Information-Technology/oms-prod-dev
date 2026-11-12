"use client";

import React, { useEffect, useRef, useState } from 'react';
import { Check, HelpCircle, Search, Sparkles, X } from 'lucide-react';
import { searchDesignations, readApiError } from '@/lib/request-flow/api';
import type {
  AnswerKey,
  ChosenAnswer,
  ContractRoute,
  CountBand,
  DesignationSummary,
  ExtractSuggestion,
  RequestCatalog,
  RequestLimits,
} from '@/lib/request-flow/types';
import { CardRadioGroup } from './CardRadioGroup';

interface StepNeedProps {
  catalog: RequestCatalog;
  limits: RequestLimits;
  designation: DesignationSummary | null;
  needText: string;
  resources: number;
  preferredRouteCode: string | null;
  suggestions: Partial<Record<AnswerKey, ExtractSuggestion>>;
  suggestedCount: number | null;
  countTouched: boolean;
  answers: Record<AnswerKey, ChosenAnswer | null>;
  advisorName: string;
  onPickDesignation: (designation: DesignationSummary) => void;
  onNeedChange: (value: string) => void;
  onResourcesChange: (value: number) => void;
  onPreferredRouteChange: (value: string | null) => void;
  onAcceptSuggestion: (key: AnswerKey, suggestion: ExtractSuggestion) => void;
}

function bandLabel(band: CountBand): string {
  const people = band.min === 1 && band.max === 1 ? 'person' : 'people';
  return `${band.label} ${people}`;
}

function routeOptions(routes: ContractRoute[]) {
  const options = routes.map((route) => ({
    value: route.routeCode,
    label: route.routeName,
    hint: route.tagline,
    testId: `preferred-route-${route.routeCode}`,
  }));
  options.push({ value: '', label: 'Not sure', hint: null, testId: 'preferred-route-not-sure' });
  return options;
}

export function StepNeed({
  catalog,
  limits,
  designation,
  needText,
  resources,
  preferredRouteCode,
  suggestions,
  suggestedCount,
  countTouched,
  answers,
  advisorName,
  onPickDesignation,
  onNeedChange,
  onResourcesChange,
  onPreferredRouteChange,
  onAcceptSuggestion,
}: StepNeedProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [editingRole, setEditingRole] = useState(false);
  const [results, setResults] = useState<DesignationSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const requestId = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length === 0) {
      setResults([]);
      setSearched(false);
      setSearchError(null);
      return;
    }
    const current = requestId.current + 1;
    requestId.current = current;
    setLoading(true);
    setSearchError(null);
    const timer = setTimeout(() => {
      searchDesignations(trimmed)
        .then((found) => {
          if (requestId.current !== current) return;
          setResults(found);
          setSearched(true);
          setActiveIndex(found.length > 0 ? 0 : -1);
        })
        .catch((error: unknown) => {
          if (requestId.current !== current) return;
          setResults([]);
          setSearched(false);
          setSearchError(readApiError(error).message ?? 'Could not search roles. Try again.');
        })
        .finally(() => {
          if (requestId.current === current) setLoading(false);
        });
    }, 300);
    return () => clearTimeout(timer);
  }, [open, query]);

  function pick(designationOption: DesignationSummary) {
    onPickDesignation(designationOption);
    setOpen(false);
    setEditingRole(false);
    setQuery('');
    setResults([]);
    setSearched(false);
    setActiveIndex(-1);
  }

  function handleSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) setOpen(true);
      if (results.length > 0) setActiveIndex((current) => (current + 1) % results.length);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (results.length > 0) {
        setActiveIndex((current) => (current - 1 + results.length) % results.length);
      }
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      if (activeIndex >= 0 && results[activeIndex]) pick(results[activeIndex]);
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      setActiveIndex(-1);
    }
  }

  const bandIndex = catalog.countBands.findIndex(
    (band) => resources >= band.min && resources <= band.max,
  );
  const selectedBand = bandIndex >= 0 ? catalog.countBands[bandIndex] : null;
  const showExactNumber = resources !== 1;
  const countOptions = catalog.countBands.map((band) => ({
    value: band.label,
    label: bandLabel(band),
    hint: null,
    testId: `count-card-${band.label.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`,
    badge:
      suggestedCount !== null && !countTouched && resources === suggestedCount && bandIndex >= 0
        ? suggestedBadge()
        : null,
  }));
  const selectedCountValue = selectedBand?.label ?? null;
  const suggestionEntries = Object.entries(suggestions) as Array<[AnswerKey, ExtractSuggestion]>;

  function handleBandSelect(label: string) {
    const band = catalog.countBands.find((item) => item.label === label);
    if (!band) return;
    const next = Math.max(1, Math.min(band.min, limits.maxResources));
    onResourcesChange(next);
  }

  return (
    <div className="space-y-8" data-testid="step-need-container">
      <div className="space-y-2">
        <label htmlFor="role-search-input" className="block text-sm font-semibold text-foreground">
          Role or task <span className="text-danger">*</span>
        </label>

        {designation && !editingRole ? (
          <div className="flex flex-wrap items-center gap-2" data-testid="designation-chip">
            <span className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-4 text-sm font-medium text-foreground">
              <Check className="h-4 w-4 text-primary" aria-hidden="true" />
              <span data-testid="designation-chip-name">{designation.name}</span>
            </span>
            <button
              type="button"
              data-testid="designation-change-button"
              onClick={() => {
                setEditingRole(true);
                setOpen(true);
                setQuery('');
                setTimeout(() => inputRef.current?.focus(), 0);
              }}
              className="min-h-[44px] rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Change
            </button>
          </div>
        ) : (
          <div className="relative">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                ref={inputRef}
                id="role-search-input"
                data-testid="role-search-input"
                type="text"
                role="combobox"
                aria-expanded={open}
                aria-controls="role-listbox"
                aria-autocomplete="list"
                aria-activedescendant={
                  open && activeIndex >= 0 && results[activeIndex]
                    ? `role-option-${results[activeIndex].id}`
                    : undefined
                }
                autoComplete="off"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setOpen(true);
                }}
                onFocus={() => setOpen(true)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search a role by name"
                className="h-[44px] w-full rounded-lg border border-border bg-card pl-9 pr-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            {open && query.trim().length > 0 ? (
              <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-border bg-card shadow-lg">
                {loading ? (
                  <p className="px-4 py-3 text-sm text-muted-foreground" role="status">
                    Searching roles…
                  </p>
                ) : searchError ? (
                  <p className="px-4 py-3 text-sm text-danger" role="alert">
                    {searchError}
                  </p>
                ) : results.length === 0 && searched ? (
                  <p className="px-4 py-3 text-sm text-muted-foreground" data-testid="role-empty">
                    No role matches. Ask HR to add it.
                  </p>
                ) : (
                  <ul
                    id="role-listbox"
                    role="listbox"
                    aria-label="Roles"
                    className="max-h-72 overflow-y-auto"
                  >
                    {results.map((option, index) => (
                      <li
                        key={option.id}
                        id={`role-option-${option.id}`}
                        role="option"
                        aria-selected={index === activeIndex}
                        data-testid="role-option"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => pick(option)}
                        onMouseEnter={() => setActiveIndex(index)}
                        className={`cursor-pointer px-4 py-3 text-sm ${
                          index === activeIndex ? 'bg-primary/10' : 'bg-card'
                        }`}
                      >
                        <span className="block font-medium text-foreground">{option.name}</span>
                        {option.summary ? (
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {option.summary}
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}

            {editingRole ? (
              <button
                type="button"
                data-testid="designation-cancel-button"
                onClick={() => {
                  setEditingRole(false);
                  setOpen(false);
                }}
                className="mt-2 inline-flex min-h-[44px] items-center gap-1 text-sm font-medium text-muted-foreground underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Keep the current role</span>
              </button>
            ) : null}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <label htmlFor="need-text-input" className="block text-sm font-semibold text-foreground">
          The need <span className="text-xs font-normal text-muted-foreground">(Optional)</span>
        </label>
        <textarea
          id="need-text-input"
          data-testid="need-text-input"
          value={needText}
          maxLength={limits.maxNeedLength}
          rows={4}
          onChange={(event) => onNeedChange(event.target.value)}
          placeholder="What needs to be delivered, and by when?"
          className="w-full resize-none rounded-lg border border-border bg-card p-3.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <div className="flex flex-col justify-between gap-1 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <span className="flex items-center gap-1">
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Do not type names, personal data or confidential codes.</span>
          </span>
          <span data-testid="need-text-counter" className="shrink-0 font-mono">
            {needText.length} / {limits.maxNeedLength}
          </span>
        </div>
      </div>

      {suggestionEntries.length > 0 ? (
        <div
          data-testid="live-suggestions-box"
          className="space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-4"
        >
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>{advisorName} picked up from your description</span>
          </div>
          <ul className="space-y-2">
            {suggestionEntries.map(([key, suggestion]) => (
              <li
                key={key}
                data-testid={`suggestion-item-${key}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card p-2.5"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground">{suggestion.label}</p>
                  <p className="text-[11px] text-muted-foreground">
                    Matched: {suggestion.matched.join(', ')}
                  </p>
                </div>
                {answers[key] ? (
                  <span className="text-[11px] italic text-muted-foreground">Answered</span>
                ) : (
                  <button
                    type="button"
                    data-testid={`accept-suggestion-${key}`}
                    onClick={() => onAcceptSuggestion(key, suggestion)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Use this</span>
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="space-y-3">
        <span className="block text-sm font-semibold text-foreground">
          How many people? <span className="text-danger">*</span>
        </span>
        <CardRadioGroup
          ariaLabel="How many people"
          options={countOptions}
          selected={selectedCountValue}
          onSelect={handleBandSelect}
          idPrefix="count-band"
          testId="count-band-group"
          columns="three"
        />

        {showExactNumber ? (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <label htmlFor="exact-resources-input" className="text-xs font-medium text-foreground">
              How many exactly?
            </label>
            <input
              id="exact-resources-input"
              data-testid="exact-resources-input"
              type="number"
              inputMode="numeric"
              min={1}
              max={limits.maxResources}
              value={resources}
              onChange={(event) => {
                const parsed = Number.parseInt(event.target.value, 10);
                onResourcesChange(Number.isNaN(parsed) ? 0 : parsed);
              }}
              className="h-[44px] w-24 rounded-lg border border-border bg-card px-3 font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <span className="text-xs text-muted-foreground">Up to {limits.maxResources}</span>
          </div>
        ) : null}
      </div>

      <div className="space-y-3">
        <div className="space-y-1">
          <span className="block text-sm font-semibold text-foreground">
            What did you have in mind?{' '}
            <span className="text-xs font-normal text-muted-foreground">(Optional)</span>
          </span>
          <p className="text-xs text-muted-foreground">
            {advisorName} checks this against all seven routes.
          </p>
        </div>
        <CardRadioGroup
          ariaLabel="What did you have in mind"
          options={routeOptions(catalog.routes)}
          selected={preferredRouteCode ?? ''}
          onSelect={(value) => onPreferredRouteChange(value === '' ? null : value)}
          idPrefix="preferred-route"
          testId="preferred-route-group"
          columns="four"
        />
      </div>
    </div>
  );
}

function suggestedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
      <Sparkles className="h-3 w-3" aria-hidden="true" />
      <span>Suggested from your description</span>
    </span>
  );
}
