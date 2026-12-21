# IA9 · Permissions, Home and proof

**Partial acceptance.** IB2 commit 256a48d and the required build database grants were verified. Commit 5375894 already contained the implementation and masked evidence when the task resumed. This report accompanies the remaining fixes. Both commits are identified in the series summary.

## Implementation

- AuthContext and the new auth context proxy read employee key, code, audience, roles and effective permissions on sign-in and session reload. Preserve the server wildcard. Profile edits update display fields only.
- Internal navigation, sidebar, global search, settings cards and page access use the approved D11a rules. My space requires an employee link and SELF_PROFILE_VIEW. Keep held gates and server scope checks. Security activity uses panel permissions. Sessions without dashboard access have no equivalent aggregate endpoint verified.
- UserDashboardPage selects Department head, Section head, HR, Requestor and Outsource team in that order. One view hides the switcher. No eligible view shows module links. HomeActions retains separately gated creation and recent requests. Removed the internal Needs you query, cards and frontend proxy. The backend and vendor page remain.
- Reused shared tabs, cards and tables. Fixed keyboard access and page headings, labeled budget pagination and adjusted budget loading and search reset handling. The final fixes have scoped checks only.

## Verification

| Check | Result | Evidence |
| --- | --- | --- |
| Administrator | PASS | Context validated. Home and menu at 390 and 1440 px, 14 entries. My space opened with Profile selected. Settings shortcut checked. |
| Hidden paths | PASS 9, DEFERRED 1 | Both onboarding paths, four budget paths, vendor new and detail, and public candidate path returned 404. Vendor onboarding documents required a vendor session. |
| Other personas | DEFERRED | No role-specific environment identities. No administrator substitution. No other counts or screenshots. |
| Crawl | SLOW and FAIL | 227 distinct URLs queued, 24 internal templates reached out of 38. An employee detail exceeded the page budget. Remaining links were unverified. |
| Headings, tabs, axe and mobile width | FAIL | 11 templates passed the combined checks and 13 reported issues. No overflow or arrow failures in the retry. See breakdown below. |
| Scoped checks | PASS | ESLint and TypeScript diagnostics clean on the final changed sources checked in batches. Next type generation and whitespace checks passed. |
| Project compiler | FAIL | 203 diagnostics on the single project run. Fixed one session type error and verified it with scoped diagnostics. 202 were outside the changed files. |

Ran `npx playwright test e2e/ia-proof.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --reporter=line` with one pass and one failure. Retried only the failed test with `-g "IA9 Home link crawl"`. Stopped browser testing after the slow result. Also ran scoped `npx eslint`, `npx next typegen`, `npx tsc --noEmit --pretty false` and scoped compiler checks.

**Passed on retry** — My space, Selection, Work reports, Vendors, Settings, Security, request detail, approval settings, sourcing settings, job families and document types.

**Findings on retry** — Home and Sourcing had scroll focus issues. Approvals, Employees and requisition settings had contrast issues. Requests had ARIA, contrast and scroll issues. Organization had contrast and label mismatches. Users had unnamed and nested controls. Grades had ARIA and scroll issues. New request and employee detail had label mismatches. Leave and budget setup lacked headings and had contrast issues. Budget also lacked a select label. Later changes to focus, request controls, headings and select labels need browser confirmation.

## Contract gap

Backend authorization/users/users.controller.ts:227–241 explicitly returns 405 for user deletion. Deactivation retains accounts. No API for disposable rollback was found. Creating ZZ_E2E users would violate the required reverse cleanup. No users, vendors, head grants or units were created. The proof setup validates available environment accounts and removes temporary browser state. It does not implement disposable provisioning. A backend test lifecycle with guaranteed removal is needed for the remaining proof. No backend changes were made.

## 18 December rerun

The Chromium proof failed both assertions requiring authenticated coverage. Admin login returned HTTP 409. The other twelve roles lacked distinct environment logins. Persona checks are DEFERRED. No active session was forcibly replaced. The setup now attempts logout in reverse order and removes local state even after failure. Cleanup ran and removed temporary state. Zero users and zero vendors were created or removed because permanent user deletion is unavailable. Disposable provisioning and the full crawl remain outstanding. Scoped ESLint passed. Project tsc reported 202 errors outside the changed setup. See the frontend build log for the follow-up commit and retry.
