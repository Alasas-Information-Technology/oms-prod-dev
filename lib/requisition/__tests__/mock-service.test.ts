import { describe, it, expect } from "vitest";
import {
  deriveRequestStatus,
  buildRoute,
  previewLine,
  canAct,
  positionsComplete,
  createPositionsOnHodApproval,
  DEFAULT_MOCK_BUDGET_LINES,
} from "../mock-service";
import {
  LineStatus,
  RequisitionPosition,
} from "@/components/oms/requests/foundation/requisition.types";

describe("lib/requisition/mock-service.ts", () => {
  // ==========================================================================
  // 1. deriveRequestStatus
  // ==========================================================================
  describe("deriveRequestStatus", () => {
    it("returns DRAFT when lines array is empty or all lines are DRAFT", () => {
      expect(deriveRequestStatus([])).toBe("DRAFT");
      expect(deriveRequestStatus([{ status: "DRAFT" }])).toBe("DRAFT");
      expect(deriveRequestStatus([{ status: "DRAFT" }, { status: "DRAFT" }])).toBe("DRAFT");
    });

    it("returns IN_PROGRESS when at least one line is in progress", () => {
      expect(deriveRequestStatus([{ status: "PENDING_LM" }])).toBe("IN_PROGRESS");
      expect(deriveRequestStatus([{ status: "DRAFT" }, { status: "PENDING_HOD" }])).toBe("IN_PROGRESS");
      expect(deriveRequestStatus([{ status: "DEPT_APPROVED" }, { status: "HR_APPROVED" }])).toBe("IN_PROGRESS");
    });

    it("returns COMPLETED when all lines are terminal and at least one is HR_APPROVED", () => {
      expect(deriveRequestStatus([{ status: "HR_APPROVED" }])).toBe("COMPLETED");
      expect(
        deriveRequestStatus([
          { status: "HR_APPROVED" },
          { status: "DECLINED" },
        ])
      ).toBe("COMPLETED");
      expect(
        deriveRequestStatus([
          { status: "HR_APPROVED" },
          { status: "WITHDRAWN" },
        ])
      ).toBe("COMPLETED");
    });

    it("returns CLOSED when all lines are declined or withdrawn (none HR_APPROVED)", () => {
      expect(deriveRequestStatus([{ status: "DECLINED" }])).toBe("CLOSED");
      expect(
        deriveRequestStatus([
          { status: "DECLINED" },
          { status: "WITHDRAWN" },
        ])
      ).toBe("CLOSED");
    });
  });

  // ==========================================================================
  // 2. buildRoute
  // ==========================================================================
  describe("buildRoute", () => {
    it("builds the standard 6-gate route with Section Head when hasSectionHead is true", () => {
      const route = buildRoute({
        fundingRoute: "BUDGETED",
        requestorOrgUnitIsSection: true,
        currentGate: "LINE_MANAGER",
      });

      const stages = route.map((s) => s.stage);
      expect(stages).toEqual([
        "REQUESTOR",
        "LINE_MANAGER",
        "SECTION_HEAD",
        "HOD",
        "HR",
        "PROCUREMENT",
      ]);

      const sectionHeadStep = route.find((s) => s.stage === "SECTION_HEAD");
      expect(sectionHeadStep?.state).not.toBe("NOT_REQUIRED");
      expect(route.find((s) => s.stage === "LINE_MANAGER")?.state).toBe("CURRENT");
      expect(route.find((s) => s.stage === "REQUESTOR")?.state).toBe("DONE");
    });

    it("marks Section Head as NOT_REQUIRED when department has no section level", () => {
      const route = buildRoute({
        fundingRoute: "BUDGETED",
        requestorOrgUnitIsSection: false,
        currentGate: "HOD",
      });

      const sectionHeadStep = route.find((s) => s.stage === "SECTION_HEAD");
      expect(sectionHeadStep?.state).toBe("NOT_REQUIRED");
      expect(sectionHeadStep?.user).toBeNull();
    });

    it("inserts HR -> Finance gate when funding route is UNBUDGETED", () => {
      const route = buildRoute({
        fundingRoute: "UNBUDGETED",
        requestorOrgUnitIsSection: true,
        currentGate: "REQUESTOR",
      });

      const stages = route.map((s) => s.stage);
      expect(stages).toContain("FINANCE");

      const hrIndex = stages.indexOf("HR");
      const financeIndex = stages.indexOf("FINANCE");
      const procurementIndex = stages.indexOf("PROCUREMENT");

      expect(financeIndex).toBe(hrIndex + 1);
      expect(procurementIndex).toBe(financeIndex + 1);
    });

    it("marks Procurement as UPCOMING and informational", () => {
      const route = buildRoute({
        fundingRoute: "BUDGETED",
      });

      const procStep = route.find((s) => s.stage === "PROCUREMENT");
      expect(procStep?.informational).toBe(true);
      expect(procStep?.state).toBe("UPCOMING");
    });
  });

  // ==========================================================================
  // 3. previewLine (Budget Math & Invariants)
  // ==========================================================================
  describe("previewLine", () => {
    it("calculates budget available and committed correctly within budget", () => {
      const result = previewLine({
        deploymentId: "dep-hybrid",
        designationId: "des-01",
        gradeId: "grd-g6",
        positions: 1,
        start: "2026-09-01",
        end: "2027-09-01",
        fundingRoute: "BUDGETED",
        budgetLineId: "bgt-line-cs-01",
        estimate: 31000000, // AED 310,000.00
      });

      // bgt-line-cs-01 has budget: 100M, reserved: 14M, locked: 20M, consumed: 21M -> available: 45M
      expect(result.budget.committed).toBe(55000000);
      expect(result.budget.available).toBe(45000000);
      expect(result.budget.thisLine).toBe(31000000);
      expect(result.budget.over).toBe(false);
      expect(result.budget.overBy).toBe(0);
      expect(result.complete).toBe(true);
    });

    it("FLAGS over-budget with POSITIVE shortfall per Requirement 1 & 3", () => {
      const result = previewLine({
        deploymentId: "dep-hybrid",
        designationId: "des-01",
        gradeId: "grd-g6",
        positions: 2,
        start: "2026-09-01",
        end: "2027-09-01",
        fundingRoute: "BUDGETED",
        budgetLineId: "bgt-line-cs-01",
        estimate: 60000000, // AED 600,000.00 vs available 450,000.00
      });

      expect(result.budget.over).toBe(true);
      // Invariant: shortfall is ALWAYS positive (60M - 45M = 15M)
      expect(result.budget.overBy).toBe(15000000);
    });

    it("subtracts otherLinesOnSameBudgetLine from available budget", () => {
      const result = previewLine({
        deploymentId: "dep-hybrid",
        designationId: "des-01",
        gradeId: "grd-g6",
        positions: 1,
        start: "2026-09-01",
        end: "2027-09-01",
        fundingRoute: "BUDGETED",
        budgetLineId: "bgt-line-cs-01",
        estimate: 30000000,
        otherLinesOnSameBudgetLine: 20000000, // another line on this req takes 20M
      });

      // 45M - 20M = 25M available
      expect(result.budget.available).toBe(25000000);
      expect(result.budget.over).toBe(true);
      expect(result.budget.overBy).toBe(5000000);
    });

    it("ignores budgetLineId when funding route is UNBUDGETED", () => {
      const result = previewLine({
        deploymentId: "dep-hybrid",
        designationId: "des-01",
        gradeId: "grd-g6",
        positions: 1,
        start: "2026-09-01",
        end: "2027-09-01",
        fundingRoute: "UNBUDGETED",
        budgetLineId: "bgt-line-cs-01", // should be ignored
        estimate: 35000000,
      });

      expect(result.budget.committed).toBe(0);
      expect(result.budget.available).toBe(0);
      expect(result.budget.over).toBe(false);
      expect(result.budget.overBy).toBe(0);
      expect(result.route.some((s) => s.stage === "FINANCE")).toBe(true);
    });

    it("calculates placeholder suggested estimate formula", () => {
      const result = previewLine({
        deploymentId: "dep-hybrid",
        gradeId: "grd-g6", // min: 2.5M, max: 3.2M -> avg: 2,850,000 fils
        positions: 2,
        start: "2026-01-01",
        end: "2026-07-01", // 6 months
        fundingRoute: "BUDGETED",
        estimate: 0,
      });

      // 2,850,000 * 2 * 6 = 34,200,000 fils
      expect(result.suggestions.estimate).toBe(34200000);
      expect(result.suggestions.budgetLineId).toBe("bgt-line-cs-01"); // highest available
    });
  });

  // ==========================================================================
  // 4. canAct (Authorization Matrix)
  // ==========================================================================
  describe("canAct", () => {
    it("allows Requestor to edit and submit only in DRAFT or SENT_BACK states", () => {
      expect(canAct("Requestor", { status: "DRAFT" }, "EDIT")).toBe(true);
      expect(canAct("Requestor", { status: "SENT_BACK" }, "EDIT")).toBe(true);
      expect(canAct("Requestor", { status: "PENDING_LM" }, "EDIT")).toBe(false);
      expect(canAct("Requestor", { status: "HR_APPROVED" }, "EDIT")).toBe(false);
    });

    it("allows Requestor to fill positions when DEPT_APPROVED", () => {
      expect(canAct("Requestor", { status: "DEPT_APPROVED" }, "FILL_POSITIONS")).toBe(true);
      expect(canAct("Requestor", { status: "POSITIONS_PENDING" }, "FILL_POSITIONS")).toBe(true);
      expect(canAct("Requestor", { status: "PENDING_LM" }, "FILL_POSITIONS")).toBe(false);
    });

    it("allows Line Manager to act only when PENDING_LM", () => {
      expect(canAct("LineManager", { status: "PENDING_LM" }, "APPROVE")).toBe(true);
      expect(canAct("LineManager", { status: "PENDING_LM" }, "SEND_BACK")).toBe(true);
      expect(canAct("LineManager", { status: "PENDING_HOD" }, "APPROVE")).toBe(false);
    });

    it("allows HOD to act when PENDING_HOD or PENDING_DEPT_APPROVAL", () => {
      expect(canAct("HOD", { status: "PENDING_HOD" }, "APPROVE")).toBe(true);
      expect(canAct("HOD", { status: "PENDING_DEPT_APPROVAL" }, "APPROVE")).toBe(true);
      expect(canAct("HOD", { status: "PENDING_LM" }, "APPROVE")).toBe(false);
    });

    it("allows HR to act when PENDING_HR", () => {
      expect(canAct("HR", { status: "PENDING_HR" }, "APPROVE")).toBe(true);
      expect(canAct("HR", { status: "PENDING_HR" }, "SEND_BACK")).toBe(true);
      expect(canAct("HR", { status: "PENDING_LM" }, "APPROVE")).toBe(false);
    });
  });

  // ==========================================================================
  // 5. positionsComplete
  // ==========================================================================
  describe("positionsComplete", () => {
    it("returns false if positions array is empty or any position is incomplete", () => {
      expect(positionsComplete([])).toBe(false);

      const positions: RequisitionPosition[] = [
        {
          positionId: "pos-1",
          positionNo: 1,
          reportingManagerId: "usr-fatima",
          workLocation: { code: "HQ", label: "DIEZ HQ" },
          fundingAmount: 31000000,
          attachments: [],
          details: { workLocation: "HQ", salaryMin: 2500000, salaryMax: 3200000 },
          roleFunding: { roleTitle: "Analyst", allocations: [] },
          isComplete: false,
          sourcingStatus: "OPEN",
        },
      ];
      expect(positionsComplete(positions)).toBe(false);
    });

    it("returns true only when all positions have manager, location, funding, and isComplete=true", () => {
      const positions: RequisitionPosition[] = [
        {
          positionId: "pos-1",
          positionNo: 1,
          reportingManagerId: "usr-fatima",
          workLocation: { code: "HQ", label: "DIEZ HQ" },
          fundingAmount: 31000000,
          attachments: [],
          details: { workLocation: "HQ", salaryMin: 2500000, salaryMax: 3200000 },
          roleFunding: { roleTitle: "Analyst", allocations: [] },
          isComplete: true,
          sourcingStatus: "OPEN",
        },
      ];
      expect(positionsComplete(positions)).toBe(true);
    });
  });

  // ==========================================================================
  // 6. createPositionsOnHodApproval
  // ==========================================================================
  describe("createPositionsOnHodApproval", () => {
    it("creates exact number of position cards on HOD approval", () => {
      const positions = createPositionsOnHodApproval("line-0148-01", 3);
      expect(positions).toHaveLength(3);
      expect(positions[0].positionNo).toBe(1);
      expect(positions[1].positionNo).toBe(2);
      expect(positions[2].positionNo).toBe(3);
      expect(positions[0].isComplete).toBe(false);
      expect(positions[0].lineId).toBe("line-0148-01");
    });
  });
});
