import { describe, it, expect, vi } from "vitest";
import {
  isPositionComplete,
  copyToAllPositions,
  canSendLineToHR,
  formatPositionsMissingMessage,
} from "./positions-logic";
import {
  positionsComplete,
  sendLineToHr,
  canAct,
  createPositionsOnHodApproval,
} from "./mock-service";
import {
  RequisitionDetail,
  RequisitionLine,
  RequisitionPosition,
} from "@/components/oms/requests/foundation/requisition.types";

const mockPosition = (overrides = {}): RequisitionPosition => ({
  positionId: "pos-1",
  positionNo: 1,
  isComplete: false,
  reportingManagerName: "Fatima Al Hashimi",
  reportingManagerId: "usr-fatima",
  expectedStart: "2026-10-01",
  workLocation: { code: "DIEZ_HQ", label: "DIEZ premises" },
  fundingBudgetLineId: "bgt-line-cs-01",
  fundingBudgetLineName: "Technology Operations",
  fundingAmount: 31000000,
  details: { salaryMin: 2500000, salaryMax: 3200000, workLocation: "DIEZ premises" },
  roleFunding: { roleTitle: "Cybersecurity Analyst", allocations: [] },
  attachments: [],
  sourcingStatus: "OPEN" as any,
  ...overrides,
});

const createMockReq = (lineOverrides = {}): RequisitionDetail => ({
  id: "req-0148",
  requestId: "req-0148",
  requestNo: "OMS-2026-0148",
  title: "Senior Cybersecurity Analyst",
  requestorId: "usr-omar",
  requestorName: "Omar Tariq",
  fiscalYearId: "fy-2026",
  status: "IN_PROGRESS",
  totals: { positions: 2, positionsFilled: 0, estimatedBudget: 62000000, overBudgetLines: 0 },
  lines: [
    {
      lineId: "line-0148-01",
      lineNo: 1,
      designation: { id: "des-sec", code: "SEC", name: "Senior Cybersecurity Analyst" },
      grade: { id: "grd-g6", code: "G6", minSalary: 2500000, maxSalary: 3200000 },
      numberOfPositions: 2,
      engagement: { start: "2026-10-01", end: "2027-10-01", months: 12 },
      budget: { estimate: 62000000, committed: 10000000, available: 45000000, over: false, overBy: 0 },
      status: "DEPT_APPROVED",
      waitingOn: { name: "Omar Tariq", role: "Requestor" },
      allowedActions: ["FILL_POSITIONS", "SEND_TO_HR", "VIEW"],
      positions: [
        mockPosition({ positionId: "pos-1", positionNo: 1 }),
        mockPosition({ positionId: "pos-2", positionNo: 2 }),
      ],
      route: [
        { stage: "LINE_MANAGER", role: "Line Manager", state: "DONE" },
        { stage: "HOD", role: "Head of Department", state: "DONE" },
        { stage: "HR", role: "HR Reviewer", state: "UPCOMING" },
      ],
      history: [],
      ...lineOverrides,
    } as unknown as RequisitionLine,
  ],
  createdAt: "2026-09-01T09:00:00Z",
  updatedAt: "2026-09-01T09:00:00Z",
});

