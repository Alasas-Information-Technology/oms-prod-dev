# Vendors: prompts (18 Dec 2026)

Spec: `VENDOR-MASTER-18-DEC.md`. SQL: `vendor-master-01.sql`. Copy the spec and this file into `docs/` of both `oms-backend` and `oms-prod-dev`, and the SQL file into `oms-backend/docs/sql/`.

| # | Who | Checkout | Needs | What |
| :--- | :--- | :--- | :--- | :--- |
| VM0 🛑 | Antigravity | `oms-backend` (reads `../oms-prod-dev`) | — | Read-only audit; "File vendor-master-01 fits" |
| SQL | You | DIEZ-BUILD-DB | VM0 | `vendor-master-01.sql` |
| VMB1 | Antigravity | `oms-backend` | SQL | Vendor master API, history, licence from the document, automatic accreditation |
| VMB2 | Antigravity | `oms-backend` | VMB1 | Documents for a vendor, users from the vendor record, deactivate and reactivate |
| VMU1 | Codex | `oms-prod-dev` | VMB1 | Vendors tab, New vendor, record: header, Details, History |
| VMU2 | Codex | `oms-prod-dev` | VMB2, VMU1 | Record: Documents, Users, Departments; portal Company line; requirement impact preview |
| VMX 🛑 | Codex | both | VMU2 | The end-to-end proof (spec section 7) |

Every back-end prompt starts with BACKEND RULES and FAST TESTS of `docs/REQUISITION-FLOW-REVISION-4-PROMPTS.md`; every UI prompt with FRONTEND RULES and FAST UI TESTS of `docs/VENDOR-PORTAL-PROMPTS.md`. Then:

````
[VENDORS]
- Source: docs/VENDOR-MASTER-18-DEC.md (decisions M1 to M8, rules R1 to R9). docs/VENDOR-PORTAL-SPEC.md stays in force where this spec says nothing.
- Reuse the existing vendor, vendor-compliance, vendor users, identity and file storage services; never copy their queries or upload code.
- Every write that changes a vendor writes vendor.tbl_Vendor_History in the same transaction, and sets updated_by and updated_at.
- Never log, return or show a password, token or set-password link. People shown by displayName. Test data is ZZ_E2E and removes itself.
````

---

## VM0. Audit (read-only) 🛑

````
[BACKEND RULES]
[FAST TESTS]
[VENDORS]

TASK VM0: READ-ONLY. Change nothing. Print DB_NAME() first. Counts and codes only: no names, emails or numbers of people.
1. FILE FIT: vendor.tbl_Vendors columns and constraints today; the distinct accreditation_status values with counts (and which code reads each value, file and line); anything that would refuse docs/sql/vendor-master-01.sql (column names taken, trigger, permission codes). End with "File vendor-master-01 fits: yes" or "no, because …".
2. CODE TODAY: every service, controller and query that reads or writes vendor.tbl_Vendors (paths and lines), the vendor eligibility check used in step 1 and invitations (revision 10 V4), and the existing vendor user service, invitation flow, VendorMailer and the vendor guard cache.
3. DOCUMENTS: the company requirements (code, mandatory, active, expiry rule) and which one is the trade licence; how upload, accept and reject work (services, events, notifications); the daily expiry job (file, schedule, lock).
4. PERMISSIONS: which vendor-related codes exist (VENDOR.VIEW, VENDOR_VIEW, PROCUREMENT.VIEW, VENDORUSER.MANAGE, VENDOR_USERS_MANAGE, VENDOR_DOCUMENT_REVIEW, VENDOR_DOCUMENT_REQUIREMENTS_MANAGE, DEPARTMENT_VENDORS_MANAGE…) and which roles hold them; what /app/administration/users/vendors and the portal's Users page check.
5. USERS: per vendor (by vendor code), active portal users and active VENDOR_ADMIN holders; the 4 VENDOR logins by user id prefix, with their vendor code and status (active, invited, locked).
6. FRONT END: what is left of the old directory (components, store, routes) after IA5; the Vendors module page and its tabs; the review page's components that the record's Documents tab can mount.
OUTPUT docs/reports/VM0-report.md: one section per item, then "File vendor-master-01 fits", "Contract gaps", "Risks". Commit only the report. STOP.
````
🛑 Send me the report. I adjust the file if needed before you run it.

