/**
 * Test Suite for Requisition NR1 (Model, Adapters, Services, Repository)
 * Specification: docs/NEW-REQUISITION-UI.md (NR1 Task 6)
 */

import { describe, it, expect, beforeEach } from "vitest";
import {
  estimate,
  months,
  allocationSummary,
  budgetPreview,
  lineStatus,
  requestReadiness,
  cascadeInvalidation,
  maxSalary,
  maxSalaryGrade,
  lineCost,
  requestSummary,
} from "../services";
import { LocalDraftRepository, generateDraftNumber } from "../repository";
import { aedToFils } from "../adapters";
import { REQUISITION_SETTINGS } from "../settings";
import type { Line, Request, BudgetLineOption, GradeOption } from "../types";

describe("NR1: Services, Model & Adapters", () => {
  // ==========================================================================
  // 1. estimate(gradeBand, months)
  // ==========================================================================
  describe("estimate(gradeBand, months)", () => {
    it("calculates estimate from grade band midpoint and months exact to fils", () => {
      // Band: 12,000 AED to 20,000 AED -> Midpoint: 16,000 AED (1,600,000 fils)
      const band = { min: 1_200_000, max: 2_000_000 };
      const res = estimate(band, 12);

      expect(res.midpoint).toBe(1_600_000);
      expect(res.months).toBe(12);
      expect(res.total).toBe(19_200_000); // AED 192,000.00
    });

    it("respects explicit midpoint when provided in gradeBand", () => {
      const band = { min: 1_000_000, max: 3_000_000, midpoint: 2_200_000 };
      const res = estimate(band, 6);

      expect(res.midpoint).toBe(2_200_000);
      expect(res.months).toBe(6);
      expect(res.total).toBe(13_200_000);
    });

    it("handles 0 or negative months safely without NaN", () => {
      const band = { min: 500_000, max: 1_000_000 };
      expect(estimate(band, 0).total).toBe(0);
      expect(estimate(band, -3).total).toBe(0);
    });
  });

  // ==========================================================================
  // 2. months(start, end)
  // ==========================================================================
  describe("months(start, end)", () => {
    it("calculates exact 12 months for standard 1-year engagement", () => {
      const res = months("2026-09-01", "2027-09-01");
      expect(res.totalMonths).toBe(12);
      expect(res.remainingDays).toBe(0);
      expect(res.formatted).toBe("12 months");
    });

    it("calculates full months and remaining days as '12 months 5 days'", () => {
      const res = months("2026-09-01", "2027-09-06");
      expect(res.totalMonths).toBe(12);
      expect(res.remainingDays).toBe(5);
      expect(res.formatted).toBe("12 months 5 days");
    });

    it("handles leap year (2024) correctly across February", () => {
      // 2024 is a leap year (Feb 29 exists)
      const res = months("2024-02-01", "2024-03-01");
      expect(res.totalMonths).toBe(1);
      expect(res.remainingDays).toBe(0);
      expect(res.formatted).toBe("1 month");
    });

    it("handles month-end alignment (Jan 31 to Feb 28/29)", () => {
      // Non-leap year 2023: Jan 31 to Feb 28
      const res2023 = months("2023-01-31", "2023-02-28");
      expect(res2023.totalMonths).toBe(1);

      // Leap year 2024: Jan 31 to Feb 29
      const res2024 = months("2024-01-31", "2024-02-29");
      expect(res2024.totalMonths).toBe(1);
    });

    it("returns 0 months when end is before or equal to start", () => {
      expect(months("2026-05-01", "2026-05-01").totalMonths).toBe(0);
      expect(months("2026-05-01", "2026-04-01").totalMonths).toBe(0);
    });
  });

  // ==========================================================================
  // 3. allocationSummary(line)
  // ==========================================================================
  describe("allocationSummary(line)", () => {
    it("reports balanced when allocations equal the line amount", () => {
      const line: Line = {
        id: "line-1",
        lineNo: 1,
        deploymentId: "dep-1",
        categoryId: "cat-1",
        designationId: "des-1",
        gradeId: "grd-1",
        candidateRoute: "UNKNOWN",
        fundingRoute: "BUDGETED",
        amountOverride: 100_000,
        allocations: [{ budgetLineId: "bgt-1", amount: 100_000 }],
        status: "COMPLETE",
      };

      const res = allocationSummary(line);
      expect(res.lineAmount).toBe(100_000);
      expect(res.allocated).toBe(100_000);
      expect(res.remaining).toBe(0);
      expect(res.isBalanced).toBe(true);
    });

    it("reports unbalanced when allocations fall short", () => {
      const line: Line = {
        id: "line-1",
        lineNo: 1,
        deploymentId: "dep-1",
        categoryId: "cat-1",
        designationId: "des-1",
        gradeId: "grd-1",
        candidateRoute: "UNKNOWN",
        fundingRoute: "BUDGETED",
        amountOverride: 150_000,
        allocations: [{ budgetLineId: "bgt-1", amount: 100_000 }],
        status: "NEEDS_DETAILS",
      };

      const res = allocationSummary(line);
      expect(res.remaining).toBe(50_000);
      expect(res.isBalanced).toBe(false);
    });

    it("reports balanced for UNBUDGETED lines without requiring allocations", () => {
      const line: Line = {
        id: "line-1",
        lineNo: 1,
        deploymentId: "dep-1",
        categoryId: "cat-1",
        designationId: "des-1",
        gradeId: "grd-1",
        candidateRoute: "KNOWN",
        fundingRoute: "UNBUDGETED",
        allocations: [],
        status: "COMPLETE",
      };

      const res = allocationSummary(line);
      expect(res.isBalanced).toBe(true);
    });
  });

  // ==========================================================================
  // 4. budgetPreview(line)
  // ==========================================================================
  describe("budgetPreview(line)", () => {
    const mockBudgetLines: BudgetLineOption[] = [
      {
        id: "bgt-1",
        code: "CS-01",
        name: "Cybersecurity Services",
        departmentId: "dept-1",
        fiscalYear: 2026,
        budget: 100_000_000,
        reserved: 10_000_000,
        locked: 10_000_000,
        consumed: 20_000_000,
        available: 60_000_000, // 600,000 AED available
        isOpen: true,
      },
    ];

    it("evaluates within available budget correctly", () => {
      const line: Line = {
        id: "line-1",
        lineNo: 1,
        deploymentId: "dep-1",
        categoryId: "cat-1",
        designationId: "des-1",
        gradeId: "grd-1",
        candidateRoute: "UNKNOWN",
        fundingRoute: "BUDGETED",
        allocations: [{ budgetLineId: "bgt-1", amount: 20_000_000 }],
        status: "COMPLETE",
      };

      const res = budgetPreview(line, mockBudgetLines);
      expect(res.over).toBe(false);
      expect(res.overBy).toBe(0);
      expect(res.thisLine).toBe(20_000_000);
      expect(res.available).toBe(60_000_000);
    });

    it("flags over-budget with strictly positive shortfall and never blocks", () => {
      const line: Line = {
        id: "line-1",
        lineNo: 1,
        deploymentId: "dep-1",
        categoryId: "cat-1",
        designationId: "des-1",
        gradeId: "grd-1",
        candidateRoute: "UNKNOWN",
        fundingRoute: "BUDGETED",
        allocations: [{ budgetLineId: "bgt-1", amount: 75_000_000 }], // 75M allocated against 60M available
        status: "COMPLETE",
      };

      const res = budgetPreview(line, mockBudgetLines);
      expect(res.over).toBe(true);
      expect(res.overBy).toBe(15_000_000); // 150,000.00 AED shortfall (strictly positive)
    });
  });

  // ==========================================================================
  // 5. lineStatus(line)
  // ==========================================================================
  describe("lineStatus(line)", () => {
    it("names missing items when line is incomplete", () => {
      const line: Line = {
        id: "line-1",
        lineNo: 1,
        deploymentId: "",
        categoryId: "",
        designationId: "",
        gradeId: "",
        candidateRoute: "UNKNOWN",
        fundingRoute: "BUDGETED",
        allocations: [],
        status: "NEEDS_DETAILS",
      };

      const res = lineStatus(line);
      expect(res.isComplete).toBe(false);
      expect(res.missingItems).toContain("Working model");
      expect(res.missingItems).toContain("Category");
      expect(res.missingItems).toContain("Designation");
      expect(res.missingItems).toContain("Grade");
      expect(res.missingItems).toContain("Budget allocation");
    });

    it("confirms complete when all required attributes are chosen and balanced", () => {
      const line: Line = {
        id: "line-1",
        lineNo: 1,
        deploymentId: "dep-1",
        categoryId: "cat-1",
        designationId: "des-1",
        gradeId: "grd-1",
        candidateRoute: "KNOWN",
        fundingRoute: "UNBUDGETED",
        allocations: [],
        status: "COMPLETE",
      };

      const res = lineStatus(line);
      expect(res.isComplete).toBe(true);
      expect(res.missingItems).toHaveLength(0);
    });
  });

  // ==========================================================================
  // 6. requestReadiness(request)
  // ==========================================================================
  describe("requestReadiness(request)", () => {
    it("flags issues on step 1 for invalid title and short justification", () => {
      const req: Request = {
        id: "req-1",
        number: "REQ-2026-0001",
        title: "Hi", // < 3 chars
        engagementStart: "2026-09-01",
        engagementEnd: "2027-09-01",
        justification: "Too short", // < 30 chars
        lines: [],
        version: 1,
        updatedAt: new Date().toISOString(),
        status: "DRAFT",
      };

      const res = requestReadiness(req);
      expect(res.isReady).toBe(false);
      expect(res.issues.some((i) => i.field === "title")).toBe(true);
      expect(res.issues.some((i) => i.field === "justification")).toBe(true);
      expect(res.issues.some((i) => i.step === 2)).toBe(true); // 0 lines
    });

    it("validates full readiness when all steps and lines are complete", () => {
      const req: Request = {
        id: "req-1",
        number: "REQ-2026-0001",
        title: "Senior Security Team Expansion",
        engagementStart: "2026-09-01",
        engagementEnd: "2027-09-01",
        justification: "Specialized cloud security engineers needed for the government hybrid cloud transformation initiative.",
        lines: [
          {
            id: "line-1",
            lineNo: 1,
            deploymentId: "dep-1",
            categoryId: "cat-1",
            designationId: "des-1",
            gradeId: "grd-1",
            candidateRoute: "UNKNOWN",
            fundingRoute: "UNBUDGETED",
            allocations: [],
            status: "COMPLETE",
          },
        ],
        version: 1,
        updatedAt: new Date().toISOString(),
        status: "DRAFT",
      };

      const res = requestReadiness(req);
      expect(res.isReady).toBe(true);
      expect(res.issues).toHaveLength(0);
      expect(res.readyItems).toContain("Request details complete");
      expect(res.readyItems).toContain("All 1 lines complete");
    });
  });

  // ==========================================================================
  // 7. cascadeInvalidation
  // ==========================================================================
  describe("cascadeInvalidation", () => {
    it("clears category, designation, and grade when deployment changes", () => {
      const res = cascadeInvalidation("deployment");
      expect(res.clearedFields).toEqual(["category", "designation", "grade"]);
      expect(res.message).toContain("working model");
    });

    it("clears designation and grade when category changes", () => {
      const res = cascadeInvalidation("category");
      expect(res.clearedFields).toEqual(["designation", "grade"]);
      expect(res.message).toContain("category");
    });

    it("clears grade when designation changes", () => {
      const res = cascadeInvalidation("designation");
      expect(res.clearedFields).toEqual(["grade"]);
      expect(res.message).toContain("designation");
    });

    it("clears v2 fields when deploymentId, categoryId, or designationId changes", () => {
      const resDep = cascadeInvalidation("deploymentId");
      expect(resDep.clearedFields).toEqual(["categoryId", "designationId", "gradeIds"]);
      expect(resDep.message).toContain("working model");

      const resCat = cascadeInvalidation("categoryId");
      expect(resCat.clearedFields).toEqual(["designationId", "gradeIds"]);
      expect(resCat.message).toContain("category");

      const resDes = cascadeInvalidation("designationId");
      expect(resDes.clearedFields).toEqual(["gradeIds"]);
      expect(resDes.message).toContain("designation");
    });
  });

  // ==========================================================================
  // 8. maxSalary & maxSalaryGrade (one, several, and no-band grades)
  // ==========================================================================
  describe("maxSalary & maxSalaryGrade", () => {
    const gradesPool: GradeOption[] = [
      {
        id: "g3",
        code: "G3",
        minSalary: 1_200_000, // 12,000 AED
        maxSalary: 2_000_000, // 20,000 AED
        band: { min: 1_200_000, max: 2_000_000, midpoint: 1_600_000 },
      },
      {
        id: "g4",
        code: "G4",
        minSalary: 1_800_000, // 18,000 AED
        maxSalary: 2_500_000, // 25,000 AED
        band: { min: 1_800_000, max: 2_500_000, midpoint: 2_150_000 },
      },
      {
        id: "g5",
        code: "G5",
        minSalary: 2_200_000, // 22,000 AED
        maxSalary: 3_200_000, // 32,000 AED
        band: { min: 2_200_000, max: 3_200_000, midpoint: 2_700_000 },
      },
      {
        id: "g-noband",
        code: "G-NOBAND",
        minSalary: 0,
        maxSalary: 0,
        band: { min: 0, max: 0, midpoint: 0 },
      },
    ];

    it("returns the exact max salary for a single grade selection", () => {
      expect(maxSalary(["g3"], gradesPool)).toBe(2_000_000);
      const res = maxSalaryGrade(["g3"], gradesPool);
      expect(res.maxSalary).toBe(2_000_000);
      expect(res.maxSalaryGradeId).toBe("g3");
    });

    it("returns the highest max salary among several selected grades", () => {
      // User selects G3 (max 20k), G4 (max 25k), and G5 (max 32k)
      expect(maxSalary(["g3", "g4", "g5"], gradesPool)).toBe(3_200_000);
      const res = maxSalaryGrade(["g3", "g4", "g5"], gradesPool);
      expect(res.maxSalary).toBe(3_200_000);
      expect(res.maxSalaryGradeId).toBe("g5");
    });

    it("returns 0 and null ID when given no-band grades or empty list", () => {
      expect(maxSalary(["g-noband"], gradesPool)).toBe(0);
      expect(maxSalary([], gradesPool)).toBe(0);

      const resNoBand = maxSalaryGrade(["g-noband"], gradesPool);
      expect(resNoBand.maxSalary).toBe(0);
      expect(resNoBand.maxSalaryGradeId).toBeNull();

      const resEmpty = maxSalaryGrade([], gradesPool);
      expect(resEmpty.maxSalary).toBe(0);
      expect(resEmpty.maxSalaryGradeId).toBeNull();
    });
  });

  // ==========================================================================
  // 9. lineCost (resources × maxSalary × months with working and large figures)
  // ==========================================================================
  describe("lineCost", () => {
    const gradesPool: GradeOption[] = [
      {
        id: "g7",
        code: "G7",
        minSalary: 2_400_000,
        maxSalary: 3_200_000, // 32,000.00 AED
        band: { min: 2_400_000, max: 3_200_000, midpoint: 2_800_000 },
      },
      {
        id: "exec-1",
        code: "EX-1",
        minSalary: 4_000_000,
        maxSalary: 5_000_000, // 50,000.00 AED (5M fils)
        band: { min: 4_000_000, max: 5_000_000, midpoint: 4_500_000 },
      },
    ];

    it("calculates cost as resources × maxSalary × months and returns detailed working", () => {
      // 2 resources × AED 32,000 (3,200,000 fils) × 12 months = 76,800,000 fils (AED 768,000.00)
      const line: Line = {
        id: "l1",
        lineNo: 1,
        deploymentId: "dep-hybrid",
        resources: 2,
        categoryId: "cat-it",
        designationId: "des-analyst",
        gradeIds: ["g7"],
        months: 12,
        status: "COMPLETE",
      };

      const { cost, working } = lineCost(line, gradesPool);
      expect(cost).toBe(76_800_000);
      expect(working.resources).toBe(2);
      expect(working.maxSalary).toBe(3_200_000);
      expect(working.months).toBe(12);
      expect(working.cost).toBe(76_800_000);
    });

    it("handles maximum boundaries and large figures with zero float drift", () => {
      // 100 resources × 5,000,000 fils (50,000 AED) × 36 months = 18,000,000,000 fils (180,000,000 AED)
      const line: Line = {
        id: "l-max",
        lineNo: 1,
        deploymentId: "dep-onsite",
        resources: REQUISITION_SETTINGS.maxResources, // 100
        categoryId: "cat-leadership",
        designationId: "des-lead",
        gradeIds: ["exec-1"],
        months: REQUISITION_SETTINGS.maxMonths, // 36
        status: "COMPLETE",
      };

      const { cost, working } = lineCost(line, gradesPool);
      expect(cost).toBe(18_000_000_000);
      expect(working.cost).toBe(18_000_000_000);
      expect(Number.isSafeInteger(cost)).toBe(true);
    });
  });

  // ==========================================================================
  // 10. requestSummary (excluding incomplete lines, share per line)
  // ==========================================================================
  describe("requestSummary", () => {
    const gradesPool: GradeOption[] = [
      { id: "g1", code: "G1", minSalary: 1_000_000, maxSalary: 2_000_000, band: { min: 1_000_000, max: 2_000_000, midpoint: 1_500_000 } },
      { id: "g2", code: "G2", minSalary: 2_000_000, maxSalary: 4_000_000, band: { min: 2_000_000, max: 4_000_000, midpoint: 3_000_000 } },
      { id: "g3", code: "G3", minSalary: 3_000_000, maxSalary: 6_000_000, band: { min: 3_000_000, max: 6_000_000, midpoint: 4_500_000 } },
      { id: "g4", code: "G4", minSalary: 4_000_000, maxSalary: 8_000_000, band: { min: 4_000_000, max: 8_000_000, midpoint: 6_000_000 } },
      { id: "g5", code: "G5", minSalary: 5_000_000, maxSalary: 10_000_000, band: { min: 5_000_000, max: 10_000_000, midpoint: 7_500_000 } },
      { id: "g6", code: "G6", minSalary: 6_000_000, maxSalary: 12_000_000, band: { min: 6_000_000, max: 12_000_000, midpoint: 9_000_000 } },
    ];

    it("excludes incomplete lines from cost and highest line, but counts resources", () => {
      const req: Request = {
        id: "req-summary-1",
        code: "REQ-2026-0099",
        dateCreated: "2026-10-14",
        justification: "Expanding engineering staff for Q4 mission-critical delivery.",
        lines: [
          // Complete line 1: 2 resources × 2,000,000 fils × 12 months = 48,000,000 fils
          {
            id: "l1",
            lineNo: 1,
            deploymentId: "dep-1",
            resources: 2,
            categoryId: "cat-1",
            designationId: "des-1",
            gradeIds: ["g1"],
            months: 12,
            status: "COMPLETE",
          },
          // Complete line 2: 3 resources × 4,000,000 fils × 6 months = 72,000,000 fils
          {
            id: "l2",
            lineNo: 2,
            deploymentId: "dep-1",
            resources: 3,
            categoryId: "cat-1",
            designationId: "des-2",
            gradeIds: ["g2"],
            months: 6,
            status: "COMPLETE",
          },
          // Incomplete line 3: missing grade and months
          {
            id: "l3",
            lineNo: 3,
            deploymentId: "dep-1",
            resources: 4,
            categoryId: "cat-1",
            designationId: "des-3",
            gradeIds: [],
            months: 0,
            status: "NEEDS_DETAILS",
          },
        ],
        version: 1,
        updatedAt: new Date().toISOString(),
        status: "DRAFT",
      };

      const summary = requestSummary(req, gradesPool);
      expect(summary.linesCosted).toBe(2);
      expect(summary.linesExcluded).toBe(1);
      expect(summary.resources).toBe(9); // 2 + 3 + 4 = 9 total resources
      expect(summary.total).toBe(120_000_000); // 48M + 72M
      expect(summary.highestLine).toBe(72_000_000);
      expect(summary.sharePerLine).toHaveLength(2);
      expect(summary.sharePerLine[0].lineId).toBe("l2"); // 72M / 120M = 60%
      expect(summary.sharePerLine[0].sharePercentage).toBe(60);
      expect(summary.sharePerLine[1].lineId).toBe("l1"); // 48M / 120M = 40%
      expect(summary.sharePerLine[1].sharePercentage).toBe(40);
    });

    it("aggregates the 6th and subsequent lines into an 'Others' entry in sharePerLine", () => {
      const lines: Line[] = [1, 2, 3, 4, 5, 6].map((num) => ({
        id: `line-${num}`,
        lineNo: num,
        deploymentId: "dep-1",
        resources: 1,
        categoryId: "cat-1",
        designationId: `des-${num}`,
        gradeIds: [`g${num}`],
        months: 1,
        status: "COMPLETE",
      }));

      const req: Request = {
        id: "req-share-6",
        code: "REQ-2026-0088",
        dateCreated: "2026-10-14",
        justification: "Enterprise restructuring across six independent departments.",
        lines,
        version: 1,
        updatedAt: new Date().toISOString(),
        status: "DRAFT",
      };

      const summary = requestSummary(req, gradesPool);
      expect(summary.linesCosted).toBe(6);
      expect(summary.sharePerLine).toHaveLength(6); // 5 top lines + 1 Others
      expect(summary.sharePerLine[5].designationName).toBe("Others");
      expect(summary.sharePerLine[5].lineId).toBe("others");
    });
  });

  // ==========================================================================
  // 11. DraftRepository (Versions, Expiry, Discard of empty drafts)
  // ==========================================================================
  describe("LocalDraftRepository", () => {
    let repo: LocalDraftRepository;
    const testUserId = "test-user-omar";

    beforeEach(() => {
      repo = new LocalDraftRepository(60);
    });

    it("creates a draft with valid format and version 1", async () => {
      const draft = await repo.create({ title: "My Security Expansion" }, testUserId);
      expect(draft.id).toBeDefined();
      expect(draft.number).toMatch(/^REQ-\d{4}-\d{4}$/);
      expect(draft.code).toMatch(/^REQ-\d{4}-\d{4}$/);
      expect(draft.version).toBe(1);
      expect(draft.status).toBe("DRAFT");
    });

    it("increments version on save", async () => {
      const draft = await repo.create({ title: "Draft v1" }, testUserId);
      const saved = await repo.save({ ...draft, title: "Draft v2" }, testUserId);
      expect(saved.version).toBe(2);
      expect(saved.title).toBe("Draft v2");
    });

    it("throws version conflict error if saving an older version over a newer one", async () => {
      const draft = await repo.create({ title: "Initial" }, testUserId);
      // Another tab saves version 2
      await repo.save({ ...draft, title: "Tab B update" }, testUserId);

      // Tab A tries to save with stale version 1
      await expect(
        repo.save({ ...draft, title: "Stale Tab A update" }, testUserId)
      ).rejects.toThrow("VERSION_CONFLICT");
    });

    it("purges drafts older than 60 days upon reading", async () => {
      const repoShortRetention = new LocalDraftRepository(1); // 1 day retention
      const oldDraft = await repoShortRetention.create({ title: "Expired Draft" }, testUserId);

      // Artificially age the draft by 3 days
      const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
      await repoShortRetention.save({ ...oldDraft, updatedAt: threeDaysAgo }, testUserId);

      // Now create a fresh draft
      const freshDraft = await repoShortRetention.create({ title: "Fresh Draft" }, testUserId);

      const activeList = await repoShortRetention.list(testUserId);
      expect(activeList.some((d) => d.id === freshDraft.id)).toBe(true);
      expect(activeList.some((d) => d.id === oldDraft.id)).toBe(false);
    });

    it("discards empty drafts when discardIfEmpty is invoked on leave", async () => {
      const emptyDraft = await repo.create({}, testUserId);
      expect(await repo.get(emptyDraft.id, testUserId)).not.toBeNull();

      const discarded = await repo.discardIfEmpty(emptyDraft.id, testUserId);
      expect(discarded).toBe(true);
      expect(await repo.get(emptyDraft.id, testUserId)).toBeNull();
    });

    it("retains drafts that contain justification or lines when discardIfEmpty is called", async () => {
      const editedDraft = await repo.create(
        { justification: "We need specialized cybersecurity personnel." },
        testUserId
      );

      const discarded = await repo.discardIfEmpty(editedDraft.id, testUserId);
      expect(discarded).toBe(false);
      expect(await repo.get(editedDraft.id, testUserId)).not.toBeNull();
    });

    it("generates unique codes conforming to REQ-YYYY-NNNN format", () => {
      const code1 = generateDraftNumber([]);
      const code2 = generateDraftNumber([code1]);
      expect(code1).toMatch(/^REQ-\d{4}-\d{4}$/);
      expect(code2).toMatch(/^REQ-\d{4}-\d{4}$/);
      expect(code1).not.toBe(code2);
    });
  });

  // ==========================================================================
  // 12. Adapters money conversion
  // ==========================================================================
  describe("Adapters: aedToFils", () => {
    it("converts decimal AED values exactly into minor-unit fils without float error", () => {
      expect(aedToFils(14350)).toBe(1_435_000);
      expect(aedToFils(14350.55)).toBe(1_435_055);
      expect(aedToFils(0.01)).toBe(1);
      expect(aedToFils(0.07)).toBe(7);
      expect(aedToFils(0.29)).toBe(29);
      expect(aedToFils(19.99)).toBe(1999);
      expect(aedToFils(1_234_567.89)).toBe(123_456_789);
      expect(aedToFils(0)).toBe(0);
      expect(aedToFils(null)).toBe(0);
      expect(aedToFils(undefined)).toBe(0);
    });
  });
});
