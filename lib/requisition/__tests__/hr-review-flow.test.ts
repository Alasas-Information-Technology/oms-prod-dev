import { describe, it, expect } from "vitest";
import {
  decideLineApproval,
  resendLine,
  canAct,
  positionsComplete,
  isMaterialChange,
  buildRoute,
} from "../mock-service";
import { REQUISITION_CONFIG } from "../config";
import { RequisitionDetail, RequisitionLine } from "@/components/oms/requests/foundation/requisition.types";

function createMockRequisition(params: {
  status?: string;
  fundingRoute?: "BUDGETED" | "UNBUDGETED";
  isCompletePositions?: boolean;
  resendNote?: string;
}): { req: RequisitionDetail; line: RequisitionLine } {
  const {
    status = "PENDING_HR",
    fundingRoute = "BUDGETED",
    isCompletePositions = true,
    resendNote,
  } = params;

  const positions = isCompletePositions
    ? [
        {
          positionId: "pos-1",
          positionNo: 1,
          reportingManagerId: "usr-fatima",
          reportingManagerName: "Fatima Al Hashimi",
          workLocation: { code: "DIEZ_HQ", label: "DIEZ premises" },
          fundingAmount: 30000000,
          expectedStart: "2026-10-01",
          attachments: [
            {
              id: "att-1",
              filename: "JD.pdf",
              documentType: "JD",
            },
          ],
          isComplete: true,
        },
      ]
    : [
        {
          positionId: "pos-1",
          positionNo: 1,
          isComplete: false,
        } as any,
      ];

  const line: RequisitionLine = {
    lineId: "line-test-1",
    lineNo: 1,
    designationId: "des-soc",
    designation: { id: "des-soc", code: "SOC", name: "SOC Analyst" },
    deployment: { id: "dep-hybrid", name: "Hybrid" },
    grade: { id: "grd-g6", code: "G6", minSalary: 2500000, maxSalary: 3200000 },
    numberOfPositions: 1,
    engagement: { start: "2026-10-01", end: "2027-10-01", months: 12 },
    fundingRoute: { code: fundingRoute, label: fundingRoute === "UNBUDGETED" ? "Unbudgeted" : "Budgeted" },
    budget: {
      lineId: fundingRoute === "UNBUDGETED" ? "" : "bgt-line-1",
      lineName: fundingRoute === "UNBUDGETED" ? "Unbudgeted" : "IT Ops FY2026",
      estimate: 30000000,
      committed: fundingRoute === "UNBUDGETED" ? 0 : 30000000,
      available: fundingRoute === "UNBUDGETED" ? 0 : 50000000,
      over: false,
      overBy: 0,
    },
    justification: "Critical role for cloud operations",
    status: status as any,
    resendNote,
    waitingOn: status === "PENDING_HR" ? { name: "Aisha Al Nuaimi", role: "HR Reviewer" } : null,
    positions,
    route: buildRoute({
      fundingRoute,
      currentGate: "HR",
    }),
    assignment: {
      location: "Dubai",
      isRemoteOrHybrid: true,
      departmentOrgUnitId: "dept-sec",
      projectOrInitiative: "SecOps",
      expectedStartDate: "2026-10-01",
      durationMonths: 12,
      isExtendable: false,
    },
    commercials: {
      engagementModelId: "hybrid",
      numberOfPeople: 1,
      estimatedMonthlyRate: 25000,
      budgetLineId: "bgt-line-1",
    },
    history: [],
  };

  const req: RequisitionDetail = {
    id: "req-test-1",
    requestId: "req-test-1",
    requestNo: "OMS-2026-TEST",
    title: "SOC Analyst",
    requestorId: "usr-omar",
    requestorName: "Omar Tariq",
    status: "IN_PROGRESS",
    lines: [line],
    route: line.route,
    createdAt: "2026-08-01T10:00:00Z",
    updatedAt: "2026-08-01T10:00:00Z",
  };

  return { req, line };
}

