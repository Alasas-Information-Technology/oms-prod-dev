/**
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { useUploadStateMachine } from "../upload-machine";
import * as api from "../api";
import { assertAnalyzeResponse } from "../analyze-contract";
import { DOCUMENT_ERROR_MESSAGES, mapErrorCodeToUserMessage } from "../types";
import type { AnalyzeResponse } from "../types";

/**
 * The analyze response is never hand-written: it is the contract captured from
 * the real endpoint by scripts/capture-analyze-contracts.mjs.
 */
function capturedAnalysis(name: string): AnalyzeResponse {
  const raw = JSON.parse(
    readFileSync(join(process.cwd(), "test", "contracts", "analyze", `${name}.json`), "utf8")
  );
  return assertAnalyzeResponse(raw.body.data);
}

vi.mock("../api", () => ({
  stageEmployeeFile: vi.fn(),
  analyzeStagedFile: vi.fn(),
  deleteStagedFile: vi.fn(),
}));

describe("Upload State Machine Hook (useUploadStateMachine)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("starts in idle state", () => {
    const { result } = renderHook(() => useUploadStateMachine());

    expect(result.current.step).toBe("idle");
    expect(result.current.isIdle).toBe(true);
    expect(result.current.isUploading).toBe(false);
    expect(result.current.isReview).toBe(false);
    expect(result.current.stagingId).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it("completes full happy path: uploading -> scanning -> reading -> review", async () => {
    const mockFile = new File(["dummy content"], "passport.pdf", {
      type: "application/pdf",
    });

    vi.mocked(api.stageEmployeeFile).mockImplementation(
      async (file, purpose, typeCode, onProgress) => {
        onProgress?.(50);
        onProgress?.(100);
        return {
          stagingId: "stage-123",
          name: "passport.pdf",
          size: 1024,
          contentType: "application/pdf",
          scan: "CLEAN",
        };
      }
    );

    vi.mocked(api.analyzeStagedFile).mockResolvedValue(capturedAnalysis("passport-clean"));

    const { result } = renderHook(() => useUploadStateMachine());

    await act(async () => {
      await result.current.startUpload(mockFile, { typeCode: "PASSPORT" });
    });

    expect(result.current.step).toBe("review");
    expect(result.current.isReview).toBe(true);
    expect(result.current.stagingId).toBe("stage-123");
    expect(result.current.fileName).toBe("passport.pdf");
    expect(result.current.analysis?.readable).toBe(true);
    expect(result.current.analysis?.fields.documentNumber?.value).toBe(
      "P12345678"
    );
  });

  it("handles empty file error immediately before network call", async () => {
    const emptyFile = new File([], "empty.pdf", { type: "application/pdf" });
    const { result } = renderHook(() => useUploadStateMachine());

    await act(async () => {
      await result.current.startUpload(emptyFile);
    });

    expect(result.current.step).toBe("error");
    expect(result.current.isError).toBe(true);
    expect(result.current.error?.code).toBe("FILE_EMPTY");
    expect(result.current.error?.message).toBe(
      DOCUMENT_ERROR_MESSAGES.FILE_EMPTY
    );
    expect(api.stageEmployeeFile).not.toHaveBeenCalled();
  });

  it("handles file too large error immediately before network call", async () => {
    const hugeFile = new File([new ArrayBuffer(11 * 1024 * 1024)], "huge.pdf", {
      type: "application/pdf",
    });
    const { result } = renderHook(() => useUploadStateMachine());

    await act(async () => {
      await result.current.startUpload(hugeFile);
    });

    expect(result.current.step).toBe("error");
    expect(result.current.error?.code).toBe("FILE_TOO_LARGE");
    expect(result.current.error?.message).toBe(
      DOCUMENT_ERROR_MESSAGES.FILE_TOO_LARGE
    );
  });

  it("maps all 15 Spec Section 7.3 error codes to exact plain-English messages", () => {
    const errorCodes = [
      "FILE_TYPE_NOT_ALLOWED",
      "FILE_TOO_LARGE",
      "FILE_EMPTY",
      "FILE_INFECTED",
      "SCAN_UNAVAILABLE",
      "STORAGE_UNAVAILABLE",
      "STAGING_NOT_FOUND",
      "STAGING_EXPIRED",
      "MANDATORY_DOCUMENT_REQUIRED",
      "DOCUMENT_DATES_REQUIRED",
      "DOCUMENT_DATES_INVALID",
      "DOCUMENT_EXPIRED",
      "DOCUMENT_TYPE_NOT_APPLICABLE",
      "VERSION_CONFLICT",
      "FILE_INTEGRITY_FAILED",
    ];

    for (const code of errorCodes) {
      const mapped = mapErrorCodeToUserMessage(code);
      expect(mapped.code).toBe(code);
      expect(mapped.message).toBe(DOCUMENT_ERROR_MESSAGES[code]);
      expect(mapped.message.length).toBeGreaterThan(15);
    }
  });

  it("cancel() aborts active operation and returns to idle", async () => {
    const mockFile = new File(["sample"], "sample.pdf");

    vi.mocked(api.stageEmployeeFile).mockImplementation(
      () => new Promise(() => {}) // never resolves
    );

    const { result } = renderHook(() => useUploadStateMachine());

    act(() => {
      result.current.startUpload(mockFile);
    });

    expect(result.current.step).toBe("uploading");

    act(() => {
      result.current.cancel();
    });

    expect(result.current.step).toBe("idle");
    expect(result.current.isIdle).toBe(true);
  });

  it("save() transitions from review to saving and then saved", async () => {
    const { result } = renderHook(() => useUploadStateMachine());

    act(() => {
      result.current.setReviewDirectly({
        stagingId: "stage-777",
        fileName: "id.pdf",
        fileSize: 2048,
      });
    });

    expect(result.current.isReview).toBe(true);

    const commitSpy = vi.fn().mockResolvedValue({ id: "doc-committed" });

    let saveSuccess = false;
    await act(async () => {
      saveSuccess = await result.current.save(commitSpy);
    });

    expect(commitSpy).toHaveBeenCalledWith("stage-777");
    expect(saveSuccess).toBe(true);
    expect(result.current.step).toBe("saved");
    expect(result.current.isSaved).toBe(true);
  });

  it("save() failure transitions to error with mapped code", async () => {
    const { result } = renderHook(() => useUploadStateMachine());

    act(() => {
      result.current.setReviewDirectly({
        stagingId: "stage-888",
        fileName: "id.pdf",
        fileSize: 2048,
      });
    });

    const commitSpy = vi
      .fn()
      .mockRejectedValue({ response: { data: { code: "VERSION_CONFLICT" } } });

    let saveSuccess = false;
    await act(async () => {
      saveSuccess = await result.current.save(commitSpy);
    });

    expect(saveSuccess).toBe(false);
    expect(result.current.step).toBe("error");
    expect(result.current.error?.code).toBe("VERSION_CONFLICT");
    expect(result.current.error?.message).toBe(
      DOCUMENT_ERROR_MESSAGES.VERSION_CONFLICT
    );
  });
});
