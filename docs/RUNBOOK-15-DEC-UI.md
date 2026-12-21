# Runbook, 15 Dec 2026, UI (Codex): vendors in step 1 (revision 10)

**Spec:** `REQUISITION-FLOW-REVISION-10.md`, sections 3.2, 4 and 5. **Prompts:** `REQUISITION-FLOW-REVISION-10-PROMPTS.md`, RU1 to RU3. **Checkout:** `oms-prod-dev`.

## Order

| # | Prompt | Needs (back end) | What |
| :--- | :--- | :--- | :--- |
| 0 | OR2 | OR1 | Org screens and level pickers read the live unit types (prompt in `ORG-CLEANUP-15-DEC.md`, run it first and on its own) |
| 1 | RU1 | RV1 | Settings → Department vendors |
| 2 | RU2 | RV2 | Step 1 vendors panel, Review row, approver view |
| 3 | RU3 🛑 | RV2, and RU1 and RU2 merged | Vendors and CVs tab on the request page; the sourcing screens go; axe and 390 px |

## START PROMPT (paste into Codex once, in oms-prod-dev)

````
Read docs/REQUISITION-FLOW-REVISION-10-PROMPTS.md. Run RU1, RU2 and RU3 in that order, each exactly as written there. For every task, these blocks are in force, in this order: FRONTEND RULES and FAST UI TESTS from docs/VENDOR-PORTAL-PROMPTS.md, then REVISION 10 from docs/REQUISITION-FLOW-REVISION-10-PROMPTS.md. Log in through the API with E2E_ADMIN_USER and E2E_ADMIN_PASSWORD. Before each task, check that the back-end routes it needs answer with a logged-in session (spec section 6). If they don't, build the screen against the contract, mark its tests DEFERRED with the reason, and go on. One commit and one report per task. At the end, write docs/reports/RUNBOOK-15-DEC-UI-log.md with each task's status, commit and test IDs (PASS, FAIL, SLOW, DEFERRED).
````

**After RU3, send me** `RU-series-summary.md` and the log.