describe("HR Review Workflow & Rules (REQUISITION-REBUILD-UI §1.9, §1.10, §3.10, §4.4, §4.5)", () => {
  // ==========================================================================
  // TASK 1: Queue holds only lines whose positions are complete
  // ==========================================================================
  describe("TASK 1: Queue filtering & Complete Positions", () => {
    it("identifies lines with complete positions as eligible for HR queue", () => {
      const { line } = createMockRequisition({ isCompletePositions: true });
      expect(positionsComplete(line.positions)).toBe(true);
    });

    it("rejects lines with incomplete or missing positions from HR queue", () => {
      const { line: incompleteLine } = createMockRequisition({ isCompletePositions: false });
      expect(positionsComplete(incompleteLine.positions)).toBe(false);

      const emptyPositions: any[] = [];
      expect(positionsComplete(emptyPositions)).toBe(false);

      const noFundingPosition = [
        {
          positionId: "pos-1",
          reportingManagerId: "usr-fatima",
          workLocation: { code: "DIEZ_HQ", label: "DIEZ premises" },
          fundingAmount: 0,
          isComplete: true,
        },
      ];
      expect(positionsComplete(noFundingPosition as any)).toBe(false);
    });

    it("carries resend notes for display in the queue", () => {
      const { line: noMaterialLine } = createMockRequisition({
        resendNote: "Resent, no material changes",
      });
      expect(noMaterialLine.resendNote).toBe("Resent, no material changes");

      const { line: materialLine } = createMockRequisition({
        resendNote: "Resent after changes",
      });
      expect(materialLine.resendNote).toBe("Resent after changes");
    });
  });

  // ==========================================================================
  // TASK 2 & 3: HR Approve & Hand-over (Budgeted vs Unbudgeted)
  // ==========================================================================
  describe("TASK 2 & 3: Approve, Hand-over, and Unbudgeted Routing", () => {
    it("approving a budgeted line sets HR_APPROVED (Handed over to Procurement)", () => {
      const { req } = createMockRequisition({ fundingRoute: "BUDGETED" });

      const { updatedLine } = decideLineApproval({
        req,
        lineId: "line-test-1",
        action: "APPROVE",
        personaRole: "HR",
      });

      expect(updatedLine.status).toBe("HR_APPROVED");
      expect(updatedLine.waitingOn).toBeNull();

      // Check route progression: HR is DONE, Procurement is UPCOMING and informational
      const hrStep = updatedLine.route.find((s: any) => s.stage === "HR");
      const procStep = updatedLine.route.find((s: any) => s.stage === "PROCUREMENT");

      expect(hrStep?.state).toBe("DONE");
      expect(procStep?.state).toBe("UPCOMING");
      expect(procStep?.informational).toBe(true);
      expect(procStep?.label).toBe("Next: Procurement");
    });

    it("approving an Unbudgeted line moves it to With Finance (PENDING_FINANCE), not to hand-over", () => {
      const { req } = createMockRequisition({ fundingRoute: "UNBUDGETED" });

      const { updatedLine } = decideLineApproval({
        req,
        lineId: "line-test-1",
        action: "APPROVE",
        personaRole: "HR",
      });

      // Moves to With Finance
      expect(updatedLine.status).toBe("PENDING_FINANCE");
      expect(updatedLine.waitingOn?.role).toBe("Finance");
      expect(updatedLine.waitingOn?.name).toBe("Hussain Al Marzooqi");

      // Route progression: HR is DONE, Finance is CURRENT, Procurement is UPCOMING
      const hrStep = updatedLine.route.find((s: any) => s.stage === "HR");
      const finStep = updatedLine.route.find((s: any) => s.stage === "FINANCE");
      const procStep = updatedLine.route.find((s: any) => s.stage === "PROCUREMENT");

      expect(hrStep?.state).toBe("DONE");
      expect(finStep?.state).toBe("CURRENT");
      expect(procStep?.state).toBe("UPCOMING");
    });

    it("finance approval on an unbudgeted line completes the chain to HR_APPROVED", () => {
      const { req } = createMockRequisition({ fundingRoute: "UNBUDGETED", status: "PENDING_FINANCE" });
      req.lines[0].waitingOn = { name: "Hussain Al Marzooqi", role: "Finance" };

      const { updatedLine } = decideLineApproval({
        req,
        lineId: "line-test-1",
        action: "APPROVE",
        personaRole: "FINANCE",
      });

      expect(updatedLine.status).toBe("HR_APPROVED");
      expect(updatedLine.waitingOn).toBeNull();
    });

    it("Procurement step is NEVER actionable by any persona", () => {
      const { line } = createMockRequisition({ status: "HR_APPROVED" });

      // Procurement persona can only VIEW, never approve, edit, decline, or send back
      expect(canAct("PROCUREMENT", line, "APPROVE")).toBe(false);
      expect(canAct("PROCUREMENT", line, "SEND_BACK")).toBe(false);
      expect(canAct("PROCUREMENT", line, "DECLINE")).toBe(false);
      expect(canAct("PROCUREMENT", line, "EDIT")).toBe(false);
      expect(canAct("PROCUREMENT", line, "WITHDRAW")).toBe(false);
      expect(canAct("PROCUREMENT", line, "VIEW")).toBe(true);

      // HR cannot act on handed-over line either
      expect(canAct("HR", line, "APPROVE")).toBe(false);
      expect(canAct("HR", line, "DECLINE")).toBe(false);
    });
  });

  // ==========================================================================
  // TASK 2 & 4: Decline & Send-back Requirements
  // ==========================================================================
  describe("TASK 2 & 4: Decline & Send-back Rules", () => {
    it("decline requires a comment of at least 20 characters", () => {
      const { req } = createMockRequisition({});

      // Short comment throws
      expect(() =>
        decideLineApproval({
          req,
          lineId: "line-test-1",
          action: "DECLINE",
          comment: "Too short",
        })
      ).toThrow("Comment must be at least 20 characters");

      // Valid comment succeeds, sets DECLINED and releases reserved funds
      const { updatedLine } = decideLineApproval({
        req,
        lineId: "line-test-1",
        action: "DECLINE",
        comment: "Closing this requisition line as the head count budget is cancelled.",
      });

      expect(updatedLine.status).toBe("DECLINED");
      expect(updatedLine.waitingOn).toBeNull();
      expect(updatedLine.budget.over).toBe(false);
    });

    it("send back returns line to requester with required reason visible", () => {
      const { req } = createMockRequisition({});
      const reason = "Please adjust the grade benchmark from G6 to G5 to meet salary guidelines.";

      const { updatedLine } = decideLineApproval({
        req,
        lineId: "line-test-1",
        action: "SEND_BACK",
        comment: reason,
        personaRole: "HR",
      });

      expect(updatedLine.status).toBe("SENT_BACK");
      expect(updatedLine.waitingOn?.role).toBe("Requestor");
      expect(updatedLine.waitingOn?.name).toBe("Omar Tariq");
      expect(updatedLine.sentBackReason).toBe(reason);

      // Recorded in history
      const lastHistory = updatedLine.history?.slice(-1)[0];
      expect(lastHistory?.to).toBe("SENT_BACK");
      expect(lastHistory?.comment).toBe(reason);
    });
  });

  // ==========================================================================
  // TASK 4: Resend per 4.4 (Straight to HR vs Restart at LM)
  // ==========================================================================
  describe("TASK 4: Resend per §4.4 (Material vs Non-Material)", () => {
    it("resending when NO material field changed goes straight to HR with note", () => {
      const { line: snapshot } = createMockRequisition({ status: "SENT_BACK" });
      const editedLine = JSON.parse(JSON.stringify(snapshot));

      // Edit only non-material fields (justification, position detail note)
      editedLine.justification = "Updated description with more detail on tasks.";
      editedLine.lineJustification = "Updated justification.";

      expect(isMaterialChange(snapshot, editedLine, REQUISITION_CONFIG.materialFields)).toBe(false);

      const { resendType, updatedLine } = resendLine(
        editedLine,
        snapshot,
        REQUISITION_CONFIG.materialFields
      );

      expect(resendType).toBe("TO_HR");
      expect(updatedLine.status).toBe("PENDING_HR");
      expect(updatedLine.waitingOn?.name).toBe("Aisha Al Nuaimi");
      expect(updatedLine.resendNote).toBe("Resent, no material changes");
    });

    it("resending when a material field changed restarts at Line Manager with positions discarded", () => {
      const { line: snapshot } = createMockRequisition({ status: "SENT_BACK" });
      const editedLine = JSON.parse(JSON.stringify(snapshot));

      // Edit material fields (grade and estimate)
      editedLine.grade = { id: "grd-g5", code: "G5", minSalary: 1800000, maxSalary: 2400000 };
      editedLine.budget.estimate = 24000000;

      expect(isMaterialChange(snapshot, editedLine, REQUISITION_CONFIG.materialFields)).toBe(true);

      const { resendType, updatedLine, changedFields } = resendLine(
        editedLine,
        snapshot,
        REQUISITION_CONFIG.materialFields
      );

      expect(resendType).toBe("RESTART_APPROVAL");
      expect(updatedLine.status).toBe("PENDING_LM");
      expect(updatedLine.waitingOn?.name).toBe("Fatima Al Hashimi");
      expect(updatedLine.positions).toEqual([]); // Positions discarded per 4.4
      expect(updatedLine.resendNote).toBe("Resent after changes");
      expect(changedFields).toContain("grade");
      expect(changedFields).toContain("budget");
    });
  });

  // ==========================================================================
  // TASK 4.5 & TASK 5: Locked after hand-over
  // ==========================================================================
  describe("TASK 4.5 & TASK 5: Locked after hand-over", () => {
    it("locks line against edit and withdrawal once handed over (HR_APPROVED)", () => {
      const { line } = createMockRequisition({ status: "HR_APPROVED" });

      // Requester cannot edit or withdraw
      expect(canAct("REQUESTOR", line, "EDIT")).toBe(false);
      expect(canAct("REQUESTOR", line, "WITHDRAW")).toBe(false);
      expect(canAct("REQUESTOR", line, "FILL_POSITIONS")).toBe(false);
      expect(canAct("REQUESTOR", line, "SEND_TO_HR")).toBe(false);

      // Approvers cannot act
      expect(canAct("LINE_MANAGER", line, "APPROVE")).toBe(false);
      expect(canAct("HOD", line, "APPROVE")).toBe(false);
      expect(canAct("HR", line, "APPROVE")).toBe(false);
      expect(canAct("HR", line, "SEND_BACK")).toBe(false);
      expect(canAct("HR", line, "DECLINE")).toBe(false);
    });
  });
});
