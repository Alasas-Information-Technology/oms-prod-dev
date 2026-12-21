# Requisition flow, revision 10: prompts (15 Dec 2026)

**Spec:** `REQUISITION-FLOW-REVISION-10.md`. **SQL:** `requisition-flow-16-request-vendors.sql`. **Order:** `RUNBOOK-15-DEC-BACKEND.md` and `RUNBOOK-15-DEC-UI.md`.

| Series | Agent | Checkout | Paste before each prompt |
| :--- | :--- | :--- | :--- |
| RV0 to RV3 | Antigravity | `oms-backend` | BACKEND RULES and FAST TESTS (from `REQUISITION-FLOW-REVISION-4-PROMPTS.md`), then REVISION 10 (below) |
| RU1 to RU3 | Codex | `oms-prod-dev` | FRONTEND RULES and FAST UI TESTS (from `VENDOR-PORTAL-PROMPTS.md`), then REVISION 10 |

**15 Dec: RV0 is done.** File 16 fits once updated (it now counts both Department types and falls back to the BU / Sector). Spec section 0 (A1 to A9) wins over the rest. These prompts include it.

**Copy first:**
- the spec and this file into `docs/` of both checkouts;
- the SQL file into `oms-backend/docs/sql/`.

---

## REVISION 10 (both agents, after their rules blocks)

````
REVISION 10 (on top of the rules blocks; where they differ, this block wins)
1. Source of truth: docs/REQUISITION-FLOW-REVISION-10.md. Section 6 is the frozen API for this series. It replaces sourcing R1's "Pick vendors" notice and screens S1 to S3 of docs/SOURCING-PHASE-1-SPEC.md, and moves the KF2 ranked list into the request page. Everything else in sourcing, the vendor portal, screening, selection and the KSCR integration stays as it is.
2. Vendor names are fine on the request (the requester picks them), but never next to a CV for anyone without SOURCING_VIEW_ALL (M1).
3. Reuse, don't copy: the existing sourcing eligibility rule (R5), deadline maths, invitation insert, events and notifications. The approval hook calls the same service methods the invite dialog used.
4. Commits: back end "requisition: <prompt> <short title>", front end "requisition-ui: <prompt> <short title>". Reports in docs/reports/<prompt>-report.md.
````

---

## RV0. Audit (read-only) 🛑

````
[BACKEND RULES]
[FAST TESTS]
[REVISION 10]

TASK RV0: READ-ONLY AUDIT for docs/REQUISITION-FLOW-REVISION-10.md and docs/sql/requisition-flow-16-request-vendors.sql. Change no code and no data. Print DB_NAME() first. In the report, give file paths and line numbers.
1. Org units:
   - masters.tbl_Org_Unit_Types: every org_unit_code, org_unit_name, level and allows_requisition. Which code means Department, and which means Section?
   - How a request's org unit is set (the requester's primary assignment?), and its usual type.
   - How the code finds a unit's department head today (masters.tbl_Org_Unit_Manager, auth.tbl_Unit_Type_Head_Role or other).
2. Roles: the role_code for Procurement, and max_permission_class of SUPER_ADMIN, SYSTEM_ADMIN and Procurement.
3. Sourcing:
   - the approval completion hook that opens cases (file, method), and what it writes;
   - the invite service method (eligibility R5, deadline maths, invitation insert, events, notifications), and whether it can be called inside the hook's transaction with invited_by = the requester;
   - the sourcing settings keys for the default window, the CV limit and the most vendors per case, with their current values.
4. Step 1 (The need): the draft save route and service, the submit validation and its error shape (field errors), and how send-back unlocks editing.
5. Request page and approval card: the routes and services that build the request detail and the approver's card, and where a "vendors" block would go.
6. UI (read oms-prod-dev, read-only):
   - the Sourcing menu entries;
   - the /app/sourcing routes and pages (My sourcing, case page, Invite vendors dialog);
   - where the KF2 ranked list is mounted;
   - the request page's tabs.
7. Database counts: vendors (active, APPROVED, licence valid); sourcing cases by status; requests by status.
8. Does docs/sql/requisition-flow-16-request-vendors.sql fit? Check every table, column and name. Give the values to set for @department_type_code and @procurement_role.
End with "File 16 fits: yes/no" and the two values. Commit only the report: "requisition: RV0 audit".
````

---

## OR0. Org chart audit before the cleanup (added 15 Dec) 🛑

DIEZ decided on 15 Dec:
- fix the org chart before revision 10;
- DAFZA becomes a BU / Sector under Executive Chairman, keeping its VP Offices (VP type switched back on), with its departments retyped to DEPARTMENT;
- DIGITAL gets one department over its five sections;
- unused types and the ZZ_E2E_W3 unit are removed.

The author writes `org-01-cleanup.sql` from this report.

````
[BACKEND RULES]
[FAST TESTS]
[REVISION 10]