---

## VMB1. Vendor master API, history, licence, accreditation

````
[BACKEND RULES]
[FAST TESTS]
[VENDORS]

TASK VMB1: spec R1 to R4, R8, section 5 (vendors, history, next-code, requirement impact). Needs vendor-master-01.sql run (check its columns and VENDOR_VIEW, VENDOR_MANAGE exist; if not, STOP).
1. Directory, next code, create, read, edit (reason, rowVersion, per-field history in one batch, refused fields), history read.
2. R3 licence: a hook on document accept for the licence requirement (its code from VM0 in one constant), in the accept transaction.
3. R4 accreditation: one function recompute(vendorId, actor) used by every trigger point R4 lists, and in the daily job for all active vendors; history row and notifications on a change; accreditation_reason in words. First run (R4b, M8): recompute every vendor once with a script; its dry run lists the count per resulting status and the vendors that would lose accreditation while holding open invitations (name and count only). The first run writes history and accreditation_reason but sends no notifications. Expect 48 APPROVED → SUSPENDED and 1 PENDING → PENDING; if the dry run differs, report the difference and STOP. R4a: losing accreditation blocks step 1 and new invitations only; open invitations still accept CVs until their deadline.
4. GET /vendor-compliance/requirements/:id/impact for the settings preview.
5. Step 1 eligibility (V4) unchanged; prove it reads the recomputed status. After the first run no real vendor is eligible, so every existing test that picks a real vendor in step 1 (unit, integration, e2e helpers) must create its own ZZ_E2E vendor with the 5 mandatory documents accepted and a licence date, and remove it afterwards. List the tests you changed in the report.
6. Tests VM-1, VM-2, VM-3, VM-7 (real database, rolled back, injected clock).
tsc --noEmit: no new errors in changed files. Commit "vendors: VMB1 master, history, licence, accreditation". Report docs/reports/VMB1-report.md, with the dry run's counts (vendors per resulting status) before applying.
````

---

## VMB2. Documents for a vendor, users from the record, deactivate

````
[BACKEND RULES]
[FAST TESTS]
[VENDORS]

TASK VMB2: spec R5 to R7, section 5 (documents, users, deactivate, reactivate, open-work). Needs VMB1.
1. GET /vendors/:id/documents and the upload for a vendor (reuse the portal upload service with the DIEZ user as uploader and the note; same checks, storage, encryption, versioning); recompute accreditation after upload, accept and reject.
2. Users from the record through the existing vendor user service and invitation flow (VENDOR, VENDOR_ADMIN; LAST_ADMIN; resend; unlock; deactivate ends sessions and open invitations and clears the vendor guard cache). The portal's Users routes keep working unchanged.
3. R6a temporary password: method TEMPORARY_PASSWORD on create (and the first admin on POST /vendors), and POST /vendors/:id/users/:userId/temporary-password; through the existing credential service (hash only, must_change_password = 1, the Security settings password policy). Sign-in with must_change_password limits the session to the change-password route (403 PASSWORD_CHANGE_REQUIRED elsewhere, for vendor and internal users alike); 72 hours from password_changed_at, then 401 TEMPORARY_PASSWORD_EXPIRED. A new temporary password ends sessions and cancels open invitations. Exclude these request bodies from request logging; history row without the password.
4. Deactivate and reactivate (reason, history, sign-in refused for its users while inactive, not pickable, open-work counts).
5. Tests VM-4, VM-5, VM-5a, VM-6.
Commit "vendors: VMB2 documents, users, deactivate". Report docs/reports/VMB2-report.md.
````

---

