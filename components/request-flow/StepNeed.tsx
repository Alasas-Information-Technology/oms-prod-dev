"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  HelpCircle,
  MessageCircle,
  Search,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { searchDesignations, readApiError } from '@/lib/request-flow/api';
import { ANSWER_LABELS } from '@/lib/request-flow/answers';
import type {
  AnswerKey,
  ChosenAnswer,
  ContractRoute,
  DesignationSummary,
  ExtractSuggestion,
  RequestCatalog,
  RequestLimits,
} from '@/lib/request-flow/types';
import styles from './RequestEditor.module.css';
import { CardRadioGroup } from './CardRadioGroup';
import { AiBlobWarpAvatar } from '../ui/ai-blob-warp';
import { HaloCard, HaloCardHeader } from '../ui/halo-card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Card, CardHeader } from '../ui/card';
import { SuggestionChips } from '@/components/oms/requests/ui/SuggestionChips';
import { NumberFlowInput } from '@/components/oms/requests/ui/NumberFlowInput';
import { cn } from '@/lib/utils';

interface StepNeedProps {
  editDesign?: boolean;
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

function routeOptions(routes: ContractRoute[]) {
  const options = routes.map((route) => ({
    value: route.routeCode,
    label: route.routeName,
    hint: route.startText
      ? `${route.tagline ? `${route.tagline} · ` : ''}Starts in ${route.startText}`
      : route.tagline,
    testId: `preferred-route-${route.routeCode}`,
  }));
  options.push({ value: '', label: 'Not sure', hint: null, testId: 'preferred-route-not-sure' });
  return options;
}

interface QuestionMeta {
  step: number;
  stepLabel: string;
  fieldLabel: string;
  explanation: string;
}

const QUESTION_META: Record<string, QuestionMeta> = {
  workType: {
    step: 2,
    stepLabel: 'Step 2',
    fieldLabel: 'Type of work',
    explanation: 'Pre-fills whether work is Statement of Work (SOW), time & materials, or staff augmentation.',
  },
  speed: {
    step: 4,
    stepLabel: 'Step 4',
    fieldLabel: 'Timeline & Urgency',
    explanation: 'Pre-fills how quickly you need resources onboarded (immediate start, standard, or flexible).',
  },
  hours: {
    step: 5,
    stepLabel: 'Step 5',
    fieldLabel: 'Working hours',
    explanation: 'Pre-fills position work schedule (standard business hours, shifts, or flexible coverage).',
  },
  situation: {
    step: 6,
    stepLabel: 'Step 6',
    fieldLabel: 'Work arrangement',
    explanation: 'Pre-fills workplace placement (on-site, hybrid, remote, or surge/peak demand).',
  },
  duration: {
    step: 6,
    stepLabel: 'Step 6',
    fieldLabel: 'Contract duration',
    explanation: 'Pre-fills estimated engagement length (e.g. 1–3 months, 6+ months, or ongoing).',
  },
  costBasis: {
    step: 7,
    stepLabel: 'Step 7',
    fieldLabel: 'Pricing structure',
    explanation: 'Pre-fills budget model (fixed-fee deliverable, monthly retainer, or hourly rate).',
  },
};

function getQuestionMeta(key: string): QuestionMeta {
  if (QUESTION_META[key]) return QUESTION_META[key];
  const label = ANSWER_LABELS[key as AnswerKey] ?? key;
  return {
    step: 2,
    stepLabel: 'Wizard',
    fieldLabel: label,
    explanation: `Pre-fills the "${label}" answer for upcoming requisition steps.`,
  };
}

function getQuestionIcon(key: string) {
  switch (key) {
    case 'workType':
      return <Briefcase className="size-3.5 shrink-0" aria-hidden="true" />;
    case 'speed':
      return <Zap className="size-3.5 shrink-0" aria-hidden="true" />;
    case 'hours':
      return <Clock className="size-3.5 shrink-0" aria-hidden="true" />;
    case 'situation':
      return <Building2 className="size-3.5 shrink-0" aria-hidden="true" />;
    case 'duration':
      return <Calendar className="size-3.5 shrink-0" aria-hidden="true" />;
    case 'costBasis':
      return <Coins className="size-3.5 shrink-0" aria-hidden="true" />;
    default:
      return <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />;
  }
}

export function StepNeed({
  editDesign,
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
    if (trimmed.length === 0) return;
    const current = requestId.current + 1;
    requestId.current = current;
    const timer = setTimeout(() => {
      setLoading(true);
      setSearchError(null);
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

  const isOutOfLimits = resources < 1 || resources > limits.maxResources;
  let validationMessage: string | null = null;
  if (resources < 1) {
    validationMessage = 'Please specify at least 1 person.';
  } else if (resources > limits.maxResources) {
    validationMessage = `Company policy limits requisitions to at most ${limits.maxResources} people.`;
  }

  const presetChips = useMemo(() => {
    const defaultMilestones = [1, 2, 3, 5, 10];
    return defaultMilestones.filter((n) => n <= limits.maxResources);
  }, [limits.maxResources]);

  const suggestionEntries = Object.entries(suggestions) as Array<[AnswerKey, ExtractSuggestion]>;

  return (
    <Card>
      <CardHeader className='mb-4 flex gap-3 items-center'>
        <div className="flex justify-center items-center h-12 w-12 rounded-full bg-secondary">
          <MessageCircle className='text-primary' />
        </div>
        <div className="">
          <h1 className='text-nold'>Define your Need</h1>
          <p className='text-muted-foreground'>Define your outsource workforce requirements.</p>

        </div>
      </CardHeader>
      <div className="space-y-8" data-testid="step-need-container">
        {/* ── Role or Task Section ─────────────────────────────────── */}

        <div className="space-y-2">
          <Label
            htmlFor="role-search-input"
            className="text-sm font-semibold text-foreground flex items-center gap-1"
          >
            <span>Designation or Equivalent</span>
            <span className="text-destructive">*</span>
          </Label>

          {designation && !editingRole ? (
            <div className="flex flex-wrap items-center gap-2" data-testid="designation-chip">
              <Badge
                variant="default"
                tone="accent"
                className="min-h-[40px] rounded-full px-4 text-sm font-medium gap-2 border-primary/40 bg-primary/10 text-foreground shadow-2xs"
              >
                <Check className="h-4 w-4 text-primary" aria-hidden="true" />
                <span data-testid="designation-chip-name">{designation.name}</span>
              </Badge>
              <Button
                type="button"
                variant="link"
                effect="underline"
                size="sm"
                data-testid="designation-change-button"
                onClick={() => {
                  setEditingRole(true);
                  setOpen(true);
                  setQuery('');
                  setTimeout(() => inputRef.current?.focus(), 0);
                }}
              >
                Change
              </Button>
            </div>
          ) : (
            <div className="relative">
              <Input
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
                  const val = event.target.value;
                  setQuery(val);
                  setOpen(true);
                  if (val.trim().length === 0) {
                    setResults([]);
                    setSearched(false);
                    setSearchError(null);
                  }
                }}
                onFocus={() => setOpen(true)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search a role by name"
                startIcon={<Search className="h-4 w-4" />}
                inputSize="md"
                className="h-[44px] bg-card text-foreground"
              />

              {open && query.trim().length > 0 ? (
                <Card
                  padding="none"
                  surface="glass"
                  className="absolute z-20 mt-1 w-full overflow-hidden border border-border/80 shadow-xl"
                >
                  {loading ? (
                    <p className="px-4 py-3 text-sm text-muted-foreground" role="status">
                      Searching roles…
                    </p>
                  ) : searchError ? (
                    <p className="px-4 py-3 text-sm text-destructive" role="alert">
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
                      className="max-h-72 overflow-y-auto divide-y divide-border/30"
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
                          className={cn(
                            "cursor-pointer px-4 py-3 text-sm transition-colors",
                            index === activeIndex ? "bg-primary/10 text-primary" : "hover:bg-muted/50 text-foreground"
                          )}
                        >
                          <span className="block font-medium">{option.name}</span>
                          {option.summary ? (
                            <span className="mt-0.5 block text-xs text-muted-foreground">
                              {option.summary}
                            </span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              ) : null}

              {editingRole ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  data-testid="designation-cancel-button"
                  onClick={() => {
                    setEditingRole(false);
                    setOpen(false);
                  }}
                  className="mt-2 h-auto p-0 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-transparent"
                >
                  <X className="h-4 w-4 mr-1" aria-hidden="true" />
                  <span>Keep the current role</span>
                </Button>
              ) : null}
            </div>
          )}
        </div>

        {/* ── The Need Description Section ─────────────────────────── */}
        <div className="space-y-2">
          <Label
            htmlFor="need-text-input"
            className="text-sm font-semibold text-foreground flex items-center gap-1.5"
          >
            <span>The need</span>
            <span className="text-xs font-normal text-muted-foreground">(Optional)</span>
          </Label>
          <Textarea
            id="need-text-input"
            data-testid="need-text-input"
            value={needText}
            maxLength={limits.maxNeedLength}
            rows={4}
            onChange={(event) => onNeedChange(event.target.value)}
            placeholder="What needs to be delivered, and by when?"
            className="resize-none bg-card text-sm"
          />
          <div className="flex flex-col justify-between gap-1 text-xs text-muted-foreground sm:flex-row sm:items-center">
            <span className="flex items-center gap-1">
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Do not type names, personal data or confidential codes.</span>
            </span>
            <span data-testid="need-text-counter" className="shrink-0 tabular-nums">
              {needText.length} / {limits.maxNeedLength}
            </span>
          </div>
        </div>

        {/* ── Resource Count Section ────────────────────────────────── */}
        <div className="space-y-3">
          <div className="space-y-1">
            <Label
              htmlFor="exact-resources-input"
              className="text-sm font-semibold text-foreground flex items-center gap-1"
            >
              <span>How many people?</span>
              <span className="text-destructive">*</span>
            </Label>
            <p className="text-xs text-muted-foreground">
              Specify the number of headcount positions needed for this requisition.
            </p>
          </div>

          <div className="
          flex flex-col sm:flex-row 
          sm:items-center w-full"
          >
            <NumberFlowInput
              id="exact-resources-input"
              testId="exact-resources-input"
              value={resources}
              min={1}
              max={limits.maxResources}
              onChange={onResourcesChange}
              ariaLabel="resources"
              error={isOutOfLimits}
            />

            {/* Quick Headcount Preset Chips */}
            {presetChips.length > 0 && (
              <div className="flex items-center gap-1.5 sm:border-l sm:border-border/60 sm:pl-3 flex-wrap">
                {presetChips.map((num) => {
                  const isSelected = resources === num;
                  if (editDesign) {
                    return (
                      <SuggestionChips
                        key={num}
                        label={String(num)}
                        selected={isSelected}
                        aria-pressed={isSelected}
                        onClick={() => onResourcesChange(num)}
                        className="min-h-0 px-3 py-1.5 text-xs font-semibold tabular-nums text-foreground"
                      />
                    );
                  }
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => onResourcesChange(num)}
                      className={cn(
                        "px-3 py-1.5 rounded-xl text-xs font-semibold tabular-nums border transition-all cursor-pointer hover:-translate-y-0.5 active:scale-95 shadow-2xs",
                        isSelected
                          ? "bg-primary text-primary-foreground border-primary shadow-xs scale-105"
                          : "bg-card hover:bg-muted text-foreground border-border/80 hover:border-primary/40"
                      )}
                      aria-pressed={isSelected}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
            )}
          </div>


          {/* AI Suggested Count if available */}
          {suggestedCount !== null && !countTouched && resources !== suggestedCount ? (
            <div className="flex items-center gap-2 pt-0.5">
              {editDesign ? (
                <SuggestionChips
                  isSuggested
                  label={`Suggested from description: ${suggestedCount} ${suggestedCount === 1 ? 'person' : 'people'}`}
                  onClick={() => onResourcesChange(suggestedCount)}
                  className="min-h-0 px-2.5 py-1 text-xs font-medium"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => onResourcesChange(suggestedCount)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/15 transition-colors cursor-pointer"
                >
                  <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>Suggested from description: {suggestedCount} {suggestedCount === 1 ? 'person' : 'people'}</span>
                </button>
              )}
            </div>
          ) : null}

          {/* Validation & helper feedback */}
          {validationMessage ? (
            <p className="text-xs font-medium text-destructive flex items-center gap-1.5 pt-0.5" role="alert">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{validationMessage}</span>
            </p>
          ) : (
            <p className="text-xs text-muted-foreground pt-0.5">
              Allowed range: 1 to {limits.maxResources} {limits.maxResources === 1 ? 'person' : 'people'}
            </p>
          )}
        </div>

        {/* ── Preferred Route Section ───────────────────────────────── */}
        <div className="space-y-3">
          <div className="space-y-1">
            <Label className="text-sm font-semibold text-foreground flex items-center gap-1.5">
              <span>What did you have in mind?</span>
              <span className="text-xs font-normal text-muted-foreground">(Optional)</span>
            </Label>
            {editDesign ? (
              <div className={styles.advisor}>
                <span className={styles.questionIcon}><Sparkles size={17} aria-hidden="true" /></span>
                <div>
                  <p className="text-sm font-semibold">{advisorName} route guidance</p>
                  <p className="text-sm text-muted-foreground">
                    Share a route preference if you have one. {advisorName} checks it against all seven routes.
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">{advisorName} checks this against all seven routes.</p>
            )}
          </div>
          <CardRadioGroup
            ariaLabel="What did you have in mind"
            options={routeOptions(catalog.routes)}
            selected={preferredRouteCode ?? ''}
            onSelect={(value) => onPreferredRouteChange(value === '' ? null : value)}
            idPrefix="preferred-route"
            testId="preferred-route-group"
            columns="four"
            treatment={editDesign ? "tiles" : undefined}
          />
          {preferredRouteCode && catalog.routes.find((r) => r.routeCode === preferredRouteCode) && (
            <div
              className="rounded-lg border border-border/70 bg-muted/30 p-2.5 text-xs text-muted-foreground flex items-center gap-2"
              data-testid="preferred-route-start-time-info"
            >
              <Clock className="size-3.5 text-primary shrink-0" aria-hidden="true" />
              <span>
                Standard time to start for <strong>{catalog.routes.find((r) => r.routeCode === preferredRouteCode)?.routeName}</strong>:
                {' '}
                <strong className="text-foreground">
                  {catalog.routes.find((r) => r.routeCode === preferredRouteCode)?.startText ?? 'Varies'}
                </strong>
                {' '}
                (from contract route standard)
              </span>
            </div>
          )}
        </div>
      </div>
    </Card >
  );
}
