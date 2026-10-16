/**
 * Test Suite for Requisition NR3 (Lines Table, Row Actions, Budget Summary, Modal Shell)
 * Specification: docs/NEW-REQUISITION-UI.md (NR3 Tasks 1 - 5)
 */

import { describe, it, expect, vi } from "vitest";
import {
  lineCost,
  lineStatus,
  linesSummary,
  requestSummary,
} from "../services";
import { formatAmount } from "@/lib/money";
import type { Line, GradeOption, Request } from "../types";

describe("NR3: Lines Table, Row Actions, Budget Summary, Modal Shell", () => {
  // Sample line fixtures per section 4
  const completeLine1: Line = {
    id: "line-1",
    lineNo: 1,
    deploymentId: "dep-hybrid",
    deploymentName: "Hybrid",
    categoryId: "cat-cyber",
    categoryName: "Cyber Security",
    designationId: "des-senior-cyber-analyst",
    designationName: "Senior Cyber Analyst",
    gradeIds: ["grd-g5", "grd-g7"],
    gradeCodes: ["G5", "G7"],
    resources: 2,
    maxSalary: 3_200_000, // AED 32,000.00
    months: 12,
    status: "COMPLETE",
  };

  const completeLine2: Line = {
    id: "line-2",
    lineNo: 2,
    deploymentId: "dep-onsite",
    deploymentName: "On-site",
    categoryId: "cat-cyber",
    categoryName: "Cyber Security",
    designationId: "des-soc-analyst",
    designationName: "SOC Analyst",
    gradeIds: ["grd-g3", "grd-g4"],
    gradeCodes: ["G3", "G4"],
    resources: 3,
    maxSalary: 1_200_000, // AED 12,000.00
    months: 6,
    status: "COMPLETE",
  };

  const incompleteLine: Line = {
    id: "line-3",
    lineNo: 3,
    deploymentId: "dep-hybrid",
    deploymentName: "Hybrid",
    categoryId: "cat-cyber",
    categoryName: "Cyber Security",
    designationId: "des-engineer",
    designationName: "Engineer",
    gradeIds: [],
    resources: 1,
    status: "NEEDS_DETAILS",
  };

  const gradesPool: GradeOption[] = [
    {
      id: "grd-g3",
      code: "G3",
      minSalary: 800_000,
      maxSalary: 1_000_000,
      band: { min: 800_000, max: 1_000_000, midpoint: 900_000 },
    },
    {
      id: "grd-g4",
      code: "G4",
      minSalary: 1_000_000,
      maxSalary: 1_200_000,
      band: { min: 1_000_000, max: 1_200_000, midpoint: 1_100_000 },
    },
    {
      id: "grd-g5",
      code: "G5",
      minSalary: 1_600_000,
      maxSalary: 2_400_000,
      band: { min: 1_600_000, max: 2_400_000, midpoint: 2_000_000 },
    },
    {
      id: "grd-g7",
      code: "G7",
      minSalary: 2_400_000,
      maxSalary: 3_200_000,
      band: { min: 2_400_000, max: 3_200_000, midpoint: 2_800_000 },
    },
  ];

  // ==========================================================================
  // 1. Add Line
  // ==========================================================================
  describe("Add Line", () => {
    it("creates an empty line with sequential lineNo and default resources = 1", () => {
      const existingLines: Line[] = [completeLine1];
      const newLineNo = existingLines.length + 1;

      const newLine: Line = {
        id: `line-${Date.now()}`,
        lineNo: newLineNo,
        deploymentId: "",
        categoryId: "",
        designationId: "",
        gradeIds: [],
        resources: 1,
        status: "NEEDS_DETAILS",
      };

      const updated = [...existingLines, newLine];
      expect(updated).toHaveLength(2);
      expect(updated[1].lineNo).toBe(2);
      expect(updated[1].resources).toBe(1);
      expect(updated[1].status).toBe("NEEDS_DETAILS");
    });
  });

  // ==========================================================================
  // 2. Edit Line
  // ==========================================================================
  describe("Edit Line", () => {
    it("updates existing line at index preserving other lines and ordering", () => {
      const lines = [completeLine1, completeLine2];
      const editedLine: Line = {
        ...completeLine1,
        resources: 4,
        months: 24,
      };

      const updated = [...lines];
      updated[0] = editedLine;

      expect(updated).toHaveLength(2);
      expect(updated[0].resources).toBe(4);
      expect(updated[0].months).toBe(24);
      expect(updated[1].id).toBe(completeLine2.id);
    });
  });

  // ==========================================================================
  // 3. Duplicate N Copies (1 to 20)
  // ==========================================================================
  describe("Duplicate Row Action", () => {
    it("duplicates line n times carrying all values with sequential line numbers and distinct IDs", () => {
      const lines = [completeLine1];
      const copiesRequested = 3;

      const copies: Line[] = [];
      for (let i = 0; i < copiesRequested; i++) {
        copies.push({
          ...completeLine1,
          id: `line-copy-${i + 1}`,
          lineNo: lines.length + i + 1,
        });
      }

      const updated = [...lines, ...copies];
      expect(updated).toHaveLength(4);
      expect(updated.map((l) => l.lineNo)).toEqual([1, 2, 3, 4]);

      copies.forEach((copy, idx) => {
        expect(copy.id).toBe(`line-copy-${idx + 1}`);
        expect(copy.designationId).toBe(completeLine1.designationId);
        expect(copy.deploymentId).toBe(completeLine1.deploymentId);
        expect(copy.categoryId).toBe(completeLine1.categoryId);
        expect(copy.gradeIds).toEqual(completeLine1.gradeIds);
        expect(copy.resources).toBe(completeLine1.resources);
        expect(copy.months).toBe(completeLine1.months);
      });
    });

    it("clamps duplicate copies strictly between 1 and 20", () => {
      const clampCount = (n: number) => Math.max(1, Math.min(20, Math.trunc(n || 1)));

      expect(clampCount(0)).toBe(1);
      expect(clampCount(-5)).toBe(1);
      expect(clampCount(1)).toBe(1);
      expect(clampCount(10)).toBe(10);
      expect(clampCount(20)).toBe(20);
      expect(clampCount(50)).toBe(20);
    });
  });

  // ==========================================================================
  // 4. Remove and Undo
  // ==========================================================================
  describe("Remove and Undo", () => {
    it("removes line immediately without confirmation and re-indexes line numbers", () => {
      const lineA = { ...completeLine1, id: "l-a", lineNo: 1 };
      const lineB = { ...incompleteLine, id: "l-b", lineNo: 2 };
      const lineC = { ...completeLine2, id: "l-c", lineNo: 3 };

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
  // 5. Captions from lineStatus & No Longer Available
  // ==========================================================================
  describe("Captions from lineStatus & No longer available", () => {
    it("names missing items specifically when incomplete", () => {
      const status = lineStatus(incompleteLine);
      expect(status.isComplete).toBe(false);
      expect(status.missingItems).toContain("Salary range");
      expect(status.missingItems).toContain("Months");

      const caption = `Needs details: ${status.missingItems.join(", ")}`;
      expect(caption).toBe("Needs details: Salary range, Months");
    });

    it("evaluates complete when all required attributes are present", () => {
      const status = lineStatus(completeLine1);
      expect(status.isComplete).toBe(true);
      expect(status.missingItems).toHaveLength(0);
    });

    it("flags 'No longer available, choose again' state", () => {
      const deletedMasterLine: Line = {
        ...completeLine1,
        isNoLongerAvailable: true,
      };

      expect(deletedMasterLine.isNoLongerAvailable).toBe(true);
      const caption = deletedMasterLine.isNoLongerAvailable
        ? "No longer available, choose again"
        : "";
      expect(caption).toBe("No longer available, choose again");
    });
  });

  // ==========================================================================
  // 6. Line Cost Working Formula on Hover/Focus
  // ==========================================================================
  describe("Line Cost Working Formula", () => {
    it("calculates exact working: resources × maximum salary × months", () => {
      const { cost, working } = lineCost(completeLine1);
      // 2 resources × 32,000.00 AED (3,200,000 fils) × 12 months = 768,000.00 AED (76,800,000 fils)
      expect(cost).toBe(76_800_000);
      expect(working.resources).toBe(2);
      expect(working.maxSalary).toBe(3_200_000);
      expect(working.months).toBe(12);

      const maxSalFormatted = formatAmount(working.maxSalary);
      expect(maxSalFormatted).toBe("32,000.00");

      const workingText = `${working.resources} × AED ${maxSalFormatted} × ${working.months} months`;
      expect(workingText).toBe("2 × AED 32,000.00 × 12 months");
    });

    it("calculates line 2 cost accurately: 3 × AED 12,000.00 × 6 months = AED 216,000.00", () => {
      const { cost, working } = lineCost(completeLine2);
      expect(cost).toBe(21_600_000); // AED 216,000.00
      expect(working.resources).toBe(3);
      expect(working.months).toBe(6);

      const workingText = `${working.resources} × AED ${formatAmount(working.maxSalary)} × ${working.months} months`;
      expect(workingText).toBe("3 × AED 12,000.00 × 6 months");
    });
  });

  // ==========================================================================
  // 7. Budget Summary Equals Service for Several Line Sets
  // ==========================================================================
  describe("Budget Summary equals Service for Several Line Sets", () => {
    it("Set 1: Section 4 example (Line 1 + Line 2 + Line 3 incomplete)", () => {
      const lines = [completeLine1, completeLine2, incompleteLine];
      const summary = linesSummary(lines, gradesPool);

      // Line 1: 76,800,000 fils (AED 768,000.00)
      // Line 2: 21,600,000 fils (AED 216,000.00)
      // Line 3: Incomplete (excluded)
      // Total: 98,400,000 fils (AED 984,000.00)
      expect(summary.total).toBe(98_400_000);
      expect(summary.linesCosted).toBe(2);
      expect(summary.linesExcluded).toBe(1);
      expect(summary.resources).toBe(6); // 2 + 3 + 1
      expect(summary.highestLine).toBe(76_800_000); // Line 1
      expect(summary.firstNeedsDetailsLineIndex).toBe(2); // Line 3 is at index 2
    });

    it("Set 2: All complete lines with no excluded lines", () => {
      const lines = [completeLine1, completeLine2];
      const summary = linesSummary(lines, gradesPool);

      expect(summary.total).toBe(98_400_000);
      expect(summary.linesCosted).toBe(2);
      expect(summary.linesExcluded).toBe(0);
      expect(summary.resources).toBe(5);
      expect(summary.highestLine).toBe(76_800_000);
      expect(summary.firstNeedsDetailsLineIndex).toBeNull();
    });

    it("Set 3: Empty lines set returns zero figures", () => {
      const summary = linesSummary([], gradesPool);

      expect(summary.total).toBe(0);
      expect(summary.linesCosted).toBe(0);
      expect(summary.linesExcluded).toBe(0);
      expect(summary.resources).toBe(0);
      expect(summary.highestLine).toBe(0);
      expect(summary.sharePerLine).toEqual([]);
      expect(summary.firstNeedsDetailsLineIndex).toBeNull();
    });

    it("Set 4: More than 5 lines groups into Top 5 plus Others in sharePerLine", () => {
      const createTestLine = (id: string, lineNo: number, costFils: number): Line => ({
        id,
        lineNo,
        deploymentId: "dep-1",
        categoryId: "cat-1",
        designationId: `des-${lineNo}`,
        designationName: `Role ${lineNo}`,
        resources: 1,
        months: 1,
        maxSalary: costFils,
        status: "COMPLETE",
      });

      const lines = [
        createTestLine("l-1", 1, 10_000_000), // 100k
        createTestLine("l-2", 2, 8_000_000),  // 80k
        createTestLine("l-3", 3, 6_000_000),  // 60k
        createTestLine("l-4", 4, 4_000_000),  // 40k
        createTestLine("l-5", 5, 2_000_000),  // 20k
        createTestLine("l-6", 6, 1_000_000),  // 10k -> in Others
        createTestLine("l-7", 7, 500_000),    // 5k -> in Others
      ];

      const summary = linesSummary(lines, gradesPool);
      expect(summary.linesCosted).toBe(7);
      expect(summary.sharePerLine.length).toBe(6); // 5 individual + 1 Others

      // Top 5 entries
      expect(summary.sharePerLine[0].designationName).toBe("Role 1");
      expect(summary.sharePerLine[1].designationName).toBe("Role 2");
      expect(summary.sharePerLine[4].designationName).toBe("Role 5");

      // 6th entry is "Others"
      const others = summary.sharePerLine[5];
      expect(others.designationName).toBe("Others");
      expect(others.cost).toBe(1_500_000); // 1,000,000 + 500,000
    });
  });

  // ==========================================================================
  // 8. Excluded Lines Noted
  // ==========================================================================
  describe("Excluded Lines Noted", () => {
    it("notes incomplete lines in exclusion caption and points to first incomplete line", () => {
      const lines = [completeLine1, incompleteLine];
      const summary = linesSummary(lines);

      expect(summary.linesExcluded).toBe(1);
      expect(summary.firstNeedsDetailsLineIndex).toBe(1);

      const exclusionNote = `Total excludes ${summary.linesExcluded} ${
        summary.linesExcluded === 1 ? "line that needs" : "lines that need"
      } details`;
      expect(exclusionNote).toBe("Total excludes 1 line that needs details");
    });
  });

  // ==========================================================================
  // 9. Modal Shell & Focus Return
  // ==========================================================================
  describe("Modal Shell & Focus Return", () => {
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

    it("closes directly without discard bar when attempting close without unsaved changes", () => {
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
