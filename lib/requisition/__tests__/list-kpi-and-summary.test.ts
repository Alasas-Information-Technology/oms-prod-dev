import { describe, it, expect } from "vitest";
import {
  computeKpis,
  requestSummary,
  countPositions,
  getRequestAmount,
  isRequestOverBudget,
  deriveListStatus,
  ALL_MOCK_BUDGET_LINES,
} from "@/lib/requisition/mock-service";
import { generateDemoData } from "@/lib/requisition/demo/dataset";

const INITIAL_DEMO_REQUISITIONS = generateDemoData();

describe("TASK 4 — Data Consistency & KPI-to-Row Invariants", () => {
  it("budget lines are seeded with real allocated, consumed, reserved, and locked balances", () => {
    expect(ALL_MOCK_BUDGET_LINES.length).toBeGreaterThanOrEqual(6);

    for (const b of ALL_MOCK_BUDGET_LINES) {
      expect(b.budget).toBeGreaterThan(0);
      expect(b.consumed).toBeGreaterThan(0);
      expect(b.reserved).toBeGreaterThan(0);
      expect(b.locked).toBeGreaterThan(0);
      expect(b.available).toBeGreaterThan(0);
      // available formula invariant: budget - consumed - locked - reserved
      expect(b.available).toBe(b.budget - b.consumed - b.locked - b.reserved);
    }
  });

  it("one definition of countPositions is used across KPI, table, and summary pane", () => {
    for (const req of INITIAL_DEMO_REQUISITIONS) {
      const pos = countPositions(req);
      const summary = requestSummary(req, ALL_MOCK_BUDGET_LINES);

      // Summary pane resources must match countPositions
      expect(summary.resources).toBe(pos.requested);
      expect(summary.resourcesFilled).toBe(pos.filled);
      expect(pos.requested).toBeGreaterThanOrEqual(pos.filled);
    }
  });

  it("KPI figures strictly equal the sum of rows in scope across 5 scope/search/filter combinations", () => {
    const testScopes = [
      { name: "Full dataset", reqs: INITIAL_DEMO_REQUISITIONS },
      {
        name: "Digital Security department",
        reqs: INITIAL_DEMO_REQUISITIONS.filter(
          (r) => r.role?.orgUnit?.id === "dept-digital-security"
        ),
      },
      {
        name: "Omar Tariq persona",
        reqs: INITIAL_DEMO_REQUISITIONS.filter((r) => r.requestorId === "usr-omar"),
      },
      {
        name: "Search query 'analyst'",
        reqs: INITIAL_DEMO_REQUISITIONS.filter(
          (r) =>
            r.requestNo.toLowerCase().includes("analyst") ||
            r.title?.toLowerCase().includes("analyst") ||
            r.lines?.some((l) => l.designation?.name?.toLowerCase().includes("analyst"))
        ),
      },
      {
        name: "Ahmed K. (deliberate empty state)",
        reqs: [],
      },
    ];

    for (const { name, reqs } of testScopes) {
      const kpis = computeKpis(reqs, ALL_MOCK_BUDGET_LINES);

      // Requisitions count
      expect(kpis.requisitions.count, `${name}: requisitions count`).toBe(reqs.length);

      // Over budget count
      const expectedOverBudget = reqs.filter(isRequestOverBudget).length;
      expect(kpis.requisitions.overBudget, `${name}: over budget count`).toBe(
        expectedOverBudget
      );

      // Resources requested sum
      const expectedRequested = reqs.reduce(
        (sum, r) => sum + countPositions(r).requested,
        0
      );
      expect(kpis.resources.requested, `${name}: resources requested`).toBe(
        expectedRequested
      );

      // Resources filled sum
      const expectedFilled = reqs.reduce(
        (sum, r) => sum + countPositions(r).filled,
        0
      );
      expect(kpis.resources.filled, `${name}: resources filled`).toBe(expectedFilled);

      // Zero results show zeros
      if (reqs.length === 0) {
        expect(kpis.requisitions.count).toBe(0);
        expect(kpis.requisitions.overBudget).toBe(0);
        expect(kpis.resources.requested).toBe(0);
        expect(kpis.resources.filled).toBe(0);
        expect(kpis.budgetConsumed.amount).toBe(0);
        expect(kpis.budgetConsumed.allocated).toBe(0);
        expect(kpis.averageSalary.amount).toBe(0);
      } else {
        expect(kpis.budgetConsumed.allocated).toBeGreaterThan(0);
        expect(kpis.budgetConsumed.amount).toBeGreaterThan(0);
      }

      // Tab counts sum to the total scope
      const tabCounts = { approved: 0, inProcess: 0, rejected: 0, requireAction: 0 };
      reqs.forEach((r) => {
        const t = deriveListStatus(r);
        tabCounts[t]++;
      });
      const sumTabs =
        tabCounts.approved +
        tabCounts.inProcess +
        tabCounts.rejected +
        tabCounts.requireAction;
      expect(sumTabs, `${name}: sum of tab counts`).toBe(reqs.length);
    }
  });

  it("requestSummary returns complete data in the wireframe's contract order", () => {
    const req = INITIAL_DEMO_REQUISITIONS[0];
    const summary = requestSummary(req, ALL_MOCK_BUDGET_LINES);

    expect(summary.requestNo).toBe(req.requestNo);
    expect(summary.status.label).toBeTruthy();
    expect(summary.level.current).toBeGreaterThanOrEqual(1);
    expect(summary.level.of).toBeGreaterThanOrEqual(summary.level.current);

    expect(summary.budget.budget).toBeGreaterThan(0);
    expect(summary.budget.consumed).toBeGreaterThan(0);
    expect(summary.budget.available).toBeGreaterThan(0);
    expect(summary.budget.inApproval).toBeGreaterThan(0);

    expect(summary.resources).toBeGreaterThan(0);
    expect(summary.designations.length).toBeGreaterThan(0);
    expect(summary.designations[0].code).toBeTruthy();
    expect(summary.designations[0].positions).toBeGreaterThan(0);

    expect(summary.totalBudget.min).toBeGreaterThan(0);
    expect(summary.totalBudget.max).toBeGreaterThanOrEqual(summary.totalBudget.min);
    expect(summary.totalBudget.basis).toBe("PER_MONTH");
    expect(summary.estimate).toBeGreaterThan(0);

    expect(summary.route.length).toBeGreaterThan(0);
  });
});
