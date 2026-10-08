/**
 * Resource Request Foundation Comprehensive Unit Tests
 * 
 * Tests:
 * 1. Cost calculation helpers (perPerson, lineTotal, budgetCheck, rateRange)
 * 2. Approval route generation & multi-department distinct heads
 * 3. Line state transitions (every allowed & blocked transition, decision immutability)
 * 4. Approval gate order (Line Manager must approve before Department Head)
 * 5. Request-level status derivation across all permutations
 * 6. Automatic position creation on DEPT_APPROVED (100% funding allocation)
 * 7. Plain-language validation rules (Role Details, Line, Position)
 * 8. Asynchronous mock storage operations & actor action calculation
 */

import { describe, it, expect, beforeEach } from "vitest";
import {
  calculatePerPersonCost,
  calculateLineTotal,
  calculateRequestTotal,
  budgetCheck,
  rateRange,
} from "./cost-helpers";
import { buildRoute } from "./route-builder";
import {
  canTransition,
  nextActions,
  deriveRequestStatus,
  createPositionsForApprovedLine,
} from "./line-status-rules";
import {
  validateRoleDetails,
  validateLine,
  validatePosition,
} from "./validators";
import {
  RequestLine,
  ResourceRequest,
  RoleDetails,
  Position,
} from "./requisition.types";
import {
  listRequests,
  getRequest,
  saveDraft,
  saveLine,
  decideLine,
  submitLineToHr,
  withdrawLine,
  pendingCountForUser,
  resetMockStorage,
} from "./requisition.mock";

describe("1. Cost Calculation Helpers", () => {
  it("calculates perPerson cost as monthlyRate x months", () => {
    // AED 22,000 for 12 months = AED 264,000
    const perPerson = calculatePerPersonCost(22000, 12);
    expect(perPerson).toBe(264000);
  });

  it("calculates lineTotal as perPerson x numberOfPeople", () => {
    // 2 people x AED 264,000 = AED 528,000
    const lineTotal = calculateLineTotal(22000, 12, 2);
    expect(lineTotal).toBe(528000);
  });

  it("handles zero or negative inputs gracefully", () => {
    expect(calculatePerPersonCost(0, 12)).toBe(0);
    expect(calculateLineTotal(-1000, 12, 2)).toBe(0);
    expect(calculateLineTotal(22000, 0, 2)).toBe(0);
  });

  it("calculates requestTotal across multiple lines", () => {
    const lines = [
      {
        commercials: { estimatedMonthlyRate: 20000, numberOfPeople: 2 },
        assignment: { durationMonths: 6 },
      },
      {
        commercials: { estimatedMonthlyRate: 30000, numberOfPeople: 1 },
        assignment: { durationMonths: 12 },
      },
    ] as RequestLine[];

    // Line 1: 20,000 * 6 * 2 = 240,000
    // Line 2: 30,000 * 12 * 1 = 360,000
    // Total = 600,000
    expect(calculateRequestTotal(lines)).toBe(600000);
  });

  it("budgetCheck returns WITHIN when amount <= availableAmount", () => {
    const result = budgetCheck(
      { id: "b1", availableAmount: 600000, allocatedAmount: 1000000 },
      528000
    );
    expect(result.status).toBe("WITHIN");
    expect(result.shortfall).toBe(0);
    expect(result.isWithinBudget).toBe(true);
    expect(result.message).toContain("within the available budget");
  });

  it("budgetCheck returns EXCEEDS and correct shortfall when amount > availableAmount", () => {
    const result = budgetCheck(
      { id: "b1", availableAmount: 400000, allocatedAmount: 1000000 },
      528000
    );
    expect(result.status).toBe("EXCEEDS");
    expect(result.shortfall).toBe(128000);
    expect(result.isWithinBudget).toBe(false);
    expect(result.message).toContain("exceeds the available budget by AED 128,000");
  });

  it("rateRange resolves salary and vendor rates when available", () => {
    const range = rateRange("jg-band-c", "tm");
    expect(range.min).toBeGreaterThan(0);
    expect(range.max).toBeGreaterThan(range.min);
    expect(range.currency).toBe("AED");
  });
});

