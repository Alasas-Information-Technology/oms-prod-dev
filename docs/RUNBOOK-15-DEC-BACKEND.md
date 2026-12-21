# Runbook, 15 Dec 2026, back end (Antigravity): vendors in step 1 (revision 10)

**Spec:** `REQUISITION-FLOW-REVISION-10.md`. **Prompts:** `REQUISITION-FLOW-REVISION-10-PROMPTS.md`. **SQL:** `requisition-flow-16-request-vendors.sql`. **Checkout:** `oms-backend`.

## Before you start

Copy:
- the spec and the prompts file into `oms-backend/docs/` and `oms-prod-dev/docs/`;
- the SQL file into `oms-backend/docs/sql/`.

## Order (updated after OR0: the org chart is cleaned first)

| # | Who | What |
| :--- | :--- | :--- |
| 1 | Antigravity | **RV0** ✅ and **OR0** ✅ done 15 Dec |
| 2 | You | Copy `ORG-CLEANUP-15-DEC.md`, the new spec and both prompts files into the `docs/` folders, and the three SQL files into `oms-backend/docs/sql/` |
| 3 | You | Take a dated copy. Run `kscr-int-03-test-data-cleanup.sql` as it is (REPORT), check the counts, then set `@mode = 'DELETE'` and run again. It now also removes the ZZ_E2E test unit and REQ-2026-1893 (a test request in that unit) |
| 4 | You | Run `org-01-cleanup.sql`. Send me the grids (types, the DAFZ and DIGITAL trees, departments with no head, function codes) |
| 5 | Antigravity | **OR1** (prompt in `ORG-CLEANUP-15-DEC.md`). Codex runs **OR2** after it |
| 6 | You | Run `requisition-flow-16-request-vendors.sql`. Its "uses" grid should show no NO GROUP row |
| 7 | Antigravity | **RV1 → RV2 → RV3** (prompt 2 below). Send me `RV-series-summary.md` |
| 8 | You, on the org page | Set heads for the departments the org-01 report lists (and re-save DAFZA Finance's head), before testing requests from those sections |

The UI (`RUNBOOK-15-DEC-UI.md`): OR2 after OR1; RU1 after RV1; RU2 and RU3 after RV2.

## Prompt 1 (RV0)

````
Read docs/REQUISITION-FLOW-REVISION-10-PROMPTS.md. Run task RV0 exactly as written there. These blocks are in force, in this order: BACKEND RULES and FAST TESTS from docs/REQUISITION-FLOW-REVISION-4-PROMPTS.md, then REVISION 10 from docs/REQUISITION-FLOW-REVISION-10-PROMPTS.md. It is read-only. Write docs/reports/RV0-report.md and commit only the report.
````

## Prompt 2 (RV1 to RV3, after file 16 has run)

````
Read docs/REQUISITION-FLOW-REVISION-10-PROMPTS.md. Run RV1, RV2 and RV3 in that order, each exactly as written there. These blocks are in force, in this order: BACKEND RULES and FAST TESTS from docs/REQUISITION-FLOW-REVISION-4-PROMPTS.md, then REVISION 10 from docs/REQUISITION-FLOW-REVISION-10-PROMPTS.md. Print DB_NAME() first. Check that file 16 has run (vendor.tbl_Department_Vendors and requisition.tbl_Requisition_Vendors exist); if not, stop and say so. Never change the schema. One commit and one report per task. At the end, write docs/reports/RUNBOOK-15-DEC-BACKEND-log.md with each task's status, commit and test IDs (PASS, FAIL, NOT RUN).
````