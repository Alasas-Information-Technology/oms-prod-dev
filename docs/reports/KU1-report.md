# KU1 Report — KSCR Job Families & Job Profiles UI

## Summary
Implemented the KSCR engine settings frontend screens, API proxy, navigation entries, and Playwright E2E tests (`F-K1`, `F-K2`) in `oms-prod-dev`, verified against the live `oms-backend` (`/api/v1/kscr/*`) and `DIEZ-BUILD-DB`.

## Changes Made
1. **API Proxy (`app/api/kscr/[...path]/route.ts`)**
   - Forwards `GET`, `POST`, `PATCH`, `PUT`, `DELETE` for `owner-units`, `job-families`, and `job-profiles` to `/api/v1/kscr/*`.
2. **Navigation (`lib/navigation/internal-nav.ts`)**
   - Added `Job families` (`/app/settings/job-families`) and `Job profiles` (`/app/settings/job-profiles`) under `KSCR engine settings` (`nav-kscr-engine-settings`), keeping `Functional areas` in place for the next series.
   - Permitted roles `SUPER_ADMIN`, `SYSTEM_ADMIN`, `HR`, `HR_SPECIALIST` to see the settings group and KSCR items.
3. **KSCR Client & Types (`lib/kscr/types.ts`, `lib/kscr/api.ts`)**
   - Typed all 10 `/kscr/*` endpoints (`UUID` string IDs, `ownerUnitId` on ownership updates, `weightsState`, `weightTotal`, and batch weight history).
   - Configured `no-store` + `Cache-Control: no-cache, no-store, must-revalidate` on GETs and structured `KscrApiError` extraction.
4. **Job Families Screen (`app/app/settings/job-families/page.tsx`)**
   - Table displaying code, name, owning unit (name + `Department` / `Section` badge), job description (`Yes` / `No`), and profile count, with distinct loading, empty, and error states.
   - Edit sheet with searchable owning-unit picker grouped by department with its sections, job description textarea with live character count, and inline 422 error display.
5. **Job Profiles Screen (`app/app/settings/job-profiles/page.tsx`)**
   - Searchable and family-filterable table showing profile code, profile name, grade, designation, category, deployment, linked family chips, and text+badge weights status (`Not set`, `Incomplete`, `Complete`).
   - Detail sheet with 3 tabs:
     - **Profile**: auto-uppercased profile code, profile name, Save.
     - **Families**: multi-select checkboxes of active job families, Save.
     - **Weights**: per-pillar rows (`Rated` / `Rule-based`), 1-decimal weight input, pass mark input, running total (`N of 100`), reason input, Save gated on total === 100 and reason >= 3 chars, and append-only weight change history formatted as `<pillarCode> weight <old> → <new>`.
6. **Attribute Pages Removal**
   - Verified in KR0 that no legacy attribute pages or menu items existed in `oms-prod-dev`; none remained to remove.
7. **Playwright E2E Tests (`e2e/kscr-settings.spec.ts`, `playwright.config.ts`)**
   - `F-K1`: Verified nav placement, 422 inline error from the backend, section + description save & reload persistence, `390 px` & `1440 px` layout, and data restoration.
   - `F-K2`: Verified profile code auto-uppercasing, name + family save & reload persistence, weights tab `90 of 100` disabled vs `100 of 100` + reason enabled (without clicking Save on weights), `390 px` & `1440 px` layout, and data restoration.

## Verification
- `cd oms-prod-dev && npx playwright test e2e/kscr-settings.spec.ts`: **2 passed (2.8m)** (`F-K1`, `F-K2`).
- `cd oms-prod-dev && npx tsc --noEmit`: 0 errors in any KU1-added or modified files (199 pre-existing errors in unrelated employee/form-kit/test files).
