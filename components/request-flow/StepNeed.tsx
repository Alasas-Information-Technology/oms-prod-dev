"use client";

import React, { useState, useEffect, useRef } from 'react';
import { ContractRoute, ExtractedSuggestion, RequestQuestion } from '@/lib/request-flow/types';
import { extractSuggestions } from '@/lib/request-flow/api';
import { Sparkles, Check, HelpCircle, Users } from 'lucide-react';

export const EXAMPLE_CHIPS = [
  {
    label: 'Maternity cover',
    role: 'HR Operations Specialist',
    need: 'Covering 6 months maternity leave for our HR operations and onboarding team starting next month.',
  },
  {
    label: 'Event crew',
    role: 'Event Coordinator',
    need: 'Coordination and visitor hospitality for our upcoming annual summit over 3 weeks.',
  },
  {
    label: 'Invoice matching 24/7',
    role: 'Invoice Processing Assistant',
    need: 'High volume daily three-way matching and invoice reconciliation across supplier systems.',
  },
  {
    label: 'Legal advice',
    role: 'Commercial Legal Counsel',
    need: 'Specialist review of international commercial vendor master service agreements.',
  },
  {
    label: 'Head of partnerships',
    role: 'Head of Strategic Partnerships',
    need: 'Leading strategic ecosystem partnerships and free zone commercial agreements.',
  },
];

interface StepNeedProps {
  roleName: string;
  needText: string;
  resources: number;
  preferredRouteCode: string | null;
  routes: ContractRoute[];
  questions?: RequestQuestion[];
  advisorName: string;
  maxResources: number;
  userAnsweredFactors: Set<string>;
  onRoleChange: (val: string) => void;
  onNeedChange: (val: string) => void;
  onResourcesChange: (val: number) => void;
  onPreferredRouteChange: (code: string | null) => void;
  onAcceptSuggestion: (suggestion: ExtractedSuggestion) => void;
}

