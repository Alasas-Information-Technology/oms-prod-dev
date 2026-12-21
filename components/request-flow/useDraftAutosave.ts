'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  autosaveDraft,
  autosaveRevision,
  readApiError,
} from '@/lib/request-flow/api';
import type { AutosaveDraftInput, AutosaveDraftResult } from '@/lib/request-flow/types';

export type SaveState = 'IDLE' | 'SAVING' | 'SAVED' | 'ERROR' | 'CONFLICT';

const SAVE_DELAY_MS = 800;
const RETRY_DELAY_MS = 2500;

function formatClockTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

interface UseDraftAutosaveOptions {
  /** Reads the latest form snapshot at save time so queued saves never read stale closures. */
  buildPayload: (step: number, version: number) => AutosaveDraftInput | null;
  getDraftId: () => string | null;
  isRevision: () => boolean;
  isBlocked: () => boolean;
  getCurrentStep: () => number;
  onSaveResult: (result: AutosaveDraftResult, sentPayload: AutosaveDraftInput) => void;
  onConflictReload: () => Promise<void>;
  onBeforeSave?: () => void;
  onAfterSave?: (id: string) => Promise<boolean | void>;
}

/**
 * Serializes draft/revision autosave requests in a promise queue.
 * Each write sends the optimistic `version` returned by the previous write,
 * preventing 409 version conflicts when the user edits quickly across fields.
 */
export function useDraftAutosave({
  buildPayload,
  getDraftId,
  isRevision,
  isBlocked,
  getCurrentStep,
  onSaveResult,
  onConflictReload,
  onBeforeSave,
  onAfterSave,
}: UseDraftAutosaveOptions) {
  const [saveState, setSaveState] = useState<SaveState>('IDLE');
  const [savedAt, setSavedAt] = useState('');
  const [conflictNotice, setConflictNotice] = useState<string | null>(null);

  const versionRef = useRef(1);
  const saveSucceededRef = useRef(false);
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const enqueueSaveRef = useRef<(stepValue: number) => Promise<void>>(() => Promise.resolve());

  // Keep latest callbacks in a ref so timers/queued tasks always see fresh handlers.
  const optsRef = useRef({
    buildPayload,
    getDraftId,
    isRevision,
    isBlocked,
    getCurrentStep,
    onSaveResult,
    onConflictReload,
    onBeforeSave,
    onAfterSave,
  });
  useEffect(() => {
    optsRef.current = {
      buildPayload,
      getDraftId,
      isRevision,
      isBlocked,
      getCurrentStep,
      onSaveResult,
      onConflictReload,
      onBeforeSave,
      onAfterSave,
    };
  });

  const clearTimers = useCallback(() => {
    if (saveTimerRef.current !== null) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (retryTimerRef.current !== null) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const enqueueSave = useCallback((stepValue: number): Promise<void> => {
    const task = saveQueueRef.current.then(async () => {
      const {
        getDraftId: readDraftId,
        buildPayload: createPayload,
        isRevision: checkRevision,
        isBlocked: checkBlocked,
        getCurrentStep: readStep,
        onSaveResult: handleResult,
        onConflictReload: reloadOnConflict,
        onBeforeSave: beforeSave,
        onAfterSave: afterSave,
      } = optsRef.current;

      const id = readDraftId();
      saveSucceededRef.current = false;
      if (!id) return;

      const payload = createPayload(stepValue, versionRef.current);
      if (!payload) return;

      beforeSave?.();
      setSaveState('SAVING');

      try {
        const result = checkRevision()
          ? await autosaveRevision(id, payload)
          : await autosaveDraft(id, payload);

        versionRef.current = result.version;
        handleResult(result, payload);
        if ((await afterSave?.(id)) === false) {
          setSaveState('ERROR');
          return;
        }

        saveSucceededRef.current = true;
        if (retryTimerRef.current !== null) {
          clearTimeout(retryTimerRef.current);
          retryTimerRef.current = null;
        }
        setSaveState('SAVED');
        setSavedAt(formatClockTime(result.savedAt));
        setConflictNotice(null);
      } catch (error) {
        const details = readApiError(error);
        if (
          details.code === 'DRAFT_VERSION_CONFLICT' ||
          details.code === 'REVISION_VERSION_CONFLICT'
        ) {
          setSaveState('CONFLICT');
          setConflictNotice(
            'This draft was changed in another tab or window. The latest saved version is loaded here.',
          );
          try {
            await reloadOnConflict();
          } catch {
            setConflictNotice(
              'This draft was changed in another tab or window. Reload the page to see the latest version.',
            );
          }
          return;
        }

        setSaveState('ERROR');
        const retryable =
          details.status == null || details.status === 429 || details.status >= 500;
        if (retryable && !retryTimerRef.current && !checkBlocked()) {
          retryTimerRef.current = setTimeout(() => {
            retryTimerRef.current = null;
            void enqueueSaveRef.current(readStep());
          }, Math.max(RETRY_DELAY_MS, details.retryAfterSeconds * 1000));
        }
      }
    });

    // Swallow rejection on the chain itself so future saves keep running.
    saveQueueRef.current = task.catch(() => undefined);
    return saveQueueRef.current;
  }, []);

  useEffect(() => {
    enqueueSaveRef.current = enqueueSave;
  }, [enqueueSave]);

  const scheduleSave = useCallback(() => {
    if (optsRef.current.isBlocked()) return;
    clearTimers();
    setSaveState('SAVING');
    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null;
      void enqueueSave(optsRef.current.getCurrentStep());
    }, SAVE_DELAY_MS);
  }, [clearTimers, enqueueSave]);

  const getVersion = useCallback(() => versionRef.current, []);
  const setVersion = useCallback((version: number) => {
    versionRef.current = version;
  }, []);
  const didSaveSucceed = useCallback(() => saveSucceededRef.current, []);
  const hasSaveTimer = useCallback(() => saveTimerRef.current !== null, []);
  const hasPendingTimer = useCallback(
    () => Boolean(saveTimerRef.current || retryTimerRef.current),
    [],
  );
  const waitForQueue = useCallback(() => saveQueueRef.current, []);

  return {
    saveState,
    setSaveState,
    savedAt,
    conflictNotice,
    enqueueSave,
    scheduleSave,
    clearTimers,
    getVersion,
    setVersion,
    didSaveSucceed,
    hasSaveTimer,
    hasPendingTimer,
    waitForQueue,
  };
}