describe("2. Approval Route Pipeline & Multi-Department Routing", () => {
  it("generates correct 4-gate order: Line Manager -> Dept Head -> HR -> Finance (Info)", () => {
    const mockLine: RequestLine = {
      lineNo: "L1",
      assignment: {
        location: "Dubai",
        isRemoteOrHybrid: false,
        departmentOrgUnitId: "dept-digital-security",
        projectOrInitiative: "SecOps",
        expectedStartDate: "2026-04-01",
        durationMonths: 12,
        isExtendable: false,
      },
      commercials: {
        engagementModelId: "tm",
        numberOfPeople: 1,
        estimatedMonthlyRate: 25000,
        budgetLineId: "bl-001",
      },
      justification: "Critical security coverage",
      status: "DRAFT",
      route: [],
      positions: [],
      history: [],
    };

    const route = buildRoute(mockLine, {
      requestorId: "usr-ahmed-k",
      requestorDepartmentId: "dept-digital-security",
    });

    expect(route).toHaveLength(4);
    expect(route[0].gate).toBe("LINE_MANAGER");
    expect(route[0].mode).toBe("REQUIRED");
    expect(route[0].decision).toBe("WAITING");

    expect(route[1].gate).toBe("DEPARTMENT_HEAD");
    expect(route[1].mode).toBe("REQUIRED");
    expect(route[1].decision).toBe("NOT_YET");

    expect(route[2].gate).toBe("HR");
    expect(route[2].mode).toBe("REQUIRED");
    expect(route[2].decision).toBe("NOT_YET");

    expect(route[3].gate).toBe("FINANCE_INFO");
    expect(route[3].mode).toBe("FOR_INFORMATION");
  });

  it("assigns two distinct Department Heads when lines belong to two different departments", () => {
    const lineInHr: RequestLine = {
      lineNo: "L1",
      assignment: {
        location: "Dubai",
        isRemoteOrHybrid: false,
        departmentOrgUnitId: "dept-hr",
        projectOrInitiative: "HR Transformation",
        expectedStartDate: "2026-03-01",
        durationMonths: 12,
        isExtendable: false,
      },
      commercials: {
        engagementModelId: "tm",
        numberOfPeople: 2,
        estimatedMonthlyRate: 22000,
        budgetLineId: "bl-hr-001",
      },
      justification: "HR platform specialists",
      status: "DRAFT",
      route: [],
      positions: [],
      history: [],
    };

    const lineInFinance: RequestLine = {
      lineNo: "L2",
      assignment: {
        location: "Dubai",
        isRemoteOrHybrid: true,
        departmentOrgUnitId: "dept-finance",
        projectOrInitiative: "ERP Modernisation",
        expectedStartDate: "2026-04-01",
        durationMonths: 6,
        isExtendable: false,
      },
      commercials: {
        engagementModelId: "tm",
        numberOfPeople: 1,
        estimatedMonthlyRate: 28000,
        budgetLineId: "bl-fin-001",
      },
      justification: "Finance ERP integration",
      status: "DRAFT",
      route: [],
      positions: [],
      history: [],
    };

    const route1 = buildRoute(lineInHr);
    const route2 = buildRoute(lineInFinance);

    const dhGate1 = route1.find((g) => g.gate === "DEPARTMENT_HEAD");
    const dhGate2 = route2.find((g) => g.gate === "DEPARTMENT_HEAD");

    expect(dhGate1).toBeDefined();
    expect(dhGate2).toBeDefined();

    // Dept Head for Line 1 (HR) is Omar Hassan
    expect(dhGate1?.approverName).toBe("Omar Hassan");
    // Dept Head for Line 2 (Finance) is Layla Noor
    expect(dhGate2?.approverName).toBe("Layla Noor");

    // Must be completely different individuals
    expect(dhGate1?.approverId).not.toBe(dhGate2?.approverId);
  });
});