## VMU1. Vendors tab, New vendor, record (header, Details, History)

````
[FRONTEND RULES]
[FAST UI TESTS]
[VENDORS]

TASK VMU1: spec 4.1, 4.2, 4.3 (header, Details, History). Needs VMB1.
1. Vendors module: add the Vendors tab first (VENDOR_VIEW), with search, filters, columns and "New vendor" (VENDOR_MANAGE). Remove what IA5 left of the old directory (demo store and components); the IA "Hidden until real" rows for /app/vendors/new and /app/vendors/[vendorId] come back as real pages.
2. /app/vendors/new (R1), then open the record on Documents.
3. Record: header (accreditation in words with its reason, actions), Details with the Edit panel (reason required; 409 VENDOR_CHANGED keeps the edits and shows a banner), History.
4. Tests (F-VM1): create a vendor, edit with a reason, see history; a VENDOR_VIEW-only user sees no Edit; 390 px; axe.
Commit "vendors-ui: VMU1 directory, new vendor, record". Report docs/reports/VMU1-report.md.
````

---

## VMU2. Record: Documents, Users, Departments; portal and settings

````
[FRONTEND RULES]
[FAST UI TESTS]
[VENDORS]

TASK VMU2: spec 4.3 (Documents, Users, Departments), 4.4, 4.5, R4 preview. Needs VMB2 and VMU1.
1. Documents tab: one row per requirement with status in words, versions, Open file, "Upload for the vendor" (VENDOR_MANAGE), Accept and Reject (VENDOR_DOCUMENT_REVIEW, the review page's components).
2. Users tab: list with status in words (Invited, Must change password, Active, Locked, Inactive); "Add user" with two options side by side, "Send an invitation" and "Add the user myself" (temporary password typed twice, the policy shown and checked as typed); per user: Resend invitation, Set a new temporary password, Make or remove administrator, Deactivate, Reactivate, Unlock; errors in words (EMAIL_IN_USE, LAST_ADMIN, PASSWORD_POLICY). The password fields are type=password with autocomplete=new-password, cleared on save or close, never in page state afterwards, the URL, analytics or error reports. The same two options for New vendor's first administrator.
3. Vendor portal and internal sign-in: the "Choose your password" page when the session needs a change, and the expired-temporary-password message.
4. Departments tab: the groups; add or remove with a reason for DEPARTMENT_VENDORS_MANAGE.
5. Vendor portal Company profile: the accreditation line (R9).
6. Administration › Users, Vendor filter: list stays; "Add vendor user" becomes a link to the vendor's Users tab.
7. Settings › Document types, Company: the impact preview before saving a mandatory requirement.
8. Tests (F-VM2): upload for a vendor, accept it, the header shows Accredited when it was the last one missing; invite a user; add a user with a temporary password, sign in as them, get the change page, change it, reach the portal Home; LAST_ADMIN shown in words; 390 px; axe. Screenshots never show a typed password.
Commit "vendors-ui: VMU2 documents, users, departments". Report docs/reports/VMU2-report.md.
````

---

## VMX. The end-to-end proof 🛑

````
[FRONTEND RULES]
[FAST UI TESTS]
[VENDORS]

TASK VMX: spec section 7. Needs VMU2. One run, ZZ_E2E data created through the real APIs and screens, removed afterwards in reverse order even on failure. Logins from env (Procurement, a department head, a section head, the approvers); the vendor administrator and colleague are created by the run and set their passwords through the real invitation (read the invitation through the test mail sink or the admin activation tool; never print the link). A second vendor user is added with a temporary password (from env, never printed), signs in, changes it on the first sign-in and reaches the portal.
Steps 1 to 7 of spec section 7, each checked over HTTP; browser screenshots at 390 and 1440 px for steps 1, 2, 4 and 7. Report per step: PASS, FAIL or SLOW, with the reason.
Commit "vendors: VMX end-to-end proof". Write docs/reports/VM-series-summary.md.
````
🛑 Send me the summary.

