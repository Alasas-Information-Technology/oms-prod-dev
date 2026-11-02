"use client";

import * as React from "react";
import { useDebounce } from "@/hooks/useDebounce";
import {
  PreviewLineParams,
  LinePreviewResult,
  RequisitionDetail,
  RequisitionLine,
  RequisitionPosition,
  LineStatus,
  ApprovalGateType,
} from "@/components/oms/requests/foundation/requisition.types";
import {
  previewLine,
  canAct,
  deriveRequestStatus,
  createPositionsOnHodApproval,
  positionsComplete,
  resendLine,
  decideLineApproval,
  sendLineToHr,
  copyToAllPositions,
  isPositionComplete,
  DEFAULT_MOCK_BUDGET_LINES,
  findRequisition,
  getRequisitionHref,
  canViewRequisition,
} from "./mock-service";
import { useRequisitionDemoStore } from "./demo/store";
import { REQUISITION_CONFIG } from "./config";

import { isMockAdapter } from "./adapters";

/**
 * Feature flag for local fixture mode.
 * Default is false (API mode) per LA6 TASK 4, keeping mock selectable.
 */
export const USE_FIXTURES = false;

// In-memory store for interactive draft updates during UI runtime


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
      const reqs = useRequisitionDemoStore.getState().requisitions;
      const existingIdx = reqs.findIndex(
        (r) => r.requestId === debouncedDraft.requestId
      );
      if (existingIdx >= 0) {
        const updatedReq = {
          ...reqs[existingIdx],
          ...debouncedDraft,
          updatedAt: now.toISOString(),
        } as RequisitionDetail;
        useRequisitionDemoStore.getState().updateRequisition(updatedReq.id, updatedReq);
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

export function useRequisitionDetail(idOrNo: string | undefined | null) {
  const reqs = useRequisitionDemoStore((state) => state.requisitions);
  const [hasMounted, setHasMounted] = React.useState<boolean>(false);

  React.useEffect(() => {
    setHasMounted(true);
    if (typeof window !== "undefined" && !useRequisitionDemoStore.persist.hasHydrated()) {
      useRequisitionDemoStore.persist.rehydrate();
    }
  }, []);

  // Compute matched requisition synchronously with canonical lookup function
  const data = React.useMemo(() => {
    if (!idOrNo) return null;
    return findRequisition(idOrNo, reqs) || null;
  }, [idOrNo, reqs]);

  // Loading is strictly true while unmounted or before idOrNo has been resolved.
  // Never show not found while loading.
  const isLoading = !hasMounted || idOrNo === undefined;

  const error = React.useMemo(() => {
    if (!isLoading && !data && idOrNo) {
      return new Error(`Requisition ${idOrNo} not found`);
    }
    return null;
  }, [isLoading, data, idOrNo]);

  return {
    data,
    isLoading,
    error,
    refetch: () => {},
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

  const reqs = useRequisitionDemoStore((state) => state.requisitions);
  const [items, setItems] = React.useState<RequisitionDetail[]>([]);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);

  React.useEffect(() => {
    const hydrate = async () => {
      if (!useRequisitionDemoStore.persist.hasHydrated()) {
        await useRequisitionDemoStore.persist.rehydrate();
      }
      
      const currentReqs = useRequisitionDemoStore.getState().requisitions;
      if (currentReqs.length === 0) {
        useRequisitionDemoStore.getState().resetDemoData();
      }
    };
    hydrate();
  }, []);

  const filterAndCount = React.useCallback(() => {
    if (!useRequisitionDemoStore.persist.hasHydrated()) return { filtered: [], counts: {} };
    setIsLoading(true);
    
    if (reqs.length === 0) {
      return { filtered: [], counts: {} };
    }
    
    let all = [...reqs];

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
          (r.title && r.title.toLowerCase().includes(q)) ||
          (r.lines && r.lines.some(l => l.designation?.name.toLowerCase().includes(q))) ||
          r.role?.orgUnit?.name.toLowerCase().includes(q)
      );
    }

    // 3. Tab filter & counts calculation
    const counts = {
      all: all.length,
      drafts: all.filter((r) => r.status === "DRAFT").length,
      "needs-action": all.filter((r) => {
        if (!personaRole) return r.canAct;
        return r.lines.some((l) => canAct(personaRole, l, "APPROVE") || canAct(personaRole, l, "EDIT"));
      }).length,
      "in-progress": all.filter((r) => r.status === "IN_PROGRESS").length,
      closed: all.filter((r) => r.status === "CLOSED" || r.status === "COMPLETED").length,
    };

    let filtered = all;
    if (tab === "drafts") {
      filtered = all.filter((r) => r.status === "DRAFT");
    } else if (tab === "needs-action") {
      filtered = all.filter((r) => {
        if (!personaRole) return r.canAct;
        return r.lines.some((l) => canAct(personaRole, l, "APPROVE") || canAct(personaRole, l, "EDIT"));
      });
    } else if (tab === "in-progress") {
      filtered = all.filter((r) => r.status === "IN_PROGRESS");
    } else if (tab === "closed") {
      filtered = all.filter((r) => r.status === "CLOSED" || r.status === "COMPLETED");
    }

    setItems(filtered);
    setIsLoading(false);
    return { filtered, counts };
  }, [reqs, scope, tab, query, requestorId, personaRole]);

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

    const reqs = useRequisitionDemoStore.getState().requisitions;
    const originalReq = reqs.find((r) => r.requestId === params.requestId);
    if (!originalReq) throw new Error("Requisition not found");
    const req = JSON.parse(JSON.stringify(originalReq)); // clone

    // Advance lines to PENDING_LM
    req.lines.forEach((l: any) => {
      if (!params.lineIds || params.lineIds.includes(l.lineId)) {
        if (l.status === "DRAFT" || l.status === "SENT_BACK") {
          l.status = "PENDING_LM";
          l.waitingOn = { name: "Fatima Al Hashimi", role: "Line Manager" };
        }
      }
    });

    req.status = deriveRequestStatus(req.lines);

    useRequisitionDemoStore.getState().updateRequisition(req.id, req);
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
    currentGate?: ApprovalGateType;
    personaRole?: string;
  }) => {
    setIsDeciding(true);
    await new Promise((resolve) => setTimeout(resolve, 300));

    const reqs = useRequisitionDemoStore.getState().requisitions;
    for (const originalReq of reqs) {
      const lineIdx = originalReq.lines.findIndex((l) => l.lineId === params.lineId);
      if (lineIdx >= 0) {
        const { updatedReq, updatedLine } = decideLineApproval({
          req: originalReq,
          lineId: params.lineId,
          action: params.action,
          comment: params.comment,
          idempotencyKey: params.idempotencyKey,
          personaRole: params.personaRole,
        });

        useRequisitionDemoStore.getState().updateRequisition(updatedReq.id, updatedReq);
        setIsDeciding(false);
        return { req: updatedReq, line: updatedLine };
      }
    }

    setIsDeciding(false);
    throw new Error("Line not found");
  };

  return { decide, isDeciding };
}

