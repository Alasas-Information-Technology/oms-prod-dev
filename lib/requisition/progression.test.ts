import { describe, it, expect } from "vitest";
import {
  decideLineApproval,
  isSectionHeadRequired,
  getStageRejectionConsequence,
  createPositionsOnHodApproval,
  buildRoute,
  canAct,
} from "./mock-service";
import { RequisitionDetail } from "@/components/oms/requests/foundation/requisition.types";

function createTestRequisition(overrides: Partial<RequisitionDetail> = {}): RequisitionDetail {
  return {
    id: "req-test-01",
    requestId: "req-test-01",
    requestNo: "OMS-2026-TEST",
    title: "Cybersecurity Analyst",
    requestorId: "usr-omar",
    requestorName: "Omar Tariq",
    fiscalYearId: "fy-2026",
    roleDetails: {} as any,
    role: {
      workLocation: { code: "DIEZ_HQ", label: "DIEZ premises" },
      justification: "Critical role for cloud infrastructure security.",
      orgUnit: { id: "dept-digital-security", name: "Digital Security" },
      fiscalYear: "FY2026",
    },
    status: "IN_PROGRESS",
    canAct: true,
    totals: {
      positions: 2,
      positionsFilled: 0,
      estimatedBudget: 62000000,
      overBudgetLines: 0,
    },
    lines: [
      {
        lineId: "line-test-01",
        lineNo: 1,
        designationId: "des-sec-01",
        designation: { id: "des-sec-01", code: "SCA-01", name: "Senior Cybersecurity Analyst" },
        numberOfPositions: 2,
        deployment: { id: "dep-hybrid", name: "Hybrid" },
        grade: { id: "grd-g7", code: "G7", minSalary: 3200000, maxSalary: 4200000 },
        fundingRoute: { code: "BUDGETED", label: "Budgeted" },
        budget: {
          lineId: "bgt-line-cs-01",
          lineName: "Cybersecurity Services FY2026",
          estimate: 62000000,
          committed: 20000000,
          available: 50000000,
          over: false,
          overBy: 0,
        },
        status: "PENDING_LM",
        waitingOn: { name: "Fatima Al Hashimi", role: "Line Manager" },
        requestorOrgUnitIsSection: true,
        positions: [],
        route: buildRoute({
          fundingRoute: "BUDGETED",
          requestorOrgUnitIsSection: true,
          currentGate: "LINE_MANAGER",
        }),
      } as any,
    ],
    createdAt: "2026-08-01T10:00:00Z",
    updatedAt: "2026-08-01T10:00:00Z",
    ...overrides,
  };
}

