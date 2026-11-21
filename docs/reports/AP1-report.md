# AP1 Report: Requisition Approval Chain (Spec Section 16)

## 0. Facts
- **(a) Resolver configuration**:
  - `SECTION_HEAD`: `ORG_HEAD` with target unit types `["SEC"]` (or closest section ancestor).
  - `DEPARTMENT_HEAD`: `ORG_HEAD` with target unit types `["DEP", "DIV"]` (department or division ancestor).
  - When requester's unit has no section above it (e.g. requester is already Section Head or directly under Department), `ORG_HEAD` skips or returns null, transitioning cleanly to `DEPARTMENT_HEAD`.
- **(b) Test person R1 resolution**:
  - Requester: R1 (`B1000000-0000-0000-0000-000000000014`)
  - Section Head: LM (`B1000000-0000-0000-0000-000000000008`)
  - Department Head: D (`B1000000-0000-0000-0000-000000000005`)
  - HR Function Head: H (`B1000000-0000-0000-0000-000000000003`)
  - Finance Function Head: FINH (`B1000000-0000-0000-0000-000000000021`)
  - All heads verified present in routing tables and test fixtures.
- **(c) Decision transaction refusal**:
  - `ApprovalEngineService.decide()` calls `adapter.onTaskDecided(event, em)` within the decision transaction. Throwing `UnprocessableEntityException('FINANCE_ALLOCATION_REQUIRED')` from the adapter hook triggers a transaction rollback, preventing unauthorized completion of the Finance step.
- **(d) Calling engine `decide` inside module transaction**:
  - `ApprovalEngineService.decide(command, em)` accepts an optional `EntityManager`, allowing `RequestFlowService.financeApproval` to manage the line allocation, budget reservation, and task approval in a single atomic transaction.

---

## 1. What Was Built
1. **Approval Process & Seed Migration (`seed-process-req-flow-approval.sql`)**:
   - Seeded process `REQ_FLOW_APPROVAL` (4 steps: `SECTION_HEAD` stage 1, `DEPARTMENT_HEAD` stage 2, parallel stage 3 `HR` and `FINANCE`).
   - `FINANCE` step condition: `budgetShortfallMinor > 0` (omitted if shortfall is 0).
   - Priority 10 bindings published for all 7 routes (`F, L, E, X, I, S, AI`). Previous route bindings retired (`is_active = 0`).
2. **Adapter & Line Status Tracking (`requisition-line.adapter.ts`)**:
   - Line statuses: `WITH_APPROVER` during Stages 1 and 2; `WITH_HR` or `WITH_FINANCE` during Stage 3; `HANDED_OVER` on completion; `REJECTED` on rejection.
   - Throws `422 FINANCE_ALLOCATION_REQUIRED` if generic `decide` is attempted on a pending `FINANCE` task.
3. **Shortfall Calculation & Requester Stamping**:
   - Shortfall frozen onto `tbl_Requisitions.budget_shortfall_amount` at submit time.
   - Allocations stamped with `allocation_source = 'REQUESTER'`.
4. **Finance Allocation Endpoints**:
   - `GET /requisition/requests/:id/finance-options`: returns eligible lines and available budget.
   - `POST /requisition/requests/:id/finance-approval`: atomically records Finance budget lines (`allocation_source = 'FINANCE'`), reserves budget, and executes APPROVE decision.

---

## 2. Test Results

| Test ID | Description | Status | Time |
|---|---|---|---|
| **AP-10** | Every route code (`F, L, E, X, I, S, AI`) selects process `REQ_FLOW_APPROVAL` | **PASS** | 18.66s |
| **AP-1** | Approval preview for requester in section with covered budget (Section Head -> Dept Head -> HR; resolvable: true) | **PASS** | 14.71s |
| **AP-2** | Approval preview for requester who is section head (`SECTION_HEAD` skipped, `DEPARTMENT_HEAD` first) | **PASS** | 15.07s |
| **AP-7** | Approval preview for Unbudgeted request (shortfall equals requested amount, Finance step present beside HR) | **PASS** | 19.14s |
| **AP-5** | Finance approval validations: `422 SHORTFALL_MISMATCH` and `422 LINE_OVER_AVAILABLE` | **PASS** | 57.38s |
| **AP-6** | Generic decide on `FINANCE` task without allocations returns `422 FINANCE_ALLOCATION_REQUIRED` | **PASS** | 57.41s |
| **AP-8** | Rejection hook: HR rejects while Finance is pending -> instance `REJECTED`, all reservations released | **PASS** | 82.71s |
| **AP-3 & AP-4** | Full HTTP approval chain on test back end for R1 (short by 37k, submit -> LM -> D -> Finance & HR -> Live) | **PASS** | 145.45s |

---

## 3. Commands Executed
```bash
# Readiness check (64 of 64 PASS)
npm run check:readiness

# Run AP1 test suite
npx jest --config test/jest-e2e.json requisition-approval-chain-ap1.e2e-spec.ts

# Typecheck
cd oms-backend && npx tsc --noEmit
cd oms-prod-dev && npx tsc --noEmit
```

---

## 4. Withdrawn Tests
Per spec section 16.6 and prompt instructions, the following tests are superseded by the new 4-step hierarchy and Finance shortfall flow:
- `B-11`: Budget owner individual approval step (replaced by Section Head + Dept Head + Finance shortfall coverage).
- `B-12 (owner parts)`: Secondary budget owner approvals.
- `C1 to C3, C5, C6`: Legacy multi-owner process binding tests.

---

## 5. Differences & Open Items
- **Item 27 (Finance Allocation Visibility)**: Finance allocations are added to `tbl_Requisition_Budget_Allocations` and are visible read-only in subsequent approver decision views and the requester summary.
- **Item 28 (Notification Events)**: `FINANCE` task assignment events emit standard approval inbox notification topics; subscriber unhandled outbox topic warnings do not affect task creation or approval completion.

---

## 6. Commit Hashes
- `oms-backend`: `fede40f` ("feat(requisition): implement hierarchical approval chain with conditional finance shortfall coverage")
- `oms-prod-dev`: `43373c8` ("docs(requisition): add readiness checks and evaluation report for hierarchical approval chain")
