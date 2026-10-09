"use client";

import * as React from "react";
import { useDebounce } from "@/hooks/useDebounce";
import {
  PreviewLineParams,
  LinePreviewResult,
  RequisitionDetail,
  LineStatus,
  ApprovalGateType,
} from "@/components/oms/requests/foundation/requisition.types";
import {
  previewLine,
  canAct,
  deriveRequestStatus,
  createPositionsOnHodApproval,
  positionsComplete,
  DEFAULT_MOCK_BUDGET_LINES,
} from "./mock-service";
import {
  REQUISITION_FIXTURES,
  getRequisitionFixture,
  listRequisitionFixtures,
} from "./fixtures";

/**
 * Feature flag for local fixture mode
 */
export const USE_FIXTURES = true;

// In-memory store for interactive draft updates during UI runtime
let inMemoryRequisitions: RequisitionDetail[] = [...REQUISITION_FIXTURES];

export function getStoredRequisitions(): RequisitionDetail[] {
  return inMemoryRequisitions;
}

export function setStoredRequisitions(data: RequisitionDetail[]): void {
  inMemoryRequisitions = data;
}

export function resetStoredRequisitions(): void {
  inMemoryRequisitions = [...REQUISITION_FIXTURES];
}

// ============================================================================
// 1. useLinePreview (Debounced 500ms)
// ============================================================================

export interface UseLinePreviewResult {
  preview: LinePreviewResult | null;
  isLoading: boolean;
  isDebouncing: boolean;
}

/**
 * Preview hook for the Line Drawer.
 * Debounces inputs 500ms and returns real-time budget calculations and route previews.
 * All arithmetic executed strictly inside mock-service.ts.
 */
export function useLinePreview(
  params: PreviewLineParams,
  options: { enabled?: boolean; delayMs?: number } = {}
): UseLinePreviewResult {
  const { enabled = true, delayMs = 500 } = options;

  const debouncedParams = useDebounce(params, delayMs);
  const [preview, setPreview] = React.useState<LinePreviewResult | null>(null);
  const [isLoading, setIsLoading] = React.useState<boolean>(false);

  const isDebouncing = JSON.stringify(params) !== JSON.stringify(debouncedParams);

  React.useEffect(() => {
    if (!enabled) return;

    setIsLoading(true);
    // Instant pure evaluation of debounced parameters
    const result = previewLine(debouncedParams);
    setPreview(result);
    setIsLoading(false);
  }, [debouncedParams, enabled]);

  return {
    preview,
    isLoading,
    isDebouncing,
  };
}

// ============================================================================
// 2. useDraftAutosave (Debounced 2000ms)
// ============================================================================

export interface UseDraftAutosaveOptions {
  requestId?: string;
  delayMs?: number;
  onSaved?: (timestamp: string) => void;
}

export interface UseDraftAutosaveResult {
  lastSavedAt: string | null;
  isSaving: boolean;
  isDirty: boolean;
}

/**
 * Autosave hook for the Requisition Builder.
 * Debounces draft state by 2000ms and updates stored draft with "Saved HH:mm" indicator.
 */
export function useDraftAutosave(
  draftData: Partial<RequisitionDetail>,
  options: UseDraftAutosaveOptions = {}
): UseDraftAutosaveResult {
  const { delayMs = 2000, onSaved } = options;
  const debouncedDraft = useDebounce(draftData, delayMs);

  const [lastSavedAt, setLastSavedAt] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState<boolean>(false);

  const isDirty = JSON.stringify(draftData) !== JSON.stringify(debouncedDraft);

  React.useEffect(() => {
    if (!debouncedDraft || Object.keys(debouncedDraft).length === 0) return;

    setIsSaving(true);
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    const formatted = `Saved ${hours}:${minutes}`;

    // Update in-memory draft if requestId present
    if (debouncedDraft.requestId) {
      const existingIdx = inMemoryRequisitions.findIndex(
        (r) => r.requestId === debouncedDraft.requestId
      );
      if (existingIdx >= 0) {
        inMemoryRequisitions[existingIdx] = {
          ...inMemoryRequisitions[existingIdx],
          ...debouncedDraft,
          updatedAt: now.toISOString(),
        } as RequisitionDetail;
      }
    }

    setLastSavedAt(formatted);
    setIsSaving(false);
    onSaved?.(formatted);
  }, [debouncedDraft]);

  return {
    lastSavedAt,
    isSaving,
    isDirty,
  };
}

// ============================================================================
// 3. useRequisitionDetail
// ============================================================================

export function useRequisitionDetail(requestId: string) {
  const [data, setData] = React.useState<RequisitionDetail | null>(null);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<Error | null>(null);

  const fetchDetail = React.useCallback(() => {
    setIsLoading(true);
    try {
      const match = inMemoryRequisitions.find(
        (r) => r.requestId === requestId || r.id === requestId
      ) || getRequisitionFixture(requestId);

      if (!match) {
        throw new Error(`Requisition ${requestId} not found`);
      }
      setData(match);
      setError(null);
    } catch (err: any) {
      setError(err);
    } finally {
      setIsLoading(false);
    }
  }, [requestId]);

  React.useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  return {
    data,
    isLoading,
    error,
    refetch: fetchDetail,
  };
}

// ============================================================================
// 4. useRequisitionsList
// ============================================================================