export function useResendLine() {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const config = useRequisitionConfig();

  const resend = async (params: {
    requestId: string;
    lineId: string;
    updatedLine: any;
    originalSnapshot: any;
  }) => {
    setIsSubmitting(true);
    await new Promise((r) => setTimeout(r, 200));

    const reqs = useRequisitionDemoStore.getState().requisitions;
    const req = reqs.find((r) => r.requestId === params.requestId || r.id === params.requestId);
    if (!req) {
      setIsSubmitting(false);
      throw new Error("Requisition not found");
    }

    const lineIdx = req.lines.findIndex((l) => l.lineId === params.lineId);
    if (lineIdx < 0) {
      setIsSubmitting(false);
      throw new Error("Line not found");
    }

    const cloned = JSON.parse(JSON.stringify(req)) as RequisitionDetail;
    const { resendType, changedFields, updatedLine } = resendLine(
      params.updatedLine,
      params.originalSnapshot,
      config.materialFields
    );

    cloned.lines[lineIdx] = updatedLine;
    cloned.status = deriveRequestStatus(cloned.lines);

    useRequisitionDemoStore.getState().updateRequisition(cloned.id, cloned);
    setIsSubmitting(false);
    return { resendType, changedFields, updatedReq: cloned, updatedLine };
  };

  return { resend, isSubmitting };
}

export function useWithdrawLine() {
  const [isWithdrawing, setIsWithdrawing] = React.useState(false);

  const withdraw = async (params: {
    requestId: string;
    lineId?: string;
  }) => {
    setIsWithdrawing(true);
    await new Promise((r) => setTimeout(r, 200));

    const reqs = useRequisitionDemoStore.getState().requisitions;
    const req = reqs.find((r) => r.requestId === params.requestId || r.id === params.requestId);
    if (!req) {
      setIsWithdrawing(false);
      throw new Error("Requisition not found");
    }

    const cloned = JSON.parse(JSON.stringify(req)) as RequisitionDetail;
    if (params.lineId) {
      const line = cloned.lines.find((l) => l.lineId === params.lineId);
      if (line && line.status !== "HR_APPROVED") {
        line.status = "WITHDRAWN";
        line.waitingOn = null;
      }
    } else {
      cloned.lines.forEach((l) => {
        if (l.status !== "HR_APPROVED") {
          l.status = "WITHDRAWN";
          l.waitingOn = null;
        }
      });
    }

    cloned.status = deriveRequestStatus(cloned.lines);
    useRequisitionDemoStore.getState().updateRequisition(cloned.id, cloned);
    setIsWithdrawing(false);
    return cloned;
  };

  return { withdraw, isWithdrawing };
}

