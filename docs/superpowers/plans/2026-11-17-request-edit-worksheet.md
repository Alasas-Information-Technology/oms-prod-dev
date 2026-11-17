# Request Edit Worksheet Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Redesign the entire draft editor as a continuous worksheet through the Advice handoff.

**Architecture:** The edit route selects a worksheet presentation on the shared Wizard. Wizard retains draft hydration, autosave, validation, step navigation, and versioned routing. The existing step components retain their state and callbacks while rendering the worksheet presentation when requested.

**Tech Stack:** Next.js App Router, React, TypeScript, Tailwind and existing UI primitives, Playwright, Vitest.

**Spec:** [Request edit worksheet](../specs/2026-11-17-request-edit-worksheet.md)

## Global Constraints

- Keep the existing WizardToolbar at the bottom throughout all four steps.
- Use existing application tokens and dependencies.
- Preserve the create route presentation and all existing draft, catalog, budgeting, advice, and approval contracts.
- Test at 1440, 1024, 820, 768, 390, and 320 CSS pixels.

## Review Focus

1. Stale draft versions show reload and block Advice. Task 1.
2. Long role or option labels wrap at 320px while their controls remain reachable. Task 2.
3. The bottom toolbar clears the focused allocation input on a narrow viewport. Task 3.
4. Reload restores budgeted allocations and the selected funding state. Task 3.
5. A section edit from Review refreshes the brief before Advice uses the saved version. Task 4.

## File map and preflight

- `app/app/requests/[id]/edit/page.tsx` opts into the worksheet and aligns Suspense copy.
- `components/request-flow/Wizard.tsx` passes presentation and owns step-heading focus.
- `components/request-flow/RequestWorksheet.tsx` owns layout and semantic structure.
- `WizardRail.tsx` provides step orientation. `WizardToolbar.tsx` owns workflow navigation, draft controls, and save status.
- `StepNeed.tsx`, `StepCards.tsx`, `CardRadioGroup.tsx`, `FloatingSuggestionsPanel.tsx`, `StepBudget.tsx`, and `StepReview.tsx` own their existing inputs and presentation.
- `e2e/request-edit-worksheet.spec.ts` owns the new regression tests. Reuse authenticated draft fixtures and API seeding patterns from `e2e/request-flow-four-steps.spec.ts`. Use synthetic drafts and capture a baseline before changes. Read the local Next.js App Router documentation per `AGENTS.md`.

### Task 1 — Worksheet shell, progress, and recovery

**Interfaces:** Add optional `presentation?: 'worksheet'` to Wizard, WizardRail and WizardToolbar. Export `RequestWorksheet({ step, children, navigation, notice, toolbar }: { step: number, children: ReactNode, navigation: ReactNode, notice?: ReactNode, toolbar: ReactNode }): ReactElement`. The heading uses `id="request-step-heading"` and `tabIndex={-1}`.

- [ ] Write `edit route exposes a worksheet and focuses the next section`. Assert the edit route renders heading “Edit request”, exactly one current step with `aria-current="step"`, and heading “Work details” receives focus after valid Continue. Assert the create route lacks the worksheet heading.
- [ ] Write `stale draft blocks advice`. Use the existing seeded draft/version fixture pattern to cause an autosave conflict and assert `version-conflict-banner`, Reload the page, and a disabled primary action during conflict.
- [ ] Run `npm run test:ui -- e2e/request-edit-worksheet.spec.ts`. Expect the worksheet assertions to fail against the current UI. Record existing conflict test behavior as baseline.
- [ ] Implement edit-only structure, 200px orientation rail, compact progress line, and the existing WizardToolbar as the persistent bottom control surface. Retain code copy, draft switching and refresh, save status, step navigation, discard confirmation, Back and the context-sensitive primary action. Keep secondary controls reachable from the toolbar at 320px. Keep existing navigation predicates and save callbacks. Focus the step heading on user navigation, including a return from a section edit.
- [ ] Rerun the targeted command. Expect zero failures. Commit as `feat: add request edit worksheet shell`.

### Task 2 — Need and work details

**Interfaces:** Extend the existing StepNeed, StepCards, CardRadioGroup, and FloatingSuggestionsPanel props with optional `presentation?: 'worksheet'` where consumed. Keep existing answer keys, handlers, and fixture selectors.

