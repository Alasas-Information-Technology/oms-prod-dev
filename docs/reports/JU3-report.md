# JU3 Report — Brain answers fixed by the job profile, locked (Revision 5 section 14)

## 1. Changes Implemented
1. **Brain (`StepCards.tsx`, `Wizard.tsx`)**:
   - When the line has a selected job profile (`salaryGradeId` / `lockedProfileAnswers`), `Level` (category) and `Location` (deployment) render as read-only locked summary cards (`locked-answer-level`, `locked-answer-location`) instead of `<CardRadioGroup>` choices, with the `"From the job profile"` badge and a `"Change job profile"` button that navigates back to Step 1.
   - `allProblems` and `completedSteps` in `Wizard.tsx` exclude `level` and `location` when `salaryGradeId` is set so `Continue` never waits on them.
   - `enqueueSave` in `Wizard.tsx` continues to omit `categoryId` and `deploymentId` when `salaryGradeId` is set so the server's `FIELD_FROM_PROFILE` guard is respected.
   - Drafts without a job profile (`lockedProfileAnswers = null`) remain unchanged and editable.
2. **Review (`StepReview.tsx`, `Wizard.tsx`)**:
   - Added `hasJobProfile` prop; `Level` and `Location` rows in the Review summary table show the `"From the job profile"` badge when `hasJobProfile` is true.
3. **Playwright Test (`oms-prod-dev/e2e/ju2-job-profiles.spec.ts`)**:
   - Added `R5-F4` testing locked `Level` and `Location` with `"From the job profile"` badges, no radio groups for them, `"Continue"` enabled without answering them, `"Change job profile"` opening Step 1, and switching profiles updating both values.

## 2. Verification
- **Lint**: `npx eslint components/request-flow/StepCards.tsx components/request-flow/StepReview.tsx components/request-flow/Wizard.tsx e2e/ju2-job-profiles.spec.ts` -> `StepCards.tsx` and `StepReview.tsx` have 0 errors; `Wizard.tsx` has 5 pre-existing errors (`react-hooks/set-state-in-effect` and `@typescript-eslint/no-explicit-any` outside the lines changed).
- **Build**: `rm -rf .next && npm run build` -> **PASS** (`0` errors, 85 static/dynamic routes compiled).
- **Playwright `R5-F4`**: **DEFERRED** — `oms-prod-dev/playwright.config.ts` requires the `F0` fixture (`oms-backend/scripts/e2e/kscr-ui-fixture.ts`), which is not built yet (`MODULE_NOT_FOUND: './kscr-ui-fixture.ts'`).