describe("3. Line State Machine & Transition Rules", () => {
  it("allows Requestor to transition DRAFT -> PENDING_DEPT_APPROVAL, but blocks HR/Finance", () => {
    expect(canTransition("DRAFT", "PENDING_DEPT_APPROVAL", "REQUESTOR")).toBe(true);
    expect(canTransition("DRAFT", "PENDING_DEPT_APPROVAL", "HR")).toBe(false);
    expect(canTransition("DRAFT", "PENDING_DEPT_APPROVAL", "FINANCE")).toBe(false);
  });

  it("blocks DRAFT -> HR_APPROVED directly", () => {
    expect(canTransition("DRAFT", "HR_APPROVED", "REQUESTOR")).toBe(false);
    expect(canTransition("DRAFT", "HR_APPROVED", "SUPER_ADMIN")).toBe(false);
  });

  it("enforces Gate Order: Dept Head CANNOT approve until Line Manager has approved", () => {
    const lineWaitingOnLm: RequestLine = {
      lineNo: "L1",
      assignment: {} as any,
      commercials: {} as any,
      justification: "",
      status: "PENDING_DEPT_APPROVAL",
      route: [
        {
          gate: "LINE_MANAGER",
          approverId: "usr-sarah",
          approverName: "Sarah Ahmed",
          mode: "REQUIRED",
          decision: "WAITING",
        },
        {
          gate: "DEPARTMENT_HEAD",
          approverId: "usr-omar-h",
          approverName: "Omar Hassan",
          mode: "REQUIRED",
          decision: "NOT_YET",
        },
      ],
      positions: [],
      history: [],
    };

    // Department Head attempts to act while Line Manager is still WAITING -> MUST BE BLOCKED
    const dhCanAct = canTransition(
      "PENDING_DEPT_APPROVAL",
      "DEPT_APPROVED",
      "DEPARTMENT_HEAD",
      lineWaitingOnLm
    );
    expect(dhCanAct).toBe(false);

    // Line Manager can act
    const lmCanAct = canTransition(
      "PENDING_DEPT_APPROVAL",
      "PENDING_DEPT_APPROVAL",
      "LINE_MANAGER",
      lineWaitingOnLm
    );
    expect(lmCanAct).toBe(true);

    // Once Line Manager approves, Department Head CAN act
    const lineLmApproved: RequestLine = {
      ...lineWaitingOnLm,
      route: [
        {
          ...lineWaitingOnLm.route[0],
          decision: "APPROVED",
        },
        {
          ...lineWaitingOnLm.route[1],
          decision: "WAITING",
        },
      ],
    };

    const dhCanActNow = canTransition(
      "PENDING_DEPT_APPROVAL",
      "DEPT_APPROVED",
      "DEPARTMENT_HEAD",
      lineLmApproved
    );
    expect(dhCanActNow).toBe(true);
  });

  it("blocks Dept Head from acting again once decision has already been recorded (decision immutability)", () => {
    const lineAlreadyDecided: RequestLine = {
      lineNo: "L1",
      assignment: {} as any,
      commercials: {} as any,
      justification: "",
      status: "DEPT_APPROVED",
      route: [
        {
          gate: "LINE_MANAGER",
          approverId: "usr-sarah",
          approverName: "Sarah Ahmed",
          mode: "REQUIRED",
          decision: "APPROVED",
        },
        {
          gate: "DEPARTMENT_HEAD",
          approverId: "usr-omar-h",
          approverName: "Omar Hassan",
          mode: "REQUIRED",
          decision: "APPROVED", // Already decided!
        },
      ],
      positions: [],
      history: [],
    };

    // Cannot approve again
    expect(
      canTransition("PENDING_DEPT_APPROVAL", "DEPT_APPROVED", "DEPARTMENT_HEAD", lineAlreadyDecided)
    ).toBe(false);
  });

  it("blocks DEPT_APPROVED -> PENDING_HR_APPROVAL when positions are incomplete", () => {
    const lineWithIncompletePosition: RequestLine = {
      lineNo: "L1",
      assignment: {} as any,
      commercials: {} as any,
      justification: "",
      status: "DEPT_APPROVED",
      route: [],
      positions: [
        {
          positionNo: 1,
          isComplete: false, // NOT COMPLETE
          details: {} as any,
          roleFunding: {} as any,
          attachments: [],
          sourcingStatus: "OPEN",
        },
      ],
      history: [],
    };

    expect(
      canTransition("DEPT_APPROVED", "PENDING_HR_APPROVAL", "REQUESTOR", lineWithIncompletePosition)
    ).toBe(false);

    // When position is complete, transition is unlocked
    const lineWithCompletePosition: RequestLine = {
      ...lineWithIncompletePosition,
      positions: [
        {
          ...lineWithIncompletePosition.positions[0],
          isComplete: true,
        },
      ],
    };

    expect(
      canTransition("DEPT_APPROVED", "PENDING_HR_APPROVAL", "REQUESTOR", lineWithCompletePosition)
    ).toBe(true);
  });

  it("handles HR approval, return and rejection correctly", () => {
    const lineWaitingOnHr: RequestLine = {
      lineNo: "L1",
      assignment: {} as any,
      commercials: {} as any,
      justification: "",
      status: "PENDING_HR_APPROVAL",
      route: [
        {
          gate: "HR",
          approverId: "usr-aisha",
          approverName: "Aisha Al Nuaimi",
          mode: "REQUIRED",
          decision: "WAITING",
        },
      ],
      positions: [],
      history: [],
    };

    expect(canTransition("PENDING_HR_APPROVAL", "HR_APPROVED", "HR", lineWaitingOnHr)).toBe(true);
    expect(canTransition("PENDING_HR_APPROVAL", "RETURNED_BY_HR", "HR", lineWaitingOnHr)).toBe(true);
    expect(canTransition("PENDING_HR_APPROVAL", "REJECTED_BY_HR", "HR", lineWaitingOnHr)).toBe(true);
    // Requestor cannot approve HR stage
    expect(canTransition("PENDING_HR_APPROVAL", "HR_APPROVED", "REQUESTOR", lineWaitingOnHr)).toBe(
      false
    );
  });

  it("allows Requestor to withdraw any time BEFORE HR approval, but BLOCKS withdrawal after HR approval", () => {
    expect(canTransition("DRAFT", "WITHDRAWN", "REQUESTOR")).toBe(true);
    expect(canTransition("PENDING_DEPT_APPROVAL", "WITHDRAWN", "REQUESTOR")).toBe(true);
    expect(canTransition("DEPT_APPROVED", "WITHDRAWN", "REQUESTOR")).toBe(true);
    expect(canTransition("PENDING_HR_APPROVAL", "WITHDRAWN", "REQUESTOR")).toBe(true);

    // BLOCKED once HR approved or terminal
    expect(canTransition("HR_APPROVED", "WITHDRAWN", "REQUESTOR")).toBe(false);
    expect(canTransition("REJECTED_BY_HR", "WITHDRAWN", "REQUESTOR")).toBe(false);
    expect(canTransition("WITHDRAWN", "WITHDRAWN", "REQUESTOR")).toBe(false);
  });

  it("allows resubmission of RETURNED lines to the same approval stage", () => {
    expect(canTransition("RETURNED_BY_DEPT", "PENDING_DEPT_APPROVAL", "REQUESTOR")).toBe(true);
    expect(canTransition("RETURNED_BY_HR", "PENDING_HR_APPROVAL", "REQUESTOR")).toBe(true);
  });
});

