
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { useAuth } from "@/context/AuthContext";

import {
  deleteWorkEntry,
  loadWorkEntries,
  saveWorkEntry,
  workApiError,
  type WorkEntry,
  type WorkEntryInput,
} from "@/lib/work-management";

export function useWorkManagement() {
  const { user, isLoading } = useAuth();

  const userId = user?.userId ?? null;

  const [entries, setEntries] =
    useState<WorkEntry[]>([]);

  const [loadedFor, setLoadedFor] =
    useState<string | null>(null);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const requestSequence = useRef(0);

  const reload = useCallback(async () => {
    const requestId =
      ++requestSequence.current;

    if (!userId) {
      setEntries([]);
      setLoadedFor(null);
      setLoading(false);
      setError("");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const results =
        await loadWorkEntries();

      if (
        requestId !==
        requestSequence.current
      ) {
        return;
      }

      setEntries(results);
      setLoadedFor(userId);
      setError("");
    } catch (reason) {
      if (
        requestId !==
        requestSequence.current
      ) {
        return;
      }

      setEntries([]);
      setLoadedFor(null);
      setError(workApiError(reason));
    } finally {
      if (
        requestId ===
        requestSequence.current
      ) {
        setLoading(false);
      }
    }
  }, [userId]);

  useEffect(() => {
    void reload();

    return () => {
      requestSequence.current += 1;
    };
  }, [reload]);

  useEffect(() => {
    if (!userId) return;

    const onFocus = () => {
      void reload();
    };

    window.addEventListener(
      "focus",
      onFocus,
    );

    return () => {
      window.removeEventListener(
        "focus",
        onFocus,
      );
    };
  }, [userId, reload]);

  const save = useCallback(
    async (
      input: WorkEntryInput,
      id?: string,
    ): Promise<WorkEntry> => {
      if (!userId) {
        throw new Error(
          "Please sign in to save daily work.",
        );
      }

      const original = id
        ? entries.find(
            (entry) => entry.id === id,
          )
        : entries.find(
            (entry) =>
              entry.date === input.date,
          );

      if (id && !original) {
        throw new Error(
          "The selected work report could not be found. Refresh the page.",
        );
      }

      const result =
        await saveWorkEntry(
          input,
          original,
        );

      await reload();

      return result;
    },
    [
      userId,
      entries,
      reload,
    ],
  );

  const remove = useCallback(
    async (id: string): Promise<void> => {
      if (!userId) {
        throw new Error(
          "Please sign in to delete daily work.",
        );
      }

      const entry = entries.find(
        (item) => item.id === id,
      );

      if (!entry) {
        throw new Error(
          "The selected work report could not be found. Refresh the page.",
        );
      }

      if (
        entry.reviewStatus === "accepted"
      ) {
        throw new Error(
          "Accepted daily work cannot be deleted.",
        );
      }

      await deleteWorkEntry(
        entry.date,
      );

      await reload();
    },
    [
      userId,
      entries,
      reload,
    ],
  );

  const needsLogin =
    !isLoading && !userId;

  const ready =
    !isLoading &&
    !loading &&
    Boolean(userId) &&
    loadedFor === userId &&
    !error;

  return {
    entries:
      loadedFor === userId
        ? entries
        : [],

    ready,
    needsLogin,

    loading:
      isLoading || loading,

    error,

    reload,
    save,
    remove,
  };
}
