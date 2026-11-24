
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useAuth } from "@/context/AuthContext";

import {
  DAILY_REPORTS,
  currentDubaiMonth,
  getReportView,
  initialPreviewState,
  type PreviewState,
  type WorkDecision,
} from "@/lib/outsourced-team-preview";

const STORAGE_PREFIX =
  "oms-outsourced-team-preview-v2:";

export function useOutsourcedTeamPreview() {
  const { user } = useAuth();

  const key =
    user?.userId && user.loginSessionId
      ? `${STORAGE_PREFIX}${user.userId}:${user.loginSessionId}`
      : null;

  const [state, setState] =
    useState<PreviewState>(initialPreviewState);

  const [loadedKey, setLoadedKey] =
    useState<string | null>(null);

  useEffect(() => {
    if (!key) {
      setState(initialPreviewState());
      setLoadedKey(null);
      return;
    }

    try {
      const stored = sessionStorage.getItem(key);

      if (stored) {
        const parsed = JSON.parse(
          stored,
        ) as Partial<PreviewState>;

        const initial = initialPreviewState();

        setState({
          corrections: Array.isArray(
            parsed.corrections,
          )
            ? parsed.corrections
            : initial.corrections,

          leaves: Array.isArray(parsed.leaves)
            ? parsed.leaves
            : initial.leaves,

          decisions:
            parsed.decisions &&
            typeof parsed.decisions === "object"
              ? parsed.decisions
              : {},

          ratings:
            parsed.ratings &&
            typeof parsed.ratings === "object"
              ? parsed.ratings
              : {},
        });
      } else {
        setState(initialPreviewState());
      }
    } catch {
      setState(initialPreviewState());
    }

    setLoadedKey(key);
  }, [key]);

  useEffect(() => {
    if (!key || loadedKey !== key) return;

    try {
      sessionStorage.setItem(
        key,
        JSON.stringify(state),
      );
    } catch {
      // Browser storage may be unavailable.
    }
  }, [key, loadedKey, state]);

  const reports = useMemo(
    () =>
      DAILY_REPORTS.map((report) =>
        getReportView(report, state),
      ),
    [state],
  );

  const decideCorrection = useCallback(
    (
      id: string,
      status: "approved" | "rejected",
      remark: string,
    ) => {
      if (
        status === "rejected" &&
        !remark.trim()
      ) {
        return;
      }

      setState((previous) => ({
        ...previous,

        corrections: previous.corrections.map(
          (item) =>
            item.id === id &&
            item.status === "pending"
              ? {
                  ...item,
                  status,
                  managerRemark: remark.trim(),
                }
              : item,
        ),
      }));
    },
    [],
  );

  const decideLeave = useCallback(
    (
      id: string,
      status: "approved" | "rejected",
      remark: string,
    ) => {
      if (
        status === "rejected" &&
        !remark.trim()
      ) {
        return;
      }

      setState((previous) => ({
        ...previous,

        leaves: previous.leaves.map(
          (item) =>
            item.id === id &&
            item.status === "pending"
              ? {
                  ...item,
                  status,
                  managerRemark: remark.trim(),
                }
              : item,
        ),
      }));
    },
    [],
  );

  const decideWork = useCallback(
    (id: string, decision: WorkDecision) => {
      setState((previous) => {
        const report = DAILY_REPORTS.find(
          (item) => item.id === id,
        );

        if (
          !report ||
          previous.decisions[id]
        ) {
          return previous;
        }

        const day = getReportView(
          report,
          previous,
        );

        if (
          day.hasPendingCorrection ||
          day.minutes === null
        ) {
          return previous;
        }

        if (
          decision.amendment === "yes" &&
          !decision.amendmentRemark.trim()
        ) {
          return previous;
        }

        if (
          decision.status === "inquiry" &&
          (!day.isShort ||
            !decision.managerRemark.trim())
        ) {
          return previous;
        }

        if (
          decision.salaryDecision === "recommend" &&
          (!day.isShort ||
            !decision.managerRemark.trim())
        ) {
          return previous;
        }

        if (
          !day.isShort &&
          (decision.status !== "accepted" ||
            decision.salaryDecision !== "none")
        ) {
          return previous;
        }

        return {
          ...previous,

          decisions: {
            ...previous.decisions,
            [id]: decision,
          },
        };
      });
    },
    [],
  );

  const acceptBulk = useCallback(
    (ids: string[]) => {
      setState((previous) => {
        const decisions = {
          ...previous.decisions,
        };

        for (const id of ids) {
          const report = DAILY_REPORTS.find(
            (item) => item.id === id,
          );

          if (
            !report ||
            decisions[id]
          ) {
            continue;
          }

          const day = getReportView(
            report,
            previous,
          );

          if (
            day.isShort ||
            day.minutes === null ||
            day.hasPendingCorrection
          ) {
            continue;
          }

          decisions[id] = {
            status: "accepted",
            amendment: "no",
            amendmentRemark: "",
            salaryDecision: "none",
            managerRemark: "",
          };
        }

        return {
          ...previous,
          decisions,
        };
      });
    },
    [],
  );

  const resubmitWork = useCallback(
    (id: string) => {
      setState((previous) => {
        if (
          previous.decisions[id]?.status !==
          "inquiry"
        ) {
          return previous;
        }

        const decisions = {
          ...previous.decisions,
        };

        delete decisions[id];

        return {
          ...previous,
          decisions,
        };
      });
    },
    [],
  );

  const saveRating = useCallback(
    (
      employeeId: string,
      month: string,
      score: number,
      comment: string,
    ) => {
      if (
        month >= currentDubaiMonth() ||
        score < 1 ||
        score > 5 ||
        !Number.isInteger(score * 2)
      ) {
        return;
      }

      setState((previous) => ({
        ...previous,

        ratings: {
          ...previous.ratings,
          [`${employeeId}:${month}`]: {
            score,
            comment: comment.trim(),
          },
        },
      }));
    },
    [],
  );

  const resetPreview = useCallback(
    () => setState(initialPreviewState()),
    [],
  );

  return {
    state,
    reports,
    ready: !key || loadedKey === key,
    decideCorrection,
    decideLeave,
    decideWork,
    acceptBulk,
    resubmitWork,
    saveRating,
    resetPreview,
  };
}