export interface UseRequisitionsListParams {
  scope?: "all" | "mine";
  tab?: "all" | "drafts" | "needs-action" | "in-progress" | "closed";
  query?: string;
  requestorId?: string;
  personaRole?: string;
}

export function useRequisitionsList(params: UseRequisitionsListParams = {}) {
  const { scope = "all", tab = "all", query = "", requestorId, personaRole } = params;

  const [items, setItems] = React.useState<RequisitionDetail[]>([]);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);

  const filterAndCount = React.useCallback(() => {
    setIsLoading(true);
    let all = [...inMemoryRequisitions];

    // 1. Scope filter
    if (scope === "mine" && requestorId) {
      all = all.filter((r) => r.requestorId === requestorId);
    }

    // 2. Search query filter
    if (query.trim()) {
      const q = query.toLowerCase().trim();
      all = all.filter(
        (r) =>
          r.requestNo.toLowerCase().includes(q) ||
          r.role.designationName.toLowerCase().includes(q) ||
          r.role.orgUnit.name.toLowerCase().includes(q)
      );
    }

    // 3. Tab filter & counts calculation
    const counts = {
      all: all.length,
      drafts: all.filter((r) => r.status.code === "DRAFT").length,
      "needs-action": all.filter((r) => {
        if (!personaRole) return r.canAct;
        return r.lines.some((l) => canAct(personaRole, l, "APPROVE") || canAct(personaRole, l, "EDIT"));
      }).length,
      "in-progress": all.filter((r) => r.status.code === "IN_PROGRESS").length,
      closed: all.filter((r) => r.status.code === "CLOSED" || r.status.code === "COMPLETED").length,
    };

    let filtered = all;
    if (tab === "drafts") {
      filtered = all.filter((r) => r.status.code === "DRAFT");
    } else if (tab === "needs-action") {
      filtered = all.filter((r) => {
        if (!personaRole) return r.canAct;
        return r.lines.some((l) => canAct(personaRole, l, "APPROVE") || canAct(personaRole, l, "EDIT"));
      });
    } else if (tab === "in-progress") {
      filtered = all.filter((r) => r.status.code === "IN_PROGRESS");
    } else if (tab === "closed") {
      filtered = all.filter((r) => r.status.code === "CLOSED" || r.status.code === "COMPLETED");
    }

    setItems(filtered);
    setIsLoading(false);
    return { filtered, counts };
  }, [scope, tab, query, requestorId, personaRole]);

  React.useEffect(() => {
    filterAndCount();
  }, [filterAndCount]);

  return {
    items,
    isLoading,
    refetch: filterAndCount,
  };
}

// ============================================================================
// 5. Lifecycle Mutations
// ============================================================================

export function useSubmitRequisition() {
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const submit = async (params: {
    requestId: string;
    lineIds?: string[];
    idempotencyKey: string;
  }) => {
    setIsSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 300));

    const req = inMemoryRequisitions.find((r) => r.requestId === params.requestId);
    if (!req) throw new Error("Requisition not found");

    // Advance lines to PENDING_LM
    req.lines.forEach((l) => {
      if (!params.lineIds || params.lineIds.includes(l.lineId)) {
        if (l.status === "DRAFT" || l.status === "SENT_BACK") {
          l.status = "PENDING_LM";
          l.waitingOn = { name: "Fatima Al Hashimi", role: "Line Manager" };
        }
      }
    });

    req.status = {
      code: deriveRequestStatus(req.lines),
      label: "In progress",
    };

    setIsSubmitting(false);
    return req;
  };

  return { submit, isSubmitting };
}

export function useApproverDecision() {
  const [isDeciding, setIsDeciding] = React.useState(false);

  const decide = async (params: {
    lineId: string;
    action: "APPROVE" | "SEND_BACK" | "DECLINE";
    comment?: string;
    idempotencyKey: string;
    currentGate: ApprovalGateType;
  }) => {
    setIsDeciding(true);
    await new Promise((resolve) => setTimeout(resolve, 300));

    for (const req of inMemoryRequisitions) {
      const line = req.lines.find((l) => l.lineId === params.lineId);
      if (line) {
        if (params.action === "APPROVE") {
          if (params.currentGate === "LINE_MANAGER") {
            line.status = "PENDING_HOD";
            line.waitingOn = { name: "Khalid Al Suwaidi", role: "Department Head" };
          } else if (params.currentGate === "HOD") {
            line.status = "DEPT_APPROVED";
            line.waitingOn = { name: req.requestorName || "Requestor", role: "Requestor" };
            // Spawn positions on HOD approval
            if (!line.positions || line.positions.length === 0) {
              line.positions = createPositionsOnHodApproval(line.lineId, line.numberOfPositions);
            }
          } else if (params.currentGate === "HR") {
            line.status = "HR_APPROVED";
            line.waitingOn = null;
          }
        } else if (params.action === "SEND_BACK") {
          line.status = "SENT_BACK";
          line.waitingOn = { name: req.requestorName || "Requestor", role: "Requestor" };
        } else if (params.action === "DECLINE") {
          line.status = "DECLINED";
          line.waitingOn = null;
        }

        req.status = {
          code: deriveRequestStatus(req.lines),
          label: line.status === "HR_APPROVED" ? "Completed" : "In progress",
        };
        setIsDeciding(false);
        return { req, line };
      }
    }

    setIsDeciding(false);
    throw new Error("Line not found");
  };

  return { decide, isDeciding };
}
