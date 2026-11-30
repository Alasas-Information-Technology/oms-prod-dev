# RU3 — Accessibility, 390 px Layout, Combined Run, and Clean-Up Report

**Type check (`tsc --noEmit` in `oms-prod-dev`):** 199 start -> 199 end (**0** new errors; **0** errors in changed/new files).  
**ESLint:** **0** new errors (`WizardRail.tsx` has 1 pre-existing `react-hooks/set-state-in-effect` at line 49).

## What Was Built
1. **R4-F5 Accessibility & Keyboard Spec (`e2e/request-flow-a11y.spec.ts`)**:
   - Uses `@axe-core/playwright` (`AxeBuilder`) to check for serious/critical violations on Step 1 and Brain at `1440` and `390` px, verifies `scrollWidth <= innerWidth`, verifies `aria-disabled="true"` and `tabindex="-1"` on disabled route `F`, verifies keyboard navigation (`Home`, `ArrowRight`, `End`) and `aria-valuetext` on `DurationSlider`, and asserts zero console errors.
2. **Clean-Up (`components/request-flow/WizardRail.tsx`, `playwright.config.ts`)**:
   - Removed leftover `key === 'area'` and `'No specific area'` check from `WizardRail.tsx`.
   - Verified no leftover `'Area'` or `'No specific area'` strings in `components/request-flow/` or `lib/request-flow/`.
   - Added `request-flow-a11y.spec.ts` to `requestFlowJdRun` in `playwright.config.ts`.

## Components Reused
- `@axe-core/playwright` (`AxeBuilder`), `DurationSlider`, `CardRadioGroup`, `WizardRail`.

## Files Removed
- None.

## Tests (Combined Single-Command Run)
| ID | Result | Notes |
| :--- | :--- | :--- |
| R4-F5 | FAIL | `step-need-container` not visible at `/app/requests/:id/edit` within 15s |
| R4-F3 (covered) | SLOW / FAIL | Hit 60s timeout (`addInitScript` after `createReadyStep3Draft`) |
| R4-F3 (short-budget) | NOT RUN | Skipped after serial failure of `R4-F3 (covered)` |
| R4-F1 & R4-F2 | FAIL | `step-need-container` not visible at `/app/requests/:id/edit` within 15s |
| R4-F4 | NOT RUN | Skipped after serial failure of `R4-F1 & R4-F2` |

### Commands
- `npx tsc --noEmit` -> `199` total errors (`0` in changed/new files)
- `npx playwright test e2e/request-flow-job-descriptions.spec.ts e2e/request-flow-budget-auto.spec.ts e2e/request-flow-a11y.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --reporter=line` -> `3 failed, 2 did not run`

## Contract Gaps / Differences / Open Questions
- **Contract gaps**: Same as RU2 — `RQ2` auto-budget endpoints (`GET /requisition/requests/:id/budget`, `POST /requisition/requests/:id/budget/auto`) are not yet on `oms-backend`.
- **Differences**: None.
- **Open questions**: Ensure `oms-backend` (including `RQ1` & `RQ2`) and `oms-prod-dev` dev servers are freshly restarted before re-running the combined Playwright suite.
