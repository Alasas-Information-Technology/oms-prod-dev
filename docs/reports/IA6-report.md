# IA6 Settings home and Administration

Settings now groups permitted cards under Requests and approvals, Hiring and KSCR, People and leave, Vendors and documents, and Budget. Empty groups disappear. Budget setup uses authenticated super-admin access with no demo fallback. Leave setup moved intact. Job families and profiles share a page with Certifications, which reuses JobFamilyCriteria for the selected family’s CERT pillar and preserves the full criteria payload. Document types combines DocumentTypesWorkspace with Company and Person requirements. ApprovalProcessEditor switches canvas through the view parameter.

Administration now has Organization and Grades with Reference data and a new-grade route. Users switches between the existing internal list and VendorUsers with VENDORUSER.MANAGE. Give portal access opens the bulk workflow in a Sheet under the existing USER.IMPORT action gate. Security uses the server session for Activity, Settings and Identity health. Settings requires SECURITY.ADMIN or wildcard. Identity health uses IDENTITY_INTEGRITY_VIEW.

Removed standalone source pages after moving their content, retired users/import to Employees and removed Roles, Administration settings and Reports without targets. Updated next.config.ts, affected navigation, breadcrumbs and links. Reused ModuleTabs, Card, Sheet and the existing workspaces.

## Verification

| Check | Result |
| --- | --- |
| Old settings and administration URLs | PASS for all 16 redirect statuses and destinations |
| Administrator and HR card comparison | DEFERRED. API health and both IB1 GET routes were unreachable. Authenticated landing pages remain unverified. |
| Next type generation and staged whitespace | PASS |
| Project type check | FAIL with 203 diagnostics on the end run. Fixed the one changed chart legend diagnostic. The other 202 match IA5 by file and count. |
| Final scoped compiler diagnostics and ESLint | PASS on 37 files with zero errors and zero warnings |

Ran `npx playwright test e2e/settings-moves.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --reporter=line` with one pass and one skip. Ran `npx next typegen`, `npx tsc --noEmit` once, changed-file TypeScript diagnostics, `npx eslint <changed files>` and `git diff --cached --check`.

## Contract gaps, differences and open questions

GET /home/needs-you and GET /navigation/resolve returned connection refused. No live response comparison was possible. Certifications uses existing job-family criteria because there is no separate catalogue in this checkout. The vendor filter retains vendor-specific operations including deactivating a vendor’s accounts. Live role checks remain outstanding.

Find the containing commit with `git log -1 --format=%h -- docs/reports/IA6-report.md`.
