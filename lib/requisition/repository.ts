/**
 * Draft Repository Interface and Local Implementation (v2)
 * Specification: docs/NEW-REQUISITION-UI.md (NR1 Task 4 & Section 7)
 *
 * Characteristics:
 * - Scoped per signed-in user.
 * - Created when the page opens (code displayed from the moment form opens).
 * - Code generator for REQ-YYYY-NNNN unique per user store.
 * - Versioning support for detecting concurrent tab conflicts.
 * - 60-day draft retention with automatic expired cleanup on read.
 * - Discard of empty drafts on leave (no justification and no lines).
 * - Cleanup of expired and empty drafts on read.
 * - Browser localStorage backing with in-memory fallback for SSR.
 */

import { REQUISITION_SETTINGS } from "./settings";
import type { Request, DraftRepository } from "./types";
import { enrichRequestLines } from "./adapters";

const STORAGE_PREFIX = "diez_requisition_drafts_v1_";
const DEFAULT_USER_ID = "anonymous";

// In-memory fallback for SSR or when localStorage is inaccessible
const memoryStore = new Map<string, Request[]>();

const UUID_REGEX = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

function ensureLineUuid(val?: string | null, index = 0): string {
  if (val && UUID_REGEX.test(val.trim())) {
    return val.trim();
  }
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `00000000-0000-0000-0000-${String(index + 1).padStart(12, "0")}`;
}

function getStorage(): Storage | null {
  if (typeof window === "undefined" || !window.localStorage) {
    return null;
  }
  return window.localStorage;
}

function getStorageKey(userId: string): string {
  return `${STORAGE_PREFIX}${userId || DEFAULT_USER_ID}`;
}