- [ ] Write `edit choices wrap and select with keyboard`. Seed a work type with a long visible label. At 320px assert the group has a visible legend, the document does not scroll horizontally, and Arrow keys change the checked radio. Assert Continue follows the existing required-answer rules.
- [ ] Write `need retains its role and narrative`. Select a seeded role, edit the narrative, wait for Saved, reload the draft and assert the selected role and narrative. Assert applying a suggestion changes only its mapped field when the fixture supplies one.
- [ ] Write `brain treatments match the decision`. Seed ordered duration, short hours, and descriptive work types. Assert the corresponding groups expose track, segmented, and list treatments at desktop width and that duration and hours stay keyboard-selectable at 320px. Assert selecting an optional Area does not change the required-answer count.
- [ ] Run the targeted command with `-g 'edit choices|need retains|brain treatments'`. Expect the worksheet choice assertions to fail on current markup.
- [ ] Render the role and narrative as stacked fields with inline help, and preferred routes as ruled rows. Implement the Brain selection matrix from the spec using the shared radio-group contract. Choose treatments by question key and use the ruled fallback for categorical speed/duration or long hours labels. Reuse current radio semantics or native radios for the worksheet variant. Keep the question index and suggestions reachable by keyboard.
- [ ] Rerun the filtered command. Expect zero failures. Commit as `feat: redesign request need and work details`.

### Task 3 — Budget worksheet

**Interfaces:** Add optional `presentation?: 'worksheet'` to StepBudget. Consume existing grade, position, budget line, and cost basis values without changing payloads or AED conversion.

- [ ] Write `budget worksheet keeps allocation fields visible and restores allocations`. Seed two positions and an eligible budget line. At 390px focus the grade quantity input and assert its bounds do not intersect the bottom toolbar after scrolling. Allocate two positions, select Budgeted, choose the line, wait for Saved and reload. Assert quantity 2, the funding choice, the checked line, and matching allocated/requested AED totals.
- [ ] Run the targeted command with `-g 'budget worksheet'`. Expect the worksheet layout assertion to fail before implementation. Add an assertion for the labeled narrow-screen row if clearance already passes.
- [ ] Recompose the three sections into ruled groups, with tabular numerals and in-place validation. Below 768px make row controls and values readable as labeled stacks. Preserve the Unbudgeted reason, Cost Basis, and existing server-derived totals.
- [ ] Rerun the filtered command and `npm run test:ui -- e2e/request-flow-four-steps.spec.ts`. Expect zero failures. Commit as `feat: redesign request budget worksheet`.

### Task 4 — Review and advice handoff

**Interfaces:** Add optional `presentation?: 'worksheet'` to StepReview. Use existing `onEditStep`, Wizard return-to-review state, and get-advice transition.

- [ ] Write `review edit updates the brief before advice`. Seed a valid draft, open Review and assert one Get advice button and a control named “Edit the need”. Edit the narrative and choose Update and return to Review. Assert the updated narrative and regenerated brief, then assert Advice receives the current saved version in the query string.
- [ ] Run the targeted command with `-g 'review edit'`. Expect the worksheet Review assertions to fail before implementation.
- [ ] Render the brief, answers, and cost ledger as ruled sections. Give edit controls section-specific accessible names, render the sole Get advice action in the existing bottom toolbar, and keep blockers and the advice-return notice close to the affected content. Preserve the discard dialog and advice error handling.
- [ ] Rerun the filtered command and the existing Advice suite. Expect zero failures. Commit as `feat: redesign request review and advice handoff`.

### Release verification

- [ ] Run `npm run test:unit`, `npm run lint`, and `npm run build`. Record exit codes and any baseline failures.
- [ ] Run `npm run test:ui -- e2e/request-edit-worksheet.spec.ts e2e/request-flow-four-steps.spec.ts e2e/request-flow-advice.spec.ts`. Expect zero failures.
- [ ] Capture all four authenticated steps at 1440 and 390, and check alignment, overflow, and toolbar clearance at 1024, 820, 768, and 320. Verify keyboard navigation, reduced motion, save error and retry, conflict, loading, and discard confirmation. Use seeded fixtures. Confirm one primary action per step. At 1440 and 320px, verify code copy, draft list and refresh, save status, allowed step jumps, Back, discard confirmation, and the primary action are available from the bottom toolbar in their applicable states.
- [ ] Review the full diff against the spec. Confirm create still uses its default presentation and verify the Advice return path with a changed draft.
