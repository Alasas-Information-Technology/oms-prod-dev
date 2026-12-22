"use client";

import { Button } from '@/components/ui/button';
import { ANSWER_LABELS, optionsFor } from '@/lib/request-flow/answers';
import type { AnswerKey, ChosenAnswer, ExtractSuggestion, RequestCatalog } from '@/lib/request-flow/types';
import { Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AiBlobWarpAvatar } from '../ui/ai-blob-warp';
import { HaloCard, HaloCardHeader } from '../ui/halo-card';
import { Badge } from '../ui/badge';

interface FloatingSuggestionsPanelProps {
  catalog: RequestCatalog;
  suggestions: Partial<Record<AnswerKey, ExtractSuggestion>>;
  answers: Record<AnswerKey, ChosenAnswer | null>;
  onApply: (key: AnswerKey, value: string, label: string) => void;
  onJumpToQuestion?: (key: AnswerKey) => void;
}

export function FloatingSuggestionsPanel({
  catalog,
  suggestions,
  answers,
  onApply,
  onJumpToQuestion,
}: FloatingSuggestionsPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [dismissedKeys, setDismissedKeys] = useState<Set<AnswerKey>>(new Set());
  const [appliedKeys, setAppliedKeys] = useState<Set<AnswerKey>>(new Set());
  const pillRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Active suggestions: present in suggestions, not dismissed
  const activeSuggestions = Object.entries(suggestions).filter(
    ([key, s]) => s && !dismissedKeys.has(key as AnswerKey),
  ) as [AnswerKey, ExtractSuggestion][];

  // Number of unhandled (not dismissed, not yet applied)
  const pendingCount = activeSuggestions.filter(([key]) => !appliedKeys.has(key)).length;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
        pillRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (activeSuggestions.length === 0) {
    return null;
  }

  const handleApply = (key: AnswerKey, s: ExtractSuggestion) => {
    const option = optionsFor(catalog, key).find((o) => o.value === s.code);
    const value = option ? option.value : s.code;
    const label = option ? option.label : s.label;
    onApply(key, value, label);
    setAppliedKeys((prev) => new Set([...prev, key]));
  };

  const handleDismiss = (key: AnswerKey) => {
    setDismissedKeys((prev) => new Set([...prev, key]));
  };

  const handleApplyAll = () => {
    for (const [key, s] of activeSuggestions) {
      if (!appliedKeys.has(key)) {
        handleApply(key, s);
      }
    }
  };

  return (
    <>
      {/* Floating Pill at bottom right */}
      {!isOpen && (
        <aside
          role="region"
          aria-label="Suggestions pill"
          className="fixed bottom-24 right-4 sm:bottom-28 sm:right-6 z-40 print:hidden"
        >
          <Button
            size='icon-xl'
            variant='outline'
            ref={pillRef}
            data-testid="suggestions-pill"
            aria-label={`${activeSuggestions.length} suggestions available`}
            onClick={() => setIsOpen(true)}
            className="rounded-full shadow-lg p-0! size-18 relative transition-transform hover:scale-105 motion-reduce:transition-none motion-reduce:hover:scale-100"
          >
            <AiBlobWarpAvatar className="size-16 text-amber-300" aria-hidden="true" />
            <Badge variant='destructive' className='absolute top-0 right-0 rounded-full'>{activeSuggestions.length}</Badge>
          </Button>
        </aside>
      )}

      {/* Floating panel / bottom sheet */}
      {isOpen && (
        <HaloCard
          ref={panelRef}
          role="region"
          aria-label="Suggestions"
          data-testid="suggestions-panel"
          className="fixed inset-x-0 bottom-0 sm:bottom-20 sm:right-6 sm:left-auto sm:w-96 bg-card text-card-foreground border border-border rounded-t-2xl sm:rounded-2xl shadow-2xl z-50 flex flex-col max-h-[85dvh] sm:max-h-[600px] overflow-hidden motion-reduce:transition-none print:hidden"
        >
          {/* Header */}
          <HaloCardHeader className="flex items-center justify-between ">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" aria-hidden="true" />
              <h2 className="font-semibold text-sm">Suggestions ({activeSuggestions.length})</h2>
            </div>
            <div className="flex items-center gap-2">
              {pendingCount > 1 && (
                <Button
                  data-testid="suggestions-apply-all"
                  size="sm"
                  variant="outline"
                  onClick={handleApplyAll}
                  className="h-8 text-xs  rounded-full"
                >
                  Apply all
                </Button>
              )}
              <Button
                data-testid="suggestions-close"
                size="icon"
                effect="ringHover"
                variant="outline"
                onClick={() => {
                  setIsOpen(false);
                  pillRef.current?.focus();
                }}
                aria-label="Close suggestions panel"
                className="h-8 w-8 rounded-full"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </HaloCardHeader>

          {/* Suggestion list */}
          <div className="p-4 space-y-3 overflow-y-auto flex-1">
            {activeSuggestions.map(([key, s]) => {
              const currentChoice = answers[key];
              const isApplied = appliedKeys.has(key);
              const hasExistingDifferentChoice =
                currentChoice && currentChoice.value !== s.code;

              return (
                <article
                  key={key}
                  data-testid={`suggestion-item-${key}`}
                  className="p-3.5 rounded-xl border border-border bg-card space-y-2.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <button
                        type="button"
                        onClick={() => {
                          onJumpToQuestion?.(key);
                          const el = document.getElementById(`question-group-${key}`);
                          const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                          el?.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth' });
                        }}
                        className="font-semibold text-foreground hover:underline text-left"
                      >
                        {ANSWER_LABELS[key] || key}
                      </button>
                      <div className="text-muted-foreground mt-0.5">
                        Suggests: <span className="font-medium text-foreground">{s.label}</span>
                      </div>
                    </div>
                    {isApplied && (
                      <span
                        data-testid={`applied-badge-${key}`}
                        className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-medium text-[11px] shrink-0"
                      >
                        Applied
                      </span>
                    )}
                  </div>

                  {s.matched && s.matched.length > 0 && (
                    <p className="text-muted-foreground italic bg-muted/40 p-2 rounded text-[11px]">
                      &ldquo;{s.matched.join(', ')}&rdquo;
                    </p>
                  )}

                  {hasExistingDifferentChoice && !isApplied && (
                    <div className="text-amber-700 dark:text-amber-300 text-[11px] bg-amber-50 dark:bg-amber-950/40 p-1.5 rounded">
                      You answered: <span className="font-semibold">{currentChoice.label}</span>
                    </div>
                  )}

                  {/* Actions */}
                  {!isApplied && (
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <Button
                        type="button"
                        data-testid={`suggestion-dismiss-${key}`}
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDismiss(key)}
                        className="h-8 text-xs text-muted-foreground hover:text-foreground min-h-[36px]"
                      >
                        Dismiss
                      </Button>

                      {hasExistingDifferentChoice ? (
                        <Button
                          type="button"
                          data-testid={`suggestion-replace-${key}`}
                          size="sm"
                          onClick={() => handleApply(key, s)}
                          className="h-8 text-xs min-h-[36px] bg-amber-600 hover:bg-amber-700 text-white"
                        >
                          Replace
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          data-testid={`suggestion-apply-${key}`}
                          size="sm"
                          onClick={() => handleApply(key, s)}
                          className="h-8 text-xs min-h-[36px]"
                        >
                          Apply
                        </Button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </HaloCard>
      )}
    </>
  );
}
