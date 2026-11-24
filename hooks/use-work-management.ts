
"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import { useAuth } from "@/context/AuthContext";

import {
  deleteWorkEntry,
  loadWorkEntries,
  saveWorkEntry,
  type WorkEntry,
  type WorkEntryInput,
} from "@/lib/work-management";

const STORAGE_PREFIX = "diez-oms-work-management-v1:";

export function useWorkManagement() {
  const { user, isLoading } = useAuth();

  const userId = user?.userId ?? null;

  const [entries, setEntries] = useState<WorkEntry[]>([]);
  const [loadedFor, setLoadedFor] = useState<string | null>(
    null,
  );
  const [error, setError] = useState("");

  const reload = useCallback(() => {
    if (!userId) {
      setEntries([]);
      setLoadedFor(null);
      setError("");
      return;
    }

    try {
      const results = loadWorkEntries(userId);

      setEntries(results);
      setLoadedFor(userId);
      setError("");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to load daily work.",
      );

      setLoadedFor(null);
    }
  }, [userId]);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    if (!userId) return;

    const storageKey = `${STORAGE_PREFIX}${userId}`;

    const onStorage = (event: StorageEvent) => {
      if (
        event.key === storageKey ||
        event.key === null
      ) {
        reload();
      }
    };

    const onFocus = () => {
      reload();
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onFocus);

    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocus);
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

      const result = saveWorkEntry(userId, input, id);

      reload();

      return result;
    },
    [userId, reload],
  );

  const remove = useCallback(
    async (id: string): Promise<void> => {
      if (!userId) {
        throw new Error(
          "Please sign in to delete daily work.",
        );
      }

      deleteWorkEntry(userId, id);

      reload();
    },
    [userId, reload],
  );

  const ready =
    !isLoading &&
    Boolean(userId) &&
    loadedFor === userId &&
    !error;

  return {
    entries:
      loadedFor === userId ? entries : [],

    ready,
    needsLogin: !isLoading && !userId,
    loading: isLoading || (Boolean(userId) && !ready && !error),
    error,

    reload,
    save,
    remove,
  };
}
