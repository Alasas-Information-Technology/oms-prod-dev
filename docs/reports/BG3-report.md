# BG3 Report: Four-Step Wizard, Budget Step, and Floating Suggestions Panel

**Date:** 17 November 2026  
**Status:** Completed  
**Spec Reference:** `docs/REQUISITION-FLOW-V2-SPEC.md` (Sections 15.1, 15.2a, 15.2, 15.7, 15.8)  
**Test Suite:** `e2e/request-flow-four-steps.spec.ts` (All 5 tests passing)  

---

## 1. Overview & Architecture

Task BG3 delivers the revised 4-step requisition creation experience and bottom-right floating suggestions interface:

1. **Four-Step Architecture (Spec 15.1 & 15.2a):**
   - **Step 1 ("The need"):** Role search, resource count cards, need description, and preferred route selector (`StepNeed.tsx`).
   - **Step 2 ("Brain"):** Collapses former steps 2–6 into one unified screen with 8 question card groups in spec order (`StepCards.tsx`). Features desktop jump index with answered tick marks and mobile counter ("X of 7 answered"). Continue button remains disabled until all 7 required questions are answered, naming the first missing question.
   - **Step 3 ("Budget"):** Replaces single cost-basis screen with full 3-part budget allocation (`StepBudget.tsx`).
   - **Step 4 ("Review"):** Unified request brief, review checklist from `/validate`, and direct edit jumps back to steps 1, 2, or 3 (`StepReview.tsx`).

2. **Step 3 "Budget" Implementation (Spec 15.2):**
   - **Part A (Grades):** Displays active offered grade combinations for role/level/location. Ticking grades enables position inputs; total positions across ticked grades must equal the requisition resource count. Calculates real-time cost ranges (`minSalaryMinor` to `maxSalaryMinor` over planning months) via pure integer fils arithmetic (`budget-cost.ts`).
   - **Part B (Funding Type & Lines):** Supports `BUDGETED`, `UNALLOCATED`, and `UNBUDGETED`.
     - `BUDGETED` / `UNALLOCATED`: Lists available department lines with owner names, available balance, and allocation inputs. The first line ticked pre-fills with the full requested amount (Rule B7). Shows live balance verification indicator ("Line amounts match requested amount").
     - `UNBUDGETED`: Displays a dedicated textarea with live counter requiring between 20 and 1,000 characters for Finance review.
   - **Part C (Cost Basis):** Radio group for cost basis selection (`FIXED`, `COST_PLUS`, `RATE_CARD`).

3. **Floating Suggestions Panel (Spec 15.7):**
   - Replaces in-form suggestion banners entirely; form cards are never pre-filled automatically.
   - Displays floating pill ("X suggestions") at bottom right (z-index 40).
   - Clicking pill opens floating panel / mobile bottom sheet (`FloatingSuggestionsPanel.tsx`).
   - Supports:
     - **Apply:** Sets unanswered question choice and marks item as Applied.
     - **Replace:** Triggers when the user already selected a different answer, allowing one-click override.
     - **Dismiss:** Dismisses individual suggestions.
     - **Jump to question:** Navigates directly to the relevant question card.

4. **Money Calculation Rules (House Rule 4):**
   - Integer fils on wire and in state; display formatted to AED with two decimals. No floating-point math anywhere (`budget-cost.ts`).

---

## 2. Playwright Test Results

The expedited test suite `e2e/request-flow-four-steps.spec.ts` was executed against real Next.js (port 3100) and NestJS/SQL Server backend (port 4100):

| # | Test Case | Target Spec | Result |
| :--- | :--- | :--- | :--- |
| 1 | Brain step: Continue button disabled until 7 required answered; index ticks follow choices; advance to Step 3 | Spec 15.2a / W-B | **PASSED** |
| 2 | Budget, Budgeted: Grade salary and cost figures match API; first line pre-fills requested amount (Rule B7); page refresh retains state | Spec 15.2 / B-1, B-2 | **PASSED** |
| 3 | Budget, Unbudgeted: Reason box requires 20–1000 characters; Continue disabled until valid | Spec 15.2 / B-4 | **PASSED** |
| 4 | Floating panel: Suggestions pill, panel open, Apply, Replace, and Dismiss | Spec 15.7 / F-1 | **PASSED** |
| 5 | Mobile viewport: Step 3 responsive at 390px (no horizontal window overflow) | Spec 15.7 / R-1 | **PASSED** |

**Total:** 5 tests, 5 passed (0 failed).

---

## 3. Visual Artifacts (Screenshots)

Saved in `docs/reports/BG3-screens/`:
1. `step-2.png`: Step 2 (Brain) desktop layout (1440px) showing question index and card groups.
2. `step-3.png`: Step 3 (Budget) desktop layout (1440px) with Grade calculations, Budgeted funding, and line allocation.
3. `panel-open.png`: Floating suggestions panel open at bottom right (1440px) showing active suggestions.
4. `step-3-390.png`: Step 3 responsive layout on mobile viewport (390px x 844px) confirming clean fit.

---

## 4. Differences & House Rules Verification

- **Differences:** None. All implementations adhere strictly to Revision 2 of `REQUISITION-FLOW-V2-SPEC.md`.
- **Database:** `DIEZ-BUILD-DB` only.
- **Naming:** Zero version numbers, phase names, prompt codes (FR, FX) or "v2" in code, component names, or test descriptors.
- **Money:** All monetary values stored and transmitted as integer fils (`BigInt` / integer arithmetic), rendered as AED.
