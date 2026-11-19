# Requisition Review, Budget and FLEXIS AI Implementation Plan

> **For agentic workers:** Use superpowers:subagent-driven-development or superpowers:executing-plans. Work through each task with a failing test, the implementation, and passing verification.

**Goal:** Give requestors one Review screen to understand the request, check its budget, choose a route with FLEXIS AI, and submit for approval.

**Architecture:** The wizard owns draft edits and the Review lifecycle. The backend derives the funding amount from saved budget inputs and reserves it in the existing submission transaction. Review uses one advice workflow for new drafts and sent-back revisions.

**Tech stack:** Next.js, React, TypeScript, Tailwind, shared OMS UI, NestJS, Vitest and Playwright.

**Spec:** The three design discussions, consolidated below. The existing workflow rules are in [Requisition Flow V2](../../REQUISITION-FLOW-V2-SPEC.md), especially sections 15.2–15.7.

## Global constraints and decisions

- Budgeted and Unallocated requests select one eligible budget line. Remove manual allocation amount entry and keep grades, positions per grade, duration and funding type. Unbudgeted requests retain the reason and Finance approval path.
- The backend calculates the requested amount in integer fils using the existing cost and reservation-period rules. Draft saves carry the selected line without reserving funds. Submit and resubmit recheck live availability and reserve the calculated amount atomically before approval starts. Preserve the existing sent-back hold, release, final lock, rollback and idempotency rules.
- Remove Section C and its CAPEX/OPEX question from the requestor workflow, including required-answer validation, Review copy and new FLEXIS AI inputs. Keep budget-line classification and historical records for existing financial and approval consumers. Verify downstream compatibility and preserve existing route/line mismatch warnings where driven by selected-line metadata.
- **Proposed interaction for review:** Use recommended route selects the route for submission. A separate Submit requisition action confirms it. Keep the original preferred route used by FLEXIS AI separate from the route selected for submission.
- Use the existing OMS visual system. Keep Review's content centered in the main column and the advice card sticky on sufficiently wide and tall screens. Stack content, budget and advice in document order on narrow screens.

## Review focus

- Legacy multi-line drafts prompt for one line on the next edit. Historical approvals and existing holds retain their recorded amounts until the applicable lifecycle operation.
- Concurrent requests for the same funds are resolved by the existing transactional availability check. Failure leaves the requisition editable with no partial reservation or approval.
- Section C removal must not require a hidden answer or let a legacy advice run masquerade as a result for the revised inputs.
- Editing answers that affect advice invalidates the old recommendation. Budget-only changes refresh availability and approver previews. Changing the route selected for submission must not change the preference FLEXIS AI evaluated.
- A same-line sent-back revision displays the existing hold distinctly from free balance. Preview and resubmit must account for the hold release without double-counting it.

## Task 1 — Select one line and reserve the calculated amount

**Files:** Frontend `components/request-flow/StepBudget.tsx`, `components/request-flow/Wizard.tsx`, `lib/request-flow/types.ts`. Backend `../oms-backend/src/modules/requisition/request-flow/budget/` and the draft, submit and resubmit paths in `request-flow.service.ts`.

- [ ] Add backend tests for a single eligible line, an ineligible line, insufficient funds at submit, a concurrent reservation, and same-line resubmission with a previous hold. Add a wizard test showing a single picker with no amount input.
- [ ] Run those cases against the current workflow and verify they fail for the intended reasons.
- [ ] Introduce a selection-only draft contract for the requester path. Server derives the allocation from the saved grades and duration. Reuse the existing allocation records and atomic reservation flow. Preserve legacy reads and require an explicit replacement for a legacy multi-line draft.
- [ ] Verify the Budget step, draft reopen, reserve/release/lock, rollback, budget-owner routing and Unbudgeted flow. Update the request-flow budget contract and fixtures.

## Task 2 — Remove the cost-basis question end to end

**Files:** `components/request-flow/StepBudget.tsx`, `lib/request-flow/answers.ts`, backend `request-flow.service.ts`, `brief/brief-text.ts`, `advice/prompt-builder.ts` and advice validation, cache and freshness handling.

- [ ] Add tests proving a new draft without cost basis passes Review validation, generated briefs omit the cost preference, the advisor receives no requester-supplied cost basis, and historical records still display their saved value where applicable.
- [ ] Run the targeted cases before changing production code.
- [ ] Remove Section C and its wizard validation and suggestion paths. Update the server validation, brief and advice contract together. Version the advice input if needed so an earlier cached result cannot be used for a different payload.
- [ ] Run the backend brief, advice and requisition integration tests plus the four-step wizard tests.

## Task 3 — Rebuild Review around request and budget

**Files:** `components/request-flow/StepReview.tsx`, `components/request-flow/Wizard.tsx`, `components/request-flow/ReviewAdvice.module.css`.

- [ ] Add browser assertions for top-level role, position count and selected route, a semantic bullet list, original request text, and a distinct budget card showing selected line, live available amount, calculated request and any shortfall.
- [ ] Run the assertions against the current Review.
- [ ] Place role, positions and selected route at the top, then the brief and editable detail groups. Use saved structured answers for bullets. In the right pane, place the budget card before advice. Show explicit unavailable, insufficient and Unbudgeted states. Use the existing Dirham formatter.
- [ ] Verify desktop, tablet and phone layouts, long role and budget-line names, dark mode, and keyboard focus around sticky controls.

## Task 4 — Bring FLEXIS AI and submission into Review

**Files:** `components/request-flow/AdviceScreen.tsx`, `components/request-flow/Wizard.tsx`, `components/request-flow/StepReview.tsx`, `components/request-flow/WizardToolbar.tsx`, `app/app/requests/[id]/advice/page.tsx`, `lib/request-flow/api.ts`.

- [ ] Add browser tests proving Get advice stays on Review, adopting a recommendation updates the selected route without submitting, and one explicit submission sends the current route and advice decision. Cover unavailable advice, retry, unresolved approval, stale advice, and sent-back resubmission.
- [ ] Verify the tests detect the existing navigation and immediate-submission behavior.
- [ ] Reuse the existing request, preview, submit and resubmit calls inside the Review advice card. Flush draft saves first. Show recommendation, reason, route comparison and approvers. Preserve manual choice, override reasons, retry timing and stale result handling. Move old Advice links to the unified Review entry point.
- [ ] Run `npm run test:unit` and the targeted Playwright suites `request-flow-four-steps.spec.ts`, `request-flow-advice.spec.ts` and `request-flow-revision2-scenario.spec.ts` after updating their workflow expectations. Verify the real submission creates the expected reservation and approval exactly once.
