# IA7 · Menu and proof

**Implemented with partial verification.** The commit containing this report is identified in IA-series-summary.md. No tree-test.md was supplied. Section 4 labels apply.

The sidebar uses the existing permission rules, employee link, assigned corrections and department group read. Search and account links use current destinations. Updated links in Home, attendance, leave, work reports, organization and security. Reused the shared tabs for vendor status and added account tab keyboard navigation. Removed shell sample fallbacks and the obsolete candidate portal API handler and proxy exception. The four D6 sample dashboards remain. No backend changes.

| Check | Status | Evidence |
| --- | --- | --- |
| Administrator Home and menu | PASS | 13 links at 390 and 1440 px. Three masked captures under [ia7](../evidence/vendor-portal/ia7/). |
| Hidden paths | PASS 9, DEFERRED 1 | Eight internal paths and the public candidate path returned 404 directly. Vendor login returned 401. |
| Other personas | DEFERRED | Five internal logins and the vendor login returned 401. Two usernames unavailable. |
| Home crawl, headings, tabs, axe and overflow | SLOW | One route reached and 14 URLs queued. No page completed the combined audit. The runner reported a 90 s timeout despite the intended 60 s limit. Added an explicit 60 s spec cap afterward. No rerun. |
| R9 source inspection | PASS static only | 35 of 38 internal templates had direct references. Traced the Settings budget card, candidate evidence builder and resolver redirects separately. Runtime coverage remains open. |
| Deleted client imports | PASS | No reachable demo-data, USE_FIXTURES or deleted-page fixture imports in the scanned app, vendor and API trees. D6 dashboard fixtures excluded from the deleted set. |
| Scoped ESLint and compiler diagnostics | PASS | 27 surviving changed source and test files clean. Includes link and tab fixes made after the browser run. |
| Project TypeScript | FAIL | 203 diagnostics, including one stale generated candidate API import. Next type generation then removed that reference. No second project run. |

Ran `npx playwright test e2e/ia-proof.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --reporter=line` with one pass and one timeout. Ran scoped `npx eslint`, `npx tsc --noEmit --pretty false`, `npx next typegen`, scoped TypeScript diagnostics and `git diff --cached --check`. No live all-persona sign-off. The series summary gives the crawl and counts.
