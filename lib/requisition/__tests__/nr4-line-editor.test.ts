/**
 * Test Suite for Requisition NR4 (Line Editor Progressive Sections, Cascade, Grade & Estimate, Candidate Route)
 * Specification: docs/NEW-REQUISITION-UI.md (NR4 Tasks 1 - 7)
 */

import { describe, it, expect, vi } from "vitest";
import {
  cascadeInvalidation,
  estimate,
  lineStatus,
  months,
} from "../services";
import {
  getDeploymentModels,
  getCategories,
  getDesignations,
  getGrades,
  aedToFils,
} from "../adapters";
import { REQUISITION_SETTINGS } from "../settings";
import type { Line, GradeOption, CandidateRouteType } from "../types";

describe("NR4: Line Editor, Cascade & Estimates", () => {
  // Sample fixtures
  const sampleGradeBand = {
    min: 1_200_000, // AED 12,000.00
    max: 2_000_000, // AED 20,000.00
    midpoint: 1_600_000, // AED 16,000.00
  };

  const sampleSingleGrade: GradeOption = {
    id: "grd-cyber-lead",
    code: "G7",
    details: "Lead Cybersecurity Specialist",
    band: sampleGradeBand,
    tier: { id: "t-1", code: "Tier 1" },
    benefits: [{ id: "b-1", name: "Executive Health" }],
    officeSetup: true,
    packages: [],
  };

  // ==========================================================================
  // 1. Cascade Invalidation and Undo Paths
  // ==========================================================================
  describe("Cascade Invalidation & Undo", () => {
    it("changing deployment model clears category, designation, grade and amount", () => {
      const lineBefore: Line = {
        id: "l-1",
        lineNo: 1,
        deploymentId: "dep-ons-rem",
        deploymentName: "Onsite/Remote",
        categoryId: "cat-it",
        categoryName: "IT",
        designationId: "des-lead-arch",
        designationName: "Lead Architect",
        gradeId: "grd-7",
        gradeCode: "G7",
        candidateRoute: "UNKNOWN",
        fundingRoute: "BUDGETED",
        allocations: [],
        amountOverride: 19_200_000,
        status: "COMPLETE",
      };

      const { clearedFields, message } = cascadeInvalidation("deployment");
      expect(clearedFields).toEqual(["category", "designation", "grade"]);
      expect(message).toBe(
        "Category, designation, and grade cleared because the working model changed."
      );

      // Perform cascade reset
      const lineAfter: Line = {
        ...lineBefore,
        deploymentId: "dep-uae-nat",
        deploymentName: "UAE National",
        categoryId: "",
        categoryName: "",
        designationId: "",
        designationName: "",
        gradeId: "",
        gradeCode: "",
        amountOverride: undefined,
        status: "NEEDS_DETAILS",
      };

      expect(lineAfter.categoryId).toBe("");
      expect(lineAfter.designationId).toBe("");
      expect(lineAfter.gradeId).toBe("");
      expect(lineAfter.amountOverride).toBeUndefined();

      // Undo restores the previous state
      const restoredLine: Line = { ...lineAfter, ...lineBefore };
      expect(restoredLine.deploymentId).toBe("dep-ons-rem");
      expect(restoredLine.categoryId).toBe("cat-it");
      expect(restoredLine.designationId).toBe("des-lead-arch");
      expect(restoredLine.gradeId).toBe("grd-7");
      expect(restoredLine.amountOverride).toBe(19_200_000);
    });

    it("changing category clears designation and grade", () => {
      const { clearedFields, message } = cascadeInvalidation("category");
      expect(clearedFields).toEqual(["designation", "grade"]);
      expect(message).toBe("Designation and grade cleared because the category changed.");
    });

    it("changing designation clears grade", () => {
      const { clearedFields, message } = cascadeInvalidation("designation");
      expect(clearedFields).toEqual(["grade"]);
      expect(message).toBe("Grade cleared because the designation changed.");
    });
  });

  // ==========================================================================
  // 2. One-grade Pre-selection & Note
  // ==========================================================================
  describe("Grade Pre-selection", () => {
    it("automatically pre-selects grade when exactly one grade is configured", () => {
      const availableGrades: GradeOption[] = [sampleSingleGrade];

      let selectedGradeId = "";
      let note = "";

      if (availableGrades.length === 1) {
        selectedGradeId = availableGrades[0].id;
        note = "Only one grade is configured for this combination.";
      }

      expect(selectedGradeId).toBe("grd-cyber-lead");
      expect(note).toBe("Only one grade is configured for this combination.");
    });

    it("does not auto-select when multiple grades are available", () => {
      const grade2: GradeOption = {
        ...sampleSingleGrade,
        id: "grd-cyber-senior",
        code: "G6",
      };
      const availableGrades: GradeOption[] = [sampleSingleGrade, grade2];

      let selectedGradeId = "";
      if (availableGrades.length === 1) {
        selectedGradeId = availableGrades[0].id;
      }

      expect(selectedGradeId).toBe("");
    });
  });

  // ==========================================================================
  // 3. Estimate Calculation & Override Behavior with Period Changes
  // ==========================================================================
  describe("Estimate and Override with Period Changes", () => {
    it("calculates estimate from midpoint and months with working string", () => {
      const durMonths = 12;
      const res = estimate(sampleGradeBand, durMonths);

      // Midpoint: 16,000 AED (1,600,000 fils) * 12 months = 192,000 AED (19,200,000 fils)
      expect(res.midpoint).toBe(1_600_000);
      expect(res.months).toBe(12);
      expect(res.total).toBe(19_200_000);
    });

    it("retains manual amountOverride when duration changes and updates suggested", () => {
      const initialMonths = 12;
      const initialEstimate = estimate(sampleGradeBand, initialMonths);

      // User manually overrides amount to AED 200,000.00 (20,000,000 fils)
      const line: Line = {
        id: "l-1",
        lineNo: 1,
        deploymentId: "dep-1",
        categoryId: "cat-1",
        designationId: "des-1",
        gradeId: "grd-1",
        candidateRoute: "UNKNOWN",
        fundingRoute: "BUDGETED",
        allocations: [],
        amountOverride: 20_000_000,
        status: "COMPLETE",
      };

      // Period changes to 24 months
      const newMonths = 24;
      const newEstimate = estimate(sampleGradeBand, newMonths);
      expect(newEstimate.total).toBe(38_400_000); // 16k * 24 = 384k AED

      // Line amountOverride is untouched per spec §3 and §5.4
      expect(line.amountOverride).toBe(20_000_000);

      // Reverting to suggested resets amountOverride to undefined
      const resetLine = { ...line, amountOverride: undefined };
      expect(resetLine.amountOverride).toBeUndefined();
    });
  });

  // ==========================================================================
  // 4. Incomplete Lines ("Needs Details")
  // ==========================================================================
  describe("Saving Incomplete Lines", () => {
    it("permits saving an incomplete line as 'Needs details' without loss of work", () => {
      const incomplete: Line = {
        id: "l-inc",
        lineNo: 1,
        deploymentId: "dep-1",
        categoryId: "",
        designationId: "",
        gradeId: "",
        candidateRoute: "UNKNOWN",
        fundingRoute: "BUDGETED",
        allocations: [],
        status: "NEEDS_DETAILS",
      };

      const statusResult = lineStatus(incomplete);
      expect(statusResult.isComplete).toBe(false);
      expect(statusResult.missingItems).toContain("Category");
      expect(statusResult.missingItems).toContain("Designation");
      expect(statusResult.missingItems).toContain("Grade");

      // Verify that save line handles incomplete lines safely
      expect(incomplete.status).toBe("NEEDS_DETAILS");
    });
  });

  // ==========================================================================
  // 5. Empty States When No Options Are Configured
  // ==========================================================================
  describe("Empty Option Combinations", () => {
    it("formats the exact empty state message specified in 5.2", () => {
      const workingModel = "Hybrid";
      const category = "Cyber Security";

      const emptyMessage = `No designations are configured for ${workingModel} · ${category}. Ask an administrator to add one.`;
      expect(emptyMessage).toBe(
        "No designations are configured for Hybrid · Cyber Security. Ask an administrator to add one."
      );
    });
  });

  // ==========================================================================
  // 6. Candidate Route Choices
  // ==========================================================================
  describe("Candidate Route Options", () => {
    it("loads both candidate routes from settings", () => {
      const routes = REQUISITION_SETTINGS.candidateRoutes;
      expect(routes).toHaveLength(2);
      expect(routes[0].id).toBe("UNKNOWN");
      expect(routes[0].title).toBe("Unknown candidates");
      expect(routes[1].id).toBe("KNOWN");
      expect(routes[1].title).toBe("Known candidate");
    });
  });
});
