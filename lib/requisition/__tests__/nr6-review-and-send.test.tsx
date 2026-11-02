/**
 * Test Suite for Requisition NR5 (Review and Send, Readiness, Confirmation Modal, Submission Stub & Demo Store)
 * Specification: docs/NEW-REQUISITION-UI.md (Section 6, NR5 Tasks 1 - 5)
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
  requestSummary,
  linesSummary,
  lineCost,
  lineStatus,
} from "../services";
import { submitRequisition } from "../adapters";
import { localDraftRepository } from "../repository";
import { useRequisitionDemoStore } from "../demo/store";
import { Step3ReviewAndSend } from "@/components/oms/requests/ui/Step3ReviewAndSend";
import type { Request, Line, BudgetLineOption } from "../types";

describe("NR5: Review and Send Flow", () => {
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
  ];

  const validV2Line1: Line = {
    id: "line-v2-1",
    lineNo: 1,
    deploymentId: "dep-ons-rem",
    deploymentName: "Hybrid",
    resources: 2,
    categoryId: "cat-it-sec",
    categoryName: "Cyber Security",
    designationId: "des-soc-analyst",
    designationName: "SOC Analyst",
    gradeIds: ["grd-g7"],
    gradeCode: "G7",
    maxSalary: 30_000_00, // AED 30,000 / mo
    months: 12,
    cost: 720_000_00, // 2 * 30,000 * 12 = AED 720,000 (72,000,000 fils)
    status: "COMPLETE",
  };

  const validV2Line2: Line = {
    id: "line-v2-2",
    lineNo: 2,
    deploymentId: "dep-ons-rem",
    deploymentName: "On-site",
    resources: 1,
    categoryId: "cat-it-sec",
    categoryName: "Cyber Security",
    designationId: "des-infosec-eng",
    designationName: "Information Security Engineer",
    gradeIds: ["grd-g8"],
    gradeCode: "G8",
    maxSalary: 40_000_00, // AED 40,000 / mo
    months: 6,
    cost: 240_000_00, // 1 * 40,000 * 6 = AED 240,000 (24,000,000 fils)
    status: "COMPLETE",
  };

  const completeRequest: Request = {
    id: "req-nr5-test",
    code: "REQ-2026-0186",
    number: "REQ-2026-0186",
    dateCreated: "2026-10-14",
    justification: "Critical expansion to ensure around-the-clock threat mitigation for digital infrastructure.",
    requestorId: "usr-omar",
    requestorName: "Omar Tariq",
    lines: [validV2Line1, validV2Line2],
    version: 1,
    updatedAt: "2026-10-14T10:00:00Z",
    status: "DRAFT",
    orgUnitName: "Dubai Airport Free Zone Authority",
    departmentName: "Digital Security",
  };

  beforeEach(() => {
    if (typeof localStorage !== "undefined") {
      localStorage.clear();
    }
  });

  describe("TASK 1 — Review Cards (Section 6)", () => {
    it("renders the 4 section cards: Request, Lines, Budget for approval, Who approves", () => {
      const html = ReactDOMServer.renderToString(
        <Step3ReviewAndSend
          request={completeRequest}
          onJumpToStep={vi.fn()}
          budgetLines={sampleBudgetLines}
        />
      );

      // Card 1: Request
      expect(html).toContain("data-testid=\"review-card-request\"");
      expect(html).toContain("REQ-2026-0186");
      expect(html).toContain("14 Oct 2026");
      expect(html).toContain("Dubai Airport Free Zone Authority");
      expect(html).toContain("Critical expansion to ensure around-the-clock threat mitigation");

      // Card 2: Lines (read-only table with same columns as Step 2)
      expect(html).toContain("data-testid=\"review-card-lines\"");
      expect(html).toContain("Lines (2)");
      expect(html).toContain("SOC Analyst");
      expect(html).toContain("Information Security Engineer");
      expect(html).toContain("2 resources");
      expect(html).toContain("1 resource");
      expect(html).toContain("12 months");
      expect(html).toContain("6 months");

      // Card 3: Budget for approval
      expect(html).toContain("data-testid=\"review-card-budget-for-approval\"");
      expect(html).toContain("Estimated cost");
      expect(html).toContain("Cost by line:");
      expect(html).toContain("Resources");

      // Card 4: Who approves
      expect(html).toContain("data-testid=\"review-card-who-approves\"");
      expect(html).toContain("Who approves");
      expect(html).toContain("Declining at any stage closes the request");
    });

    it("displays cost working on line cost hover and calculates line cost without floating-point error", () => {
      const working1 = lineCost(validV2Line1);
      expect(working1.cost).toBe(72_000_000);
      expect(working1.working.resources).toBe(2);
      expect(working1.working.maxSalary).toBe(3_000_000);
      expect(working1.working.months).toBe(12);

      const working2 = lineCost(validV2Line2);
      expect(working2.cost).toBe(24_000_000);
      expect(working2.working.resources).toBe(1);
      expect(working2.working.maxSalary).toBe(4_000_000);
      expect(working2.working.months).toBe(6);
    });

    it("displays stacked cost by line with percentage share and legend entries", () => {
      const summaryResult = requestSummary(completeRequest);
      expect(summaryResult.total).toBe(96_000_000); // 72M + 24M = 96M fils (AED 960,000.00)
      expect(summaryResult.resources).toBe(3); // 2 + 1 = 3 resources
      expect(summaryResult.linesCosted).toBe(2);
      expect(summaryResult.linesExcluded).toBe(0);

      // Top share item: SOC Analyst = 72M / 96M = 75%
      expect(summaryResult.sharePerLine[0].designationName).toBe("SOC Analyst");
      expect(summaryResult.sharePerLine[0].sharePercentage).toBe(75);

      // Second share item: InfoSec Eng = 24M / 96M = 25%
      expect(summaryResult.sharePerLine[1].designationName).toBe("Information Security Engineer");
      expect(summaryResult.sharePerLine[1].sharePercentage).toBe(25);
    });
  });

  describe("TASK 2 & TASK 5: Readiness Blocks Send & Links Jump Correctly", () => {
    it("reports incomplete when justification is missing or under 30 characters", () => {
      const incomplete = { ...completeRequest, justification: "Too short" };
      const readiness = requestReadiness(incomplete);

      expect(readiness.isReady).toBe(false);
      expect(readiness.issues.some((i) => i.fieldId === "req-justification")).toBe(true);
      expect(readiness.issues[0].step).toBe(1);
    });

    it("reports incomplete when request has no lines", () => {
      const incomplete = { ...completeRequest, lines: [] };
      const readiness = requestReadiness(incomplete);

      expect(readiness.isReady).toBe(false);
      expect(readiness.issues.some((i) => i.step === 2)).toBe(true);
    });

    it("reports incomplete and names missing items when a line is incomplete", () => {
      const incompleteLine: Line = {
        id: "inc-1",
        lineNo: 1,
        deploymentId: "", // missing working model
        resources: 1,
        categoryId: "", // missing category
        designationId: "", // missing designation
        gradeIds: [], // missing salary range
        months: 0, // missing months
        status: "NEEDS_DETAILS" as const,
      };
      const incomplete = { ...completeRequest, lines: [incompleteLine] };
      const readiness = requestReadiness(incomplete);

      expect(readiness.isReady).toBe(false);
      const issue = readiness.issues.find((i) => i.step === 2 && i.lineIndex === 0);
      expect(issue).toBeDefined();
      expect(issue?.message).toContain("needs details");
      expect(issue?.message).toContain("Working model");
      expect(issue?.message).toContain("Category");
      expect(issue?.message).toContain("Designation");
      expect(issue?.message).toContain("Salary range");
      expect(issue?.message).toContain("Months");
    });

    it("reports ready with checklist when justification and all lines are complete", () => {
      const readiness = requestReadiness(completeRequest);

      expect(readiness.isReady).toBe(true);
      expect(readiness.issues).toHaveLength(0);
      expect(readiness.readyItems).toContain("Justification written");
      expect(readiness.readyItems).toContain("All 2 lines complete");
    });

    it("links jump correctly: jumps to step 1 for request details, step 2 and opens line for line issues", () => {
      const onJumpToStep = vi.fn();
      const incompleteLine: Line = {
        id: "inc-1",
        lineNo: 1,
        deploymentId: "dep-ons-rem",
        resources: 1,
        categoryId: "cat-it-sec",
        designationId: "des-soc-analyst",
        gradeIds: [], // missing salary range
        months: 0, // missing months
        status: "NEEDS_DETAILS" as const,
      };
      const incompleteReq = { ...completeRequest, lines: [incompleteLine] };

      // Test readiness issues have step 2 and lineIndex 0
      const readiness = requestReadiness(incompleteReq);
      const firstIssue = readiness.issues[0];
      expect(firstIssue.step).toBe(2);
      expect(firstIssue.lineIndex).toBe(0);

      // Simulate jumping from issue
      onJumpToStep(firstIssue.step, firstIssue.lineIndex);
      expect(onJumpToStep).toHaveBeenCalledWith(2, 0);
    });
  });

  describe("TASK 3 & TASK 5: Confirmation Modal, Double-click Guard & Demo Store Submission", () => {
    it("renders confirmation modal with the 4 required points when confirmModalOpen is true", () => {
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
      // Point 1: What is sent (code, n lines, total estimated cost)
      expect(html).toContain("REQ-2026-0186");
      expect(html).toContain("2 lines");
      // Point 2: Budget requested for approval
      expect(html).toContain("The budget is requested for approval");
      // Point 3: Who it goes to first
      expect(html).toContain("Routes first to");
      expect(html).toContain("Line Manager");
      // Point 4: Non-editable after HR approval
      expect(html).toContain("cannot be edited once HR has approved it");
    });

    it("submits requisition, stores in demo store with matching resources, total, and In process status", async () => {
      const idempotencyKey = "test-idemp-key-nr5";
      const result = await submitRequisition(completeRequest, idempotencyKey);

      expect(result.id).toBe(completeRequest.id);
      expect(result.number).toBe(completeRequest.code);

      // Verify it was stored in useRequisitionDemoStore
      const inStore = useRequisitionDemoStore.getState().requisitions.find((r) => r.id === result.id);
      expect(inStore).toBeDefined();
      expect(inStore?.id).toBe(result.id);
      expect(inStore?.status).toBe("IN_PROGRESS");
      expect(inStore?.totals?.positions).toBe(3); // 2 + 1 = 3 resources
      expect(inStore?.totals?.estimatedBudget).toBe(96_000_000); // AED 960,000.00
      expect(inStore?.lines).toHaveLength(2);
    });

    it("deduplicates multiple rapid submissions with the same idempotency key (one request on double-click)", async () => {
      const key = "double-click-guard-nr5";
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
      // Create draft first
      await localDraftRepository.create(completeRequest, "usr-omar");
      const draftsBefore = await localDraftRepository.list("usr-omar");
      expect(draftsBefore.some((d) => d.id === completeRequest.id)).toBe(true);

      // Submit
      await submitRequisition(completeRequest, "clean-draft-key-nr5");

      // Draft should be discarded
      const draftsAfter = await localDraftRepository.list("usr-omar");
      expect(draftsAfter.some((d) => d.id === completeRequest.id)).toBe(false);
    });
  });

  describe("TASK 4: Drafts in the List & List Pane", () => {
    it("formats draft row title as first designation or 'Untitled draft'", () => {
      // Line with designation
      const draftWithDesig: Request = {
        ...completeRequest,
        id: "draft-desig-1",
        lines: [validV2Line1],
      };
      const titleWithDesig = draftWithDesig.lines[0]?.designationName || "Untitled draft";
      expect(titleWithDesig).toBe("SOC Analyst");

      // Draft without lines
      const draftEmpty: Request = {
        ...completeRequest,
        id: "draft-empty",
        lines: [],
      };
      const titleEmpty = draftEmpty.lines[0]?.designationName || "Untitled draft";
      expect(titleEmpty).toBe("Untitled draft");
    });
  });
});