export function useUpdatePosition() {
  const [isUpdating, setIsUpdating] = React.useState(false);

  const update = async (params: {
    requestId: string;
    lineId: string;
    position: RequisitionPosition;
    copyToAll?: boolean;
  }) => {
    setIsUpdating(true);
    await new Promise((r) => setTimeout(r, 150));

    try {
      const reqs = useRequisitionDemoStore.getState().requisitions;
      const req = reqs.find((r) => r.requestId === params.requestId || r.id === params.requestId);
      if (!req) throw new Error("Requisition not found");

      const cloned = JSON.parse(JSON.stringify(req)) as RequisitionDetail;
      const line = cloned.lines.find((l) => l.lineId === params.lineId);
      if (!line) throw new Error("Line not found");

      if (line.status === "HR_APPROVED") {
        throw new Error("REQUISITION_LINE_LOCKED: Line is approved by HR and locked.");
      }

      const currentPositions = line.positions || [];
      const updatedPos: RequisitionPosition = {
        ...params.position,
        isComplete: isPositionComplete(params.position).complete,
      };

      if (params.copyToAll) {
        line.positions = copyToAllPositions(currentPositions, updatedPos);
      } else {
        const idx = currentPositions.findIndex(
          (p) => p.positionId === updatedPos.positionId || p.positionNo === updatedPos.positionNo
        );
        if (idx >= 0) {
          currentPositions[idx] = updatedPos;
        } else {
          currentPositions.push(updatedPos);
        }
        line.positions = currentPositions;
      }

      useRequisitionDemoStore.getState().updateRequisition(cloned.id, cloned);
      setIsUpdating(false);
      return { updatedReq: cloned, updatedLine: line };
    } catch (err) {
      setIsUpdating(false);
      throw err;
    }
  };

  return { update, isUpdating };
}

export function useSendToHr() {
  const [isSending, setIsSending] = React.useState(false);
  const inFlightRef = React.useRef(new Set<string>());

  const send = async (params: {
    requestId: string;
    lineId: string;
    idempotencyKey?: string;
    personaRole?: string;
  }) => {
    const key = params.idempotencyKey || `${params.requestId}-${params.lineId}`;
    if (inFlightRef.current.has(key) || isSending) {
      // Double-click guard: fires only one request
      return { skipped: true };
    }
    inFlightRef.current.add(key);
    setIsSending(true);

    try {
      await new Promise((r) => setTimeout(r, 200));

      const reqs = useRequisitionDemoStore.getState().requisitions;
      const req = reqs.find((r) => r.requestId === params.requestId || r.id === params.requestId);
      if (!req) throw new Error("Requisition not found");

      const cloned = JSON.parse(JSON.stringify(req)) as RequisitionDetail;
      const { updatedReq, updatedLine } = sendLineToHr({
        req: cloned,
        lineId: params.lineId,
        idempotencyKey: key,
        personaRole: params.personaRole,
      });

      useRequisitionDemoStore.getState().updateRequisition(updatedReq.id, updatedReq);
      setIsSending(false);
      return { updatedReq, updatedLine, skipped: false };
    } catch (err) {
      setIsSending(false);
      throw err;
    } finally {
      setTimeout(() => inFlightRef.current.delete(key), 1000);
    }
  };

  return { send, isSending };
}

// ============================================================================
// 6. Config and Master Options
// ============================================================================

export function useRequisitionConfig() {
  return REQUISITION_CONFIG;
}

export function useMasterOptions(kind: "work-location" | "document-type") {
  // TODO master missing from table structure
  if (kind === "work-location") {
    return [
      { id: "loc-1", code: "DIEZ_HQ", label: "DIEZ premises" },
      { id: "loc-2", code: "REMOTE", label: "Remote" },
    ];
  }
  
  if (kind === "document-type") {
    return [
      { id: "doc-1", code: "JD", label: "Job Description" },
      { id: "doc-2", code: "ORG_CHART", label: "Organization Chart" },
      { id: "doc-3", code: "BUDGET_APPROVAL", label: "Budget Approval" },
    ];
  }
  
  return [];
}

export { findRequisition, getRequisitionHref, canViewRequisition };

