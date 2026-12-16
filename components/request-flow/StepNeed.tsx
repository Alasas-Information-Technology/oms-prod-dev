"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, ChevronDown, ChevronUp, Clock, MessageCircle, Search, Sparkles } from 'lucide-react';
import { searchDesignations, readApiError } from '@/lib/request-flow/api';
import StepCard from '@/components/request-flow/steps/Card'
import type {
  ContractRoute,
  DesignationSummary,
  JobProfileSummary,
  PresetField,
  RequestCatalog,
  RequestJobFamilyItem,
  RequestJobProfileItem,
  RequestLimits,
  WizardJobDescription,
} from '@/lib/request-flow/types';
import { ProfilePreset } from './ProfilePreset';
import styles from './RequestEditor.module.css';
import { CardRadioGroup } from './CardRadioGroup';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Card, CardHeader } from '../ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { SuggestionChips } from '@/components/oms/requests/ui/SuggestionChips';
import { NumberFlowInput } from '@/components/oms/requests/ui/NumberFlowInput';
import { cn } from '@/lib/utils';
import { div } from 'three/src/nodes/math/OperatorNode.js';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/accordion';
import { Icon } from '@iconify/react';

export interface StepNeedData {
  limits?: RequestLimits;
  advisorName?: string;
  designation: DesignationSummary | null;
  profile?: JobProfileSummary | null;
  resetting?: boolean;
  jobFamilyId: string | null;
  functionalAreaSource: 'AUTO' | 'MANUAL' | null;
  jobFamilies?: RequestJobFamilyItem[];
  jobFamiliesLoading?: boolean;
  familyWeightNotice?: string | null;
  jobFamiliesNoneText?: string | null;
  jobProfiles?: RequestJobProfileItem[];
  jobProfilesLoading?: boolean;
  jobProfilesNoneText?: string | null;
  salaryGradeId?: string | null;
  jobProfileSource?: 'AUTO' | 'MANUAL' | null;
  oldDraftProfilePrompt?: string | null;
  jd: WizardJobDescription | null;
  jdLoading?: boolean;
  jdError?: string | null;
  jdAdditionalText: string;
  jdNote?: string | null;
  clearedRouteNotice?: string | null;
  step1Error?: string | null;
  resources: number;
  preferredRouteCode: string | null;
  suggestedCount: number | null;
  countTouched: boolean;
}

export interface StepNeedActions {
  onPickDesignation: (designation: DesignationSummary) => void;
  onPickJobProfile?: (profile: RequestJobProfileItem, trigger: HTMLButtonElement) => void;
  onJobFamilyChange: (jobFamilyId: string) => void;
  onJdAdditionalChange: (value: string) => void;
  onRetryJd?: () => void;
  onResourcesChange: (value: number) => void;
  onPreferredRouteChange: (value: string | null) => void;
  onReset?: (field: PresetField) => void;
}

export interface StepNeedProps {
  catalog: RequestCatalog;
  data: StepNeedData;
  actions: StepNeedActions;
}

function routeOptions(routes: ContractRoute[], disabledRoutes: string[] = []) {
  const disabledSet = new Set(disabledRoutes.map((r) => r.toUpperCase()));
  const options = routes.map((route) => {
    const isDisabled = disabledSet.has(route.routeCode.toUpperCase());
    return {
      value: route.routeCode,
      label: route.routeName,
      hint: route.startText
        ? `${route.tagline ? `${route.tagline} · ` : ''}Starts in ${route.startText}`
        : route.tagline,
      testId: `preferred-route-${route.routeCode}`,
      disabled: isDisabled,
      disabledReason: isDisabled ? 'Not available here' : null,
    };
  });
  options.push({
    value: 'NOT_SURE',
    label: 'Not sure',
    hint: null,
    testId: 'preferred-route-not-sure',
    disabled: false,
    disabledReason: null,
  });
  return options;
}

/** Numbered step badge for accordion section headers; highlights with primary color when completed. */
function AccordionStepNumber({ step, completed }: { step: number; completed: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-colors',
        completed
          ? 'bg-primary text-secondary ring-2 ring-primary/25'
          : 'border border-border bg-muted text-muted-foreground',
      )}
    >
      {step}
    </span>
  );
}

/** Collapsible preview of the HR-maintained standard job description. */
function StandardJdCard({ standard }: { standard: NonNullable<WizardJobDescription['standard']> }) {
  const [expanded, setExpanded] = useState(false);
  const fullText =
    standard.text ??
    [standard.summary, standard.responsibilities, standard.requirements].filter(Boolean).join('\n\n');
  const isLong = fullText.length >= 180;
  const shownText = isLong && !expanded ? `${fullText.slice(0, 180)}…` : fullText;

  return (
    <div className="space-y-3 rounded-lg border border-border/70 bg-muted/20 p-3.5" data-testid="jd-standard-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-foreground">Standard job description</span>
        <span className="text-xs lg:text-[13px] text-muted-foreground">Standard · v{standard.versionNo}</span>
      </div>
      <p className="whitespace-pre-line text-xs leading-relaxed text-foreground">{shownText}</p>
      {isLong && (
        <Button
          type="button"
          variant="link"
          size="sm"
          className="min-h-11 px-0 text-xs"
          data-testid="jd-show-toggle"
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? (
            <>Show less <ChevronUp className="ml-1 size-3.5" aria-hidden="true" /></>
          ) : (
            <>Show more <ChevronDown className="ml-1 size-3.5" aria-hidden="true" /></>
          )}
        </Button>
      )}
    </div>
  );
}

