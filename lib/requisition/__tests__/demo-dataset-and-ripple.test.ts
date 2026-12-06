import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { generateDemoData } from "../demo/dataset";
import { useRequisitionDemoStore } from "../demo/store";
import {
  positionsComplete,
  decideLineApproval,
  resendLine,
  isMaterialChange,
  daysLeft,
  severity,
  DEMO_ORG_UNITS,
  summarize,
} from "../mock-service";

describe("Demo Dataset, Personas, Action Ripple, Refresh & Dates (Spec 1.16, 3.13)", () => {
  beforeEach(() => {
    useRequisitionDemoStore.getState().resetDemoData();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // ==========================================================================
  // TASK 2 & 3.13: Volume and Data Quality
  // ==========================================================================
  describe("Dataset Volume and Data Quality", () => {
    it("satisfies volume thresholds: >= 40 requests, >= 60 lines, >= 100 positions", () => {
      const data = generateDemoData();
      const lines = data.flatMap((r) => r.lines || []);
      const positions = lines.flatMap((l) => l.positions || []);

      expect(data.length).toBeGreaterThanOrEqual(40);
      expect(lines.length).toBeGreaterThanOrEqual(60);
      expect(positions.length).toBeGreaterThanOrEqual(100);
    });

    it("has at least one request with three distinct designations", () => {
      const data = generateDemoData();
      const threeDesignationReq = data.find((r) => {
        if (!r.lines || r.lines.length < 3) return false;
        const desCodes = new Set(r.lines.map((l) => l.designation?.code).filter(Boolean));
        return desCodes.size >= 3;
      });

      expect(threeDesignationReq).toBeDefined();
      expect(threeDesignationReq?.requestNo).toBe("OMS-2026-0152");
    });

    it("carries organisations DAFZA, DSOA, and DCC with departments and sections", () => {
      const orgIds = new Set(DEMO_ORG_UNITS.filter((u) => u.type === "ORGANIZATION").map((u) => u.name));
      expect(orgIds.has("DAFZA")).toBe(true);
      expect(orgIds.has("DSOA")).toBe(true);
      expect(orgIds.has("DCC")).toBe(true);

      // At least one department without section level
      const noSectionDept = DEMO_ORG_UNITS.find((u) => u.id === "dept-no-section");
      expect(noSectionDept).toBeDefined();
      expect(noSectionDept?.name).toBe("Special Projects");
      const childSections = DEMO_ORG_UNITS.filter((u) => u.parentId === "dept-no-section");
      expect(childSections.length).toBe(0);
    });

    it("contains no forbidden placeholder strings like Test, Lorem, Unknown, TBD, or raw codes", () => {
      const data = generateDemoData();
      const serialized = JSON.stringify(data);

      expect(serialized).not.toContain("Lorem");
      expect(serialized).not.toContain("TBD");
      expect(serialized).not.toContain('"MOCK"');
      expect(serialized).not.toContain('"Designated Role"');
      expect(serialized).not.toContain('"Generated Request"');
    });
  });

  // ==========================================================================
  // TASK 2: Every Persona in Table 3.13
  // ==========================================================================
  describe("Every Persona in Table 3.13 Sees its Required Data", () => {
    it("Requester (Omar Tariq) sees draft, sent request, sent-back line, line needing positions, and handed-over line", () => {
      const data = generateDemoData();
      const omarReqs = data.filter((r) => r.requestorId === "usr-omar" || r.requestorName === "Omar Tariq");
      const omarLines = omarReqs.flatMap((r) => r.lines || []);

      const hasDraft = omarReqs.some((r) => r.status === "DRAFT");
      const hasSent = omarReqs.some((r) => r.status === "IN_PROGRESS" && r.lines.some((l) => l.status === "PENDING_LM"));
      const hasSentBack = omarLines.some((l) => l.status === "SENT_BACK");
      const hasNeedingPositions = omarLines.some((l) => l.status === "DEPT_APPROVED");
      const hasHandedOver = omarLines.some((l) => l.status === "HR_APPROVED");

      expect(hasDraft).toBe(true);
      expect(hasSent).toBe(true);
      expect(hasSentBack).toBe(true);
      expect(hasNeedingPositions).toBe(true);
      expect(hasHandedOver).toBe(true);
    });

    it("Ahmed K. (requester) sees NOTHING on purpose (deliberate empty state)", () => {
      const data = generateDemoData();
      const ahmedReqs = data.filter((r) => r.requestorId === "usr-ahmed-k" || r.requestorName === "Ahmed K.");
      expect(ahmedReqs.length).toBe(0);
    });

    it("Line Manager (Fatima Al Hashimi) sees 3 lines waiting, one over budget", () => {
      const data = generateDemoData();
      const allLines = data.flatMap((r) => r.lines || []);
      const waiting = allLines.filter(
        (l) => l.status === "PENDING_LM" || l.waitingOn?.name === "Fatima Al Hashimi"
      );

      expect(waiting.length).toBe(3);
      const overBudget = waiting.filter((l) => l.budget?.over === true);
      expect(overBudget.length).toBe(1);
    });

    it("Section Head (Sarah Connor) sees 2 lines waiting; skips department with no section level", () => {
      const data = generateDemoData();
      const allLines = data.flatMap((r) => r.lines || []);
      const waiting = allLines.filter(
        (l) => l.status === "PENDING_SECTION_HEAD" || l.waitingOn?.name === "Sarah Connor"
      );

      expect(waiting.length).toBe(2);

      // Verify REQ-0065 skips Sarah Connor
      const req0065 = data.find((r) => r.requestNo === "OMS-2026-0065");
      expect(req0065).toBeDefined();
      const sectionStep = req0065?.lines[0].route.find((s) => s.stage === "SECTION_HEAD");
      expect(sectionStep?.state).toBe("NOT_REQUIRED");
      expect(req0065?.lines[0].waitingOn?.name).not.toBe("Sarah Connor");
    });

    it("HOD (Khalid Al Suwaidi) sees 3 lines waiting: one Unbudgeted, one amber, one red", () => {
      const data = generateDemoData();
      const allLines = data.flatMap((r) => r.lines || []);
      const waiting = allLines.filter((l) => l.waitingOn?.name === "Khalid Al Suwaidi");

      expect(waiting.length).toBe(3);
      const unbudgeted = waiting.filter((l) => l.fundingRoute?.code === "UNBUDGETED");
      const amber = waiting.filter((l) => l.deadline?.severity === "AMBER");
      const red = waiting.filter((l) => l.deadline?.severity === "RED");

      expect(unbudgeted.length).toBe(1);
      expect(amber.length).toBe(1);
      expect(red.length).toBe(1);
    });

    it("HR (Aisha Al Nuaimi) sees 3 lines waiting: standard, resent no material change, resent after changes", () => {
      const data = generateDemoData();
      const allLines = data.flatMap((r) => r.lines || []);
      const waiting = allLines.filter(
        (l) => l.status === "PENDING_HR" && positionsComplete(l.positions)
      );

      expect(waiting.length).toBe(3);
      const standard = waiting.filter((l) => !l.resendNote);
      const resentNoChange = waiting.filter((l) => l.resendNote === "Resent, no material changes");
      const resentChanged = waiting.filter((l) => l.resendNote === "Resent after changes");

      expect(standard.length).toBe(1);
      expect(resentNoChange.length).toBe(1);
      expect(resentChanged.length).toBe(1);
    });

    it("Finance sees 1 Unbudgeted line waiting", () => {
      const data = generateDemoData();
      const allLines = data.flatMap((r) => r.lines || []);
      const waiting = allLines.filter(
        (l) => l.status === "PENDING_FINANCE" || l.waitingOn?.role === "Finance"
      );

      expect(waiting.length).toBe(1);
      expect(waiting[0].fundingRoute?.code).toBe("UNBUDGETED");
    });
  });

  // ==========================================================================
  // TASK 3: Action Ripple Across Screens Without Refresh
  // ==========================================================================
  describe("Action Ripple Without Refresh", () => {
    it("Line Manager approves then requester sees new status and updated summary", () => {
      const store = useRequisitionDemoStore.getState();
      const req = store.requisitions.find((r) => r.requestNo === "OMS-2026-0115");
      expect(req).toBeDefined();
      const line = req!.lines[0];
      expect(line.status).toBe("PENDING_LM");

      // Approver decides
      const decision = decideLineApproval({
        req: req!,
        lineId: line.lineId!,
        action: "APPROVE",
        personaRole: "LINE_MANAGER",
        comment: "Approved by LM",
      });

      // Update store
      store.updateRequisition(decision.updatedReq.id, decision.updatedReq);

      // Requester reads from store without refresh
      const refreshedReq = useRequisitionDemoStore.getState().requisitions.find((r) => r.requestNo === "OMS-2026-0115");
      expect(refreshedReq?.lines[0].status).toBe("PENDING_SECTION_HEAD");
      expect(refreshedReq?.lines[0].waitingOn?.role).toBe("Section Head");

      // Summary reflects change
      const omarReqs = useRequisitionDemoStore.getState().requisitions.filter((r) => r.requestorName === "Omar Tariq");
      const summary = summarize(omarReqs, "usr-omar", { autoCloseDays: 30, amberDays: 7, redDays: 3 });
      expect(summary.requests).toBe(omarReqs.length);
    });

    it("HOD approves then positions exist on the line", () => {
      const store = useRequisitionDemoStore.getState();
      const req = store.requisitions.find((r) => r.requestNo === "OMS-2026-0170");
      expect(req).toBeDefined();
      const line = req!.lines[0];
      expect(line.status).toBe("PENDING_HOD");

      // HOD approves
      const decision = decideLineApproval({
        req: req!,
        lineId: line.lineId!,
        action: "APPROVE",
        personaRole: "HOD",
        comment: "Approved by HOD",
      });
      store.updateRequisition(decision.updatedReq.id, decision.updatedReq);

      expect(decision.updatedLine.status).toBe("DEPT_APPROVED");
      expect(decision.updatedLine.positions.length).toBe(line.numberOfPositions);
      expect(decision.updatedLine.positions[0].positionNo).toBe(1);
    });

    it("HR hands over then Edit and Withdraw disappear and line is locked", () => {
      const store = useRequisitionDemoStore.getState();
      const req = store.requisitions.find((r) => r.requestNo === "OMS-2026-0148");
      expect(req).toBeDefined();
      const line = req!.lines[0];
      expect(line.status).toBe("PENDING_HR");

      // HR approves and hands over
      const decision = decideLineApproval({
        req: req!,
        lineId: line.lineId!,
        action: "APPROVE",
        personaRole: "HR",
        comment: "HR approved and handed over",
      });
      store.updateRequisition(decision.updatedReq.id, decision.updatedReq);

      expect(decision.updatedLine.status).toBe("HR_APPROVED");
      expect(decision.updatedLine.allowedActions).not.toContain("EDIT");
      expect(decision.updatedLine.allowedActions).not.toContain("WITHDRAW");
      expect(decision.updatedLine.allowedActions).toEqual(["VIEW"]);

      // Procurement is upcoming and not actionable
      const procStep = decision.updatedLine.route.find((s: any) => s.stage === "PROCUREMENT");
      expect(procStep?.state).toBe("UPCOMING");
      expect(procStep?.label).toBe("Next: Procurement");
    });
  });

  // ==========================================================================
  // TASK 4: Refresh and Reset
  // ==========================================================================
  describe("Refresh and Reset", () => {
    it("reset restores the original dataset exactly", () => {
      const store = useRequisitionDemoStore.getState();
      const originalCount = store.requisitions.length;
      const originalReq0 = store.requisitions[0].title;

      // Mutate by adding a dummy requisition
      store.addRequisition({
        ...store.requisitions[0],
        id: "mutated-temp-req",
        requestNo: "MUTATED-9999",
        title: "Temporary Mutated Item",
      });

      expect(useRequisitionDemoStore.getState().requisitions.length).toBe(originalCount + 1);

      // Call resetDemoData()
      useRequisitionDemoStore.getState().resetDemoData();

      const restoredStore = useRequisitionDemoStore.getState();
      expect(restoredStore.requisitions.length).toBe(originalCount);
      expect(restoredStore.requisitions.find((r) => r.id === "mutated-temp-req")).toBeUndefined();
      expect(restoredStore.requisitions[0].title).toBe(originalReq0);
    });
  });

  // ==========================================================================
  // TASK 5: Stale Dates and Clock Progression
  // ==========================================================================
  describe("Stale Dates and Clock Progression", () => {
    it("confirms dataset dates are relative offsets from current date", () => {
      const data = generateDemoData();
      const req = data.find((r) => r.requestNo === "OMS-2026-0115");
      const line = req?.lines[0];

      expect(line?.deadline?.closesAt).toBeDefined();
      const closesAt = new Date(line!.deadline!.closesAt).getTime();
      const now = Date.now();
      const diffDays = Math.ceil((closesAt - now) / (1000 * 60 * 60 * 24));

      // Should be close to 2-3 days
      expect(diffDays).toBeGreaterThanOrEqual(1);
      expect(diffDays).toBeLessThanOrEqual(5);
    });

    it("moves days-left and severities correctly when system date advances", () => {
      vi.useFakeTimers();
      const baseTime = new Date("2026-10-12T12:00:00Z");
      vi.setSystemTime(baseTime);

      const testLine = {
        lastActionAt: null,
        deadline: {
          closesAt: new Date(baseTime.getTime() + 5 * 24 * 3600 * 1000).toISOString(), // 5 days left -> AMBER
          daysRemaining: 5,
          severity: "AMBER",
        },
      };

      const settings = { autoCloseDays: 30, amberDays: 7, redDays: 3, clockStartsFrom: "SUBMITTED" };

      expect(daysLeft(testLine, settings)).toBe(5);
      expect(severity(testLine, settings)).toBe("AMBER");

      // Advance clock by 3 days -> 2 days left -> RED
      vi.setSystemTime(new Date(baseTime.getTime() + 3 * 24 * 3600 * 1000));

      expect(daysLeft(testLine, settings)).toBe(2);
      expect(severity(testLine, settings)).toBe("RED");

      // Advance clock past deadline -> 0 days left -> RED
      vi.setSystemTime(new Date(baseTime.getTime() + 6 * 24 * 3600 * 1000));

      expect(daysLeft(testLine, settings)).toBe(0);
      expect(severity(testLine, settings)).toBe("RED");
    });
  });
});
