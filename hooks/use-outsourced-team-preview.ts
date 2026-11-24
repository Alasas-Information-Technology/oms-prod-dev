
"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import { useAuth } from "@/context/AuthContext";

import type { WorkReportReview } from "@/lib/work-reports-preview";

import type {
  MonthlyRating,
  MonthlyRatings,
} from "@/lib/outsourced-team-preview";

type SavedPreview = {
  reviews: Record<string, WorkReportReview>;
  ratings: MonthlyRatings;
};

const STORAGE_PREFIX = "oms-outsourced-team-preview-v1:";

export function useOutsourcedTeamPreview() {
  const { user } = useAuth();

  const storageKey =
    user?.userId && user.loginSessionId
      ? `${STORAGE_PREFIX}${user.userId}:${user.loginSessionId}`
      : null;

  const [loadedKey, setLoadedKey] =
    useState<string | null>(null);

  const [reviews, setReviews] = useState<
    Record<string, WorkReportReview>
  >({});

  const [ratings, setRatings] =
    useState<MonthlyRatings>({});

  useEffect(() => {
    if (!storageKey) {
      setReviews({});
      setRatings({});
      setLoadedKey(null);
      return;
    }

    try {
      const text = sessionStorage.getItem(storageKey);
      const saved: SavedPreview | null = text
        ? JSON.parse(text)
        : null;

      setReviews(saved?.reviews ?? {});
      setRatings(saved?.ratings ?? {});
    } catch {
      setReviews({});
      setRatings({});
    }

    setLoadedKey(storageKey);
  }, [storageKey]);

  useEffect(() => {
    if (!storageKey || loadedKey !== storageKey) return;

    try {
      sessionStorage.setItem(
        storageKey,
        JSON.stringify({ reviews, ratings }),
      );
    } catch {
      // The preview still works in memory.
    }
  }, [storageKey, loadedKey, reviews, ratings]);

  const saveReview = useCallback(
    (key: string, review: WorkReportReview) => {
      setReviews((previous) => {
        if (previous[key]?.status === "accepted") {
          return previous;
        }

        return {
          ...previous,
          [key]: review,
        };
      });
    },
    [],
  );

  const acceptMany = useCallback((keys: string[]) => {
    setReviews((previous) => {
      const next = { ...previous };

      for (const key of keys) {
        if (next[key]) continue;

        next[key] = {
          status: "accepted",
          salaryDecision: "none",
        };
      }

      return next;
    });
  }, []);

  const saveRating = useCallback(
    (
      employeeId: string,
      month: string,
      value: MonthlyRating,
    ) => {
      setRatings((previous) => ({
        ...previous,
        [`${employeeId}:${month}`]: value,
      }));
    },
    [],
  );

  return {
    reviews,
    ratings,
    ready: !storageKey || loadedKey === storageKey,
    saveReview,
    acceptMany,
    saveRating,
  };
}
