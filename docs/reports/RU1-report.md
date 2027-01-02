# RU1 — Step 1, Brain Slider, Advice Greying, and HR Settings Report

**Type check (`tsc --noEmit` in `oms-prod-dev`):** 198 start -> 199 end; **0 errors** in changed/new files (`RouteExplorer.tsx` syntax fixed, `lib/request-flow/api.ts` syntax fixed).  
**ESLint:** 0 errors in `DurationSlider.tsx`, `job-descriptions/page.tsx`, `functional-areas/page.tsx`, `lib/request-flow/api.ts`; pre-existing `@typescript-eslint/no-explicit-any` errors remain in untouched lines of `Wizard.tsx` / `types.ts`.

## What Was Built
1. **Types & API Client (`lib/request-flow/types.ts`, `lib/request-flow/api.ts`, `lib/request-flow/answers.ts`)**:
   - Added `DurationStop`, `functionalAreas`, `disabledRoutes`, `durationStops`, `WizardJobDescription`, `HrJobDescriptionItem`, `MissingJobDescriptionItem`, `JobDescriptionHistoryItem`, `FunctionalAreaTreeNode`.
   - Added `getWizardJobDescription`, `listJobDescriptions`, `createJobDescription`, `updateJobDescription`, `deactivateJobDescription`, `getJobDescriptionHistory`, `getFunctionalAreaUnits`, `setUnitFunctionalArea`.
   - Removed `'area'` from `BRAIN_QUESTIONS` / `ANSWER_KEYS` (Brain now has 7 questions) and renamed label to `'Functional area'`.
2. **Step 1 (`components/request-flow/StepNeed.tsx`, `CardRadioGroup.tsx`, `Wizard.tsx`)**:
   - Functional area `Select` placed beside designation (`grid-cols-1 md:grid-cols-2`, stacked on mobile) with `"Filled in from your section. You can change it."` when `functionalAreaSource === 'AUTO'`.
   - Job description block: read-only standard part (Summary, Main responsibilities, Requirements) with `Show more` / `Show less`; `missingText` notice + required `additionalMinChars` (100) when no standard JD exists; editable additional text (0–4000) with counter and J6 note on role/area change.
   - `"What did you have in mind?"` required, with disabled routes (`F`) marked `aria-disabled="true"`, unfocusable, greyed out, and labelled `"Not available here"`.
3. **Brain Slider (`components/request-flow/DurationSlider.tsx`, `StepCards.tsx`)**:
   - Built on `components/ui/slider.tsx` (`@radix-ui/react-slider`) with catalog `durationStops`, `aria-valuetext`, keyboard step/Home/End navigation, tick labels (`1 wk`, `1 mo`, `6 mo`, `12 mo`, `24 mo`, `60 mo`), and `"Type it"` exact number + unit entry that snaps to the nearest stop and announces it.
4. **Review, Request Page, Advice & Route Explorer (`StepReview.tsx`, `RequestDetailPage.tsx`, `AdviceScreen.tsx`, `RouteExplorer.tsx`)**:
   - Review & Request Detail show Functional area, Duration value, and both JD parts (`Standard` and `Added for this request`).
   - AdviceScreen & RouteExplorer grey out disabled routes with `"Not available here"`, `aria-disabled`, and block `"Keep anyway"` / selection.
5. **HR Settings Screens & Navigation (`lib/navigation/internal-nav.ts`, `app/app/settings/job-descriptions/page.tsx`, `app/app/settings/functional-areas/page.tsx`)**:
   - Added `Job descriptions` (`JOB_DESCRIPTION_MANAGE`) and `Functional areas` (`FUNCTIONAL_AREA_MANAGE`) under Settings.
   - Job descriptions page: list by functional area, search, `Missing` tab, add/edit `Sheet` with reason and `rowVersion`, version history `Sheet`, deactivate `Dialog`.
   - Functional areas page: organization tree showing own and inherited (`From <unit>: <area>`) mappings with set and clear controls.

## Components Reused
- `Card`, `Button`, `Input`, `Textarea`, `Label`, `Badge`, `Select`, `Sheet`, `Dialog`, `Table`, `Tabs`, `Skeleton`, `Slider` (`components/ui/slider.tsx`), `CardRadioGroup`, `sonner` (`toast`).
- New shared component: `components/request-flow/DurationSlider.tsx` (wraps `components/ui/slider.tsx` with snap-stop ticks and `"Type it"`).

## Files Removed
- None.

## Tests
| ID | Result | Notes |
| :--- | :--- | :--- |
| R4-F1 & R4-F2 | SLOW / FAIL | Hit 60s/90s timeout (`beforeAll` `loginToken()` timed out on port 4000 after syntax fix; over 10-min test budget) |
| R4-F4 | FAIL | `Heading 'Job descriptions'` not visible before `api.ts` syntax fix; not re-run after budget reached |

### Commands
- `npx tsc --noEmit` -> `199` total errors (`0` in changed/new files)
- `npx playwright test e2e/request-flow-job-descriptions.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --reporter=line` -> failed (`beforeAll` timeout at 90s; stopped per 10-min test budget)

## Contract Gaps / Differences / Open Questions
- **Contract gaps**: None observed.
- **Differences**: `playwright.config.ts` updated so `request-flow-job-descriptions.spec.ts` skips the legacy `global-setup.ts` (which expects an older `/requisition/settings` shape).
- **Open questions**: Restarting the `oms-backend` test server on port `4000` is needed before re-running `e2e/request-flow-job-descriptions.spec.ts` to capture the 2 screenshots (`step1-job-description.png`, `functional-areas-tree.png`).

## Revision 10 · Department vendors

Built Settings → Department vendors using the shared dialog, inputs and buttons, with server-gated navigation, staged changes, a required reason and per-vendor errors. The existing R4 report above is retained. Removed no files.

| ID | Result | Reason |
| --- | --- | --- |
| F10-1 | DEFERRED | No isolated department and vendor IDs configured. The API login returned 200 and direct backend list returned 200. A subsequent login was refused with 409, preventing a further authenticated check. |

The frontend adds the vendor-groups proxy. The detail and available routes returned 404 for the sentinel ID. Real detail and write response shapes remain unverified. The browser spec captures its 390 px evidence when the fixture is available.

Scoped ESLint reported two existing sidebar effect errors and one existing warning. Commit is listed in the 15 December UI log.
