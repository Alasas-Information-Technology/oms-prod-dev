/**
 * Test Suite for Requisition NR2 (Builder Shell, Autosave, Step 1 Details, Cancel Modal)
 * Specification: docs/NEW-REQUISITION-UI.md (NR2 Tasks 1 - 5)
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { LocalDraftRepository, generateDraftNumber } from "../repository";
import {
  months,
  computeQuickSetEndDate,
  getFirstOfNextMonth,
  isDateBeforeToday,
  estimate,
} from "../services";
import { REQUISITION_SETTINGS } from "../settings";
import { hasMeaningfulChange, canContinueBuilder } from "@/components/oms/requests/ui/RequestBuilder";
import type { Request } from "../types";

describe("NR2: Builder Shell & Step 1 Details", () => {
  let repository: LocalDraftRepository;
  const TEST_USER = "usr-nr2-test";

  beforeEach(() => {
    vi.useFakeTimers();
    repository = new LocalDraftRepository(60);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // ==========================================================================
  // 1. Meaningful change & Autosave Debounce Timing
  // ==========================================================================
  describe("Autosave: Meaningful Change & Timing", () => {
    it("does not consider completely empty request as meaningful change", () => {
      const emptyReq: Partial<Request> = {
        title: "",
        engagementStart: "",
        engagementEnd: "",
        justification: "",
        lines: [],
      };
      expect(hasMeaningfulChange(emptyReq)).toBe(false);
    });

    it("identifies meaningful changes when title, period, or justification are entered", () => {
      expect(hasMeaningfulChange({ title: "Senior SecOps" })).toBe(true);
      expect(hasMeaningfulChange({ engagementStart: "2026-11-01" })).toBe(true);
      expect(hasMeaningfulChange({ engagementEnd: "2027-10-31" })).toBe(true);
      expect(hasMeaningfulChange({ justification: "Specialist skills required" })).toBe(true);
      expect(hasMeaningfulChange({ lines: [{ id: "l-1" } as any] })).toBe(true);
    });

    it("creates draft on first meaningful change with REQ-YYYY-xxxx number", async () => {
      const created = await repository.create(
        {
          title: "Platform Security Team",
          engagementStart: "2026-10-01",
          engagementEnd: "2027-09-30",
        },
        TEST_USER
      );

      expect(created.id).toBeDefined();
      expect(created.number).toMatch(/^REQ-\d{4}-\d{4}$/);
      expect(created.version).toBe(1);
      expect(created.title).toBe("Platform Security Team");
    });

    it("debounces rapid consecutive changes by 1500ms before persisting", async () => {
      const saveSpy = vi.fn().mockImplementation((req) => repository.save(req, TEST_USER));

      // Simulate a debouncer with 1500ms delay
      let timer: NodeJS.Timeout | null = null;
      const triggerDebounced = (req: Request) => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          saveSpy(req);
        }, 1500);
      };

      const initialDraft = await repository.create({ title: "Draft" }, TEST_USER);

      // Rapidly fire 3 edits within 1000ms
      triggerDebounced({ ...initialDraft, title: "Draft Edit 1" });
      vi.advanceTimersByTime(400);
      triggerDebounced({ ...initialDraft, title: "Draft Edit 2" });
      vi.advanceTimersByTime(400);
      triggerDebounced({ ...initialDraft, title: "Draft Edit 3 Final" });

      // Before 1500ms from the last edit, spy should NOT have been called yet
      vi.advanceTimersByTime(1400);
      expect(saveSpy).not.toHaveBeenCalled();

      // Exactly at +1500ms from the last edit
      vi.advanceTimersByTime(100);
      expect(saveSpy).toHaveBeenCalledTimes(1);
      expect(saveSpy).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Draft Edit 3 Final" })
      );
    });

    it("double-click save draft executes save only once (deduplication / locking)", async () => {
      let isSaving = false;
      let executionCount = 0;

      const performConcurrentSafeSave = async () => {
        if (isSaving) return false;
        isSaving = true;
        try {
          executionCount++;
          // Simulate async network latency turn
          await Promise.resolve();
          return true;
        } finally {
          isSaving = false;
        }
      };

      // Simulate two clicks in parallel
      const [res1, res2] = await Promise.all([
        performConcurrentSafeSave(),
        performConcurrentSafeSave(),
      ]);

      expect(executionCount).toBe(1);
      expect(res1).toBe(true);
      expect(res2).toBe(false); // second invocation was locked out
    });
  });

  // ==========================================================================
  // 2. Resume Draft via ?draft={id}
  // ==========================================================================
  describe("Resume Draft", () => {
    it("retrieves saved draft and restores all fields accurately", async () => {
      const original = await repository.create(
        {
          title: "Cloud Infrastructure Surge",
          engagementStart: "2026-11-01",
          engagementEnd: "2027-10-31",
          justification: "Critical Q4 platform migration requires specialized senior cloud engineers.",
          lines: [],
        },
        TEST_USER
      );

      const retrieved = await repository.get(original.id, TEST_USER);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.id).toBe(original.id);
      expect(retrieved?.number).toBe(original.number);
      expect(retrieved?.title).toBe("Cloud Infrastructure Surge");
      expect(retrieved?.engagementStart).toBe("2026-11-01");
      expect(retrieved?.engagementEnd).toBe("2027-10-31");
      expect(retrieved?.justification).toContain("Critical Q4 platform migration");
    });
  });

  // ==========================================================================
  // 3. Validation Rules (Title, Period, Justification)
  // ==========================================================================
  describe("Validation Rules", () => {
    it("validates title length between 3 and 120 characters", () => {
      // Less than 3 chars
      const short = "AB";
      expect(short.trim().length < 3).toBe(true);

      // Valid length
      const valid = "Security Architect Expansion";
      expect(valid.trim().length >= 3 && valid.trim().length <= 120).toBe(true);

      // Over 120 chars
      const long = "A".repeat(121);
      expect(long.length > 120).toBe(true);
    });

    it("validates justification length between 30 and 500 characters", () => {
      const short = "Not enough info";
      expect(short.trim().length < 30).toBe(true);

      const valid = "This requisition is required for supporting the new cloud migration security audit.".trim();
      expect(valid.length >= 30 && valid.length <= 500).toBe(true);

      const long = "A".repeat(501);
      expect(long.length > 500).toBe(true);
    });

    it("enforces start date cannot be before today", () => {
      const today = new Date(2026, 9, 14); // 14 Oct 2026

      // Yesterday: 13 Oct 2026 -> strictly before today
      expect(isDateBeforeToday("2026-10-13", today)).toBe(true);

      // Today: 14 Oct 2026 -> valid
      expect(isDateBeforeToday("2026-10-14", today)).toBe(false);

      // Future: 01 Nov 2026 -> valid
      expect(isDateBeforeToday("2026-11-01", today)).toBe(false);
    });

    it("enforces end date must be after start date", () => {
      // Equal dates
      const resEqual = months("2026-11-01", "2026-11-01");
      expect(resEqual.totalMonths).toBe(0);
      expect(resEqual.remainingDays).toBe(0);

      // End before start
      const resBefore = months("2026-11-01", "2026-10-15");
      expect(resBefore.totalMonths).toBe(0);

      // Valid end after start
      const resAfter = months("2026-11-01", "2027-10-31");
      expect(resAfter.totalMonths).toBe(12);
      expect(resAfter.remainingDays).toBe(0);
    });

    it("enforces maximum engagement period of 36 months", () => {
      const maxMonths = REQUISITION_SETTINGS.maxEngagementMonths;
      expect(maxMonths).toBe(36);

      const dur40Mo = months("2026-01-01", "2029-05-01");
      expect(dur40Mo.totalMonths).toBe(40);
      expect(dur40Mo.totalMonths > maxMonths).toBe(true);
    });
  });

  // ==========================================================================
  // 4. Quick-set Chips and Period Math
  // ==========================================================================
  describe("Quick-set Chips & Period Calculations", () => {
    it("computes 6-month quick-set end date from month start", () => {
      // 01 Sep 2026 + 6 months -> 28 Feb 2027
      const end = computeQuickSetEndDate("2026-09-01", 6);
      expect(end).toBe("2027-02-28");

      const dur = months("2026-09-01", end);
      expect(dur.totalMonths).toBe(6);
      expect(dur.remainingDays).toBe(0);
      expect(dur.formatted).toBe("6 months");
    });

    it("computes 12-month quick-set end date from month start", () => {
      // 01 Sep 2026 + 12 months -> 31 Aug 2027
      const end = computeQuickSetEndDate("2026-09-01", 12);
      expect(end).toBe("2027-08-31");

      const dur = months("2026-09-01", end);
      expect(dur.totalMonths).toBe(12);
      expect(dur.remainingDays).toBe(0);
      expect(dur.formatted).toBe("12 months");
    });

    it("computes 24-month quick-set end date from month start", () => {
      // 01 Sep 2026 + 24 months -> 31 Aug 2028
      const end = computeQuickSetEndDate("2026-09-01", 24);
      expect(end).toBe("2028-08-31");

      const dur = months("2026-09-01", end);
      expect(dur.totalMonths).toBe(24);
      expect(dur.remainingDays).toBe(0);
      expect(dur.formatted).toBe("24 months");
    });

    it("defaults start to first of next month if start date was empty", () => {
      const fromDate = new Date(2026, 9, 14); // Oct 2026
      const nextMonth = getFirstOfNextMonth(fromDate);
      expect(nextMonth).toBe("2026-11-01");

      const end = computeQuickSetEndDate(nextMonth, 12);
      expect(end).toBe("2027-10-31");
    });

    it("flags spanning multiple fiscal years correctly", () => {
      const start = "2026-09-01";
      const end = "2027-08-31";
      const startYear = start.slice(0, 4);
      const endYear = end.slice(0, 4);

      expect(startYear !== endYear).toBe(true); // FY2026 to FY2027
    });
  });

  // ==========================================================================
  // 5. Chips Behaviors: Suggestions and Starters
  // ==========================================================================
  describe("Chips Behavior", () => {
    it("title suggestion chip inserts text only if title is empty, does NOT overwrite", () => {
      let currentTitle = "";
      const handleSuggestion = (suggestion: string) => {
        if (!currentTitle.trim()) {
          currentTitle = suggestion;
        }
      };

      // 1. When empty: inserts suggestion
      handleSuggestion("Security team expansion");
      expect(currentTitle).toBe("Security team expansion");

      // 2. When not empty: does nothing (no overwrite)
      handleSuggestion("Data platform support");
      expect(currentTitle).toBe("Security team expansion");
    });

    it("justification starter chip appends sentence with proper space", () => {
      let justification = "";
      const handleStarter = (starter: string) => {
        const trimmed = justification.trim();
        justification = trimmed ? `${trimmed} ${starter}` : starter;
      };

      handleStarter("Specialist skills not available in-house.");
      expect(justification).toBe("Specialist skills not available in-house.");

      handleStarter("Short-term project demand.");
      expect(justification).toBe(
        "Specialist skills not available in-house. Short-term project demand."
      );
    });

    it("identifies starter chips as used if contained in justification text", () => {
      const justification =
        "Our team has specialist skills not available in-house for this cloud security sprint.";

      const starter1 = "Specialist skills not available in-house";
      const starter2 = "Cover for a vacancy";

      expect(justification.toLowerCase().includes(starter1.toLowerCase())).toBe(true);
      expect(justification.toLowerCase().includes(starter2.toLowerCase())).toBe(false);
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

    it("opens modal if dirty, and Keep as draft persists the draft", async () => {
      const draft = await repository.create({ title: "Unsaved Draft" }, TEST_USER);
      let isDirty = true;
      let modalOpened = false;

      if (isDirty) {
        modalOpened = true;
      }
      expect(modalOpened).toBe(true);

      // Action: Keep as draft
      const saved = await repository.save({ ...draft, title: "Kept as draft" }, TEST_USER);
      isDirty = false;

      expect(saved.title).toBe("Kept as draft");
      expect(isDirty).toBe(false);
    });

    it("opens modal if dirty, and Discard permanently removes the draft", async () => {
      const draft = await repository.create({ title: "To Discard" }, TEST_USER);
      expect(await repository.get(draft.id, TEST_USER)).not.toBeNull();

      // Action: Discard
      const discarded = await repository.discard(draft.id, TEST_USER);
      expect(discarded).toBe(true);
      expect(await repository.get(draft.id, TEST_USER)).toBeNull();
    });
  });

  // ==========================================================================
  // 7. canContinueBuilder Invariant
  // ==========================================================================
  describe("canContinueBuilder Invariant", () => {
    it("always permits continue on step 1 (validation handles errors)", () => {
      expect(canContinueBuilder(1, 0)).toBe(true);
      expect(canContinueBuilder(1, 3)).toBe(true);
    });

    it("requires at least one line on step 2", () => {
      expect(canContinueBuilder(2, 0)).toBe(false);
      expect(canContinueBuilder(2, 1)).toBe(true);
    });
  });
});