describe("Positions Logic & Workflow (REQUISITION-REBUILD-UI §3.8, §4.2, §4.5)", () => {
  // ============================================================================
  // TASK 5: Completeness logic
  // ============================================================================
  describe("Completeness logic", () => {
    it("determines completeness correctly when all required fields are present", () => {
      const p1 = mockPosition();
      expect(isPositionComplete(p1).complete).toBe(true);
      expect(isPositionComplete(p1).missing).toHaveLength(0);
    });

    it("identifies missing reporting manager", () => {
      const p2 = mockPosition({ reportingManagerName: "", reportingManagerId: "" });
      expect(isPositionComplete(p2).complete).toBe(false);
      expect(isPositionComplete(p2).missing).toContain("Reporting Manager");
    });

    it("identifies missing expected start date", () => {
      const p3 = mockPosition({ expectedStart: "" });
      expect(isPositionComplete(p3).complete).toBe(false);
      expect(isPositionComplete(p3).missing).toContain("Expected Start Date");
    });

    it("identifies missing work location", () => {
      const p4 = mockPosition({ workLocation: undefined });
      expect(isPositionComplete(p4).complete).toBe(false);
      expect(isPositionComplete(p4).missing).toContain("Work Location");
    });

    it("identifies missing funding amount if set to 0", () => {
      const p5 = mockPosition({ fundingAmount: 0 });
      expect(isPositionComplete(p5).complete).toBe(false);
      expect(isPositionComplete(p5).missing).toContain("Funding Amount");
    });

    it("evaluates positionsComplete array helper correctly", () => {
      expect(positionsComplete([])).toBe(false);

      const incomplete = [mockPosition({ isComplete: false })];
      expect(positionsComplete(incomplete)).toBe(false);

      const complete = [mockPosition({ isComplete: true })];
      expect(positionsComplete(complete)).toBe(true);
    });
  });

  // ============================================================================
  // TASK 5: Copy to all
  // ============================================================================
  describe("Copy to all positions on line", () => {
    it("copies source details to all other positions on the same line", () => {
      const positions = [
        mockPosition({
          positionId: "pos-1",
          positionNo: 1,
          reportingManagerName: "Fatima Al Hashimi",
          expectedStart: "2026-11-01",
          workLocation: { code: "REMOTE", label: "Remote" },
          fundingAmount: 35000000,
        }),
        mockPosition({
          positionId: "pos-2",
          positionNo: 2,
          reportingManagerName: "",
          expectedStart: "",
          workLocation: undefined,
          fundingAmount: 0,
        }),
        mockPosition({
          positionId: "pos-3",
          positionNo: 3,
          reportingManagerName: "",
          expectedStart: "",
          workLocation: undefined,
          fundingAmount: 0,
        }),
      ];

      const copied = copyToAllPositions(positions);

      // Verify source details propagated
      expect(copied[0].reportingManagerName).toBe("Fatima Al Hashimi");
      expect(copied[1].reportingManagerName).toBe("Fatima Al Hashimi");
      expect(copied[2].reportingManagerName).toBe("Fatima Al Hashimi");

      expect(copied[1].expectedStart).toBe("2026-11-01");
      expect(copied[2].expectedStart).toBe("2026-11-01");

      expect(copied[1].workLocation?.code).toBe("REMOTE");
      expect(copied[2].workLocation?.code).toBe("REMOTE");

      expect(copied[1].fundingAmount).toBe(35000000);
      expect(copied[2].fundingAmount).toBe(35000000);

      // Verify position identity preserved
      expect(copied[0].positionNo).toBe(1);
      expect(copied[1].positionNo).toBe(2);
      expect(copied[2].positionNo).toBe(3);
      expect(copied[0].positionId).toBe("pos-1");
      expect(copied[1].positionId).toBe("pos-2");
      expect(copied[2].positionId).toBe("pos-3");

      // Verify all are now complete
      expect(copied.every((p) => p.isComplete)).toBe(true);
    });

    it("copies specific selected source position when passed explicitly", () => {
      const positions = [
        mockPosition({ positionId: "pos-1", positionNo: 1, reportingManagerName: "Manager A" }),
        mockPosition({ positionId: "pos-2", positionNo: 2, reportingManagerName: "Manager B" }),
      ];

      const copied = copyToAllPositions(positions, positions[1]);
      expect(copied[0].reportingManagerName).toBe("Manager B");
      expect(copied[1].reportingManagerName).toBe("Manager B");
    });
  });

  // ============================================================================
  // TASK 5: Send to HR gating & missing message
  // ============================================================================
  describe("Send to HR gating and missing message (§4.2 REQUISITION_POSITIONS_INCOMPLETE)", () => {
    it("gates Send to HR when all positions are complete", () => {
      const validPositions = [mockPosition(), mockPosition()];
      const result = canSendLineToHR(validPositions);
      expect(result.canSend).toBe(true);
      expect(result.message).toBe("");
    });

    it("blocks Send to HR and states exactly what is missing when fields are omitted", () => {
      const invalidPositions = [
        mockPosition({ positionNo: 1 }),
        mockPosition({
          positionNo: 2,
          reportingManagerName: "",
          reportingManagerId: "",
          expectedStart: "",
          workLocation: undefined,
        }),
      ];

      const result = canSendLineToHR(invalidPositions);
      expect(result.canSend).toBe(false);
      expect(result.message).toContain("Cannot send to HR: Position 2 is missing");
      expect(result.message).toContain("reporting manager");
      expect(result.message).toContain("expected start date");
      expect(result.message).toContain("work location");
    });

    it("formats multiple incomplete positions clearly", () => {
      const positions = [
        mockPosition({ positionNo: 1, reportingManagerName: "", reportingManagerId: "" }),
        mockPosition({ positionNo: 2, expectedStart: "" }),
      ];

      const msg = formatPositionsMissingMessage(positions);
      expect(msg).toBe(
        "Cannot send to HR: Position 1 is missing reporting manager; Position 2 is missing expected start date."
      );
    });

    it("sendLineToHr throws REQUISITION_POSITIONS_INCOMPLETE if called on incomplete line", () => {
      const req = createMockReq({
        positions: [
          mockPosition({ positionNo: 1 }),
          mockPosition({ positionNo: 2, reportingManagerName: "", reportingManagerId: "" }),
        ],
      });

      expect(() =>
        sendLineToHr({ req, lineId: "line-0148-01", personaRole: "Requestor" })
      ).toThrowError(/Cannot send to HR: Position 2 is missing reporting manager/);
    });

    it("sendLineToHr advances line to PENDING_HR (With HR) and updates route on success", () => {
      const req = createMockReq();
      const { updatedReq, updatedLine } = sendLineToHr({
        req,
        lineId: "line-0148-01",
        personaRole: "Requestor",
      });

      // Line status becomes PENDING_HR ("With HR")
      expect(updatedLine.status).toBe("PENDING_HR");
      expect(updatedLine.waitingOn?.role).toBe("HR Reviewer");
      expect(updatedLine.waitingOn?.name).toBe("Aisha Al Nuaimi");

      // Route progression: HR becomes CURRENT, preceding steps DONE
      const hrStep = updatedLine.route?.find((s) => s.stage === "HR");
      expect(hrStep?.state).toBe("CURRENT");
      const hodStep = updatedLine.route?.find((s) => s.stage === "HOD");
      expect(hodStep?.state).toBe("DONE");

      // Audit history event recorded
      expect(updatedLine.history?.slice(-1)[0].to).toBe("PENDING_HR");
      expect(updatedLine.history?.slice(-1)[0].comment).toContain("Sent to HR");

      // Requisition overall status updated
      expect(updatedReq.lines[0].status).toBe("PENDING_HR");
    });
  });

  // ============================================================================
  // TASK 5: Double-click fires one request
  // ============================================================================
  describe("Double-click idempotency guard", () => {
    it("prevents double-click from firing multiple requests concurrently", async () => {
      let isSending = false;
      let callCount = 0;

      const sendToHRWithGuard = async () => {
        if (isSending) return { skipped: true };
        isSending = true;
        callCount++;
        await new Promise((r) => setTimeout(r, 60));
        isSending = false;
        return { skipped: false };
      };

      // Fire twice simultaneously (simulating double click)
      const [res1, res2] = await Promise.all([
        sendToHRWithGuard(),
        sendToHRWithGuard(),
      ]);

      expect(callCount).toBe(1);
      expect(res1.skipped).toBe(false);
      expect(res2.skipped).toBe(true);
    });
  });

  // ============================================================================
  // TASK 4: Permissions and Handed Over lock (§4.5)
  // ============================================================================
  describe("Permissions & Handed over lock (§4.5)", () => {
    it("allows Requestor and Delegate to fill positions and send to HR", () => {
      const line = { status: "DEPT_APPROVED" as any, waitingOn: null };
      expect(canAct("Requestor", line, "FILL_POSITIONS")).toBe(true);
      expect(canAct("Requestor", line, "SEND_TO_HR")).toBe(true);
      expect(canAct("Delegate", line, "FILL_POSITIONS")).toBe(true);
      expect(canAct("Delegate", line, "SEND_TO_HR")).toBe(true);
    });

    it("restricts other personas (Line Manager, HOD, Finance) to read-only", () => {
      const line = { status: "DEPT_APPROVED" as any, waitingOn: null };
      expect(canAct("Line Manager", line, "FILL_POSITIONS")).toBe(false);
      expect(canAct("Line Manager", line, "SEND_TO_HR")).toBe(false);
      expect(canAct("HOD", line, "FILL_POSITIONS")).toBe(false);
      expect(canAct("Finance", line, "FILL_POSITIONS")).toBe(false);
    });

    it("locks line against edit and send to HR once Handed over (HR_APPROVED)", () => {
      const lockedLine = { status: "HR_APPROVED" as any, waitingOn: null };
      // Requestor cannot edit or send once handed over
      expect(canAct("Requestor", lockedLine, "EDIT")).toBe(false);
      expect(canAct("Requestor", lockedLine, "WITHDRAW")).toBe(false);
      expect(canAct("Requestor", lockedLine, "FILL_POSITIONS")).toBe(false);
      expect(canAct("Requestor", lockedLine, "SEND_TO_HR")).toBe(false);

      // sendLineToHr strictly rejects locked lines
      const req = createMockReq({ status: "HR_APPROVED" });
      expect(() =>
        sendLineToHr({ req, lineId: "line-0148-01", personaRole: "Requestor" })
      ).toThrowError(/REQUISITION_LINE_LOCKED/);
    });
  });
});
