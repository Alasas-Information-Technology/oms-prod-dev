/**
 * Draft Repository Interface and Local Implementation
 * Specification: docs/NEW-REQUISITION-UI.md (NR1 Task 4 & Section 8)
 *
 * Characteristics:
 * - Scoped per signed-in user.
 * - Versioning support for detecting concurrent tab conflicts.
 * - 60-day draft retention with automatic expired cleanup on read.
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

function isExpired(draft: Request, retentionDays: number): boolean {
  if (!draft.updatedAt) return false;
  const updatedMs = new Date(draft.updatedAt).getTime();
  if (isNaN(updatedMs)) return false;
  const maxAgeMs = retentionDays * 24 * 60 * 60 * 1000;
  return Date.now() - updatedMs > maxAgeMs;
}

/**
 * Generates an idempotent sequence draft number, e.g. "REQ-2026-0186"
 */
export function generateDraftNumber(): string {
  const year = new Date().getFullYear();
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `REQ-${year}-${randomSuffix}`;
}

export class LocalDraftRepository implements DraftRepository {
  private retentionDays: number;

  constructor(retentionDays = REQUISITION_SETTINGS.draftRetentionDays) {
    this.retentionDays = retentionDays;
  }

  /**
   * Cleans up expired drafts older than retentionDays and returns active drafts.
   */
  private filterAndCleanExpired(drafts: Request[], userId: string): Request[] {
    const active: Request[] = [];
    let hadExpired = false;

    for (const d of drafts) {
      if (isExpired(d, this.retentionDays)) {
        hadExpired = true;
      } else {
        active.push(d);
      }
    }

    if (hadExpired) {
      saveUserDrafts(userId, active);
    }

    return active;
  }

  async create(initial?: Partial<Request>, userId = DEFAULT_USER_ID): Promise<Request> {
    const id = initial?.id || `draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const number = initial?.number || generateDraftNumber();
    const now = new Date().toISOString();

    const newDraft: Request = {
      id,
      number,
      title: initial?.title || "",
      engagementStart: initial?.engagementStart || "",
      engagementEnd: initial?.engagementEnd || "",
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
    };

    const drafts = loadUserDrafts(userId);
    drafts.unshift(newDraft);
    saveUserDrafts(userId, drafts);

    return newDraft;
  }

  async get(id: string, userId = DEFAULT_USER_ID): Promise<Request | null> {
    const drafts = this.filterAndCleanExpired(loadUserDrafts(userId), userId);
    const found = drafts.find((d) => d.id === id || d.number === id);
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
    const index = drafts.findIndex((d) => d.id === request.id || d.number === request.number);

    const now = new Date().toISOString();

    if (index >= 0) {
      const existing = drafts[index];

      // Version conflict guard (§8: if a save finds a newer version elsewhere)
      if (existing.version > request.version) {
        throw new Error(
          `VERSION_CONFLICT: This draft was changed elsewhere (version ${existing.version} > ${request.version}).`
        );
      }

      const updatedDraft: Request = {
        ...request,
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
      version: 1,
      updatedAt: request.updatedAt || now,
    };
    drafts.unshift(newDraft);
    saveUserDrafts(userId, drafts);
    return newDraft;
  }

  async discard(id: string, userId = DEFAULT_USER_ID): Promise<boolean> {
    const drafts = loadUserDrafts(userId);
    const filtered = drafts.filter((d) => d.id !== id && d.number !== id);
    if (filtered.length !== drafts.length) {
      saveUserDrafts(userId, filtered);
      return true;
    }
    return false;
  }
}

// Canonical singleton instance
export const localDraftRepository = new LocalDraftRepository();
