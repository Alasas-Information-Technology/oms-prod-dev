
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

export function useWorkManagement() {
  const { user, isLoading } = useAuth();

  const userId = user?.userId ?? null;

  const [entries, setEntries] =
    useState<WorkEntry[]>([]);

  const [loadedFor, setLoadedFor] =
    useState<string | null>(null);

  const [error, setError] = useState("");

  const reload = useCallback(() => {
    if (!userId) {
      setEntries([]);
      setLoadedFor(null);
      return;
    }

    try {
      setEntries(loadWorkEntries(userId));
      setError("");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to load daily work.",
      );
    } finally {
      setLoadedFor(userId);
    }
  }, [userId]);

  useEffect(() => {
    setLoadedFor(null);
    reload();
  }, [reload]);

  useEffect(() => {
    if (!userId) return;

    const onStorage = (
      event: StorageEvent,
    ) => {
      if (
        event.key ===
        `diez-oms-work-management-v1:${userId}`
      ) {
        reload();
      }
    };

    window.addEventListener(
      "storage",
      onStorage,
    );

    return () =>
      window.removeEventListener(
        "storage",
        onStorage,
      );
  }, [userId, reload]);

  const save = useCallback(
    (
      input: WorkEntryInput,
      id?: string,
    ) => {
      if (!userId) {
        throw new Error(
          "Please sign in to save your work.",
        );
      }

      const result = saveWorkEntry(
        userId,
        input,
        id,
      );

      reload();
      return result;
    },
    [userId, reload],
  );

  const remove = useCallback(
    (id: string) => {
      if (!userId) {
        throw new Error(
          "Please sign in to delete your work.",
        );
      }

      deleteWorkEntry(userId, id);
      reload();
    },
    [userId, reload],
  );

  return {
    entries:
      loadedFor === userId
        ? entries
        : [],

    ready:
      !isLoading &&
      !!userId &&
      loadedFor === userId &&
      !error,

    needsLogin:
      !isLoading && !userId,

    error,
    reload,
    save,
    remove,
  };
}