TASK OR0: READ-ONLY AUDIT of the org chart, before a cleanup. Change no code and no data. Print DB_NAME() first. File paths and line numbers in the report.
1. Every masters.tbl_Org_Unit_Types row: id, code, name, level, parent type code, allows_budget, allows_requisition, is_active, and how many active and inactive units use it.
2. The DAFZA tree and DIGITAL: every unit under DAFZA (the Organization-type unit) and under DIGITAL, with code, name, type code, parent code, is_active, the current HEAD in masters.tbl_Org_Unit_Manager (displayName only), and the unit ZZ_E2E_W3_* with the same columns.
3. Every foreign key in the database that points at masters.tbl_Org_Unit_Types or masters.tbl_Org_Unit: table and column. For the units in 2, and for every unit whose type is inactive, the number of rows per table.
4. Code that depends on unit types, levels or the type hierarchy. Search oms-backend and oms-prod-dev for: org_unit_code values used as literals (DEPARTMENT, SECTION, VP, BU_SECTOR, ORGANIZATION and so on), level, parent_unit_type_id, allows_budget and allows_requisition. For each: what it decides (approval chain and ORG_HEAD steps, head roles through auth.tbl_Unit_Type_Head_Role, budget, org screens checking which child type may sit under which parent, reports).
5. The approval chains of the requisition process: which org levels or types each step resolves (for example ORG_HEAD DEPARTMENT), and what happens when a unit's ancestry has a VP Office between Department and BU/Sector, or a department has no HEAD.
6. auth.tbl_Unit_Type_Head_Role rows (type code → role code).
7. Users whose primary unit (auth.tbl_User_Org_Unit_Assignment or auth.tbl_Users.org_unit_id) is in the DAFZA tree, DIGITAL or ZZ_E2E_W3_*: counts per unit, no names.
End with a list of risks for retyping DAFZA to BU_SECTOR under EXEC_CHAIRMAN, keeping VP Offices between BU/Sector and Department, retyping the six departments to DEPARTMENT, adding a department under DIGITAL, and deleting the unused types. Write docs/reports/OR0-report.md. Commit only the report: "org: OR0 audit".
````

---

## RV1. Department vendor groups

````
[BACKEND RULES]
[FAST TESTS]
[REVISION 10]

TASK RV1: spec V3, V4, section 3 and section 6 (department vendor groups). Needs file 16 run.
1. A vendor-groups module with the four /vendor-groups routes of section 6.
   - "Departments" here are the units that hold a group (spec A1): units of type DEPARTMENT or DEPARTMENTss, and BU / Sectors, shown as "Digital (BU / Sector)".
   - canManage: true with DEPARTMENT_VENDORS_MANAGE (any of them), or when the caller is HEAD or ACTING of that unit in masters.tbl_Org_Unit_Manager (effective today, is_active).
   - The list route shows a head only their departments. Everyone else gets 403 NOT_ALLOWED.
2. Writes go only through EXEC vendor.usp_Save_Department_Vendors (by parameter name). Map its errors (56511 to 56517) to 422 GROUP_INVALID with details.errors.
3. Eligibility texts reuse the sourcing R5 code. The expected deadline is today + the default window in working days.
4. History merges the open and closed rows, newest first: action, vendor name, by (displayName), when, reason.
5. Tests R10-1 (real database, ZZ_E2E vendors and a ZZ_E2E department, cleaned up; the rows can't be deleted, so use a rolled-back transaction).
Commit "requisition: RV1 department vendor groups".
````

---

## RV2. The request's vendors, submit and the approval hook

````
[BACKEND RULES]
[FAST TESTS]
[REVISION 10]

TASK RV2: spec V1, V2, V4 to V8, sections 4, 6 and 7. Needs RV1.
1. GET and PUT /requisition/requests/:id/vendors as section 6.
   - The department comes from masters.vw_Org_Unit_Department for the request's org unit (department_org_unit_id; is_fallback means a BU / Sector's group).
   - singleSourceReason: 10 to 300 characters, as sourcing today (spec A3).
   - PUT: only by the requester, only while DRAFT or SENT_BACK. It replaces requisition.tbl_Requisition_Vendors in one transaction (added_by and added_at for new rows) and sets single_source_reason, vendors_updated_by and vendors_updated_at.
   - routeUsesVendors: the chosen route is X, I, L or E → true; another route → false; no route yet → null.
2. Submit and resubmit: run the V6 rule and the "can't be picked any more" check after the final route is resolved, in the existing INCOMPLETE_REQUEST shape: errors[ { question: "vendors", step: 1, code: "VENDORS_REQUIRED" | "VENDOR_NOT_ELIGIBLE", message } ] (spec A4).
3. Request detail and approval card: add vendors { names, singleSourceReason, ignoredText }.
4. Approval hook (section 7, spec A2): split SourcingService.createInvitations into a core (vendors, window, CV limit, message, single-source reason, invitedBy, skipIneligible, actor) and the route wrapper (permission check, refuse on ineligible). The wrapper keeps today's behaviour for "Add vendors". SourcingService.openCaseForRequisitionLine, inside the existing completion transaction, opens each line's case and calls the core:
   - invited_by = the requester, no permission check, settings defaults, batch 1, skipIneligible true;
   - events INVITED (actor SYSTEM) and VENDOR_SKIPPED with the reason, instead of INVITATIONS_SENT.
   - No eligible vendor: TO_INVITE, and tell the requester.
   - Notifications: the vendors, as the invite action sends them; the requester, "{requestNo} was sent to n vendors." instead of "Pick vendors".
   - Keep it idempotent: a line that already has a case is left alone.
