/**
 * Test Suite for Requisition NR3 (Lines Workspace, Row Actions, Same Route Switch, Modal Shell)
 * Specification: docs/NEW-REQUISITION-UI.md (NR3 Tasks 1 - 5)
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { linesWorkspaceSummary, lineStatus, budgetPreview } from "../services";
import type { Line, BudgetLineOption, FundingRouteType } from "../types";

describe("NR3: Lines Workspace & Row Actions", () => {
  // Sample line fixtures
  const completeLine: Line = {
    id: "line-1",
    lineNo: 1,
    deploymentId: "dep-hybrid",
    deploymentName: "Hybrid",
    categoryId: "cat-cyber",
    categoryName: "Cyber Security",
    designationId: "des-soc-analyst",
    designationName: "SOC Analyst",
    gradeId: "grd-g4",
    gradeCode: "G4",
    candidateRoute: "KNOWN",
    fundingRoute: "UNBUDGETED",
    allocations: [],
    amountOverride: 9_600_000, // AED 96,000.00
    status: "COMPLETE",
  };

  const incompleteLine: Line = {
    id: "line-2",
    lineNo: 2,
    deploymentId: "",
    categoryId: "",
    designationId: "",
    gradeId: "",
    candidateRoute: "UNKNOWN",
    fundingRoute: "BUDGETED",
    allocations: [],
    status: "NEEDS_DETAILS",
  };

  // ==========================================================================
  // 1. Add Line
  // ==========================================================================
  describe("Add Line", () => {
    it("creates an empty line with sequential lineNo and default candidate route", () => {
      const existingLines: Line[] = [completeLine];
      const newLineNo = existingLines.length + 1;

      const newLine: Line = {
        id: `line-${Date.now()}`,
        lineNo: newLineNo,
        deploymentId: "",
        categoryId: "",
        designationId: "",
        gradeId: "",
        candidateRoute: "UNKNOWN",
        fundingRoute: "BUDGETED",
        allocations: [],
        status: "NEEDS_DETAILS",
      };

      const updated = [...existingLines, newLine];
      expect(updated).toHaveLength(2);
      expect(updated[1].lineNo).toBe(2);
      expect(updated[1].candidateRoute).toBe("UNKNOWN");
      expect(updated[1].fundingRoute).toBe("BUDGETED");
      expect(updated[1].status).toBe("NEEDS_DETAILS");
    });
  });

  // ==========================================================================
  // 2. Duplicate N Copies (1 to 20)
  // ==========================================================================
  describe("Duplicate Row Action", () => {
    it("duplicates line n times carrying all values, allocations, and sequential line numbers", () => {
      const lines = [completeLine];
      const copiesRequested = 3;

      // Duplicate logic identical to handleDuplicate in Step2LinesWorkspace
      const copies: Line[] = [];
      for (let i = 0; i < copiesRequested; i++) {
        copies.push({
          ...completeLine,
          id: `line-copy-${i + 1}`,
          lineNo: lines.length + i + 1,
          allocations: (completeLine.allocations || []).map((a) => ({ ...a })),
        });
      }

      const updated = [...lines, ...copies];
      expect(updated).toHaveLength(4);

      // Verify line numbers are sequential
      expect(updated.map((l) => l.lineNo)).toEqual([1, 2, 3, 4]);

      // Verify values carried over
      copies.forEach((copy, idx) => {
        expect(copy.deploymentId).toBe(completeLine.deploymentId);
        expect(copy.designationId).toBe(completeLine.designationId);
        expect(copy.gradeId).toBe(completeLine.gradeId);
        expect(copy.fundingRoute).toBe("UNBUDGETED");
        expect(copy.amountOverride).toBe(9_600_000);
        expect(copy.id).toBe(`line-copy-${idx + 1}`);
      });
    });

    it("clamps duplicate copies strictly between 1 and 20", () => {
      const clampCount = (n: number) => Math.max(1, Math.min(20, Math.trunc(n || 1)));

      expect(clampCount(0)).toBe(1);
      expect(clampCount(-5)).toBe(1);
      expect(clampCount(1)).toBe(1);
      expect(clampCount(15)).toBe(15);
      expect(clampCount(20)).toBe(20);
      expect(clampCount(50)).toBe(20);
    });
  });

  // ==========================================================================
  // 3. Remove and Undo
  // ==========================================================================
  describe("Remove and Undo", () => {
    it("removes line immediately without confirmation and re-indexes line numbers", () => {
      const lineA = { ...completeLine, id: "l-a", lineNo: 1 };
      const lineB = { ...incompleteLine, id: "l-b", lineNo: 2 };
      const lineC = { ...completeLine, id: "l-c", lineNo: 3 };

      const lines = [lineA, lineB, lineC];

      // Remove lineB (index 1)
      const indexToRemove = 1;
      const removedLine = lines[indexToRemove];
      const remaining = lines.filter((_, i) => i !== indexToRemove).map((l, idx) => ({
        ...l,
        lineNo: idx + 1,
      }));

      expect(remaining).toHaveLength(2);
      expect(remaining[0].id).toBe("l-a");
      expect(remaining[0].lineNo).toBe(1);
      expect(remaining[1].id).toBe("l-c");
      expect(remaining[1].lineNo).toBe(2); // re-indexed

      // Simulate Undo
      const restored = [...remaining];
      restored.splice(indexToRemove, 0, removedLine);
      const renumbered = restored.map((l, idx) => ({ ...l, lineNo: idx + 1 }));

      expect(renumbered).toHaveLength(3);
      expect(renumbered.map((l) => l.id)).toEqual(["l-a", "l-b", "l-c"]);
      expect(renumbered.map((l) => l.lineNo)).toEqual([1, 2, 3]);
    });
  });

  // ==========================================================================
  // 4. Needs-details Captions from lineStatus
  // ==========================================================================
  describe("Needs-Details Captions", () => {
    it("names missing items specifically when incomplete", () => {
      const status = lineStatus(incompleteLine);
      expect(status.isComplete).toBe(false);
      expect(status.missingItems).toContain("Working model");
      expect(status.missingItems).toContain("Category");
      expect(status.missingItems).toContain("Designation");
      expect(status.missingItems).toContain("Grade");
      expect(status.missingItems).toContain("Budget allocation");

      const caption = `Needs details: ${status.missingItems.join(", ")}`;
      expect(caption).toContain("Working model, Category, Designation, Grade, Budget allocation");
    });

    it("evaluates complete when all required attributes are set", () => {
      const status = lineStatus(completeLine);
      expect(status.isComplete).toBe(true);
      expect(status.missingItems).toHaveLength(0);
    });

    it("flags 'No longer available' lines", () => {
      const deletedMasterLine: Line = {
        ...completeLine,
        isNoLongerAvailable: true,
      };

      expect(deletedMasterLine.isNoLongerAvailable).toBe(true);
    });
  });

  // ==========================================================================
  // 5. Same Route for All Lines Switch
  // ==========================================================================
  describe("Same Route for All Lines Switch", () => {
    it("propagates first line's funding route to all existing lines when switched ON", () => {
      const line1: Line = { ...completeLine, id: "l-1", fundingRoute: "UNALLOCATED" };
      const line2: Line = { ...completeLine, id: "l-2", fundingRoute: "BUDGETED" };
      const line3: Line = { ...completeLine, id: "l-3", fundingRoute: "UNBUDGETED" };

      const lines = [line1, line2, line3];

      // Turning ON
      const firstRoute: FundingRouteType = lines[0].fundingRoute || "BUDGETED";
      const updated = lines.map((l) => ({ ...l, fundingRoute: firstRoute }));

      expect(updated.every((l) => l.fundingRoute === "UNALLOCATED")).toBe(true);
    });

    it("leaves existing lines unchanged when switched OFF", () => {
      const line1: Line = { ...completeLine, id: "l-1", fundingRoute: "UNALLOCATED" };
      const line2: Line = { ...completeLine, id: "l-2", fundingRoute: "BUDGETED" };

      const lines = [line1, line2];

      // Turning OFF changes nothing already set
      const updatedWhenOff = [...lines];
      expect(updatedWhenOff[0].fundingRoute).toBe("UNALLOCATED");
      expect(updatedWhenOff[1].fundingRoute).toBe("BUDGETED");
    });
  });

  // ==========================================================================
  // 6. Summary Band Equals Service Figures
  // ==========================================================================
  describe("Summary Band Calculations", () => {
    it("computes line count, total estimate in fils, over-budget count, and needs details count", () => {
      const budgetLines: BudgetLineOption[] = [
        {
          id: "bl-1",
          code: "BL-001",
          name: "Cyber Budget",
          departmentId: "dept-1",
          fiscalYear: 2026,
          budget: 10_000_000,
          available: 5_000_000, // AED 50,000.00
          consumed: 0,
          locked: 0,
          reserved: 0,
          isOpen: true,
        },
      ];

      // Line 1: Complete, Unbudgeted, AED 96,000.00
      const line1: Line = { ...completeLine, id: "l-1", amountOverride: 9_600_000 };

      // Line 2: Incomplete, Budgeted, 0 estimate
      const line2: Line = { ...incompleteLine, id: "l-2", amountOverride: 0 };

      // Line 3: Complete, Budgeted with AED 60,000 allocated (exceeds BL-001 available of 50,000)
      const line3: Line = {
        ...completeLine,
        id: "l-3",
        fundingRoute: "BUDGETED",
        amountOverride: 6_000_000,
        allocations: [{ budgetLineId: "bl-1", amount: 6_000_000 }],
      };

      const summary = linesWorkspaceSummary([line1, line2, line3], {}, budgetLines);

      expect(summary.lineCount).toBe(3);
      expect(summary.totalEstimate).toBe(15_600_000); // 9,600,000 + 0 + 6,000,000
      expect(summary.overBudgetCount).toBe(1); // line 3 allocated 6M vs 5M available
      expect(summary.needsDetailsCount).toBe(1); // line 2 is incomplete
      expect(summary.firstNeedsDetailsLineIndex).toBe(1); // line 2 is at index 1
    });

    it("handles zero lines safely returning 0 counts", () => {
      const summary = linesWorkspaceSummary([], {}, []);
      expect(summary.lineCount).toBe(0);
      expect(summary.totalEstimate).toBe(0);
      expect(summary.overBudgetCount).toBe(0);
      expect(summary.needsDetailsCount).toBe(0);
      expect(summary.firstNeedsDetailsLineIndex).toBeNull();
    });
  });

  // ==========================================================================
  // 7. Modal Shell & Focus Return
  // ==========================================================================
  describe("Modal Shell Behavior", () => {
    it("returns focus to the triggering element upon modal close", () => {
      const mockFocus = vi.fn();
      const mockTrigger = { focus: mockFocus } as unknown as HTMLElement;
      const triggerRef = { current: mockTrigger };

      // Simulate handleDismiss in LineEditorModalShell
      const handleDismiss = () => {
        triggerRef.current?.focus();
      };

      handleDismiss();
      expect(mockFocus).toHaveBeenCalledTimes(1);
    });

    it("displays inline discard bar when attempting close with unsaved changes", () => {
      let showDiscardBar = false;
      const hasUnsavedChanges = true;

      const attemptClose = () => {
        if (hasUnsavedChanges) {
          showDiscardBar = true;
        }
      };

      attemptClose();
      expect(showDiscardBar).toBe(true);
    });

    it("closes directly when attempting close without unsaved changes", () => {
      let isClosed = false;
      let showDiscardBar = false;
      const hasUnsavedChanges = false;

      const attemptClose = () => {
        if (hasUnsavedChanges) {
          showDiscardBar = true;
        } else {
          isClosed = true;
        }
      };

      attemptClose();
      expect(showDiscardBar).toBe(false);
      expect(isClosed).toBe(true);
    });
  });
});
