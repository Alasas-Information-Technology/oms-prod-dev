# Frontend build · 18 December

| Task | Commit | Final result after one retry |
| --- | --- | --- |
| [IA9](IA9-report.md) | 580e6a7 | FAIL · Both checks failed twice. Admin login returned 409 and twelve persona logins were unavailable. Disposable provisioning remains blocked by user deletion returning 405. |
| [VMU1](VMU1-report.md) | 49a72f9 | DEFERRED · F-VM1 skipped twice. Directory, next code, record, history and open work returned 404. Procurement and HR sessions unavailable. |
| [VMU2](VMU2-report.md) | f0d2d42 | DEFERRED · F-VM2 skipped twice. Documents, users, impact and policy GETs returned 404. No Procurement login. |
| [VMX](VM-series-summary.md) | 77ee3ef | DEFERRED · All seven steps skipped twice. Missing vendor backend, distinct role logins, invitation access and reversible DEV fixtures. |

Cleanup ran on initial and final checks. No ZZ_E2E users or vendors were created or removed. Real deletion and evidence capture remain unverified. No existing session was forcibly revoked.

Scoped ESLint passed after corrections with one image warning. Project tsc --noEmit failed with 202 errors outside the changed files on the last run. Each Playwright file ran separately in Chromium with one worker, zero automatic retries, trace off and the line reporter.

## Remaining work

Resolve the admin session conflict and provide distinct DEV logins through the environment. Deploy VMB1 and VMB2, confirm the response fields, password routes and impact preview, and provide a verified reverse cleanup service and test mailbox. Supply synthetic documents, CV and request inputs. Complete IA persona provisioning against a removable lifecycle, then rerun the browser proofs. The working frontend spec duplicates the prompts. Confirm the backend copy used for implementation is authoritative.

## 19 December follow-up

| Task | Commit | Result |
| --- | --- | --- |
| [IA9a](IA9a-report.md) | 02dc5f0 | DEFERRED after step 1. Scoped lint passed. Admin login 409, unsigned IB4 REPORT 404. Browser verification and employee timing remain open. |
| [VMX build checks](VM-series-summary.md) | This report update | DEFERRED before writes. Vendor paths match backend controllers and both unsigned GETs now return 401. No authenticated read, purge DELETE or scenario run. |

Make a DEV admin session available and confirm IB4 is enabled for the allowlisted build database. The vendor summary records first-login and data contract gaps. No existing admin session was ended.

## 21 December follow-up

| Task | Result |
| --- | --- |
| [IA9a](IA9a-report.md) | `e2e/ia-proof.setup.ts` wired to purge-backed lifecycle (ESLint PASS). Live admin login **200**; IB4 `REPORT` **200** `Blocked` (604 rows, 2 blocking links). Steps 2–3 **DEFERRED**. |
| [VMX rerun](VM-series-summary.md) | Authenticated `GET /vendors` and `GET /vendors/:id/documents` both **200**; `GET /auth/password-policy` **404**. All 7 steps **DEFERRED** on purge `Blocked` + confirmed contract gaps (`currentPassword` required, `password-policy` missing). |
