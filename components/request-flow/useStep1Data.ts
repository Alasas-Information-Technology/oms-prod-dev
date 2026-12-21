'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  extractSuggestions,
  getRequestJobFamilies,
  getRequestJobProfiles,
  getWizardJobDescription,
} from '@/lib/request-flow/api';
import { SUGGESTED_QUESTIONS, type AnswersState } from '@/lib/request-flow/answers';
import type {
  AnswerKey,
  DesignationSummary,
  DurationStop,
  ExtractSuggestion,
  RequestCatalog,
  RequestJobFamilyItem,
  RequestJobProfileItem,
  WizardJobDescription,
} from '@/lib/request-flow/types';

interface UseStep1DataOptions {
  draftId: string | null;
  step: number;
  initialLoading: boolean;
  catalog: RequestCatalog | null;
  jobFamilyId: string | null;
  designation: DesignationSummary | null;
  jdAdditionalText: string;
  getAnswers: () => AnswersState;
  onSuggestedResources: (resources: number) => void;
}

/**
 * Loads Step 1 reference data (job families, profiles, standard JD) on demand
 * and debounces AI brief extraction from the role description.
 */
export function useStep1Data({
  draftId,
  step,
  initialLoading,
  catalog,
  jobFamilyId,
  designation,
  jdAdditionalText,
  getAnswers,
  onSuggestedResources,
}: UseStep1DataOptions) {
  const [jobFamilies, setJobFamilies] = useState<RequestJobFamilyItem[]>([]);
  const [jobFamiliesLoading, setJobFamiliesLoading] = useState(false);
  const [jobFamiliesNoneText, setJobFamiliesNoneText] = useState<string | null>(null);

  const [jobProfiles, setJobProfiles] = useState<RequestJobProfileItem[]>([]);
  const [jobProfilesLoading, setJobProfilesLoading] = useState(false);
  const [jobProfilesNoneText, setJobProfilesNoneText] = useState<string | null>(null);

  const [jd, setJd] = useState<WizardJobDescription | null>(null);
  const [jdLoading, setJdLoading] = useState(false);
  const [jdError, setJdError] = useState<string | null>(null);
  const [jdRetryTick, setJdRetryTick] = useState(0);

  const [suggestions, setSuggestions] = useState<Partial<Record<AnswerKey, ExtractSuggestion>>>({});
  const [durationSuggestion, setDurationSuggestion] = useState<(DurationStop & { note?: string | null }) | null>(null);

  // Deduplication keys so revisiting Step 1 or moving between Step 1 and 2 skips redundant fetches.
  const loadedFamiliesDraftRef = useRef<string | null>(null);
  const loadedProfilesKeyRef = useRef<string | null>(null);
  const jdHydratedKeyRef = useRef<string | null>(null);
  const jdRetryHandledRef = useRef(0);
  const extractTokenRef = useRef(0);
  const lastExtractedKeyRef = useRef<string | null>(null);

  // Keep latest callbacks in refs so the debounced extract effect doesn't re-run on parent renders.
  const callbacksRef = useRef({ getAnswers, onSuggestedResources });
  useEffect(() => {
    callbacksRef.current = { getAnswers, onSuggestedResources };
  });

  // Load job families only once Step 1 is visited for the current draft.
  useEffect(() => {
    if (!draftId || initialLoading || step !== 1 || loadedFamiliesDraftRef.current === draftId) return;
    let cancelled = false;
    void Promise.resolve()
      .then(() => {
        if (!cancelled) setJobFamiliesLoading(true);
        return getRequestJobFamilies(draftId);
      })
      .then((res) => {
        if (cancelled) return;
        loadedFamiliesDraftRef.current = draftId;
        setJobFamilies(res.items);
        setJobFamiliesNoneText(res.noneText);
      })
      .catch(() => {
        if (!cancelled) setJobFamilies([]);
      })
      .finally(() => {
        if (!cancelled) setJobFamiliesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [draftId, initialLoading, step]);

  // Load job profiles for the selected job family once Step 1 is visited.
  useEffect(() => {
    if (!draftId || !jobFamilyId || initialLoading || step !== 1) return;
    const key = `${draftId}:${jobFamilyId}`;
    if (loadedProfilesKeyRef.current === key) return;
    let cancelled = false;
    void Promise.resolve()
      .then(() => {
        if (!cancelled) setJobProfilesLoading(true);
        return getRequestJobProfiles(draftId, jobFamilyId);
      })
      .then((res) => {
        if (cancelled) return;
        loadedProfilesKeyRef.current = key;
        setJobProfiles(res.items);
        setJobProfilesNoneText(res.noneText);
      })
      .catch(() => {
        if (!cancelled) setJobProfiles([]);
      })
      .finally(() => {
        if (!cancelled) setJobProfilesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [draftId, jobFamilyId, initialLoading, step]);

  // Hydrate the standard JD (also used on Step 4 Review for minimum-length validation).
  useEffect(() => {
    if (!draftId || !jobFamilyId) return;
    const key = `${draftId}:${jobFamilyId}`;
    const isRetry = jdRetryTick !== jdRetryHandledRef.current;
    if (!isRetry && jdHydratedKeyRef.current === key) return;
    jdRetryHandledRef.current = jdRetryTick;
    let cancelled = false;
    void Promise.resolve()
      .then(() => {
        if (!cancelled) {
          setJdLoading(true);
          setJdError(null);
        }
        return getWizardJobDescription(draftId, jobFamilyId);
      })
      .then((res) => {
        if (cancelled) return;
        jdHydratedKeyRef.current = key;
        setJd(res);
      })
      .catch(() => {
        if (cancelled) return;
        setJd(null);
        setJdError("Couldn't load the job description. Try again.");
      })
      .finally(() => {
        if (!cancelled) setJdLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [draftId, jobFamilyId, jdRetryTick]);

  // Extract Brain & headcount suggestions from the role description on Steps 1–2.
  useEffect(() => {
    if (!catalog || !designation || !draftId || step > 2) return;
    const trimmed = jdAdditionalText.trim();
    const extractKey = `${draftId}:${designation.id}:${trimmed}`;
    if (lastExtractedKeyRef.current === extractKey) return;

    const token = ++extractTokenRef.current;
    const timer = setTimeout(() => {
      lastExtractedKeyRef.current = extractKey;
      if (!trimmed) {
        setSuggestions({});
        setDurationSuggestion(null);
        return;
      }

      extractSuggestions(draftId, designation.id, jdAdditionalText.slice(0, catalog.limits.maxNeedLength))
        .then((result) => {
          if (extractTokenRef.current !== token) return;
          const currentAnswers = callbacksRef.current.getAnswers();
          const found: Partial<Record<AnswerKey, ExtractSuggestion>> = {};
          for (const suggestion of result.suggestions) {
            const key = SUGGESTED_QUESTIONS[suggestion.question];
            if (!key || key === 'duration' || currentAnswers[key]) continue;
            found[key] = suggestion;
          }
          setSuggestions(found);
          setDurationSuggestion(result.durationSuggestion ?? null);
          if (result.resources !== null && result.resources > 0) {
            callbacksRef.current.onSuggestedResources(
              Math.min(result.resources, catalog.limits.maxResources),
            );
          }
        })
        .catch(() => {
          if (extractTokenRef.current === token) {
            setSuggestions({});
            setDurationSuggestion(null);
          }
        });
    }, 600);

    return () => clearTimeout(timer);
  }, [catalog, designation, draftId, jdAdditionalText, step]);

  const hydrateJdFromPage = useCallback((pageId: string, familyId: string | null, pageJd: WizardJobDescription | null | undefined) => {
    if (pageJd && familyId) {
      jdHydratedKeyRef.current = `${pageId}:${familyId}`;
    }
    setJd(pageJd ?? null);
  }, []);

  const resetForFamilyChange = useCallback(() => {
    setJobProfiles([]);
    setJobProfilesNoneText(null);
    jdHydratedKeyRef.current = null;
    setJd(null);
  }, []);

  const retryJd = useCallback(() => {
    setJdRetryTick((n) => n + 1);
  }, []);

  return {
    jobFamilies,
    jobFamiliesLoading,
    jobFamiliesNoneText,
    jobProfiles,
    jobProfilesLoading,
    jobProfilesNoneText,
    jd,
    jdLoading,
    jdError,
    retryJd,
    hydrateJdFromPage,
    resetForFamilyChange,
    suggestions,
    durationSuggestion,
    setDurationSuggestion,
  };
}
