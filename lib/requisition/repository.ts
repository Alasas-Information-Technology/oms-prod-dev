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

const STORAGE_PREFIX = "diez_requisition_drafts_v1_";
const DEFAULT_USER_ID = "anonymous";

// In-memory fallback for SSR or when localStorage is inaccessible
const memoryStore = new Map<string, Request[]>();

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
    const found = drafts.find((d) => d.id === id || d.code === id || d.number === id);
    return found ? { ...found } : null;
  }

  async list(userId = DEFAULT_USER_ID): Promise<Request[]> {
    const active = this.filterAndCleanExpired(loadUserDrafts(userId), userId);
    return [...active].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  async save(request: Request, userId = DEFAULT_USER_ID): Promise<Request> {
    const drafts = loadUserDrafts(userId);
    const index = drafts.findIndex(
      (d) => d.id === request.id || d.code === request.code || d.number === request.number
    );

    const now = new Date().toISOString();
    const code = request.code || request.number || generateDraftNumber();

    if (index >= 0) {
      const existing = drafts[index];

      // Version conflict guard (§7 & §8: if a save finds a newer version elsewhere)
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

    // If draft does not exist yet in storage, create it as version 1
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
