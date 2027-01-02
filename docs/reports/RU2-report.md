# RU2 — Budget Step Automatic Filling Report

**Type check (`tsc --noEmit` in `oms-prod-dev`):** 199 start -> 199 end (**0** new errors; **0** errors in changed/new files).  
**ESLint:** **0** errors in `StepBudget.tsx`, `AdviceScreen.tsx`, `lib/request-flow/api.ts`; pre-existing `@typescript-eslint/no-explicit-any` errors in `types.ts` (line 419) and `e2e/request-flow-budget-auto.spec.ts`.

## What Was Built
1. **Types & API Client (`lib/request-flow/types.ts`, `lib/request-flow/api.ts`)**:
   - Added `BudgetAutoMeta` (`active`, `gradeAuto`, `linesAuto`, `messageText`), `source` / `selectionSource` on `SavedBudgetGradeDetail` & `SavedBudgetLineDetail`, and `auto` on `SavedBudgetDetail` & `BudgetOptionsResult`.
   - Added `getBudget(id)` (`GET /requisition/requests/:id/budget`) and `runBudgetAuto(id)` (`POST /requisition/requests/:id/budget/auto`).
2. **Budget Step (`components/request-flow/StepBudget.tsx`, `components/request-flow/Wizard.tsx`)**:
   - Displays G3 header banner (`"We filled this in from your available budget. Check it and change anything."`) when `auto.active` is true.
   - Renders `"Selected automatically"` `Badge` on auto-selected grades (`source === 'AUTO'`), auto-selected lines (`selectionSource === 'AUTO'` / `source === 'AUTO'`), and funding type (`auto.linesAuto`); tags disappear on manual changes.
   - Displays G2 Unbudgeted message (`auto.messageText`) above the reason box when `fundingType === 'UNBUDGETED'`.
   - Added `"Select automatically again"` button with confirmation `Dialog` (`"This replaces your grades and budget lines."`) calling `POST /requisition/requests/:id/budget/auto`.
   - Removed browser-computed `amountMinor` from `emitChange`; previews prefer server `savedBudget.cost` when grades are untouched.
3. **Submit Error Recovery (`components/request-flow/AdviceScreen.tsx`)**:
   - Added `"Select automatically again"` button next to `"Edit budget"` when submit returns `BUDGET_NOT_AVAILABLE`.

## Components Reused
- `Card`, `Button`, `Badge`, `Dialog`, `Input`, `Textarea`, `Select`, `Checkbox`, `Alert`, `Skeleton`, `ChoiceCard`, `Amount`, `ChartContainer`.

## Files Removed
- None.

## Tests
| ID | Result | Notes |
| :--- | :--- | :--- |
| R4-F3 (covered) | FAIL | `step-budget-container` not visible; running backend does not yet implement RQ2 auto-budget endpoints |
| R4-F3 (short-budget) | NOT RUN | Blocked by serial failure of `R4-F3 (covered)` |

### Commands
- `npx tsc --noEmit` -> `199` total errors (`0` in changed/new files)
- `npx playwright test e2e/request-flow-budget-auto.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --reporter=line` -> `1 failed, 1 did not run`

## Contract Gaps / Differences / Open Questions
- **Contract gaps**: `oms-backend/src/modules/requisition/request-flow/budget/budget.controller.ts` currently only exposes `GET /requisition/requests/:id/budget-options`. Spec Section 8 endpoints `GET /requisition/requests/:id/budget` and `POST /requisition/requests/:id/budget/auto` (from `RQ2`) are not yet implemented on the backend.
- **Differences**: `playwright.config.ts` updated so `request-flow-budget-auto.spec.ts` skips the legacy `global-setup.ts`.
- **Open questions**: Run `RQ2` on `oms-backend`, restart the test API on port `4000`, and re-run `e2e/request-flow-budget-auto.spec.ts` to capture `budget-auto-covered.png` and `budget-auto-unbudgeted.png`.

## Revision 10 · Vendors in step 1

The Need step shows the department’s eligible and unavailable vendors. Selection saves through the existing draft queue using the separate vendors endpoint. Review shows the selection or the ignored-route sentence and focuses the row on vendor submit errors. Details and the decision card show the server's read-only summary. Reused the wizard, Review header, input and button primitives. No files removed.

| ID | Result | Reason |
| --- | --- | --- |
| F10-2, F10-3 | DEFERRED | API login returned 409 before the authenticated route probes. Live fixtures and 390 px captures remain pending. |

The screen follows section 6. Contract parity has not been verified. Verification follows development across the series. The prior RU2 report is retained above.
