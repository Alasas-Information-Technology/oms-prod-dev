
import type { EmployeeFormData } from "./types";

/**
 * Browser-backed draft store for employee form state.
 *
 * Interface: load, save, clear, list
 *
 * Stores data in browser sessionStorage
 * behind a prefixed key.
 *
 * Per docs/EMPLOYEE-CREATE-REDESIGN.md
 * Section 8:
 * Autosave draft every few seconds and on step
 * change to a DraftStore.
 *
 * The public API stays small so a server-side
 * implementation can replace browser storage.
 */

const DRAFT_PREFIX =
  "diez-oms-employee-draft-v4:";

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

function draftKey(id: string): string {
  return DRAFT_PREFIX + id;
}

function draftKeyForCurrent(): string {
  return "current";
}

function parseDraft(
  text: string | null,
): EmployeeDraft | null {
  if (!text) return null;

  try {
    const parsed: unknown =
      JSON.parse(text);

    if (
      !parsed ||
      typeof parsed !== "object" ||
      Array.isArray(parsed)
    ) {
      return null;
    }

    const p =
      parsed as Partial<EmployeeDraft>;

    if (
      !p.data ||
      !p.data.employee ||
      !p.data.extras
    ) {
      return null;
    }

    return {
      id: p.id || "",
      userId: p.userId || "",
      name: p.name || "Untitled Draft",
      employeeNumber:
        p.employeeNumber || "",
      position: p.position || "",
      department: p.department || "",
      activeStep: p.activeStep ?? 1,
      data: p.data,
      ui: p.ui || {
        noneFlags: {},
        touched: {},
      },
      createdAt:
        p.createdAt ||
        new Date().toISOString(),
      updatedAt:
        p.updatedAt ||
        new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function serializeDraft(
  draft: EmployeeDraft,
): string {
  return JSON.stringify(draft);
}

export const draftStore: DraftStore = {
  async load(
    id: string,
  ): Promise<EmployeeDraft | null> {
    if (
      typeof window === "undefined"
    ) {
      return null;
    }

    try {
      const text =
        window.sessionStorage.getItem(
          draftKey(id),
        );

      return parseDraft(text);
    } catch {
      return null;
    }
  },

  async save(
    draft: EmployeeDraft,
  ): Promise<void> {
    if (
      typeof window === "undefined"
    ) {
      throw new Error(
        "Browser storage is unavailable.",
      );
    }

    try {
      window.sessionStorage.setItem(
        draftKey(draft.id),
        serializeDraft(draft),
      );
    } catch {
      throw new Error(
        "Failed to save draft.",
      );
    }
  },

  async clear(
    id: string,
  ): Promise<void> {
    if (
      typeof window === "undefined"
    ) {
      return;
    }

    try {
      window.sessionStorage.removeItem(
        draftKey(id),
      );
    } catch {
      // Storage may be unavailable.
    }
  },

  async list(
    userId?: string,
  ): Promise<EmployeeDraft[]> {
    if (
      typeof window === "undefined"
    ) {
      return [];
    }

    try {
      const keys: string[] = [];

      for (
        let i = 0;
        i < window.sessionStorage.length;
        i++
      ) {
        const key =
          window.sessionStorage.key(i);

        if (
          key &&
          key.startsWith(DRAFT_PREFIX)
        ) {
          keys.push(key);
        }
      }

      const drafts: EmployeeDraft[] = [];

      for (const key of keys) {
        const text =
          window.sessionStorage.getItem(
            key,
          );

        const parsed =
          parseDraft(text);

        if (parsed) {
          drafts.push(parsed);
        }
      }

      drafts.sort(
        (a, b) =>
          new Date(
            b.updatedAt,
          ).getTime() -
          new Date(
            a.updatedAt,
          ).getTime(),
      );

      if (userId) {
        return drafts.filter(
          (draft) =>
            draft.userId === userId,
        );
      }

      return drafts;
    } catch {
      return [];
    }
  },
};

export class BrowserDraftStore
  implements DraftStore
{
  async load(
    id: string,
  ): Promise<EmployeeDraft | null> {
    return draftStore.load(id);
  }

  async save(
    draft: EmployeeDraft,
  ): Promise<void> {
    return draftStore.save(draft);
  }

  async clear(
    id: string,
  ): Promise<void> {
    return draftStore.clear(id);
  }

  async list(
    userId?: string,
  ): Promise<EmployeeDraft[]> {
    return draftStore.list(userId);
  }
}

/**
 * Stable key for the auto-resumed current draft.
 *
 * The earlier implementation generated a new
 * timestamped key whenever the module loaded,
 * so loadCurrentDraft() couldn't find the
 * draft saved by saveCurrentDraft().
 */
export const CURRENT_DRAFT_KEY =
  draftKeyForCurrent();

export async function loadCurrentDraft():
  Promise<EmployeeDraft | null> {
  return draftStore.load(
    CURRENT_DRAFT_KEY,
  );
}

export async function saveCurrentDraft(
  draft: EmployeeDraft,
): Promise<void> {
  await draftStore.save({
    ...draft,
    id: CURRENT_DRAFT_KEY,
  });
}
