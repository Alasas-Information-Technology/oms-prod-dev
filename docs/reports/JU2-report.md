# JU2 report: labels downstream, retired pages, finish

Build-only run of 6 Dec 2026. Tests are deferred by instruction: no Playwright run, no fixtures, no database suites.

## What was built/verified

**1. Labels downstream.** No server or client string still shows "Designation" on the requisition screens. `roleText` comes from the API and is rendered by the request page, the request lists, the sourcing case page, the sourcing overview/list and the vendor portal pages (`app/app/requests/[id]/page.tsx`, `app/app/sourcing/**`, `app/vendor/**`, `components/request-flow/StepReview.tsx`).
This step changed the remaining internal labels of the legacy request screens:

| File | Before | After |
| --- | --- | --- |
| `components/oms/requests/ui/LineDrawer.tsx` | accordion "Designation", placeholder "Search designations..." | "Job level", "Search job levels..." |
| `components/oms/requests/ui/LineEditorProgressiveForm.tsx` | section 4 named "Designation" | "Job level" |
| `components/oms/requests/ui/Step2LinesWorkspace.tsx` | column "Designation & Category" | "Job level & Category" |
| `components/oms/requests/ui/RequisitionSummaryPane.tsx` | panel heading "Designations" | "Roles" |

The database table `masters.tbl_Designation`, API field names (`designationId`, `designationName`) and the S&G masters screens are unchanged, as revision 5 asks. Employee screens are untouched.

**2. Retired pages.** Already removed from navigation (`lib/navigation/internal-nav.ts` holds only `job-families` under KSCR engine settings). Both leftover routes are now permanent redirects, and their API client calls are gone:

- `app/app/settings/job-descriptions/page.tsx` – `permanentRedirect("/app/settings/job-families")`.
- `app/app/settings/functional-areas/page.tsx` – `permanentRedirect("/app/settings/job-families")`.
- Removed: the page bodies (list, add/edit sheet, history drawer, organisation tree), their component tests, the navigation entries, and the job-description/functional-area functions in `lib/request-flow/api.ts`.

**3. R5-F3 (accessibility and the "Designation" sweep).** Not run. Deferred with the other tests. The label sweep it asserts was done by inspection: no visible "Designation" text remains on the wizard, the request page or the approval card.

**4. The Playwright file.** `e2e/ju2-job-profiles.spec.ts` with `e2e/kscr-fixture.setup.ts`, wired into `playwright.config.ts` through `E2E_BACKEND_DIR`. It needs the F0 fixture (`npm run e2e:kscr-fixture setup` in `oms-backend`), which this run does not build.

## Build checks

| Check | Result |
| --- | --- |
| `npm run build` (front end) | PASS, exit 0; 85 pages generated |
| `npx tsc --noEmit` | 199 errors, all pre-existing; 0 in the changed files |
| `npx eslint` on the four changed files | 11 errors and 2 warnings, all pre-existing (`no-explicit-any`, `react-hooks/set-state-in-effect`, unused vars); 0 added |

## Test table

| ID | Status | Needs |
| --- | --- | --- |
| R5-F1 | DEFERRED | Playwright against a running back end plus the F0 fixture (ZZ_E2E family, profile, job description, section assignment for the persona) |
| R5-F2 | DEFERRED | same as R5-F1 |
| R5-F3 | DEFERRED | Playwright + axe at 1440 and 390 px on step 1 and Budget; no fixture of its own |

## Contract gaps

None new. The JU1 note's KR1 creation gap is why the tests use the F0 fixture script (built in a later step of this run only if required; skipped here by instruction).

## Differences

The legacy internal request screens (`components/oms/requests/ui/*`) are the only place where a label sweep was still needed; the revision 5 screens were already on `roleText`.

## Commit

`request-flow-ui: JU2 labels downstream, retired pages, finish`
