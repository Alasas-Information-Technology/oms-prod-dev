PASS

# FT5 Report — "Your 2026 in OMS"

**Date:** 2026-12-26  
**Database:** `DB_NAME()` = `DIEZ-BUILD-DB`  
**Branches:** `oms-backend` `festival-themes` · `oms-prod-dev` `festival-themes`

## REQUIRED EVIDENCE

```text
SOURCES:
  requests raised = requisition.tbl_Requisitions.requestor_user_id (created_date)
  approval decisions = requisition.tbl_Requisition_Approvals.decided_by_user_id (decided_at)
  CVs reviewed = selection.tbl_Selection_Decisions.decided_by (decided_at)
  employees added = employee.tbl_Employee.created_by (created_date)
  intake batches created = intake.tbl_Round.created_by (created_at)
OWN DATA ONLY: request with another user's id returned the signed-in user's numbers = yes
NOTHING TO SHOW: persona with no activity → no strip = yes
SCREEN: docs/evidence/festival/FT5/home-jan01-light.png | docs/evidence/festival/FT5/home-jan01-dark.png
ROUTE CHANGES: GET /api/v1/me/year-review (baseline updated: 638 routes, 483 OpenAPI paths)
POST-PURGE REPORT: No test data found
```

## Verify Table

| Check | Expected | Actual | Pass |
| --- | --- | --- | --- |
| Auth required | Unauthenticated → `401` | `GET /api/v1/me/year-review?year=2026` returned `401` | PASS |
| Own data only | Query param `userId=<other>` ignored | Identical JSON returned (`70 requests`, `1 employee`, `3 intake batches`, `December`) | PASS |
| Empty year / activity | `items: []`, `busiestMonth: null`; no strip rendered | `year=2020` returned `{"year":2020,"items":[],"busiestMonth":null}`; Chromium rendered `0` strips | PASS |
| Strip on 1 Jan (light & dark) | Shows sentences and busiest month, works without motion | Visible in both screenshots (`home-jan01-light.png`, `home-jan01-dark.png`) | PASS |
| Next.js proxy route | `/api/v1/me/year-review?year=2026` forwards query once | Fixed double query string in `app/api/v1/me/year-review/route.ts`; returned `200` with `year: 2026` | PASS |
| API baseline & lint | `snapshot:api` updated; `nest build` & `eslint` 0 errors | `638` routes / `483` OpenAPI paths exported; `nest build` 0 errors; `eslint` 0 errors | PASS |
| Test data cleanup | Read-only queries against existing data | Zero `ZZ_E2E` rows created; `POST-PURGE REPORT: No test data found` | PASS |
