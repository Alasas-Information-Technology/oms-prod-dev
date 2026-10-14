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
} from "../services";
import { LocalDraftRepository, generateDraftNumber } from "../repository";
import { aedToFils } from "../adapters";
import { REQUISITION_SETTINGS } from "../settings";
import type { Line, Request, BudgetLineOption } from "../types";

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
  });

  // ==========================================================================
  // 8. DraftRepository (Versions, Expiry, Storage)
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
  });

  // ==========================================================================
  // 9. Adapters money conversion
  // ==========================================================================
  describe("Adapters: aedToFils", () => {
    it("converts decimal AED values exactly into minor-unit fils", () => {
      expect(aedToFils(14350)).toBe(1_435_000);
      expect(aedToFils(14350.55)).toBe(1_435_055);
      expect(aedToFils(0)).toBe(0);
      expect(aedToFils(null)).toBe(0);
      expect(aedToFils(undefined)).toBe(0);
    });
  });
});
