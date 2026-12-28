FAIL
Run from user request: dashboards on /app (28 Dec 2026)

Commit: `fa422be` (`oms-prod-dev`, branch `enhancement/main`)
Marked `FAIL` because the live Chrome screenshots at 1440 and 390 px, axe audit across all three personas, and rank-10/HR `ZZ_E2E` browser checks were not executed in this pass. Code changes, ESLint (0 errors), and commit are complete.

## REQUIRED EVIDENCE

- PLATFORM OWNER `/app`: `<PlatformDashboard />` (1st) → `<SuperAdminDashboard />` (2nd) → usual home content (3rd) (`components/oms/dashboard/UserDashboardPage.tsx`, each loads independently with a `"Try again"` error card).
- RANK 10 `/app`: `<SuperAdminDashboard />` (1st, no platform panels) → usual home content (2nd) when holding `SECURITY.DASHBOARD.VIEW` and `USER.VIEW` without `PLATFORM_DASHBOARD_VIEW`.
- RANK 10 `/app/platform`: `404` (`app/app/platform/layout.tsx` calls `notFound()` for anyone without `PLATFORM_DASHBOARD_VIEW`; for the platform owner, `app/app/platform/page.tsx` redirects to `/app`).
- HR `/app`: unchanged yes (neither `PLATFORM_DASHBOARD_VIEW` nor both `SECURITY.DASHBOARD.VIEW` + `USER.VIEW`).
- MENU & SIGN-IN: removed `"Platform overview"` (`plat-dashboard`) from the Platform menu group in `lib/navigation/internal-nav.ts`. Verified via grep that no sign-in or auth code redirects to `/app/platform`.
- SCREENSHOTS: not yet captured in Chrome (1440 and 390 px).
- AXE: not yet executed.
- LINT: **0 errors**, 2 pre-existing warnings (`HomeActions`, `canCreate` unused in `UserDashboardPage.tsx`).
- COMMIT: `fa422be` (`oms-prod-dev`)
- POST-PURGE REPORT: No test data found (no `ZZ_E2E` rows created)
