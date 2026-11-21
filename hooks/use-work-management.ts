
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

type WorkState = {
  userId: string | null;
  entries: WorkEntry[];
};

export function useWorkManagement() {
  const { user, isLoading } = useAuth();

  const userId = user?.userId ?? null;

  const [state, setState] = useState<WorkState>({
    userId: null,
    entries: [],
  });

  const reload = useCallback(() => {
    setState({
      userId,
      entries: userId
        ? loadWorkEntries(userId)
        : [],
    });
  }, [userId]);

  useEffect(() => {
    reload();

    window.addEventListener("storage", reload);

    window.addEventListener(
      "diez-work-management-changed",
      reload,
    );

    return () => {
      window.removeEventListener("storage", reload);

      window.removeEventListener(
        "diez-work-management-changed",
        reload,
      );
    };
  }, [reload]);

  const save = useCallback(
    (input: WorkEntryInput, id?: string) => {
      if (!userId) {
        throw new Error("Please sign in to save work.");
      }

      const entry = saveWorkEntry(
        userId,
        input,
        id,
      );

      reload();

      return entry;
    },
    [userId, reload],
  );

  const remove = useCallback(
    (id: string) => {
      if (!userId) {
        throw new Error("Please sign in to delete work.");
      }

      deleteWorkEntry(userId, id);

      reload();
    },
    [userId, reload],
  );

  return {
    entries:
      state.userId === userId
        ? state.entries
        : [],

    ready:
      !isLoading &&
      Boolean(userId) &&
      state.userId === userId,

    needsLogin: !isLoading && !userId,

    save,
    remove,
  };
}
