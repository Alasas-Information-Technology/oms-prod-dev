/** Browser-backed draft store for employee form state.
 * Interface: load, save, clear, list
 * Stores data in browser sessionStorage behind a prefixed key.
 * Per docs/EMPLOYEE-CREATE-REDESIGN.md Section 8: "Autosave draft every few seconds
 * and on step change to a DraftStore. Today it stores in the browser (per user and per draft id)."
 *
 * The public API is intentionally small so the server-side draft from the backend
 * can replace it later without changing consumer code.
 */

import type { EmployeeFormData } from './types';
import { INITIAL_EMPLOYEE_RECORD } from './use-employee-form-state';
import { emptyHrmsExtras } from '@/components/oms/employees/employee-hrms';

// Identification key for the current employee's draft
const DRAFT_PREFIX = "diez-oms-employee-draft-v4:";

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export interface EmployeeDraft {
  id: string;
  userId: string;
  name: string;
  employeeNumber: string;
  position: string;
  department: string;
  activeStep: number;
  data: EmployeeFormData;
  ui: {
    noneFlags: Record<string, boolean>;
    touched: Record<string, boolean>;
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

// ---------------------------------------------------------------------------
// Browser implementation
// ---------------------------------------------------------------------------

function draftKey(id: string): string {
  return DRAFT_PREFIX + id;
}

function draftKeyForCurrent(): string {
  // Use a combination of userId + timestamp for the "current" draft
  const now = Date.now().toString(36);
  return DRAFT_PREFIX + "current-" + now;
}

function parseDraft(text: string | null): EmployeeDraft | null {
  if (!text) return null;
  try {
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== "object") return null;
    const p = parsed as Partial<EmployeeDraft>;
    return {
      id: p.id || "",
      userId: p.userId || "",
      name: p.name || "Untitled Draft",
      employeeNumber: p.employeeNumber || "",
      position: p.position || "",
      department: p.department || "",
      activeStep: p.activeStep ?? 1,
      data: {
        employee: p.data?.employee ? { ...INITIAL_EMPLOYEE_RECORD, ...p.data.employee } : INITIAL_EMPLOYEE_RECORD,
        extras: p.data?.extras ? { ...emptyHrmsExtras(), ...p.data.extras } : emptyHrmsExtras(),
        documents: p.data?.documents || [],
      },
      ui: p.ui || { noneFlags: {}, touched: {} },
      createdAt: p.createdAt || new Date().toISOString(),
      updatedAt: p.updatedAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function serializeDraft(draft: EmployeeDraft): string {
  return JSON.stringify(draft);
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export const draftStore: DraftStore = {
  async load(id: string): Promise<EmployeeDraft | null> {
    if (typeof window === "undefined") return null;
    try {
      const text = window.sessionStorage.getItem(draftKey(id));
      return parseDraft(text);
    } catch {
      return null;
    }
  },

  async save(draft: EmployeeDraft): Promise<void> {
    if (typeof window === "undefined") throw new Error("Browser storage is unavailable.");
    try {
      window.sessionStorage.setItem(draftKey(draft.id), serializeDraft(draft));
    } catch {
      throw new Error("Failed to save draft.");
    }
  },

  async clear(id: string): Promise<void> {
    if (typeof window === "undefined") return;
    try {
      window.sessionStorage.removeItem(draftKey(id));
    } catch {
      // ignore
    }
  },

  async list(userId?: string): Promise<EmployeeDraft[]> {
    if (typeof window === "undefined") return [];
    try {
      const keys: string[] = [];
      for (let i = 0; i < window.sessionStorage.length; i++) {
        const key = window.sessionStorage.key(i);
        if (key && key.startsWith(DRAFT_PREFIX)) {
          keys.push(key);
        }
      }

      const drafts: EmployeeDraft[] = [];
      for (const key of keys) {
        const text = window.sessionStorage.getItem(key);
        const parsed = parseDraft(text);
        if (parsed) drafts.push(parsed);
      }

      // Sort by updatedAt descending (latest first)
      drafts.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

      // If userId filter provided, filter the list
      if (userId) {
        return drafts.filter((d) => d.userId === userId);
      }

      return drafts;
    } catch {
      return [];
    }
  }
};

export class BrowserDraftStore implements DraftStore {
  async load(id: string): Promise<EmployeeDraft | null> {
    return draftStore.load(id);
  }

  async save(draft: EmployeeDraft): Promise<void> {
    return draftStore.save(draft);
  }

  async clear(id: string): Promise<void> {
    return draftStore.clear(id);
  }

  async list(userId?: string): Promise<EmployeeDraft[]> {
    return draftStore.list(userId);
  }
}


// ---------------------------------------------------------------------------
// "Current" draft helper (convenience)
// ---------------------------------------------------------------------------

/** Key for the auto-resumed "current" draft (used when reopening the form). */
export const CURRENT_DRAFT_KEY = draftKeyForCurrent();

/** Load the current draft if one exists; returns null if none found. */
export async function loadCurrentDraft(): Promise<EmployeeDraft | null> {
  return draftStore.load("current");
}

/** Save the current draft. */
export async function saveCurrentDraft(draft: EmployeeDraft): Promise<void> {
  const key = CURRENT_DRAFT_KEY;
  await draftStore.save({
    ...draft,
    id: key.replace(DRAFT_PREFIX, ""),
  });
}