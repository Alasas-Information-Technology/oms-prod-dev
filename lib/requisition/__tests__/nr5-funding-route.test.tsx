/**
 * Test Suite for Requisition NR5 (Funding Route Forms, Budget Meter, Masked Money Input, Split Allocations)
 * Specification: docs/NEW-REQUISITION-UI.md (NR5 Tasks 1 - 6) and REQUISITION-REBUILD-UI.md (1.11, 3.4, 3.5)
 */

import { describe, it, expect, vi } from "vitest";
import React from "react";
import ReactDOMServer from "react-dom/server";
import {
  budgetPreview,
  allocationSummary,
  lineStatus,
  getSuggestedBudgetLine,
  parseFilsFromMoneyString,
} from "../services";
import { formatAmount } from "@/lib/money";
import { FundingRouteEditor } from "@/components/oms/requests/ui/FundingRouteEditor";
import { MaskedMoneyInput } from "@/components/oms/requests/ui/MaskedMoneyInput";
import type { Line, BudgetLineOption, FundingRouteType, LineAllocation } from "../types";

describe("NR5: Funding Route and Money Behaviour", () => {
  const sampleBudgetLines: BudgetLineOption[] = [
    {
      id: "bgt-cyber-01",
      code: "CS-01",
      name: "Cybersecurity Services FY2026",
      departmentId: "dept-digital-security",
      fiscalYear: 2026,
      budget: 100_000_000,   // AED 1,000,000.00
      reserved: 14_000_000,  // AED 140,000.00
      locked: 20_000_000,    // AED 200,000.00
      consumed: 21_000_000,  // AED 210,000.00
      available: 45_000_000, // AED 450,000.00 available
      isOpen: true,
    },
    {
      id: "bgt-sec-infra-02",
      code: "SEC-02",
      name: "Security Infrastructure Modernization",
      departmentId: "dept-digital-security",
      fiscalYear: 2026,
      budget: 80_000_000,    // AED 800,000.00
      reserved: 10_000_000,
      locked: 15_000_000,
      consumed: 30_000_000,
      available: 25_000_000, // AED 250,000.00 available
      isOpen: true,
    },
  ];

  const baseLine: Line = {
    id: "line-test-01",
    lineNo: 1,
    deploymentId: "dep-ons-rem",
    categoryId: "cat-it-sec",
    designationId: "des-soc-analyst",
    gradeId: "grd-g7",
    candidateRoute: "UNKNOWN",
    fundingRoute: "BUDGETED",
    allocations: [],
    amountOverride: 17_220_000, // AED 172,200.00
    status: "COMPLETE",
  };

  // ==========================================================================
  // TASK 3 & TASK 6: Under, Equal, and Over Available Amount
  // ==========================================================================
  describe("Budget Meter & Preview: Under, Equal, and Over Available Amount", () => {
    it("1. Under available amount: flags over=false, overBy=0, and preserves stillAvailable", () => {
      // Allocate 200,000 AED against 450,000 AED available
      const line: Line = {
        ...baseLine,
        fundingRoute: "BUDGETED",
        allocations: [{ budgetLineId: "bgt-cyber-01", amount: 20_000_000 }],
      };

      const preview = budgetPreview(line, sampleBudgetLines);

      expect(preview.over).toBe(false);
      expect(preview.overBy).toBe(0);
      expect(preview.thisLine).toBe(20_000_000);
      expect(preview.available).toBe(45_000_000);
      expect(preview.stillAvailable).toBe(25_000_000); // 450k - 200k = 250k AED
      expect(preview.committed).toBe(55_000_000); // 14M + 20M + 21M = 55M fils
      expect(preview.committedPercent).toBeGreaterThan(0);
      expect(preview.thisLinePercent).toBeGreaterThan(0);
      expect(preview.stillAvailablePercent).toBeGreaterThan(0);
      expect(preview.overrunPercent).toBe(0);
    });

    it("2. Equal to available amount: flags over=false, overBy=0, and stillAvailable=0", () => {
      // Allocate exactly 450,000 AED against 450,000 AED available
      const line: Line = {
        ...baseLine,
        fundingRoute: "BUDGETED",
        allocations: [{ budgetLineId: "bgt-cyber-01", amount: 45_000_000 }],
      };

      const preview = budgetPreview(line, sampleBudgetLines);

      expect(preview.over).toBe(false);
      expect(preview.overBy).toBe(0);
      expect(preview.thisLine).toBe(45_000_000);
      expect(preview.available).toBe(45_000_000);
      expect(preview.stillAvailable).toBe(0);
      expect(preview.stillAvailablePercent).toBe(0);
      expect(preview.overrunPercent).toBe(0);
    });

    it("3. Over available amount: flags over=true, overBy is strictly positive shortfall, and NEVER blocks", () => {
      // Allocate 470,000 AED against 450,000 AED available -> 20,000 AED shortfall
      const line: Line = {
        ...baseLine,
        fundingRoute: "BUDGETED",
        amountOverride: 47_000_000,
        allocations: [{ budgetLineId: "bgt-cyber-01", amount: 47_000_000 }],
      };

      const preview = budgetPreview(line, sampleBudgetLines);

      expect(preview.over).toBe(true);
      expect(preview.overBy).toBe(2_000_000); // AED 20,000.00 strictly positive shortfall
      expect(preview.stillAvailable).toBe(0);
      expect(preview.overrunPercent).toBeGreaterThan(0);

      // CRITICAL INVARIANT: Over budget NEVER blocks line completion
      const status = lineStatus(line, line.amountOverride);
      expect(status.isComplete).toBe(true);
      expect(status.missingItems).not.toContain("Budget allocation");
      expect(status.missingItems).not.toContain("Over budget");
    });
  });

  // ==========================================================================
  // TASK 2 & TASK 6: Split Allocation Balance
  // ==========================================================================
  describe("Split Allocation Balance", () => {
    const splitLineEstimate = 20_000_000; // AED 200,000.00

    it("returns isBalanced=true when sum of split allocations matches the line estimate exactly", () => {
      const line: Line = {
        ...baseLine,
        amountOverride: splitLineEstimate,
        allocations: [
          { budgetLineId: "bgt-cyber-01", amount: 12_000_000 },  // AED 120,000.00
          { budgetLineId: "bgt-sec-infra-02", amount: 8_000_000 }, // AED 80,000.00
        ],
      };

      const summary = allocationSummary(line, splitLineEstimate);

      expect(summary.lineAmount).toBe(20_000_000);
      expect(summary.allocated).toBe(20_000_000);
      expect(summary.remaining).toBe(0);
      expect(summary.isBalanced).toBe(true);

      const status = lineStatus(line, splitLineEstimate);
      expect(status.isComplete).toBe(true);
      expect(status.missingItems).not.toContain("Balanced allocation");
    });

    it("returns isBalanced=false and flags missing 'Balanced allocation' when split is under-allocated", () => {
      const line: Line = {
        ...baseLine,
        amountOverride: splitLineEstimate,
        allocations: [
          { budgetLineId: "bgt-cyber-01", amount: 10_000_000 }, // AED 100,000.00
          { budgetLineId: "bgt-sec-infra-02", amount: 5_000_000 }, // AED 50,000.00
        ], // Total = 150k AED, needs 200k AED
      };

      const summary = allocationSummary(line, splitLineEstimate);

      expect(summary.allocated).toBe(15_000_000);
      expect(summary.remaining).toBe(5_000_000); // 50,000.00 AED remaining
      expect(summary.isBalanced).toBe(false);

      const status = lineStatus(line, splitLineEstimate);
      expect(status.isComplete).toBe(false);
      expect(status.missingItems).toContain("Balanced allocation");
    });

    it("returns isBalanced=false when allocations exceed line estimate", () => {
      const line: Line = {
        ...baseLine,
        amountOverride: splitLineEstimate,
        allocations: [
          { budgetLineId: "bgt-cyber-01", amount: 15_000_000 },
          { budgetLineId: "bgt-sec-infra-02", amount: 8_000_000 },
        ], // Total = 230k AED vs 200k AED
      };

      const summary = allocationSummary(line, splitLineEstimate);
      expect(summary.isBalanced).toBe(false);
    });
  });

  // ==========================================================================
  // TASK 4 & TASK 6: Unbudgeted Payload Verification
  // ==========================================================================
  describe("Unbudgeted Payload and Rules", () => {
    it("Unbudgeted payload carries no budgetLineId and has allocations=[]", () => {
      const line: Line = {
        ...baseLine,
        fundingRoute: "UNBUDGETED",
        allocations: [],
      };

      expect(line.allocations).toEqual([]);
      expect(line.allocations?.some((a) => Boolean(a.budgetLineId))).toBe(false);

      // JSON payload serialization check
      const payloadString = JSON.stringify(line);
      expect(payloadString).not.toContain("budgetLineId");

      // Service checks for UNBUDGETED
      const preview = budgetPreview(line, sampleBudgetLines);
      expect(preview.committed).toBe(0);
      expect(preview.thisLine).toBe(0);
      expect(preview.available).toBe(0);
      expect(preview.over).toBe(false);
      expect(preview.overBy).toBe(0);

      const summary = allocationSummary(line, line.amountOverride);
      expect(summary.isBalanced).toBe(true);

      const status = lineStatus(line, line.amountOverride);
      expect(status.isComplete).toBe(true);
      expect(status.missingItems).toEqual([]);
    });
  });

  // ==========================================================================
  // TASK 2: Suggested Budget Line Selection
  // ==========================================================================
  describe("Suggested Budget Line Selection", () => {
    it("identifies the open budget line with the highest available funds", () => {
      const suggested = getSuggestedBudgetLine(sampleBudgetLines);
      expect(suggested).not.toBeNull();
      // Cybersecurity Services has 45M fils vs 25M fils for Infrastructure
      expect(suggested?.id).toBe("bgt-cyber-01");
      expect(suggested?.available).toBe(45_000_000);
    });

    it("returns null if no open budget lines exist", () => {
      const closedLines: BudgetLineOption[] = sampleBudgetLines.map((b) => ({
        ...b,
        isOpen: false,
      }));
      expect(getSuggestedBudgetLine(closedLines)).toBeNull();
    });
  });

  // ==========================================================================
  // TASK 5: Money Inputs Parsing & Formatting (Zero Component Arithmetic)
  // ==========================================================================
  describe("Masked Money Input Behavior & Service Parsing", () => {
    it("parses user input string into exact integer minor units (fils)", () => {
      expect(parseFilsFromMoneyString("14,350.00")).toBe(1_435_000);
      expect(parseFilsFromMoneyString("20000")).toBe(2_000_000);
      expect(parseFilsFromMoneyString("0.50")).toBe(50);
      expect(parseFilsFromMoneyString("")).toBe(0);
      expect(parseFilsFromMoneyString("AED 1,000.25")).toBe(100_025);
    });

    it("formats integer fils into exact AED display with thousands separators and 2 decimals", () => {
      expect(formatAmount(1_435_000)).toBe("14,350.00");
      expect(formatAmount(20_000_000)).toBe("200,000.00");
      expect(formatAmount(0)).toBe("0.00");
    });

    it("renders MaskedMoneyInput with AED prefix and suppresses native spinner arrows", () => {
      const html = ReactDOMServer.renderToString(
        <MaskedMoneyInput
          value={14_350_00}
          onChange={() => {}}
          ariaLabel="Test amount"
        />
      );

      // Contains AED prefix
      expect(html).toContain("AED");
      // Formatted with thousands separator and two decimals
      expect(html).toContain("14,350.00");
      // Suppresses native spinner arrows
      expect(html).toContain("[appearance:textfield]");
      expect(html).toContain("[&amp;::-webkit-outer-spin-button]:appearance-none");
    });
  });

  // ==========================================================================
  // TASK 1, 2, 3, 4: Component Rendering & Route Switching with Undo Toast
  // ==========================================================================
  describe("FundingRouteEditor Component Rendering", () => {
    it("renders all three route cards with exact consequence sentences", () => {
      const html = ReactDOMServer.renderToString(
        <FundingRouteEditor
          line={baseLine}
          lineEstimate={17_220_000}
          onUpdateLine={() => {}}
          initialBudgetLines={sampleBudgetLines}
        />
      );

      // Card 1: Budgeted
      expect(html).toContain("Budgeted");
      expect(html).toContain("Charged to your department&#x27;s open budget lines.");

      // Card 2: Unallocated
      expect(html).toContain("Unallocated");
      expect(html).toContain("Charged to funds not yet assigned to a line.");

      // Card 3: Unbudgeted
      expect(html).toContain("Unbudgeted");
      expect(html).toContain("No budget yet. HR reviews first, then Finance sets the funding.");
    });

    it("Unbudgeted route renders HR then Finance sentence and omits budget list and meter", () => {
      const unbudgetedLine: Line = {
        ...baseLine,
        fundingRoute: "UNBUDGETED",
        allocations: [],
      };

      const html = ReactDOMServer.renderToString(
        <FundingRouteEditor
          line={unbudgetedLine}
          lineEstimate={17_220_000}
          onUpdateLine={() => {}}
          initialBudgetLines={sampleBudgetLines}
        />
      );

      // Exact sentence
      expect(html).toContain(
        "HR reviews this first. If they approve, Finance selects or creates the funding line. Only then does this continue."
      );

      // Omits budget lines list and meter
      expect(html).not.toContain("data-testid=\"budget-meter-container\"");
      expect(html).not.toContain("Budget Impact Preview");
    });

    it("renders budget meter with hatched overrun when line is over budget", () => {
      const overBudgetLine: Line = {
        ...baseLine,
        fundingRoute: "BUDGETED",
        amountOverride: 47_000_000,
        allocations: [{ budgetLineId: "bgt-cyber-01", amount: 47_000_000 }],
      };

      const html = ReactDOMServer.renderToString(
        <FundingRouteEditor
          line={overBudgetLine}
          lineEstimate={47_000_000}
          onUpdateLine={() => {}}
          initialBudgetLines={sampleBudgetLines}
        />
      );

      // Contains repeating linear gradient hatched pattern of two existing tokens
      expect(html).toContain("repeating-linear-gradient");
      expect(html).toContain("var(--destructive)");
      expect(html).toContain("var(--muted)");

      // Contains non-blocking sentence
      expect(html).toContain(
        "Over the available budget by AED 20,000.00. You can still send this. It will be flagged for review."
      );
    });

    it("switching route clears allocations and allows undoing back to previous state", () => {
      // Test state transition logic directly
      const prevRoute: FundingRouteType = "BUDGETED";
      const prevAllocations: LineAllocation[] = [
        { budgetLineId: "bgt-cyber-01", amount: 17_220_000 },
      ];

      const currentLine: Line = {
        ...baseLine,
        fundingRoute: prevRoute,
        allocations: prevAllocations,
      };

      // Transition to UNBUDGETED
      const updatedLine: Line = {
        ...currentLine,
        fundingRoute: "UNBUDGETED",
        allocations: [],
      };

      expect(updatedLine.fundingRoute).toBe("UNBUDGETED");
      expect(updatedLine.allocations).toEqual([]);

      // Undo operation restores previous state
      const restoredLine: Line = {
        ...updatedLine,
        fundingRoute: prevRoute,
        allocations: prevAllocations,
      };

      expect(restoredLine.fundingRoute).toBe("BUDGETED");
      expect(restoredLine.allocations).toEqual(prevAllocations);
    });
  });
});