describe("4. Request-Level Status Functional Derivation", () => {
  it("derives DRAFT when lines are empty or all in DRAFT", () => {
    expect(deriveRequestStatus([])).toBe("DRAFT");
    expect(
      deriveRequestStatus([
        { status: "DRAFT" } as RequestLine,
        { status: "DRAFT" } as RequestLine,
      ])
    ).toBe("DRAFT");
  });

  it("derives IN_PROGRESS when any submitted line is unfinished", () => {
    // One draft, one pending dept
    expect(
      deriveRequestStatus([
        { status: "DRAFT" } as RequestLine,
        { status: "PENDING_DEPT_APPROVAL" } as RequestLine,
      ])
    ).toBe("IN_PROGRESS");

    // One HR approved, one still waiting for HR
    expect(
      deriveRequestStatus([
        { status: "HR_APPROVED" } as RequestLine,
        { status: "PENDING_HR_APPROVAL" } as RequestLine,
      ])
    ).toBe("IN_PROGRESS");

    // One returned
    expect(
      deriveRequestStatus([
        { status: "RETURNED_BY_DEPT" } as RequestLine,
      ])
    ).toBe("IN_PROGRESS");
  });

  it("derives COMPLETED when every line is finished and at least one is HR_APPROVED", () => {
    // All lines HR approved
    expect(
      deriveRequestStatus([
        { status: "HR_APPROVED" } as RequestLine,
        { status: "HR_APPROVED" } as RequestLine,
      ])
    ).toBe("COMPLETED");

    // One HR approved and one withdrawn
    expect(
      deriveRequestStatus([
        { status: "HR_APPROVED" } as RequestLine,
        { status: "WITHDRAWN" } as RequestLine,
      ])
    ).toBe("COMPLETED");

    // One HR approved and one rejected by Dept
    expect(
      deriveRequestStatus([
        { status: "HR_APPROVED" } as RequestLine,
        { status: "REJECTED_BY_DEPT" } as RequestLine,
      ])
    ).toBe("COMPLETED");
  });

  it("derives CLOSED when every line is declined or withdrawn (none HR approved)", () => {
    expect(
      deriveRequestStatus([
        { status: "REJECTED_BY_DEPT" } as RequestLine,
        { status: "WITHDRAWN" } as RequestLine,
      ])
    ).toBe("CLOSED");

    expect(
      deriveRequestStatus([
        { status: "REJECTED_BY_HR" } as RequestLine,
      ])
    ).toBe("CLOSED");

    expect(
      deriveRequestStatus([
        { status: "WITHDRAWN" } as RequestLine,
        { status: "WITHDRAWN" } as RequestLine,
      ])
    ).toBe("CLOSED");
  });
});

