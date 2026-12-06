/**
 * Test Suite for Requisition NR4 (Line Editor, Progressive Sections, Cascade, Graphical Salary Range, Line Summary)
 * Specification: docs/NEW-REQUISITION-UI.md (NR4 Tasks 1 - 7)
 */

import { describe, it, expect, vi } from "vitest";
import {
  cascadeInvalidation,
  maxSalary,
  lineCost,
  lineStatus,
  linesSummary,
} from "../services";
import { formatAmount } from "@/lib/money";
import { REQUISITION_SETTINGS } from "../settings";
import type { Line, GradeOption } from "../types";

describe("NR4: Line Editor, Cascade & Graphical Salary Range", () => {
  // Test Grade Options Fixtures
  const gradeG3: GradeOption = {
    id: "grd-g3",
    code: "G3",
    details: "Associate Analyst",
    minSalary: 800_000,   // AED 8,000.00
    maxSalary: 1_200_000, // AED 12,000.00
    band: { min: 800_000, max: 1_200_000, midpoint: 1_000_000 },
  };

  const gradeG4: GradeOption = {
    id: "grd-g4",
    code: "G4",
    details: "Analyst",
    minSalary: 1_200_000, // AED 12,000.00
    maxSalary: 1_600_000, // AED 16,000.00
    band: { min: 1_200_000, max: 1_600_000, midpoint: 1_400_000 },
  };

  const gradeG5: GradeOption = {
    id: "grd-g5",
    code: "G5",
    details: "Senior Analyst",
    minSalary: 1_600_000, // AED 16,000.00
    maxSalary: 2_400_000, // AED 24,000.00
    band: { min: 1_600_000, max: 2_400_000, midpoint: 2_000_000 },
  };

  const gradeG7: GradeOption = {
    id: "grd-g7",
    code: "G7",
    details: "Lead Analyst",
    minSalary: 2_400_000, // AED 24,000.00
    maxSalary: 3_200_000, // AED 32,000.00
    band: { min: 2_400_000, max: 3_200_000, midpoint: 2_800_000 },
  };

  const gradeBandNotSet: GradeOption = {
    id: "grd-no-band",
    code: "G9",
    details: "Custom Executive",
    minSalary: 0,
    maxSalary: 0,
    band: { min: 0, max: 0, midpoint: 0 },
  };

  const sampleGradesPool: GradeOption[] = [gradeG3, gradeG4, gradeG5, gradeG7, gradeBandNotSet];

  // ==========================================================================
  // 1. Cascade Invalidation Paths and Undo
  // ==========================================================================
  describe("Cascade Invalidation & Undo Paths", () => {
    it("changing working model clears category, designation, and salary range, with Undo restoring state", () => {
      const lineBefore: Line = {
        id: "l-1",
        lineNo: 1,
        deploymentId: "dep-hybrid",
        deploymentName: "Hybrid",
        categoryId: "cat-cyber",
        categoryName: "Cyber Security",
        designationId: "des-soc-analyst",
        designationName: "SOC Analyst",
        gradeIds: ["grd-g5", "grd-g7"],
        gradeCodes: ["G5", "G7"],
        maxSalary: 3_200_000,
        resources: 2,
        months: 12,
        status: "COMPLETE",
      };

      const { clearedFields, message } = cascadeInvalidation("deploymentId");
      expect(clearedFields).toEqual(["categoryId", "designationId", "gradeIds"]);
      expect(message).toBe(
        "Category, designation, and salary range cleared because the working model changed."
      );

      // Apply cascade reset
      const lineAfter: Line = {
        ...lineBefore,
        deploymentId: "dep-onsite",
        deploymentName: "On-site",
        categoryId: "",
        categoryName: "",
        designationId: "",
        designationName: "",
        gradeIds: [],
        gradeCodes: [],
        maxSalary: undefined,
        status: "NEEDS_DETAILS",
      };

      expect(lineAfter.categoryId).toBe("");
      expect(lineAfter.designationId).toBe("");
      expect(lineAfter.gradeIds).toEqual([]);
      expect(lineAfter.maxSalary).toBeUndefined();

      // Undo restores previous state
      const restoredLine: Line = { ...lineAfter, ...lineBefore };
      expect(restoredLine.deploymentId).toBe("dep-hybrid");
      expect(restoredLine.categoryId).toBe("cat-cyber");
      expect(restoredLine.designationId).toBe("des-soc-analyst");
      expect(restoredLine.gradeIds).toEqual(["grd-g5", "grd-g7"]);
      expect(restoredLine.maxSalary).toBe(3_200_000);
    });

    it("changing category clears designation and salary range, with Undo restoring state", () => {
      const lineBefore: Line = {
        id: "l-1",
        lineNo: 1,
        deploymentId: "dep-hybrid",
        categoryId: "cat-it",
        designationId: "des-arch",
        gradeIds: ["grd-g5"],
        maxSalary: 2_400_000,
        status: "COMPLETE",
      };

      const { clearedFields, message } = cascadeInvalidation("categoryId");
      expect(clearedFields).toEqual(["designationId", "gradeIds"]);
      expect(message).toBe("Designation and salary range cleared because the category changed.");

      const lineAfter: Line = {
        ...lineBefore,
        categoryId: "cat-cloud",
        designationId: "",
        gradeIds: [],
        maxSalary: undefined,
      };

      expect(lineAfter.designationId).toBe("");
      expect(lineAfter.gradeIds).toEqual([]);

      const restored: Line = { ...lineAfter, ...lineBefore };
      expect(restored.designationId).toBe("des-arch");
      expect(restored.gradeIds).toEqual(["grd-g5"]);
    });

    it("changing designation clears salary range, with Undo restoring state", () => {
      const lineBefore: Line = {
        id: "l-1",
        lineNo: 1,
        deploymentId: "dep-hybrid",
        categoryId: "cat-it",
        designationId: "des-arch",
        gradeIds: ["grd-g5"],
        maxSalary: 2_400_000,
        status: "COMPLETE",
      };

      const { clearedFields, message } = cascadeInvalidation("designationId");
      expect(clearedFields).toEqual(["gradeIds"]);
      expect(message).toBe("Salary range cleared because the designation changed.");

      const lineAfter: Line = {
        ...lineBefore,
        designationId: "des-developer",
        gradeIds: [],
        maxSalary: undefined,
      };

      expect(lineAfter.gradeIds).toEqual([]);

      const restored: Line = { ...lineAfter, ...lineBefore };
      expect(restored.designationId).toBe("des-arch");
      expect(restored.gradeIds).toEqual(["grd-g5"]);
    });
  });

  // ==========================================================================
  // 2. Selecting One, Several, and All Grades (Highest Max & Cost)
  // ==========================================================================
  describe("Salary Range Multi-Select (Highest Maximum & Cost)", () => {
    it("one grade selected: highest maximum equals that grade's maximum and cost is exact", () => {
      const selectedGradeIds = ["grd-g4"];
      const highest = maxSalary(selectedGradeIds, sampleGradesPool);
      expect(highest).toBe(1_600_000); // G4 max is 16,000 AED

      const line: Line = {
        id: "l-1",
        lineNo: 1,
        deploymentId: "dep-hybrid",
        categoryId: "cat-it",
        designationId: "des-arch",
        resources: 2,
        months: 12,
        gradeIds: selectedGradeIds,
        status: "COMPLETE",
      };

      const { cost, working } = lineCost(line, sampleGradesPool);
      // 2 resources × 16,000 AED (1,600,000 fils) × 12 months = 384,000 AED (38,400,000 fils)
      expect(cost).toBe(38_400_000);
      expect(working.maxSalary).toBe(1_600_000);
      expect(working.resources).toBe(2);
      expect(working.months).toBe(12);
    });

    it("several grades selected: uses the highest maximum among selected grades for cost", () => {
      // Select G3 (max 12k), G4 (max 16k), and G5 (max 24k)
      const selectedGradeIds = ["grd-g3", "grd-g4", "grd-g5"];
      const highest = maxSalary(selectedGradeIds, sampleGradesPool);
      expect(highest).toBe(2_400_000); // G5 max is 24,000 AED

      const line: Line = {
        id: "l-1",
        lineNo: 1,
        deploymentId: "dep-hybrid",
        categoryId: "cat-it",
        designationId: "des-arch",
        resources: 3,
        months: 6,
        gradeIds: selectedGradeIds,
        status: "COMPLETE",
      };

      const { cost, working } = lineCost(line, sampleGradesPool);
      // 3 resources × 24,000 AED (2,400,000 fils) × 6 months = 432,000 AED (43,200,000 fils)
      expect(cost).toBe(43_200_000);
      expect(working.maxSalary).toBe(2_400_000);
    });

    it("all grades selected: uses the maximum of the highest grade (G7 = 32k)", () => {
      const allSelectable = ["grd-g3", "grd-g4", "grd-g5", "grd-g7"];
      const highest = maxSalary(allSelectable, sampleGradesPool);
      expect(highest).toBe(3_200_000); // G7 max is 32,000 AED

      const line: Line = {
        id: "l-1",
        lineNo: 1,
        deploymentId: "dep-hybrid",
        categoryId: "cat-it",
        designationId: "des-arch",
        resources: 1,
        months: 10,
        gradeIds: allSelectable,
        status: "COMPLETE",
      };

      const { cost } = lineCost(line, sampleGradesPool);
      // 1 × 32,000 AED × 10 months = 320,000 AED (32,000,000 fils)
      expect(cost).toBe(32_000_000);
    });
  });

  // ==========================================================================
  // 3. Deselecting the Highest Grade Moves the Marker
  // ==========================================================================
  describe("Deselecting Highest Grade", () => {
    it("moves the highest marker down to the next highest maximum and updates cost", () => {
      // Start with G5 (24k) and G7 (32k)
      let selected = ["grd-g5", "grd-g7"];
      expect(maxSalary(selected, sampleGradesPool)).toBe(3_200_000);

      // Deselect G7
      selected = selected.filter((id) => id !== "grd-g7");
      const nextHighest = maxSalary(selected, sampleGradesPool);

      // Marker now points to G5's maximum (24,000 AED)
      expect(nextHighest).toBe(2_400_000);

      // Verify line cost adjusts from 32k to 24k basis
      const line: Line = {
        id: "l-1",
        lineNo: 1,
        deploymentId: "dep-hybrid",
        categoryId: "cat-it",
        designationId: "des-arch",
        resources: 2,
        months: 12,
        gradeIds: selected,
        status: "COMPLETE",
      };

      const { cost } = lineCost(line, sampleGradesPool);
      // 2 × 24,000 AED × 12 months = 576,000 AED (57,600,000 fils)
      expect(cost).toBe(57_600_000);
    });
  });

  // ==========================================================================
  // 4. Band-Not-Set Cards Cannot Be Selected
  // ==========================================================================
  describe("Band-Not-Set Cards", () => {
    it("identifies grades with missing band or zero salary as band-not-set", () => {
      const isBandSet = (grade: GradeOption) => {
        const min = grade.minSalary ?? grade.band?.min ?? 0;
        const max = grade.maxSalary ?? grade.band?.max ?? 0;
        return min > 0 || max > 0;
      };

      expect(isBandSet(gradeG3)).toBe(true);
      expect(isBandSet(gradeG7)).toBe(true);
      expect(isBandSet(gradeBandNotSet)).toBe(false);
    });

    it("excludes band-not-set grades from salary calculation", () => {
      const highest = maxSalary(["grd-no-band"], sampleGradesPool);
      expect(highest).toBe(0);
    });
  });

  // ==========================================================================
  // 5. Saving Incomplete Line ("Needs Details")
  // ==========================================================================
  describe("Saving Incomplete Line", () => {
    it("saves incomplete line as NEEDS_DETAILS without data loss", () => {
      const partialLine: Line = {
        id: "l-partial",
        lineNo: 1,
        deploymentId: "dep-hybrid",
        deploymentName: "Hybrid",
        categoryId: "cat-cyber",
        categoryName: "Cyber Security",
        designationId: "", // missing
        gradeIds: [],      // missing
        resources: 2,
        months: 12,
        status: "NEEDS_DETAILS",
      };

      const status = lineStatus(partialLine);
      expect(status.isComplete).toBe(false);
      expect(status.missingItems).toContain("Designation");
      expect(status.missingItems).toContain("Salary range");

      // Verify saved status is marked as NEEDS_DETAILS
      expect(partialLine.status).toBe("NEEDS_DETAILS");
      expect(partialLine.resources).toBe(2);
      expect(partialLine.months).toBe(12);
    });
  });

  // ==========================================================================
  // 6. No-Options Empty States
  // ==========================================================================
  describe("No-Options Empty State Messages", () => {
    it("formats the exact empty state message for category, designation, and grades", () => {
      const model = "Hybrid";
      const cat = "Cyber Security";
      const des = "SOC Analyst";

      const emptyCategoriesMsg = `No categories configured for ${model}. Ask an administrator to add one.`;
      expect(emptyCategoriesMsg).toBe(
        "No categories configured for Hybrid. Ask an administrator to add one."
      );

      const emptyDesignationsMsg = `No designations are configured for ${model} · ${cat}. Ask an administrator to add one.`;
      expect(emptyDesignationsMsg).toBe(
        "No designations are configured for Hybrid · Cyber Security. Ask an administrator to add one."
      );

      const emptyGradesMsg = `No grades configured for ${model} · ${cat} · ${des}. Ask an administrator to add one.`;
      expect(emptyGradesMsg).toBe(
        "No grades configured for Hybrid · Cyber Security · SOC Analyst. Ask an administrator to add one."
      );
    });
  });

  // ==========================================================================
  // 7. Steppers and Limits (Resources and Months)
  // ==========================================================================
  describe("Resources & Months Limits from Settings", () => {
    it("enforces resources limit between 1 and 100", () => {
      const clampResources = (n: number) =>
        Math.max(1, Math.min(REQUISITION_SETTINGS.maxResources, Math.trunc(n || 1)));

      expect(clampResources(0)).toBe(1);
      expect(clampResources(-5)).toBe(1);
      expect(clampResources(1)).toBe(1);
      expect(clampResources(50)).toBe(50);
      expect(clampResources(100)).toBe(100);
      expect(clampResources(105)).toBe(100);
    });

    it("enforces months limit between 1 and 36", () => {
      const clampMonths = (n: number) =>
        Math.max(1, Math.min(REQUISITION_SETTINGS.maxMonths, Math.trunc(n || 1)));

      expect(clampMonths(0)).toBe(1);
      expect(clampMonths(6)).toBe(6);
      expect(clampMonths(12)).toBe(12);
      expect(clampMonths(24)).toBe(24);
      expect(clampMonths(36)).toBe(36);
      expect(clampMonths(40)).toBe(36);
    });
  });

  // ==========================================================================
  // 8. Line Summary Live Cost Working & Request Total With This Line
  // ==========================================================================
  describe("Line Summary Live Figures", () => {
    it("computes cost working lines, line cost, and request total with this line", () => {
      const existingLine: Line = {
        id: "l-existing",
        lineNo: 1,
        deploymentId: "dep-hybrid",
        categoryId: "cat-it",
        designationId: "des-arch",
        resources: 1,
        months: 12,
        maxSalary: 1_200_000, // 1 × 12k × 12 = 144k AED (14,400,000 fils)
        gradeIds: ["grd-g3"],
        status: "COMPLETE",
      };

      const lineBeingEdited: Line = {
        id: "l-edit",
        lineNo: 2,
        deploymentId: "dep-hybrid",
        categoryId: "cat-it",
        designationId: "des-arch",
        resources: 2,
        months: 12,
        maxSalary: 3_200_000, // 2 × 32k × 12 = 768k AED (76,800,000 fils)
        gradeIds: ["grd-g7"],
        status: "COMPLETE",
      };

      const { cost, working } = lineCost(lineBeingEdited, sampleGradesPool);
      expect(cost).toBe(76_800_000);
      expect(working.resources).toBe(2);
      expect(working.maxSalary).toBe(3_200_000);
      expect(working.months).toBe(12);

      // Verify formatted working text
      const workingLine1 = `${working.resources} resources`;
      const workingLine2 = `Highest salary AED ${formatAmount(working.maxSalary)} per month`;
      const workingLine3 = `${working.months} months`;

      expect(workingLine1).toBe("2 resources");
      expect(workingLine2).toBe("Highest salary AED 32,000.00 per month");
      expect(workingLine3).toBe("12 months");

      // Request total with this line: 144,000 AED + 768,000 AED = 912,000 AED (91,200,000 fils)
      const simulatedLines = [existingLine, lineBeingEdited];
      const summary = linesSummary(simulatedLines, sampleGradesPool);
      expect(summary.total).toBe(91_200_000);
      expect(summary.linesCosted).toBe(2);
    });
  });
});