5. POST /sourcing/cases/:id/invitations: accept only vendors in the request's department group (422 NOT_IN_GROUP).
6. GET /requisition/requests/:id/sourcing as section 6, with the same access rule as the sourcing case page today.
7. Report which roles hold SOURCING_MANAGE_OWN (spec A8).
8. Tests R10-2, R10-3, R10-4, R10-5 and R10-6. The dev vendors have no licence dates (spec A7), so tests make ZZ_E2E vendors with a licence date and clean up.
Commit "requisition: RV2 vendors in step 1 and invitations at approval".
````

---

## RV3. Clean-up and proof 🛑

````
[BACKEND RULES]
[FAST TESTS]
[REVISION 10]

TASK RV3: close revision 10. Needs RV2.
1. Remove the "Pick vendors for {requestNo}" notice text and any code path that waits for a TO_INVITE case to be acted on from the old dialog. Keep the TO_INVITE status for V8's "no eligible vendor" case.
2. Re-run the existing sourcing tests that RV2 touched (B-1, B-5) and update them for V8: a case opens COLLECTING with invitations. List every changed test and why.
3. Run R10-1 to R10-6 once, and the requisition submit and approval tests (R6, R8 and R9 series) once. Give the table.
4. tsc --noEmit: no new errors.
Commit "requisition: RV3 clean-up and proof". Write docs/reports/RV-series-summary.md: routes, rules, tests, and anything the UI must know.
````

---

## RU1. Department vendors screen

````
[FRONTEND RULES]
[FAST UI TESTS]
[REVISION 10]

TASK RU1: spec section 3.2. Needs RV1.
Settings → "Department vendors", in the navigation only for DEPARTMENT_VENDORS_MANAGE holders and department heads (the list route answers; hide the item on 403).
- Left: the department list with vendor counts.
- Right: the group (name, code, accreditation, licence date, "Can't be picked: …"), "Add vendors" (a search dialog over the available route, multi-select), Remove (per row, staged until Save), a required reason, then Save.
- History list.
- The empty-group text of section 3.2.
- Errors from details.errors next to the vendor they name.
Test F10-1. Screenshot at 390 px.
Commit "requisition-ui: RU1 department vendors".
````

## RU2. Step 1 vendors panel, Review and the approver view

````
[FRONTEND RULES]
[FAST UI TESTS]
[REVISION 10]

TASK RU2: spec section 4, V6 and V7. Needs RV2.
1. Step 1 (The need): the panel "Vendors for this request" below the role boxes, as section 4.
   - A checklist of available vendors; "Can't be picked (n)", collapsed, with reasons; the counter "3 of at most 10"; the "Why only one vendor?" field when one is picked; the no-department and empty-group texts.
   - Saves with the draft through PUT …/vendors. Errors show by the vendor or the field.
2. Review: a "Vendors" row with the names and "Change" (back to step 1). When routeUsesVendors is false, the ignored sentence instead. The submit error for field "vendors" focuses that row.
3. Request page and approval card: "Vendors: A, B, C" and the single-source reason, read-only.
Test F10-2 and F10-3. Screenshots at 390 px.
Commit "requisition-ui: RU2 vendors in step 1".
````

## RU3. Vendors and CVs tab, and removing the sourcing screens 🛑

````
[FRONTEND RULES]
[FAST UI TESTS]
[REVISION 10]

TASK RU3: spec section 5, V9 and V10. Needs RV2 (and RU1, RU2 merged).
1. "Vendors and CVs" (spec A5): a card section with the anchor #vendors on the request-flow page (components/request-flow/RequestDetailPage.tsx), and a tab on the older request page. It shows when GET /requisition/requests/:id/sourcing has lines.
   - Line picker; stage and deadline; vendor rows; skipped vendors with their reason.
   - Owner actions through the existing sourcing case routes: Extend deadline, Add vendors (a dialog listing the department group from GET …/vendors available), Ask for another batch, Close collection.
   - The CVs section mounts the existing KF2 ranked list and "In order received" for that line's case, with the Excel and PDF download.
   - Duplicates panel; activity.
2. Remove the "My sourcing" menu item (keep "Overview" under Sourcing), app/app/sourcing/page.tsx, app/app/sourcing/[caseId]/page.tsx and components/sourcing/InviteVendorsDialog.tsx.
   - /app/sourcing/[caseId] redirects to /app/requests/[requestId]?line=[lineNo]#vendors (the older page opens its tab).
   - Move the candidate evidence page to /app/requests/[id]/candidates/[candidateId], and redirect /app/sourcing/[caseId]/candidates/[candidateId] to it (spec A6).
   - Overview rows open the request page.
3. axe and 390 px on RU1 to RU3 (F10-X). Run the RU test file once (F10-1 to F10-4).
Commit "requisition-ui: RU3 vendors and CVs tab". Write docs/reports/RU-series-summary.md.
````