import type { EmployeeFormData } from "./types";

export interface EmployeeDraft {
  id: string; // unique draft ID or employee ID
  userId: string; // author user ID
  name: string; // full name or draft working title
  employeeNumber?: string;
  position?: string;
  department?: string;
  activeStep: number;
  data: EmployeeFormData;
  ui?: {
    noneFlags?: Record<string, boolean>;
    touched?: Record<string, boolean>;
  };
  createdAt: string;
  updatedAt: string;
}

export interface DraftStore {
  load(id: string): Promise<EmployeeDraft | null>;
  save(draft: EmployeeDraft): Promise<void>;
  clear(id: string): Promise<void>;
  list(userId?: string): Promise<EmployeeDraft[]>;
}

const STORAGE_PREFIX = "diez-oms-employee-draft:";
const INDEX_KEY = "diez-oms-employee-draft-index";

/**
 * Browser-based DraftStore implementation utilizing localStorage,
 * with graceful in-memory Map fallback for SSR or disabled storage.
 */
export class BrowserDraftStore implements DraftStore {
  private memoryFallback: Map<string, string> = new Map();

  private getStorage(): Storage | null {
    if (typeof window !== "undefined" && window.localStorage) {
      try {
        return window.localStorage;
      } catch {
        return null;
      }
    }
    return null;
  }

  private getRaw(key: string): string | null {
    const storage = this.getStorage();
    if (storage) {
      return storage.getItem(key);
    }
    return this.memoryFallback.get(key) || null;
  }

  private setRaw(key: string, value: string): void {
    const storage = this.getStorage();
    if (storage) {
      try {
        storage.setItem(key, value);
        return;
      } catch {
        // Fallback to memory if storage quota exceeded or disabled
      }
    }
    this.memoryFallback.set(key, value);
  }

  private removeRaw(key: string): void {
    const storage = this.getStorage();
    if (storage) {
      try {
        storage.removeItem(key);
      } catch {
        // ignore
      }
    }
    this.memoryFallback.delete(key);
  }

  private getIndex(): string[] {
    const raw = this.getRaw(INDEX_KEY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private setIndex(ids: string[]): void {
    const unique = Array.from(new Set(ids));
    this.setRaw(INDEX_KEY, JSON.stringify(unique));
  }

  async load(id: string): Promise<EmployeeDraft | null> {
    const raw = this.getRaw(STORAGE_PREFIX + id);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as EmployeeDraft;
    } catch {
      return null;
    }
  }

  async save(draft: EmployeeDraft): Promise<void> {
    const now = new Date().toISOString();
    const enrichedDraft: EmployeeDraft = {
      ...draft,
      createdAt: draft.createdAt || now,
      updatedAt: now,
    };

    this.setRaw(
      STORAGE_PREFIX + draft.id,
      JSON.stringify(enrichedDraft)
    );

    const index = this.getIndex();
    if (!index.includes(draft.id)) {
      this.setIndex([draft.id, ...index]);
    }
  }

  async clear(id: string): Promise<void> {
    this.removeRaw(STORAGE_PREFIX + id);
    const index = this.getIndex().filter((itemId) => itemId !== id);
    this.setIndex(index);
  }

  async list(userId?: string): Promise<EmployeeDraft[]> {
    const index = this.getIndex();
    const drafts: EmployeeDraft[] = [];

    for (const id of index) {
      const draft = await this.load(id);
      if (draft) {
        if (!userId || draft.userId === userId) {
          drafts.push(draft);
        }
      }
    }

    // Sort by latest updatedAt first
    return drafts.sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );
  }
}

/** Global singleton instance */
export const draftStore: DraftStore = new BrowserDraftStore();
