/**
 * Upload State Machine Hook
 * Conforming to Spec Sections 8.2 and 8.5.
 *
 * Sequence: idle -> uploading (progress, cancel) -> scanning -> reading -> review -> saving -> saved
 * Error handling: maps every 7.3 error code to section 8 plain-English copy.
 * Retains stagingId & analysisResult. Resilient to re-render & component unmount.
 */

import { useState, useRef, useCallback, useEffect } from "react";
import { stageEmployeeFile, analyzeStagedFile, deleteStagedFile } from "./api";
import {
  UploadMachineState,
  UploadStep,
  UploadMachineError,
  AnalyzeResponse,
  mapErrorCodeToUserMessage,
} from "./types";

export interface StartUploadOptions {
  typeCode?: string;
  purpose?: "DOCUMENT" | "PHOTO";
  autoAnalyze?: boolean;
}

export interface UseUploadStateMachineReturn extends UploadMachineState {
  startUpload: (file: File, options?: StartUploadOptions) => Promise<string | null>;
  cancel: () => void;
  save: (commitFn: (stagingId: string) => Promise<unknown>) => Promise<boolean>;
  reset: () => void;
  retry: () => void;
  setReviewDirectly: (params: {
    stagingId: string;
    fileName: string;
    fileSize: number;
    analysis?: AnalyzeResponse | null;
  }) => void;
  isIdle: boolean;
  isUploading: boolean;
  isScanning: boolean;
  isReading: boolean;
  isReview: boolean;
  isSaving: boolean;
  isSaved: boolean;
  isError: boolean;
}

const INITIAL_STATE: UploadMachineState = {
  step: "idle",
  progress: 0,
  stagingId: null,
  fileName: null,
  fileSize: null,
  analysis: null,
  error: null,
};

export function useUploadStateMachine(): UseUploadStateMachineReturn {
  const [state, setState] = useState<UploadMachineState>(INITIAL_STATE);

  const abortControllerRef = useRef<AbortController | null>(null);
  const lastFileRef = useRef<{ file: File; options?: StartUploadOptions } | null>(
    null
  );
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, []);

  const reset = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setState(INITIAL_STATE);
  }, []);

  const cancel = useCallback(() => {
    const currentStagingId = state.stagingId;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    // Clean up server staging file asynchronously if it was created
    if (currentStagingId) {
      deleteStagedFile(currentStagingId).catch(() => {
        // Silently catch staging cleanup error
      });
    }
    setState(INITIAL_STATE);
  }, [state.stagingId]);

  const startUpload = useCallback(
    async (file: File, options: StartUploadOptions = {}): Promise<string | null> => {
      if (!file) return null;

      lastFileRef.current = { file, options };

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setState({
        step: "uploading",
        progress: 0,
        stagingId: null,
        fileName: file.name,
        fileSize: file.size,
        analysis: null,
        error: null,
      });

      try {
        // 1. Client-side rapid checks before network call
        if (file.size === 0) {
          throw { code: "FILE_EMPTY" };
        }

        const maxBytes =
          options.purpose === "PHOTO" ? 5 * 1024 * 1024 : 10 * 1024 * 1024;
        if (file.size > maxBytes) {
          throw { code: "FILE_TOO_LARGE" };
        }

        // 2. Upload to staging with progress tracking
        const uploadResult = await stageEmployeeFile(
          file,
          options.purpose || "DOCUMENT",
          options.typeCode,
          (percent) => {
            if (!isMountedRef.current) return;
            if (percent >= 100) {
              setState((prev) => ({
                ...prev,
                step: "scanning",
                progress: 100,
              }));
            } else {
              setState((prev) => ({
                ...prev,
                step: "uploading",
                progress: percent,
              }));
            }
          },
          controller.signal
        );

        if (!isMountedRef.current) return null;

        const stagingId = uploadResult.stagingId;

        // 3. Extraction / Reading phase (default true for documents)
        const shouldAnalyze =
          options.autoAnalyze !== false &&
          (options.purpose || "DOCUMENT") === "DOCUMENT";

        if (shouldAnalyze) {
          setState((prev) => ({
            ...prev,
            step: "reading",
            stagingId,
            progress: 100,
          }));

          let analysisResult: AnalyzeResponse | null = null;
          try {
            analysisResult = await analyzeStagedFile(
              stagingId,
              controller.signal
            );
          } catch (analysisErr: any) {
            // If aborted, do nothing
            if (controller.signal.aborted) return null;
            // Analysis failure does not block review; it falls back to empty fields
            analysisResult = {
              stagingId,
              readable: false,
              documentTypeSuggestion: null,
              fields: {
                documentNumber: null,
                issueDate: null,
                expiryDate: null,
              },
              warnings: [
                {
                  code: "UNREADABLE",
                  message:
                    "We couldn't read this document. Enter the details from it.",
                },
              ],
              regions: [],
              durationMs: 0,
            };
          }

          if (!isMountedRef.current) return null;

          setState((prev) => ({
            ...prev,
            step: "review",
            stagingId,
            analysis: analysisResult,
            error: null,
          }));
        } else {
          // Direct review without reading (e.g. photos or skipped analysis)
          setState((prev) => ({
            ...prev,
            step: "review",
            stagingId,
            analysis: null,
            error: null,
          }));
        }

        return stagingId;
      } catch (err: any) {
        if (!isMountedRef.current) return null;
        if (controller.signal.aborted) {
          return null;
        }
        const mappedError = mapErrorCodeToUserMessage(err);
        setState((prev) => ({
          ...prev,
          step: "error",
          error: mappedError,
        }));
        return null;
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
      }
    },
    []
  );

  const retry = useCallback(() => {
    if (lastFileRef.current) {
      startUpload(lastFileRef.current.file, lastFileRef.current.options);
    }
  }, [startUpload]);

  const save = useCallback(
    async (
      commitFn: (stagingId: string) => Promise<unknown>
    ): Promise<boolean> => {
      if (!state.stagingId) {
        setState((prev) => ({
          ...prev,
          step: "error",
          error: mapErrorCodeToUserMessage("STAGING_NOT_FOUND"),
        }));
        return false;
      }

      setState((prev) => ({
        ...prev,
        step: "saving",
        error: null,
      }));

      try {
        await commitFn(state.stagingId);
        if (!isMountedRef.current) return true;
        setState((prev) => ({
          ...prev,
          step: "saved",
          error: null,
        }));
        return true;
      } catch (err: any) {
        if (!isMountedRef.current) return false;
        const mappedError = mapErrorCodeToUserMessage(err);
        setState((prev) => ({
          ...prev,
          step: "error",
          error: mappedError,
        }));
        return false;
      }
    },
    [state.stagingId]
  );

  const setReviewDirectly = useCallback(
    ({
      stagingId,
      fileName,
      fileSize,
      analysis = null,
    }: {
      stagingId: string;
      fileName: string;
      fileSize: number;
      analysis?: AnalyzeResponse | null;
    }) => {
      setState({
        step: "review",
        progress: 100,
        stagingId,
        fileName,
        fileSize,
        analysis: analysis || null,
        error: null,
      });
    },
    []
  );

  return {
    ...state,
    startUpload,
    cancel,
    save,
    reset,
    retry,
    setReviewDirectly,
    isIdle: state.step === "idle",
    isUploading: state.step === "uploading",
    isScanning: state.step === "scanning",
    isReading: state.step === "reading",
    isReview: state.step === "review",
    isSaving: state.step === "saving",
    isSaved: state.step === "saved",
    isError: state.step === "error",
  };
}

