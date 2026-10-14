/**
 * Test Suite for Requisition NR6 (Review and Send, Readiness, Confirmation Modal, Submission Stub & Demo Store)
 * Specification: docs/NEW-REQUISITION-UI.md (Section 7, NR6 Tasks 1 - 5)
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import React from "react";
import ReactDOMServer from "react-dom/server";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ open, children }: any) => (open ? <div data-testid="dialog-root">{children}</div> : null),
  DialogContent: ({ children, className }: any) => <div className={className}>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children, className }: any) => <div className={className}>{children}</div>,
}));
import {
  requestReadiness,
  reviewSummaryTotals,
  months,
} from "../services";
import { submitRequisition } from "../adapters";
import { localDraftRepository } from "../repository";
import { useRequisitionDemoStore } from "../demo/store";
import { Step3ReviewAndSend } from "@/components/oms/requests/ui/Step3ReviewAndSend";
import type { Request, Line, BudgetLineOption } from "../types";

describe("NR6: Review and Send Flow", () => {
  const sampleBudgetLines: BudgetLineOption[] = [
    {
      id: "bgt-cyber-01",
      code: "CS-01",
      name: "Cybersecurity Services FY2026",
      departmentId: "dept-digital-security",
      fiscalYear: 2026,
      budget: 100_000_000,
      reserved: 10_000_000,
      locked: 20_000_000,
      consumed: 20_000_000,
      available: 50_000_000, // AED 500,000.00
      isOpen: true,
    },
    {
      id: "bgt-infra-02",
      code: "INFRA-02",
      name: "Cloud Infrastructure FY2026",
      departmentId: "dept-digital-security",
      fiscalYear: 2026,
      budget: 50_000_000,
      reserved: 5_000_000,
      locked: 5_000_000,
      consumed: 10_000_000,
      available: 30_000_000, // AED 300,000.00
      isOpen: true,
    },
  ];

  const validLine1: Line = {
    id: "line-valid-1",
    lineNo: 1,
    deploymentId: "dep-ons-rem",
    categoryId: "cat-it-sec",
    designationId: "des-soc-analyst",
    gradeId: "grd-g7",
    candidateRoute: "UNKNOWN",
    fundingRoute: "BUDGETED",
    band: { min: 20_000_00, max: 30_000_00, midpoint: 25_000_00 },
    allocations: [{ budgetLineId: "bgt-cyber-01", amount: 300_000_00 }],
    status: "COMPLETE",
  };

  const validLine2: Line = {
    id: "line-valid-2",
    lineNo: 2,
    deploymentId: "dep-ons-rem",
    categoryId: "cat-it-sec",
    designationId: "des-infosec-eng",
    gradeId: "grd-g8",
    candidateRoute: "KNOWN",
    fundingRoute: "UNBUDGETED",
    band: { min: 30_000_00, max: 40_000_00, midpoint: 35_000_00 },
    allocations: [],
    status: "COMPLETE",
  };

  const completeRequest: Request = {
    id: "req-nr6-test",
    number: "REQ-2026-9999",
    title: "Senior Cybersecurity Operations Expansion",
    engagementStart: "2026-09-01",
    engagementEnd: "2027-08-31", // 12 months
    justification: "Critical expansion to ensure around-the-clock threat mitigation for digital infrastructure.",
    requestorId: "usr-omar",
    requestorName: "Omar Tariq",
    lines: [validLine1, validLine2],
    version: 1,
    updatedAt: "2026-10-14T10:00:00Z",
    status: "DRAFT",
    orgUnitName: "Dubai Integrated Economic Zones (DIEZ)",
    departmentName: "Digital Security",
    fiscalYear: "FY2026",
  };

  beforeEach(() => {
    if (typeof localStorage !== "undefined") {
      localStorage.clear();
    }
  });

  describe("TASK 1 & TASK 2: Readiness Evaluation & Review Totals", () => {
    it("reports incomplete when title or justification is missing", () => {
      const incomplete = { ...completeRequest, title: "Hi", justification: "Too short" };
      const readiness = requestReadiness(incomplete);

      expect(readiness.isReady).toBe(false);
      expect(readiness.issues.some((i) => i.fieldId === "req-title")).toBe(true);
      expect(readiness.issues.some((i) => i.fieldId === "req-justification")).toBe(true);
    });

    it("reports incomplete when request has no lines", () => {
      const incomplete = { ...completeRequest, lines: [] };
      const readiness = requestReadiness(incomplete);

      expect(readiness.isReady).toBe(false);
      expect(readiness.issues.some((i) => i.step === 2)).toBe(true);
    });

    it("reports incomplete when a line is missing candidate route or has unbalanced allocations", () => {
      const lineWithMissingRoute: Line = {
        ...validLine1,
        candidateRoute: "UNKNOWN",
        fundingRoute: "BUDGETED",
        allocations: [{ budgetLineId: "bgt-cyber-01", amount: 100_000_00 }], // 100k vs 300k estimate -> unbalanced
      };
      const incomplete = { ...completeRequest, lines: [lineWithMissingRoute] };
      const readiness = requestReadiness(incomplete);

      expect(readiness.isReady).toBe(false);
      expect(readiness.issues.some((i) => i.lineIndex === 0 && i.step === 2)).toBe(true);
    });

    it("reports ready with complete checklist when all fields and lines are valid", () => {
      const readiness = requestReadiness(completeRequest);

      expect(readiness.isReady).toBe(true);
      expect(readiness.issues).toHaveLength(0);
      expect(readiness.readyItems).toContain("Request details complete");
      expect(readiness.readyItems).toContain("All 2 lines complete");
      expect(readiness.readyItems).toContain("Funding allocated");
    });

    it("calculates commercial totals and per-budget-line impact via reviewSummaryTotals", () => {
      const totals = reviewSummaryTotals(completeRequest, sampleBudgetLines);

      // Line 1: 25,000 * 12 = 300,000 AED (30,000,000 fils)
      // Line 2: 35,000 * 12 = 420,000 AED (42,000,000 fils)
      // Total: 72,000,000 fils
      expect(totals.totalEstimate).toBe(72_000_000);
      expect(totals.countBudgeted).toBe(1);
      expect(totals.countUnbudgeted).toBe(1);
      expect(totals.countUnallocated).toBe(0);
      expect(totals.hasUnbudgeted).toBe(true);

      // Budget impact check
      expect(totals.budgetImpact).toHaveLength(1);
      const impact = totals.budgetImpact[0];
      expect(impact.budgetLineId).toBe("bgt-cyber-01");
      expect(impact.reservedByThisRequest).toBe(30_000_000);
      expect(impact.available).toBe(50_000_000);
      expect(impact.over).toBe(false);
    });

    it("flags budget line overrun when requested exceeds available without blocking", () => {
      // Available in bgt-cyber-01 is 50,000,000 fils. Let's allocate 60,000,000 fils.
      const overLine: Line = {
        ...validLine1,
        amountOverride: 60_000_000,
        allocations: [{ budgetLineId: "bgt-cyber-01", amount: 60_000_000 }],
      };
      const overReq: Request = { ...completeRequest, lines: [overLine] };
      const totals = reviewSummaryTotals(overReq, sampleBudgetLines);

      expect(totals.overBudgetLinesCount).toBe(1);
      expect(totals.budgetImpact[0].over).toBe(true);

      // Readiness should still pass: over budget NEVER blocks!
      const readiness = requestReadiness(overReq);
      expect(readiness.isReady).toBe(true);
    });
  });

  describe("TASK 3: submitRequisition Adapter & Idempotency", () => {
    it("submits requisition, stores in demo store, and resolves with id and number", async () => {
      const idempotencyKey = "test-idemp-key-123";
      const result = await submitRequisition(completeRequest, idempotencyKey);

      expect(result.id).toBe(completeRequest.id);
      expect(result.number).toBe(completeRequest.number);

      // Verify it was stored in useRequisitionDemoStore
      const inStore = useRequisitionDemoStore.getState().requisitions.find((r) => r.id === result.id);
      expect(inStore).toBeDefined();
      expect(inStore?.id).toBe(result.id);
      expect(inStore?.title).toBe(completeRequest.title);
      expect(inStore?.lines).toHaveLength(2);
      expect(inStore?.status).toBe("IN_PROGRESS");
    });

    it("deduplicates multiple rapid submissions with the same idempotency key (double-click prevention)", async () => {
      const key = "double-click-guard-456";
      const storeCountBefore = useRequisitionDemoStore.getState().requisitions.length;

      const [res1, res2] = await Promise.all([
        submitRequisition(completeRequest, key),
        submitRequisition(completeRequest, key),
      ]);

      expect(res1.id).toBe(res2.id);
      const storeCountAfter = useRequisitionDemoStore.getState().requisitions.length;
      expect(storeCountAfter - storeCountBefore).toBe(1);
    });

    it("removes draft from local repository upon successful submission", async () => {
      // First save draft
      await localDraftRepository.create(completeRequest, "usr-omar");
      const draftsBefore = await localDraftRepository.list("usr-omar");
      expect(draftsBefore.some((d) => d.id === completeRequest.id)).toBe(true);

      // Submit
      await submitRequisition(completeRequest, "clean-draft-key-789");

      // Draft should be discarded
      const draftsAfter = await localDraftRepository.list("usr-omar");
      expect(draftsAfter.some((d) => d.id === completeRequest.id)).toBe(false);
    });
  });

  describe("TASK 1 & TASK 3: Component Rendering", () => {
    it("renders the 4 review cards: Request, Lines, Budget impact, Who approves", () => {
      const html = ReactDOMServer.renderToString(
        <Step3ReviewAndSend
          request={completeRequest}
          onJumpToStep={vi.fn()}
          budgetLines={sampleBudgetLines}
        />
      );

      // Card 1: Request
      expect(html).toContain("Senior Cybersecurity Operations Expansion");
      expect(html).toContain("01 Sep 2026");
      expect(html).toContain("31 Aug 2027");

      // Card 2: Lines
      expect(html).toContain("Lines");
      expect(html).toContain("Budgeted");
      expect(html).toContain("Unbudgeted");
      expect(html).toContain("Totals:");

      // Card 3: Budget impact
      expect(html).toContain("Budget impact");
      expect(html).toContain("Cybersecurity Services FY2026");

      // Card 4: Who approves
      expect(html).toContain("Who approves");
      expect(html).toContain("Declining at any stage closes the line and releases reserved funds");
    });

    it("includes Finance step in approval route when request has Unbudgeted lines", () => {
      const html = ReactDOMServer.renderToString(
        <Step3ReviewAndSend
          request={completeRequest}
          onJumpToStep={vi.fn()}
          budgetLines={sampleBudgetLines}
        />
      );

      // Since validLine2 is UNBUDGETED, Finance must be present in Who approves card
      expect(html.toLowerCase()).toContain("finance");
    });

    it("renders confirmation modal with the 5 required points when confirmModalOpen is true", () => {
      const html = ReactDOMServer.renderToString(
        <Step3ReviewAndSend
          request={completeRequest}
          onJumpToStep={vi.fn()}
          budgetLines={sampleBudgetLines}
          confirmModalOpen={true}
        />
      );

      // Modal title
      expect(html).toContain("Send requisition for approval?");
      // Point 1: What is sent
      expect(html).toContain("What is sent:");
      // Point 2: Budget reserved on send
      expect(html).toContain("Budget is reserved on send");
      // Point 3: Approval route
      expect(html).toContain("Routes to Line Manager, Head of Department, HR");
      expect(html).toContain("Finance");
      // Point 4: Non-editable after HR approval
      expect(html).toContain("cannot be edited after HR approval");
      // Point 5: Rejection releases funds
      expect(html).toContain("Declining at any stage closes the line and releases reserved funds");
    });
  });
});
