import { describe, it, expect } from "vitest";
import { deriveListStatus, computeKpis, requestSummary, lookupOrgUnits } from "./mock-service";
import { RequisitionDetail } from "@/components/oms/requests/foundation/requisition.types";

describe("Mock Service List Functions", () => {
  it("deriveListStatus computes correct tab based on line statuses", () => {
    expect(deriveListStatus({ lines: [] } as any)).toBe("inProcess");

    expect(deriveListStatus({ lines: [{ status: "SENT_BACK" }] } as any)).toBe("requireAction");

    expect(deriveListStatus({ lines: [{ status: "HR_APPROVED" }] } as any)).toBe("approved");

    expect(deriveListStatus({ lines: [{ status: "DECLINED" }, { status: "WITHDRAWN" }] } as any)).toBe("rejected");

    expect(deriveListStatus({ lines: [{ status: "DRAFT" }] } as any)).toBe("inProcess");
  });

  it("computeKpis returns accurate aggregates", () => {
    const requests = [
      {
        lines: [
          { status: "DRAFT", numberOfPositions: 2, grade: { minSalary: 1000, maxSalary: 2000 }, budget: { over: true } }
        ]
      },
      {
        lines: [
          { status: "HR_APPROVED", numberOfPositions: 1, grade: { minSalary: 3000, maxSalary: 5000 }, budget: { over: false } }
        ]
      }
    ] as any;
    
    const budgetLines = [
      { id: "b1", budget: 10000, consumed: 2000, locked: 1000 }
    ];

    const kpis = computeKpis(requests, budgetLines);
    expect(kpis.requisitions.count).toBe(2);
    expect(kpis.requisitions.overBudget).toBe(1);
    expect(kpis.resources.requested).toBe(3);
    expect(kpis.resources.filled).toBe(1);
    expect(kpis.averageSalary.amount).toBe(2333);
    expect(kpis.budgetConsumed.amount).toBe(3000);
    expect(kpis.budgetConsumed.allocated).toBe(10000);
  });

  it("requestSummary aggregates correctly", () => {
    const req = {
      requestNo: "REQ-001",
      title: "Test Req",
      lines: [
        {
          designation: { code: "DSG1", name: "Designer" },
          grade: { minSalary: 1000, maxSalary: 2000 },
          numberOfPositions: 2,
          budget: { estimate: 5000, lineId: "b1", over: false }
        }
      ]
    } as any;
    const budgetLines = [{ id: "b1", budget: 10000, consumed: 2000, available: 8000 }];

    const summary = requestSummary(req, budgetLines);
    expect(summary.requestNo).toBe("REQ-001");
    expect(summary.status.tab).toBe("IN_PROCESS");
    expect(summary.resources).toBe(2);
    expect(summary.estimate).toBe(5000);
    expect(summary.totalBudget.min).toBe(2000);
    expect(summary.totalBudget.max).toBe(4000);
    expect(summary.budget.budget).toBe(10000);
  });

  it("lookupOrgUnits filters by type and parent", () => {
    const orgs = lookupOrgUnits("ORGANIZATION");
    expect(orgs.every(o => o.type === "ORGANIZATION")).toBe(true);

    const depts = lookupOrgUnits("DEPARTMENT", "org-dafza");
    expect(depts.every(d => d.type === "DEPARTMENT" && d.parentId === "org-dafza")).toBe(true);
  });
});
