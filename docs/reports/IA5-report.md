# IA5 Modules with tabs

Vendors now reuses VendorDocumentsReviewPage and DepartmentVendorsPage with GroupEditor. Documents require VENDOR_DOCUMENT_REVIEW. Groups use the same successful department query as the sidebar. Moved the review detail under vendors/documents and updated list and version links. Selection reuses meaning search and fairness with SELECTION_TALENT_SEARCH and FAIRNESS_REPORT_VIEW respectively. ModuleTabs wraps the existing Radix Tabs for URL selection and fallback to the first permitted tab. Hidden panels do not mount.

Moved SourcingOverview to /app/sourcing. Removed the four sample budget pages, vendor directory, new and detail pages, vendor-ui-store, export and demo clients, workforce and onboarding pages and clients. Removed obsolete menu, search, not-found and organization dialog links. Budget setup remains live for the next move. Updated next.config.ts.

## Verification

| Check | Result |
| --- | --- |
| Old vendor list, document, groups, search, fairness, procurement, sourcing and workforce links | PASS for eight redirect statuses and destinations |
| Restricted tab visibility and fallback, eight authenticated retired URLs | DEFERRED. No restricted DEV sessions. Removed routes have no redirect rules. The sign-in proxy runs before unauthenticated 404s. |
| Next route generation and whitespace | PASS |
| Project type check | FAIL with 202 errors, zero in changed files |
| Changed-file compiler diagnostics and ESLint | PASS across 23 files, zero errors and zero warnings |

Ran `npx playwright test e2e/module-tabs.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --reporter=line` with one pass and one skip. Ran `npx next typegen`, `npx tsc --noEmit`, scoped TypeScript diagnostics, `npx eslint <changed files>` and `git diff --cached --check`.

## Contract gaps, differences and open questions

Both IB1 GET probes refused connections. No live response could be compared. The groups tab requires a successful read even for an administrator. D8 leaves vendor creation and licence entry unavailable until a real directory ships. No new permissions or service contracts.

Find the containing commit with `git log -1 --format=%h -- docs/reports/IA5-report.md`.
