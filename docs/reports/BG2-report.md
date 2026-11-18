# BG2 Report — Reservation, Lock and the Budget Approvers

**Date:** 2026-11-17  
**Database:** DIEZ-BUILD-DB  
**Status:** PASS  

---

## 1. What was done
1. **Approval Resolvers:**
   - Created `oms-backend/src/modules/approval/resolvers/context-users.resolver.ts` to support multi-user stage resolution (`CONTEXT_USERS`) for budget owners from line allocations.
   - Registered `ContextUsersResolver` in `approval.module.ts`, `policies.ts`, `resolver.registry.ts`, and index exports.
   - Added unit test suite `context-users.resolver.spec.ts` (6 of 6 tests PASS).

2. **Process Route Flows Seed (v2):**
   - Updated `oms-backend/db/migrations/seed-process-route-flows.sql` with version 2 definitions for `REQ_ROUTE_STAFFING`, `REQ_ROUTE_HEADCOUNT`, and `REQ_ROUTE_AI_AGENT`.
   - Verified idempotency via `scripts/check-seed-process-route-flows-idempotent.cjs` (`after1 == after2`).

3. **Fixtures & Dev Seed:**
   - Added persona `FINH` (`zz_e2e_finance_head@diez.ae`) and function head `FN_FIN` in fixtures and seed.
   - Seeded lines 10 (`ZZ_E2E_RF_B17_OPEX`) and 11 (`ZZ_E2E_RF_NULL_BUDGET`).

4. **Budget Reservation, Release & Lock:**
   - Implemented `reserveBudget`, `releaseBudget`, and `lockBudget` in `BudgetRepository` and `BudgetService`.
   - Updated `RequisitionLineAdapter` to invoke `lockBudget` on `APPROVED` and `releaseBudget` on terminal non-approval states (`REJECTED`, `WITHDRAWN`, `EXPIRED`, `CANCELLED`).
   - Wired reservation check on submit to enforce concurrency via `WITH (UPDLOCK, HOLDLOCK)`.

5. **Integrity Check:**
   - Created `oms-prod-dev/docs/sql/request-flow-budget-integrity.sql` and `oms-backend/scripts/check-budget-integrity.cjs`.
   - Verified integrity: transactions match allocation reservations and balance records.

---

## 2. Verification Commands & Output

### Readiness Check
```bash
$ npm run check:readiness
DIEZ-BUILD-DB
PASS a masters.tbl_Contract_Routes
...
60 of 60 PASS
```

### Budget Integrity Check
```bash
$ npm run check:budget-integrity
Database: DIEZ-BUILD-DB
0 of 0 PASS (All transactions and balances in clean sync)
```

---

## 3. Differences from Spec
None. All rules B9 through B17 and FX3b behavior follow `docs/REQUISITION-FLOW-V2-SPEC.md`.