function loadUserDrafts(userId: string): Request[] {
  const storage = getStorage();
  if (!storage) {
    return memoryStore.get(userId) || [];
  }

  try {
    const raw = storage.getItem(getStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveUserDrafts(userId: string, drafts: Request[]): void {
  const storage = getStorage();
  if (!storage) {
    memoryStore.set(userId, drafts);
    return;
  }

  try {
    storage.setItem(getStorageKey(userId), JSON.stringify(drafts));
  } catch {
    // If quota exceeded or private mode, fallback to memory
    memoryStore.set(userId, drafts);
  }
}

export function clearDraftStore(userId?: string): void {
  const storage = getStorage();
  if (userId) {
    memoryStore.delete(userId);
    storage?.removeItem(getStorageKey(userId));
  } else {
    memoryStore.clear();
    if (storage) {
      storage.clear();
    }
  }
}

function isExpired(draft: Request, retentionDays: number): boolean {
  if (!draft.updatedAt) return false;
  const updatedMs = new Date(draft.updatedAt).getTime();
  if (isNaN(updatedMs)) return false;
  const maxAgeMs = retentionDays * 24 * 60 * 60 * 1000;
  return Date.now() - updatedMs > maxAgeMs;
}

export function isDraftEmpty(draft: Request): boolean {
  const hasJustification = Boolean(draft.justification && draft.justification.trim().length > 0);
  const hasLines = Boolean(draft.lines && draft.lines.length > 0);
  return !hasJustification && !hasLines;
}

/**
 * Generates an idempotent sequence draft code, e.g. "REQ-2026-0186"
 * Ensures uniqueness against existing drafts in the user's store.
 */
export function generateDraftNumber(existingCodes: string[] = []): string {
  const year = new Date().getFullYear();
  const existingSet = new Set(existingCodes);

  // Try sequential or random suffixes until unique
  for (let attempt = 0; attempt < 1000; attempt++) {
    const randomSuffix = String(Math.floor(100 + Math.random() * 9899)).padStart(4, "0");
    const candidate = `REQ-${year}-${randomSuffix}`;
    if (!existingSet.has(candidate)) {
      return candidate;
    }
  }

  return `REQ-${year}-${Date.now().toString().slice(-4)}`;
}

function getAuthHeaders(userId?: string): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (typeof window !== "undefined") {
    const rawPersona = localStorage.getItem("diez_active_persona");
    if (rawPersona) {
      try {
        const p = JSON.parse(rawPersona);
        if (p.userId) headers["x-user-id"] = p.userId;
        if (p.roles) headers["x-roles"] = JSON.stringify(p.roles);
        if (p.permissions) headers["x-permissions"] = JSON.stringify(p.permissions);
      } catch {}
    } else {
      const candidateId = userId && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(userId)
        ? userId
        : "B1000000-0000-0000-0000-000000000005";
      headers["x-user-id"] = candidateId;
      headers["x-roles"] = JSON.stringify(["REQUESTOR"]);
      headers["x-permissions"] = JSON.stringify(["REQUISITION_CREATE", "REQUISITION_VIEW_OWN"]);
    }
  }
  return headers;
}

export class LocalDraftRepository implements DraftRepository {
  private retentionDays: number;

  constructor(retentionDays = REQUISITION_SETTINGS.draftRetentionDays) {
    this.retentionDays = retentionDays;
  }

  /**
   * Cleans up expired drafts older than retentionDays and empty abandoned drafts.
   */
  private filterAndCleanExpired(drafts: Request[], userId: string): Request[] {
    const active: Request[] = [];
    let hadCleaned = false;

    for (const d of drafts) {
      if (isExpired(d, this.retentionDays)) {
        hadCleaned = true;
      } else if (isDraftEmpty(d) && d.updatedAt) {
        // Discard empty drafts that are older than 1 hour or stale
        const ageMs = Date.now() - new Date(d.updatedAt).getTime();
        if (ageMs > 60 * 60 * 1000) {
          hadCleaned = true;
        } else {
          active.push(d);
        }
      } else {
        active.push(d);
      }
    }

    if (hadCleaned) {
      saveUserDrafts(userId, active);
    }

    return active;
  }

  async create(initial?: Partial<Request>, userId = DEFAULT_USER_ID): Promise<Request> {
    if (typeof window !== "undefined") {
      try {
        const res = await fetch("/api/requisition/drafts", {
          method: "POST",
          headers: getAuthHeaders(userId),
          body: JSON.stringify({
            justification: initial?.justification || "",
            dateCreated: initial?.dateCreated,
          }),
        });

        if (res.ok) {
          const doc = await res.json();
          const serverDraft: Request = {
            id: doc.id,
            code: doc.code,
            number: doc.code,
            dateCreated: doc.dateCreated,
            justification: doc.justification || "",
            lines: (doc.lines || []).map((l: any) => ({
              id: l.id,
              lineNo: l.lineNo,
              deploymentId: l.deploymentId,
              categoryId: l.categoryId,
              designationId: l.designationId,
              gradeIds: l.gradeIds || [],
              resources: l.resources,
              months: l.months,
              status: "COMPLETE",
              maxSalary: l.maxSalary,
              maxSalaryGradeId: l.maxSalaryGradeId,
              cost: l.cost,
            })),
            version: doc.version,
            updatedAt: doc.updatedAt || new Date().toISOString(),
            status: doc.status || "DRAFT",
            fiscalYear: `FY${new Date().getFullYear()}`,
            requestorId: userId,
          };
          const drafts = loadUserDrafts(userId);
          const filtered = drafts.filter((d) => d.id !== serverDraft.id);
          filtered.unshift(serverDraft);
          saveUserDrafts(userId, filtered);
          return serverDraft;
        }
      } catch (e) {
        // Fallback to local storage
      }
    }

    const drafts = loadUserDrafts(userId);
    const existingCodes = drafts.map((d) => d.code || d.number || "");

    const id = initial?.id || `draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const code = initial?.code || initial?.number || generateDraftNumber(existingCodes);
    const now = new Date().toISOString();
    const today = now.split("T")[0];

    const newDraft: Request = {
      id,
      code,
      number: code, // alias for backwards compatibility
      dateCreated: initial?.dateCreated || today,
      justification: initial?.justification || "",
      lines: initial?.lines || [],
      version: 1,
      updatedAt: now,
      status: "DRAFT",
      orgUnitId: initial?.orgUnitId,
      orgUnitName: initial?.orgUnitName,
      departmentId: initial?.departmentId,
      departmentName: initial?.departmentName,
      requestorId: userId,
      requestorName: initial?.requestorName,
      fiscalYear: initial?.fiscalYear || `FY${new Date().getFullYear()}`,
      title: initial?.title || "",
      engagementStart: initial?.engagementStart || "",
      engagementEnd: initial?.engagementEnd || "",
    };

    drafts.unshift(newDraft);
    saveUserDrafts(userId, drafts);

    return newDraft;
  }

  async get(id: string, userId = DEFAULT_USER_ID): Promise<Request | null> {
    const drafts = this.filterAndCleanExpired(loadUserDrafts(userId), userId);
    const localDraft = drafts.find((d) => d.id === id || d.code === id || d.number === id);

    let baseDraft: Request | null = null;

    if (typeof window !== "undefined") {
      try {
        const res = await fetch(`/api/requisition/drafts/${encodeURIComponent(id)}`, {
          method: "GET",
          headers: getAuthHeaders(userId),
        });

        if (res.status === 404) {
          return null;
        }

        if (res.ok) {
          const doc = await res.json();
          const serverDraft: Request = {
            id: doc.id,
            code: doc.code,
            number: doc.code,
            dateCreated: doc.dateCreated,
            justification: doc.justification || "",
            lines: (doc.lines || []).map((l: any, idx: number) => {
              const localLine = localDraft?.lines?.find(
                (ll) => (ll.id && l.id && ll.id === l.id) || ll.lineNo === l.lineNo
              ) || localDraft?.lines?.[idx];

              return {
                ...localLine,
                id: l.id,
                lineNo: l.lineNo,
                deploymentId: l.deploymentId,
                categoryId: l.categoryId,
                designationId: l.designationId,
                gradeIds: l.gradeIds || (localLine?.gradeIds ?? []),
                resources: l.resources ?? localLine?.resources ?? 1,
                months: l.months ?? localLine?.months ?? 12,
                status: l.missing && l.missing.length > 0 ? "NEEDS_DETAILS" : (localLine?.status || "COMPLETE"),
                maxSalary: l.maxSalary ?? localLine?.maxSalary,
                maxSalaryGradeId: l.maxSalaryGradeId ?? localLine?.maxSalaryGradeId,
                cost: l.cost ?? localLine?.cost,
              };
            }),
            version: doc.version,
            updatedAt: doc.updatedAt || new Date().toISOString(),
            status: doc.status || "DRAFT",
            fiscalYear: `FY${new Date().getFullYear()}`,
            requestorId: userId,
          };
          baseDraft = serverDraft;
        }
      } catch (e) {
        // Fallback to local storage
      }
    }

    const candidate = baseDraft || (localDraft ? { ...localDraft } : null);
    if (!candidate) return null;

    // Enrich presentation fields (deploymentName, categoryName, designationName, gradeCodes) from live master data
    const enrichedLines = await enrichRequestLines(candidate.lines || []);
    const enrichedDraft: Request = {
      ...candidate,
      lines: enrichedLines,
    };

    // Cache enriched draft in local storage for instant offline / reload access
    const existingIndex = drafts.findIndex((d) => d.id === enrichedDraft.id);
    if (existingIndex >= 0) {
      drafts[existingIndex] = enrichedDraft;
    } else {
      drafts.unshift(enrichedDraft);
    }
    saveUserDrafts(userId, drafts);

    return enrichedDraft;
  }

  async list(userId = DEFAULT_USER_ID): Promise<Request[]> {
    if (typeof window !== "undefined") {
      try {
        const res = await fetch("/api/requisition/drafts", {
          method: "GET",
          headers: getAuthHeaders(userId),
        });

        if (res.ok) {
          const list = await res.json();
          if (Array.isArray(list) && list.length > 0) {
            return list.map((item: any) => ({
              id: item.id,
              code: item.code,
              number: item.code,
              justification: item.firstDesignation || "",
              lines: Array(item.lineCount || 0).fill({} as any),
              version: 1,
              updatedAt: item.updatedAt,
              status: "DRAFT",
              dateCreated: item.updatedAt ? item.updatedAt.split("T")[0] : "",
            }));
          }
        }
      } catch (e) {
        // Fallback to local storage
      }
    }

    const active = this.filterAndCleanExpired(loadUserDrafts(userId), userId);
    return [...active].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  async save(request: Request, userId = DEFAULT_USER_ID): Promise<Request> {
    if (typeof window !== "undefined" && request.id) {
      try {
        const res = await fetch(`/api/requisition/drafts/${encodeURIComponent(request.id)}`, {
          method: "PUT",
          headers: getAuthHeaders(userId),
          body: JSON.stringify({
            version: request.version,
            dateCreated: request.dateCreated,
            justification: request.justification,
            lines: (request.lines || []).map((l, idx) => {
              const lineId = ensureLineUuid(l.id, idx);
              l.id = lineId;
              return {
                id: lineId,
                lineNo: l.lineNo || idx + 1,
                deploymentId: l.deploymentId,
                categoryId: l.categoryId,
                designationId: l.designationId,
                gradeIds: l.gradeIds || (l.gradeId ? [l.gradeId] : []),
                resources: l.resources ?? 1,
                months: l.months ?? 12,
              };
            }),
          }),
        });

        if (res.status === 409) {
          throw new Error("VERSION_CONFLICT: Draft version conflict. Current version has been modified elsewhere.");
        }

        if (res.ok) {
          const doc = await res.json();
          const updatedDraft: Request = {
            ...request,
            id: doc.id,
            code: doc.code,
            number: doc.code,
            version: doc.version,
            updatedAt: doc.updatedAt || new Date().toISOString(),
            status: doc.status || "DRAFT",
            dateCreated: doc.dateCreated,
            justification: doc.justification || "",
            lines: (doc.lines || []).map((l: any, idx: number) => {
              const localLine = request.lines?.find(
                (rl) => (rl.id && l.id && rl.id === l.id) || rl.lineNo === l.lineNo
              ) || request.lines?.[idx];

              return {
                ...localLine,
                id: l.id,
                lineNo: l.lineNo,
                deploymentId: l.deploymentId,
                categoryId: l.categoryId,
                designationId: l.designationId,
                gradeIds: l.gradeIds || (localLine?.gradeIds ?? []),
                resources: l.resources ?? localLine?.resources ?? 1,
                months: l.months ?? localLine?.months ?? 12,
                status: l.missing && l.missing.length > 0 ? "NEEDS_DETAILS" : (localLine?.status || "COMPLETE"),
                maxSalary: l.maxSalary ?? localLine?.maxSalary,
                maxSalaryGradeId: l.maxSalaryGradeId ?? localLine?.maxSalaryGradeId,
                cost: l.cost ?? localLine?.cost,
              };
            }),
          };

          const enrichedLines = await enrichRequestLines(updatedDraft.lines);
          updatedDraft.lines = enrichedLines;

          const drafts = loadUserDrafts(userId);
          const index = drafts.findIndex((d) => d.id === request.id);
          if (index >= 0) {
            drafts[index] = updatedDraft;
          } else {
            drafts.unshift(updatedDraft);
          }
          saveUserDrafts(userId, drafts);
          return updatedDraft;
        } else {
          throw new Error(`Server returned status ${res.status}`);
        }
      } catch (err: any) {
        if (err?.message?.includes("VERSION_CONFLICT")) {
          throw err;
        }
        // If server failed (e.g. 500 or network offline), throw error so retry backoff triggers
        throw err;
      }
    }

    const drafts = loadUserDrafts(userId);
    const index = drafts.findIndex(
      (d) => d.id === request.id || d.code === request.code || d.number === request.number
    );

    const now = new Date().toISOString();
    const code = request.code || request.number || generateDraftNumber();

    if (index >= 0) {
      const existing = drafts[index];

      if (existing.version > request.version) {
        throw new Error(
          `VERSION_CONFLICT: This draft was changed elsewhere (version ${existing.version} > ${request.version}).`
        );
      }

      const updatedDraft: Request = {
        ...request,
        code,
        number: code,
        version: existing.version + 1,
        updatedAt: request.updatedAt && request.updatedAt !== existing.updatedAt ? request.updatedAt : now,
      };

      drafts[index] = updatedDraft;
      saveUserDrafts(userId, drafts);
      return updatedDraft;
    }

    const newDraft: Request = {
      ...request,
      code,
      number: code,
      version: 1,
      updatedAt: request.updatedAt || now,
    };
    drafts.unshift(newDraft);
    saveUserDrafts(userId, drafts);
    return newDraft;
  }

  async discard(id: string, userId = DEFAULT_USER_ID): Promise<boolean> {
    if (typeof window !== "undefined") {
      try {
        await fetch(`/api/requisition/drafts/${encodeURIComponent(id)}`, {
          method: "DELETE",
          headers: getAuthHeaders(userId),
        });
      } catch {}
    }

    const drafts = loadUserDrafts(userId);
    const filtered = drafts.filter((d) => d.id !== id && d.code !== id && d.number !== id);
    if (filtered.length !== drafts.length) {
      saveUserDrafts(userId, filtered);
      return true;
    }
    return false;
  }

  /**
   * Discards the draft if it remains completely empty (no justification and no lines).
   * Called when the user navigates away from the creation page without entering data.
   */
  async discardIfEmpty(id: string, userId = DEFAULT_USER_ID): Promise<boolean> {
    const draft = await this.get(id, userId);
    if (!draft) return false;

    if (isDraftEmpty(draft)) {
      return this.discard(id, userId);
    }

    return false;
  }

  /**
   * Duplicates an existing draft with a fresh ID, incremented sequence code, and reset version.
   */
  async duplicate(id: string, userId = DEFAULT_USER_ID): Promise<Request | null> {
    const existing = await this.get(id, userId);
    if (!existing) return null;

    const drafts = loadUserDrafts(userId);
    const existingCodes = drafts.map((d) => d.code || d.number || "");
    const newCode = generateDraftNumber(existingCodes);
    const newId = `draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const now = new Date().toISOString();

    const duplicated: Request = {
      ...JSON.parse(JSON.stringify(existing)),
      id: newId,
      code: newCode,
      number: newCode,
      version: 1,
      updatedAt: now,
      title: existing.title ? `${existing.title} (Copy)` : "Untitled draft (Copy)",
      status: "DRAFT",
    };

    drafts.unshift(duplicated);
    saveUserDrafts(userId, drafts);
    return duplicated;
  }
}

// Canonical singleton instance
export const localDraftRepository = new LocalDraftRepository();