export function StepNeed({ catalog, data, actions }: StepNeedProps) {
  const {
    limits = catalog.limits,
    advisorName = catalog.advisorName,
    designation,
    profile,
    resetting,
    jobFamilyId,
    functionalAreaSource,
    jobFamilies = [],
    jobFamiliesLoading = false,
    familyWeightNotice,
    jobFamiliesNoneText = null,
    jobProfiles = [],
    jobProfilesLoading = false,
    jobProfilesNoneText = null,
    salaryGradeId = null,
    jobProfileSource = null,
    oldDraftProfilePrompt = null,
    jd,
    jdLoading,
    jdError,
    jdAdditionalText,
    jdNote,
    clearedRouteNotice,
    step1Error,
    resources,
    preferredRouteCode,
    suggestedCount,
    countTouched,
  } = data;
  const {
    onReset,
    onRetryJd,
    onPickDesignation,
    onPickJobProfile,
    onJobFamilyChange,
    onJdAdditionalChange,
    onResourcesChange,
    onPreferredRouteChange,
  } = actions;
  const [profileSearch, setProfileSearch] = useState('');
  const [inputResources, setInputResources] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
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

  const displayedResources = inputResources ?? String(resources);
  const parsedInputResources =
    inputResources !== null
      ? inputResources.trim() === ''
        ? NaN
        : Number(inputResources)
      : resources;
  const isInputOutOfLimits =
    Number.isNaN(parsedInputResources) ||
    parsedInputResources < 1 ||
    parsedInputResources > limits.maxResources;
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

  const selectedProfile = useMemo(
    () => jobProfiles.find((p) => p.salaryGradeId.toLowerCase() === salaryGradeId?.toLowerCase()) ?? null,
    [jobProfiles, salaryGradeId],
  );
  const selectedFamily = useMemo(
    () => jobFamilies.find((f) => f.jobFamilyId === jobFamilyId) ?? null,
    [jobFamilies, jobFamilyId],
  );
  const selectedRoute = useMemo(
    () => catalog.routes.find((r) => r.routeCode === preferredRouteCode) ?? null,
    [catalog.routes, preferredRouteCode],
  );
  const needComplete = !jd || jd.standard || jd.additionalMinChars === 0 || jdAdditionalText.trim().length >= jd.additionalMinChars;
  const isRoleSectionComplete = Boolean(jobFamilyId && salaryGradeId);
  const isJdSectionComplete = Boolean(jobFamilyId && needComplete);
  const isRouteSectionComplete = Boolean(!isOutOfLimits && preferredRouteCode);
  const step1Checks = [
    { label: 'Job family', done: Boolean(jobFamilyId) },
    { label: 'Job profile', done: Boolean(salaryGradeId) },
    { label: 'Role need', done: isJdSectionComplete },
    { label: 'Preferred route', done: Boolean(preferredRouteCode) },
  ];
  const completedCheckCount = step1Checks.filter((c) => c.done).length;
  const [showCustomInput, setShowCustomInput] = useState(
    () => presetChips.length === 0 || !presetChips.includes(resources),
  );

  return (
    <>
      <StepCard
        header={
          <>
            {/* header */}
            <div className='flex min-w-0 items-start gap-3 sm:gap-4'>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary ring-4 ring-primary/30">
                <MessageCircle className="size-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h1 data-wizard-step-heading tabIndex={-1} className="text-base sm:text-lg lg:text-xl font-semibold tracking-tight text-foreground">
                  Define your Need
                </h1>
                <p className="text-xs lg:text-[13px] text-muted-foreground">
                  Define your outsource workforce requirements.
                </p>
              </div>
            </div>
            <div className='w-full md:w-auto md:min-w-44 shrink-0 bg-secondary rounded-xl sm:rounded-2xl px-4 sm:px-5 py-2.5 flex flex-col gap-2'>
              <span className="font-medium tabular-nums text-surface text-xs">
                {completedCheckCount} of {step1Checks.length}{' '}
                {completedCheckCount === step1Checks.length ? 'Completed' : 'Required Answered'}
              </span>
              <div className='flex gap-1'>
                {step1Checks.map((_, index) => (
                  <div
                    key={index}
                    className={cn(
                      'h-1.5 flex-1 gap-1.5 rounded-full',
                      index < completedCheckCount
                        ? 'bg-primary'
                        : 'bg-muted-foreground/30'
                    )}
                  />
                ))}
              </div>
            </div>
          </>
        }
        content={
          <div className="flex w-full min-w-0 flex-col gap-4 sm:gap-6" data-testid="step-need-container">
            <Accordion
              type="single"
              defaultValue="request-details"
              collapsible className="w-full">
              <AccordionItem value="request-details" className="w-full">

                <AccordionTrigger className="hover:no-underline  p-3.5 sm:p-4 lg:p-5">
                  <div className="flex w-full min-w-0 flex-row items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <AccordionStepNumber step={1} completed={isRoleSectionComplete} />
                      <h2 className="truncate font-medium text-sm">
                        Role & Job Profile
                      </h2>
                    </div>
                  </div>
                </AccordionTrigger>

                <AccordionContent className='w-full flex flex-col gap-4'>
                  <div className="flex flex-col gap-4">
                    {step1Error && (
                      <p role="alert" data-testid="step1-validation-error" className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{step1Error}</span>
                      </p>
                    )}

                    {/* ── 1. Job Family Section (P1 to P6) ─────────────────────── */}
                    <div className="space-y-1" data-testid="job-family-section">
                      <Label
                        htmlFor="job-family-select"
                        className="text-sm font-semibold text-foreground flex items-center gap-1"
                      >
                        <span className='text-xs font-medium'>Job family</span>
                        <span className="text-destructive">*</span>
                      </Label>
                      {jobFamiliesLoading ? (
                        <p className="text-xs text-muted-foreground" role="status">Loading job families…</p>
                      ) : jobFamilies.length === 0 && jobFamiliesNoneText ? (
                        <p
                          role="status"
                          data-testid="job-family-none"
                          className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200"
                        >
                          {jobFamiliesNoneText}
                        </p>
                      ) : (
                        <>
                          <Select value={jobFamilyId ?? ''} onValueChange={onJobFamilyChange}>
                            <SelectTrigger
                              id="job-family-select"
                              data-testid="job-family-select"
                              className="min-h-11 md:h-10 md:min-h-10 text-sm w-full bg-card"
                            >
                              <SelectValue placeholder="Choose the job family for this role." />
                            </SelectTrigger>
                            <SelectContent className="max-w-[calc(100vw-2rem)]">
                              {jobFamilies.map((fam) => (
                                <SelectItem key={fam.jobFamilyId} value={fam.jobFamilyId} className="min-h-11 md:min-h-10">
                                  <span>{fam.familyName}</span>
                                  {fam.ownerUnitName ? (
                                    <span className="ml-2 text-xs text-muted-foreground">· {fam.ownerUnitName}</span>
                                  ) : null}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <p className="text-xs text-muted-foreground" data-testid="job-family-hint">
                            {functionalAreaSource === 'AUTO'
                              ? 'Filled in from your section. You can change it.'
                              : !jobFamilyId
                                ? 'Choose the job family for this role.'
                                : 'Selected for this request.'}
                          </p>
                        </>

                      )}
                      {familyWeightNotice && <p role="status" className="text-[13px] text-foreground">{familyWeightNotice}</p>}
                    </div>
                  </div>

                  {/* ── 2. Job Profile Section (Q1 to Q6, O1) ────────────────── */}
                  {jobFamilyId && (
                    <div className="space-y-3" data-testid="job-profile-section">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Label className="text-sm font-semibold text-foreground flex items-center gap-1">
                          <span className='text-xs font-medium'>Job profile</span>
                          <span className="text-destructive">*</span>
                        </Label>
                      </div>
                      {oldDraftProfilePrompt && !salaryGradeId && (
                        <p role="status" data-testid="old-draft-profile-prompt" className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 px-3.5 py-2 text-xs font-medium text-amber-900 dark:text-amber-200">
                          {oldDraftProfilePrompt}
                        </p>
                      )}
                      {jobProfilesLoading ? (
                        <p className="text-xs text-muted-foreground" role="status">Loading job profiles…</p>
                      ) : jobProfiles.length === 0 && jobProfilesNoneText ? (
                        <p
                          role="status"
                          data-testid="job-profile-none"
                          className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200"
                        >
                          {jobProfilesNoneText}
                        </p>
                      ) : (
                        <>
                          {jobProfiles.length > 8 && (
                            <div className="relative">
                              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                              <Input
                                type="text"
                                value={profileSearch}
                                onChange={(e) => setProfileSearch(e.target.value)}
                                placeholder="Search by profile name, code, job level or grade"
                                data-testid="job-profile-search"
                                className="min-h-[44px] pl-9 bg-card"
                              />
                            </div>
                          )}
                          <div
                            role="radiogroup"
                            aria-label="Job profile"
                            data-testid="job-profile-list"
                            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3"
                          >
                            {jobProfiles
                              .filter((p) => {
                                const q = profileSearch.trim().toLowerCase();
                                if (!q) return true;
                                return (
                                  (p.profileName ?? '').toLowerCase().includes(q) ||
                                  (p.profileCode ?? '').toLowerCase().includes(q) ||
                                  p.jobLevel.name.toLowerCase().includes(q) ||
                                  p.grade.gradeCode.toLowerCase().includes(q)
                                );
                              })
                              .map((prof) => {
                                const selected =
                                  salaryGradeId?.toLowerCase() === prof.salaryGradeId.toLowerCase();
                                return (
                                  <button
                                    key={prof.salaryGradeId}
                                    type="button"
                                    role="radio"
                                    aria-checked={selected}
                                    data-testid={`job-profile-card-${prof.profileCode || prof.salaryGradeId}`}
                                    onClick={(event) => onPickJobProfile?.(prof, event.currentTarget)}
                                    className={cn(
                                      'text-left rounded-xl border p-3.5 sm:p-4 transition-colors min-w-0 w-full min-h-[44px] cursor-pointer space-y-1.5',
                                      selected
                                        ? 'border-primary bg-primary/5 ring-.5 ring-primary'
                                        : 'border-border bg-card hover:bg-muted/40',
                                    )}
                                  >
                                    <div className="flex flex-col items-start justify-between gap-2 border-b border-border pb-3">
                                      {(prof.profileCode || (salaryGradeId && jobProfileSource === 'AUTO' && selected)) && (
                                        <div className="flex w-full flex-wrap items-center justify-between gap-1.5">
                                          {prof.profileCode && (
                                            <span className="shrink-0 rounded bg-muted px-2 py-0.5 text-xs font-mono text-muted-foreground">
                                              {prof.profileCode}
                                            </span>
                                          )}
                                          {salaryGradeId && jobProfileSource === 'AUTO' && selected && (
                                            <Badge
                                              variant="default"
                                              data-testid="job-profile-auto-badge"
                                              className='ml-auto text-[11px] bg-secondary'
                                            >
                                              <Icon icon="solar:magic-wand-3-bold" className="size-3.5" />
                                              Auto Selected
                                            </Badge>
                                          )}
                                        </div>
                                      )}
                                      <span className="font-semibold text-sm text-foreground break-words">
                                        {prof.profileName || prof.jobLevel.name}
                                      </span>
                                    </div>

                                    <p className="text-xs text-muted-foreground">
                                      Job level: <span className="text-foreground font-medium">{prof.jobLevel.name}</span>
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                      Grade <span className="text-foreground font-medium">{prof.grade.gradeCode}</span> · {prof.salaryText}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                      {prof.category.code} · {prof.deployment.name}
                                    </p>
                                  </button>
                                );
                              })}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                  {/* job level */}
                  {salaryGradeId && (
                    <div className="space-y-2">
                      <Label htmlFor="job-level-search" className='text-xs font-normal'>Job level</Label>
                      <Input
                        id="job-level-search"
                        data-testid="role-search-input"
                        ref={inputRef}
                        role="combobox"
                        aria-expanded={open && query.trim().length > 0}
                        aria-controls="job-level-options"
                        aria-activedescendant={open && activeIndex >= 0 && results[activeIndex] ? `job-level-${results[activeIndex].id}` : undefined}
                        autoComplete="off"
                        value={query || (!open ? designation?.name ?? '' : '')}
                        placeholder={designation?.name || 'Search job levels'}
                        className='min-h-11 md:min-h-9 md:max-h-10 bg-surface text-base md:text-[13px]'
                        onFocus={() => setOpen(true)}
                        onBlur={(event) => {
                          if (event.relatedTarget?.getAttribute('role') === 'option') return;
                          setOpen(false);
                          setQuery('');
                        }}
                        onChange={(event) => { setQuery(event.target.value); setResults([]); setActiveIndex(-1); setSearched(false); setOpen(true); }}
                        onKeyDown={handleSearchKeyDown}
                      />
                      <div id="job-level-options" role="listbox" aria-label="Job levels" hidden={!open || !query.trim()} className="max-h-60 overflow-y-auto rounded-lg border bg-card">
                        {results.map((item, index) => (
                          <button
                            key={item.id}
                            id={`job-level-${item.id}`}
                            type="button"
                            role="option"
                            aria-selected={activeIndex === index}
                            data-testid="role-option"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => pick(item)}
                            className="block min-h-11 w-full px-3 py-2 text-left text-sm hover:bg-muted aria-selected:bg-muted"
                          >
                            {item.name}
                          </button>
                        ))}
                      </div>
                      {open && loading && <p role="status" className="text-sm">Searching…</p>}
                      {open && searchError && <p role="alert" className="text-sm text-destructive">{searchError}</p>}
                      {open && searched && !loading && results.length === 0 && <p role="status" className="text-xs">
                        No matching job levels.
                      </p>}
                      <ProfilePreset
                        profile={profile}
                        onReset={onReset}
                        resetting={resetting}
                        field="JOB_LEVEL"
                      />
                    </div>
                  )}
                </AccordionContent>
              </AccordionItem>
            </Accordion>
            {/* step2 accordion */}
            <Accordion
              type="single"
              defaultValue="request-details"
              collapsible className="w-full">
              <AccordionItem value="request-details" className="w-full">

                <AccordionTrigger className="hover:no-underline  p-3.5 sm:p-4 lg:p-5">
                  <div className="w-full min-w-0 flex flex-row items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <AccordionStepNumber step={2} completed={isJdSectionComplete} />
                      <h2 className="truncate font-medium text-sm">
                        Job Description & Need
                      </h2>
                    </div>
                    <span className='shrink-0 text-xs text-muted-foreground'>
                      Optional notes
                    </span>
                  </div>
                </AccordionTrigger>

                <AccordionContent className='w-full flex flex-col gap-4'>
                  <div className="space-y-2">
                    {jdLoading ? (
                      <p className="text-xs text-muted-foreground" role="status">Loading standard job description…</p>
                    ) : jdError ? (
                      <div role="alert" data-testid="jd-block-error" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/40 bg-destructive/5 px-3.5 py-2.5 text-xs">
                        <span className="text-destructive">{jdError}</span>
                        {onRetryJd && (
                          <Button type="button" variant="outline" size="sm" className="min-h-11" onClick={onRetryJd}>
                            Try again
                          </Button>
                        )}
                      </div>
                    ) : jd?.standard ? (
                      <StandardJdCard standard={jd.standard} />
                    ) : jd?.missingText ? (
                      <p
                        role="status"
                        data-testid="jd-missing-notice"
                        className="rounded-lg border border-border bg-muted/40 px-3.5 py-2.5 text-xs text-foreground"
                      >
                        {jd.missingText}
                      </p>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Pick a job family to view the standard job description.
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="jd-additional-input" className="text-sm font-semibold text-foreground flex flex-wrap items-center gap-1.5">
                      <span className='text-xs font-medium'>Describe the need and anything to add to the job description</span>
                      {jd && !jd.standard && jd.additionalMinChars > 0 ? (
                        <span className="text-destructive">*</span>
                      ) : (
                        <span className="text-xs font-normal text-muted-foreground">(Optional)</span>
                      )}
                    </Label>
                    {jdNote && (
                      <p role="status" className="text-xs font-medium text-amber-700 dark:text-amber-300" data-testid="jd-role-changed-note">
                        {jdNote}
                      </p>
                    )}
                    <Textarea
                      id="jd-additional-input"
                      data-testid="jd-additional-input"
                      placeholder='Add context on deliverables, tools, shift, or site...'
                      value={jdAdditionalText}
                      maxLength={4000}
                      rows={4}
                      required={Boolean(jd && !jd.standard && jd.additionalMinChars > 0)}
                      minLength={jd && !jd.standard ? jd.additionalMinChars : undefined}
                      aria-describedby="jd-additional-hint jd-additional-counter"
                      onChange={(e) => onJdAdditionalChange(e.target.value)}
                      className="resize-y bg-card text-[13px] placeholder:text-muted-foreground"
                    />
                    <div className="flex flex-col justify-between gap-1 text-xs text-muted-foreground sm:flex-row sm:items-center">
                      <span id="jd-additional-hint">
                        What is this role needed for, and what is specific to this request: project, tools, shift, site. Don&apos;t type personal data.
                        {jd && !jd.standard && jd.additionalMinChars > 0
                          ? ` Minimum ${jd.additionalMinChars} characters required.`
                          : ''}
                      </span>
                      <span id="jd-additional-counter" className="shrink-0 tabular-nums" data-testid="jd-additional-counter">
                        {jdAdditionalText.length} / 4000
                      </span>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            {/* step 3 accordion */}
            <Accordion
              type="single"
              defaultValue="request-details"
              collapsible className="w-full">
              <AccordionItem value="request-details" className="w-full flex flex-col">

                <AccordionTrigger className="hover:no-underline  p-3.5 sm:p-4 lg:p-5">
                  <div className="w-full min-w-0 flex flex-row items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <AccordionStepNumber step={3} completed={isRouteSectionComplete} />
                      <h2 className="truncate font-medium text-sm">
                        Headcount & Engagement Route
                      </h2>
                    </div>
                    <span className='shrink-0 text-xs text-muted-foreground'>
                      Required
                    </span>
                  </div>
                </AccordionTrigger>

                <AccordionContent className='w-full flex flex-col gap-4'>
                  <div className='w-full flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between'>
                    <div className="space-y-1 min-w-0">
                      <Label
                        htmlFor="exact-resources-input"
                        className="text-xs lg:text-[13px]  text-foreground flex items-center gap-1"
                      >
                        <span className='font-medium'>How many people?</span>
                        <span className="text-destructive">*</span>
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        Specify the number of headcount positions needed for this requisition.
                      </p>
                    </div>
                    <div className='inline-flex self-start sm:self-center shrink-0 whitespace-nowrap items-center gap-2 bg-primary/30 px-3.5 py-1.5 rounded-full text-xs font-medium'>
                      <Icon icon="solar:tuning-2-line-duotone" className="size-3.5 shrink-0" />
                      {resources} {resources === 1 ? "Person" : "People"}
                    </div>
                  </div>
                  {/* Quick Headcount Preset Chips */}
                  {presetChips.length > 0 && (
                    <div className="flex items-center gap-2 flex-wrap">
                      {presetChips.map((num) => {
                        const isSelected = !showCustomInput && resources === num;
                        return (
                          <SuggestionChips
                            key={num}
                            label={`${num} ${num === 1 ? "Person" : "People"}`}
                            selected={isSelected}
                            aria-pressed={isSelected}
                            onClick={() => {
                              setShowCustomInput(false);
                              setInputResources(null);
                              onResourcesChange(num);
                            }}
                            className={cn(
                              "px-3.5 sm:px-5 py-1.5 min-h-11 sm:min-h-9! text-xs!",
                              isSelected
                                ? "bg-primary text-secondary border-primary"
                                : "text-muted-foreground bg-surface"
                            )}

                          />
                        );
                      })}
                      <Button
                        type="button"
                        variant="outline"
                        aria-expanded={showCustomInput}
                        onClick={() => {
                          if (showCustomInput) setInputResources(null);
                          setShowCustomInput((prev) => !prev);
                        }}
                        className={cn(
                          'border-primary border-dashed rounded-full text-xs min-h-11 sm:min-h-9',
                          showCustomInput && 'bg-primary/15 border-solid text-foreground',
                        )}
                      >
                        <Icon icon="solar:tuning-2-line-duotone" className="size-3.5" />
                        Customize
                      </Button>
                    </div>
                  )}

                  {showCustomInput && (
                    <div className='w-full flex flex-col gap-2 border-t border-border pt-4 pb-2 sm:py-5'>
                      <span className='text-xs text-muted-foreground'>
                        Required number
                      </span>
                      <div className='flex flex-wrap gap-2 items-center'>
                        <input
                          id="exact-resources-input"
                          data-testid="exact-resources-input"
                          type="number"
                          value={displayedResources}
                          min={1}
                          max={limits.maxResources}
                          onChange={(e) => setInputResources(e.target.value)}
                          aria-label="resources"
                          aria-invalid={isInputOutOfLimits}
                          className={cn(
                            "flex-1 min-w-28 sm:flex-none sm:w-32 h-11 sm:h-10 rounded-sm px-2.5 border border-primary/75 text-base sm:text-sm text-foreground outline-0",
                            isInputOutOfLimits && "border-destructive focus-visible:ring-destructive"
                          )}
                        />
                        <Button
                          type="button"
                          className="bg-secondary min-h-11 sm:min-h-10 shrink-0"
                          disabled={isInputOutOfLimits}
                          onClick={() => {
                            if (!isInputOutOfLimits) {
                              onResourcesChange(parsedInputResources);
                              setInputResources(null);
                            }
                          }}
                        >
                          Apply
                        </Button>
                        <span className='w-full sm:w-auto text-xs text-muted-foreground'>
                          Allowed range: 1 to {limits.maxResources} {limits.maxResources === 1 ? 'person' : 'people'}
                        </span>
                      </div>

                    </div>
                  )}
                  <div className='flex flex-col gap-4'>
                    <div className='flex flex-col border-t border-border pt-4 gap-1'>
                      <div className="flex">
                        <span className='font-medium text-[13px]'>What did you have in mind?</span>
                        <span className="text-destructive">*</span>
                      </div>
                      <span className='text-[13px] text-muted-foreground'>
                        Click any tinted route card below to select your engagement model.
                      </span>
                    </div>
                    <CardRadioGroup
                      ariaLabel="What did you have in mind"
                      options={routeOptions(catalog.routes, catalog.disabledRoutes)}
                      selected={preferredRouteCode ?? ''}
                      onSelect={(value) => onPreferredRouteChange(value || null)}
                      idPrefix="preferred-route"
                      testId="preferred-route-group"
                      columns="four"
                      treatment="tiles"
                    />
                    {preferredRouteCode && catalog.routes.find((r) => r.routeCode === preferredRouteCode) && (
                      <div
                        className="rounded-lg border border-border/70 bg-muted/30 p-3 text-xs text-muted-foreground flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2"
                        data-testid="preferred-route-start-time-info"
                      >
                        <div className='flex items-start sm:items-center gap-2 min-w-0'>
                          <Icon icon="solar:magic-wand-3-line-duotone" className='text-primary size-4 shrink-0 mt-0.5 sm:mt-0' />
                          <span className='text-foreground text-xs font-normal'>
                            Standard time to start for
                            <span className='font-normal pl-1'>
                              {catalog.routes.find((r) => r.routeCode === preferredRouteCode)?.routeName}:
                            </span>
                            {' '}

                            {catalog.routes.find((r) => r.routeCode === preferredRouteCode)?.startText ?? 'Varies'}
                            {' '}
                            (from contract route standard)
                          </span>
                        </div>
                        <span className='self-start sm:self-center shrink-0 whitespace-nowrap text-secondary bg-primary/30 rounded-full px-2.5 py-1 font-medium'>
                           {catalog.routes.find((r) => r.routeCode === preferredRouteCode)?.startText ?? 'Varies'}
                        </span>
                      </div>
                    )}
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>

        }
      />
      {/* <Card className="bg-transparent shadow-none border-none hover:shadow-none p-0!">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(18rem,0.55fr)] xl:items-start">
          <div className="min-w-0 space-y-6" data-testid="step-need-container">
            {step1Error && (
              <p role="alert" data-testid="step1-validation-error" className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{step1Error}</span>
              </p>
            )}
            ── 1. Job Family Section (P1 to P6) ───────────────────────
            <div className="space-y-2" data-testid="job-family-section">
              <Label
                htmlFor="job-family-select"
                className="text-sm font-semibold text-foreground flex items-center gap-1"
              >
                <span>Job family</span>
                <span className="text-destructive">*</span>
              </Label>
              {jobFamiliesLoading ? (
                <p className="text-xs text-muted-foreground" role="status">Loading job families…</p>
              ) : jobFamilies.length === 0 && jobFamiliesNoneText ? (
                <p
                  role="status"
                  data-testid="job-family-none"
                  className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200"
                >
                  {jobFamiliesNoneText}
                </p>
              ) : (
                <>
                  <Select value={jobFamilyId ?? ''} onValueChange={onJobFamilyChange}>
                    <SelectTrigger
                      id="job-family-select"
                      data-testid="job-family-select"
                      className="min-h-[44px] w-full bg-card"
                    >
                      <SelectValue placeholder="Choose the job family for this role." />
                    </SelectTrigger>
                    <SelectContent>
                      {jobFamilies.map((fam) => (
                        <SelectItem key={fam.jobFamilyId} value={fam.jobFamilyId} className="min-h-[44px]">
                          <span>{fam.familyName}</span>
                          {fam.ownerUnitName ? (
                            <span className="ml-2 text-xs text-muted-foreground">· {fam.ownerUnitName}</span>
                          ) : null}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground" data-testid="job-family-hint">
                    {functionalAreaSource === 'AUTO'
                      ? 'Filled in from your section. You can change it.'
                      : !jobFamilyId
                        ? 'Choose the job family for this role.'
                        : 'Selected for this request.'}
                  </p>
                </>
              )}
            </div>

            {familyWeightNotice && <p role="status" className="text-sm text-muted-foreground">{familyWeightNotice}</p>}

            ── 2. Job Profile Section (Q1 to Q6, O1) ──────────────────
            {jobFamilyId && (
              <div className="space-y-3" data-testid="job-profile-section">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label className="text-sm font-semibold text-foreground flex items-center gap-1">
                    <span>Job profile</span>
                    <span className="text-destructive">*</span>
                  </Label>
                  {salaryGradeId && jobProfileSource === 'AUTO' && (
                    <Badge variant="default" data-testid="job-profile-auto-badge">
                      Selected automatically
                    </Badge>
                  )}
                </div>
                {oldDraftProfilePrompt && !salaryGradeId && (
                  <p role="status" data-testid="old-draft-profile-prompt" className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 px-3.5 py-2 text-xs font-medium text-amber-900 dark:text-amber-200">
                    {oldDraftProfilePrompt}
                  </p>
                )}
                {jobProfilesLoading ? (
                  <p className="text-xs text-muted-foreground" role="status">Loading job profiles…</p>
                ) : jobProfiles.length === 0 && jobProfilesNoneText ? (
                  <p
                    role="status"
                    data-testid="job-profile-none"
                    className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200"
                  >
                    {jobProfilesNoneText}
                  </p>
                ) : (
                  <>
                    {jobProfiles.length > 8 && (
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                        <Input
                          type="text"
                          value={profileSearch}
                          onChange={(e) => setProfileSearch(e.target.value)}
                          placeholder="Search by profile name, code, job level or grade"
                          data-testid="job-profile-search"
                          className="min-h-[44px] pl-9 bg-card"
                        />
                      </div>
                    )}
                    <div
                      role="radiogroup"
                      aria-label="Job profile"
                      data-testid="job-profile-list"
                      className="grid grid-cols-1 md:grid-cols-2 gap-3"
                    >
                      {jobProfiles
                        .filter((p) => {
                          const q = profileSearch.trim().toLowerCase();
                          if (!q) return true;
                          return (
                            (p.profileName ?? '').toLowerCase().includes(q) ||
                            (p.profileCode ?? '').toLowerCase().includes(q) ||
                            p.jobLevel.name.toLowerCase().includes(q) ||
                            p.grade.gradeCode.toLowerCase().includes(q)
                          );
                        })
                        .map((prof) => {
                          const selected =
                            salaryGradeId?.toLowerCase() === prof.salaryGradeId.toLowerCase();
                          return (
                            <button
                              key={prof.salaryGradeId}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              data-testid={`job-profile-card-${prof.profileCode || prof.salaryGradeId}`}
                              onClick={(event) => onPickJobProfile?.(prof, event.currentTarget)}
                              className={cn(
                                'text-left rounded-xl border p-4 transition-colors min-h-[44px] cursor-pointer space-y-1.5',
                                selected
                                  ? 'border-primary bg-primary/5 ring-1 ring-primary'
                                  : 'border-border bg-card hover:bg-muted/40',
                              )}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <span className="font-semibold text-sm text-foreground">
                                  {prof.profileName || prof.jobLevel.name}
                                </span>
                                {prof.profileCode && (
                                  <span className="shrink-0 rounded bg-muted px-2 py-0.5 text-xs font-mono text-muted-foreground">
                                    {prof.profileCode}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground">
                                Job level: <span className="text-foreground font-medium">{prof.jobLevel.name}</span>
                              </p>
                              <p className="text-xs text-muted-foreground">
                                Grade <span className="text-foreground font-medium">{prof.grade.gradeCode}</span> · {prof.salaryText}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {prof.category.code} · {prof.deployment.name}
                              </p>
                            </button>
                          );
                        })}
                    </div>
                  </>
                )}
              </div>
            )}

            {salaryGradeId && (
              <div className="space-y-2">
                <Label htmlFor="job-level-search">Job level</Label>
                <Input
                  id="job-level-search"
                  data-testid="role-search-input"
                  ref={inputRef}
                  role="combobox"
                  aria-expanded={open && query.trim().length > 0}
                  aria-controls="job-level-options"
                  aria-activedescendant={open && activeIndex >= 0 && results[activeIndex] ? `job-level-${results[activeIndex].id}` : undefined}
                  autoComplete="off"
                  value={query || (!open ? designation?.name ?? '' : '')}
                  placeholder={designation?.name || 'Search job levels'}
                  onFocus={() => setOpen(true)}
                  onBlur={(event) => {
                    if (event.relatedTarget?.getAttribute('role') === 'option') return;
                    setOpen(false);
                    setQuery('');
                  }}
                  onChange={(event) => { setQuery(event.target.value); setResults([]); setActiveIndex(-1); setSearched(false); setOpen(true); }}
                  onKeyDown={handleSearchKeyDown}
                />
                <div id="job-level-options" role="listbox" aria-label="Job levels" hidden={!open || !query.trim()} className="max-h-60 overflow-y-auto rounded-lg border bg-card">
                  {results.map((item, index) => (
                    <button
                      key={item.id}
                      id={`job-level-${item.id}`}
                      type="button"
                      role="option"
                      aria-selected={activeIndex === index}
                      data-testid="role-option"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => pick(item)}
                      className="block min-h-11 w-full px-3 py-2 text-left text-sm hover:bg-muted aria-selected:bg-muted"
                    >
                      {item.name}
                    </button>
                  ))}
                </div>
                {open && loading && <p role="status" className="text-sm">Searching…</p>}
                {open && searchError && <p role="alert" className="text-sm text-destructive">{searchError}</p>}
                {open && searched && !loading && results.length === 0 && <p role="status" className="text-sm">No matching job levels.</p>}
                <ProfilePreset profile={profile} onReset={onReset} resetting={resetting} field="JOB_LEVEL" />
              </div>
            )}

            ── 3. Job Description Section (Spec 4) ───────────────────
            <div className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5" data-testid="job-description-block">
              <div className="space-y-2">
                <h2 className="text-sm font-semibold text-foreground">Job description</h2>
                {jdLoading ? (
                  <p className="text-xs text-muted-foreground" role="status">Loading standard job description…</p>
                ) : jdError ? (
                  <div role="alert" data-testid="jd-block-error" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/40 bg-destructive/5 px-3.5 py-2.5 text-xs">
                    <span className="text-destructive">{jdError}</span>
                    {onRetryJd && (
                      <Button type="button" variant="outline" size="sm" className="min-h-11" onClick={onRetryJd}>
                        Try again
                      </Button>
                    )}
                  </div>
                ) : jd?.standard ? (
                  <StandardJdCard standard={jd.standard} />
                ) : jd?.missingText ? (
                  <p
                    role="status"
                    data-testid="jd-missing-notice"
                    className="rounded-lg border border-border bg-muted/40 px-3.5 py-2.5 text-xs text-foreground"
                  >
                    {jd.missingText}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Pick a job family to view the standard job description.
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="jd-additional-input" className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                  <span>Describe the need and anything to add to the job description</span>
                  {jd && !jd.standard && jd.additionalMinChars > 0 ? (
                    <span className="text-destructive">*</span>
                  ) : (
                    <span className="text-xs font-normal text-muted-foreground">(Optional)</span>
                  )}
                </Label>
                {jdNote && (
                  <p role="status" className="text-xs font-medium text-amber-700 dark:text-amber-300" data-testid="jd-role-changed-note">
                    {jdNote}
                  </p>
                )}
                <Textarea
                  id="jd-additional-input"
                  data-testid="jd-additional-input"
                  value={jdAdditionalText}
                  maxLength={4000}
                  rows={4}
                  required={Boolean(jd && !jd.standard && jd.additionalMinChars > 0)}
                  minLength={jd && !jd.standard ? jd.additionalMinChars : undefined}
                  aria-describedby="jd-additional-hint jd-additional-counter"
                  onChange={(e) => onJdAdditionalChange(e.target.value)}
                  className="resize-y bg-card text-sm"
                />
                <div className="flex flex-col justify-between gap-1 text-xs text-muted-foreground sm:flex-row sm:items-center">
                  <span id="jd-additional-hint">
                    What is this role needed for, and what is specific to this request: project, tools, shift, site. Don&apos;t type personal data.
                    {jd && !jd.standard && jd.additionalMinChars > 0
                      ? ` Minimum ${jd.additionalMinChars} characters required.`
                      : ''}
                  </span>
                  <span id="jd-additional-counter" className="shrink-0 tabular-nums" data-testid="jd-additional-counter">
                    {jdAdditionalText.length} / 4000
                  </span>
                </div>
              </div>
            </div>

            ── Resource Count Section ──────────────────────────────────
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

                Quick Headcount Preset Chips
                {presetChips.length > 0 && (
                  <div className="flex items-center gap-1.5 sm:border-l sm:border-border/60 sm:pl-3 flex-wrap">
                    {presetChips.map((num) => {
                      const isSelected = resources === num;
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
                    })}
                  </div>
                )}
              </div>

              AI Suggested Count if available
              {suggestedCount !== null && !countTouched && resources !== suggestedCount ? (
                <div className="flex items-center gap-2 pt-0.5">
                  <SuggestionChips
                    isSuggested
                    label={`Suggested from description: ${suggestedCount} ${suggestedCount === 1 ? 'person' : 'people'}`}
                    onClick={() => onResourcesChange(suggestedCount)}
                    className="min-h-0 px-2.5 py-1 text-xs font-medium"
                  />
                </div>
              ) : null}

              Validation & helper feedback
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

            ── Preferred Route Section ─────────────────────────────────
            <div className="space-y-3">
              <div className="space-y-1">
                <Label className="text-sm font-semibold text-foreground flex items-center gap-1">
                  <span>What did you have in mind?</span>
                  <span className="text-destructive">*</span>
                </Label>
                {clearedRouteNotice && (
                  <p role="status" data-testid="cleared-route-notice" className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-foreground">
                    {clearedRouteNotice}
                  </p>
                )}
                <div className={styles.advisor}>
                  <span className={styles.questionIcon}><Sparkles size={17} aria-hidden="true" /></span>
                  <div>
                    <p className="text-sm font-semibold">{advisorName} route guidance</p>
                    <p className="text-sm text-muted-foreground">
                      Choose one of the open routes, or Not sure. {advisorName} checks it against all seven routes.
                    </p>
                  </div>
                </div>
              </div>
              <CardRadioGroup
                ariaLabel="What did you have in mind"
                options={routeOptions(catalog.routes, catalog.disabledRoutes)}
                selected={preferredRouteCode ?? ''}
                onSelect={(value) => onPreferredRouteChange(value || null)}
                idPrefix="preferred-route"
                testId="preferred-route-group"
                columns="four"
                treatment="tiles"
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

          <aside aria-label="Request summary" className="min-w-0 space-y-4 rounded-xl border border-border bg-muted/30 p-4 xl:sticky xl:top-5">
            <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
              <h2 className="text-sm font-semibold text-foreground">Request brief</h2>
              <span className="rounded-md bg-background px-2 py-0.5 text-xs font-semibold tabular-nums text-foreground border border-border">
                {resources} {resources === 1 ? 'person' : 'people'}
              </span>
            </div>

            <dl className="space-y-2.5 text-xs">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted-foreground shrink-0">Job family</dt>
                <dd className="min-w-0 truncate font-medium text-foreground text-right">{selectedFamily?.familyName ?? 'Not selected'}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted-foreground shrink-0">Job profile</dt>
                <dd className="min-w-0 truncate font-medium text-foreground text-right">
                  {selectedProfile ? (selectedProfile.profileName || selectedProfile.jobLevel.name) : 'Not selected'}
                </dd>
              </div>
              {selectedProfile && (
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-muted-foreground shrink-0">Grade & salary</dt>
                  <dd className="min-w-0 truncate font-medium tabular-nums text-foreground text-right">
                    {selectedProfile.grade.gradeCode} · {selectedProfile.salaryText}
                  </dd>
                </div>
              )}
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted-foreground shrink-0">Route in mind</dt>
                <dd className="min-w-0 truncate font-medium text-foreground text-right">
                  {selectedRoute?.routeName ?? (preferredRouteCode === 'NOT_SURE' ? 'Not sure' : 'Not selected')}
                </dd>
              </div>
            </dl>

            {selectedRoute && (
              <div className="space-y-2 border-t border-border pt-3 text-xs">
                <p className="font-semibold text-foreground">{selectedRoute.routeName} profile</p>
                <dl className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg bg-background p-2 border border-border/70">
                    <dt className="text-[11px] text-muted-foreground">Time to start</dt>
                    <dd className="mt-0.5 font-semibold text-foreground">{selectedRoute.startText || '—'}</dd>
                  </div>
                  <div className="rounded-lg bg-background p-2 border border-border/70">
                    <dt className="text-[11px] text-muted-foreground">Cost model</dt>
                    <dd className="mt-0.5 font-semibold text-foreground">{selectedRoute.costModel || '—'}</dd>
                  </div>
                  <div className="rounded-lg bg-background p-2 border border-border/70">
                    <dt className="text-[11px] text-muted-foreground">Commitment</dt>
                    <dd className="mt-0.5 font-semibold text-foreground">{selectedRoute.commitmentText || '—'}</dd>
                  </div>
                  <div className="rounded-lg bg-background p-2 border border-border/70">
                    <dt className="text-[11px] text-muted-foreground">Class</dt>
                    <dd className="mt-0.5 font-semibold text-foreground">{selectedRoute.fundingClass}</dd>
                  </div>
                </dl>
              </div>
            )}

            <ul className="space-y-1.5 border-t border-border pt-3 text-xs">
              {step1Checks.map((check) => (
                <li key={check.label} className="flex items-center justify-between gap-2">
                  <span className={check.done ? 'text-foreground font-medium' : 'text-muted-foreground'}>{check.label}</span>
                  <span className={check.done ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-muted-foreground'}>
                    {check.done ? 'Ready' : 'Pending'}
                  </span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </Card > */}
    </>
  );
}