describe("5. Position Auto-Creation on DEPT_APPROVED", () => {
  it("automatically creates one position per person with pre-filled details and 100% funding", () => {
    const approvedLine: RequestLine = {
      lineNo: "L1",
      assignment: {
        location: "Dubai",
        isRemoteOrHybrid: true,
        departmentOrgUnitId: "dept-hr",
        projectOrInitiative: "HR Transformation Program",
        expectedStartDate: "2026-03-01",
        durationMonths: 12,
        isExtendable: false,
      },
      commercials: {
        engagementModelId: "tm",
        numberOfPeople: 2,
        estimatedMonthlyRate: 22000,
        budgetLineId: "HR-TRF-001",
      },
      justification: "Critical ERP consultants",
      status: "DEPT_APPROVED",
      route: [],
      positions: [],
      history: [],
    };

    const roleDetails: RoleDetails = {
      jobTitle: "Oracle HCM Functional Consultant",
      category: "Enterprise Applications",
      roleType: "CONTRACTOR",
      experienceLevel: "Senior (5-8 years)",
      keySkills: ["Oracle Core HR", "Fast Formulas", "Payroll"],
      niceToHaveSkills: ["OTBI"],
    };

    const positions = createPositionsForApprovedLine(approvedLine, roleDetails);

    expect(positions).toHaveLength(2);

    const pos1 = positions[0];
    const pos2 = positions[1];

    expect(pos1.positionNo).toBe(1);
    expect(pos2.positionNo).toBe(2);

    // Pre-filled details
    expect(pos1.details.workLocation).toBe("Dubai");
    expect(pos1.details.isRemoteOrHybrid).toBe(true);
    expect(pos1.details.start).toBe("2026-03-01");
    expect(pos1.sourcingStatus).toBe("OPEN");
    expect(pos1.roleFunding.roleTitle).toBe("Oracle HCM Functional Consultant");

    // 100% funding allocation on the line's budget line
    // monthlyRate (22,000) * duration (12) = 264,000
    expect(pos1.roleFunding.allocations).toHaveLength(1);
    expect(pos1.roleFunding.allocations[0].budgetLineId).toBe("HR-TRF-001");
    expect(pos1.roleFunding.allocations[0].amount).toBe(264000);
  });
});

