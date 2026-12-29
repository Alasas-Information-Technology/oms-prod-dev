# IA9a · Accessibility and proof

**Partial.** Admin sign-in returned HTTP 409 requiring confirmation to end the oldest session. No session was revoked. An unsigned POST to the IB4 purge route in REPORT mode returned 404. The backend includes the controller, guarded by the test-support flag, non-production environment and database allowlist. Authenticated REPORT was unavailable.

## Step 1

- Added keyboard focus to dashboard activity, sourcing tables and request totals. Retained the shared focusable table wrapper, department activity focus and conditional request card button semantics already present.
- Changed light-mode primary labels to the secondary ink and corrected approval buttons, badges, requisition settings links, leave and budget text. This shared token also affects other primary controls.
- Matched accessible names to visible organization counts, mobile wizard labels and employee completeness. Retained the existing Leave and Budget H1s and named budget page-size selects.
- Replaced grade filters with pressed buttons since the previous tab triggers lacked panels. Replaced interactive table rows with explicit user and grade buttons and named user menus. Users now open details from the name or menu.
- The previous crawl audited employee detail before recording a timeout and exhausting its global budget. Its timer used the lesser of 60 seconds and the remaining crawl time. That log cannot establish a 60-second employee delay. Profile and overview already start independently. The proof now distinguishes budget exhaustion and measures both calls without identifiers. Live timing remains DEFERRED. No slow API call was confirmed.

| Check | Result |
| --- | --- |
| Scoped npx eslint | PASS after replacing two grade pagination reset effects. Dashboard additions also passed. |
| npx tsc --noEmit --pretty false | FAIL, 202 errors outside scope. Ran before the last grade pagination and dashboard focus edits. |
| git diff --check | PASS on task files |
| Steps 2 and 3 | DEFERRED by the IB4 gate. No setup, browser run, screenshots, user or vendor creation or DELETE. No teardown required an attempted deletion. |

Reused Button, Badge and existing table components. No files removed. Changes cover app and component files plus e2e/ia-proof.spec.ts. The build log identifies the commit. Verify contrast, labels, focus, headings, mobile layout and timings with live disposable sessions before acceptance.

## 21 December · Purge-backed setup & live gate

- Updated `e2e/ia-proof.setup.ts` to call the backend `POST /api/v1/test-support/e2e/purge` directly (`REPORT` at start, `DELETE` only if `Ready`, teardown `DELETE` asserted whenever activated even on failure). Uses `confirmRevokeOldest: true` for admin login. No credentials, tokens, or personal data logged.
- `npx eslint e2e/ia-proof.setup.ts`: **PASS**. `git diff --check e2e/ia-proof.setup.ts`: **PASS**.
- Live admin check against running backend (`http://localhost:4000/api/v1`):
  - `POST /api/v1/auth/login` (`confirmRevokeOldest: true`): **200**
  - `POST /api/v1/test-support/e2e/purge` (`{ mode: "REPORT" }`): **200** — `Blocked: test data is linked to real data (see the grids)` (604 rows, 21 tables, 2 blocking links: `FK_Grade_Family_Family` on `grade.tbl_Grade_Family` (2), `FK_SrcFile_By` on `sourcing.tbl_Candidate_Files` (133)).
- **Steps 2–3 result:** **DEFERRED** per IA9a rule — purge `REPORT` is `Blocked`, so `DELETE` was NOT run and persona provisioning / live crawl stopped cleanly without touching real data.