export function StepNeed({
  roleName,
  needText,
  resources,
  preferredRouteCode,
  routes,
  questions = [],
  advisorName,
  maxResources,
  userAnsweredFactors,
  onRoleChange,
  onNeedChange,
  onResourcesChange,
  onPreferredRouteChange,
  onAcceptSuggestion,
}: StepNeedProps) {
  // Count band selection: 'ONE' (1), 'BAND_2_5' (2..5), 'BAND_6_PLUS' (6+)
  const activeBand =
    resources === 1 ? 'ONE' : resources <= 5 ? 'BAND_2_5' : 'BAND_6_PLUS';

  // Live suggestions state
  const [suggestions, setSuggestions] = useState<ExtractedSuggestion[]>([]);
  const [extracting, setExtracting] = useState(false);
  const extractTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Debounced brief reader trigger (~600ms)
  useEffect(() => {
    if (!roleName && !needText) {
      setSuggestions([]);
      return;
    }

    if (extractTimerRef.current) {
      clearTimeout(extractTimerRef.current);
    }

    extractTimerRef.current = setTimeout(async () => {
      try {
        setExtracting(true);
        const res = await extractSuggestions(roleName, needText);
        const rawList = res.factors || res.suggestions || [];
        const mappedSuggestions = rawList.map((f: any) => {
          const q = questions.find((item) => item.factorCode === f.factorCode);
          const opt = q?.options.find((o) => o.optionCode === f.optionCode);
          return {
            factorCode: f.factorCode,
            optionCode: f.optionCode,
            optionLabel: opt?.optionName || f.optionLabel || f.optionCode,
            confidence: f.confidence || 0.8,
            matchedKeywords: f.matched || f.matchedKeywords || [],
          };
        });
        setSuggestions(mappedSuggestions);
        // If count was detected and user is still at default 1, suggest updating
        if (res.resources && res.resources > 0 && res.resources !== resources && resources === 1) {
          onResourcesChange(Math.min(res.resources, maxResources));
        }
      } catch {
        // Silent fallback
      } finally {
        setExtracting(false);
      }
    }, 600);

    return () => {
      if (extractTimerRef.current) {
        clearTimeout(extractTimerRef.current);
      }
    };
  }, [roleName, needText]);

  // Handle typing exact resource count (Rule W4)
  const handleExactNumberChange = (raw: string) => {
    const num = parseInt(raw, 10);
    if (isNaN(num)) return;
    const clamped = Math.max(1, Math.min(num, maxResources));
    onResourcesChange(clamped);
  };

  const handleBandSelect = (band: 'ONE' | 'BAND_2_5' | 'BAND_6_PLUS') => {
    if (band === 'ONE') {
      onResourcesChange(1);
    } else if (band === 'BAND_2_5') {
      if (resources < 2 || resources > 5) onResourcesChange(3);
    } else {
      if (resources < 6) onResourcesChange(6);
    }
  };

  return (
    <div className="space-y-8" data-testid="step-need-container">
      {/* Role / Task Name */}
      <div className="space-y-2">
        <label
          htmlFor="req-role-name-input"
          className="block text-sm font-semibold text-foreground"
        >
          Role or task name <span className="text-danger">*</span>
        </label>
        <input
          id="req-role-name-input"
          data-testid="role-name-input"
          type="text"
          value={roleName}
          onChange={(e) => onRoleChange(e.target.value)}
          maxLength={120}
          placeholder="e.g. Senior Backend Engineer"
          className="w-full h-[44px] px-3.5 rounded-lg border border-border bg-card text-foreground text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <div className="flex justify-between items-center text-xs text-muted-foreground">
          <span>Between 3 and 120 characters</span>
          <span>{roleName.length} / 120</span>
        </div>
      </div>

      {/* The Need */}
      <div className="space-y-2">
        <label
          htmlFor="req-need-text-input"
          className="block text-sm font-semibold text-foreground"
        >
          The need
        </label>
        <textarea
          id="req-need-text-input"
          data-testid="need-text-input"
          value={needText}
          onChange={(e) => onNeedChange(e.target.value)}
          maxLength={500}
          rows={4}
          placeholder="Describe what needs to be delivered, team context, key milestones, or specific challenges..."
          className="w-full p-3.5 rounded-lg border border-border bg-card text-foreground text-sm resize-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-muted-foreground gap-1">
          <span className="flex items-center gap-1 text-muted-foreground">
            <HelpCircle className="w-3.5 h-3.5 text-muted-foreground" />
            <span>Information only. Please do not include employee names, personal data, or confidential codes.</span>
          </span>
          <span data-testid="need-text-counter" className="shrink-0 font-mono">
            {needText.length} / 500
          </span>
        </div>
      </div>

      {/* Example Chips */}
      <div className="space-y-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Or start from an example
        </span>
        <div className="flex flex-wrap gap-2" data-testid="example-chips-group">
          {EXAMPLE_CHIPS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              data-testid={`example-chip-${chip.label.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
              onClick={() => {
                onRoleChange(chip.role);
                onNeedChange(chip.need);
              }}
              className="inline-flex items-center min-h-[44px] px-3.5 py-1.5 rounded-full border border-border bg-card hover:bg-muted text-xs font-medium text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Suggestion Box (Brief Reader - Section 5.2 & Rule R7-R10) */}
      {suggestions.length > 0 && (
        <div
          data-testid="live-suggestions-box"
          className="p-4 rounded-xl border border-primary/30 bg-primary/5 space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-primary uppercase tracking-wide">
            <Sparkles className="w-4 h-4" />
            <span>{advisorName} picked up from your description</span>
          </div>
          <div className="space-y-2">
            {suggestions.map((sug) => {
              const alreadyAnsweredByUser = userAnsweredFactors.has(sug.factorCode);

              return (
                <div
                  key={`${sug.factorCode}-${sug.optionCode}`}
                  data-testid={`suggestion-item-${sug.factorCode}`}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-card border border-border text-xs gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="font-semibold text-foreground">{sug.optionLabel}</div>
                    <div className="text-[11px] text-muted-foreground">
                      Matched: <span className="font-medium text-foreground">{sug.matchedKeywords.join(', ')}</span>
                    </div>
                  </div>
                  {alreadyAnsweredByUser ? (
                    <span className="text-[11px] text-muted-foreground italic px-2">Answered</span>
                  ) : (
                    <button
                      type="button"
                      data-testid={`accept-suggestion-${sug.factorCode}`}
                      onClick={() => onAcceptSuggestion(sug)}
                      className="inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Accept</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* How many people (Rule W4) */}
      <div className="space-y-3">
        <label className="block text-sm font-semibold text-foreground">
          How many people? <span className="text-danger">*</span>
        </label>
        <div
          role="radiogroup"
          aria-label="How many people"
          className="grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          {/* 1 Person */}
          <button
            type="button"
            role="radio"
            aria-checked={activeBand === 'ONE'}
            data-testid="count-card-one"
            onClick={() => handleBandSelect('ONE')}
            className={`min-h-[44px] p-4 rounded-xl border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              activeBand === 'ONE'
                ? 'border-primary bg-primary/5 ring-1 ring-primary'
                : 'border-border bg-card hover:bg-muted/50'
            }`}
          >
            <div className="font-bold text-sm text-foreground">1 person</div>
            <div className="text-xs text-muted-foreground">Individual contributor or specialist</div>
          </button>

          {/* 2 to 5 */}
          <button
            type="button"
            role="radio"
            aria-checked={activeBand === 'BAND_2_5'}
            data-testid="count-card-band-2-5"
            onClick={() => handleBandSelect('BAND_2_5')}
            className={`min-h-[44px] p-4 rounded-xl border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              activeBand === 'BAND_2_5'
                ? 'border-primary bg-primary/5 ring-1 ring-primary'
                : 'border-border bg-card hover:bg-muted/50'
            }`}
          >
            <div className="font-bold text-sm text-foreground">2 to 5 people</div>
            <div className="text-xs text-muted-foreground">Small project squad or team</div>
          </button>

          {/* 6 or more */}
          <button
            type="button"
            role="radio"
            aria-checked={activeBand === 'BAND_6_PLUS'}
            data-testid="count-card-band-6-plus"
            onClick={() => handleBandSelect('BAND_6_PLUS')}
            className={`min-h-[44px] p-4 rounded-xl border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              activeBand === 'BAND_6_PLUS'
                ? 'border-primary bg-primary/5 ring-1 ring-primary'
                : 'border-border bg-card hover:bg-muted/50'
            }`}
          >
            <div className="font-bold text-sm text-foreground">6 or more</div>
            <div className="text-xs text-muted-foreground">Workforce surge or entire team</div>
          </button>
        </div>

        {/* Exact number box for 2+ */}
        {activeBand !== 'ONE' && (
          <div className="pt-2 flex items-center gap-3">
            <label htmlFor="exact-count-input" className="text-xs font-medium text-foreground">
              How many exactly?
            </label>
            <input
              id="exact-count-input"
              data-testid="exact-resources-input"
              type="number"
              min={1}
              max={maxResources}
              value={resources}
              onChange={(e) => handleExactNumberChange(e.target.value)}
              className="w-24 h-[44px] px-3 rounded-lg border border-border bg-card text-foreground font-mono text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <span className="text-xs text-muted-foreground">Max {maxResources}</span>
          </div>
        )}
      </div>

      {/* What did you have in mind? (Optional) */}
      <div className="space-y-3">
        <div className="space-y-0.5">
          <label className="block text-sm font-semibold text-foreground">
            What did you have in mind? <span className="text-xs font-normal text-muted-foreground">(Optional)</span>
          </label>
          <p className="text-xs text-muted-foreground">
            {advisorName} will evaluate your initial preference against the full contract catalogue.
          </p>
        </div>

        <div
          role="radiogroup"
          aria-label="Initial route in mind"
          className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
          data-testid="preferred-route-group"
        >
          {routes.map((route) => {
            const isSelected = preferredRouteCode === route.routeCode;
            return (
              <button
                key={route.routeCode}
                type="button"
                role="radio"
                aria-checked={isSelected}
                data-testid={`preferred-route-${route.routeCode}`}
                onClick={() => onPreferredRouteChange(route.routeCode)}
                className={`min-h-[44px] p-3 rounded-lg border text-left transition-all flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isSelected
                    ? 'border-primary bg-primary/10 ring-1 ring-primary'
                    : 'border-border bg-card hover:bg-muted'
                }`}
              >
                <span className="w-6 h-6 rounded bg-primary/15 text-primary text-xs font-bold flex items-center justify-center shrink-0">
                  {route.routeCode}
                </span>
                <span className="text-xs font-medium text-foreground truncate">{route.routeName}</span>
              </button>
            );
          })}

          {/* Not sure */}
          <button
            type="button"
            role="radio"
            aria-checked={preferredRouteCode === null}
            data-testid="preferred-route-not-sure"
            onClick={() => onPreferredRouteChange(null)}
            className={`min-h-[44px] p-3 rounded-lg border text-left transition-all flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              preferredRouteCode === null
                ? 'border-primary bg-primary/10 ring-1 ring-primary'
                : 'border-border bg-card hover:bg-muted'
            }`}
          >
            <span className="w-6 h-6 rounded bg-muted text-muted-foreground text-xs font-bold flex items-center justify-center shrink-0">
              ?
            </span>
            <span className="text-xs font-medium text-foreground">Not sure</span>
          </button>
        </div>
      </div>
    </div>
  );
}