describe("Approval Progression Logic (RQ8 / Approvals Spec)", () => {
  // ========================================================================
  // 1. Route progression for all three personas (LM -> Section Head -> HOD)
  // ========================================================================
  it("progresses sequentially across Line Manager, Section Head, and HOD", () => {
    let req = createTestRequisition();
    let line = req.lines[0];

    // 1. Line Manager approves
    expect(line.status).toBe("PENDING_LM");
    expect(line.positions?.length || 0).toBe(0);

    const step1 = decideLineApproval({
      req,
      lineId: line.lineId!,
      action: "APPROVE",
      personaRole: "Line Manager",
    });

    req = step1.updatedReq;
    line = step1.updatedLine;

    // Line Manager approved -> advances to Section Head
    expect(line.status).toBe("PENDING_SECTION_HEAD");
    expect(line.waitingOn?.role).toBe("Section Head");
    expect(line.waitingOn?.name).toBe("Sarah Al Zarooni");
    expect(line.positions?.length || 0).toBe(0); // Positions NOT created yet

    // 2. Section Head approves
    const step2 = decideLineApproval({
      req,
      lineId: line.lineId!,
      action: "APPROVE",
      personaRole: "Section Head",
    });

    req = step2.updatedReq;
    line = step2.updatedLine;

    // Section Head approved -> advances to HOD
    expect(line.status).toBe("PENDING_HOD");
    expect(line.waitingOn?.role).toBe("Department Head");
    expect(line.waitingOn?.name).toBe("Khalid Al Suwaidi");
    expect(line.positions?.length || 0).toBe(0); // Positions NOT created yet

    // 3. HOD approves
    const step3 = decideLineApproval({
      req,
      lineId: line.lineId!,
      action: "APPROVE",
      personaRole: "Department Head",
    });

    req = step3.updatedReq;
    line = step3.updatedLine;

    // HOD approved -> DEPT_APPROVED, waiting on Requestor, and positions are created
    expect(line.status).toBe("DEPT_APPROVED");
    expect(line.waitingOn?.role).toBe("Requestor");
    expect(line.waitingOn?.name).toBe("Omar Tariq");
    // Positions created via createPositionsOnHodApproval
    expect(line.positions).toBeDefined();
    expect(line.positions.length).toBe(2);
    expect(line.positions[0].lineId).toBe(line.lineId);
    expect(line.positions[0].positionNo).toBe(1);
    expect(line.positions[1].positionNo).toBe(2);
  });

  // ========================================================================
  // 2. Section Head skipped when not required
  // ========================================================================
  it("skips Section Head when department has no section level or NOT_REQUIRED", () => {
    let req = createTestRequisition();
    // Configure line with requestorOrgUnitIsSection = false
    (req.lines[0] as any).requestorOrgUnitIsSection = false;
    req.lines[0].route = buildRoute({
      fundingRoute: "BUDGETED",
      requestorOrgUnitIsSection: false,
      currentGate: "LINE_MANAGER",
    });

    expect(isSectionHeadRequired(req.lines[0], req)).toBe(false);

    // Line Manager approves
    const result = decideLineApproval({
      req,
      lineId: req.lines[0].lineId!,
      action: "APPROVE",
      personaRole: "Line Manager",
    });

    // Should skip Section Head and jump straight to PENDING_HOD
    expect(result.updatedLine.status).toBe("PENDING_HOD");
    expect(result.updatedLine.waitingOn?.role).toBe("Department Head");
    expect(result.updatedLine.waitingOn?.name).toBe("Khalid Al Suwaidi");
    expect(result.updatedLine.positions?.length || 0).toBe(0);

    // Route step for Section Head remains NOT_REQUIRED
    const shStep = result.updatedLine.route.find((s: any) => s.stage === "SECTION_HEAD");
    expect(shStep?.state).toBe("NOT_REQUIRED");
  });

  // ========================================================================
  // 3. Finance branch only for Unbudgeted lines
  // ========================================================================
  it("includes Finance branch only for Unbudgeted lines, after HR", () => {
    // A. Budgeted line at HR gate
    const budgetedReq = createTestRequisition();
    budgetedReq.lines[0].status = "PENDING_HR";
    budgetedReq.lines[0].fundingRoute = { code: "BUDGETED", label: "Budgeted" };
    budgetedReq.lines[0].route = buildRoute({
      fundingRoute: "BUDGETED",
      requestorOrgUnitIsSection: true,
      currentGate: "HR",
    });

    const resBudgeted = decideLineApproval({
      req: budgetedReq,
      lineId: budgetedReq.lines[0].lineId!,
      action: "APPROVE",
      personaRole: "HR",
    });

    // Budgeted line moves straight to HR_APPROVED (Procurement hand-over)
    expect(resBudgeted.updatedLine.status).toBe("HR_APPROVED");
    expect(resBudgeted.updatedLine.waitingOn).toBeNull();
    const stagesBudgeted = resBudgeted.updatedLine.route.map((s: any) => s.stage);
    expect(stagesBudgeted).not.toContain("FINANCE");

    // B. Unbudgeted line at HR gate
    const unbudgetedReq = createTestRequisition();
    unbudgetedReq.lines[0].status = "PENDING_HR";
    unbudgetedReq.lines[0].fundingRoute = { code: "UNBUDGETED", label: "Unbudgeted" };
    unbudgetedReq.lines[0].budget = { lineName: "Unbudgeted", estimate: 50000000 } as any;
    unbudgetedReq.lines[0].route = buildRoute({
      fundingRoute: "UNBUDGETED",
      requestorOrgUnitIsSection: true,
      currentGate: "HR",
    });

    const resUnbudgeted = decideLineApproval({
      req: unbudgetedReq,
      lineId: unbudgetedReq.lines[0].lineId!,
      action: "APPROVE",
      personaRole: "HR",
    });

    // Unbudgeted line moves to PENDING_FINANCE
    expect(resUnbudgeted.updatedLine.status).toBe("PENDING_FINANCE");
    expect(resUnbudgeted.updatedLine.waitingOn?.role).toBe("Finance");
    expect(resUnbudgeted.updatedLine.waitingOn?.name).toBe("Hussain Al Marzooqi");
    const stagesUnbudgeted = resUnbudgeted.updatedLine.route.map((s: any) => s.stage);
    expect(stagesUnbudgeted).toContain("FINANCE");

    // Finance approves -> completes to HR_APPROVED
    const resFinanceApproved = decideLineApproval({
      req: resUnbudgeted.updatedReq,
      lineId: resUnbudgeted.updatedLine.lineId!,
      action: "APPROVE",
      personaRole: "Finance",
    });
    expect(resFinanceApproved.updatedLine.status).toBe("HR_APPROVED");
    expect(resFinanceApproved.updatedLine.waitingOn).toBeNull();
  });

  // ========================================================================
  // 4. Positions created strictly ONLY after HOD approval
  // ========================================================================
  it("creates positions strictly after HOD approval and never before", () => {
    const req = createTestRequisition();
    req.lines[0].numberOfPositions = 4;
    expect(req.lines[0].positions?.length || 0).toBe(0);

    // LM approval
    const stepLM = decideLineApproval({
      req,
      lineId: req.lines[0].lineId!,
      action: "APPROVE",
      personaRole: "Line Manager",
    });
    expect(stepLM.updatedLine.positions?.length || 0).toBe(0);

    // Section Head approval
    const stepSH = decideLineApproval({
      req: stepLM.updatedReq,
      lineId: stepLM.updatedLine.lineId!,
      action: "APPROVE",
      personaRole: "Section Head",
    });
    expect(stepSH.updatedLine.positions?.length || 0).toBe(0);

    // HOD approval
    const stepHOD = decideLineApproval({
      req: stepSH.updatedReq,
      lineId: stepSH.updatedLine.lineId!,
      action: "APPROVE",
      personaRole: "Department Head",
    });
    expect(stepHOD.updatedLine.status).toBe("DEPT_APPROVED");
    expect(stepHOD.updatedLine.positions).toHaveLength(4);
    stepHOD.updatedLine.positions.forEach((p: any, idx: number) => {
      expect(p.lineId).toBe(req.lines[0].lineId);
      expect(p.positionNo).toBe(idx + 1);
      expect(p.positionId).toBe(`pos-${req.lines[0].lineId}-${idx + 1}`);
    });
  });

  // ========================================================================
  // 5. Comment required on send back and decline (20 characters minimum)
  // ========================================================================
  it("enforces 20-character minimum comment on send back and decline", () => {
    const req = createTestRequisition();
    const lineId = req.lines[0].lineId!;

    // A. Send Back without comment or too short
    expect(() =>
      decideLineApproval({
        req,
        lineId,
        action: "SEND_BACK",
        comment: "",
      })
    ).toThrow("Comment must be at least 20 characters");

    expect(() =>
      decideLineApproval({
        req,
        lineId,
        action: "SEND_BACK",
        comment: "Short comment",
      })
    ).toThrow("Comment must be at least 20 characters");

    // Valid send back
    const validSendBack = decideLineApproval({
      req,
      lineId,
      action: "SEND_BACK",
      comment: "Please revise the salary grade and attach the revised JD.",
      personaRole: "Line Manager",
    });
    expect(validSendBack.updatedLine.status).toBe("SENT_BACK");
    expect(validSendBack.updatedLine.waitingOn?.role).toBe("Requestor");

    // B. Decline without comment or too short
    expect(() =>
      decideLineApproval({
        req,
        lineId,
        action: "DECLINE",
        comment: "Reject",
      })
    ).toThrow("Comment must be at least 20 characters");

    // Valid decline
    const validDecline = decideLineApproval({
      req,
      lineId,
      action: "DECLINE",
      comment: "Budget allocation frozen for this fiscal quarter by mandate.",
      personaRole: "Department Head",
    });
    expect(validDecline.updatedLine.status).toBe("DECLINED");
    expect(validDecline.updatedLine.waitingOn).toBeNull();
    // Releases funds
    expect(validDecline.updatedLine.budget.over).toBe(false);

    // C. Approve does not require comment
    expect(() =>
      decideLineApproval({
        req,
        lineId,
        action: "APPROVE",
      })
    ).not.toThrow();
  });

  // ========================================================================
  // 6. Empty state when a persona has nothing waiting
  // ========================================================================
  it("identifies when a persona has nothing waiting in the queue", () => {
    const req = createTestRequisition();
    // Line is at PENDING_LM
    expect(canAct("Line Manager", req.lines[0], "APPROVE")).toBe(true);
    // Section Head and HOD cannot act on PENDING_LM line
    expect(canAct("Section Head", req.lines[0], "APPROVE")).toBe(false);
    expect(canAct("Department Head", req.lines[0], "APPROVE")).toBe(false);
    expect(canAct("HOD", req.lines[0], "APPROVE")).toBe(false);
    expect(canAct("HR", req.lines[0], "APPROVE")).toBe(false);
    expect(canAct("Finance", req.lines[0], "APPROVE")).toBe(false);

    // Filter queue for Section Head returns 0 items -> sees empty state
    const linesForSectionHead = req.lines.filter((l) =>
      canAct("Section Head", l, "APPROVE")
    );
    expect(linesForSectionHead).toHaveLength(0);
  });

  // ========================================================================
  // 7. Dynamic stage rejection consequence from route data
  // ========================================================================
  it("retrieves stage-specific rejection consequence from route data", () => {
    const route = buildRoute({
      fundingRoute: "UNBUDGETED",
      requestorOrgUnitIsSection: true,
      currentGate: "LINE_MANAGER",
    });

    expect(getStageRejectionConsequence(route, "LINE_MANAGER")).toBe(
      "Closes this line and releases reserved funds."
    );
    expect(getStageRejectionConsequence(route, "SECTION_HEAD")).toBe(
      "Closes this line and releases reserved funds."
    );
    expect(getStageRejectionConsequence(route, "HOD")).toBe(
      "Closes this line and releases reserved funds."
    );
    expect(getStageRejectionConsequence(route, "HR")).toBe(
      "Returns this line to you for changes."
    );
    expect(getStageRejectionConsequence(route, "FINANCE")).toBe(
      "Creates new funding line or allocates reserve."
    );
  });
});
