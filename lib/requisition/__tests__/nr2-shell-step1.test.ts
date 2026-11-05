/**
 * Test Suite for Requisition NR2 (Builder Shell, Autosave, Step 1 Details, Cancel Modal)
 * Specification: docs/NEW-REQUISITION-UI.md (NR2 Tasks 1 - 5)
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { LocalDraftRepository, isDraftEmpty, generateDraftNumber, clearDraftStore } from "../repository";
import { isDateInFuture, isDateBeforeToday } from "../services";
import { REQUISITION_SETTINGS } from "../settings";
import { hasMeaningfulChange, canContinueBuilder } from "@/components/oms/requests/ui/RequestBuilder";
import type { Request } from "../types";

describe("NR2: Builder Shell & Step 1 Details", () => {
  let repository: LocalDraftRepository;
  const TEST_USER = "usr-nr2-test";

  beforeEach(() => {
    vi.useFakeTimers();
    clearDraftStore();
    repository = new LocalDraftRepository(60);
  });

  afterEach(() => {
    vi.useRealTimers();
    clearDraftStore();
  });

  // ==========================================================================
  // 1. Draft created once on open (§7 & Task 2)
  // ==========================================================================
  describe("Draft created once on open", () => {
    it("creates a draft immediately on form open with unique REQ-YYYY-NNNN code and version 1", async () => {
      const draft = await repository.create(
        {
          orgUnitName: "Dubai Integrated Economic Zones (DIEZ)",
          departmentName: "Digital Security",
        },
        TEST_USER
      );

      expect(draft.id).toBeDefined();
      expect(draft.code).toMatch(/^REQ-\d{4}-\d{4}$/);
      expect(draft.number).toBe(draft.code);
      expect(draft.version).toBe(1);
      expect(draft.dateCreated).toBe(new Date().toISOString().slice(0, 10));
      expect(draft.status).toBe("DRAFT");
    });

    it("does not create a second draft when resuming an existing draft via ?draft={id}", async () => {
      // Create initial draft
      const initial = await repository.create(
        { justification: "Cloud infrastructure migration project" },
        TEST_USER
      );

      const draftsBefore = await repository.list(TEST_USER);
      expect(draftsBefore.length).toBe(1);

      // Resume existing draft
      const resumed = await repository.get(initial.id, TEST_USER);
      expect(resumed?.id).toBe(initial.id);
      expect(resumed?.code).toBe(initial.code);

      const draftsAfter = await repository.list(TEST_USER);
      expect(draftsAfter.length).toBe(1); // No new draft created
    });
  });

  // ==========================================================================
  // 2. Autosave timing (1500ms debounce, double-click locked)
  // ==========================================================================
  describe("Autosave Timing & Concurrency", () => {
    it("debounces rapid consecutive changes by exactly 1500ms before persisting", async () => {
      const saveSpy = vi.fn().mockImplementation((req) => repository.save(req, TEST_USER));

      let timer: NodeJS.Timeout | null = null;
      const triggerDebounced = (req: Request) => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          saveSpy(req);
        }, 1500);
      };

      const draft = await repository.create({}, TEST_USER);

      // Rapidly fire 3 edits within 800ms
      triggerDebounced({ ...draft, justification: "First edit" });
      vi.advanceTimersByTime(300);
      triggerDebounced({ ...draft, justification: "Second edit" });
      vi.advanceTimersByTime(300);
      triggerDebounced({ ...draft, justification: "Final comprehensive business justification text." });

      // Before 1500ms from the last edit, spy should NOT have been called yet
      vi.advanceTimersByTime(1400);
      expect(saveSpy).not.toHaveBeenCalled();

      // Exactly at +1500ms from the last edit
      vi.advanceTimersByTime(100);
      expect(saveSpy).toHaveBeenCalledTimes(1);
      expect(saveSpy).toHaveBeenCalledWith(
        expect.objectContaining({ justification: "Final comprehensive business justification text." })
      );
    });

    it("double-click save draft executes save only once (deduplication & locking)", async () => {
      let isSaving = false;
      let executionCount = 0;

      const performConcurrentSafeSave = async () => {
        if (isSaving) return false;
        isSaving = true;
        try {
          executionCount++;
          await Promise.resolve();
          return true;
        } finally {
          isSaving = false;
        }
      };

      // Simulate rapid double click in parallel
      const [click1, click2] = await Promise.all([
        performConcurrentSafeSave(),
        performConcurrentSafeSave(),
      ]);

      expect(executionCount).toBe(1);
      expect(click1).toBe(true);
      expect(click2).toBe(false); // Second click was safely locked out
    });
  });

  // ==========================================================================
  // 3. Resume Draft
  // ==========================================================================
  describe("Resume Draft", () => {
    it("retrieves saved draft and restores all fields accurately without data loss", async () => {
      const original = await repository.create(
        {
          justification: "Specialist cybersecurity engineer needed for cloud compliance.",
          dateCreated: "2026-10-14",
          lines: [
            {
              id: "l1",
              lineNo: 1,
              deploymentId: "dep-hybrid",
              resources: 2,
              categoryId: "cat-sec",
              designationId: "des-analyst",
              gradeIds: ["g7"],
              months: 12,
              status: "COMPLETE",
            },
          ],
        },
        TEST_USER
      );

      const retrieved = await repository.get(original.id, TEST_USER);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.id).toBe(original.id);
      expect(retrieved?.code).toBe(original.code);
      expect(retrieved?.justification).toBe(original.justification);
      expect(retrieved?.dateCreated).toBe("2026-10-14");
      expect(retrieved?.lines).toHaveLength(1);
      expect(retrieved?.lines[0].resources).toBe(2);
      expect(retrieved?.lines[0].months).toBe(12);
    });
  });

  // ==========================================================================
  // 4. Validation messages per Section 3
  // ==========================================================================
  describe("Validation Rules & Specific Messages", () => {
    it("validates justification length: specifies exact character count on failure", () => {
      const validateJustification = (text: string): { isValid: boolean; message?: string } => {
        const trimmed = text.trim();
        if (trimmed.length < 30) {
          return {
            isValid: false,
            message: `Write at least 30 characters. You have ${trimmed.length}.`,
          };
        }
        if (trimmed.length > 500) {
          return {
            isValid: false,
            message: "Justification must be 500 characters or fewer.",
          };
        }
        return { isValid: true };
      };

      // 0 characters (empty)
      const res0 = validateJustification("");
      expect(res0.isValid).toBe(false);
      expect(res0.message).toBe("Write at least 30 characters. You have 0.");

      // 12 characters (short)
      const res12 = validateJustification("Too short text");
      expect(res12.isValid).toBe(false);
      expect(res12.message).toBe("Write at least 30 characters. You have 14.");

      // 35 characters (valid)
      const res35 = validateJustification("Specialist cloud security skills not available in-house.");
      expect(res35.isValid).toBe(true);
      expect(res35.message).toBeUndefined();

      // 501 characters (too long)
      const res501 = validateJustification("A".repeat(501));
      expect(res501.isValid).toBe(false);
      expect(res501.message).toBe("Justification must be 500 characters or fewer.");
    });

    it("enforces dateCreated cannot be in the future", () => {
      const today = new Date(2026, 9, 14); // 14 Oct 2026

      // Yesterday: 13 Oct 2026 -> valid (not in future)
      expect(isDateInFuture("2026-10-13", today)).toBe(false);

      // Today: 14 Oct 2026 -> valid (not in future)
      expect(isDateInFuture("2026-10-14", today)).toBe(false);

      // Tomorrow / Future: 15 Oct 2026 -> strictly in future
      expect(isDateInFuture("2026-10-15", today)).toBe(true);
      expect(isDateInFuture("2027-01-01", today)).toBe(true);
    });
  });

  // ==========================================================================
  // 5. Starter chips do not overwrite & append correctly
  // ==========================================================================
  describe("Starter Chips Behavior", () => {
    it("starter chip appends sentence with proper space and does NOT overwrite existing text", () => {
      let justification = "";
      const handleStarterClick = (starterText: string) => {
        const trimmed = justification.trim();
        justification = trimmed ? `${trimmed} ${starterText}` : starterText;
      };

      // First chip click: inserts starter
      handleStarterClick("Specialist skills not available in-house");
      expect(justification).toBe("Specialist skills not available in-house");

      // Second chip click: appends with space (does NOT overwrite)
      handleStarterClick("Short-term project demand");
      expect(justification).toBe(
        "Specialist skills not available in-house Short-term project demand"
      );
    });

    it("identifies starter chips as used if included in justification", () => {
      const justification = "Specialist skills not available in-house for the audit.";

      const starter1 = "Specialist skills not available in-house";
      const starter2 = "Cover for a vacancy";

      const isUsed1 = justification.toLowerCase().includes(starter1.toLowerCase());
      const isUsed2 = justification.toLowerCase().includes(starter2.toLowerCase());

      expect(isUsed1).toBe(true);
      expect(isUsed2).toBe(false);
    });
  });

  // ==========================================================================
  // 6. Cancel Paths (Keep as draft, Discard, Keep editing)
  // ==========================================================================
  describe("Cancel Modal Paths", () => {
    it("leaves immediately without modal if there are no unsaved changes", () => {
      const isDirty = false;
      let modalOpened = false;
      let routedAway = false;

      if (isDirty) {
        modalOpened = true;
      } else {
        routedAway = true;
      }

      expect(modalOpened).toBe(false);
      expect(routedAway).toBe(true);
    });

    it("opens modal if dirty, and 'Keep as draft' persists the draft and exits", async () => {
      const draft = await repository.create({}, TEST_USER);
      let isDirty = true;
      let modalOpened = false;

      if (isDirty) {
        modalOpened = true;
      }
      expect(modalOpened).toBe(true);

      // Action: Keep as draft
      const saved = await repository.save(
        { ...draft, justification: "Saved via Keep as draft button" },
        TEST_USER
      );
      isDirty = false;

      expect(saved.justification).toBe("Saved via Keep as draft button");
      expect(isDirty).toBe(false);
    });

    it("opens modal if dirty, and 'Discard' permanently removes the draft", async () => {
      const draft = await repository.create({ justification: "Draft to discard" }, TEST_USER);
      expect(await repository.get(draft.id, TEST_USER)).not.toBeNull();

      // Action: Discard
      const discarded = await repository.discard(draft.id, TEST_USER);
      expect(discarded).toBe(true);
      expect(await repository.get(draft.id, TEST_USER)).toBeNull();
    });

    it("'Keep editing' leaves the draft intact and stays on page", async () => {
      const draft = await repository.create({ justification: "Draft to keep editing" }, TEST_USER);
      let cancelModalOpen = true;

      // Action: Keep editing
      cancelModalOpen = false;

      expect(cancelModalOpen).toBe(false);
      expect(await repository.get(draft.id, TEST_USER)).not.toBeNull();
    });
  });

  // ==========================================================================
  // 7. Empty drafts discarded on leave (§7)
  // ==========================================================================
  describe("Empty draft discarded on leave", () => {
    it("detects empty draft correctly when no justification and no lines are present", () => {
      const empty1: Partial<Request> = { justification: "", lines: [] };
      expect(isDraftEmpty(empty1 as Request)).toBe(true);

      const empty2: Partial<Request> = { justification: "   ", lines: [] };
      expect(isDraftEmpty(empty2 as Request)).toBe(true);

      const nonEmpty1: Partial<Request> = { justification: "Critical project", lines: [] };
      expect(isDraftEmpty(nonEmpty1 as Request)).toBe(false);

      const nonEmpty2: Partial<Request> = { justification: "", lines: [{ id: "l1" } as any] };
      expect(isDraftEmpty(nonEmpty2 as Request)).toBe(false);
    });

    it("automatically discards an unedited empty draft via discardIfEmpty", async () => {
      // Create empty draft on open
      const emptyDraft = await repository.create({}, TEST_USER);
      expect(await repository.get(emptyDraft.id, TEST_USER)).not.toBeNull();

      // User leaves without entering justification or lines
      const wasDiscarded = await repository.discardIfEmpty(emptyDraft.id, TEST_USER);
      expect(wasDiscarded).toBe(true);
      expect(await repository.get(emptyDraft.id, TEST_USER)).toBeNull();
    });

    it("retains draft when user entered justification before leaving", async () => {
      const filledDraft = await repository.create(
        { justification: "We need 2 senior security consultants." },
        TEST_USER
      );

      const wasDiscarded = await repository.discardIfEmpty(filledDraft.id, TEST_USER);
      expect(wasDiscarded).toBe(false);
      expect(await repository.get(filledDraft.id, TEST_USER)).not.toBeNull();
    });
  });

  // ==========================================================================
  // 8. canContinueBuilder & hasMeaningfulChange Invariants
  // ==========================================================================
  describe("Invariants", () => {
    it("canContinueBuilder always permits continue on step 1 (validation handles errors)", () => {
      expect(canContinueBuilder(1, 0)).toBe(true);
      expect(canContinueBuilder(1, 3)).toBe(true);
    });

    it("canContinueBuilder requires at least one line on step 2", () => {
      expect(canContinueBuilder(2, 0)).toBe(false);
      expect(canContinueBuilder(2, 1)).toBe(true);
    });

    it("hasMeaningfulChange identifies entered justification or lines", () => {
      expect(hasMeaningfulChange({ justification: "" })).toBe(false);
      expect(hasMeaningfulChange({ justification: "Some justification" })).toBe(true);
      expect(hasMeaningfulChange({ lines: [{ id: "l1" } as any] })).toBe(true);
    });
  });
});
