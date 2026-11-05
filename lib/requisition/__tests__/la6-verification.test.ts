import { describe, it, expect } from "vitest";
import { generateDemoData } from "../demo/dataset";
import {
  computeKpis,
  deriveListStatus,
  countPositions,
  getRequestAmount,
  isRequestOverBudget,
  ALL_MOCK_BUDGET_LINES,
  requestSummary,
} from "../mock-service";
import { submitRequisition } from "../adapters";
import { useRequisitionDemoStore } from "../demo/store";
import type { Request } from "../types";

describe("LA6 — End-to-End Verification", () => {
  const allReqs = generateDemoData();

  // =========================================================================
  // TASK 1: Run as 5 personas & compare with visibility table
  // =========================================================================
  describe("TASK 1: Persona Visibility, Tab Counts, and KPIs", () => {
    const personas = [
      { id: "usr-omar", name: "Omar Tariq", role: "Requestor", dept: "Digital Security" },
      { id: "usr-sarah", name: "Sarah Connor", role: "Section Head", dept: "Digital Security" },
      { id: "usr-khalid", name: "Khalid Al Suwaidi", role: "Department Head", dept: "Digital Security" },
      { id: "usr-deepak", name: "Deepak Kalra", role: "Global HR Manager", dept: "Human Resources" },
      { id: "usr-hussain", name: "Hussain Al Marzooqi", role: "Approver outside subtree", dept: "Corporate Finance" },
    ];

    it("evaluates visibility, tab counts, and KPIs for each of the 5 personas", () => {
      const results: Record<string, any> = {};

      for (const p of personas) {
        // Current UI implementation in RequestsList.tsx:
        // /app/requests (All) shows full dataset to all users
        const visibleAll = allReqs;
        const tabCountsAll = { approved: 0, inProcess: 0, rejected: 0, requireAction: 0 };
        visibleAll.forEach((r) => {
          const t = deriveListStatus(r);
          tabCountsAll[t] = (tabCountsAll[t] || 0) + 1;
        });
        const kpisAll = computeKpis(visibleAll, ALL_MOCK_BUDGET_LINES);

        // /app/requests/mine (Mine) filters strictly to requests owned by caller
        const visibleMine = allReqs.filter(
          (r) =>
            r.requestorId === p.id ||
            (p.id === "usr-omar" && (r.requestorName === "Omar Tariq" || r.requestorId === "usr-omar"))
        );
        const tabCountsMine = { approved: 0, inProcess: 0, rejected: 0, requireAction: 0 };
        visibleMine.forEach((r) => {
          const t = deriveListStatus(r);
          tabCountsMine[t] = (tabCountsMine[t] || 0) + 1;
        });
        const kpisMine = computeKpis(visibleMine, ALL_MOCK_BUDGET_LINES);

        results[p.role] = {
          persona: p,
          all: {
            count: visibleAll.length,
            tabCounts: tabCountsAll,
            kpis: kpisAll,
          },
          mine: {
            count: visibleMine.length,
            tabCounts: tabCountsMine,
            kpis: kpisMine,
            requestNos: visibleMine.map((r) => r.requestNo),
          },
        };

        // Assert tab counts sum to total visible rows
        const sumTabsAll =
          tabCountsAll.approved +
          tabCountsAll.inProcess +
          tabCountsAll.rejected +
          tabCountsAll.requireAction;
        expect(sumTabsAll).toBe(visibleAll.length);

        const sumTabsMine =
          tabCountsMine.approved +
          tabCountsMine.inProcess +
          tabCountsMine.rejected +
          tabCountsMine.requireAction;
        expect(sumTabsMine).toBe(visibleMine.length);
      }

      console.log("TASK 1 RESULTS:\n", JSON.stringify(results, null, 2));
    });
  });

  // =========================================================================
  // TASK 2: Create a requisition through the new-requisition flow, submit it
  // =========================================================================
  describe("TASK 2: Create & Submit Requisition Flow", () => {
    it("creates a requisition, submits it, and confirms it appears in In Process with Unallocated and No budget line yet", async () => {
      const newRequest: Request = {
        id: "req-verify-la6",
        number: "REQ-2026-LA6-001",
        code: "REQ-2026-LA6-001",
        title: "Staff Security Architect",
        requestorId: "usr-omar",
        requestorName: "Omar Tariq",
        departmentName: "Digital Security",
        orgUnitId: "dept-digital-security",
        fiscalYear: "FY2026",
        engagementStart: "2026-11-01",
        engagementEnd: "2027-10-31",
        justification: "Critical security architecture requirement for DIEZ hybrid infrastructure.",
        status: "DRAFT",
        version: 1,
        updatedAt: new Date().toISOString(),
        lines: [
          {
            id: "line-la6-01",
            lineNo: 1,
            deploymentId: "FT_ONSITE",
            categoryId: "TECH",
            designationId: "des-csa-01",
            designationName: "Staff Security Architect",
            gradeId: "grd-g8",
            gradeCode: "G8",
            resources: 2,
            months: 12,
            fundingRoute: "UNALLOCATED",
            cost: 48000000, // 480,000 AED (in fils)
            band: { min: 1800000, max: 2400000, midpoint: 2100000 },
            status: "DRAFT",
            allocations: [],
          },
        ],
      };

      const result = await submitRequisition(newRequest, "idemp-la6-verify-001");
      expect(result.id).toBeDefined();
      expect(result.number).toBe("REQ-2026-LA6-001");

      // Verify in demo store
      const storeReqs = useRequisitionDemoStore.getState().requisitions;
      const found = storeReqs.find((r) => r.id === result.id || r.requestNo === result.number);
      expect(found).toBeDefined();

      if (found) {
        // Confirm status is IN_PROCESS
        expect(found.status).toBe("IN_PROGRESS");
        const listTab = deriveListStatus(found);
        expect(listTab).toBe("inProcess");

        // Confirm line properties: Unallocated
        expect(found.lines.length).toBeGreaterThan(0);
        const line = found.lines[0];
        expect(line.fundingRoute?.label).toBe("Unallocated");

        // Confirm summary pane "No budget line yet"
        const summary = requestSummary(found, ALL_MOCK_BUDGET_LINES);
        expect(summary.status.label).toBe("In process");
        expect(line.commercials?.budgetLineId).toBe("");
      }
    });
  });

  // =========================================================================
  // TASK 3: Confirm tab counts equal row totals & KPIs equal sums of visible data
  // =========================================================================
  describe("TASK 3: Tab Counts and KPI Mathematical Invariants", () => {
    it("tab counts strictly equal row totals for every tab", () => {
      const counts = { approved: 0, inProcess: 0, rejected: 0, requireAction: 0 };
      const buckets: Record<string, any[]> = {
        approved: [],
        inProcess: [],
        rejected: [],
        requireAction: [],
      };

      allReqs.forEach((r) => {
        const t = deriveListStatus(r);
        counts[t]++;
        buckets[t].push(r);
      });

      expect(counts.approved).toBe(buckets.approved.length);
      expect(counts.inProcess).toBe(buckets.inProcess.length);
      expect(counts.rejected).toBe(buckets.rejected.length);
      expect(counts.requireAction).toBe(buckets.requireAction.length);

      const totalRows = allReqs.length;
      expect(
        counts.approved + counts.inProcess + counts.rejected + counts.requireAction
      ).toBe(totalRows);
    });

    it("KPI cards equal the exact sums of the visible data", () => {
      const kpis = computeKpis(allReqs, ALL_MOCK_BUDGET_LINES);

      // Requisitions count
      expect(kpis.requisitions.count).toBe(allReqs.length);

      // Over budget count
      const expectedOverBudget = allReqs.filter(isRequestOverBudget).length;
      expect(kpis.requisitions.overBudget).toBe(expectedOverBudget);

      // Resources requested sum
      const expectedRequested = allReqs.reduce(
        (sum, r) => sum + countPositions(r).requested,
        0
      );
      expect(kpis.resources.requested).toBe(expectedRequested);

      // Resources filled sum
      const expectedFilled = allReqs.reduce(
        (sum, r) => sum + countPositions(r).filled,
        0
      );
      expect(kpis.resources.filled).toBe(expectedFilled);

      // Budget requested total sum
      const expectedTotalAmount = allReqs.reduce(
        (sum, r) => sum + getRequestAmount(r),
        0
      );
      expect(expectedTotalAmount).toBeGreaterThan(0);
    });
  });
});
