"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, ChevronDown, ChevronUp, Clock, HelpCircle, MessageCircle, Search, Sparkles } from 'lucide-react';
import { searchDesignations, readApiError } from '@/lib/request-flow/api';
import type {
  AnswerKey,
  ChosenAnswer,
  ContractRoute,
  DesignationSummary,
  ExtractSuggestion,
  RequestCatalog,
  RequestJobFamilyItem,
  RequestJobProfileItem,
  RequestLimits,
  WizardJobDescription,
} from '@/lib/request-flow/types';
import { ProfilePreset, type ProfilePresetProps } from './ProfilePreset';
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

interface StepNeedProps extends ProfilePresetProps {
  editDesign?: boolean;
  catalog: RequestCatalog;
  limits: RequestLimits;
  designation: DesignationSummary | null;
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
  onRetryJd?: () => void;
  jdAdditionalText: string;
  jdNote?: string | null;
  clearedRouteNotice?: string | null;
  step1Error?: string | null;
  needText: string;
  resources: number;
  preferredRouteCode: string | null;
  suggestions: Partial<Record<AnswerKey, ExtractSuggestion>>;
  suggestedCount: number | null;
  countTouched: boolean;
  answers: Record<AnswerKey, ChosenAnswer | null>;
  advisorName: string;
  onPickDesignation: (designation: DesignationSummary) => void;
  onPickJobProfile?: (profile: RequestJobProfileItem, trigger: HTMLButtonElement) => void;
  onJobFamilyChange: (jobFamilyId: string) => void;
  onJdAdditionalChange: (value: string) => void;
  onNeedChange: (value: string) => void;
  onResourcesChange: (value: number) => void;
  onPreferredRouteChange: (value: string | null) => void;
  onAcceptSuggestion: (key: AnswerKey, suggestion: ExtractSuggestion) => void;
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

export function StepNeed({
  editDesign,
  catalog,
  limits,
  designation,
  profile,
  onReset,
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
  onRetryJd,
  jdAdditionalText,
  jdNote,
  clearedRouteNotice,
  step1Error,
  needText,
  resources,
  preferredRouteCode,
  suggestedCount,
  countTouched,
  advisorName,
  onPickDesignation,
  onPickJobProfile,
  onJobFamilyChange,
  onJdAdditionalChange,
  onNeedChange,
  onResourcesChange,
  onPreferredRouteChange,
}: StepNeedProps) {
  const [jdExpanded, setJdExpanded] = useState(false);
  const [profileSearch, setProfileSearch] = useState('');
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
        {step1Error && (
          <p role="alert" data-testid="step1-validation-error" className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{step1Error}</span>
          </p>
        )}
        {/* ── 1. Job Family Section (P1 to P6) ─────────────────────── */}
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

        {/* ── 2. Job Profile Section (Q1 to Q6, O1) ────────────────── */}
        {jobFamilyId && (
          <div className="space-y-3" data-testid="job-profile-section">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label className="text-sm font-semibold text-foreground flex items-center gap-1">
                <span>Job profile</span>
                <span className="text-destructive">*</span>
              </Label>
              {salaryGradeId && jobProfileSource === 'AUTO' && (
                <Badge variant="secondary" data-testid="job-profile-auto-badge">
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

        {/* ── 3. Job Description Section (Spec 4) ─────────────────── */}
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
              <div className="space-y-3 rounded-lg border border-border/70 bg-muted/30 p-3.5" data-testid="jd-standard-card">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-foreground">Standard job description</span>
                  <span className="text-xs text-muted-foreground">Standard · v{jd.standard.versionNo}</span>
                </div>
                {(() => {
                  const fullText =
                    jd.standard.text ??
                    [jd.standard.summary, jd.standard.responsibilities, jd.standard.requirements]
                      .filter(Boolean)
                      .join('\n\n');
                  const isLong = fullText.length >= 350;
                  const shownText = isLong && !jdExpanded ? `${fullText.slice(0, 350)}…` : fullText;
                  return (
                    <>
                      <p className="whitespace-pre-line text-xs leading-relaxed text-foreground">
                        {shownText}
                      </p>
                      {isLong && (
                        <Button
                          type="button"
                          variant="link"
                          size="sm"
                          className="min-h-11 px-0 text-xs"
                          data-testid="jd-show-toggle"
                          onClick={() => setJdExpanded((v) => !v)}
                        >
                          {jdExpanded ? (
                            <>Show less <ChevronUp className="ml-1 size-3.5" aria-hidden="true" /></>
                          ) : (
                            <>Show more <ChevronDown className="ml-1 size-3.5" aria-hidden="true" /></>
                          )}
                        </Button>
                      )}
                    </>
                  );
                })()}
              </div>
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
              <span>Anything to add for this request</span>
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
              rows={3}
              onChange={(e) => onJdAdditionalChange(e.target.value)}
              placeholder="Add what is specific to this request: project, tools, shift, site."
              className="resize-y bg-card text-sm"
            />
            <div className="flex flex-col justify-between gap-1 text-xs text-muted-foreground sm:flex-row sm:items-center">
              <span>
                Add what is specific to this request: project, tools, shift, site. Don&apos;t type personal data.
                {jd && !jd.standard && jd.additionalMinChars > 0
                  ? ` Minimum ${jd.additionalMinChars} characters required.`
                  : ''}
              </span>
              <span className="shrink-0 tabular-nums" data-testid="jd-additional-counter">
                {jdAdditionalText.length} / 4000
              </span>
            </div>
          </div>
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
            <Label className="text-sm font-semibold text-foreground flex items-center gap-1">
              <span>What did you have in mind?</span>
              <span className="text-destructive">*</span>
            </Label>
            {clearedRouteNotice && (
              <p role="status" data-testid="cleared-route-notice" className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-foreground">
                {clearedRouteNotice}
              </p>
            )}
            {editDesign ? (
              <div className={styles.advisor}>
                <span className={styles.questionIcon}><Sparkles size={17} aria-hidden="true" /></span>
                <div>
                  <p className="text-sm font-semibold">{advisorName} route guidance</p>
                  <p className="text-sm text-muted-foreground">
                    Choose one of the open routes, or Not sure. {advisorName} checks it against all seven routes.
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">Choose one of the open routes, or Not sure.</p>
            )}
          </div>
          <CardRadioGroup
            ariaLabel="What did you have in mind"
            options={routeOptions(catalog.routes, catalog.disabledRoutes)}
            selected={preferredRouteCode ?? ''}
            onSelect={(value) => onPreferredRouteChange(value || null)}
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