describe("6. Plain-Language Validators", () => {
  it("validates Role Details with friendly sentences and requires at least 3 key skills", () => {
    const invalidRole: RoleDetails = {
      jobTitle: "",
      category: "",
      roleType: "",
      experienceLevel: "",
      keySkills: ["Skill 1", "Skill 2"], // Less than 3
      niceToHaveSkills: [],
    };

    const result = validateRoleDetails(invalidRole);
    expect(result.isValid).toBe(false);
    expect(result.errorList).toContain("Please select or enter a position title.");
    expect(result.errorList).toContain("Please choose a category for this role.");
    expect(result.errorList).toContain("Please add at least 3 key skills required for this role.");

    const validRole: RoleDetails = {
      jobTitle: "Oracle HCM Functional Consultant",
      category: "Enterprise Applications",
      roleType: "CONTRACTOR",
      experienceLevel: "Senior",
      keySkills: ["Oracle HCM", "Fast Formula", "Workforce Life Cycle"],
      niceToHaveSkills: ["Absence Management"],
    };

    const validResult = validateRoleDetails(validRole);
    expect(validResult.isValid).toBe(true);
    expect(validResult.errorList).toHaveLength(0);
  });

  it("validates Request Line commercial inputs and 500-character justification limit", () => {
    const invalidLine: RequestLine = {
      lineNo: "L1",
      assignment: {
        location: "",
        isRemoteOrHybrid: false,
        departmentOrgUnitId: "",
        projectOrInitiative: "",
        expectedStartDate: "",
        durationMonths: 0,
        isExtendable: false,
      },
      commercials: {
        engagementModelId: "",
        numberOfPeople: 0,
        estimatedMonthlyRate: 0,
        budgetLineId: "",
      },
      justification: "A".repeat(501), // Exceeds 500 chars
      status: "DRAFT",
      route: [],
      positions: [],
      history: [],
    };

    const result = validateLine(invalidLine);
    expect(result.isValid).toBe(false);
    expect(result.errorList).toContain("Please choose a primary work location.");
    expect(result.errorList).toContain("Please enter a valid duration of at least 1 month.");
    expect(result.errorList).toContain("Please specify at least 1 person required.");
    expect(result.errorList).toContain("Justification must be 500 characters or fewer.");
  });

  it("validates Position funding equality against total commitment", () => {
    const position: Position = {
      positionNo: 1,
      details: {
        workLocation: "Dubai",
        isRemoteOrHybrid: false,
        start: "2026-03-01",
        end: "2027-02-28",
        jobGradeId: "jg-01",
        salaryMin: 20000,
        salaryMax: 24000,
        reportingTo: "Omar Hassan",
        candidateRoute: "OPEN_SOURCING",
      },
      roleFunding: {
        roleTitle: "Consultant",
        keyResponsibilities: "Deliver HCM",
        fundingRoute: "APPROVED_BUDGET",
        allocations: [
          { budgetLineId: "b1", amount: 200000 }, // Short by 64,000!
        ],
      },
      attachments: [],
      isComplete: false,
      sourcingStatus: "OPEN",
    };

    // Expected: 22,000 * 12 = 264,000
    const result = validatePosition(position, 12, 22000);
    expect(result.isValid).toBe(false);
    expect(result.errors.funding).toContain("Funding allocations must add up to the total position commitment");
    expect(result.errorList.length).toBeGreaterThan(0);
  });
});

describe("7. Mock Service & Development Personas", () => {
  beforeEach(async () => {
    await resetMockStorage();
  });

  it("lists initial seeded requests including the client screenshot case REQ-2026-0001", async () => {
    const requests = await listRequests();
    expect(requests.length).toBeGreaterThanOrEqual(6);

    const clientCase = requests.find((r) => r.requestNo === "REQ-2026-0001");
    expect(clientCase).toBeDefined();
    expect(clientCase?.roleDetails.jobTitle).toBe("Oracle HCM Functional Consultant");
    expect(clientCase?.lines[0].commercials.estimatedMonthlyRate).toBe(22000);
    expect(clientCase?.lines[0].commercials.numberOfPeople).toBe(2);
    expect(clientCase?.lines[0].commercials.budgetLineId).toBe("HR-TRF-001");
  });

  it("calculates pending action count for different user roles", async () => {
    // Line Manager has pending action on REQ-2026-0001
    const lmCount = await pendingCountForUser("usr-sarah", "LINE_MANAGER");
    expect(lmCount).toBeGreaterThan(0);

    // HR has pending action on REQ-2026-0003
    const hrCount = await pendingCountForUser("usr-aisha", "HR");
    expect(hrCount).toBeGreaterThan(0);
  });

  it("records status history when deciding a line", async () => {
    // Line Manager approves Line 1 on REQ-2026-0001
    const updated = await decideLine({
      requestId: "req-screenshot-001",
      lineNo: "L1",
      decision: "APPROVED",
      actorId: "usr-sarah",
      actorName: "Sarah Ahmed",
      actorRole: "LINE_MANAGER",
      comment: "Approved as requested for HR transformation.",
    });

    const l1 = updated.lines[0];
    const lmGate = l1.route.find((g) => g.gate === "LINE_MANAGER");
    expect(lmGate?.decision).toBe("APPROVED");
    expect(lmGate?.comment).toContain("Approved as requested");

    // History event must be appended
    expect(l1.history.length).toBeGreaterThan(0);
    const lastEvent = l1.history[l1.history.length - 1];
    expect(lastEvent.byName).toBe("Sarah Ahmed");
    expect(lastEvent.comment).toContain("Approved as requested");
  });
});
